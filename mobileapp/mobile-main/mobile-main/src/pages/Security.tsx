import { Link } from 'react-router-dom';

export default function Security() {
  return (
    <div className="min-h-screen bg-vision-bg text-slate-100 font-display selection:bg-primary/30 overflow-x-hidden">
      <div className="purple-refraction"></div>
      
      <header className="fixed top-0 left-0 right-0 z-[60] pt-8 px-6 pb-4 bg-[#0f011a]/40 backdrop-blur-md">
        <div className="flex items-center gap-4">
          <Link to="/settings" className="size-10 flex items-center justify-center rounded-full glass-panel active:scale-95 transition-transform">
            <span className="material-symbols-outlined text-xl text-white">chevron_left</span>
          </Link>
          <h1 className="text-xl font-bold tracking-tight">Segurança e Privacidade</h1>
        </div>
      </header>
      
      <main className="relative z-20 px-6 pt-28 pb-32 space-y-8">
        <div className="flex flex-col items-center text-center mb-8">
          <div className="size-20 rounded-3xl glass-panel flex items-center justify-center mb-4 shadow-[0_0_30px_rgba(168,85,247,0.2)]">
            <span className="material-symbols-outlined text-4xl text-primary fill-1">shield_with_heart</span>
          </div>
          <h2 className="text-2xl font-black metallic-logo">RED<span className="metallic-red-x">X</span> Protect</h2>
          <p className="text-slate-400 text-xs mt-2 max-w-[240px]">Gerencie como seus dados e conta são protegidos no ecossistema REDX.</p>
        </div>
        
        <section className="space-y-4">
          <h3 className="text-[10px] font-black text-primary uppercase tracking-[0.2em] ml-2">Acesso e Autenticação</h3>
          <div className="glass-panel rounded-3xl overflow-hidden">
            <div className="glass-item p-5 flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="size-10 rounded-xl bg-white/5 flex items-center justify-center">
                  <span className="material-symbols-outlined text-primary">passkey</span>
                </div>
                <div>
                  <p className="text-sm font-bold">Chaves de Acesso</p>
                  <p className="text-[10px] text-slate-400">Use biometria para entrar</p>
                </div>
              </div>
              <div className="relative inline-block w-11 h-6 transition duration-200 ease-in-out">
                <input defaultChecked className="toggle-checkbox absolute block w-0 h-0 opacity-0" id="toggle-passkey" type="checkbox"/>
                <label className="toggle-label block overflow-hidden h-6 rounded-full bg-white/10 cursor-pointer transition-all duration-300" htmlFor="toggle-passkey">
                  <span className="toggle-dot absolute left-1 top-1 bg-slate-400 w-4 h-4 rounded-full transition-transform duration-300"></span>
                </label>
              </div>
            </div>
            
            <div className="glass-item p-5 flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="size-10 rounded-xl bg-white/5 flex items-center justify-center">
                  <span className="material-symbols-outlined text-primary">vibration</span>
                </div>
                <div>
                  <p className="text-sm font-bold">2FA (Duas Etapas)</p>
                  <p className="text-[10px] text-slate-400">Camada extra de proteção</p>
                </div>
              </div>
              <div className="relative inline-block w-11 h-6 transition duration-200 ease-in-out">
                <input className="toggle-checkbox absolute block w-0 h-0 opacity-0" id="toggle-2fa" type="checkbox"/>
                <label className="toggle-label block overflow-hidden h-6 rounded-full bg-white/10 cursor-pointer transition-all duration-300" htmlFor="toggle-2fa">
                  <span className="toggle-dot absolute left-1 top-1 bg-slate-400 w-4 h-4 rounded-full transition-transform duration-300"></span>
                </label>
              </div>
            </div>
            
            <Link to="/devices" className="glass-item p-5 flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="size-10 rounded-xl bg-white/5 flex items-center justify-center">
                  <span className="material-symbols-outlined text-primary">devices</span>
                </div>
                <div>
                  <p className="text-sm font-bold">Dispositivos Conectados</p>
                  <p className="text-[10px] text-slate-400">3 sessões ativas agora</p>
                </div>
              </div>
              <span className="material-symbols-outlined text-slate-500 text-xl">chevron_right</span>
            </Link>
          </div>
        </section>
        
        <section className="space-y-4">
          <h3 className="text-[10px] font-black text-primary uppercase tracking-[0.2em] ml-2">Privacidade de Dados</h3>
          <div className="glass-panel rounded-3xl overflow-hidden">
            <div className="glass-item p-5 flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="size-10 rounded-xl bg-white/5 flex items-center justify-center">
                  <span className="material-symbols-outlined text-primary">visibility_off</span>
                </div>
                <div>
                  <p className="text-sm font-bold">Perfil Privado</p>
                  <p className="text-[10px] text-slate-400">Esconder atividade de amigos</p>
                </div>
              </div>
              <div className="relative inline-block w-11 h-6 transition duration-200 ease-in-out">
                <input defaultChecked className="toggle-checkbox absolute block w-0 h-0 opacity-0" id="toggle-private" type="checkbox"/>
                <label className="toggle-label block overflow-hidden h-6 rounded-full bg-white/10 cursor-pointer transition-all duration-300" htmlFor="toggle-private">
                  <span className="toggle-dot absolute left-1 top-1 bg-slate-400 w-4 h-4 rounded-full transition-transform duration-300"></span>
                </label>
              </div>
            </div>
            
            <div className="glass-item p-5 flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="size-10 rounded-xl bg-white/5 flex items-center justify-center">
                  <span className="material-symbols-outlined text-primary">analytics</span>
                </div>
                <div>
                  <p className="text-sm font-bold">Análise de Dados</p>
                  <p className="text-[10px] text-slate-400">Melhorar recomendações</p>
                </div>
              </div>
              <div className="relative inline-block w-11 h-6 transition duration-200 ease-in-out">
                <input defaultChecked className="toggle-checkbox absolute block w-0 h-0 opacity-0" id="toggle-analytics" type="checkbox"/>
                <label className="toggle-label block overflow-hidden h-6 rounded-full bg-white/10 cursor-pointer transition-all duration-300" htmlFor="toggle-analytics">
                  <span className="toggle-dot absolute left-1 top-1 bg-slate-400 w-4 h-4 rounded-full transition-transform duration-300"></span>
                </label>
              </div>
            </div>
            
            <div className="glass-item p-5 flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="size-10 rounded-xl bg-white/5 flex items-center justify-center">
                  <span className="material-symbols-outlined text-primary">delete_forever</span>
                </div>
                <div>
                  <p className="text-sm font-bold text-red-400">Excluir Histórico</p>
                  <p className="text-[10px] text-slate-500">Limpar rastro de exibição</p>
                </div>
              </div>
              <span className="material-symbols-outlined text-slate-500 text-xl">chevron_right</span>
            </div>
          </div>
        </section>
        
        <div className="flex flex-col gap-4">
          <button className="w-full py-4 rounded-2xl glass-panel border-white/20 text-white font-bold text-xs uppercase tracking-[0.2em] active:scale-95 transition-all">
            Termos de Serviço
          </button>
          <p className="text-center text-[9px] text-slate-500 uppercase tracking-widest">REDX v4.2.0 • Security Verified</p>
        </div>
      </main>
    </div>
  );
}
