import React from 'react';
import StreamingPlatforms from './StreamingPlatforms';
import { platforms } from './StreamingPlatforms';

interface PlatformFilterBannerProps {
  platformName: string;
  onClearFilter: () => void;
  onSelectPlatform: (name: string) => void;
  showClearButton?: boolean;
}

const PlatformFilterBanner: React.FC<PlatformFilterBannerProps> = ({
  platformName,
  onClearFilter,
  onSelectPlatform,
  showClearButton = true,
}) => {
  const platform = platforms.find(p => p.name === platformName);
  const bgColor = platform?.brandColor ?? '#1a1a2e';

  return (
    <div className="w-full" data-nav-row="2">
      {/* Banner com cor da marca + logo centralizada em branco — altura 60vh (40% menor) */}
      <div
        className="relative z-0 w-full flex items-center justify-center overflow-hidden"
        style={{ backgroundColor: bgColor, minHeight: '60vh', height: '60vh' }}
      >
        <div className="absolute inset-0 bg-black/10" />
        <div className="relative z-10 flex flex-col items-center gap-6">
          <div className="w-[208px] h-[104px] md:w-[291px] md:h-[146px] flex items-center justify-center">
            {platform?.logo ? (
              <img
                src={platform.logo}
                alt={platformName}
                className={`w-full h-full object-contain filter ${platformName === 'Pluto TV' ? 'brightness-0 drop-shadow-[0_2px_8px_rgba(0,0,0,0.3)]' : 'brightness-0 invert drop-shadow-[0_0_20px_rgba(255,255,255,0.4)]'}`}
              />
            ) : (
              <span className="text-3xl md:text-4xl font-black text-white uppercase tracking-tight drop-shadow-lg">{platformName}</span>
            )}
          </div>
          {showClearButton && (
            <button
              onClick={onClearFilter}
              tabIndex={0}
              onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); onClearFilter(); } }}
              className="px-8 py-3 rounded-full text-xs font-black uppercase tracking-[0.3em] bg-white/20 hover:bg-white/30 border border-white/40 text-white transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-white/50"
            >
              Limpar Filtro
            </button>
          )}
        </div>
      </div>
      {/* Barra de plataformas — fundo sólido da cor do banner para o background escuro começar abaixo das logos */}
      <div
        className="w-full flex items-center justify-center py-3 -mt-[56px] relative z-20"
        style={{ backgroundColor: bgColor }}
        data-nav-row="2"
      >
        <StreamingPlatforms onSelectPlatform={(name) => name === platformName ? onClearFilter() : onSelectPlatform(name)} />
      </div>
    </div>
  );
};

export default PlatformFilterBanner;
