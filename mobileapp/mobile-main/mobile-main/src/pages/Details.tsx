import { Link, useParams } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { getDetails, getCredits, getSimilar, getSeasonDetails, IMAGE_BASE_URL, IMAGE_ORIGINAL_URL } from '../services/tmdb';

export default function Details() {
  const { type, id } = useParams();
  const [details, setDetails] = useState<any>(null);
  const [credits, setCredits] = useState<any>(null);
  const [similar, setSimilar] = useState<any[]>([]);
  const [selectedSeason, setSelectedSeason] = useState<number | null>(null);
  const [episodes, setEpisodes] = useState<any[]>([]);

  useEffect(() => {
    const fetchData = async () => {
      if (!type || !id) return;
      try {
        const detailsData = await getDetails(type, id);
        const creditsData = await getCredits(type, id);
        const similarData = await getSimilar(type, id);
        
        setDetails(detailsData);
        setCredits(creditsData);
        setSimilar(similarData.results || []);

        if (type === 'tv' && detailsData.seasons && detailsData.seasons.length > 0) {
          // Find the first valid season (usually season 1, ignoring season 0 which is specials)
          const firstSeason = detailsData.seasons.find((s: any) => s.season_number > 0) || detailsData.seasons[0];
          setSelectedSeason(firstSeason.season_number);
        }
      } catch (error) {
        console.error("Error fetching TMDB data", error);
      }
    };
    fetchData();
  }, [type, id]);

  useEffect(() => {
    const fetchEpisodes = async () => {
      if (type === 'tv' && id && selectedSeason !== null) {
        try {
          const seasonData = await getSeasonDetails(id, selectedSeason);
          setEpisodes(seasonData.episodes || []);
        } catch (error) {
          console.error("Error fetching episodes", error);
        }
      }
    };
    fetchEpisodes();
  }, [type, id, selectedSeason]);

  if (!details) {
    return <div className="min-h-screen flex items-center justify-center text-white">Carregando...</div>;
  }

  const director = credits?.crew?.find((c: any) => c.job === 'Director' || c.job === 'Executive Producer')?.name || 'N/A';
  const cast = credits?.cast?.slice(0, 4) || [];
  const year = details.release_date?.substring(0, 4) || details.first_air_date?.substring(0, 4) || '';
  const runtime = details.runtime ? `${Math.floor(details.runtime / 60)}H ${details.runtime % 60}MIN` : (details.episode_run_time?.[0] ? `${details.episode_run_time[0]}MIN` : '');

  return (
    <main className="relative z-20 px-6 -mt-32 space-y-8 pb-32">
      <div className="relative w-[calc(100%+3rem)] -ml-6 aspect-[2/3] hero-mask -mt-24">
        <div className="absolute inset-0 bg-cover bg-center" style={{backgroundImage: `url('${IMAGE_ORIGINAL_URL}${details.poster_path}')`}}></div>
        <div className="absolute inset-0 bg-gradient-to-t from-vision-bg via-vision-bg/40 to-transparent"></div>
        
        {/* Top Actions */}
        <div className="absolute top-32 right-6 flex flex-col gap-4 z-20">
          <button className="size-10 rounded-full glass-panel flex items-center justify-center text-white active:scale-95 transition-transform">
            <span className="material-symbols-outlined text-xl">add</span>
          </button>
          <button className="size-10 rounded-full glass-panel flex items-center justify-center text-white active:scale-95 transition-transform">
            <span className="material-symbols-outlined text-xl">favorite</span>
          </button>
          <button className="size-10 rounded-full glass-panel flex items-center justify-center text-white active:scale-95 transition-transform">
            <span className="material-symbols-outlined text-xl">download</span>
          </button>
        </div>
      </div>

      <div className="relative z-10 -mt-32">
        <div className="glass-panel rounded-[2rem] p-6 space-y-4 border border-white/10 shadow-2xl">
          <div className="flex justify-between items-start">
            <h2 className="text-3xl font-bold text-white leading-tight">{details.title || details.name}</h2>
            <span className="px-2 py-1 rounded-md border border-white/20 text-[10px] font-bold text-white uppercase tracking-widest">HD</span>
          </div>
          
          <div className="flex items-center gap-2 text-[11px] font-medium text-slate-300 flex-wrap">
            <span>{details.genres?.map((g: any) => g.name).join(', ') || 'Ação'}</span>
          </div>

          <div className="flex items-center gap-3 text-[11px] font-medium text-slate-300">
            <span className="flex items-center gap-1 text-yellow-500">
              <span className="material-symbols-outlined text-[14px] fill-1">star</span>
              {details.vote_average?.toFixed(1)}
            </span>
            <span className="w-1 h-1 bg-white/20 rounded-full"></span>
            <span>{year}</span>
            {runtime && (
              <>
                <span className="w-1 h-1 bg-white/20 rounded-full"></span>
                <span>{runtime}</span>
              </>
            )}
          </div>

          <p className="text-xs leading-relaxed text-slate-300 font-medium line-clamp-4">
            {details.overview || 'Sinopse não disponível.'}
            <button className="text-primary ml-1 font-bold">mais</button>
          </p>

          <div className="flex gap-3 pt-2">
            <Link to={`/player/${type}/${id}`} className="flex-1 bg-white text-black flex items-center justify-center py-3.5 rounded-full font-bold text-[13px] active:scale-95 transition-all">
              Assistir agora
            </Link>
            <button className="flex-1 glass-button-transparent border border-white/20 text-white flex items-center justify-center py-3.5 rounded-full font-bold text-[13px] active:scale-95 transition-all">
              Trailer
            </button>
          </div>
        </div>
      </div>

      {type === 'tv' && details.seasons && details.seasons.length > 0 && (
        <section className="space-y-4 pt-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-bold text-white">Episódios</h3>
            <select 
              className="bg-white/10 border border-white/20 text-white text-xs rounded-lg px-3 py-1.5 outline-none focus:border-primary"
              value={selectedSeason || ''}
              onChange={(e) => setSelectedSeason(Number(e.target.value))}
            >
              {details.seasons.filter((s: any) => s.season_number > 0).map((season: any) => (
                <option key={season.id} value={season.season_number} className="bg-slate-900 text-white">
                  {season.name}
                </option>
              ))}
            </select>
          </div>
          
          <div className="flex flex-col gap-3">
            {episodes.map((episode: any) => (
              <div key={episode.id} className="glass-card rounded-2xl p-3 flex gap-4 items-center group cursor-pointer active:scale-[0.98] transition-all">
                <div className="w-28 aspect-video rounded-xl overflow-hidden shrink-0 relative bg-slate-800">
                  {episode.still_path ? (
                    <img src={`${IMAGE_BASE_URL}${episode.still_path}`} alt={episode.name} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <span className="material-symbols-outlined text-slate-500">tv</span>
                    </div>
                  )}
                  <div className="absolute inset-0 bg-black/20 group-hover:bg-transparent transition-colors"></div>
                  <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                    <div className="size-8 rounded-full bg-white/30 backdrop-blur-md flex items-center justify-center">
                      <span className="material-symbols-outlined text-white text-sm fill-1">play_arrow</span>
                    </div>
                  </div>
                </div>
                
                <div className="flex-1 min-w-0 py-1">
                  <div className="flex justify-between items-start mb-1">
                    <h4 className="text-sm font-bold text-white truncate pr-2">{episode.episode_number}. {episode.name}</h4>
                    <span className="text-[10px] font-bold text-slate-400 shrink-0">{episode.runtime ? `${episode.runtime}m` : ''}</span>
                  </div>
                  <p className="text-[10px] text-slate-400 line-clamp-2 leading-relaxed">
                    {episode.overview || 'Sinopse não disponível.'}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {similar.length > 0 && (
        <section className="space-y-4 pt-4">
          <h3 className="text-lg font-bold text-white">Títulos Relacionados</h3>
          <div className="flex gap-4 overflow-x-auto no-scrollbar pb-4 -mx-6 px-6">
            {similar.slice(0, 5).map((movie: any) => (
              <Link to={`/details/${type}/${movie.id}`} key={movie.id} className="min-w-[140px] aspect-[2/3] rounded-2xl overflow-hidden block">
                <img alt={movie.title || movie.name} className="w-full h-full object-cover" src={`${IMAGE_BASE_URL}${movie.poster_path}`}/>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="space-y-4">
        <h3 className="text-lg font-bold text-white">Elenco Principal</h3>
        <div className="flex gap-5 overflow-x-auto no-scrollbar pb-2 -mx-6 px-6">
          {cast.map((actor: any) => (
            <div key={actor.id} className="flex flex-col items-center gap-2 min-w-[70px]">
              <div className="size-16 rounded-full overflow-hidden border border-white/10">
                {actor.profile_path ? (
                  <img alt={actor.name} className="w-full h-full object-cover" src={`${IMAGE_BASE_URL}${actor.profile_path}`}/>
                ) : (
                  <div className="w-full h-full bg-slate-800 flex items-center justify-center">
                    <span className="material-symbols-outlined text-slate-500">person</span>
                  </div>
                )}
              </div>
              <div className="text-center">
                <p className="text-[10px] font-bold text-white leading-tight">{actor.name.split(' ')[0]}</p>
                <p className="text-[10px] font-bold text-white leading-tight">{actor.name.split(' ').slice(1).join(' ')}</p>
                <p className="text-[9px] text-slate-500 mt-1 truncate w-16">{actor.character}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-4 pt-2">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold text-white flex items-center gap-2">
            Avaliações <span className="text-slate-500 text-sm font-normal">380</span>
            <span className="material-symbols-outlined text-slate-500 text-sm">chevron_right</span>
          </h3>
          <button className="size-8 rounded-full border border-white/20 flex items-center justify-center text-white">
            <span className="material-symbols-outlined text-sm">add</span>
          </button>
        </div>
        
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1 text-yellow-500 text-xs font-bold">
              <span className="material-symbols-outlined text-[14px] fill-1">star</span>
              6/10
            </div>
          </div>
          <div className="flex justify-between items-center text-xs text-slate-400">
            <span>Princefiona</span>
            <span>14 May 2023</span>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">
            Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud
          </p>
        </div>
      </section>
    </main>
  );
}
