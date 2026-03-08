import { Link } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { getTrending, getPopularMovies, getDetails, getImages, IMAGE_BASE_URL, IMAGE_ORIGINAL_URL } from '../services/tmdb';

export default function Home() {
  const [trending, setTrending] = useState<any[]>([]);
  const [popular, setPopular] = useState<any[]>([]);
  const [heroMovie, setHeroMovie] = useState<any>(null);
  const [heroLogo, setHeroLogo] = useState<string | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const trendingData = await getTrending();
        const popularData = await getPopularMovies();
        const ballerinaData = await getDetails('movie', '541671');
        const ballerinaImages = await getImages('movie', '541671');
        
        setTrending(trendingData.results);
        setPopular(popularData.results);
        setHeroMovie(ballerinaData);
        
        const logos = ballerinaImages.logos;
        if (logos && logos.length > 0) {
          // Try to find a Portuguese logo first, fallback to English or any
          const ptLogo = logos.find((logo: any) => logo.iso_639_1 === 'pt');
          const enLogo = logos.find((logo: any) => logo.iso_639_1 === 'en');
          const selectedLogo = ptLogo || enLogo || logos[0];
          setHeroLogo(selectedLogo.file_path);
        }
      } catch (error) {
        console.error("Error fetching TMDB data", error);
      }
    };
    fetchData();
  }, []);

  return (
    <main className="relative z-20 px-4 pb-36 space-y-6 -mt-8">
      {heroMovie && (
        <section className="relative w-[calc(100%+2rem)] -ml-4 aspect-[2/3] -mt-24 mb-6">
          <div className="absolute inset-0 bg-cover bg-center" style={{backgroundImage: `url('${IMAGE_ORIGINAL_URL}${heroMovie.poster_path}')`}}></div>
          <div className="absolute inset-0 bg-gradient-to-t from-vision-bg via-vision-bg/60 to-transparent"></div>
          <div className="absolute bottom-12 left-0 right-0 px-6 space-y-6 z-10 text-center">
            <div className="space-y-4 flex flex-col items-center">
              <p className="text-[11px] text-slate-300 font-medium tracking-widest uppercase">
                {heroMovie.media_type === 'tv' ? 'Série' : 'Filme'} em Destaque
              </p>
              {heroLogo ? (
                <img 
                  src={`${IMAGE_ORIGINAL_URL}${heroLogo}`} 
                  alt={heroMovie.title || heroMovie.name}
                  className="w-3/4 max-w-[300px] object-contain drop-shadow-[0_0_15px_rgba(0,0,0,0.8)]"
                />
              ) : (
                <h2 className="text-5xl font-bold tracking-tighter text-white uppercase drop-shadow-lg">
                  {heroMovie.title || heroMovie.name}
                </h2>
              )}
            </div>
            
            <div className="flex flex-col items-center gap-6">
              <Link to={`/details/${heroMovie.media_type || 'movie'}/${heroMovie.id}`} className="bg-[#E50914] text-white px-12 py-3.5 rounded-full font-bold text-sm tracking-wide transition-all active:scale-95 shadow-[0_4px_20px_rgba(229,9,20,0.4)] uppercase">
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
          {trending.slice(1, 10).map((movie) => (
            <Link to={`/details/${movie.media_type || 'movie'}/${movie.id}`} key={movie.id} className="min-w-[120px] aspect-[2/3] rounded-xl overflow-hidden block relative">
              <img alt={movie.title || movie.name} className="w-full h-full object-cover" src={`${IMAGE_BASE_URL}${movie.poster_path}`}/>
            </Link>
          ))}
        </div>
      </section>

      <section>
        <h3 className="text-[10px] font-black mb-4 text-primary uppercase tracking-widest ml-1">Populares</h3>
        <div className="grid grid-cols-3 gap-3">
          {popular.slice(0, 6).map((movie) => (
            <Link to={`/details/movie/${movie.id}`} key={movie.id} className="space-y-1.5 block group">
              <div className="aspect-[2/3] rounded-xl overflow-hidden neon-border-purple relative">
                <img alt={movie.title || movie.name} className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105" src={`${IMAGE_BASE_URL}${movie.poster_path}`}/>
              </div>
              <p className="text-[9px] font-bold text-slate-200 truncate text-center px-1">{movie.title || movie.name}</p>
            </Link>
          ))}
        </div>
      </section>

      {heroMovie && (
        <section className="glass-panel p-5 rounded-3xl border-primary/20">
          <h3 className="text-[10px] font-black mb-4 text-primary uppercase tracking-widest flex items-center gap-2">
            <span className="material-symbols-outlined text-sm">history</span> Continue Assistindo
          </h3>
          <Link to={`/player/${heroMovie.media_type || 'movie'}/${heroMovie.id}`} className="flex gap-4 items-center group">
            <div className="relative w-32 aspect-video rounded-xl overflow-hidden border border-white/10">
              <img className="w-full h-full object-cover opacity-60 group-hover:opacity-80 transition-opacity" src={`${IMAGE_BASE_URL}${heroMovie.backdrop_path}`}/>
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="material-symbols-outlined text-white text-3xl group-hover:scale-110 transition-transform">play_circle</span>
              </div>
              <div className="absolute bottom-0 left-0 h-1 bg-primary w-[65%] shadow-[0_0_8px_rgba(168,85,247,0.8)]"></div>
            </div>
            <div className="flex-1">
              <p className="text-[11px] font-black text-white line-clamp-1">{heroMovie.title || heroMovie.name}</p>
              <p className="text-[9px] font-bold text-slate-400 mt-0.5">Faltam 24m</p>
            </div>
          </Link>
        </section>
      )}
    </main>
  );
}
