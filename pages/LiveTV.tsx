import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronRight, ChevronLeft, Smile, Film, Tv, Globe, Radio, BookOpen, Heart, Flame, Search, List, Lock } from 'lucide-react';
import { channelsService, getCachedChannelsSync } from '@/services/channelsService';
import LiveTVVideo from '@/components/LiveTVVideo';
import { ensureLiveTVEPGReady, getCurrentProgrammeCached, getChannelScheduleCached, getProgrammeProgressCached, epgView } from '@/features/livetv/services/epgFacade';
import { Channel } from '@/types';
import { playNavigateSound, playSelectSound } from '@/utils/soundEffects';
import { logger } from '@/utils/logger';
import { useSpatialNav } from '@/hooks/useSpatialNavigation';

// Mapeamento: ID → categorias Supabase (esportes inclui PPV e Premiere; variedades inclui Música)
const CATEGORY_MAP: Record<string, string[]> = {
  globo: ['Canais – Globo'],
  abertos: ['Canais - Abertos'],
  esportes: ['Canais – Esportes', 'Canais – Esportes Ppv', 'Canais - Premiere'],
  filmes: ['Canais – Filmes e Séries'],
  noticias: ['Canais – Notícias'],
  infantil: ['Canais – Infantis'],
  variedades: ['Canais – Variedades', 'Canais – Música'],
  documentarios: ['Canais – Documentários'],
  religiosos: ['Canais – Religiosos'],
  adulto: ['Canais – Adultos'],
};

const ADULT_PASSWORD = '0000';

const SEARCH_KEYBOARD_ROWS: { key: string; action?: 'backspace' | 'space' | 'clear' | 'close' | 'search' }[][] = [
  [...'1234567890'].map((k) => ({ key: k })),
  [...'QWERTYUIOP'].map((k) => ({ key: k })),
  [...'ASDFGHJKL'].map((k) => ({ key: k })),
  [...'ZXCVBNM'].map((k) => ({ key: k })),
  [{ key: ' ', action: 'space' }, { key: '⌫', action: 'backspace' }, { key: 'Limpar', action: 'clear' }, { key: 'Buscar', action: 'search' }, { key: 'Fechar', action: 'close' }],
];
const SEARCH_KEYBOARD_KEYS = SEARCH_KEYBOARD_ROWS.flat();

const CATEGORY_ICONS: Record<string, React.ElementType> = {
  globo: Globe,
  abertos: Tv,
  esportes: Radio,
  filmes: Film,
  noticias: Radio,
  infantil: Smile,
  variedades: Tv,
  documentarios: BookOpen,
  religiosos: Heart,
  adulto: Flame,
};

interface ChannelItem {
  id: string;
  number: string;
  name: string;
  program: string;
  logo: string;
  video: string;
  raw: Channel;
}

interface CategoryItem {
  id: string;
  name: string;
  icon: React.ElementType;
  count: number;
  channels: ChannelItem[];
}

function normalizeCategory(value: string): string {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[–—]/g, '-')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

function hasPlayableStream(channel: ChannelItem | null | undefined): boolean {
  return !!String(channel?.video || '').trim();
}

function buildCategories(channels: Channel[]): CategoryItem[] {
  const ids = Object.keys(CATEGORY_MAP);
  const result: CategoryItem[] = ids.map((id) => {
    const catNames = CATEGORY_MAP[id];
    const Icon = CATEGORY_ICONS[id] || Tv;
    const normalizedCats = new Set(catNames.map(normalizeCategory));
    const filtered = channels.filter((c) => normalizedCats.has(normalizeCategory(c.category || '')));
    const channelItems: ChannelItem[] = filtered.map((c, i) => ({
      id: String(c.id ?? c.name ?? i),
      number: String(c.number ?? i + 1),
      name: c.name || 'Canal',
      program: 'Ao vivo',
      logo: c.logo || '',
      video: c.stream_url || '',
      raw: c,
    }));
    const displayName = id === 'esportes' ? 'ESPORTES' : id === 'variedades' ? 'VARIEDADES' : catNames[0].replace(/^Canais\s*[–-]\s*/i, '').toUpperCase();
    return {
      id,
      name: displayName,
      icon: Icon,
      count: channelItems.length,
      channels: channelItems,
    };
  });
  return result;
}

const LiveTV: React.FC<{ onBack?: () => void; initialChannel?: string }> = ({ onBack, initialChannel }) => {
  const navigate = useNavigate();
  const [channels, setChannels] = useState<Channel[]>([]);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [uiState, setUiState] = useState<'menu' | 'epg' | 'hidden'>('menu');
  const [isSidebarHovered, setIsSidebarHovered] = useState(false);
  const [keyboardExpanded, setKeyboardExpanded] = useState(true);
  const [openCategory, setOpenCategory] = useState<string | null>(null);
  const [selectedChannel, setSelectedChannel] = useState<ChannelItem | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [logoError, setLogoError] = useState(false);
  const [focusArea, setFocusArea] = useState<'back' | 'guide' | 'categories' | 'channels' | 'search'>('categories');
  const [channelSearchQuery, setChannelSearchQuery] = useState('');
  const [focusedKeyIndex, setFocusedKeyIndex] = useState(0);
  const [showSearchKeyboard, setShowSearchKeyboard] = useState(false);
  const [showGuideOverlay, setShowGuideOverlay] = useState(false);
  const [focusedEpgRow, setFocusedEpgRow] = useState(0);
  const [focusedEpgCol, setFocusedEpgCol] = useState(0);
  const [adultUnlocked, setAdultUnlocked] = useState(false);
  const [showAdultPasswordModal, setShowAdultPasswordModal] = useState(false);
  const [adultPasswordInput, setAdultPasswordInput] = useState('');
  const [adultPasswordError, setAdultPasswordError] = useState(false);
  const [focusedCategory, setFocusedCategory] = useState<string | null>(null);
  const [focusedChannel, setFocusedChannel] = useState<string | null>(null);
  const [epgReady, setEpgReady] = useState(false);
  const [epgTick, setEpgTick] = useState(0);
  const [channelsLoading, setChannelsLoading] = useState(true);
  // streamReloadKey: incrementado quando o usuário reseleciona o mesmo canal com
  // erro. Forçar mudança de key no LiveTVVideo causa remount completo → stream
  // reiniciado do zero, limpando qualquer estado de erro interno do elemento <video>.
  const [streamReloadKey, setStreamReloadKey] = useState(0);
  const idleTimerRef = useRef<NodeJS.Timeout | null>(null);
  const epgTimerRef = useRef<NodeJS.Timeout | null>(null);
  const safetyTimerRef = useRef<NodeJS.Timeout | null>(null);
  const keyNavRef = useRef(false); // bloqueia onFocus durante navegação por teclado
  const keyNavTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Desativa navegação espacial global — LiveTV gerencia D-pad internamente
  const { setEnabled: setSpatialNavEnabled } = useSpatialNav();
  useEffect(() => {
    setSpatialNavEnabled(false);
    return () => setSpatialNavEnabled(true);
  }, [setSpatialNavEnabled]);

  // Fallback: se canais não carregarem em 10s (API offline/lenta), libera a tela
  useEffect(() => {
    const t = setTimeout(() => setChannelsLoading(false), 10000);
    return () => clearTimeout(t);
  }, []);

  const tryOpenCategory = useCallback((catId: string) => {
    if (catId === 'adulto' && !adultUnlocked) {
      setShowAdultPasswordModal(true);
      setAdultPasswordInput('');
      setAdultPasswordError(false);
      return;
    }
    setOpenCategory(catId);
    setFocusedCategory(catId);
    setFocusedChannel(categories.find((c) => c.id === catId)?.channels[0]?.id ?? null);
  }, [adultUnlocked, categories]);

  const handleAdultPasswordSubmit = useCallback(() => {
    if (adultPasswordInput === ADULT_PASSWORD) {
      setAdultUnlocked(true);
      setOpenCategory('adulto');
      setFocusedCategory('adulto');
      setFocusedChannel(categories.find((c) => c.id === 'adulto')?.channels[0]?.id ?? null);
      setShowAdultPasswordModal(false);
      setAdultPasswordInput('');
      setAdultPasswordError(false);
    } else {
      setAdultPasswordError(true);
    }
  }, [adultPasswordInput, categories]);

  const handleAdultPasswordCancel = useCallback(() => {
    setShowAdultPasswordModal(false);
    setAdultPasswordInput('');
    setAdultPasswordError(false);
  }, []);

  useEffect(() => {
    (window as any).__livetvActive = true;
    document.documentElement.setAttribute('data-page', 'livetv');

    const handleNativeBack = (e: Event) => {
      e.preventDefault();
      if (onBack) onBack(); else navigate('/');
    };
    window.addEventListener('redx-native-back', handleNativeBack);

    return () => {
      (window as any).__livetvActive = false;
      document.documentElement.removeAttribute('data-page');
      window.removeEventListener('redx-native-back', handleNativeBack);
    };
  }, [navigate, onBack]);

  // Carregamento de canais: Cache, Rede e Seleção Inicial
  useEffect(() => {
    let isMounted = true;
    // Rastrear a última referência aplicada para evitar dupla chamada:
    // getCachedChannelsSync() e channelsService.loadChannels retornam o MESMO
    // array (cachedChannels) quando o cache de memória está disponível. Sem esta
    // guarda, applyChannels rodava 2x com os mesmos dados, causando re-render
    // desnecessário que recriava categorias e callbacks de stream.
    let lastApplied: Channel[] | null = null;

    const applyChannels = (fresh: Channel[]) => {
      if (!isMounted) return;
      if (fresh === lastApplied) return; // Mesma referência — já aplicado
      lastApplied = fresh;

      setChannels(fresh);
      setChannelsLoading(false);
      const cats = buildCategories(fresh);
      setCategories(cats);

      // Lógica de seleção inicial (apenas se ainda não houver nada selecionado)
      setSelectedChannel(prev => {
        if (prev) return prev;

        let ch: ChannelItem | null = null;
        let cat: CategoryItem | null = null;

        if (initialChannel) {
          for (const c of cats) {
            const found = c.channels.find((x) => String(x.id) === initialChannel || x.name?.toLowerCase().includes(initialChannel.toLowerCase()));
            if (found) { ch = found; cat = c; break; }
          }
        }

        if (!ch || !cat) {
          const globo = cats.find((c) => c.id === 'globo' && c.channels.length > 0);
          cat = globo ?? cats.find((c) => c.channels.length > 0) ?? null;
          ch = cat?.channels.find((candidate) => hasPlayableStream(candidate)) ?? cat?.channels[0] ?? null;
        }

        if (ch && cat) {
          setOpenCategory(curr => curr || cat!.id);
          setFocusedCategory(curr => curr || cat!.id);
          setFocusedChannel(curr => curr || ch!.id);
          // Canal inicial selecionado automaticamente: ativar loading para que
          // o usuário veja o spinner enquanto o stream bufferiza, em vez de
          // ver tela preta sem nenhuma indicação visual de progresso.
          setIsLoading(true);
          return ch;
        }
        return null;
      });
    };

    // 1. Tentar hidratar via cache síncrono imediatamente
    const cached = getCachedChannelsSync();
    if (cached.length > 0) applyChannels(cached);

    // 2. Carregamento completo (inclui fetch remoto se cache expirado/ausente)
    channelsService.loadChannels((fresh) => {
      applyChannels(fresh);
    });

    return () => { isMounted = false; };
  }, [initialChannel]);

  // EPG em paralelo aos canais — não bloqueia exibição
  useEffect(() => {
    ensureLiveTVEPGReady().then(() => setEpgReady(true)).catch((err) => logger.warn('[LiveTV] EPG falhou:', err));
  }, []);

  useEffect(() => {
    const t = setInterval(() => setEpgTick((n) => n + 1), 30000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (channelsLoading) return;
    const t = setTimeout(() => {
      const firstChannel = document.querySelector('[id^="chan-"]') as HTMLElement | null;
      const firstCategory = document.querySelector('[id^="cat-"]') as HTMLElement | null;
      (firstChannel || firstCategory)?.focus?.();
    }, 180);
    return () => clearTimeout(t);
  }, [channelsLoading, openCategory, focusedChannel]);

  const resetTimers = useCallback(() => {
    if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
    if (epgTimerRef.current) clearTimeout(epgTimerRef.current);
    setUiState('menu');
    setKeyboardExpanded(true);
    idleTimerRef.current = setTimeout(() => {
      setKeyboardExpanded(false);
      setUiState('epg');
      epgTimerRef.current = setTimeout(() => setUiState('hidden'), 15000);
    }, 5000);
  }, []);

  const handleChannelSelect = useCallback((channel: ChannelItem) => {
    if (selectedChannel?.id === channel.id && !hasError) return;
    playSelectSound();

    // Mesmo canal com erro: incrementar streamReloadKey para forçar remount
    // completo do LiveTVVideo — garante que o elemento <video> recomece do zero
    if (selectedChannel?.id === channel.id && hasError) {
      setStreamReloadKey(k => k + 1);
    }

    // Cancelar safety timer do canal anterior
    if (safetyTimerRef.current) clearTimeout(safetyTimerRef.current);
    // Cancelar countdown de esconder menu — menu fica visível durante o loading
    if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
    if (epgTimerRef.current) clearTimeout(epgTimerRef.current);
    setUiState('menu');
    setKeyboardExpanded(true);

    setIsLoading(true);
    setHasError(false);
    setSelectedChannel(channel);

    // Safety timer: se o vídeo não sinalizar pronto em 8s, libera o loading
    // e só então inicia o countdown de esconder o menu
    safetyTimerRef.current = setTimeout(() => {
      safetyTimerRef.current = null;
      setIsLoading(prev => {
        if (prev) logger.warn('[LiveTV] Forçando fim de loading via safety timer');
        return false;
      });
      // Mesmo sem stream pronto, iniciar countdown após safety timer
      resetTimers();
    }, 8000);
  }, [selectedChannel?.id, hasError, resetTimers]);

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
    const handleActivity = () => {
      if (!isSidebarHovered) resetTimers();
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

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      resetTimers();
      keyNavRef.current = true;
      // Cancela timer anterior antes de criar novo — evita acúmulo de timers
      // que causavam keyNavRef=false prematuro durante pressionamentos rápidos
      if (keyNavTimerRef.current) clearTimeout(keyNavTimerRef.current);
      keyNavTimerRef.current = setTimeout(() => { keyNavRef.current = false; }, 300);
      const key = e.key;
      const isUp = key === 'ArrowUp' || key === 'Up';
      const isDown = key === 'ArrowDown' || key === 'Down';
      const isLeft = key === 'ArrowLeft' || key === 'Left';
      const isRight = key === 'ArrowRight' || key === 'Right';
      const isEnter = key === 'Enter' || key === 'OK' || key === ' ' || key === 'Select';
      const isBack = key === 'Escape' || key === 'Backspace' || key === 'Back';
      const isChannelUp = key === 'ChannelUp' || key === 'MediaChannelUp';
      const isChannelDown = key === 'ChannelDown' || key === 'MediaChannelDown';
      const isDigit = /^[0-9]$/.test(key);

      if (isBack) {
        e.preventDefault();
        e.stopPropagation();
        if (showAdultPasswordModal) {
          handleAdultPasswordCancel();
          return;
        }
        if (showSearchKeyboard) {
          setShowSearchKeyboard(false);
          setFocusArea('channels');
          const cat = categories.find((c) => c.id === openCategory);
          const q2 = channelSearchQuery.trim().toLowerCase();
          const list = cat ? (q2 ? cat.channels.filter((ch) => (ch.name || '').toLowerCase().includes(q2) || (ch.number || '').includes(q2) || (ch.program || '').toLowerCase().includes(q2)) : cat.channels) : [];
          setFocusedChannel(list[0]?.id ?? null);
          return;
        }
        if (focusArea === 'search') {
          setFocusArea('channels');
          return;
        }
        if (showGuideOverlay) {
          setShowGuideOverlay(false);
          return;
        }
        if (onBack) onBack();
        else navigate('/');
        return;
      }

      if (showAdultPasswordModal) return;

      // ── ChannelUp/Down e Media keys: funcionam SEMPRE, mesmo com menu oculto ──
      // Processados antes do setUiState('menu') para permitir zapping direto
      const isMediaPlay = key === 'MediaPlayPause';
      const isMediaStop = key === 'MediaStop';
      if ((isChannelUp || isChannelDown) && selectedChannel && openCategory) {
        e.preventDefault();
        const activeCat = categories.find((c) => c.id === openCategory);
        const allChannels = activeCat?.channels ?? [];
        if (allChannels.length > 0) {
          const curIdx = allChannels.findIndex((c) => c.id === selectedChannel.id);
          const nextIdx = isChannelUp
            ? (curIdx < allChannels.length - 1 ? curIdx + 1 : 0)
            : (curIdx > 0 ? curIdx - 1 : allChannels.length - 1);
          const ch = allChannels[nextIdx];
          if (ch) {
            handleChannelSelect(ch);
            setFocusedChannel(ch.id);
          }
        }
        return;
      }
      if (isMediaPlay || isMediaStop) {
        // LiveTV: media keys reabrem o menu (video é controlado pelo LiveTVVideo)
        e.preventDefault();
        setUiState('menu');
        return;
      }

      setUiState('menu');

      if (showGuideOverlay) {
        e.preventDefault();
        const activeCat = categories.find((c) => c.id === openCategory);
        const channels = activeCat?.channels ?? [];
        const ch = channels[focusedEpgRow];
        const schedule = ch && epgReady ? getChannelScheduleCached(ch.name, 6) : [];
        const maxCol = Math.max(0, Math.min(schedule.length, 6) - 1);

        if (isUp && focusedEpgRow > 0) {
          setFocusedEpgRow((r) => r - 1);
          setFocusedEpgCol(0);
        } else if (isDown && focusedEpgRow < channels.length - 1) {
          setFocusedEpgRow((r) => r + 1);
          setFocusedEpgCol(0);
        } else if (isLeft && focusedEpgCol > 0) {
          setFocusedEpgCol((c) => c - 1);
        } else if (isLeft && focusedEpgCol === 0) {
          setShowGuideOverlay(false);
        } else if (isRight && focusedEpgCol < maxCol) {
          setFocusedEpgCol((c) => c + 1);
        } else if (isEnter && ch) {
          handleChannelSelect(ch);
          setShowGuideOverlay(false);
        }
        return;
      }

      if (showSearchKeyboard) {
        e.preventDefault();
        const totalKeys = SEARCH_KEYBOARD_KEYS.length;
        if (isUp) {
          const newIdx = focusedKeyIndex >= 10 ? focusedKeyIndex - 10 : focusedKeyIndex;
          setFocusedKeyIndex(Math.max(0, newIdx));
        } else if (isDown) {
          const newIdx = focusedKeyIndex + 10;
          setFocusedKeyIndex(Math.min(totalKeys - 1, newIdx));
        } else if (isLeft) {
          setFocusedKeyIndex(Math.max(0, focusedKeyIndex - 1));
        } else if (isRight) {
          setFocusedKeyIndex(Math.min(totalKeys - 1, focusedKeyIndex + 1));
        } else if (isEnter) {
          const k = SEARCH_KEYBOARD_KEYS[focusedKeyIndex];
          if (k.action === 'backspace') {
            setChannelSearchQuery((q) => q.slice(0, -1));
          } else if (k.action === 'space') {
            setChannelSearchQuery((q) => q + ' ');
          } else if (k.action === 'clear') {
            setChannelSearchQuery('');
          } else if (k.action === 'close' || k.action === 'search') {
            setShowSearchKeyboard(false);
            setFocusArea('channels');
            const cat = categories.find((c) => c.id === openCategory);
            const q2 = channelSearchQuery.trim().toLowerCase();
            const list = cat ? (q2 ? cat.channels.filter((ch) => (ch.name || '').toLowerCase().includes(q2) || (ch.number || '').includes(q2) || (ch.program || '').toLowerCase().includes(q2)) : cat.channels) : [];
            setFocusedChannel(list[0]?.id ?? null);
          } else {
            setChannelSearchQuery((q) => q + k.key);
          }
        }
        return;
      }

      if (uiState !== 'menu') {
        // Menu acabou de ser reaberto (setUiState('menu') acima) — expande sidebar
        // e deixa a navegação continuar de onde o usuário estava (sem resetar focusArea)
        setKeyboardExpanded(true);
        return;
      }

      if (!isSidebarHovered && !keyboardExpanded) {
        // Sidebar colapsada em ícones — expande para mostrar nomes/canais
        setKeyboardExpanded(true);
      }

      if (categories.length === 0) return;

      const catIndex = Math.max(0, Math.min(categories.length - 1, categories.findIndex((c) => c.id === (focusedCategory || openCategory))));
      const activeCat = categories[catIndex];
      const q = (typeof channelSearchQuery === 'string' ? channelSearchQuery : '').trim().toLowerCase();
      const channelList = activeCat
        ? (q ? activeCat.channels.filter((ch) => (ch.name || '').toLowerCase().includes(q) || (ch.number || '').includes(q) || (ch.program || '').toLowerCase().includes(q)) : activeCat.channels)
        : [];
      const safeChanIndex = channelList.findIndex((c) => c.id === focusedChannel);
      const chanIndex = safeChanIndex >= 0 ? safeChanIndex : 0;

      if (isUp) {
        e.preventDefault();
        e.stopPropagation();
        if (focusArea === 'back') {
          // nada acima do back
        } else if (focusArea === 'guide') {
          setFocusArea('back');
        } else if (focusArea === 'search') {
          setFocusArea('guide');
        } else if (focusArea === 'channels' && channelList.length > 0) {
          if (chanIndex > 0) {
            const ch = channelList[chanIndex - 1];
            if (ch) setFocusedChannel(ch.id);
          } else {
            setFocusArea('search');
          }
        } else if (focusArea === 'categories') {
          if (catIndex === 0) {
            setFocusArea('back');
          } else {
            const nextIdx = catIndex - 1;
            const next = categories[nextIdx];
            if (next) setFocusedCategory(next.id);
          }
        }
      } else if (isDown) {
        e.preventDefault();
        e.stopPropagation();
        if (focusArea === 'back') {
          setFocusArea(openCategory ? 'guide' : 'categories');
          if (!openCategory && categories[0]) setFocusedCategory(categories[0].id);
        } else if (focusArea === 'guide') {
          setFocusArea('search');
        } else if (focusArea === 'search') {
          setFocusArea('channels');
          setFocusedChannel(channelList[0]?.id ?? null);
        } else if (focusArea === 'channels' && channelList.length > 0) {
          const nextIdx = chanIndex < channelList.length - 1 ? chanIndex + 1 : 0;
          const ch = channelList[nextIdx];
          if (ch) setFocusedChannel(ch.id);
        } else if (focusArea === 'categories') {
          const nextIdx = catIndex < categories.length - 1 ? catIndex + 1 : 0;
          const next = categories[nextIdx];
          if (next) setFocusedCategory(next.id);
        }
      } else if (isRight) {
        e.preventDefault();
        e.stopPropagation();
        if (focusArea === 'back') {
          setFocusArea(openCategory ? 'guide' : 'categories');
          if (!openCategory && categories[0]) setFocusedCategory(categories[0].id);
        } else if (focusArea === 'guide') {
          setFocusArea('categories');
        } else if (focusArea === 'categories' && channelList.length > 0) {
          if (activeCat.id === 'adulto' && !adultUnlocked) {
            // Adulto: só abre ao confirmar com Enter/OK, não ao pressionar seta direita
          } else {
            tryOpenCategory(activeCat.id);
            setFocusArea('channels');
            setFocusedChannel(channelList[0]?.id ?? null);
          }
        }
      } else if (isLeft) {
        e.preventDefault();
        e.stopPropagation();
        if (focusArea === 'search') {
          setFocusArea('categories');
        } else if (focusArea === 'channels') {
          setFocusArea('categories');
        } else if (focusArea === 'categories') {
          setFocusArea('guide');
        } else if (focusArea === 'guide') {
          setFocusArea('back');
        } else if (focusArea === 'back') {
          setFocusArea('categories');
          if (categories.length > 0) setFocusedCategory(categories[categories.length - 1].id);
        }
      } else if (isEnter) {
        e.preventDefault();
        if (focusArea === 'back') {
          if (onBack) onBack();
          else navigate('/');
        } else if (focusArea === 'guide') {
          const cat = categories.find((c) => c.id === openCategory);
          const idx = cat?.channels.findIndex((c) => c.id === selectedChannel?.id) ?? 0;
          setFocusedEpgRow(Math.max(0, idx));
          setFocusedEpgCol(0);
          setShowGuideOverlay(true);
        } else if (focusArea === 'search') {
          setShowSearchKeyboard(true);
          setFocusedKeyIndex(0);
        } else if (focusArea === 'channels' && focusedChannel) {
          const ch = channelList.find((c) => c.id === focusedChannel);
          if (ch) handleChannelSelect(ch);
        } else if (focusArea === 'categories' && channelList.length > 0) {
          if (activeCat.id === 'adulto' && !adultUnlocked) {
            setShowAdultPasswordModal(true);
            setAdultPasswordInput('');
            setAdultPasswordError(false);
          } else {
            tryOpenCategory(activeCat.id);
            setFocusArea('channels');
            setFocusedChannel(channelList[0]?.id ?? null);
          }
        }
      } else if (isChannelUp && channelList.length > 0) {
        e.preventDefault();
        const nextIdx = chanIndex < channelList.length - 1 ? chanIndex + 1 : 0;
        const ch = channelList[nextIdx];
        if (ch) {
          setFocusedChannel(ch.id);
          if (focusArea !== 'channels') setFocusArea('channels');
        }
      } else if (isChannelDown && channelList.length > 0) {
        e.preventDefault();
        const nextIdx = chanIndex > 0 ? chanIndex - 1 : channelList.length - 1;
        const ch = channelList[nextIdx];
        if (ch) {
          setFocusedChannel(ch.id);
          if (focusArea !== 'channels') setFocusArea('channels');
        }
      } else if (isDigit && focusArea === 'channels' && channelList.length > 0) {
        e.preventDefault();
        const idx = key === '0' ? 9 : parseInt(key, 10) - 1;
        if (idx >= 0 && idx < channelList.length) {
          const ch = channelList[idx];
          if (ch) setFocusedChannel(ch.id);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown, { capture: true });
    return () => window.removeEventListener('keydown', handleKeyDown, { capture: true });
  }, [categories, focusArea, focusedCategory, focusedChannel, openCategory, resetTimers, onBack, navigate, uiState, isSidebarHovered, keyboardExpanded, handleChannelSelect, showGuideOverlay, showAdultPasswordModal, adultUnlocked, focusedKeyIndex, channelSearchQuery, tryOpenCategory, showSearchKeyboard, focusedEpgRow, focusedEpgCol, epgReady, selectedChannel?.id, handleAdultPasswordCancel]);

  useEffect(() => {
    if (focusArea === 'back') {
      document.getElementById('livetv-back-btn')?.focus({ preventScroll: true });
    } else if (focusArea === 'guide') {
      document.getElementById('livetv-guide-btn')?.focus({ preventScroll: true });
    } else if (focusArea === 'search') {
      document.getElementById('livetv-search-btn')?.focus({ preventScroll: true });
    } else if (focusArea === 'categories' && focusedCategory) {
      const el = document.getElementById(`cat-${focusedCategory}`);
      if (el) {
        el.scrollIntoView({ block: 'nearest' });
        if (document.activeElement !== el) el.focus({ preventScroll: true });
      }
    } else if (focusArea === 'channels' && focusedChannel) {
      const el = document.getElementById(`chan-${focusedChannel}`);
      if (el) {
        el.scrollIntoView({ block: 'nearest' });
        if (document.activeElement !== el) el.focus({ preventScroll: true });
      }
    }
  }, [focusedCategory, focusedChannel, focusArea]);

  useEffect(() => {
    if (showSearchKeyboard) {
      document.getElementById(`key-${focusedKeyIndex}`)?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [showSearchKeyboard, focusedKeyIndex]);

  useEffect(() => {
    if (showGuideOverlay) {
      document.getElementById('epg-focused')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [showGuideOverlay, focusedEpgRow, focusedEpgCol]);

  const activeCategoryData = categories.find((c) => c.id === (focusArea === 'categories' ? (focusedCategory || openCategory) : openCategory));
  const filteredChannels = activeCategoryData
    ? activeCategoryData.channels.filter((ch) => {
      const q = channelSearchQuery.trim().toLowerCase();
      if (!q) return true;
      return (
        (ch.name || '').toLowerCase().includes(q) ||
        (ch.number || '').includes(q) ||
        (ch.program || '').toLowerCase().includes(q)
      );
    })
    : [];
  const displayChannel = selectedChannel;
  const chName = displayChannel?.name || '';
  const curProg = epgReady ? getCurrentProgrammeCached(chName) : null;
  const schedule = epgReady ? getChannelScheduleCached(chName, 24) : [];
  const now = Date.now();
  const nextProgs = schedule.filter((p) => p.start.getTime() > now).slice(0, 4);
  const progress = curProg ? Math.min(100, Math.max(0, getProgrammeProgressCached(curProg))) : 0;
  const remainingMin = curProg ? Math.max(0, Math.ceil((curProg.stop.getTime() - Date.now()) / 60000)) : 0;

  return (
    <div className={`fixed inset-0 w-full h-full overflow-hidden text-white font-sans ${displayChannel ? 'bg-transparent' : 'bg-[#050508]'}`}>
      {/* Loading inicial de canais */}
      {channelsLoading && channels.length === 0 && (
        <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-[#050508]">
          <svg className="w-14 h-14 animate-spin text-[#A855F7] mb-4" viewBox="0 0 24 24" fill="none">
            <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeDasharray="45 20" />
          </svg>
          <p className="text-white/70 text-sm font-semibold tracking-wider">Carregando canais...</p>
        </div>
      )}
      {/* ── PLAYER DE VÍDEO (z-0 = atrás do menu z-40, visível como fundo) ── */}
      {displayChannel?.video && (
        <div className="absolute inset-0 z-0" style={{ backgroundColor: 'black' }}>
          <LiveTVVideo
            key={`${displayChannel.id}-${streamReloadKey}`}
            streamUrl={displayChannel.video}
            channelName={displayChannel.name}
            onStreamReady={() => {
              logger.log('[LiveTV] Stream pronto, limpando loading');
              // Cancelar safety timer — stream respondeu antes dos 8s
              if (safetyTimerRef.current) { clearTimeout(safetyTimerRef.current); safetyTimerRef.current = null; }
              setIsLoading(false);
              setHasError(false);
              // Só agora iniciar o countdown de esconder o menu
              resetTimers();
            }}
            onStreamError={() => {
              logger.error('[LiveTV] Erro no stream');
              if (safetyTimerRef.current) { clearTimeout(safetyTimerRef.current); safetyTimerRef.current = null; }
              setIsLoading(false);
              setHasError(true);
              resetTimers();
            }}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              // Omitir display aqui: LiveTVVideo gerencia display:none no hasError interno.
              // Sobrescrever com 'block' fixo destruía a lógica de ocultação por erro.
              backgroundColor: 'black',
            }}
          />
        </div>
      )}

      {/* Spinner de loading — z-50 sobre tudo se for necessário */}
      {isLoading && displayChannel?.video && (
        <div className="fixed inset-0 z-50 bg-[#050508] flex flex-col items-center justify-center">
          <svg className="w-12 h-12 animate-spin text-[#A855F7] mb-4" viewBox="0 0 24 24" fill="none">
            <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeDasharray="45 20" />
          </svg>
          <div className="text-white/60 text-sm font-bold tracking-[0.3em]">CARREGANDO...</div>
        </div>
      )}

      {!displayChannel?.video && !hasError && (
        <div className="absolute inset-0 bg-black flex flex-col items-center justify-center h-full gap-4" style={{ zIndex: 1 }}>
          <Tv className="w-16 h-16 text-white/5 animate-pulse" />
          <span className="relative z-10 text-white/40 text-sm font-bold tracking-[0.2em]">{displayChannel?.name || 'SELECIONE UM CANAL'}</span>
        </div>
      )}

      {hasError && (
        <div className="absolute inset-0 bg-transparent flex flex-col items-center justify-center" style={{ zIndex: 1, backgroundColor: 'rgba(0,0,0,0.4)' }}>
          <p className="text-white/40 text-sm font-bold tracking-widest uppercase mb-2">Canal Indisponível</p>
          <p className="text-white/20 text-xs text-center px-8">O player nativo não conseguiu abrir esta transmissão.</p>
        </div>
      )}


      {/* Menu (categorias + canais) — 70% escala para TV Box, mesma posição */}
      <div
        className={`fixed left-0 top-0 bottom-0 z-40 flex transition-all duration-700 ease-[cubic-bezier(0.2,0.8,0.2,1)]
            ${uiState === 'menu' ? 'translate-x-0' : '-translate-x-full'}
          `}
        onMouseEnter={() => { setIsSidebarHovered(true); setFocusArea('categories'); }}
        onMouseLeave={() => setIsSidebarHovered(false)}
      >
        <div
          className="flex shrink-0"
        >
          <div className={`flex flex-col border-r border-white/10 transition-all duration-500 shrink-0
            ${(isSidebarHovered || keyboardExpanded) ? 'w-52.5 min-w-45 max-w-[22vw] shadow-[20px_0_50px_rgba(0,0,0,0.5)]' : 'w-17 min-w-14 max-w-[8vw]'}
          `}
            style={(isSidebarHovered || keyboardExpanded)
              ? { background: 'rgba(20, 5, 40, 0.55)', backdropFilter: 'blur(24px) saturate(1.4)', WebkitBackdropFilter: 'blur(24px) saturate(1.4)', borderColor: 'rgba(168, 85, 247, 0.15)', boxShadow: 'inset 0 1px 0 rgba(168,85,247,0.1), 20px 0 50px rgba(0,0,0,0.3)' }
              : { background: 'rgba(20, 5, 40, 0.4)', backdropFilter: 'blur(20px)', WebkitBackdropFilter: 'blur(20px)', borderColor: 'rgba(168, 85, 247, 0.1)' }}
          >
            <div className="h-18 flex items-center px-4 shrink-0">
              {(isSidebarHovered || keyboardExpanded) ? (
                <div className="flex items-center gap-3">
                  <button
                    id="livetv-back-btn"
                    data-nav-livetv-category
                    tabIndex={0}
                    onClick={() => { if (onBack) onBack(); else navigate('/'); }}
                    onFocus={() => { if (!keyNavRef.current) setFocusArea('back'); }}
                    className="w-6 h-6 rounded-full bg-white/10 flex items-center justify-center hover:bg-white/20 transition-colors outline-none"
                  >
                    <ChevronRight className="w-4 h-4 rotate-180" />
                  </button>
                  {logoError ? (
                    <span className="font-black text-xl text-white">REDX</span>
                  ) : (
                    <img src="/logored.png" alt="REDX" className="h-6 object-contain" onError={() => setLogoError(true)} />
                  )}
                </div>
              ) : (
                <div className="w-full flex justify-center">
                  {logoError ? (
                    <div className="w-8 h-8 rounded-full bg-linear-to-tr from-[#A855F7] to-indigo-600 flex items-center justify-center font-black text-base shadow-[0_0_20px_rgba(168,85,247,0.4)]">R</div>
                  ) : (
                    <img src="/x.png" alt="REDX" className="w-8 h-8 object-contain" onError={() => setLogoError(true)} />
                  )}
                </div>
              )}
            </div>
            <div className="flex-1 min-h-0 overflow-hidden flex flex-col py-1.5 px-2 gap-0.5">
              {categories.map((cat) => {
                const isFocused = focusArea === 'categories' && focusedCategory === cat.id;
                const isOpen = openCategory === cat.id;
                const Icon = cat.icon;
                return (
                  <button
                    id={`cat-${cat.id}`}
                    key={cat.id}
                    data-nav-livetv-category
                    tabIndex={0}
                    onClick={() => { tryOpenCategory(cat.id); setFocusArea('categories'); }}
                    onFocus={() => { if (!keyNavRef.current) { setFocusedCategory(cat.id); setFocusArea('categories'); } }}
                    className={`w-full flex flex-1 min-h-0 items-center px-2.5 py-1 sm:py-1.5 rounded-xl transition-all duration-300 outline-none group
                      ${isFocused || isOpen ? 'bg-linear-to-r from-[#A855F7]/40 to-[#A855F7]/10 shadow-[0_6px_24px_rgba(168,85,247,0.3)]' : 'hover:bg-white/10'}
                    `}
                  >
                    <div className="w-5 h-5 flex items-center justify-center shrink-0">
                      <Icon className={`w-3 h-3 min-w-3 min-h-3 ${isFocused || isOpen ? 'text-white' : 'text-white/60 group-hover:text-white'}`} />
                    </div>
                    {(isSidebarHovered || keyboardExpanded) && (
                      <span className={`ml-2 font-bold text-[10px] tracking-wide truncate min-w-0 ${isFocused || isOpen ? 'text-white' : 'text-white/60 group-hover:text-white'}`}>{cat.name}</span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div className={`w-63.75 min-w-50 max-w-[28vw] border-r border-white/10 flex flex-col shadow-[30px_0_60px_rgba(0,0,0,0.5)] transition-all duration-500 transform origin-left
            ${(isSidebarHovered || keyboardExpanded) && openCategory ? 'scale-x-100 opacity-100' : 'scale-x-0 opacity-0 w-0'}
          `}
            style={{ background: 'rgba(15, 5, 30, 0.6)', backdropFilter: 'blur(28px) saturate(1.3)', WebkitBackdropFilter: 'blur(28px) saturate(1.3)', borderColor: 'rgba(168, 85, 247, 0.12)', boxShadow: 'inset 0 1px 0 rgba(168,85,247,0.08), 30px 0 60px rgba(0,0,0,0.3)' }}
          >
            {activeCategoryData && (
              <>
                <div className="px-4 py-4 flex items-center gap-2 border-b border-white/5">
                  <button
                    id="livetv-guide-btn"
                    tabIndex={0}
                    onClick={() => {
                      const cat = categories.find((c) => c.id === openCategory);
                      const idx = cat?.channels.findIndex((c) => c.id === selectedChannel?.id) ?? 0;
                      setFocusedEpgRow(Math.max(0, idx));
                      setFocusedEpgCol(0);
                      setShowGuideOverlay(true);
                    }}
                    onFocus={() => { if (!keyNavRef.current) setFocusArea('guide'); }}
                    className={`w-8 h-8 rounded-lg flex items-center justify-center transition-all outline-none shrink-0
                      ${focusArea === 'guide' ? 'bg-[#A855F7]/50 border-2 border-white/40' : 'bg-white/10 hover:bg-white/20'}
                    `}
                    title="Abrir guia de programação"
                  >
                    <List className="w-4 h-4" />
                  </button>
                  <div className="flex-1 flex justify-between items-center min-w-0">
                    <span className="text-[10px] font-bold text-white/50 tracking-[0.15em] uppercase truncate">{activeCategoryData.name}</span>
                    <span className="text-[10px] font-bold text-white/50 shrink-0 ml-1">{activeCategoryData.count}</span>
                  </div>
                </div>
                <div className="px-4 py-3 border-b border-white/10">
                  <button
                    id="livetv-search-btn"
                    tabIndex={0}
                    onClick={() => { setFocusArea('search'); setShowSearchKeyboard(true); setFocusedKeyIndex(0); }}
                    onFocus={() => { if (!keyNavRef.current) setFocusArea('search'); }}
                    className={`relative flex items-center w-full h-9 bg-white/10 rounded-lg border overflow-hidden transition-all outline-none text-left
                      ${focusArea === 'search' ? 'border-[#A855F7]/60 bg-white/20 ring-2 ring-[#A855F7]/40' : 'border-white/20 hover:bg-white/15 focus:border-white/40'}
                    `}
                  >
                    <Search className="w-3.5 h-3.5 text-white/70 ml-2 shrink-0" />
                    <span className="ml-2 text-xs text-white truncate flex-1">
                      {channelSearchQuery || <span className="text-white/50">Buscar canais...</span>}
                    </span>
                  </button>
                </div>
                <div className="flex-1 overflow-y-auto p-3 space-y-2 no-scrollbar">
                  {filteredChannels.length > 0 ? (
                    filteredChannels.map((ch) => {
                      const isPlaying = selectedChannel?.id === ch.id;
                      const isFocused = focusArea === 'channels' && focusedChannel === ch.id;
                      return (
                        <button
                          id={`chan-${ch.id}`}
                          key={ch.id}
                          data-nav-livetv-category
                          tabIndex={0}
                          onClick={() => handleChannelSelect(ch)}
                          onFocus={() => { if (!keyNavRef.current) { setFocusedChannel(ch.id); setFocusArea('channels'); } }}
                          className={`w-full flex items-center p-2.5 min-h-13 rounded-2xl transition-all duration-300 text-left outline-none group relative overflow-hidden cursor-pointer
                            ${isFocused ? 'bg-linear-to-r from-[#A855F7]/40 to-[#A855F7]/10 border-[0.5px] border-white/10 shadow-[0_8px_32px_rgba(168,85,247,0.3)] scale-[1.02]' : 'bg-white/5 hover:bg-white/10 border-[0.5px] border-white/5 shadow-[0_4px_12px_rgba(0,0,0,0.4),0_2px_4px_rgba(0,0,0,0.2)] hover:shadow-[0_6px_16px_rgba(0,0,0,0.5),0_2px_6px_rgba(0,0,0,0.25)]'}
                          `}
                        >
                          {isPlaying && <div className="absolute right-3 top-1/2 -translate-y-1/2 w-2 h-2 rounded-full bg-[#3b82f6] shadow-[0_0_10px_#3b82f6]" />}
                          <div className={`text-xs font-bold w-5 text-center mr-2 ${isFocused || isPlaying ? 'text-white' : 'text-white/50'}`}>{ch.number}</div>
                          <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center p-1 mr-2.5 shrink-0 overflow-hidden shadow-inner">
                            {ch.logo ? <img src={ch.logo} alt={ch.name} className="w-full h-full object-contain" referrerPolicy="no-referrer" onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }} /> : <Tv className="w-5 h-5 text-gray-400" />}
                          </div>
                          <div className="flex-1 overflow-hidden pr-6">
                            <div className={`text-xs font-bold truncate mb-0.5 ${isFocused || isPlaying ? 'text-white' : 'text-white/90'}`}>{ch.name}</div>
                            <div className={`text-[10px] truncate ${isFocused || isPlaying ? 'text-white/70' : 'text-[#A855F7]'}`}>
                              {epgReady ? (getCurrentProgrammeCached(ch.name)?.title || ch.program) : ch.program}
                            </div>
                          </div>
                          {!isPlaying && <ChevronRight className="absolute right-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-white/20 group-hover:text-white/50 transition-colors" />}
                        </button>
                      );
                    })
                  ) : (
                    <div className="flex flex-col items-center justify-center h-40 text-white/30">
                      <Tv className="w-8 h-8 mb-2 opacity-50" />
                      <span className="text-sm">{channelSearchQuery.trim() ? 'Nenhum canal encontrado' : 'Nenhum canal disponível'}</span>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* EPG bar — transição menu → epg → hidden (como Nova pasta) */}
      {displayChannel && (
        <div className={`absolute bottom-8 left-8 right-8 z-30 transition-all duration-1000 ease-[cubic-bezier(0.2,0.8,0.2,1)]
            ${uiState === 'epg' ? 'translate-y-0 opacity-100' : 'translate-y-32 opacity-0 pointer-events-none'}
          `}>
          <div className="w-full max-w-350 mx-auto bg-black/85 border border-[#A855F7]/30 rounded-2xl p-5 shadow-[0_40px_80px_rgba(0,0,0,0.6),0_0_0_1px_rgba(168,85,247,0.15)] flex flex-col">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 bg-[#A855F7]/10 rounded-2xl flex items-center justify-center p-2 shrink-0 border border-[#A855F7]/30 overflow-hidden">
                  {displayChannel.logo ? <img src={displayChannel.logo} alt={displayChannel.name} className="w-full h-full object-contain" referrerPolicy="no-referrer" /> : <Tv className="w-7 h-7 text-[#A855F7]/50" />}
                </div>
                <div className="flex flex-col justify-center">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="px-2 py-0.5 bg-[#A855F7]/90 rounded text-[9px] font-black tracking-widest uppercase text-white shadow-[0_0_12px_rgba(168,85,247,0.4)]">LIVE</span>
                    <span className="text-[#A855F7]/90 text-xs font-bold tracking-[0.15em] uppercase">{displayChannel.name}</span>
                  </div>
                  <div className="flex items-end gap-2">
                    <h2 className="text-xl font-semibold text-white truncate max-w-175">{curProg?.title || displayChannel.program}</h2>
                    {curProg && (
                      <span className="text-[10px] font-bold text-purple-400/80 mb-0.5 whitespace-nowrap bg-purple-500/10 px-1.5 py-0.5 rounded-full border border-purple-500/20">
                        {epgView.formatTime(curProg.start)} – {epgView.formatTime(curProg.stop)}
                      </span>
                    )}
                  </div>
                </div>
                {curProg && (
                  <div className="flex flex-col items-end shrink-0 ml-3">
                    <span className="text-base font-black text-white leading-none">{remainingMin}</span>
                    <span className="text-[8px] font-bold text-[#A855F7]/60 uppercase tracking-widest">MIN RESTANTES</span>
                  </div>
                )}
              </div>
            </div>
            <div className="w-full h-1.5 bg-[#A855F7]/25 rounded-full overflow-hidden mb-3">
              {curProg && (
                <div className="h-full bg-linear-to-r from-[#A855F7] to-[#e9d5ff] rounded-full transition-all duration-1000 relative" style={{ width: `${progress}%` }}>
                  <div className="absolute right-0 top-0 bottom-0 w-20 bg-linear-to-r from-transparent to-white/30" />
                </div>
              )}
            </div>
            <div className="flex items-center gap-3 pt-3 border-t border-[#A855F7]/40">
              <span className="text-[9px] font-black text-[#A855F7]/80 uppercase tracking-[0.15em] whitespace-nowrap">A SEGUIR</span>
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                {nextProgs.length > 0 ? (
                  nextProgs.map((prog, idx) => (
                    <div key={idx} className="flex items-center gap-1.5 shrink-0 px-2.5 py-1 rounded-full bg-linear-to-br from-purple-600/85 to-purple-800/95 border border-purple-400/35">
                      <span className="text-[9px] font-bold text-purple-200 whitespace-nowrap">{epgView.formatTime(prog.start)}</span>
                      <span className="text-[10px] font-semibold text-white truncate max-w-35">{prog.title}</span>
                    </div>
                  ))
                ) : (
                  <span className="text-[10px] text-[#A855F7]/50">Sem informações sobre as próximas exibições</span>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Teclado virtual para busca de canais (TV Box) */}
      {showSearchKeyboard && (
        <div className="absolute inset-0 z-55 flex flex-col items-center justify-end bg-black/90 p-6 pb-12">
          <div className="w-full max-w-2xl mb-4 px-4 py-3 rounded-xl bg-white/10 border border-white/20">
            <span className="text-lg text-white font-medium">{channelSearchQuery || '\u00A0'}</span>
          </div>
          <div className="w-full max-w-2xl flex flex-col gap-2">
            {SEARCH_KEYBOARD_ROWS.map((row, rowIdx) => (
              <div key={rowIdx} className="flex gap-2 justify-center">
                {row.map((k, colIdx) => {
                  const flatIdx = SEARCH_KEYBOARD_ROWS.slice(0, rowIdx).reduce((acc, r) => acc + r.length, 0) + colIdx;
                  const label = k.action ? (k.action === 'backspace' ? '⌫' : k.action === 'space' ? 'Espaço' : k.action === 'clear' ? 'Limpar' : k.action === 'search' ? 'Buscar' : 'Fechar') : k.key;
                  const isFocused = flatIdx === focusedKeyIndex;
                  const flexGrow = k.action === 'space' ? 4 : k.action === 'backspace' || k.action === 'clear' || k.action === 'search' || k.action === 'close' ? 2 : 1;
                  return (
                    <button
                      key={flatIdx}
                      id={`key-${flatIdx}`}
                      tabIndex={0}
                      onClick={() => {
                        if (k.action === 'backspace') setChannelSearchQuery((q) => q.slice(0, -1));
                        else if (k.action === 'space') setChannelSearchQuery((q) => q + ' ');
                        else if (k.action === 'clear') setChannelSearchQuery('');
                        else if (k.action === 'close' || k.action === 'search') {
                          setFocusArea('channels');
                          const cat = categories.find((c) => c.id === openCategory);
                          const q2 = channelSearchQuery.trim().toLowerCase();
                          const list = cat ? (q2 ? cat.channels.filter((ch) => (ch.name || '').toLowerCase().includes(q2) || (ch.number || '').includes(q2) || (ch.program || '').toLowerCase().includes(q2)) : cat.channels) : [];
                          setFocusedChannel(list[0]?.id ?? null);
                        }
                        else setChannelSearchQuery((q) => q + k.key);
                      }}
                      className={`min-h-12 min-w-11 flex-1 rounded-xl font-bold text-sm transition-all outline-none max-w-13
                          ${isFocused ? 'bg-[#A855F7] text-white ring-2 ring-white/50 scale-105' : 'bg-white/20 text-white/90 hover:bg-white/30'}
                        `}
                      style={{ flex: `${flexGrow} 1 0` }}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Modal de senha para canais adultos */}
      {showAdultPasswordModal && (
        <div className="absolute inset-0 z-60 flex items-center justify-center bg-black/90 p-6">
          <div className="w-full max-w-md bg-linear-to-br from-[#1a0a1f] to-[#0d0515] rounded-3xl border border-white/20 shadow-2xl p-8 flex flex-col items-center gap-6">
            <div className="w-16 h-16 rounded-2xl bg-[#A855F7]/20 flex items-center justify-center border border-[#A855F7]/40">
              <Lock className="w-8 h-8 text-[#A855F7]" />
            </div>
            <h2 className="text-xl font-bold text-white text-center">Desbloquear canais adultos</h2>
            <p className="text-sm text-white/60 text-center">Digite a senha para acessar os canais adultos.</p>
            <div className="w-full flex flex-col gap-2">
              <input
                type="password"
                value={adultPasswordInput}
                onChange={(e) => { setAdultPasswordInput(e.target.value); setAdultPasswordError(false); }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleAdultPasswordSubmit();
                  if (e.key === 'Escape') handleAdultPasswordCancel();
                }}
                placeholder="Senha"
                className="w-full h-12 px-4 rounded-xl bg-white/10 border border-white/20 text-white placeholder:text-white/40 outline-none focus:border-[#A855F7]/60 focus:ring-2 focus:ring-[#A855F7]/30 transition-all"
                autoFocus
              />
              {adultPasswordError && (
                <span className="text-xs text-red-400 font-medium">Senha incorreta. Tente novamente.</span>
              )}
            </div>
            <div className="flex gap-3 w-full">
              <button
                tabIndex={0}
                onClick={handleAdultPasswordCancel}
                className="flex-1 h-12 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold transition-all border border-white/20"
              >
                Cancelar
              </button>
              <button
                tabIndex={0}
                onClick={handleAdultPasswordSubmit}
                className="flex-1 h-12 rounded-xl bg-linear-to-r from-[#A855F7] to-[#9333ea] hover:from-[#9333ea] hover:to-[#A855F7] text-white font-semibold transition-all shadow-lg shadow-[#A855F7]/30"
              >
                Desbloquear
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Guia de programação — estilo VisionOS (programação lado a lado) */}
      {showGuideOverlay && activeCategoryData && (
        <div className="absolute inset-0 z-50 flex flex-col p-6" style={{ background: 'rgba(8, 2, 18, 0.75)', backdropFilter: 'blur(12px)', WebkitBackdropFilter: 'blur(12px)' }}>
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-4">
              <button
                tabIndex={0}
                onClick={() => setShowGuideOverlay(false)}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all border border-[#A855F7]/30 hover:border-[#A855F7]/60"
                style={{ background: 'rgba(20, 5, 40, 0.55)', backdropFilter: 'blur(24px) saturate(1.4)', WebkitBackdropFilter: 'blur(24px) saturate(1.4)' }}
                title="Voltar (← ou ESC)"
              >
                <ChevronLeft className="w-5 h-5" />
                Voltar
              </button>
              <h1 className="text-2xl font-black tracking-tight text-white">Guia de Canais</h1>
              <span className="px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest bg-[#A855F7]/30 text-[#A855F7] border border-[#A855F7]/40">{activeCategoryData.name}</span>
            </div>
            <button
              tabIndex={0}
              onClick={() => setShowGuideOverlay(false)}
              className="px-5 py-2.5 rounded-xl text-sm font-semibold transition-all border border-[#A855F7]/30 hover:border-[#A855F7]/60"
              style={{ background: 'rgba(20, 5, 40, 0.55)', backdropFilter: 'blur(24px) saturate(1.4)', WebkitBackdropFilter: 'blur(24px) saturate(1.4)' }}
            >
              Fechar (ESC)
            </button>
          </div>
          <div className="flex-1 rounded-2xl overflow-hidden flex flex-col border shadow-2xl" style={{ background: 'rgba(15, 5, 30, 0.65)', backdropFilter: 'blur(32px) saturate(1.5)', WebkitBackdropFilter: 'blur(32px) saturate(1.5)', borderColor: 'rgba(168, 85, 247, 0.2)', boxShadow: 'inset 0 1px 0 rgba(168,85,247,0.12), 0 40px 80px rgba(0,0,0,0.5)' }}>
            <div className="flex border-b" style={{ background: 'rgba(20, 5, 40, 0.6)', borderColor: 'rgba(168, 85, 247, 0.15)' }}>
              <div className="w-48 px-6 py-4 font-bold text-sm text-[#A855F7]/80 shrink-0" style={{ borderRight: '1px solid rgba(168,85,247,0.1)' }}>Canais</div>
              <div className="flex-1 flex relative">
                {(() => {
                  const now = new Date();
                  const startH = now.getHours();
                  const startM = now.getMinutes() >= 30 ? 30 : 0;
                  return Array.from({ length: 8 }, (_, i) => {
                    const totalMins = (startH * 60 + startM) + i * 30;
                    const h = Math.floor(totalMins / 60) % 24;
                    const m = totalMins % 60;
                    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
                  });
                })().map((t, i) => (
                  <div key={i} className="flex-1 px-4 py-4 text-sm font-semibold text-white/40">{t}</div>
                ))}
                <div className="absolute left-1/3 top-0 bottom-0 w-0.5 bg-white/90 z-30 shadow-[0_0_15px_rgba(255,255,255,0.5)]">
                  <div className="absolute -top-1 -left-1 size-2 rounded-full bg-white" />
                </div>
              </div>
            </div>
            <div className="flex-1 overflow-y-auto p-2 space-y-2.5">
              {activeCategoryData.channels.map((ch, rowIdx) => {
                const schedule = epgReady ? getChannelScheduleCached(ch.name, 6) : [];
                const now = Date.now();
                const isSelected = selectedChannel?.id === ch.id;
                const isRowFocused = rowIdx === focusedEpgRow;
                return (
                  <div key={ch.id} className="flex group">
                    <div
                      className="w-48 h-20 rounded-xl flex items-center px-4 gap-3 mr-2 shrink-0 transition-all border"
                      style={isSelected
                        ? { background: 'rgba(168,85,247,0.25)', backdropFilter: 'blur(20px)', WebkitBackdropFilter: 'blur(20px)', borderColor: 'rgba(168,85,247,0.5)', boxShadow: '0 8px 32px rgba(168,85,247,0.3)' }
                        : isRowFocused
                        ? { background: 'rgba(168,85,247,0.15)', backdropFilter: 'blur(20px)', WebkitBackdropFilter: 'blur(20px)', borderColor: 'rgba(168,85,247,0.35)', boxShadow: '0 8px 32px rgba(168,85,247,0.2)' }
                        : { background: 'rgba(255,255,255,0.06)', backdropFilter: 'blur(16px)', WebkitBackdropFilter: 'blur(16px)', borderColor: 'rgba(255,255,255,0.08)' }
                      }
                    >
                      <div className="w-10 h-10 rounded-lg overflow-hidden shrink-0 bg-white/90 p-0.5">
                        {ch.logo ? <img src={ch.logo} alt="" className="w-full h-full object-contain" referrerPolicy="no-referrer" /> : <Tv className="w-full h-full p-2 text-white/40" />}
                      </div>
                      <span className="font-bold text-sm text-white truncate">{ch.name}</span>
                    </div>
                    <div className="flex-1 flex gap-2 min-w-0 overflow-x-auto no-scrollbar">
                      {schedule.length > 0 ? (
                        schedule.slice(0, 6).map((prog, idx) => {
                          const startMs = prog.start.getTime();
                          const stopMs = prog.stop.getTime();
                          const durationMs = stopMs - startMs;
                          const isCurrent = startMs <= now && stopMs > now;
                          const progress = isCurrent ? Math.min(100, Math.max(0, getProgrammeProgressCached(prog))) : 0;
                          const widthPx = Math.max(120, (durationMs / (30 * 60 * 1000)) * 100);
                          const isProgFocused = isRowFocused && idx === focusedEpgCol;
                          return (
                            <div
                              key={idx}
                              id={rowIdx === focusedEpgRow && idx === focusedEpgCol ? 'epg-focused' : undefined}
                              role="button"
                              tabIndex={0}
                              className="flex flex-col justify-center px-4 py-2 rounded-xl min-w-25 overflow-hidden cursor-pointer transition-all shrink-0 h-20 border relative"
                              style={isProgFocused
                                ? { background: 'rgba(168,85,247,0.4)', backdropFilter: 'blur(20px)', WebkitBackdropFilter: 'blur(20px)', borderColor: 'rgba(255,255,255,0.5)', boxShadow: '0 8px 32px rgba(168,85,247,0.35)', width: widthPx }
                                : isCurrent
                                ? { background: 'rgba(168,85,247,0.2)', backdropFilter: 'blur(16px)', WebkitBackdropFilter: 'blur(16px)', borderColor: 'rgba(168,85,247,0.35)', boxShadow: '0 4px 16px rgba(168,85,247,0.2)', width: widthPx }
                                : { background: 'rgba(255,255,255,0.06)', backdropFilter: 'blur(16px)', WebkitBackdropFilter: 'blur(16px)', borderColor: 'rgba(255,255,255,0.08)', width: widthPx }
                              }
                              onClick={() => { handleChannelSelect(ch); setShowGuideOverlay(false); }}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                  e.preventDefault();
                                  handleChannelSelect(ch);
                                  setShowGuideOverlay(false);
                                }
                              }}
                            >
                              {isCurrent && <div className="absolute inset-0 pointer-events-none rounded-xl" style={{ background: 'rgba(168,85,247,0.08)', width: `${progress}%` }} />}
                              <h3 className={`font-bold text-sm wrap-break-word whitespace-normal relative z-10 ${isCurrent || isProgFocused ? 'text-white' : 'text-white/80'}`}>{prog.title}</h3>
                              <p className="text-xs text-white/50 relative z-10">{epgView.formatTime(prog.start)} – {epgView.formatTime(prog.stop)}</p>
                              {isCurrent && (
                                <div className="w-full h-1 bg-white/20 rounded-full mt-2 overflow-hidden relative z-10">
                                  <div className="h-full bg-[#A855F7] rounded-full transition-all" style={{ width: `${progress}%` }} />
                                </div>
                              )}
                            </div>
                          );
                        })
                      ) : (
                        <div className="flex-1 flex items-center px-6 text-white/40 text-sm rounded-xl border" style={{ background: 'rgba(255,255,255,0.04)', backdropFilter: 'blur(16px)', WebkitBackdropFilter: 'blur(16px)', borderColor: 'rgba(255,255,255,0.06)' }}>Sem programação</div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
      <style>{`
        .no-scrollbar::-webkit-scrollbar { display: none; }
        .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
      `}</style>
    </div>
  );
};

export default LiveTV;
