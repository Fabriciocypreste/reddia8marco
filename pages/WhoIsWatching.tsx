import React, { useState, useEffect, useCallback } from 'react';
import { Plus, Lock, User, Baby, Settings } from 'lucide-react';
import { UserProfile } from '../types';
import { useSpatialNav } from '../hooks/useSpatialNavigation';
import { useAuth } from '../contexts/AuthContext';
import { getProfiles } from '../services/profileService';
import { playSelectSound, playNavigateSound } from '../utils/soundEffects';

interface WhoIsWatchingProps {
  onSelect: (profile: UserProfile) => void;
  onAddProfile?: () => void;
  onManageProfiles?: () => void;
}

const WhoIsWatching: React.FC<WhoIsWatchingProps> = ({
  onSelect,
  onAddProfile,
  onManageProfiles,
}) => {
  const { user } = useAuth();
  const [profiles, setProfiles] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const { setPosition } = useSpatialNav();

  const loadProfiles = useCallback(async () => {
    if (!user) { setLoading(false); return; }
    try {
      setLoading(true);
      const data = await Promise.race([
        getProfiles(user.id),
        new Promise<UserProfile[]>((_, reject) => setTimeout(() => reject(new Error('Timeout')), 10000)),
      ]);
      setProfiles((data?.length ? data : []) as UserProfile[]);
    } catch {
      setProfiles([]);
    } finally {
      setLoading(false);
    }
  }, [user]);

  // Evitar mostrar PLACEHOLDER (Pito/Kids) durante loading — só exibir perfis reais
  const displayProfiles = loading ? [] : profiles;

  useEffect(() => { loadProfiles(); }, [loadProfiles]);

  // TV Box: sinalizar para __dispatchTVKey__ enviar setas ao window
  useEffect(() => {
    (window as any).__whoIsWatchingActive = true;
    return () => { (window as any).__whoIsWatchingActive = false; };
  }, []);

  useEffect(() => {
    if (!loading && displayProfiles.length > 0) {
      setTimeout(() => {
        const firstBtn = document.querySelector('[data-nav-col="0"]') as HTMLElement;
        firstBtn?.focus();
      }, 150);
    }
  }, [loading, displayProfiles.length]);

  const handleProfileClick = (profile: UserProfile) => {
    playSelectSound();
    onSelect(profile);
  };

  const handleAddClick = () => {
    playSelectSound();
    onAddProfile?.();
  };

  const handleManageClick = () => {
    playSelectSound();
    onManageProfiles?.();
  };

  const allItems = [
    ...profiles,
    ...(profiles.length < 5 ? [{ id: '__add__', name: 'Novo Usuário', isKids: false }] : []),
  ] as (UserProfile & { id: string })[];

  return (
    <>
      <div
        className="fixed inset-0 flex flex-col items-center justify-center overflow-hidden text-white antialiased select-none"
        data-nav-row="0"
      >
      {/* Card — mesmo tamanho e efeito vidro do Login */}
      <div className="relative z-10 w-full max-w-110 px-5 scale-[0.65]">
        <div
          className="relative flex w-full flex-col items-center rounded-[44px] p-10 bg-linear-to-br from-purple-900/40 to-indigo-950/65 border-[1.5px] border-purple-400/30 shadow-[0_40px_120px_rgba(0,0,0,0.8),inset_0_1px_0_rgba(255,255,255,0.15)] backdrop-blur-[30px] saturate-150"
        >
          {/* Top highlight line */}
          <div
            className="absolute top-0 left-0 right-0 rounded-t-[44px]"
            style={{
              height: '1px',
              background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.2), transparent)',
            }}
          />

          {/* Header */}
          <div className="mb-8 flex flex-col items-center gap-3 text-center">
            {/* Logo real do projeto */}
            <img
              src="/logored.png"
              alt="Redflix"
              style={{ height: 36, width: 'auto' }}
              className="drop-shadow-[0_0_10px_rgba(255,255,255,0.15)]"
            />
            <h1 className="text-xl font-light tracking-tight text-white/80 md:text-2xl">
              Quem está assistindo?
            </h1>
          </div>

          {/* Profiles row — durante loading: spinner; após: perfis reais (nunca PLACEHOLDER) */}
          <div className="flex w-full flex-wrap justify-center gap-5 md:gap-6 pb-3">
            {loading ? (
              <div className="flex flex-col items-center gap-4 py-8">
                <div className="w-12 h-12 border-4 border-[#A855F7]/30 border-t-[#A855F7] rounded-full animate-spin" />
                <p className="text-white/50 text-sm">Carregando perfis...</p>
              </div>
            ) : (
            <>
                {displayProfiles.map((profile, idx) => (
                  <button
                    key={profile.id}
                    type="button"
                    onClick={() => handleProfileClick(profile)}
                    onFocus={() => { playNavigateSound(); setPosition(0, idx); }}
                    onKeyDown={(e) => {
                      if (e.key === 'ArrowLeft' && idx > 0) {
                        e.preventDefault();
                        (document.querySelector(`[data-nav-col="${idx - 1}"]`) as HTMLElement)?.focus();
                      }
                      if (e.key === 'ArrowRight') {
                        e.preventDefault();
                        (document.querySelector(`[data-nav-col="${idx + 1}"]`) as HTMLElement)?.focus();
                      }
                      if (e.key === 'ArrowDown') {
                        e.preventDefault();
                        (document.querySelector('[data-nav-col="manage-btn"]') as HTMLElement)?.focus();
                      }
                    }}
                    tabIndex={0}
                    data-nav-item
                    data-nav-col={idx}
                    className="profile-select-card group flex flex-col items-center gap-2 outline-none focus:outline-none"
                  >
                    {/* Avatar circle — 100% maior (88px) */}
                    <div
                      className="relative overflow-hidden rounded-full border-2 border-white/5 ring-1 ring-white/10"
                      style={{ width: 88, height: 88 }}
                    >
                      {profile.avatar ? (
                        <img
                          src={profile.avatar}
                          alt={profile.name}
                          className="h-full w-full object-cover object-[center_25%] opacity-90"
                        />
                      ) : (
                        <div className={`w-full h-full ${profile.avatarColor || 'bg-gray-600'} flex items-center justify-center`}>
                          {profile.isKids
                            ? <Baby size={32} className="text-white/90" />
                            : <User size={32} className="text-white/90" />}
                        </div>
                      )}
                      {profile.parentalPin && (
                        <div className="absolute top-1 right-1 p-0.5 rounded-full bg-black/60 backdrop-blur-sm">
                          <Lock size={20} className="text-white/80" />
                        </div>
                      )}
                    </div>

                    <span className="text-sm font-medium text-white/50 group-hover:text-white group-focus:text-white">
                      {profile.name}
                    </span>
                  </button>
                ))}

                {/* Add profile */}
                {displayProfiles.length < 5 && (
                  <button
                    type="button"
                    onClick={handleAddClick}
                    onFocus={() => { playNavigateSound(); setPosition(0, displayProfiles.length); }}
                    onKeyDown={(e) => {
                      if (e.key === 'ArrowLeft') {
                        e.preventDefault();
                        (document.querySelector(`[data-nav-col="${displayProfiles.length - 1}"]`) as HTMLElement)?.focus();
                      }
                      if (e.key === 'ArrowDown') {
                        e.preventDefault();
                        (document.querySelector('[data-nav-col="manage-btn"]') as HTMLElement)?.focus();
                      }
                    }}
                    tabIndex={0}
                    data-nav-item
                    data-nav-col={displayProfiles.length}
                    className="profile-select-card group flex flex-col items-center gap-2 outline-none focus:outline-none"
                  >
                    <div
                      className="flex items-center justify-center rounded-full border-2 border-white/5 bg-white/5 ring-1 ring-white/10 group-hover:bg-white/10"
                      style={{ width: 88, height: 88 }}
                    >
                      <Plus size={34} className="text-white/40 group-hover:text-white/80" />
                    </div>
                    <span className="text-sm font-medium text-white/50 group-hover:text-white group-focus:text-white">
                      Novo Usuário
                    </span>
                  </button>
                )}
            </>
            )}
          </div>

          {/* Manage profiles button */}
          <div className="mt-7 flex items-center justify-center">
            <button
              onClick={handleManageClick}
              onFocus={() => playNavigateSound()}
              tabIndex={0}
              data-nav-item
              data-nav-col="manage-btn"
              onKeyDown={(e) => {
                if (e.key === 'ArrowUp') {
                  e.preventDefault();
                  (document.querySelector('[data-nav-col="0"]') as HTMLElement)?.focus();
                }
              }}
              className="group relative flex items-center gap-1.5 overflow-hidden rounded-full border border-white/5 bg-white/5 px-6 py-2 text-xs font-medium text-white/60 hover:border-white/20 hover:bg-white/10 hover:text-white/90 focus:border-white/20 focus:bg-white/10 focus:text-white/90 focus:outline-none active:scale-95"
            >
              <Settings size={13} className="opacity-70" />
              <span className="tracking-wide">Gerenciar Perfis</span>
              <div className="absolute inset-0 -z-10 bg-linear-to-r from-transparent via-white/5 to-transparent opacity-0 group-hover:opacity-100" />
            </button>
          </div>
        </div>

        {/* Reflexo inferior — igual ao Login */}
        <div
          className="mx-auto mt-10 w-[80%] h-12 rounded-full opacity-20 pointer-events-none bg-linear-to-b from-purple-400/40 to-transparent blur-[30px]"
        />
      </div>
      </div>
    </>
  );
};

export default WhoIsWatching;
