import { Link, useNavigate } from 'react-router-dom';

export default function Settings() {
  const navigate = useNavigate();

  return (
    <>
      <header className="sticky top-0 z-[60] pt-8 pb-4 px-6 backdrop-blur-md bg-vision-bg/40">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button onClick={() => navigate(-1)} className="size-10 flex items-center justify-center rounded-full glass-panel active:scale-90 transition-transform">
              <span className="material-symbols-outlined text-white text-xl">arrow_back_ios_new</span>
            </button>
            <h1 className="text-xl font-bold tracking-tight text-white">Configurações</h1>
          </div>
          <div className="text-xl font-black tracking-tighter flex items-center opacity-80">
            <span className="metallic-logo">RED</span><span className="metallic-red-x">X</span>
          </div>
        </div>
      </header>

      <main className="relative z-20 px-6 mt-4 pb-32 space-y-6">
        <div className="glass-panel rounded-3xl p-5 flex items-center gap-4 border-primary/20">
        <div className="size-14 rounded-full glass-panel p-1 border border-primary/40 overflow-hidden">
          <img alt="Perfil" className="w-full h-full object-cover rounded-full" src="https://lh3.googleusercontent.com/aida-public/AB6AXuB2N3PH1ezPsLXKe8vSmsVlGwSd5I1DWpugVacOCoP4QwEC-kxxWxtFpPADq6ezQMPlGh7pLuvPEbkL13alKkAHp1pTPsaUpEwr5sxsd6zVG3TA9C8t_sd7ka6OKKexoSAW2wSI45uYNe8pJsBxMH8qaFA4J4DuzgM_SUZzKXBV4MZVDl4RRPzOiZ8zxO1s68CQGWK53upM-HrQT5DZi3LFrH5nYoOeAFipOYFtMJMdS9SOIx-KI7-HtjzNQCqClN7K-NQBBEu67gRr"/>
        </div>
        <div>
          <p className="text-white font-bold text-lg">Alex Vision</p>
          <p className="text-primary text-[10px] font-black uppercase tracking-widest">Membro desde 2023</p>
        </div>
      </div>
      
      <div className="space-y-3">
        <Link to="/settings" className="flex items-center justify-between p-5 rounded-2xl glass-item">
          <div className="flex items-center gap-4">
            <span className="material-symbols-outlined text-primary">account_circle</span>
            <span className="text-sm font-semibold">Visão geral</span>
          </div>
          <span className="material-symbols-outlined text-slate-500 text-lg">chevron_right</span>
        </Link>
        
        <Link to="/settings" className="flex items-center justify-between p-5 rounded-2xl glass-item">
          <div className="flex items-center gap-4">
            <span className="material-symbols-outlined text-primary">card_membership</span>
            <div className="flex flex-col">
              <span className="text-sm font-semibold">Assinatura</span>
              <span className="text-[10px] text-slate-400 font-medium">Plano Premium 4K</span>
            </div>
          </div>
          <span className="material-symbols-outlined text-slate-500 text-lg">chevron_right</span>
        </Link>
        
        <Link to="/security" className="flex items-center justify-between p-5 rounded-2xl glass-item">
          <div className="flex items-center gap-4">
            <span className="material-symbols-outlined text-primary">security</span>
            <span className="text-sm font-semibold">Segurança</span>
          </div>
          <span className="material-symbols-outlined text-slate-500 text-lg">chevron_right</span>
        </Link>
        
        <Link to="/devices" className="flex items-center justify-between p-5 rounded-2xl glass-item">
          <div className="flex items-center gap-4">
            <span className="material-symbols-outlined text-primary">devices</span>
            <div className="flex flex-col">
              <span className="text-sm font-semibold">Aparelhos</span>
              <span className="text-[10px] text-slate-400 font-medium">3 dispositivos conectados</span>
            </div>
          </div>
          <span className="material-symbols-outlined text-slate-500 text-lg">chevron_right</span>
        </Link>
        
        <Link to="/profiles" className="flex items-center justify-between p-5 rounded-2xl glass-item">
          <div className="flex items-center gap-4">
            <span className="material-symbols-outlined text-primary">group</span>
            <span className="text-sm font-semibold">Perfis</span>
          </div>
          <span className="material-symbols-outlined text-slate-500 text-lg">chevron_right</span>
        </Link>
        
        <Link to="/settings" className="flex items-center justify-between p-5 rounded-2xl glass-item">
          <div className="flex items-center gap-4">
            <span className="material-symbols-outlined text-primary">lock_reset</span>
            <span className="text-sm font-semibold">Alterar Senha</span>
          </div>
          <span className="material-symbols-outlined text-slate-500 text-lg">chevron_right</span>
        </Link>
      </div>
      
      <div className="pt-4">
        <button className="w-full py-4 rounded-2xl glass-panel neon-glow-btn flex items-center justify-center gap-3 text-white transition-all active:scale-95 group">
          <span className="material-symbols-outlined text-primary group-hover:rotate-12 transition-transform">logout</span>
          <span className="text-xs font-black uppercase tracking-[0.1em]">Encerrar sessão em todos os aparelhos</span>
        </button>
        <p className="text-center text-[10px] text-slate-500 mt-4 font-medium px-8 leading-relaxed">
          Isso desconectará sua conta de todas as TVs, celulares e navegadores ativos.
        </p>
      </div>
    </main>
    </>
  );
}
