export default function Sports() {
  return (
    <main className="relative z-10 pt-24 px-4 pb-32 space-y-8">
      <section className="relative">
        <div className="absolute -top-4 left-4 z-20 flex items-center gap-2 bg-red-600 px-3 py-1 rounded-full text-[10px] font-black tracking-widest uppercase text-white shadow-[0_0_15px_rgba(220,38,38,0.5)] animate-live">
          <span className="w-1.5 h-1.5 bg-white rounded-full"></span> AO VIVO
        </div>
        <div className="glass-panel p-6 rounded-[2.5rem] relative overflow-hidden border-primary/30">
          <div className="absolute inset-0 bg-gradient-to-br from-primary/10 to-transparent"></div>
          <div className="relative z-10 flex flex-col items-center gap-6">
            <div className="flex items-center justify-between w-full">
              <div className="flex flex-col items-center gap-2 flex-1">
                <div className="size-16 p-2 glass-panel rounded-2xl flex items-center justify-center neon-border-purple bg-white/5">
                  <img alt="Escudo" className="w-full h-full object-contain" src="https://lh3.googleusercontent.com/aida-public/AB6AXuCWBt1N4lRtzXkQakgmHV7XBhV7W9cRdQdb9GbWukaLyJAAsfVHXSnxLsET3G6a7_ngsSx-DXVMY0XqF8G2LcmZoOYJZjWzllVcIIIGLbTWekEXVGFM98pssp-Cmn5D9abqOzuvmu-dB5JLrIRQVIsGLcSEtewptVVBlO9otbSPD8p_zXvmgUCQG1tKfniL7mY6RP58HiWDcPybvmx_8gv0iK-Tj-PtwzpNxhZXtekS9_Pa3gAVK6h4SmxtDGXWJEwdlDeXQi_09znR"/> 
                </div>
                <span className="text-[10px] font-black uppercase text-center text-slate-200 tracking-wider">M. City</span>
              </div>
              <div className="flex flex-col items-center gap-1">
                <div className="text-4xl font-black tracking-tighter text-white flex gap-3">
                  <span className="drop-shadow-[0_0_10px_rgba(168,85,247,0.5)]">2</span>
                  <span className="text-white/30 text-2xl mt-1">:</span>
                  <span className="drop-shadow-[0_0_10px_rgba(168,85,247,0.5)]">1</span>
                </div>
                <div className="glass-panel px-3 py-1 rounded-full border-primary/20">
                  <span className="text-[10px] font-bold text-primary tracking-widest uppercase">64' 2T</span>
                </div>
              </div>
              <div className="flex flex-col items-center gap-2 flex-1">
                <div className="size-16 p-2 glass-panel rounded-2xl flex items-center justify-center neon-border-purple bg-white/5">
                  <img alt="Escudo" className="w-full h-full object-contain" src="https://lh3.googleusercontent.com/aida-public/AB6AXuARQGoqFz8GpU2scDkaM_lVIJdUlCS8hcI7-ITS1R1TuohpLcBde1a2aGA5m-mR8zcqtuaJVEdmAoThIfGGMB5NJUAWvX6Ad_rV_6zx8ufsGDjh8DjAQbz0NKIwRBk_N3jgZuxBEMPCPtBL_wHdu7Bq-JHJ5PykyGihdwzeTWHBbHs4uOeZYA0gyu_0rtZg6CGO9joF2L0usHwyTHdPWO7QuZqpAwUjdQZc0IcPBJZkez9-PHptgakyK22MDxgPiNDFEZAwtyNu61B1"/> 
                </div>
                <span className="text-[10px] font-black uppercase text-center text-slate-200 tracking-wider">Real Madrid</span>
              </div>
            </div>
            <div className="w-full h-px bg-white/5"></div>
            <div className="flex justify-between w-full items-center">
              <div className="flex flex-col">
                <span className="text-[8px] uppercase tracking-widest text-slate-400 font-bold">Competição</span>
                <span className="text-[11px] font-bold text-white">Champions League</span>
              </div>
              <button className="glass-button px-5 py-2.5 rounded-2xl flex items-center gap-2 text-[9px] font-black uppercase tracking-widest text-white border-white/20 active:scale-95 transition-transform">
                <span className="material-symbols-outlined text-sm fill-1">play_arrow</span> Assistir
              </button>
            </div>
          </div>
        </div>
      </section>

      <section className="flex gap-3 overflow-x-auto no-scrollbar -mx-4 px-4 py-2">
        <button className="px-6 py-2.5 rounded-full bg-primary/20 border border-primary text-white text-[10px] font-black uppercase tracking-widest whitespace-nowrap shadow-[0_0_15px_rgba(168,85,247,0.3)]">Champions</button>
        <button className="px-6 py-2.5 rounded-full glass-panel text-slate-300 text-[10px] font-black uppercase tracking-widest whitespace-nowrap">La Liga</button>
        <button className="px-6 py-2.5 rounded-full glass-panel text-slate-300 text-[10px] font-black uppercase tracking-widest whitespace-nowrap">Premier League</button>
        <button className="px-6 py-2.5 rounded-full glass-panel text-slate-300 text-[10px] font-black uppercase tracking-widest whitespace-nowrap">Brasileirão</button>
      </section>

      <section className="space-y-4">
        <div className="flex items-center justify-between px-1">
          <h3 className="text-[10px] font-black text-primary uppercase tracking-widest">Outras Partidas</h3>
          <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Hoje</span>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <div className="glass-panel p-3 rounded-2xl neon-border-purple flex flex-col items-center gap-3 relative overflow-hidden group">
            <div className="flex items-center gap-1 justify-center w-full">
              <img alt="Team" className="size-6 object-contain" src="https://lh3.googleusercontent.com/aida-public/AB6AXuBHBhM3A5T0uxIa7LXLXHjv6FCRFkRMQ_qoiaW1y99GZgnPDZqTfrGe_9UyJWpopD6dq85VKHSl2-PbV7LlfDp-68UxTqsDqVRzG-yGH9Mp2uXwJFCcAkWTLdTCKarWkTANcgyP3pis-lAsdJlBFd0IUgqodg_sKdjbtT5FcnuTRcayLpK2P7soQBhu1zlncQhZrUhTGWkK5sSUrG-tvlfeHRk20TYzilNtzBJz1daSAcvvYTbfXxc1Tcbo9iS3yepK_-c7q-9I9qrF"/>
              <span className="text-[10px] font-black text-white/40">vs</span>
              <img alt="Team" className="size-6 object-contain" src="https://lh3.googleusercontent.com/aida-public/AB6AXuB2SO8xmel_OqpQqpPmm2pNNhN_VQoKbueTM7Wqqf1gFLSB_V-LDC1hk7YAVn8KIk2jdwB5GKtfghtqVYN-f_A8R_7kihXrmIsVUvpgD1Vkerk9XqC6sCW7DhX0_TAotox4MDhEXCAPp6G83T1tqmowJN5KE_lcRYXHKxXRq6DTXznXpfOl8qFn4nqLLWv_Lsy60CZ7Hd5KKAzblh8TYcabuluWzWpPcYeSNr1BHf3oqdNnWYRpCHL8UCAGYc-WxhL9kQZa-LTEbv6t"/>
            </div>
            <div className="flex flex-col items-center">
              <span className="text-[11px] font-black text-white">0 - 0</span>
              <span className="text-[8px] font-bold text-slate-400 uppercase tracking-tighter mt-0.5">15:30</span>
            </div>
            <div className="absolute top-1 right-1">
              <span className="w-1.5 h-1.5 bg-slate-500 rounded-full block"></span>
            </div>
          </div>
          
          <div className="glass-panel p-3 rounded-2xl neon-border-purple flex flex-col items-center gap-3 relative overflow-hidden border-primary/50">
            <div className="flex items-center gap-1 justify-center w-full">
              <img alt="Team" className="size-6 object-contain" src="https://lh3.googleusercontent.com/aida-public/AB6AXuB2SO8xmel_OqpQqpPmm2pNNhN_VQoKbueTM7Wqqf1gFLSB_V-LDC1hk7YAVn8KIk2jdwB5GKtfghtqVYN-f_A8R_7kihXrmIsVUvpgD1Vkerk9XqC6sCW7DhX0_TAotox4MDhEXCAPp6G83T1tqmowJN5KE_lcRYXHKxXRq6DTXznXpfOl8qFn4nqLLWv_Lsy60CZ7Hd5KKAzblh8TYcabuluWzWpPcYeSNr1BHf3oqdNnWYRpCHL8UCAGYc-WxhL9kQZa-LTEbv6t"/>
              <span className="text-[10px] font-black text-white/40">vs</span>
              <img alt="Team" className="size-6 object-contain" src="https://lh3.googleusercontent.com/aida-public/AB6AXuB2SO8xmel_OqpQqpPmm2pNNhN_VQoKbueTM7Wqqf1gFLSB_V-LDC1hk7YAVn8KIk2jdwB5GKtfghtqVYN-f_A8R_7kihXrmIsVUvpgD1Vkerk9XqC6sCW7DhX0_TAotox4MDhEXCAPp6G83T1tqmowJN5KE_lcRYXHKxXRq6DTXznXpfOl8qFn4nqLLWv_Lsy60CZ7Hd5KKAzblh8TYcabuluWzWpPcYeSNr1BHf3oqdNnWYRpCHL8UCAGYc-WxhL9kQZa-LTEbv6t"/>
            </div>
            <div className="flex flex-col items-center">
              <span className="text-[11px] font-black text-primary">3 - 2</span>
              <span className="text-[8px] font-bold text-primary uppercase tracking-tighter mt-0.5">88'</span>
            </div>
            <div className="absolute top-2 right-2">
              <span className="w-1.5 h-1.5 bg-red-500 rounded-full block animate-live"></span>
            </div>
          </div>
          
          <div className="glass-panel p-3 rounded-2xl neon-border-purple flex flex-col items-center gap-3 relative overflow-hidden">
            <div className="flex items-center gap-1 justify-center w-full">
              <img alt="Team" className="size-6 object-contain" src="https://lh3.googleusercontent.com/aida-public/AB6AXuARQGoqFz8GpU2scDkaM_lVIJdUlCS8hcI7-ITS1R1TuohpLcBde1a2aGA5m-mR8zcqtuaJVEdmAoThIfGGMB5NJUAWvX6Ad_rV_6zx8ufsGDjh8DjAQbz0NKIwRBk_N3jgZuxBEMPCPtBL_wHdu7Bq-JHJ5PykyGihdwzeTWHBbHs4uOeZYA0gyu_0rtZg6CGO9joF2L0usHwyTHdPWO7QuZqpAwUjdQZc0IcPBJZkez9-PHptgakyK22MDxgPiNDFEZAwtyNu61B1"/>
              <span className="text-[10px] font-black text-white/40">vs</span>
              <img alt="Team" className="size-6 object-contain" src="https://lh3.googleusercontent.com/aida-public/AB6AXuB2SO8xmel_OqpQqpPmm2pNNhN_VQoKbueTM7Wqqf1gFLSB_V-LDC1hk7YAVn8KIk2jdwB5GKtfghtqVYN-f_A8R_7kihXrmIsVUvpgD1Vkerk9XqC6sCW7DhX0_TAotox4MDhEXCAPp6G83T1tqmowJN5KE_lcRYXHKxXRq6DTXznXpfOl8qFn4nqLLWv_Lsy60CZ7Hd5KKAzblh8TYcabuluWzWpPcYeSNr1BHf3oqdNnWYRpCHL8UCAGYc-WxhL9kQZa-LTEbv6t"/>
            </div>
            <div className="flex flex-col items-center">
              <span className="text-[11px] font-black text-white">1 - 0</span>
              <span className="text-[8px] font-bold text-slate-400 uppercase tracking-tighter mt-0.5">Intervalo</span>
            </div>
          </div>
        </div>
      </section>

      <section className="glass-panel p-5 rounded-3xl border-primary/20 flex items-center justify-between">
        <div className="flex flex-col gap-1">
          <span className="text-[10px] font-black text-primary uppercase tracking-[0.2em]">Futebol Premium</span>
          <p className="text-[11px] font-bold text-white">Todos os jogos em 4K HDR</p>
        </div>
        <span className="material-symbols-outlined text-primary text-3xl">sports_soccer</span>
      </section>
    </main>
  );
}
