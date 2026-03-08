import React, { useState, useEffect, useRef, useCallback } from 'react';
import { ChevronRight, Smile, Crown, Trophy, Play, Film, Tv, Globe, Radio, Music, BookOpen, Heart, Flame, Search } from 'lucide-react';

const CATEGORIES = [
  { id: 'globo', name: 'GLOBO', icon: Globe, count: 12, channels: [] },
  { id: 'abertos', name: 'ABERTOS', icon: Tv, count: 10, channels: [
      { id: 'sbt', number: '1', name: 'SBT', program: 'Programa do Ratinho', logo: 'https://i.postimg.cc/7hpBRrwD/sbt1.png', video: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4' },
      { id: 'record', number: '2', name: 'Record', program: 'A Fazenda', logo: 'https://i.postimg.cc/jdyjDqp6/record1.png', video: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/TearsOfSteel.mp4' },
      { id: 'bandtv', number: '3', name: 'Band', program: 'MasterChef', logo: 'https://i.postimg.cc/SKhL10tL/band.png', video: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4' },
  ] },
  { id: 'esportes', name: 'ESPORTES', icon: Radio, count: 24, channels: [
      { id: 'bs1', number: '1', name: 'Band Sports FHD', program: 'AMG Cup: 1ª Etapa Interlagos: Corridas 1 e 2 - VT', logo: 'https://techzzi.site/logos/esportes/bandsports.png', video: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4' },
      { id: 'bs2', number: '2', name: 'Band Sports HD', program: 'AMG Cup: 1ª Etapa Interlagos: Corridas 1 e 2 - VT', logo: 'https://techzzi.site/logos/esportes/bandsports.png', video: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4' },
      { id: 'cb1', number: '3', name: 'Combate FHD', program: 'Muay Thai Reprise...', logo: 'https://techzzi.site/logos/esportesppv/combate.png', video: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/TearsOfSteel.mp4' },
      { id: 'cb2', number: '4', name: 'Combate HD', program: 'Muay Thai Reprise...', logo: 'https://techzzi.site/logos/esportesppv/combate.png', video: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4' },
      { id: 'espn1', number: '5', name: 'ESPN 1 4K', program: 'VT - Newell\'s Old Boy...', logo: 'https://techzzi.site/logos/esportes/espn.png', video: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4' },
      { id: 'espn2', number: '6', name: 'ESPN 1 HD', program: 'VT - Newell\'s Old Boy...', logo: 'https://techzzi.site/logos/esportes/espn.png', video: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4' },
      { id: 'espn3', number: '7', name: 'ESPN 2 FHD', program: 'SportsCenter', logo: 'https://techzzi.site/logos/esportes/espn2.png', video: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/TearsOfSteel.mp4' },
      { id: 'espn4', number: '8', name: 'ESPN 2 HD', program: 'SportsCenter', logo: 'https://techzzi.site/logos/esportes/espn2.png', video: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4' },
  ] },
  { id: 'esportes_ppv', name: 'ESPORTES PPV', icon: Trophy, count: 18, channels: [] },
  { id: 'premiere', name: 'PREMIERE', icon: Crown, count: 16, channels: [] },
  { id: 'filmes', name: 'FILMES E SÉRIES', icon: Film, count: 45, channels: [] },
  { id: 'noticias', name: 'NOTÍCIAS', icon: Radio, count: 15, channels: [] },
  { id: 'infantil', name: 'INFANTIL', icon: Smile, count: 25, channels: [] },
  { id: 'variedades', name: 'VARIEDADES', icon: Tv, count: 30, channels: [] },
  { id: 'documentarios', name: 'DOCUMENTÁRIOS', icon: BookOpen, count: 20, channels: [] },
  { id: 'musica', name: 'MÚSICA', icon: Music, count: 10, channels: [] },
  { id: 'religiosos', name: 'RELIGIOSOS', icon: Heart, count: 15, channels: [] },
  { id: 'adulto', name: 'ADULTO XXX', icon: Flame, count: 5, channels: [] },
];

export default function App() {
  const [uiState, setUiState] = useState<'menu' | 'epg' | 'hidden'>('menu');
  const [isSidebarHovered, setIsSidebarHovered] = useState(false);
  const [openCategory, setOpenCategory] = useState<string | null>('esportes');
  const [selectedChannel, setSelectedChannel] = useState(CATEGORIES[2].channels[0]);
  const [isLoading, setIsLoading] = useState(false);
  const [logoError, setLogoError] = useState(false);

  // Keyboard Navigation State
  const [focusArea, setFocusArea] = useState<'categories' | 'channels'>('categories');
  const [focusedCategory, setFocusedCategory] = useState<string>('esportes');
  const [focusedChannel, setFocusedChannel] = useState<string | null>(CATEGORIES[2].channels[0].id);

  const idleTimerRef = useRef<NodeJS.Timeout | null>(null);
  const epgTimerRef = useRef<NodeJS.Timeout | null>(null);

  const resetTimers = useCallback(() => {
    if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
    if (epgTimerRef.current) clearTimeout(epgTimerRef.current);

    setUiState('menu');

    idleTimerRef.current = setTimeout(() => {
      setUiState('epg');
      epgTimerRef.current = setTimeout(() => {
        setUiState('hidden');
      }, 15000);
    }, 5000);
  }, []);

  useEffect(() => {
    if (isSidebarHovered) {
      if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
      if (epgTimerRef.current) clearTimeout(epgTimerRef.current);
      setUiState('menu');
    } else {
      resetTimers();
    }
  }, [isSidebarHovered, resetTimers]);

  useEffect(() => {
    const handleActivity = (e: MouseEvent | KeyboardEvent) => {
      if (!isSidebarHovered) {
        resetTimers();
      }
    };

    window.addEventListener('mousemove', handleActivity);
    window.addEventListener('click', handleActivity);
    
    return () => {
      window.removeEventListener('mousemove', handleActivity);
      window.removeEventListener('click', handleActivity);
      if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
      if (epgTimerRef.current) clearTimeout(epgTimerRef.current);
    };
  }, [isSidebarHovered, resetTimers]);

  // Keyboard Navigation Logic
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      resetTimers();

      if (uiState !== 'menu' || !isSidebarHovered) {
        setUiState('menu');
        setIsSidebarHovered(true);
        setFocusArea('categories');
        return;
      }

      const catIndex = CATEGORIES.findIndex(c => c.id === focusedCategory);
      const activeCat = CATEGORIES[catIndex];
      const channels = activeCat?.channels || [];
      const chanIndex = channels.findIndex(c => c.id === focusedChannel);

      const key = e.key;
      const isUp = key === 'ArrowUp' || key === 'Up';
      const isDown = key === 'ArrowDown' || key === 'Down';
      const isLeft = key === 'ArrowLeft' || key === 'Left';
      const isRight = key === 'ArrowRight' || key === 'Right';
      const isEnter = key === 'Enter' || key === 'OK';

      if (isUp) {
        e.preventDefault();
        if (focusArea === 'categories') {
          const nextIdx = catIndex > 0 ? catIndex - 1 : CATEGORIES.length - 1;
          setFocusedCategory(CATEGORIES[nextIdx].id);
          setOpenCategory(CATEGORIES[nextIdx].id);
          if (CATEGORIES[nextIdx].channels.length > 0) {
            setFocusedChannel(CATEGORIES[nextIdx].channels[0].id);
          }
        } else if (focusArea === 'channels') {
          if (channels.length > 0) {
            const nextIdx = chanIndex > 0 ? chanIndex - 1 : channels.length - 1;
            setFocusedChannel(channels[nextIdx].id);
          }
        }
      } else if (isDown) {
        e.preventDefault();
        if (focusArea === 'categories') {
          const nextIdx = catIndex < CATEGORIES.length - 1 ? catIndex + 1 : 0;
          setFocusedCategory(CATEGORIES[nextIdx].id);
          setOpenCategory(CATEGORIES[nextIdx].id);
          if (CATEGORIES[nextIdx].channels.length > 0) {
            setFocusedChannel(CATEGORIES[nextIdx].channels[0].id);
          }
        } else if (focusArea === 'channels') {
          if (channels.length > 0) {
            const nextIdx = chanIndex < channels.length - 1 ? chanIndex + 1 : 0;
            setFocusedChannel(channels[nextIdx].id);
          }
        }
      } else if (isRight) {
        e.preventDefault();
        if (focusArea === 'categories' && channels.length > 0) {
          setFocusArea('channels');
          if (!focusedChannel) setFocusedChannel(channels[0].id);
        }
      } else if (isLeft) {
        e.preventDefault();
        if (focusArea === 'channels') {
          setFocusArea('categories');
        } else if (focusArea === 'categories') {
          setIsSidebarHovered(false);
        }
      } else if (isEnter) {
        e.preventDefault();
        if (focusArea === 'channels' && focusedChannel) {
          const channelToSelect = channels.find(c => c.id === focusedChannel);
          if (channelToSelect) {
            handleChannelSelect(channelToSelect);
            setIsSidebarHovered(false);
          }
        } else if (focusArea === 'categories') {
           if (channels.length > 0) {
              setFocusArea('channels');
              if (!focusedChannel) setFocusedChannel(channels[0].id);
           }
        }
      } else if (key === 'Escape' || key === 'Backspace') {
        setIsSidebarHovered(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [uiState, isSidebarHovered, focusArea, focusedCategory, focusedChannel, resetTimers]);

  // Scroll into view and sync native focus
  useEffect(() => {
    if (focusArea === 'categories' && focusedCategory) {
      const el = document.getElementById(`cat-${focusedCategory}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        if (document.activeElement !== el) {
          el.focus({ preventScroll: true });
        }
      }
    } else if (focusArea === 'channels' && focusedChannel) {
      const el = document.getElementById(`chan-${focusedChannel}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        if (document.activeElement !== el) {
          el.focus({ preventScroll: true });
        }
      }
    }
  }, [focusedCategory, focusedChannel, focusArea]);

  const handleChannelSelect = (channel: any) => {
    if (channel.id === selectedChannel.id) return;
    setIsLoading(true);
    setSelectedChannel(channel);
    setTimeout(() => {
      setIsLoading(false);
    }, 1500);
  };

  const activeCategoryData = CATEGORIES.find(c => c.id === openCategory);

  return (
    <div className="relative w-full h-screen overflow-hidden bg-black text-white font-sans">
      
      {/* Background Video/Image Area */}
      <div className="absolute inset-0 z-0">
        {isLoading ? (
          <div className="absolute inset-0 bg-[#050508] flex flex-col items-center justify-center">
            <svg className="w-12 h-12 animate-spin text-[#A855F7] mb-6" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeDasharray="45 20" />
            </svg>
            <div className="text-white/60 text-sm font-bold tracking-[0.3em]">CARREGANDO...</div>
          </div>
        ) : (
          <video 
            key={selectedChannel.id}
            src={selectedChannel.video} 
            autoPlay
            loop
            muted
            className="w-full h-full object-cover animate-in fade-in duration-1000"
          />
        )}
      </div>

      {/* Navigation Container */}
      <div 
        className={`absolute left-0 top-0 bottom-0 z-40 flex transition-all duration-700 ease-[cubic-bezier(0.2,0.8,0.2,1)]
          ${uiState === 'menu' ? 'translate-x-0' : '-translate-x-full'}
        `}
        onMouseEnter={() => {
          setIsSidebarHovered(true);
          setFocusArea('categories');
        }}
        onMouseLeave={() => setIsSidebarHovered(false)}
      >
        {/* Main Sidebar (Categories) */}
        <div className={`flex flex-col border-r border-white/10 transition-all duration-500
          ${isSidebarHovered ? 'w-[280px] bg-black/40 backdrop-blur-[50px] shadow-[20px_0_50px_rgba(0,0,0,0.5)]' : 'w-[90px] bg-black/20 backdrop-blur-[30px]'}
        `}>
          {/* Logo area */}
          <div className="h-24 flex items-center px-6 flex-shrink-0">
            {isSidebarHovered ? (
              <div className="flex items-center gap-3">
                <button 
                  onClick={() => setIsSidebarHovered(false)}
                  className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center hover:bg-white/20 transition-colors outline-none"
                >
                  <ChevronRight className="w-5 h-5 rotate-180" />
                </button>
                {logoError ? (
                  <span className="font-black text-2xl tracking-tighter text-white">REDX</span>
                ) : (
                  <img 
                    src="https://i.postimg.cc/9QvY0YwB/redx.png" 
                    alt="REDX" 
                    className="h-8 object-contain" 
                    onError={() => setLogoError(true)}
                  />
                )}
              </div>
            ) : (
              <div className="w-full flex justify-center">
                <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-[#A855F7] to-indigo-600 flex items-center justify-center font-black text-lg shadow-[0_0_20px_rgba(168,85,247,0.4)]">
                  R
                </div>
              </div>
            )}
          </div>

          {/* Categories List */}
          <div className="flex-1 overflow-y-auto no-scrollbar py-2 px-3">
            {CATEGORIES.map(category => {
              const isFocused = focusArea === 'categories' && focusedCategory === category.id;
              const isOpen = openCategory === category.id;
              
              return (
                <button 
                  id={`cat-${category.id}`}
                  key={category.id}
                  onClick={() => {
                    setOpenCategory(category.id);
                    setFocusedCategory(category.id);
                    setFocusArea('categories');
                  }}
                  onMouseEnter={() => {
                    setOpenCategory(category.id);
                    setFocusedCategory(category.id);
                    setFocusArea('categories');
                  }}
                  onFocus={() => {
                    setOpenCategory(category.id);
                    setFocusedCategory(category.id);
                    setFocusArea('categories');
                    setIsSidebarHovered(true);
                  }}
                  className={`w-full flex items-center px-3 py-3.5 rounded-2xl transition-all duration-300 group mb-1 outline-none
                    ${isFocused || isOpen ? 'bg-gradient-to-r from-[#A855F7]/40 to-[#A855F7]/10 backdrop-blur-md border border-white/20 shadow-[0_8px_32px_rgba(168,85,247,0.3)]' : 'hover:bg-white/10 border border-transparent'}
                  `}
                >
                  <div className="w-8 h-8 flex items-center justify-center flex-shrink-0">
                    <category.icon className={`w-5 h-5 ${isFocused || isOpen ? 'text-white' : 'text-white/60 group-hover:text-white'}`} />
                  </div>
                  
                  {isSidebarHovered && (
                    <div className="ml-3 flex-1 flex items-center justify-between animate-in fade-in duration-300">
                      <span className={`font-bold text-[13px] tracking-wide ${isFocused || isOpen ? 'text-white' : 'text-white/60 group-hover:text-white'}`}>
                        {category.name}
                      </span>
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Secondary Panel (Channels List) */}
        <div className={`w-[340px] bg-black/40 backdrop-blur-[50px] border-r border-white/10 flex flex-col shadow-[30px_0_60px_rgba(0,0,0,0.5)] transition-all duration-500 transform origin-left
          ${isSidebarHovered && openCategory ? 'scale-x-100 opacity-100' : 'scale-x-0 opacity-0 w-0'}
        `}>
          {activeCategoryData && (
            <>
              {/* Panel Header */}
              <div className="px-6 py-6 flex justify-between items-center border-b border-white/5">
                <span className="text-[11px] font-bold text-white/50 tracking-[0.2em] uppercase">{activeCategoryData.name}</span>
                <span className="text-[11px] font-bold text-white/50">{activeCategoryData.count}</span>
              </div>

              {/* Search Bar */}
              <div className="px-6 py-4 border-b border-white/10">
                <div className="relative flex items-center w-full h-10 bg-white/10 rounded-xl border border-white/20 overflow-hidden focus-within:border-white/40 focus-within:bg-white/20 transition-colors">
                  <Search className="w-4 h-4 text-white/70 ml-3" />
                  <input 
                    type="text" 
                    placeholder="Buscar canais..." 
                    className="w-full h-full bg-transparent border-none outline-none text-sm text-white px-3 placeholder:text-white/50"
                  />
                </div>
              </div>

              {/* Channels List */}
              <div className="flex-1 overflow-y-auto no-scrollbar p-4 space-y-2">
                {activeCategoryData.channels.length > 0 ? (
                  activeCategoryData.channels.map(channel => {
                    const isPlaying = selectedChannel.id === channel.id;
                    const isFocused = focusArea === 'channels' && focusedChannel === channel.id;
                    
                    return (
                      <button 
                        id={`chan-${channel.id}`}
                        key={channel.id}
                        onClick={() => {
                          handleChannelSelect(channel);
                          setIsSidebarHovered(false);
                        }}
                        onMouseEnter={() => {
                          setFocusedChannel(channel.id);
                          setFocusArea('channels');
                        }}
                        onFocus={() => {
                          setFocusedChannel(channel.id);
                          setFocusArea('channels');
                          setIsSidebarHovered(true);
                        }}
                        className={`
                          w-full flex items-center p-3 rounded-2xl cursor-pointer transition-all duration-300 group relative overflow-hidden outline-none text-left
                          ${isFocused 
                            ? 'bg-gradient-to-r from-[#A855F7]/40 to-[#A855F7]/10 backdrop-blur-md border border-white/20 shadow-[0_8px_32px_rgba(168,85,247,0.3)] scale-[1.02]' 
                            : 'bg-white/5 hover:bg-white/10 border border-transparent'}
                        `}
                      >
                        {/* Active Indicator Dot */}
                        {isPlaying && (
                          <div className="absolute right-4 top-1/2 -translate-y-1/2 w-2 h-2 rounded-full bg-[#3b82f6] shadow-[0_0_10px_#3b82f6]"></div>
                        )}

                        <div className={`text-sm font-bold w-6 text-center mr-2 ${isFocused || isPlaying ? 'text-white' : 'text-white/50'}`}>
                          {channel.number}
                        </div>
                        
                        <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center p-1.5 mr-3 flex-shrink-0 shadow-inner">
                          <img src={channel.logo} alt={channel.name} className="w-full h-full object-contain" referrerPolicy="no-referrer" />
                        </div>
                        
                        <div className="flex-1 overflow-hidden pr-6">
                          <div className={`text-sm font-bold truncate mb-0.5 ${isFocused || isPlaying ? 'text-white' : 'text-white/90'}`}>
                            {channel.name}
                          </div>
                          <div className={`text-[11px] truncate ${isFocused || isPlaying ? 'text-white/70' : 'text-[#A855F7]'}`}>
                            {channel.program}
                          </div>
                        </div>

                        {!isPlaying && (
                          <ChevronRight className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-white/20 group-hover:text-white/50 transition-colors" />
                        )}
                      </button>
                    );
                  })
                ) : (
                  <div className="flex flex-col items-center justify-center h-40 text-white/30">
                    <Tv className="w-8 h-8 mb-2 opacity-50" />
                    <span className="text-sm">Nenhum canal disponível</span>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      {/* EPG Overlay (Bottom Bar) */}
      <div className={`absolute bottom-8 left-8 right-8 z-30 transition-all duration-1000 ease-[cubic-bezier(0.2,0.8,0.2,1)]
        ${uiState === 'epg' ? 'translate-y-0 opacity-100' : 'translate-y-32 opacity-0 pointer-events-none'}
      `}>
        <div className="w-full max-w-[1400px] mx-auto bg-black/40 backdrop-blur-[80px] border border-white/10 rounded-[3rem] p-8 shadow-[0_40px_80px_rgba(0,0,0,0.6)] flex flex-col">
          
          {/* Top Section */}
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-6">
              {/* Logo */}
              <div className="w-20 h-20 bg-white/10 backdrop-blur-xl rounded-3xl flex items-center justify-center p-3 shadow-2xl flex-shrink-0 border border-white/20">
                <img src={selectedChannel.logo} alt={selectedChannel.name} className="w-full h-full object-contain drop-shadow-md" referrerPolicy="no-referrer" />
              </div>
              
              {/* Info */}
              <div className="flex flex-col justify-center">
                <div className="flex items-center gap-3 mb-2">
                  <span className="px-2.5 py-0.5 bg-[#E50914]/90 backdrop-blur-md rounded-md text-[10px] font-black tracking-widest uppercase text-white shadow-[0_0_15px_rgba(229,9,20,0.4)]">LIVE</span>
                  <span className="text-white/70 text-sm font-bold tracking-[0.2em] uppercase drop-shadow-sm">{selectedChannel.name}</span>
                </div>
                <div className="flex items-center gap-5">
                  <h2 className="text-3xl font-semibold text-white tracking-tight truncate max-w-[700px] drop-shadow-md">{selectedChannel.program}</h2>
                  <span className="px-4 py-1.5 bg-white/10 backdrop-blur-xl rounded-full text-xs font-medium text-white/90 border border-white/10 shadow-inner">09:15 – 10:45</span>
                </div>
              </div>
            </div>

            {/* Time Remaining */}
            <div className="text-right flex flex-col items-end justify-center flex-shrink-0 ml-6">
              <span className="text-5xl font-bold text-white tracking-tighter drop-shadow-lg">31</span>
              <span className="text-[10px] text-white/50 font-bold tracking-[0.25em] uppercase mt-2">MIN RESTANTES</span>
            </div>
          </div>

          {/* Progress Bar */}
          <div className="w-full h-2 bg-white/10 rounded-full overflow-hidden mb-6 shadow-inner">
            <div className="h-full bg-gradient-to-r from-[#A855F7] to-[#e9d5ff] rounded-full relative shadow-[0_0_15px_rgba(168,85,247,0.6)]" style={{ width: '45%' }}>
              <div className="absolute right-0 top-0 bottom-0 w-12 bg-white/80 blur-[6px]"></div>
            </div>
          </div>

          {/* Next Programs */}
          <div className="flex items-center gap-8 pt-2">
            <span className="text-[11px] font-bold text-white/40 tracking-[0.25em] uppercase">A SEGUIR</span>
            <div className="flex gap-4">
              <div className="flex items-center gap-3 bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl px-5 py-2.5 hover:bg-white/10 transition-all cursor-pointer shadow-lg">
                <span className="text-white/50 font-bold text-sm">10:45</span>
                <span className="text-white/90 font-medium text-sm">Tempo Técnico</span>
              </div>
              <div className="flex items-center gap-3 bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl px-5 py-2.5 hover:bg-white/10 transition-all cursor-pointer shadow-lg">
                <span className="text-white/50 font-bold text-sm">12:15</span>
                <span className="text-white/90 font-medium text-sm">Depois do Jogo</span>
              </div>
              <div className="flex items-center gap-3 bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl px-5 py-2.5 hover:bg-white/10 transition-all cursor-pointer shadow-lg">
                <span className="text-white/50 font-bold text-sm">13:15</span>
                <span className="text-white/90 font-medium text-sm">Acelerados</span>
              </div>
            </div>
          </div>

        </div>
      </div>

      {/* Global Styles for Custom Scrollbar */}
      <style dangerouslySetInnerHTML={{__html: `
        .no-scrollbar::-webkit-scrollbar {
          display: none;
        }
        .no-scrollbar {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
      `}} />
    </div>
  );
}
