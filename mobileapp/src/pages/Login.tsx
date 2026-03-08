import { Link } from 'react-router-dom';

export default function Login() {
  return (
    <div className="min-h-screen bg-vision-bg text-slate-100 font-display selection:bg-primary/30 flex flex-col relative overflow-hidden">
      <div className="fixed inset-0 bg-[radial-gradient(circle_at_50%_-20%,rgba(168,85,247,0.2)_0%,transparent_70%),radial-gradient(circle_at_0%_100%,rgba(168,85,247,0.1)_0%,transparent_50%),radial-gradient(circle_at_100%_100%,rgba(168,85,247,0.1)_0%,transparent_50%)] z-[-1]"></div>
      <div className="absolute w-[300px] h-[300px] bg-[radial-gradient(circle,rgba(168,85,247,0.15)_0%,transparent_70%)] rounded-full blur-[40px] z-[-1] top-[-10%] left-[-20%]"></div>
      <div className="absolute w-[300px] h-[300px] bg-[radial-gradient(circle,rgba(168,85,247,0.15)_0%,transparent_70%)] rounded-full blur-[40px] z-[-1] bottom-[10%] right-[-20%]"></div>
      
      <main className="flex-1 flex flex-col items-center justify-center px-8 w-full max-w-md mx-auto relative z-10">
        <header className="mb-12 text-center">
          <h1 className="text-5xl font-black tracking-tighter flex items-center justify-center">
            <span className="metallic-logo">RED</span><span className="metallic-red-x">X</span>
          </h1>
          <p className="text-[10px] text-primary/70 font-black tracking-[0.4em] uppercase mt-2">Vision Experience</p>
        </header>
        
        <div className="w-full space-y-8">
          <div className="space-y-4">
            <div className="relative">
              <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 text-xl">alternate_email</span>
              <input className="w-full glass-input rounded-2xl py-4 pl-12 pr-4 text-xs font-bold tracking-widest text-white placeholder:text-slate-500" placeholder="E-MAIL" type="email"/>
            </div>
            <div className="relative">
              <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 text-xl">lock_open</span>
              <input className="w-full glass-input rounded-2xl py-4 pl-12 pr-4 text-xs font-bold tracking-widest text-white placeholder:text-slate-500" placeholder="SENHA" type="password"/>
            </div>
            <div className="flex justify-end px-1">
              <a className="text-[10px] font-bold text-slate-400 hover:text-primary transition-colors uppercase tracking-widest" href="#">Esqueci minha senha</a>
            </div>
          </div>
          
          <Link to="/profiles" className="w-full neon-login-button py-5 rounded-2xl text-sm active:scale-[0.98] transition-all flex items-center justify-center gap-2 group">
            Entrar
            <span className="material-symbols-outlined text-lg group-hover:translate-x-1 transition-transform">arrow_forward</span>
          </Link>
        </div>
        
        <footer className="mt-12 text-center">
          <p className="text-[11px] font-medium text-slate-400 tracking-wide">
            Não tem uma conta? 
            <a className="text-primary font-black uppercase tracking-widest ml-1 hover:text-accent transition-colors" href="#">Criar conta</a>
          </p>
        </footer>
      </main>
      
      <div className="fixed bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-vision-bg to-transparent pointer-events-none"></div>
      <div className="fixed top-12 left-1/2 -translate-x-1/2 w-[80%] h-px bg-gradient-to-r from-transparent via-white/10 to-transparent"></div>
    </div>
  );
}
