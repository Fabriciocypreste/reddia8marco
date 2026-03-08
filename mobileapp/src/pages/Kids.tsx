import { Link } from 'react-router-dom';
import { useCatalog } from '../contexts/CatalogContext';
import { getMediaPoster, getMediaBackdrop } from '../utils/mediaUtils';
import { Media } from '../types';

const KIDS_GENRES = ['Animação', 'Infantil', 'Família', 'Kids', 'Family', 'Animation'];

export default function Kids() {
  const { movies, series, loading } = useCatalog();

  const kidsItems = [...movies, ...series].filter((m: Media) =>
    KIDS_GENRES.some((g) => (m.genre || []).some((mg) => String(mg || '').toLowerCase().includes(g.toLowerCase())))
  );
  const heroMovie = kidsItems[0];
  const continueWatching = kidsItems.slice(1, 3);
  const favorites = kidsItems.slice(3, 7);

  if (loading) {
    return (
      <main className="relative z-20 px-4 pb-36 flex items-center justify-center min-h-[50vh]">
        <div className="w-12 h-12 border-2 border-primary/50 border-t-primary rounded-full animate-spin" />
      </main>
    );
  }

  return (
    <main className="relative z-20 px-4 pb-36 space-y-6 -mt-8">
      {heroMovie && (
        <section className="relative w-[calc(100%+2rem)] -ml-4 aspect-[2/3] -mt-24">
          <div className="absolute inset-0 bg-cover bg-center hero-poster" style={{ backgroundImage: `url('${getMediaBackdrop(heroMovie)}')` }}></div>
          <div className="absolute inset-0 bg-gradient-to-t from-vision-bg via-vision-bg/50 to-transparent"></div>
          <div className="absolute bottom-10 left-0 right-0 px-6 space-y-4 z-10 text-center">
            <div className="space-y-1">
              <p className="text-[12px] text-yellow-400 font-black tracking-[0.2em] uppercase drop-shadow-lg">Novo Filme Mágico</p>
              <h2 className="text-4xl font-black leading-tight tracking-tighter text-white drop-shadow-[0_0_20px_rgba(250,204,21,0.6)]">{heroMovie.title}</h2>
              <div className="flex justify-center gap-3 items-center mt-2 flex-wrap">
                <span className="px-2 py-0.5 bg-white/20 rounded text-[10px] font-bold text-white uppercase backdrop-blur-sm">Livre</span>
                <span className="text-[10px] font-bold text-slate-100 uppercase">{(heroMovie.genre || [])[0] || 'Animação'}</span>
                <span className="w-1 h-1 bg-white/50 rounded-full"></span>
                <span className="text-[10px] font-bold text-slate-100 uppercase">{heroMovie.release_date?.substring(0, 4) || heroMovie.first_air_date?.substring(0, 4) || heroMovie.year}</span>
              </div>
            </div>
            <div className="flex flex-col gap-3 max-w-xs mx-auto mt-4">
              <Link to={`/player/${heroMovie.type === 'series' ? 'tv' : 'movie'}/${heroMovie.id}`} className="bg-yellow-400 text-black flex items-center justify-center gap-3 py-4 rounded-full font-black text-sm uppercase tracking-[0.2em] transition-all active:scale-95 shadow-[0_0_20px_rgba(250,204,21,0.4)]">
                <span className="material-symbols-outlined fill-1">play_arrow</span> Assistir Agora
              </Link>
            </div>
          </div>
        </section>
      )}

      <section className="flex gap-3 overflow-x-auto no-scrollbar py-2">
        <button className="px-6 py-3 rounded-full bg-blue-500 text-white text-[11px] font-black uppercase tracking-widest whitespace-nowrap shadow-lg">Personagens</button>
        <button className="px-6 py-3 rounded-full bg-pink-500 text-white text-[11px] font-black uppercase tracking-widest whitespace-nowrap shadow-lg">Séries</button>
        <button className="px-6 py-3 rounded-full bg-green-500 text-white text-[11px] font-black uppercase tracking-widest whitespace-nowrap shadow-lg">Filmes</button>
        <button className="px-6 py-3 rounded-full bg-purple-500 text-white text-[11px] font-black uppercase tracking-widest whitespace-nowrap shadow-lg">Músicas</button>
      </section>

      <section>
        <h3 className="text-[12px] font-black mb-4 text-yellow-400 uppercase tracking-widest ml-1">Continuar Assistindo</h3>
        <div className="flex gap-4 overflow-x-auto no-scrollbar pb-4">
          {continueWatching.map((item: Media) => (
            <Link to={`/details/${item.type === 'series' ? 'tv' : 'movie'}/${item.id}`} key={item.id} className="min-w-[160px] space-y-2 block group">
              <div className="aspect-video rounded-2xl overflow-hidden border-4 border-blue-400 relative shadow-[0_0_15px_rgba(96,165,250,0.3)]">
                <img alt={item.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform" src={getMediaBackdrop(item) || getMediaPoster(item)} />
                <div className="absolute inset-0 flex items-center justify-center bg-black/20">
                  <span className="material-symbols-outlined text-white text-4xl drop-shadow-lg group-hover:scale-110 transition-transform">play_circle</span>
                </div>
                <div className="absolute bottom-0 left-0 h-1.5 bg-blue-400 w-[45%]"></div>
              </div>
              <p className="text-[11px] font-bold text-white px-1 truncate">{item.title}</p>
            </Link>
          ))}
        </div>
      </section>

      <section>
        <h3 className="text-[12px] font-black mb-4 text-green-400 uppercase tracking-widest ml-1">Favoritos</h3>
        <div className="grid grid-cols-2 gap-4">
          {favorites.map((item: Media, index: number) => {
            const colors = ['purple-500', 'yellow-400', 'blue-400', 'red-400'];
            const color = colors[index % colors.length];
            return (
              <Link to={`/details/${item.type === 'series' ? 'tv' : 'movie'}/${item.id}`} key={item.id} className={`aspect-square rounded-3xl overflow-hidden border-4 border-${color} relative shadow-[0_0_20px_rgba(0,0,0,0.3)] group`}>
                <img alt={item.title} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" src={getMediaPoster(item)} />
                <div className={`absolute inset-0 bg-gradient-to-t from-${color.split('-')[0]}-900/80 to-transparent flex items-end p-3`}>
                  <p className="text-sm font-black text-white truncate">{item.title}</p>
                </div>
              </Link>
            );
          })}
        </div>
      </section>
    </main>
  );
}
