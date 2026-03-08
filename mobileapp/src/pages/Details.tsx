import { Link, useParams } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { useCatalog } from '../contexts/CatalogContext';
import { getMovieById, getSeriesById } from '../services/supabaseService';
import { getMediaPoster, getMediaBackdrop } from '../utils/mediaUtils';
import { Media } from '../types';

export default function Details() {
  const { type, id } = useParams<{ type: string; id: string }>();
  const { movies, series } = useCatalog();
  const [media, setMedia] = useState<Media | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    const findInCatalog = () => {
      const all = [...movies, ...series];
      return all.find((m) => m.id === id) || null;
    };
    const fromCatalog = findInCatalog();
    if (fromCatalog) {
      setMedia(fromCatalog);
      setLoading(false);
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const m = type === 'movie' ? await getMovieById(id) : await getSeriesById(id);
        if (!cancelled && m) {
          const row = m as Record<string, unknown>;
          setMedia({
            id: m.id,
            tmdb_id: m.tmdb_id,
            title: m.title,
            type: type === 'movie' ? 'movie' : 'series',
            description: m.description,
            rating: m.rating,
            year: m.year,
            release_date: (row.release_date as string) || undefined,
            first_air_date: (row.first_air_date as string) || undefined,
            poster: m.poster,
            backdrop: m.backdrop,
            banner_url: (row.banner_url as string) || undefined,
            genre: m.genre,
          } as Media);
        }
      } catch (e) {
        console.error('Details load error:', e);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [id, type, movies, series]);

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center text-white">Carregando...</div>;
  }

  if (!media) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center text-white gap-4 px-6">
        <p>Conteúdo não encontrado.</p>
        <Link to="/" className="text-primary underline">Voltar</Link>
      </div>
    );
  }

  const year = media.release_date?.substring(0, 4) || media.first_air_date?.substring(0, 4) || media.year;
  const posterUrl = getMediaBackdrop(media);

  return (
    <main className="relative z-20 px-6 -mt-32 space-y-8 pb-32">
      <div className="relative w-[calc(100%+3rem)] -ml-6 aspect-[2/3] hero-mask -mt-24">
        <div className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: `url('${posterUrl}')` }}></div>
        <div className="absolute inset-0 bg-gradient-to-t from-vision-bg via-vision-bg/40 to-transparent"></div>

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
            <h2 className="text-3xl font-bold text-white leading-tight">{media.title}</h2>
            <span className="px-2 py-1 rounded-md border border-white/20 text-[10px] font-bold text-white uppercase tracking-widest">HD</span>
          </div>

          <div className="flex items-center gap-2 text-[11px] font-medium text-slate-300 flex-wrap">
            <span>{(media.genre || []).join(', ') || '—'}</span>
          </div>

          <div className="flex items-center gap-3 text-[11px] font-medium text-slate-300">
            <span className="flex items-center gap-1 text-yellow-500">
              <span className="material-symbols-outlined text-[14px] fill-1">star</span>
              {(media.rating || 0).toString()}
            </span>
            {year && (
              <>
                <span className="w-1 h-1 bg-white/20 rounded-full"></span>
                <span>{year}</span>
              </>
            )}
          </div>

          <p className="text-xs leading-relaxed text-slate-300 font-medium line-clamp-4">
            {media.description || 'Sinopse não disponível.'}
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
    </main>
  );
}
