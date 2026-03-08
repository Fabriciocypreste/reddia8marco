import { Link } from 'react-router-dom';

export default function Profiles() {
  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_center,#1a0b2e_0%,#0f011a_100%)] text-slate-100 font-display selection:bg-primary/30 flex flex-col items-center relative overflow-hidden">
      <div className="fixed inset-0 bg-[radial-gradient(1px_1px_at_20px_30px,#fff,rgba(0,0,0,0)),radial-gradient(1px_1px_at_40px_70px,#fff,rgba(0,0,0,0)),radial-gradient(1px_1px_at_50px_160px,#fff,rgba(0,0,0,0)),radial-gradient(1px_1px_at_90px_40px,#fff,rgba(0,0,0,0)),radial-gradient(1px_1px_at_130px_80px,#fff,rgba(0,0,0,0)),radial-gradient(1px_1px_at_160px_120px,#fff,rgba(0,0,0,0))] bg-[length:200px_200px] opacity-15 z-0"></div>
      <div className="fixed w-[80vw] h-[80vw] bg-[radial-gradient(circle,rgba(168,85,247,0.2)_0%,transparent_70%)] rounded-full blur-[60px] z-0 top-[-10%] left-[-20%]"></div>
      <div className="fixed w-[80vw] h-[80vw] bg-[radial-gradient(circle,rgba(168,85,247,0.2)_0%,transparent_70%)] rounded-full blur-[60px] z-0 bottom-[-10%] right-[-20%]"></div>
      
      <header className="w-full pt-8 px-8 z-50">
        <h1 className="text-2xl font-black tracking-tighter flex items-center">
          <span className="metallic-logo">RED</span><span className="metallic-red-x">X</span>
        </h1>
      </header>
      
      <main className="flex-1 w-full flex flex-col items-center justify-center px-8 z-10 -mt-12">
        <h2 className="text-2xl font-bold text-white mb-12 tracking-tight">Quem está assistindo?</h2>
        
        <div className="grid grid-cols-2 gap-x-12 gap-y-10 max-w-[320px]">
          <Link to="/" className="flex flex-col items-center group cursor-pointer">
            <div className="relative mb-4">
              <div className="size-24 rounded-full overflow-hidden neon-ring p-1 glass-profile transition-transform group-hover:scale-110 group-active:scale-95 duration-300">
                <img alt="Alex" className="w-full h-full object-cover rounded-full" src="https://lh3.googleusercontent.com/aida-public/AB6AXuB2N3PH1ezPsLXKe8vSmsVlGwSd5I1DWpugVacOCoP4QwEC-kxxWxtFpPADq6ezQMPlGh7pLuvPEbkL13alKkAHp1pTPsaUpEwr5sxsd6zVG3TA9C8t_sd7ka6OKKexoSAW2wSI45uYNe8pJsBxMH8qaFA4J4DuzgM_SUZzKXBV4MZVDl4RRPzOiZ8zxO1s68CQGWK53upM-HrQT5DZi3LFrH5nYoOeAFipOYFtMJMdS9SOIx-KI7-HtjzNQCqClN7K-NQBBEu67gRr"/>
              </div>
            </div>
            <span className="text-sm font-semibold text-slate-300 group-hover:text-white transition-colors">Alex</span>
          </Link>
          
          <Link to="/" className="flex flex-col items-center group cursor-pointer">
            <div className="relative mb-4">
              <div className="size-24 rounded-full overflow-hidden neon-ring p-1 glass-profile transition-transform group-hover:scale-110 group-active:scale-95 duration-300">
                <img alt="Maria" className="w-full h-full object-cover rounded-full" src="https://lh3.googleusercontent.com/aida-public/AB6AXuB2SO8xmel_OqpQqpPmm2pNNhN_VQoKbueTM7Wqqf1gFLSB_V-LDC1hk7YAVn8KIk2jdwB5GKtfghtqVYN-f_A8R_7kihXrmIsVUvpgD1Vkerk9XqC6sCW7DhX0_TAotox4MDhEXCAPp6G83T1tqmowJN5KE_lcRYXHKxXRq6DTXznXpfOl8qFn4nqLLWv_Lsy60CZ7Hd5KKAzblh8TYcabuluWzWpPcYeSNr1BHf3oqdNnWYRpCHL8UCAGYc-WxhL9kQZa-LTEbv6t"/>
              </div>
            </div>
            <span className="text-sm font-semibold text-slate-300 group-hover:text-white transition-colors">Maria</span>
          </Link>
          
          <Link to="/" className="flex flex-col items-center group cursor-pointer">
            <div className="relative mb-4">
              <div className="size-24 rounded-full overflow-hidden neon-ring p-1 glass-profile transition-transform group-hover:scale-110 group-active:scale-95 duration-300">
                <img alt="Kids" className="w-full h-full object-cover rounded-full" src="https://lh3.googleusercontent.com/aida-public/AB6AXuB2SO8xmel_OqpQqpPmm2pNNhN_VQoKbueTM7Wqqf1gFLSB_V-LDC1hk7YAVn8KIk2jdwB5GKtfghtqVYN-f_A8R_7kihXrmIsVUvpgD1Vkerk9XqC6sCW7DhX0_TAotox4MDhEXCAPp6G83T1tqmowJN5KE_lcRYXHKxXRq6DTXznXpfOl8qFn4nqLLWv_Lsy60CZ7Hd5KKAzblh8TYcabuluWzWpPcYeSNr1BHf3oqdNnWYRpCHL8UCAGYc-WxhL9kQZa-LTEbv6t"/>
              </div>
            </div>
            <span className="text-sm font-semibold text-slate-300 group-hover:text-white transition-colors">Kids</span>
          </Link>
          
          <button className="flex flex-col items-center group cursor-pointer">
            <div className="relative mb-4">
              <div className="size-24 rounded-full flex items-center justify-center border-2 border-dashed border-white/20 glass-profile transition-transform group-hover:scale-110 group-active:scale-95 group-hover:border-primary/50 duration-300">
                <span className="material-symbols-outlined text-4xl text-white/40 group-hover:text-primary transition-colors">add</span>
              </div>
            </div>
            <span className="text-sm font-semibold text-slate-400 group-hover:text-white transition-colors">Adicionar</span>
          </button>
        </div>
        
        <button className="mt-20 px-8 py-3 rounded-full border border-white/10 glass-panel text-[10px] font-black uppercase tracking-[0.2em] text-slate-300 hover:text-white hover:border-white/30 transition-all active:scale-95">
          Gerenciar Perfis
        </button>
      </main>
      
      <div className="fixed bottom-12 w-32 h-1 bg-white/10 rounded-full opacity-20"></div>
    </div>
  );
}
