const PRIMARY_EPG_URL = 'https://epg.pw/xmltv/epg.xml';
const FALLBACK_EPG_URL = 'https://raw.githubusercontent.com/limaalef/BrazilTVEPG/master/epg.xml';
const EPG_CACHE_TTL_MS = 60 * 60 * 1000; // 1 hora
const LOCAL_STORAGE_KEY = 'redx_weekly_epg_xmltv_v1';

type UnknownRecord = Record<string, unknown>;

interface SerializedProgramme {
  channelId: string;
  channelName: string;
  title: string;
  start: string;
  stop: string;
  sourceUrl: string;
}

interface SerializedCache {
  fetchedAt: number;
  sourceUrl: string;
  programmes: SerializedProgramme[];
}

export interface WeeklyEpgProgramme {
  channelId: string;
  channelName: string;
  title: string;
  start: Date;
  stop: Date;
  sourceUrl: string;
}

export interface WeeklyEpgResult {
  fetchedAt: number;
  sourceUrl: string;
  programmes: WeeklyEpgProgramme[];
}

let memoryCache: WeeklyEpgResult | null = null;
let memoryCacheExpiry = 0;
let inFlight: Promise<WeeklyEpgResult> | null = null;

function toArray<T>(value: T | T[] | null | undefined): T[] {
  if (!value) return [];
  return Array.isArray(value) ? value : [value];
}

function asText(value: unknown): string {
  if (typeof value === 'string') return value.trim();
  if (typeof value === 'number') return String(value);

  if (value && typeof value === 'object') {
    const candidate = value as UnknownRecord;
    if (typeof candidate._ === 'string') return candidate._.trim();
  }

  return '';
}

function parseXmltvDate(raw: string): Date | null {
  const value = String(raw || '').trim();
  const match = value.match(
    /^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})(?:\s*([+-]\d{4}))?$/
  );
  if (!match) return null;

  const [, y, mo, d, h, mi, s, tz] = match;
  if (tz) {
    const tzIso = `${tz.slice(0, 3)}:${tz.slice(3)}`;
    const parsed = new Date(`${y}-${mo}-${d}T${h}:${mi}:${s}${tzIso}`);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }

  const localDate = new Date(
    Number(y),
    Number(mo) - 1,
    Number(d),
    Number(h),
    Number(mi),
    Number(s)
  );
  return Number.isNaN(localDate.getTime()) ? null : localDate;
}

function readLocalCache(): WeeklyEpgResult | null {
  if (typeof window === 'undefined') return null;

  try {
    const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return null;

    const parsed = JSON.parse(raw) as SerializedCache;
    if (
      !parsed ||
      typeof parsed.fetchedAt !== 'number' ||
      !Array.isArray(parsed.programmes)
    ) {
      return null;
    }

    const isFresh = Date.now() - parsed.fetchedAt < EPG_CACHE_TTL_MS;
    if (!isFresh) return null;

    const programmes = parsed.programmes
      .map((item): WeeklyEpgProgramme | null => {
        const start = new Date(item.start);
        const stop = new Date(item.stop);
        if (Number.isNaN(start.getTime()) || Number.isNaN(stop.getTime())) return null;

        return {
          channelId: item.channelId,
          channelName: item.channelName,
          title: item.title,
          start,
          stop,
          sourceUrl: item.sourceUrl,
        };
      })
      .filter((item): item is WeeklyEpgProgramme => Boolean(item));

    return {
      fetchedAt: parsed.fetchedAt,
      sourceUrl: parsed.sourceUrl,
      programmes,
    };
  } catch {
    return null;
  }
}

function writeLocalCache(payload: WeeklyEpgResult): void {
  if (typeof window === 'undefined') return;

  try {
    const serializable: SerializedCache = {
      fetchedAt: payload.fetchedAt,
      sourceUrl: payload.sourceUrl,
      programmes: payload.programmes.map((programme) => ({
        channelId: programme.channelId,
        channelName: programme.channelName,
        title: programme.title,
        start: programme.start.toISOString(),
        stop: programme.stop.toISOString(),
        sourceUrl: programme.sourceUrl,
      })),
    };
    window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(serializable));
  } catch {
    // cache em localStorage é best-effort
  }
}

function filterNext7Days(programmes: WeeklyEpgProgramme[]): WeeklyEpgProgramme[] {
  const now = Date.now();
  const limit = now + 7 * 24 * 60 * 60 * 1000;

  return programmes.filter((programme) => {
    const start = programme.start.getTime();
    const stop = programme.stop.getTime();
    return stop >= now && start <= limit;
  });
}

async function parseXmltv(xml: string, sourceUrl: string): Promise<WeeklyEpgProgramme[]> {
  try {
    const { parseStringPromise } = await import('xml2js');
    const parsed = (await parseStringPromise(xml, {
      explicitArray: false,
      mergeAttrs: true,
      trim: true,
    })) as UnknownRecord;

    const tvNode = (parsed?.tv || parsed) as UnknownRecord;
    const channels = toArray(tvNode?.channel as UnknownRecord | UnknownRecord[]);
    const channelNamesById = new Map<string, string>();

    channels.forEach((channelNode) => {
      const id = asText(channelNode?.id);
      if (!id) return;
      const displayName = toArray(channelNode?.['display-name'] as unknown)
        .map((item) => asText(item))
        .find(Boolean);
      channelNamesById.set(id, displayName || id);
    });

    const programmes = toArray(tvNode?.programme as UnknownRecord | UnknownRecord[]);
    const output: WeeklyEpgProgramme[] = [];

    programmes.forEach((programmeNode) => {
      const channelId = asText(programmeNode?.channel);
      const start = parseXmltvDate(asText(programmeNode?.start));
      const stop = parseXmltvDate(asText(programmeNode?.stop));
      const title = toArray(programmeNode?.title as unknown).map((item) => asText(item)).find(Boolean) || '';

      if (!channelId || !start || !stop || !title) return;

      output.push({
        channelId,
        channelName: channelNamesById.get(channelId) || channelId,
        title,
        start,
        stop,
        sourceUrl,
      });
    });

    return filterNext7Days(output);
  } catch {
    return parseXmltvWithDomParser(xml, sourceUrl);
  }
}

function parseXmltvWithDomParser(xml: string, sourceUrl: string): WeeklyEpgProgramme[] {
  if (typeof DOMParser === 'undefined') return [];

  const doc = new DOMParser().parseFromString(xml, 'application/xml');
  const parserError = doc.querySelector('parsererror');
  if (parserError) return [];

  const channelNamesById = new Map<string, string>();
  doc.querySelectorAll('tv > channel').forEach((channelNode) => {
    const id = channelNode.getAttribute('id') || '';
    if (!id) return;
    const displayName = channelNode.querySelector('display-name')?.textContent?.trim() || id;
    channelNamesById.set(id, displayName);
  });

  const output: WeeklyEpgProgramme[] = [];
  doc.querySelectorAll('tv > programme').forEach((programmeNode) => {
    const channelId = String(programmeNode.getAttribute('channel') || '').trim();
    const start = parseXmltvDate(String(programmeNode.getAttribute('start') || ''));
    const stop = parseXmltvDate(String(programmeNode.getAttribute('stop') || ''));
    const title = String(programmeNode.querySelector('title')?.textContent || '').trim();

    if (!channelId || !start || !stop || !title) return;

    output.push({
      channelId,
      channelName: channelNamesById.get(channelId) || channelId,
      title,
      start,
      stop,
      sourceUrl,
    });
  });

  return filterNext7Days(output);
}

async function fetchXml(sourceUrl: string): Promise<string> {
  const response = await fetch(sourceUrl, { cache: 'no-store' });
  if (!response.ok) {
    throw new Error(`Falha ao baixar EPG (${response.status})`);
  }

  return response.text();
}

async function fetchWithFallback(): Promise<WeeklyEpgResult> {
  const sources = [PRIMARY_EPG_URL, FALLBACK_EPG_URL];
  const errors: string[] = [];

  for (const sourceUrl of sources) {
    try {
      const xml = await fetchXml(sourceUrl);
      const programmes = await parseXmltv(xml, sourceUrl);

      if (programmes.length === 0) {
        errors.push(`EPG vazio em ${sourceUrl}`);
        continue;
      }

      return {
        fetchedAt: Date.now(),
        sourceUrl,
        programmes,
      };
    } catch (error) {
      errors.push(`${sourceUrl}: ${error instanceof Error ? error.message : 'erro desconhecido'}`);
    }
  }

  throw new Error(errors.join(' | '));
}

export async function getWeeklyEpg(forceRefresh = false): Promise<WeeklyEpgResult> {
  const now = Date.now();

  if (!forceRefresh && memoryCache && now < memoryCacheExpiry) {
    return memoryCache;
  }

  if (!forceRefresh) {
    const localCached = readLocalCache();
    if (localCached) {
      memoryCache = localCached;
      memoryCacheExpiry = localCached.fetchedAt + EPG_CACHE_TTL_MS;
      return localCached;
    }
  }

  if (inFlight) return inFlight;

  inFlight = fetchWithFallback()
    .then((result) => {
      memoryCache = result;
      memoryCacheExpiry = result.fetchedAt + EPG_CACHE_TTL_MS;
      writeLocalCache(result);
      return result;
    })
    .finally(() => {
      inFlight = null;
    });

  return inFlight;
}
