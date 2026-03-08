import { useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';

export default function Layout() {
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();

  const isPlayer = location.pathname.includes('/player');
  const isLogin = location.pathname === '/login';
  const isProfiles = location.pathname === '/profiles';
  const isDevices = location.pathname === '/devices';
  const isSecurity = location.pathname === '/security';

  if (isPlayer || isLogin || isProfiles || isDevices || isSecurity) {
    return <Outlet />;
  }

  const isSettings = location.pathname === '/settings';

  return (
    <div className="min-h-screen bg-vision-bg text-slate-100 font-display selection:bg-primary/30 pb-32">
      <div className="purple-refraction"></div>
      
      {/* Sidebar Overlay */}
      <div 
        className={`fixed inset-0 z-[100] bg-black/60 backdrop-blur-sm transition-opacity duration-300 ${menuOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}`}
        onClick={() => setMenuOpen(false)}
      ></div>

      {/* Sidebar */}
      <aside 
        className={`fixed top-0 right-0 bottom-0 w-[280px] z-[110] glass-panel rounded-l-[2.5rem] p-6 flex flex-col gap-4 shadow-[-20px_0_50px_rgba(0,0,0,0.5)] overflow-y-auto no-scrollbar transition-transform duration-400 ease-in-out ${menuOpen ? 'translate-x-0' : 'translate-x-full'}`}
      >
        <div className="flex flex-col items-center gap-3 mb-2 pb-6 border-b border-white/10 text-center">
          <div className="size-16 rounded-full glass-panel p-1 border border-primary/40 overflow-hidden shadow-[0_0_15px_rgba(168,85,247,0.3)]">
            <img alt="Perfil" className="w-full h-full object-cover rounded-full" src="https://lh3.googleusercontent.com/aida-public/AB6AXuB2N3PH1ezPsLXKe8vSmsVlGwSd5I1DWpugVacOCoP4QwEC-kxxWxtFpPADq6ezQMPlGh7pLuvPEbkL13alKkAHp1pTPsaUpEwr5sxsd6zVG3TA9C8t_sd7ka6OKKexoSAW2wSI45uYNe8pJsBxMH8qaFA4J4DuzgM_SUZzKXBV4MZVDl4RRPzOiZ8zxO1s68CQGWK53upM-HrQT5DZi3LFrH5nYoOeAFipOYFtMJMdS9SOIx-KI7-HtjzNQCqClN7K-NQBBEu67gRr"/>
          </div>
          <div>
            <p className="text-white font-bold text-base">Alex Vision</p>
            <p className="text-primary text-[9px] font-black uppercase tracking-widest">Plano Premium</p>
          </div>
        </div>
        
        <nav className="flex flex-col gap-5">
          <Link to="/" onClick={() => setMenuOpen(false)} className="flex items-center gap-4 text-white group">
            <span className="material-symbols-outlined text-primary group-hover:scale-110 transition-transform text-xl">home</span>
            <span className="font-bold text-[11px] uppercase tracking-[0.15em]">Início</span>
          </Link>
          <Link to="/live" onClick={() => setMenuOpen(false)} className="flex items-center gap-4 text-slate-300 group">
            <span className="material-symbols-outlined group-hover:scale-110 transition-transform text-xl">connected_tv</span>
            <span className="font-bold text-[11px] uppercase tracking-[0.15em]">Canais ao Vivo</span>
          </Link>
          <Link to="/sports" onClick={() => setMenuOpen(false)} className="flex items-center gap-4 text-slate-300 group">
            <span className="material-symbols-outlined group-hover:scale-110 transition-transform text-xl">sports_soccer</span>
            <span className="font-bold text-[11px] uppercase tracking-[0.15em]">Esportes</span>
          </Link>
          <Link to="/movies" onClick={() => setMenuOpen(false)} className="flex items-center gap-4 text-slate-300 group">
            <span className="material-symbols-outlined group-hover:scale-110 transition-transform text-xl">movie</span>
            <span className="font-bold text-[11px] uppercase tracking-[0.15em]">Filmes</span>
          </Link>
          <Link to="/series" onClick={() => setMenuOpen(false)} className="flex items-center gap-4 text-slate-300 group">
            <span className="material-symbols-outlined group-hover:scale-110 transition-transform text-xl">tv</span>
            <span className="font-bold text-[11px] uppercase tracking-[0.15em]">Séries</span>
          </Link>
          <Link to="/kids" onClick={() => setMenuOpen(false)} className="flex items-center gap-4 text-slate-300 group">
            <span className="material-symbols-outlined group-hover:scale-110 transition-transform text-xl">child_care</span>
            <span className="font-bold text-[11px] uppercase tracking-[0.15em]">Kids</span>
          </Link>
          <div className="h-px bg-white/10 my-1"></div>
          <Link to="/settings" onClick={() => setMenuOpen(false)} className="flex items-center gap-4 text-slate-300 group">
            <span className="material-symbols-outlined group-hover:scale-110 transition-transform text-xl">settings</span>
            <span className="font-bold text-[11px] uppercase tracking-[0.15em]">Configurações</span>
          </Link>
        </nav>
        
        <div className="mt-auto pt-6 border-t border-white/10">
          <Link to="/login" className="flex items-center gap-4 text-red-400 font-bold text-[11px] uppercase tracking-[0.15em] active:scale-95 transition-transform">
            <span className="material-symbols-outlined text-xl">logout</span> Sair
          </Link>
        </div>
      </aside>

      {/* Header */}
      {!isSettings && (
        <header className="fixed top-0 left-0 right-0 z-[60] pt-6 px-6 bg-gradient-to-b from-vision-bg via-vision-bg/80 to-transparent pb-8">
          <div className="flex items-center justify-between">
            <Link to="/" className="text-2xl font-black tracking-tighter flex items-center">
              <span className="metallic-logo">RED</span><span className="metallic-red-x">X</span>
            </Link>
            <button 
              onClick={() => setMenuOpen(true)}
              className="size-10 flex items-center justify-center rounded-full glass-panel active:scale-95 transition-transform cursor-pointer"
            >
              <span className="material-symbols-outlined text-xl text-white">menu</span>
            </button>
          </div>
        </header>
      )}

      {/* Main Content */}
      <Outlet />

      {/* Bottom Navigation */}
      <nav className="fixed bottom-6 left-6 right-6 z-[60] glass-panel border border-white/20 px-8 py-5 rounded-[2.5rem] shadow-[0_15px_50px_-15px_rgba(0,0,0,0.8)]">
        <div className="flex justify-between items-center max-w-md mx-auto">
          <Link to="/" className={`flex flex-col items-center gap-1.5 ${location.pathname === '/' ? 'text-primary drop-shadow-[0_0_12px_rgba(168,85,247,0.8)]' : 'text-slate-400 hover:text-white transition-colors'}`}>
            <span className="material-symbols-outlined fill-1 text-[26px]">home</span>
            <span className="text-[8px] font-black uppercase tracking-[0.2em]">Início</span>
          </Link>
          <Link to="/live" className={`flex flex-col items-center gap-1.5 ${location.pathname === '/live' ? 'text-primary drop-shadow-[0_0_12px_rgba(168,85,247,0.8)]' : 'text-slate-400 hover:text-white transition-colors'}`}>
            <span className="material-symbols-outlined text-[26px]">connected_tv</span>
            <span className="text-[8px] font-black uppercase tracking-[0.2em]">Canais</span>
          </Link>
          <Link to="/sports" className={`flex flex-col items-center gap-1.5 ${location.pathname === '/sports' ? 'text-primary drop-shadow-[0_0_12px_rgba(168,85,247,0.8)]' : 'text-slate-400 hover:text-white transition-colors'}`}>
            <span className="material-symbols-outlined text-[26px]">sports_soccer</span>
            <span className="text-[8px] font-black uppercase tracking-[0.2em]">Futebol</span>
          </Link>
          <Link to="/settings" className={`flex flex-col items-center gap-1.5 ${location.pathname === '/settings' ? 'text-primary drop-shadow-[0_0_12px_rgba(168,85,247,0.8)]' : 'text-slate-400 hover:text-white transition-colors'}`}>
            <span className="material-symbols-outlined text-[26px]">settings</span>
            <span className="text-[8px] font-black uppercase tracking-[0.2em]">Ajustes</span>
          </Link>
        </div>
      </nav>
    </div>
  );
}
