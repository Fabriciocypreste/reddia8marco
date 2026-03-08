import React, { memo, useEffect, useState } from 'react';

const FOOTBALL_BANNER_VIDEO_ID = 'tXVf_5VSvQo';
const FOOTBALL_BANNER_VIDEO_URL = `https://www.youtube.com/embed/${FOOTBALL_BANNER_VIDEO_ID}?autoplay=1&mute=1&controls=0&showinfo=0&rel=0&loop=1&playlist=${FOOTBALL_BANNER_VIDEO_ID}&modestbranding=1&iv_load_policy=3&disablekb=1`;
const FOOTBALL_BANNER_THUMB_URL = `https://i.ytimg.com/vi/${FOOTBALL_BANNER_VIDEO_ID}/maxresdefault.jpg`;
const PLACEHOLDER_BADGE = '/logored.webp';

export interface FutebolTeamFilter {
  key: string;
  teamId: string;
  name: string;
  badge: string;
}

interface FutebolHeroProps {
  teamFilters: FutebolTeamFilter[];
  loadingTeams: boolean;
  onSelectTeam: (teamName: string | null, explicitId?: string | null) => void;
}

const FutebolHeroComponent: React.FC<FutebolHeroProps> = ({
  teamFilters,
  loadingTeams,
  onSelectTeam,
}) => {
  const [videoEnabled, setVideoEnabled] = useState(false);
  const [videoReady, setVideoReady] = useState(false);

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      setVideoEnabled(true);
    }, 2000);
    return () => window.clearTimeout(timeout);
  }, []);

  return (
    <div className="mt-0 relative z-0 w-full flex flex-col" style={{ height: '100vh', minHeight: '100vh' }}>
      <div
        className="flex-1 min-h-0 overflow-hidden relative"
        data-nav-row="0"
        onClick={() => setVideoEnabled(true)}
      >
        <div className="absolute inset-0 bg-black">
          <div
            className={`absolute inset-0 bg-cover bg-center transition-opacity duration-300 ${videoReady ? 'opacity-0' : 'opacity-100'}`}
            style={{ backgroundImage: `url('${FOOTBALL_BANNER_THUMB_URL}')` }}
          />

          {videoEnabled ? (
            <iframe
              title="Banner Futebol"
              className={`absolute pointer-events-none left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[177.78vh] h-[56.25vw] min-w-full min-h-full transition-opacity duration-500 ${
                videoReady ? 'opacity-100' : 'opacity-0'
              }`}
              src={FOOTBALL_BANNER_VIDEO_URL}
              frameBorder="0"
              allow="autoplay; encrypted-media; picture-in-picture"
              onLoad={() => setVideoReady(true)}
            />
          ) : null}
        </div>

        <div className="absolute inset-0 bg-gradient-to-r from-black/85 via-black/45 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent" />

        <div className="absolute inset-0 flex items-center justify-center px-6 md:px-12">
          <img
            src="/jogos-do-dia.png"
            alt="Jogos do Dia"
            className="w-[28%] md:w-[20%] min-w-[170px] max-w-[280px] object-contain fut-banner-logo"
            loading="eager"
          />
        </div>
      </div>

      <div
        className="w-full flex-shrink-0 py-3"
        style={{
          background: 'linear-gradient(180deg, #140A2E 0%, #2A1158 50%, #140A2E 100%)',
        }}
        data-nav-row="1"
      >
        <div className="px-6 md:px-12">
          <div className="grid grid-cols-10 gap-3 justify-center py-2 max-w-[980px] mx-auto">
            {teamFilters.map((team) => (
              <button
                key={team.key}
                type="button"
                onClick={() => onSelectTeam(team.name, team.teamId)}
                title={team.name}
                aria-label={`Abrir página de ${team.name}`}
                data-nav-item
                className="fut-team-logo-chip size-14 rounded-full transition-all"
              >
                <img src={team.badge || PLACEHOLDER_BADGE} alt={team.name} className="size-10 object-contain fut-team-shield" loading="lazy" />
              </button>
            ))}

            {!teamFilters.length && loadingTeams ? (
              <div className="h-10 px-4 rounded-full border border-white/20 bg-white/10 text-[11px] font-bold text-white/80 flex items-center col-span-10 justify-center">
                Carregando times...
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
};

export const FutebolHero = memo(FutebolHeroComponent);

