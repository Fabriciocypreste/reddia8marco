import React, { useState } from 'react';
import { playSelectSound } from '@/utils/soundEffects';
import { isTVBox } from '@/utils/tvBoxDetector';

export const platforms = [
  { name: 'Netflix', id: 8, logo: 'https://upload.wikimedia.org/wikipedia/commons/0/08/Netflix_2015_logo.svg', brandColor: '#E50914' },
  { name: 'Prime Video', id: 119, logo: 'https://upload.wikimedia.org/wikipedia/commons/1/11/Amazon_Prime_Video_logo.svg', brandColor: '#00A8E1' },
  { name: 'Disney+', id: 337, logo: 'https://upload.wikimedia.org/wikipedia/commons/3/3e/Disney%2B_logo.svg', brandColor: '#0063E5' },
  { name: 'Max', id: 1899, logo: 'https://upload.wikimedia.org/wikipedia/commons/c/ce/Max_logo.svg', brandColor: '#002BE7' },
  { name: 'Globoplay', id: 307, logo: 'https://upload.wikimedia.org/wikipedia/commons/5/58/Globoplay_2018.svg', brandColor: '#FF6B00' },
  { name: 'Apple TV+', id: 350, logo: 'https://upload.wikimedia.org/wikipedia/commons/2/28/Apple_TV_Plus_Logo.svg', brandColor: '#000000' },
  { name: 'Paramount+', id: 531, logo: 'https://upload.wikimedia.org/wikipedia/commons/a/a5/Paramount_Plus.svg', brandColor: '#0064FF' },
  { name: 'HBO Max', id: 384, logo: 'https://upload.wikimedia.org/wikipedia/commons/1/17/HBO_Max_Logo.svg', brandColor: '#B41E78' },
  { name: 'Pluto TV', id: 300, logo: 'https://upload.wikimedia.org/wikipedia/commons/c/c3/Pluto_TV_logo_2024.svg', brandColor: '#FFD400' },
  { name: 'Crunchyroll', id: 283, logo: 'https://upload.wikimedia.org/wikipedia/commons/0/08/Crunchyroll_Logo.png', brandColor: '#F47521' },
  { name: 'Claro Video', id: 167, logo: 'https://www.clarotvmais.com.br/campanhas/appclarotvmais/assets/images/logo-claro-tv-white.svg', brandColor: '#E60000' },
  { name: 'Warner Bros', id: null, logo: 'https://upload.wikimedia.org/wikipedia/commons/6/64/Warner_Bros_logo.svg', brandColor: '#0047AB' },
];

interface StreamingPlatformsProps {
  onSelectPlatform?: (platformName: string) => void;
}

/** Pausa animação em TV Box, APK (Capacitor) ou quando deviceDetector adicionou tv-box-mode */
function shouldPauseLogos(): boolean {
  if (typeof document === 'undefined') return false;
  const el = document.documentElement;
  return isTVBox() || el.classList.contains('tv-box-mode') || typeof (window as any).Capacitor !== 'undefined';
}

const StreamingPlatforms: React.FC<StreamingPlatformsProps> = ({ onSelectPlatform }) => {
  const [paused, setPaused] = useState(false);
  const animPaused = paused || shouldPauseLogos();
  // Triplicar para loop visual contínuo
  const tripled = [...platforms, ...platforms, ...platforms];

  return (
    <div className="relative z-20 overflow-hidden flex flex-col w-full py-3 -mt-[0.3cm]">
      <div className="relative flex items-center justify-center w-full z-10">
        <div className="relative w-full mx-auto flex items-center justify-center">
          <div className="relative w-full overflow-hidden">
            {/* Gradientes de fade nas bordas */}
            <div className="absolute left-0 top-0 bottom-0 w-16 z-10 pointer-events-none bg-gradient-to-r from-black/60 to-transparent" />
            <div className="absolute right-0 top-0 bottom-0 w-16 z-10 pointer-events-none bg-gradient-to-l from-black/60 to-transparent" />
            <div className={`platform-track flex gap-2.5 py-3 px-5 ${animPaused ? 'platform-paused' : ''}`} data-nav-row={2}>
              {tripled.map((platform, index) => (
                <div
                  key={`${platform.name}-${index}`}
                  onClick={() => { playSelectSound(); onSelectPlatform?.(platform.name); }}
                  onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); playSelectSound(); onSelectPlatform?.(platform.name); } }}
                  onFocus={() => setPaused(true)}
                  onBlur={() => setPaused(false)}
                  tabIndex={0}
                  role="button"
                  data-nav-item
                  data-nav-col={index}
                  className={`shrink-0 w-[90px] h-[53px] rounded-2xl flex items-center justify-center p-2.5 cursor-pointer transition-all duration-300 ease-out
                    bg-white/5 hover:bg-white/10 border border-white/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A855F7]/50 focus-visible:ring-offset-2 focus-visible:ring-offset-transparent
                    focus-visible:bg-[#A855F7]/20`}
                >
                  <img
                    src={platform.logo}
                    alt={platform.name}
                    loading="lazy"
                    className="w-full h-full object-contain filter brightness-0 invert opacity-100 transition-opacity duration-300"
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
      <style>{`
        @keyframes scroll {
          0% { transform: translateX(0); }
          100% { transform: translateX(calc(-100% / 3)); }
        }
        .platform-track {
          animation: scroll 40s linear infinite;
        }
        .platform-track:hover,
        .platform-track:focus-within,
        .platform-paused {
          animation-play-state: paused;
        }
      `}</style>
    </div>
  );
};

export default StreamingPlatforms;
