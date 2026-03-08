import { Link } from 'react-router-dom';
import { useCatalog } from '../contexts/CatalogContext';
import { getMediaPoster, getMediaBackdrop } from '../utils/mediaUtils';
import { Media } from '../types';

export default function Home() {
  const { trendingMovies, trendingSeries, moviesByGenre, seriesByGenre, loading } = useCatalog();

  const heroMedia = trendingMovies[0] || trendingSeries[0];
  const trending = [...trendingMovies.slice(0, 6), ...trendingSeries.slice(0, 4)];
  const popular = [...trendingMovies, ...trendingSeries].slice(0, 6);
  const firstGenreMovies = Array.from(moviesByGenre.entries())[0]?.[1] || [];

  if (loading) {
    return (
      <main className="relative z-20 px-4 pb-36 flex items-center justify-center min-h-[50vh]">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-2 border-primary/50 border-t-primary rounded-full animate-spin" />
          <p className="text-slate-400 text-sm">Carregando...</p>
        </div>
      </main>
    );
  }

  return (
    <main className="relative z-20 px-4 pb-36 space-y-6 -mt-8">
      {heroMedia && (
        <section className="relative w-[calc(100%+2rem)] -ml-4 aspect-[2/3] -mt-24 mb-6">
          <div className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: `url('${getMediaBackdrop(heroMedia)}')` }}></div>
          <div className="absolute inset-0 bg-gradient-to-t from-vision-bg via-vision-bg/60 to-transparent"></div>
          <div className="absolute bottom-12 left-0 right-0 px-6 space-y-6 z-10 text-center">
            <div className="space-y-4 flex flex-col items-center">
              <p className="text-[11px] text-slate-300 font-medium tracking-widest uppercase">
                {heroMedia.type === 'series' ? 'Série' : 'Filme'} em Destaque
              </p>
              <h2 className="text-5xl font-bold tracking-tighter text-white uppercase drop-shadow-lg">
                {heroMedia.title}
              </h2>
            </div>

            <div className="flex flex-col items-center gap-6">
              <Link to={`/details/${heroMedia.type === 'series' ? 'tv' : 'movie'}/${heroMedia.id}`} className="bg-[#E50914] text-white px-12 py-3.5 rounded-full font-bold text-sm tracking-wide transition-all active:scale-95 shadow-[0_4px_20px_rgba(229,9,20,0.4)] uppercase">
                Assistir Agora
              </Link>

              <div className="flex items-center justify-center gap-2">
                <div className="size-1.5 rounded-full bg-slate-500/50"></div>
                <div className="size-1.5 rounded-full bg-slate-500/50"></div>
                <div className="size-1.5 rounded-full bg-slate-500/50"></div>
                <div className="size-1.5 rounded-full bg-[#E50914]"></div>
                <div className="size-1.5 rounded-full bg-slate-500/50"></div>
                <div className="size-1.5 rounded-full bg-slate-500/50"></div>
              </div>
            </div>
          </div>
        </section>
      )}

      <section>
        <h3 className="text-[11px] font-bold mb-4 text-white uppercase tracking-widest ml-1">O que assistir</h3>
        <div className="flex gap-3 overflow-x-auto no-scrollbar pb-2 -mx-4 px-4">
          {trending.slice(1, 10).map((item: Media) => (
            <Link to={`/details/${item.type === 'series' ? 'tv' : 'movie'}/${item.id}`} key={item.id} className="min-w-[120px] aspect-[2/3] rounded-xl overflow-hidden block relative">
              <img alt={item.title} className="w-full h-full object-cover" src={getMediaPoster(item)} />
            </Link>
          ))}
        </div>
      </section>

      <section>
        <h3 className="text-[10px] font-black mb-4 text-primary uppercase tracking-widest ml-1">Populares</h3>
        <div className="grid grid-cols-2 gap-3">
          {popular.slice(0, 6).map((item: Media) => (
            <Link to={`/details/${item.type === 'series' ? 'tv' : 'movie'}/${item.id}`} key={item.id} className="space-y-1.5 block group">
              <div className="aspect-[2/3] rounded-xl overflow-hidden neon-border-purple relative">
                <img alt={item.title} className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105" src={getMediaPoster(item)} />
              </div>
              <p className="text-[9px] font-bold text-slate-200 truncate text-center px-1">{item.title}</p>
            </Link>
          ))}
        </div>
      </section>

      {heroMedia && (
        <section className="glass-panel p-5 rounded-3xl border-primary/20">
          <h3 className="text-[10px] font-black mb-4 text-primary uppercase tracking-widest flex items-center gap-2">
            <span className="material-symbols-outlined text-sm">history</span> Continue Assistindo
          </h3>
          <Link to={`/player/${heroMedia.type === 'series' ? 'tv' : 'movie'}/${heroMedia.id}`} className="flex gap-4 items-center group">
            <div className="relative w-32 aspect-video rounded-xl overflow-hidden border border-white/10">
              <img className="w-full h-full object-cover opacity-60 group-hover:opacity-80 transition-opacity" src={getMediaBackdrop(heroMedia)} />
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="material-symbols-outlined text-white text-3xl group-hover:scale-110 transition-transform">play_circle</span>
              </div>
              <div className="absolute bottom-0 left-0 h-1 bg-primary w-[65%] shadow-[0_0_8px_rgba(168,85,247,0.8)]"></div>
            </div>
            <div className="flex-1">
              <p className="text-[11px] font-black text-white line-clamp-1">{heroMedia.title}</p>
              <p className="text-[9px] font-bold text-slate-400 mt-0.5">Assistir</p>
            </div>
          </Link>
        </section>
      )}
    </main>
  );
}
