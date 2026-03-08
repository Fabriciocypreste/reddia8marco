import { Link, useParams } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { getDetails, IMAGE_ORIGINAL_URL } from '../services/tmdb';

export default function Player() {
  const { type, id } = useParams();
  const [details, setDetails] = useState<any>(null);

  useEffect(() => {
    const fetchData = async () => {
      if (!type || !id) return;
      try {
        const detailsData = await getDetails(type, id);
        setDetails(detailsData);
      } catch (error) {
        console.error("Error fetching TMDB data", error);
      }
    };
    fetchData();
  }, [type, id]);

  if (!details) {
    return <div className="h-screen w-screen bg-black flex items-center justify-center text-white">Carregando...</div>;
  }

  return (
    <div className="h-screen w-screen overflow-hidden bg-black text-slate-100 font-display selection:bg-primary/30 m-0 p-0 flex flex-col relative">
      <img alt={details.title || details.name} className="absolute inset-0 z-0 object-cover w-full h-full opacity-60" src={`${IMAGE_ORIGINAL_URL}${details.backdrop_path || details.poster_path}`}/>
      <div className="absolute inset-0 z-[1] pointer-events-none bg-[radial-gradient(circle_at_center,transparent_20%,rgba(15,1,26,0.4)_100%)]"></div>
      
      <header className="relative z-10 flex items-center justify-between px-8 pt-8">
        <div className="flex items-center gap-4">
          <Link to={`/details/${type}/${id}`} className="size-12 rounded-full glass-panel flex items-center justify-center active:scale-95 transition-transform">
            <span className="material-symbols-outlined text-white">close</span>
          </Link>
          <div className="glass-panel px-6 py-2 rounded-full border-white/5">
            <h1 className="text-sm font-bold tracking-widest text-white uppercase opacity-90">{details.title || details.name}</h1>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="px-4 py-2 glass-panel rounded-full border-white/5">
            <h2 className="text-xl font-black tracking-tighter flex items-center">
              <span className="metallic-logo">RED</span><span className="metallic-red-x">X</span>
            </h2>
          </div>
        </div>
      </header>
      
      <div className="relative z-10 flex-1 flex items-center justify-center gap-12">
        <button className="size-16 rounded-full glass-panel flex items-center justify-center active:scale-90 transition-transform group">
          <span className="material-symbols-outlined text-3xl text-white group-hover:text-primary transition-colors">replay_10</span>
        </button>
        <button className="size-24 rounded-full glass-panel flex items-center justify-center active:scale-90 transition-transform neon-glow-purple border-primary/40 bg-white/20">
          <span className="material-symbols-outlined text-5xl text-white fill-1">pause</span>
        </button>
        <button className="size-16 rounded-full glass-panel flex items-center justify-center active:scale-90 transition-transform group">
          <span className="material-symbols-outlined text-3xl text-white group-hover:text-primary transition-colors">forward_10</span>
        </button>
      </div>
      
      <footer className="relative z-10 px-8 pb-10 space-y-6">
        <div className="flex flex-col gap-2">
          <div className="flex justify-between text-[10px] font-bold tracking-widest text-white/60 px-1 uppercase">
            <span>1:24:05</span>
            <span>2:08:42</span>
          </div>
          <div className="relative w-full h-1.5 bg-white/10 rounded-full overflow-visible">
            <div className="absolute top-0 left-0 h-full w-[65%] bg-primary rounded-full shadow-[0_0_15px_rgba(168,85,247,0.8)]"></div>
            <div className="absolute top-1/2 left-[65%] -translate-x-1/2 -translate-y-1/2 size-4 glass-panel border-white/40 rounded-full shadow-lg"></div>
          </div>
        </div>
        <div className="flex items-center justify-between">
          <div className="flex gap-3">
            <button className="size-12 rounded-2xl glass-panel flex items-center justify-center active:scale-95 transition-transform group">
              <span className="material-symbols-outlined text-white group-hover:text-primary transition-colors">volume_up</span>
            </button>
            <button className="size-12 rounded-2xl glass-panel flex items-center justify-center active:scale-95 transition-transform group">
              <span className="material-symbols-outlined text-white group-hover:text-primary transition-colors">subtitles</span>
            </button>
          </div>
          <div className="flex gap-3">
            <button className="size-12 rounded-2xl glass-panel flex items-center justify-center active:scale-95 transition-transform group">
              <span className="material-symbols-outlined text-white group-hover:text-primary transition-colors">settings</span>
            </button>
            <button className="size-12 rounded-2xl glass-panel flex items-center justify-center active:scale-95 transition-transform group">
              <span className="material-symbols-outlined text-white group-hover:text-primary transition-colors">fullscreen_exit</span>
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
