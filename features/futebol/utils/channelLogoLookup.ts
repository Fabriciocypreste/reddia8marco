import { Channel } from '@/types';

/** Extrai o nome do canal do texto do EPG (ex: "São Paulo/SP  SporTV" -> "SporTV") */
export function extractChannelNameFromEpg(canal: string | null | undefined): string {
  const s = (canal || '').trim();
  if (!s) return '';
  // Remove prefixo regional (ex: "São Paulo/SP  " ou "Cidade  ")
  const doubleSpace = s.indexOf('  ');
  if (doubleSpace >= 0) return s.slice(doubleSpace + 2).replace(/\s*³\s*$/, '').trim();
  return s.replace(/\s*³\s*$/, '').trim();
}

/** Normaliza nome para matching (lowercase, remove HD/4K/FHD) */
function normalizeForMatch(name: string): string {
  return (name || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/\u0300/g, '')
    .replace(/\s*(hd|4k|fhd|uhd)\s*$/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Encontra a logo do canal na lista de canais do banco */
export function findChannelLogo(channels: Channel[], epgCanal: string | null | undefined): string | null {
  if (!epgCanal || !channels?.length) return null;
  const extracted = extractChannelNameFromEpg(epgCanal);
  if (!extracted) return null;

  const q = normalizeForMatch(extracted);
  if (!q) return null;

  // Prioridade: match exato, depois parcial (canal do DB contém o nome do EPG)
  const exact = channels.find((c) => normalizeForMatch(c.name || '') === q);
  if (exact?.logo) return exact.logo;

  const partial = channels.find((c) => {
    const cn = normalizeForMatch(c.name || '');
    return cn.includes(q) || q.includes(cn);
  });
  if (partial?.logo) return partial.logo;

  // Fallback: primeiro canal cujo nome começa com o termo
  const startsWith = channels.find((c) =>
    normalizeForMatch(c.name || '').startsWith(q.split(' ')[0] || '')
  );
  return startsWith?.logo ?? null;
}

/** Monta lookup de logo por nome de canal (para uso em FutebolJogos) */
export function buildChannelLogoLookup(channels: Channel[]): (epgCanal: string | null | undefined) => string | null {
  return (epgCanal) => findChannelLogo(channels, epgCanal);
}
