import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useFutebol } from '@/features/futebol/hooks/useFutebol';
import { TabelaBrasileiraoRow, normalizeTeamName, TEAM_LOGO_SVG_OVERRIDES } from '@/features/futebol/services/futebolService';
import { playSelectSound } from '@/utils/soundEffects';
import { FutebolHero, FutebolJogos, FutebolTabela } from '@/features/futebol/components';
import { channelsService } from '@/services/channelsService';
import { buildChannelLogoLookup } from '@/features/futebol/utils/channelLogoLookup';

const PLACEHOLDER_BADGE = '/logored.png';

type TeamBadgeLookup = Record<string, string>;

function normalizeBadgeKey(value: string | null | undefined): string {
  const base = normalizeTeamName(value);
  if (!base) return '';
  return base
    .replace(/saf$/g, '')
    .replace(/fc$/g, '')
    .replace(/futebolclube$/g, '')
    .trim();
}

function normalizeRemoteKey(rawKey: string): string {
  switch (rawKey) {
    case 'Up': case 'DPAD_UP': return 'ArrowUp';
    case 'Down': case 'DPAD_DOWN': return 'ArrowDown';
    case 'Left': case 'DPAD_LEFT': return 'ArrowLeft';
    case 'Right': case 'DPAD_RIGHT': return 'ArrowRight';
    case 'OK': case 'Select': case 'NumpadEnter': case 'Return': return 'Enter';
    case 'GoBack': case 'BrowserBack': case 'Back': return 'Back';
    default: return rawKey;
  }
}

function mergeTableComTimes(tabela: TabelaBrasileiraoRow[], max = 20): TabelaBrasileiraoRow[] {
  return [...tabela]
    .sort((a, b) => {
      const posA = a.posicao ?? Number.MAX_SAFE_INTEGER;
      const posB = b.posicao ?? Number.MAX_SAFE_INTEGER;
      return posA - posB;
    })
    .slice(0, max);
}

/** Remove duplicatas de jogos pelo par (timeA + timeB), sem considerar horário/data */
function deduplicarJogos<T extends { strHomeTeam?: string | null; strAwayTeam?: string | null }>(jogos: T[]): T[] {
  const seen = new Set<string>();
  return jogos.filter((j) => {
    const home = normalizeTeamName(j.strHomeTeam).replace(/saf$/g, '').replace(/fc$/g, '').trim();
    const away = normalizeTeamName(j.strAwayTeam).replace(/saf$/g, '').replace(/fc$/g, '').trim();
    const key = `${home}__${away}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

interface FutebolPageProps {
  onBack?: () => void;
}

const FutebolPage: React.FC<FutebolPageProps> = ({ onBack }) => {
  const navigate = useNavigate();

  // Capturar botão Voltar do controle remoto (Esc/Backspace/Back)
  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const key = normalizeRemoteKey(e.key);
      if (key === 'Escape' || e.key === 'Backspace' || key === 'Back') {
        e.preventDefault();
        e.stopPropagation();
        if (onBack) onBack();
        else navigate('/');
      }
    };
    window.addEventListener('keydown', handleKeyDown, { capture: true });
    return () => window.removeEventListener('keydown', handleKeyDown, { capture: true });
  }, [onBack, navigate]);
  const {
    proximosJogos,
    tabela,
    timesSerieA,
    loading,
    loadingJogos,
    loadingTabela,
    error,
    loadInitial,
    resolverTeamId,
  } = useFutebol();

  const [channelLogoLookup, setChannelLogoLookup] = useState<((epgCanal: string | null | undefined) => string | null) | null>(null);
  useEffect(() => {
    channelsService.loadChannels().then((channels) => {
      setChannelLogoLookup(() => buildChannelLogoLookup(channels));
    });
  }, []);

  const getChannelLogo = useCallback(
    (epgCanal: string | null | undefined) => channelLogoLookup?.(epgCanal) ?? null,
    [channelLogoLookup]
  );

  const badgeLookup = useMemo<TeamBadgeLookup>(() => {
    const map: TeamBadgeLookup = {};
    timesSerieA.forEach((time) => {
      const key = normalizeBadgeKey(time.strTeam);
      if (key && time.strTeamBadge) {
        map[key] = time.strTeamBadge;
      }
      const plain = normalizeTeamName(time.strTeam);
      if (plain && time.strTeamBadge) {
        map[plain] = time.strTeamBadge;
      }
    });
    return map;
  }, [timesSerieA]);

  const cards = useMemo(() => deduplicarJogos(proximosJogos as any[]) as typeof proximosJogos, [proximosJogos]);
  const topTable = useMemo(() => mergeTableComTimes(tabela, 20), [tabela]);

  const teamFilters = useMemo(() => {
    const map = new Map<string, { key: string; teamId: string; name: string; badge: string }>();
    timesSerieA.forEach((team) => {
      const key = normalizeTeamName(team.strTeam);
      if (!key) return;
      map.set(key, {
        key,
        teamId: team.idTeam,
        name: team.strTeam,
        badge: team.strTeamBadge || PLACEHOLDER_BADGE,
      });
    });
    return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
  }, [timesSerieA]);

  const getBadge = useCallback(
    (teamName: string | null, explicitBadge?: string | null): string => {
      if (explicitBadge) return explicitBadge;
      const key = normalizeBadgeKey(teamName);
      const plain = normalizeTeamName(teamName);
      // 1. lookup da tabela de times (TheSportsDB via useFutebol)
      const fromLookup = (key && badgeLookup[key]) || (plain && badgeLookup[plain]) || null;
      if (fromLookup) return fromLookup;
      // 2. overrides SVG locais (20 times Série A) — resposta imediata sem API
      const fromOverride = (key && TEAM_LOGO_SVG_OVERRIDES[key]) || (plain && TEAM_LOGO_SVG_OVERRIDES[plain]) || null;
      if (fromOverride) return fromOverride;
      return PLACEHOLDER_BADGE;
    },
    [badgeLookup]
  );

  const openTeam = useCallback(
    (teamName: string | null, explicitId?: string | null) => {
      const teamId = resolverTeamId(teamName, explicitId || null);
      if (!teamId) return;
      navigate(`/futebol/time/${teamId}`);
    },
    [navigate, resolverTeamId]
  );

  const onSelectCardTeam = useCallback(
    (teamName: string | null, explicitId?: string | null) => {
      playSelectSound();
      openTeam(teamName, explicitId);
    },
    [openTeam]
  );

  return (
    <div className="relative w-full min-h-screen overflow-hidden" style={{ background: 'linear-gradient(180deg, #0f172a 0%, #1e3a5f 30%, #312e81 60%, #4c1d95 100%)' }}>
      <div className="relative z-10 w-full space-y-4 pb-20 animate-fade-in">
        <FutebolHero teamFilters={teamFilters} loadingTeams={loading && !teamFilters.length} onSelectTeam={onSelectCardTeam} />

        <div className="modern-home-content relative z-20 space-y-8">
          {error ? (
            <section className="px-6 md:px-12" data-nav-row="2">
              <div className="rounded-2xl border border-red-400/35 bg-red-500/10 p-6 flex items-center justify-between gap-4">
                <span className="text-red-100 font-semibold">{error}</span>
                <button
                  type="button"
                  onClick={loadInitial}
                  className="px-4 py-2 rounded-lg bg-red-500/20 hover:bg-red-500/30 text-red-100 font-bold"
                >
                  Tentar novamente
                </button>
              </div>
            </section>
          ) : null}

          <section className="px-6 md:px-12" data-nav-row="3" style={{ marginTop: '-10cm' }}>
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-2xl md:text-3xl font-black tracking-tight uppercase italic">Proximos Jogos</h2>
              <span className="text-[11px] uppercase tracking-[0.18em] text-white/50 font-bold">Canal de transmissao ao lado</span>
            </div>
            <FutebolJogos
              jogos={cards}
              loadingJogos={loadingJogos}
              getBadge={getBadge}
              getChannelLogo={getChannelLogo}
              onSelectTeam={onSelectCardTeam}
              onSelectChannel={(canal) => navigate(`/canais?channel=${encodeURIComponent(canal)}`)}
            />
          </section>

          <section className="px-6 md:px-12" data-nav-row="4">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-2xl md:text-3xl font-black tracking-tight uppercase italic">Tabela</h2>
            </div>
            <FutebolTabela tabela={topTable} loadingTabela={loadingTabela} onSelectTeam={onSelectCardTeam} getBadge={getBadge} />
          </section>
        </div>
      </div>

      <style>{`
        .fut-vision-panel {
          background: rgba(255, 255, 255, 0.03);
          backdrop-filter: blur(8px) saturate(120%);
          -webkit-backdrop-filter: blur(8px) saturate(120%);
          border: 1px solid rgba(255, 255, 255, 0.09);
          box-shadow: 0 10px 30px rgba(0, 0, 0, 0.35);
        }

        .fut-vision-card {
          background: rgba(255, 255, 255, 0.03);
          backdrop-filter: blur(8px);
          -webkit-backdrop-filter: blur(8px);
          border: 1px solid rgba(255, 255, 255, 0.08);
          transition: all 0.25s ease;
          border-radius: 1rem;
        }

        .fut-vision-card:hover {
          background: rgba(255, 255, 255, 0.07);
          border-color: rgba(168, 85, 247, 0.35);
          transform: translateY(-2px);
        }

        .fut-team-logo-chip {
          display: flex;
          align-items: center;
          justify-content: center;
          background: rgba(255, 255, 255, 0.07);
          backdrop-filter: blur(8px) saturate(120%);
          -webkit-backdrop-filter: blur(8px) saturate(120%);
          border: 1px solid rgba(255, 255, 255, 0.16);
          box-shadow:
            inset 0 1px 0 rgba(255, 255, 255, 0.2),
            0 8px 20px rgba(10, 5, 20, 0.32);
        }

        .fut-team-logo-chip:hover {
          background: rgba(255, 255, 255, 0.12);
          transform: translateY(-1px) scale(1.05);
          border-color: rgba(168, 85, 247, 0.5);
        }

        .fut-team-shield {
          filter: drop-shadow(0 3px 10px rgba(0, 0, 0, 0.3));
        }

        .fut-banner-logo {
          filter: drop-shadow(0 12px 24px rgba(0, 0, 0, 0.4));
        }
      `}</style>
    </div>
  );
};

export default FutebolPage;

