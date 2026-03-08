import { Link } from 'react-router-dom';

export default function Devices() {
  return (
    <div className="min-h-screen bg-vision-bg text-slate-100 font-display selection:bg-primary/30 pb-12">
      <div className="purple-refraction"></div>
      
      <header className="fixed top-0 left-0 right-0 z-[60] pt-8 px-6 pb-4 bg-gradient-to-b from-[#0f011a] via-[#0f011a]/80 to-transparent">
        <div className="flex items-center justify-between">
          <Link to="/settings" className="size-10 flex items-center justify-center rounded-full glass-panel active:scale-95 transition-transform">
            <span className="material-symbols-outlined text-xl text-white">arrow_back_ios_new</span>
          </Link>
          <h1 className="text-2xl font-black tracking-tighter flex items-center">
            <span className="metallic-logo">RED</span><span className="metallic-red-x">X</span>
          </h1>
          <div className="size-10"></div> 
        </div>
        <div className="mt-8">
          <h2 className="text-2xl font-bold tracking-tight text-white">Gerenciar Aparelhos</h2>
          <p className="text-slate-400 text-xs mt-1 uppercase tracking-widest font-semibold">Aparelhos Conectados à sua conta</p>
        </div>
      </header>
      
      <main className="relative z-20 pt-44 px-6 pb-12 space-y-4">
        <div className="glass-panel p-5 rounded-[2rem] flex items-center gap-5 border-white/5 shadow-xl">
          <div className="size-14 rounded-2xl bg-primary/20 flex items-center justify-center border border-primary/30 shadow-[0_0_15px_rgba(168,85,247,0.2)]">
            <span className="material-symbols-outlined text-3xl text-primary">smartphone</span>
          </div>
          <div className="flex-1">
            <h3 className="text-sm font-black text-white">iPhone 15 Pro</h3>
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mt-0.5">Visto pela última vez: Agora</p>
            <p className="text-[10px] text-primary/80 font-bold uppercase tracking-wider">Dispositivo Atual</p>
          </div>
          <button className="px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest opacity-30 cursor-not-allowed border border-white/10">
            Sessão
          </button>
        </div>
        
        <div className="glass-panel p-5 rounded-[2rem] flex items-center gap-5 border-white/5 shadow-xl">
          <div className="size-14 rounded-2xl bg-white/5 flex items-center justify-center border border-white/10">
            <span className="material-symbols-outlined text-3xl text-slate-300">tv_gen</span>
          </div>
          <div className="flex-1">
            <h3 className="text-sm font-black text-white">Samsung QLED 4K</h3>
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mt-0.5">São Paulo, Brasil</p>
            <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Há 2 dias</p>
          </div>
          <button className="neon-remove-btn px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest active:scale-95">
            Remover
          </button>
        </div>
        
        <div className="glass-panel p-5 rounded-[2rem] flex items-center gap-5 border-white/5 shadow-xl">
          <div className="size-14 rounded-2xl bg-white/5 flex items-center justify-center border border-white/10">
            <span className="material-symbols-outlined text-3xl text-slate-300">desktop_windows</span>
          </div>
          <div className="flex-1">
            <h3 className="text-sm font-black text-white">Chrome - macOS</h3>
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mt-0.5">Rio de Janeiro, Brasil</p>
            <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Há 1 semana</p>
          </div>
          <button className="neon-remove-btn px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest active:scale-95">
            Remover
          </button>
        </div>
        
        <div className="glass-panel p-5 rounded-[2rem] flex items-center gap-5 border-white/5 shadow-xl">
          <div className="size-14 rounded-2xl bg-white/5 flex items-center justify-center border border-white/10">
            <span className="material-symbols-outlined text-3xl text-slate-300">tablet_mac</span>
          </div>
          <div className="flex-1">
            <h3 className="text-sm font-black text-white">iPad Air</h3>
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mt-0.5">São Paulo, Brasil</p>
            <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Ontem às 21:45</p>
          </div>
          <button className="neon-remove-btn px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest active:scale-95">
            Remover
          </button>
        </div>
        
        <section className="mt-8 p-6 glass-panel rounded-[2.5rem] bg-primary/5 border-primary/10">
          <div className="flex items-start gap-4">
            <span className="material-symbols-outlined text-primary text-2xl">security</span>
            <div>
              <h4 className="text-xs font-black text-white uppercase tracking-widest">Dica de Segurança</h4>
              <p className="text-[10px] text-slate-400 mt-2 leading-relaxed">Se você não reconhece algum desses aparelhos, recomendamos que altere sua senha imediatamente para proteger sua conta.</p>
              <button className="mt-4 text-[10px] font-black text-primary uppercase tracking-widest flex items-center gap-2">
                Alterar Senha <span className="material-symbols-outlined text-xs">open_in_new</span>
              </button>
            </div>
          </div>
        </section>
      </main>
      
      <div className="fixed bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-[#0f011a] to-transparent pointer-events-none z-30"></div>
    </div>
  );
}
