import { Link } from 'react-router-dom';
import { useState } from 'react';
import { useCatalog } from '../contexts/CatalogContext';
import { getMediaPoster, getMediaBackdrop } from '../utils/mediaUtils';
import { Media } from '../types';

export default function Movies() {
  const { movies, moviesByGenre, trendingMovies, loading } = useCatalog();
  const [genreFilter, setGenreFilter] = useState<string | null>(null);

  const genres = Array.from(moviesByGenre.keys()).sort();
  const displayMovies = genreFilter ? (moviesByGenre.get(genreFilter) || []) : movies;
  const heroMovie = trendingMovies[0] || displayMovies[0];

  if (loading) {
    return (
      <main className="relative z-20 px-6 pb-32 flex items-center justify-center min-h-[50vh]">
        <div className="w-12 h-12 border-2 border-primary/50 border-t-primary rounded-full animate-spin" />
      </main>
    );
  }

  return (
    <main className="relative z-20 px-6 pb-32 space-y-8 -mt-8">
      {heroMovie && (
        <section className="relative w-[calc(100%+3rem)] -ml-6 aspect-[2/3] -mt-24">
          <div className="absolute inset-0 bg-cover bg-center hero-poster" style={{ backgroundImage: `url('${getMediaBackdrop(heroMovie)}')` }}></div>
          <div className="absolute inset-0 bg-gradient-to-t from-vision-bg via-vision-bg/50 to-transparent"></div>
          <div className="absolute bottom-10 left-0 right-0 px-6 space-y-4 z-10 text-center">
            <div className="space-y-1">
              <p className="text-[10px] text-primary font-black tracking-[0.4em] uppercase">Em Destaque</p>
              <h2 className="text-4xl font-black tracking-tighter text-white drop-shadow-[0_0_20px_rgba(168,85,247,0.4)]">{heroMovie.title}</h2>
              <div className="flex justify-center gap-4 items-center text-[11px] font-bold text-slate-400 mt-2">
                <span>{heroMovie.release_date?.substring(0, 4) || heroMovie.year}</span>
                <span className="w-1 h-1 bg-white/20 rounded-full"></span>
                <span>FILME</span>
                <span className="w-1 h-1 bg-white/20 rounded-full"></span>
                <span className="flex items-center gap-1 text-yellow-500"><span className="material-symbols-outlined text-[12px] fill-1">star</span>{(heroMovie.rating || 0).toString()}</span>
              </div>
            </div>
            <div className="flex flex-col gap-3 max-w-xs mx-auto mt-4">
              <Link to={`/details/movie/${heroMovie.id}`} className="glass-button text-white flex items-center justify-center gap-3 py-4 rounded-2xl font-black text-sm uppercase tracking-[0.2em] transition-all active:scale-95">
                <span className="material-symbols-outlined fill-1">info</span> Mais Informações
              </Link>
            </div>
          </div>
        </section>
      )}

      <section className="flex gap-3 overflow-x-auto no-scrollbar py-2">
        <button onClick={() => setGenreFilter(null)} className={`px-6 py-2.5 rounded-full whitespace-nowrap text-[10px] font-black uppercase tracking-widest ${!genreFilter ? 'bg-primary/20 border border-primary text-white' : 'glass-panel text-slate-300'}`}>Todos</button>
        {genres.slice(0, 6).map((g) => (
          <button key={g} onClick={() => setGenreFilter(g)} className={`px-6 py-2.5 rounded-full whitespace-nowrap text-[10px] font-black uppercase tracking-widest ${genreFilter === g ? 'bg-primary/20 border border-primary text-white' : 'glass-panel text-slate-300'}`}>{g}</button>
        ))}
      </section>

      <section>
        <h3 className="text-[10px] font-black mb-4 text-primary uppercase tracking-widest ml-1">Populares</h3>
        <div className="grid grid-cols-2 gap-3">
          {(genreFilter ? displayMovies : displayMovies.slice(1)).map((movie: Media) => (
            <Link to={`/details/movie/${movie.id}`} key={movie.id} className="space-y-1.5 block group">
              <div className="aspect-[2/3] rounded-xl overflow-hidden neon-border-purple relative">
                <img alt={movie.title} className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105" src={getMediaPoster(movie)} />
                <div className="absolute top-1 right-1 px-1 py-0.5 bg-black/60 backdrop-blur-sm rounded text-[8px] font-bold text-yellow-500 flex items-center gap-0.5">
                  <span className="material-symbols-outlined text-[8px] fill-1">star</span>
                  {(movie.rating || 0).toString()}
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </main>
  );
}
