import { useState } from 'react';

const channels = [
  { id: 1, name: 'A&E FHD', program: 'Zumbilândia', logo: 'https://upload.wikimedia.org/wikipedia/commons/thumb/6/6a/A%26E_logo.svg/512px-A%26E_logo.svg.png' },
  { id: 2, name: 'A&E HD', program: 'Zumbilândia', logo: 'https://upload.wikimedia.org/wikipedia/commons/thumb/6/6a/A%26E_logo.svg/512px-A%26E_logo.svg.png' },
  { id: 3, name: 'A&E UHD', program: 'Zumbilândia', logo: 'https://upload.wikimedia.org/wikipedia/commons/thumb/6/6a/A%26E_logo.svg/512px-A%26E_logo.svg.png' },
  { id: 4, name: 'AMC FHD', program: 'As Branquelas', logo: 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a2/AMC_logo.svg/512px-AMC_logo.svg.png' },
  { id: 5, name: 'AMC HD', program: 'As Branquelas', logo: 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a2/AMC_logo.svg/512px-AMC_logo.svg.png' },
  { id: 6, name: 'AXN FHD', program: '9-1-1', logo: 'https://upload.wikimedia.org/wikipedia/commons/thumb/1/17/AXN_logo_2015.svg/512px-AXN_logo_2015.svg.png' },
  { id: 7, name: 'AXN HD', program: '9-1-1', logo: 'https://upload.wikimedia.org/wikipedia/commons/thumb/1/17/AXN_logo_2015.svg/512px-AXN_logo_2015.svg.png' },
  { id: 8, name: 'Cinemax FHD', program: 'Passe Livre', logo: 'https://upload.wikimedia.org/wikipedia/commons/thumb/e/e0/Cinemax_logo.svg/512px-Cinemax_logo.svg.png' },
];

export default function LiveTV() {
  const [activeChannel, setActiveChannel] = useState(1);

  return (
    <main className="relative z-20 px-4 pt-24 pb-36">
      <div className="bg-[#111111] rounded-[2rem] p-4 sm:p-6 border border-white/5 shadow-2xl">
        <div className="flex justify-between items-center mb-6 border-b border-white/10 pb-4 px-2">
          <h2 className="text-xs sm:text-sm font-bold tracking-[0.2em] text-slate-300 uppercase">Filmes e Séries</h2>
          <span className="text-xs font-bold text-slate-400">55</span>
        </div>
        
        <div className="flex justify-between items-center mb-5 px-2">
          <h3 className="text-[10px] sm:text-xs font-black tracking-[0.2em] text-primary uppercase drop-shadow-[0_0_8px_rgba(168,85,247,0.5)]">Canais - Filmes e Séries</h3>
          <span className="text-[10px] font-bold text-slate-500">55</span>
        </div>

        <div className="flex flex-col gap-3">
          {channels.map((channel) => {
            const isActive = activeChannel === channel.id;
            
            return (
              <div 
                key={channel.id} 
                onClick={() => setActiveChannel(channel.id)}
                className={`flex items-center gap-4 p-3 rounded-2xl cursor-pointer transition-all active:scale-[0.98] ${
                  isActive 
                    ? 'bg-primary/20 border border-primary/50 shadow-[0_0_20px_rgba(168,85,247,0.15)]' 
                    : 'bg-[#1A1A1A] border border-transparent hover:border-white/10'
                }`}
              >
                <span className={`w-6 text-center text-xs font-black ${isActive ? 'text-white' : 'text-slate-500'}`}>
                  {channel.id}
                </span>
                
                <div className="w-14 h-12 rounded-xl bg-white flex items-center justify-center p-2 shrink-0">
                  <img src={channel.logo} alt={channel.name} className="w-full h-full object-contain" />
                </div>
                
                <div className="flex-1 min-w-0 flex flex-col justify-center gap-0.5">
                  <h4 className="text-sm font-bold text-white truncate tracking-wide">{channel.name}</h4>
                  <p className={`text-[10px] truncate ${isActive ? 'text-primary/80 font-medium' : 'text-slate-400'}`}>
                    {channel.program}
                  </p>
                </div>
                
                <span className={`material-symbols-outlined text-sm ${isActive ? 'text-primary/80' : 'text-slate-600'}`}>
                  chevron_right
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </main>
  );
}
