import { Link, useParams } from 'react-router-dom';
import { useEffect, useState, useRef } from 'react';
import { useCatalog } from '../contexts/CatalogContext';
import { getMovieById, getSeriesById } from '../services/supabaseService';
import { getStreamUrl } from '../services/streamService';
import { getMediaBackdrop } from '../utils/mediaUtils';
import { Media } from '../types';

export default function Player() {
  const { type, id } = useParams<{ type: string; id: string }>();
  const { movies, series } = useCatalog();
  const [media, setMedia] = useState<Media | null>(null);
  const [streamUrl, setStreamUrl] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (!id) return;
    const findInCatalog = () => {
      const all = [...movies, ...series];
      return all.find((m) => m.id === id) || null;
    };
    const fromCatalog = findInCatalog();
    if (fromCatalog) {
      setMedia(fromCatalog);
      if (fromCatalog.stream_url) {
        setStreamUrl(fromCatalog.stream_url);
      } else {
        getStreamUrl(fromCatalog.title, fromCatalog.type, fromCatalog.tmdb_id).then(setStreamUrl);
      }
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const m = type === 'movie' ? await getMovieById(id) : await getSeriesById(id);
        if (!cancelled && m) {
          const row = m as Record<string, unknown>;
          const mediaObj: Media = {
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
            genre: m.genre,
          } as Media;
          setMedia(mediaObj);
          const url = m.stream_url || (await getStreamUrl(m.title, type === 'movie' ? 'movie' : 'series', m.tmdb_id));
          if (!cancelled) setStreamUrl(url);
        }
      } catch (e) {
        console.error('Player load error:', e);
      }
    })();
    return () => { cancelled = true; };
  }, [id, type, movies, series]);

  if (!media) {
    return <div className="h-screen w-screen bg-black flex items-center justify-center text-white">Carregando...</div>;
  }

  const backdropUrl = getMediaBackdrop(media);

  return (
    <div className="h-screen w-screen overflow-hidden bg-black text-slate-100 font-display selection:bg-primary/30 m-0 p-0 flex flex-col relative">
      {streamUrl ? (
        <video
          ref={videoRef}
          src={streamUrl}
          className="absolute inset-0 z-0 w-full h-full object-contain"
          controls
          autoPlay
          playsInline
        />
      ) : (
        <img alt={media.title} className="absolute inset-0 z-0 object-cover w-full h-full opacity-60" src={backdropUrl} />
      )}
      <div className="absolute inset-0 z-[1] pointer-events-none bg-[radial-gradient(circle_at_center,transparent_20%,rgba(15,1,26,0.4)_100%)]"></div>

      <header className="relative z-10 flex items-center justify-between px-8 pt-8">
        <div className="flex items-center gap-4">
          <Link to={`/details/${type}/${id}`} className="size-12 rounded-full glass-panel flex items-center justify-center active:scale-95 transition-transform">
            <span className="material-symbols-outlined text-white">close</span>
          </Link>
          <div className="glass-panel px-6 py-2 rounded-full border-white/5">
            <h1 className="text-sm font-bold tracking-widest text-white uppercase opacity-90">{media.title}</h1>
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

      {!streamUrl && (
        <div className="relative z-10 flex-1 flex items-center justify-center gap-12">
          <p className="text-slate-400 text-sm">Stream não disponível para este título.</p>
        </div>
      )}

      <footer className="relative z-10 px-8 pb-10 space-y-6">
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
