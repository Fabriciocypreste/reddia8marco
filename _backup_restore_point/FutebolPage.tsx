/**
 * features/futebol/FutebolPage.tsx
 * Página principal de Futebol — Brasileirão Série A 2025
 * Design: Redflix Sports Streaming com glassmorphism (ref. screenshot)
 */
import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Trophy, Wifi, ChevronLeft, ChevronRight, Bell, Calendar,
  Clock, TrendingUp, Star
} from 'lucide-react';
import {
  getLiveMatches,
  type LiveMatch,
} from '@/services/sportsApi';
import {
  CLASSIFICACAO_BRASILEIRAO,
  RESULTADOS_RODADA_4,
  PROXIMOS_JOGOS_RODADA_5,
  PROXIMOS_JOGOS_RODADA_6,
  JOGO_DESTAQUE,
  getTeamBadge,
  type ClassificacaoRow,
  type MatchResult,
} from '@/services/brasileiraoData';
import * as BrasileiraoAPI from '@/services/brasileiraoApi';
import Navigation from '@/components/Navigation';
import { Page } from '@/types';

/* ═══════════════════════════════════════════════════════
   HELPERS
   ═══════════════════════════════════════════════════════ */

function getCountdown(dateStr: string, timeStr?: string) {
  try {
    const t = timeStr ? `${dateStr}T${timeStr}:00` : `${dateStr}T00:00:00`;
    const diff = new Date(t).getTime() - Date.now();
    if (diff <= 0 || isNaN(diff)) return null;
    return {
      days: Math.floor(diff / 86400000),
      hours: Math.floor((diff % 86400000) / 3600000),
      mins: Math.floor((diff % 3600000) / 60000),
      secs: Math.floor((diff % 60000) / 1000),
    };
  } catch { return null; }
}

function pad2(n: number) { return String(n).padStart(2, '0'); }

function formatHeroDate(dateStr: string) {
  try {
    const d = new Date(dateStr + 'T12:00:00');
    if (isNaN(d.getTime())) return dateStr;
    const weekday = d.toLocaleDateString('pt-BR', { weekday: 'long' }).toUpperCase();
    const day = d.getDate();
    const month = d.toLocaleDateString('pt-BR', { month: 'long' }).toUpperCase();
    return `${weekday}, ${day} DE ${month}`;
  } catch { return dateStr; }
}

function getDayAbbrev(dateStr: string) {
  try {
    const d = new Date(dateStr + 'T12:00:00');
    if (isNaN(d.getTime())) return '';
    return d.toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '').toUpperCase();
  } catch { return ''; }
}

/* Top scorers data */
const TOP_SCORERS = [
  { name: 'Gabigol', team: 'Flamengo', goals: 4, assists: 1 },
  { name: 'Calleri', team: 'São Paulo', goals: 3, assists: 2 },
  { name: 'Endrick', team: 'Palmeiras', goals: 3, assists: 1 },
  { name: 'Tiquinho', team: 'Botafogo', goals: 3, assists: 0 },
  { name: 'Lucero', team: 'Fortaleza', goals: 2, assists: 2 },
];

/* Flamengo vs Palmeiras hero image */
const HERO_BG = 'https://images.unsplash.com/photo-1574629810360-7efbbe195018?w=1920&q=80';

/* ═══════════════════════════════════════════════════════
   GLASSMORPHISM STYLES
   ═══════════════════════════════════════════════════════ */

const GLASS = {
  card: {
    background: 'rgba(255, 255, 255, 0.06)',
    border: '1px solid rgba(255, 255, 255, 0.12)',
    backdropFilter: 'blur(20px) saturate(150%)',
    WebkitBackdropFilter: 'blur(20px) saturate(150%)',
    boxShadow: '0 8px 32px rgba(0, 0, 0, 0.3), inset 0 1px 0 rgba(255, 255, 255, 0.06)',
  } as React.CSSProperties,
  section: {
    background: 'rgba(255, 255, 255, 0.03)',
    border: '1px solid rgba(255, 255, 255, 0.08)',
    backdropFilter: 'blur(24px) saturate(160%)',
    WebkitBackdropFilter: 'blur(24px) saturate(160%)',
    boxShadow: '0 8px 32px rgba(0, 0, 0, 0.25)',
  } as React.CSSProperties,
};

/* ═══════════════════════════════════════════════════════
   SUB-COMPONENTS
   ═══════════════════════════════════════════════════════ */

/* Team logo with fallback initials */
const TeamLogo: React.FC<{ name: string; size?: number; logoUrl?: string }> = ({ name, size = 48, logoUrl }) => {
  const badge = logoUrl || getTeamBadge(name);
  const px = `${size}px`;
  return (
    <div
      className="rounded-full bg-white/10 border border-white/15 overflow-hidden flex items-center justify-center shrink-0"
      style={{ width: px, height: px }}
    >
      {badge ? (
        <img
          src={badge} alt={name}
          className="w-full h-full object-contain p-1"
          loading="lazy"
          onError={(e) => {
            (e.target as HTMLImageElement).style.display = 'none';
            const sp = (e.target as HTMLImageElement).parentElement?.querySelector('span');
            if (sp) sp.style.display = 'flex';
          }}
        />
      ) : null}
      <span
        className="font-extrabold tracking-wider text-white/70"
        style={{ display: badge ? 'none' : 'flex', fontSize: `${Math.max(8, size * 0.22)}px` }}
      >
        {(name || '???').slice(0, 3).toUpperCase()}
      </span>
    </div>
  );
};

/* Horizontal scroll container with nav arrows */
const HorizontalScroll: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const ref = useRef<HTMLDivElement>(null);
  const scroll = useCallback((dir: number) => {
    ref.current?.scrollBy({ left: dir * 320, behavior: 'smooth' });
  }, []);
  return (
    <div className="relative group/scroll">
      <button
        onClick={() => scroll(-1)}
        className="absolute left-0 top-1/2 -translate-y-1/2 z-10 w-10 h-10 rounded-full flex items-center justify-center text-white opacity-0 group-hover/scroll:opacity-100 transition-opacity duration-300"
        style={{ background: 'rgba(0,0,0,0.7)', border: '1px solid rgba(255,255,255,0.15)' }}
      >
        <ChevronLeft size={20} />
      </button>
      <div ref={ref} className="flex gap-4 overflow-x-auto pb-3 futebol-hide-scrollbar scroll-smooth">
        {children}
      </div>
      <button
        onClick={() => scroll(1)}
        className="absolute right-0 top-1/2 -translate-y-1/2 z-10 w-10 h-10 rounded-full flex items-center justify-center text-white opacity-0 group-hover/scroll:opacity-100 transition-opacity duration-300"
        style={{ background: 'rgba(0,0,0,0.7)', border: '1px solid rgba(255,255,255,0.15)' }}
      >
        <ChevronRight size={20} />
      </button>
    </div>
  );
};

/* Live match card (API) */
const LiveMatchCard: React.FC<{ match: LiveMatch }> = ({ match }) => (
  <div
    className="w-[320px] shrink-0 rounded-2xl p-5 transition-all duration-300 hover:scale-[1.02] cursor-default"
    style={{ ...GLASS.card, borderColor: 'rgba(229,9,20,0.25)' }}
  >
    <div className="flex items-center justify-between mb-3">
      <div className="flex items-center gap-2">
        <span className="relative flex h-2 w-2">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-500 opacity-75" />
          <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500" />
        </span>
        <span className="text-[10px] font-bold uppercase tracking-widest text-red-400">Ao Vivo</span>
      </div>
      {match.elapsed && (
        <span className="text-[10px] font-bold text-white/40 flex items-center gap-1">
          <Clock size={10} />{match.elapsed}'
        </span>
      )}
    </div>
    <div className="flex items-center justify-between gap-2">
      <div className="flex flex-col items-center gap-1.5 flex-1 min-w-0">
        <TeamLogo name={match.home_team} size={50} />
        <span className="text-[11px] font-bold text-white truncate max-w-[90px] text-center">{match.home_team}</span>
      </div>
      <div className="flex items-center gap-2">
        <span className="text-3xl font-extrabold text-white">{match.home_score ?? 0}</span>
        <span className="text-lg font-bold text-white/20">-</span>
        <span className="text-3xl font-extrabold text-white">{match.away_score ?? 0}</span>
      </div>
      <div className="flex flex-col items-center gap-1.5 flex-1 min-w-0">
        <TeamLogo name={match.away_team} size={50} />
        <span className="text-[11px] font-bold text-white truncate max-w-[90px] text-center">{match.away_team}</span>
      </div>
    </div>
    <div className="mt-3 pt-2.5 border-t border-white/8 flex items-center gap-2">
      <Trophy size={11} className="text-white/25" />
      <span className="text-[9px] font-medium text-white/25 truncate">{match.league || 'Brasileirão'}</span>
    </div>
  </div>
);

/* Próximos Jogos / Resultados card — matches screenshot style */
const MatchCard: React.FC<{ match: MatchResult }> = ({ match }) => {
  const isFinished = match.status === 'FT';
  const dayAbbrev = getDayAbbrev(match.date);
  const competition = match.round <= 4 ? 'Brasileirão' : 'Brasileirão';

  return (
    <div
      className="w-[220px] shrink-0 rounded-2xl overflow-hidden transition-all duration-300 hover:scale-[1.03] cursor-default"
      style={GLASS.card}
    >
      {/* Top: teams + score/time */}
      <div className="px-4 pt-4 pb-3">
        <div className="flex items-center justify-between gap-2">
          {/* Home */}
          <div className="flex flex-col items-center gap-1.5 flex-1 min-w-0">
            <TeamLogo name={match.home} size={40} />
            <span className="text-[10px] font-bold text-white truncate max-w-[70px] text-center leading-tight">{match.home}</span>
          </div>

          {/* Center: day + time/score */}
          <div className="flex flex-col items-center gap-0.5 px-1">
            <span className="text-[9px] font-bold text-white/35 uppercase">{dayAbbrev}</span>
            {isFinished ? (
              <div className="flex items-center gap-1.5">
                <span className="text-xl font-extrabold text-white">{match.homeScore}</span>
                <span className="text-xs font-bold text-white/20">x</span>
                <span className="text-xl font-extrabold text-white">{match.awayScore}</span>
              </div>
            ) : (
              <span className="text-base font-extrabold text-white">{match.time}</span>
            )}
            {isFinished && (
              <span className="text-[8px] font-bold text-emerald-400 uppercase tracking-wide">Final</span>
            )}
          </div>

          {/* Away */}
          <div className="flex flex-col items-center gap-1.5 flex-1 min-w-0">
            <TeamLogo name={match.away} size={40} />
            <span className="text-[10px] font-bold text-white truncate max-w-[70px] text-center leading-tight">{match.away}</span>
          </div>
        </div>
      </div>

      {/* Bottom: competition + notify */}
      <div className="px-4 py-2.5 border-t border-white/8 flex items-center justify-between">
        <div className="flex items-center gap-1.5 min-w-0">
          <Trophy size={10} className="text-white/25 shrink-0" />
          <span className="text-[9px] font-semibold text-white/30 truncate">{competition}</span>
        </div>
        {!isFinished ? (
          <button
            className="flex items-center gap-1 px-2.5 py-1 rounded-md text-[9px] font-bold text-white/60 hover:text-white transition-colors"
            style={{ background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.12)' }}
          >
            <Bell size={9} />
            Notify Me
          </button>
        ) : (
          <span className="text-[9px] font-bold text-white/20 uppercase">Encerrado</span>
        )}
      </div>
    </div>
  );
};

/* Form badge (V/E/D) */
const FormBadge: React.FC<{ result: 'W' | 'D' | 'L' }> = ({ result }) => {
  const map = {
    W: { bg: 'rgba(34,197,94,0.15)', color: '#22c55e', border: 'rgba(34,197,94,0.3)', label: 'V' },
    D: { bg: 'rgba(234,179,8,0.15)', color: '#eab308', border: 'rgba(234,179,8,0.3)', label: 'E' },
    L: { bg: 'rgba(239,68,68,0.15)', color: '#ef4444', border: 'rgba(239,68,68,0.3)', label: 'D' },
  }[result];
  return (
    <span
      className="w-5 h-5 rounded text-[9px] font-extrabold flex items-center justify-center"
      style={{ background: map.bg, color: map.color, border: `1px solid ${map.border}` }}
    >
      {map.label}
    </span>
  );
};

/* Standings table */
const ClassificacaoTable: React.FC<{ data: ClassificacaoRow[] }> = ({ data }) => {
  const gridCols = 'grid-cols-[36px_1fr_40px_32px_32px_32px_32px_36px_40px_96px]';
  return (
    <div className="rounded-2xl overflow-hidden" style={GLASS.section}>
      <div className={`grid ${gridCols} gap-1 px-5 py-3 text-[9px] font-bold uppercase tracking-wider text-white/25 border-b border-white/8`}>
        <span className="text-center">#</span>
        <span>Clube</span>
        <span className="text-center">PTS</span>
        <span className="text-center">J</span>
        <span className="text-center">V</span>
        <span className="text-center">E</span>
        <span className="text-center">D</span>
        <span className="text-center">SG</span>
        <span className="text-center">%</span>
        <span className="text-center">Forma</span>
      </div>
      {data.map((row) => {
        const zone = row.pos <= 4 ? 'liberta' : row.pos <= 8 ? 'sula' : row.pos >= 17 ? 'rebaixa' : '';
        const barColor = zone === 'liberta' ? '#3b82f6' : zone === 'sula' ? '#f97316' : zone === 'rebaixa' ? '#ef4444' : 'transparent';
        const posColor = zone === 'liberta' ? 'text-blue-400' : zone === 'sula' ? 'text-orange-400' : zone === 'rebaixa' ? 'text-red-400' : 'text-white/40';
        const aprov = row.j > 0 ? ((row.pts / (row.j * 3)) * 100).toFixed(0) + '%' : '-';
        return (
          <div
            key={row.team}
            className={`grid ${gridCols} gap-1 px-5 py-2.5 items-center border-b border-white/[0.04] hover:bg-white/[0.03] transition-colors text-[11px]`}
          >
            <div className="flex items-center gap-1">
              <span className="w-[3px] h-4 rounded-full" style={{ background: barColor }} />
              <span className={`font-extrabold text-center flex-1 ${posColor}`}>{row.pos}</span>
            </div>
            <div className="flex items-center gap-2.5 min-w-0">
              <TeamLogo name={row.team} size={24} />
              <span className="font-semibold text-white truncate">{row.team}</span>
            </div>
            <span className="text-center font-extrabold text-white">{row.pts}</span>
            <span className="text-center text-white/40">{row.j}</span>
            <span className="text-center text-white/40">{row.v}</span>
            <span className="text-center text-white/40">{row.e}</span>
            <span className="text-center text-white/40">{row.d}</span>
            <span className={`text-center font-bold ${row.sg > 0 ? 'text-emerald-400' : row.sg < 0 ? 'text-red-400' : 'text-white/30'}`}>
              {row.sg > 0 ? '+' : ''}{row.sg}
            </span>
            <span className="text-center text-white/40">{aprov}</span>
            <div className="flex items-center justify-center gap-0.5">
              {row.form.map((f, i) => <FormBadge key={i} result={f} />)}
            </div>
          </div>
        );
      })}
      <div className="flex items-center gap-5 px-5 py-3 text-[9px] text-white/25">
        <div className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-blue-500" />Libertadores</div>
        <div className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-orange-500" />Sul-Americana</div>
        <div className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-red-500" />Rebaixamento</div>
      </div>
    </div>
  );
};

/* Section heading */
const SectionHeader: React.FC<{ icon: React.ReactNode; title: string; badge?: string }> = ({ icon, title, badge }) => (
  <div className="flex items-center gap-3 mb-5">
    {icon}
    <h2 className="text-lg font-extrabold uppercase tracking-tight">{title}</h2>
    {badge && (
      <span className="text-[10px] font-bold text-white/30 px-2.5 py-1 rounded-md" style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)' }}>
        {badge}
      </span>
    )}
  </div>
);

/* Round tab button */
const RoundTab: React.FC<{ label: string; active: boolean; onClick: () => void }> = ({ label, active, onClick }) => (
  <button
    onClick={onClick}
    className={`shrink-0 px-5 py-2 rounded-xl text-[11px] font-bold uppercase tracking-wider transition-all duration-200 ${
      active ? 'text-white' : 'text-white/40 hover:text-white/70'
    }`}
    style={active ? {
      background: 'rgba(229,9,20,0.2)',
      border: '1px solid rgba(229,9,20,0.35)',
      boxShadow: '0 0 16px rgba(229,9,20,0.15)',
    } : {
      background: 'rgba(255,255,255,0.04)',
      border: '1px solid rgba(255,255,255,0.08)',
    }}
  >
    {label}
  </button>
);

/* ═══════════════════════════════════════════════════════
   MAIN PAGE
   ═══════════════════════════════════════════════════════ */

const FutebolPage: React.FC = () => {
  const routeNavigate = useNavigate();
  const [liveMatches, setLiveMatches] = useState<LiveMatch[]>([]);
  const [countdown, setCountdown] = useState<ReturnType<typeof getCountdown>>(null);
  const [activeRound, setActiveRound] = useState<'rodada4' | 'rodada5' | 'rodada6'>('rodada5');
  
  // Estados para dados da API
  const [classificacao, setClassificacao] = useState<ClassificacaoRow[]>(CLASSIFICACAO_BRASILEIRAO);
  const [proximosJogos, setProximosJogos] = useState<MatchResult[]>(PROXIMOS_JOGOS_RODADA_5);
  const [resultados, setResultados] = useState<MatchResult[]>(RESULTADOS_RODADA_4);
  const [artilheiros, setArtilheiros] = useState(TOP_SCORERS);
  const [apiLoading, setApiLoading] = useState(false);

  const hero = JOGO_DESTAQUE;

  // Navigation handler — same logic as LegacyApp
  const handleNavigate = useCallback((page: Page) => {
    switch (page) {
      case Page.HOME: routeNavigate('/'); break;
      case Page.FUTEBOL: routeNavigate('/futebol'); break;
      case Page.LIVE: routeNavigate('/canais'); break;
      case Page.SEARCH: routeNavigate('/search'); break;
      default: routeNavigate('/'); break;
    }
  }, [routeNavigate]);

  const roundMatches = useMemo(() => {
    switch (activeRound) {
      case 'rodada4': return RESULTADOS_RODADA_4;
      case 'rodada5': return PROXIMOS_JOGOS_RODADA_5;
      case 'rodada6': return PROXIMOS_JOGOS_RODADA_6;
    }
  }, [activeRound]);

  // Carregar dados da API do Brasileirão
  useEffect(() => {
    let mounted = true;
    const loadBrasileiraoData = async () => {
      setApiLoading(true);
      try {
        // Verificar se API está disponível
        const isApiAvailable = await BrasileiraoAPI.checkApiHealth();
        
        if (isApiAvailable) {
          console.log('[Futebol] API disponível, carregando dados...');
          
          // Carregar classificação
          const classificacaoData = await BrasileiraoAPI.getClassificacao();
          if (mounted && classificacaoData.length > 0) {
            setClassificacao(classificacaoData);
          }
          
          // Carregar próximos jogos
          const proximosData = await BrasileiraoAPI.getProximosJogos();
          if (mounted && proximosData.length > 0) {
            setProximosJogos(proximosData);
          }
          
          // Carregar resultados
          const resultadosData = await BrasileiraoAPI.getResultados();
          if (mounted && resultadosData.length > 0) {
            setResultados(resultadosData);
          }
          
          // Carregar artilharia
          const artilhariaData = await BrasileiraoAPI.getArtilharia();
          if (mounted && artilhariaData.length > 0) {
            setArtilheiros(artilhariaData);
          }
          
          console.log('[Futebol] Dados da API carregados com sucesso');
        } else {
          console.log('[Futebol] API não disponível, usando dados estáticos');
        }
      } catch (error) {
        console.error('[Futebol] Erro ao carregar dados da API:', error);
        console.log('[Futebol] Usando dados estáticos como fallback');
      } finally {
        if (mounted) setApiLoading(false);
      }
    };
    
    loadBrasileiraoData();
    return () => { mounted = false; };
  }, []);

  // Live matches polling
  useEffect(() => {
    let mounted = true;
    const load = async () => {
      try {
        const live = await getLiveMatches();
        if (mounted) setLiveMatches(live);
      } catch (e) { console.error('[Futebol] Live fetch error:', e); }
    };
    load();
    const iv = setInterval(load, 30000);
    return () => { mounted = false; clearInterval(iv); };
  }, []);

  // Countdown ticker
  useEffect(() => {
    const tick = () => setCountdown(getCountdown(hero.date, hero.time));
    tick();
    const iv = setInterval(tick, 1000);
    return () => clearInterval(iv);
  }, [hero.date, hero.time]);

  return (
    <div className="relative min-h-screen w-full overflow-x-hidden overflow-y-auto flex flex-col items-center text-white">

      {/* ════════════════ NAVIGATION (same as LegacyApp) ════════════════ */}
      <header className="fixed top-0 left-0 right-0 z-50 flex items-center pointer-events-none bg-linear-to-b from-black/80 to-transparent pt-4 pb-12 px-12">
        <div className="w-full pointer-events-auto">
          <Navigation
            currentPage={Page.FUTEBOL}
            onNavigate={handleNavigate}
            profile={null}
            onProfileClick={() => routeNavigate('/')}
          />
        </div>
      </header>

      {/* ════════════════ HERO BANNER (same gradients as Home HeroBanner) ════════════════ */}
      <section className="relative w-full overflow-hidden" style={{ height: '100vh', minHeight: '100vh' }}>
        {/* Background photo */}
        <div className="absolute inset-0">
          <img
            src={HERO_BG}
            alt="Brasileirão"
            className="w-full h-full object-cover"
            style={{ objectPosition: 'center 25%' }}
          />
        </div>

        {/* Gradientes — mesma lógica do HeroBanner da Home */}
        <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/40 to-transparent z-20" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent z-20" />
        {/* Efeito esfumaçado roxo canto esquerdo — paleta REDx */}
        <div
          className="absolute inset-0 w-[55%] h-full z-20 pointer-events-none"
          style={{
            background: 'radial-gradient(ellipse 140% 180% at 0% 85%, rgba(109,40,217,0.55) 0%, rgba(77,29,149,0.4) 20%, rgba(42,17,88,0.28) 40%, rgba(20,10,46,0.15) 60%, rgba(11,6,24,0.08) 75%, transparent 95%)',
          }}
        />
        {/* Efeito esfumaçado na borda inferior — transição suave para o background (#090912) */}
        <div
          className="absolute bottom-0 left-0 right-0 z-20 pointer-events-none"
          style={{
            height: '50%',
            background: 'linear-gradient(to top, rgba(9,9,18,0.98) 0%, rgba(9,9,18,0.75) 25%, rgba(9,9,18,0.4) 50%, transparent 100%)',
          }}
        />

        {/* Hero content */}
        <div className="relative z-30 w-full max-w-7xl mx-auto px-6 md:px-12 flex items-end" style={{ minHeight: '70vh' }}>
          <div className="pb-10 w-full">
            {/* Team names — large bold */}
            <h1 className="text-5xl md:text-7xl lg:text-8xl font-black uppercase leading-[0.9] tracking-tight mb-1">
              {hero.home}
            </h1>
            <h1 className="text-5xl md:text-7xl lg:text-8xl font-black uppercase leading-[0.9] tracking-tight text-white/60 mb-5">
              vs. {hero.away}
            </h1>

            {/* Match info line */}
            <p className="text-sm font-semibold text-white/50 mb-6">
              Brasileirão Redflix | {formatHeroDate(hero.date)} | {hero.time}
            </p>

            {/* Countdown — plain numbers like screenshot */}
            {countdown && (
              <div className="flex items-end gap-2 mb-8">
                <div className="flex flex-col items-center">
                  <span className="text-5xl md:text-6xl font-black tabular-nums">{pad2(countdown.days)}</span>
                  <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/40 mt-1">DAYS</span>
                </div>
                <span className="text-4xl md:text-5xl font-black text-white/25 mx-1 mb-3">:</span>
                <div className="flex flex-col items-center">
                  <span className="text-5xl md:text-6xl font-black tabular-nums">{pad2(countdown.hours)}</span>
                  <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/40 mt-1">HOURS</span>
                </div>
                <span className="text-4xl md:text-5xl font-black text-white/25 mx-1 mb-3">:</span>
                <div className="flex flex-col items-center">
                  <span className="text-5xl md:text-6xl font-black tabular-nums">{pad2(countdown.mins)}</span>
                  <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/40 mt-1">MINS</span>
                </div>
              </div>
            )}

            {/* WATCH LIVE button — outlined glass style like screenshot */}
            <button
              className="px-10 py-3.5 rounded-full text-sm font-black uppercase tracking-[0.2em] transition-all duration-300 hover:scale-105 hover:bg-white/15"
              style={{
                background: 'rgba(255,255,255,0.08)',
                border: '2px solid rgba(255,255,255,0.7)',
                backdropFilter: 'blur(12px)',
              }}
            >
              WATCH LIVE
            </button>
          </div>

          {/* Brasileirão Redflix badge — right side */}
          <div className="hidden md:flex flex-col items-center gap-2 absolute right-12 top-1/2 -translate-y-1/2">
            <div className="w-20 h-20 rounded-full flex items-center justify-center" style={{ background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.2)', backdropFilter: 'blur(12px)' }}>
              <Trophy size={36} className="text-white/80" />
            </div>
            <span className="text-[10px] font-extrabold uppercase tracking-[0.15em] text-white/50 text-center leading-tight">
              Brasileirão<br/>Redflix
            </span>
          </div>
        </div>
      </section>

      {/* ════════════════ LIVE MATCHES (API) ════════════════ */}
      {liveMatches.length > 0 && (
        <section className="max-w-7xl mx-auto px-6 md:px-12 mt-10">
          <SectionHeader
            icon={<Wifi size={16} className="text-red-500 animate-pulse" />}
            title="Ao Vivo"
            badge={`${liveMatches.length} jogo${liveMatches.length > 1 ? 's' : ''}`}
          />
          <HorizontalScroll>
            {liveMatches.map((m) => <LiveMatchCard key={m.id} match={m} />)}
          </HorizontalScroll>
        </section>
      )}

      {/* ════════════════ PRÓXIMOS JOGOS ════════════════ */}
      <section className="max-w-7xl mx-auto px-6 md:px-12 mt-12">
        <SectionHeader
          icon={<Calendar size={16} className="text-white/50" />}
          title="Próximos Jogos"
        />

        {/* Round tabs */}
        <div className="flex gap-3 overflow-x-auto pb-5 futebol-hide-scrollbar">
          <RoundTab label="Rodada 4 · Resultados" active={activeRound === 'rodada4'} onClick={() => setActiveRound('rodada4')} />
          <RoundTab label="Rodada 5 · Próximos" active={activeRound === 'rodada5'} onClick={() => setActiveRound('rodada5')} />
          <RoundTab label="Rodada 6 · Próximos" active={activeRound === 'rodada6'} onClick={() => setActiveRound('rodada6')} />
        </div>

        {/* Match cards scroll */}
        <HorizontalScroll>
          {roundMatches.map((m, i) => <MatchCard key={`${m.home}-${m.away}-${i}`} match={m} />)}
        </HorizontalScroll>
      </section>

      {/* ════════════════ CLASSIFICAÇÃO + ARTILHEIROS ════════════════ */}
      <section className="max-w-7xl mx-auto px-6 md:px-12 mt-14">
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-8">
          {/* Standings */}
          <div>
            <SectionHeader
              icon={<Trophy size={16} className="text-white/50" />}
              title="Classificação"
              badge="Rodada 4"
            />
            <div className="overflow-x-auto futebol-hide-scrollbar">
              <div className="min-w-[680px]">
                <ClassificacaoTable data={classificacao} />
              </div>
            </div>
          </div>

          {/* Top Scorers */}
          <div>
            <SectionHeader
              icon={<TrendingUp size={16} className="text-white/50" />}
              title="Artilheiros"
            />
            <div className="rounded-2xl overflow-hidden" style={GLASS.section}>
              {artilheiros.map((player: any, i) => (
                <div
                  key={player.name || player.playerName || i}
                  className="flex items-center gap-3 px-4 py-3.5 border-b border-white/[0.04] hover:bg-white/[0.03] transition-colors"
                >
                  <span className="w-6 text-center text-sm font-extrabold text-white/20">{i + 1}</span>
                  <div className="w-9 h-9 rounded-full flex items-center justify-center shrink-0" style={{ background: 'rgba(229,9,20,0.12)', border: '1px solid rgba(229,9,20,0.2)' }}>
                    <Star size={14} className="text-[#e50914]" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-[13px] font-bold text-white truncate">{player.name || player.playerName}</p>
                    <div className="flex items-center gap-1.5">
                      <TeamLogo name={player.team} size={12} />
                      <span className="text-[9px] font-medium text-white/25">{player.team}</span>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-base font-extrabold text-white">{player.goals}</p>
                    <p className="text-[8px] font-semibold text-white/20">{player.assists || 0} assist.</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ════════════════ FOOTER ════════════════ */}
      <footer className="max-w-7xl mx-auto px-6 md:px-12 mt-20 pt-8 border-t border-white/[0.06]">
        <div className="flex flex-col items-center gap-3 pb-10">
          <img src="/logored.png" alt="Redflix" className="h-5 w-auto object-contain opacity-50" />
          <div className="flex items-center gap-4 text-[10px] text-white/25">
            <span>Terms and Privacy Notice</span>
            <span className="text-white/10">·</span>
            <span>Send us feedback</span>
            <span className="text-white/10">·</span>
            <span>Help</span>
          </div>
          <p className="text-[9px] text-white/15">© 1996-{new Date().getFullYear()}, Amazon.com, Inc. or its affiliates</p>
        </div>
      </footer>

      {/* Scrollbar hide */}
      <style>{`
        .futebol-hide-scrollbar::-webkit-scrollbar { display: none; }
        .futebol-hide-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
      `}</style>
    </div>
  );
};

export default FutebolPage;
