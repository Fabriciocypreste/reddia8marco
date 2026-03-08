import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown } from 'lucide-react';
import { playSelectSound } from '../utils/soundEffects';

interface GenreFilterProps {
  genres: string[];
  selectedGenre: string | null;
  onSelectGenre: (genre: string | null) => void;
  label?: string;
}

const GenreFilter: React.FC<GenreFilterProps> = ({
  genres,
  selectedGenre,
  onSelectGenre,
  label = 'Gêneros',
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelect = (genre: string | null) => {
    playSelectSound();
    onSelectGenre(genre);
    setIsOpen(false);
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => {
          playSelectSound();
          setIsOpen((o) => !o);
        }}
        className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 backdrop-blur-xl border border-[rgba(168,85,247,0.35)] text-white font-medium text-sm transition-all focus:outline-none focus:ring-2 focus:ring-[#a855f7]/50 shadow-[0_0_20px_rgba(168,85,247,0.15)]"
      >
        <span>{label}</span>
        <ChevronDown className={`w-4 h-4 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && (
        <div className="absolute top-full left-0 mt-2 min-w-[320px] max-w-[420px] rounded-xl backdrop-blur-2xl bg-black/30 border border-[rgba(168,85,247,0.4)] shadow-[0_8px_32px_rgba(0,0,0,0.4),0_0_0_1px_rgba(168,85,247,0.2),0_0_40px_rgba(168,85,247,0.1)] z-50 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200">
          <div className="p-4 max-h-[320px] overflow-y-auto">
            <div className="grid grid-cols-3 gap-x-6 gap-y-2">
              <button
                type="button"
                onClick={() => handleSelect(null)}
                className={`text-left py-2 px-2 text-sm font-medium transition-colors rounded-lg ${
                  !selectedGenre
                    ? 'text-[#c084fc] bg-[rgba(168,85,247,0.2)] border border-[rgba(168,85,247,0.4)]'
                    : 'text-white hover:text-[#d8b4fe] hover:bg-white/5'
                }`}
              >
                Todos
              </button>
              {genres.map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => handleSelect(g)}
                  className={`text-left py-2 px-2 text-sm font-medium transition-colors rounded-lg truncate ${
                    selectedGenre === g
                      ? 'text-[#c084fc] bg-[rgba(168,85,247,0.2)] border border-[rgba(168,85,247,0.4)]'
                      : 'text-white hover:text-[#d8b4fe] hover:bg-white/5'
                  }`}
                >
                  {g}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default React.memo(GenreFilter);
