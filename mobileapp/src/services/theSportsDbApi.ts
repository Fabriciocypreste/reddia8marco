/**
 * services/theSportsDbApi.ts
 * Integração com TheSportsDB para logos, eventos e dados de competições brasileiras.
 * API Key padrão usada: 123
 *
 * League IDs:
 *  - Brazilian Serie A: 4351
 *  - Copa do Brasil: 4725
 *  - Copa Libertadores: 4501
 */

const API_BASE = 'https://www.thesportsdb.com/api/v1/json/123';

/* ═══════════════════════════════════════════════════════
   TYPES
   ═══════════════════════════════════════════════════════ */

export interface SportsDbTeam {
  idTeam: string;
  strTeam: string;
  strTeamShort: string;
  strTeamAlternate: string;
  strBadge: string;      // escudo (com fundo)
  strLogo: string;       // logo (sem fundo — transparente)
  strCountry: string;
  strLeague: string;
  strStadium: string;
  strColour1: string;
  strColour2: string;
  strEquipment: string;
  strFanart1: string;
  strBanner: string;
}

export interface SportsDbEvent {
  idEvent: string;
  strEvent: string;
  strLeague: string;
  strSeason: string;
  strHomeTeam: string;
  strAwayTeam: string;
  intHomeScore: string | null;
  intAwayScore: string | null;
  intRound: string;
  dateEvent: string;
  strTime: string;
  strTimestamp: string;
  strStatus: string;
  strVenue: string;
  strThumb: string;
  strHomeTeamBadge: string;
  strAwayTeamBadge: string;
  strPostponed: string;
  idHomeTeam: string;
  idAwayTeam: string;
}

export interface SportsDbPlayer {
  idPlayer: string;
  strPlayer: string | null;
  strNationality?: string | null;
  strNumber?: string | null;
  strPosition?: string | null;
  strCutout?: string | null;
  strThumb?: string | null;
  intGoals?: string | number | null;
}

export interface TeamBadgeMap {
  [teamName: string]: {
    badge: string;  // escudo com fundo
    logo: string;   // logo sem fundo
  };
}

/* ═══════════════════════════════════════════════════════
   CACHE
   ═══════════════════════════════════════════════════════ */

const cache: Record<string, { data: any; ts: number }> = {};
const CACHE_TTL = 30 * 60 * 1000; // 30 min

async function cachedFetch<T>(url: string): Promise<T | null> {
  const now = Date.now();
  if (cache[url] && now - cache[url].ts < CACHE_TTL) {
    return cache[url].data as T;
  }
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const data = await res.json();
    cache[url] = { data, ts: now };
    return data as T;
  } catch (err) {
    console.warn('[TheSportsDB] fetch error:', url, err);
    return null;
  }
}

/* ═══════════════════════════════════════════════════════
   API CALLS
   ═══════════════════════════════════════════════════════ */

/** Busca todos os times de uma liga */
export async function getTeamsByLeague(leagueName: string): Promise<SportsDbTeam[]> {
  const data = await cachedFetch<{ teams: SportsDbTeam[] | null }>(
    `${API_BASE}/search_all_teams.php?l=${encodeURIComponent(leagueName)}`
  );
  return data?.teams || [];
}

/** Busca próximos eventos de uma liga (por ID) */
export async function getNextEvents(leagueId: number): Promise<SportsDbEvent[]> {
  const data = await cachedFetch<{ events: SportsDbEvent[] | null }>(
    `${API_BASE}/eventsnextleague.php?id=${leagueId}`
  );
  return data?.events || [];
}

/** Busca últimos eventos (resultados) de uma liga (por ID) */
export async function getLastEvents(leagueId: number): Promise<SportsDbEvent[]> {
  const data = await cachedFetch<{ events: SportsDbEvent[] | null }>(
    `${API_BASE}/eventspastleague.php?id=${leagueId}`
  );
  return data?.events || [];
}

/** Busca eventos por rodada */
export async function getEventsByRound(leagueId: number, round: number, season: string): Promise<SportsDbEvent[]> {
  const data = await cachedFetch<{ events: SportsDbEvent[] | null }>(
    `${API_BASE}/eventsround.php?id=${leagueId}&r=${round}&s=${season}`
  );
  return data?.events || [];
}

/** Busca tabela de classificação */
export async function getStandings(leagueId: number, season: string): Promise<any[]> {
  const data = await cachedFetch<{ table: any[] | null }>(
    `${API_BASE}/lookuptable.php?l=${leagueId}&s=${season}`
  );
  return data?.table || [];
}

/** Busca time por nome */
export async function searchTeam(teamName: string): Promise<SportsDbTeam | null> {
  const data = await cachedFetch<{ teams: SportsDbTeam[] | null }>(
    `${API_BASE}/searchteams.php?t=${encodeURIComponent(teamName)}`
  );
  return data?.teams?.[0] || null;
}

export async function getTeamById(teamId: string): Promise<SportsDbTeam | null> {
  const data = await cachedFetch<{ teams: SportsDbTeam[] | null }>(
    `${API_BASE}/lookupteam.php?id=${encodeURIComponent(teamId)}`
  );
  return data?.teams?.[0] || null;
}

export async function getTeamPlayers(teamId: string): Promise<SportsDbPlayer[]> {
  const data = await cachedFetch<{ player: SportsDbPlayer[] | null }>(
    `${API_BASE}/lookup_all_players.php?id=${encodeURIComponent(teamId)}`
  );
  return data?.player || [];
}

export async function getTeamNextEvents(teamId: string): Promise<SportsDbEvent[]> {
  const data = await cachedFetch<{ events: SportsDbEvent[] | null }>(
    `${API_BASE}/eventsnext.php?id=${encodeURIComponent(teamId)}`
  );
  return data?.events || [];
}

export async function getTeamLastEvents(teamId: string): Promise<SportsDbEvent[]> {
  const data = await cachedFetch<{ results: SportsDbEvent[] | null }>(
    `${API_BASE}/eventslast.php?id=${encodeURIComponent(teamId)}`
  );
  return (data as any)?.events || (data as any)?.results || [];
}

/* ═══════════════════════════════════════════════════════
   BADGE MAP BUILDER
   ═══════════════════════════════════════════════════════ */

/** Constrói mapa de nomes de times → { badge, logo } para uso no TeamLogo */
export async function buildTeamBadgeMap(leagueName: string): Promise<TeamBadgeMap> {
  const teams = await getTeamsByLeague(leagueName);
  const map: TeamBadgeMap = {};
  
  for (const team of teams) {
    const names = [
      team.strTeam,
      ...(team.strTeamAlternate ? team.strTeamAlternate.split(',').map(n => n.trim()).filter(Boolean) : []),
    ];
    
    const entry = {
      badge: team.strBadge || '',
      logo: team.strLogo || team.strBadge || '',
    };
    
    for (const name of names) {
      map[name] = entry;
    }
    
    // Aliases comuns para times brasileiros
    const aliases: Record<string, string[]> = {
      'Athletico Paranaense': ['Athletico-PR', 'Athletico PR', 'CAP'],
      'Atlético Mineiro': ['Atlético-MG', 'Atlético MG', 'Galo'],
      'Vasco da Gama': ['Vasco'],
      'Red Bull Bragantino': ['RB Bragantino', 'Bragantino'],
      'São Paulo': ['São Paulo FC', 'SPFC'],
      'Palmeiras': ['Verdão'],
      'Flamengo': ['Mengão'],
      'Corinthians': ['Timão'],
      'Santos': ['Peixe'],
      'Botafogo': ['Glorioso'],
      'Internacional': ['Inter'],
      'Cruzeiro': ['Raposa'],
      'Grêmio': ['Tricolor Gaúcho'],
      'Fluminense': ['Flu', 'Tricolor'],
      'Fortaleza': ['Leão'],
      'Bahia': ['Tricolor de Aço'],
      'Vitória': ['Leão da Barra'],
      'Sport': ['Sport Recife'],
      'Chapecoense': ['Chape'],
      'Coritiba': ['Coxa'],
      'Remo': ['Leão Azul'],
      'Mirassol': ['Leão da Alta'],
      'Ceará': ['Vozão'],
      'Juventude': ['Juve'],
    };
    
    if (aliases[team.strTeam]) {
      for (const alias of aliases[team.strTeam]) {
        map[alias] = entry;
      }
    }
  }
  
  return map;
}

/* ═══════════════════════════════════════════════════════
   LEAGUE IDS
   ═══════════════════════════════════════════════════════ */

export const LEAGUE_IDS = {
  BRASILEIRAO_A: 4351,
  COPA_DO_BRASIL: 4725,
  COPA_LIBERTADORES: 4501,
};

export const LEAGUE_NAMES = {
  BRASILEIRAO_A: 'Brazilian Serie A',
  COPA_DO_BRASIL: 'Copa do Brasil',
  COPA_LIBERTADORES: 'Copa Libertadores',
};

/* ═══════════════════════════════════════════════════════
   SELEÇÃO BRASILEIRA
   ═══════════════════════════════════════════════════════ */

/** Busca dados da Seleção Brasileira */
export async function getBrazilNationalTeam(): Promise<SportsDbTeam | null> {
  return searchTeam('Brazil');
}

/** Busca próximos jogos da Seleção Brasileira (via eventos do time) */
export async function getBrazilNextEvents(): Promise<SportsDbEvent[]> {
  const team = await getBrazilNationalTeam();
  if (!team) return [];
  const data = await cachedFetch<{ events: SportsDbEvent[] | null }>(
    `${API_BASE}/eventsnext.php?id=${team.idTeam}`
  );
  return data?.events || [];
}

/** Busca últimos jogos da Seleção Brasileira */
export async function getBrazilLastEvents(): Promise<SportsDbEvent[]> {
  const team = await getBrazilNationalTeam();
  if (!team) return [];
  const data = await cachedFetch<{ events: SportsDbEvent[] | null }>(
    `${API_BASE}/eventslast.php?id=${team.idTeam}`
  );
  return data?.events || [];
}
