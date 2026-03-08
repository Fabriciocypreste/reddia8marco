import React, { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ChevronLeft, Play, Star, Menu } from 'lucide-react';
import { getMediaDetailsByID, fetchSeriesCredits, getImageUrl } from '../../services/tmdb';
import { useCatalog } from '../../contexts/CatalogContext';
import { Media, CastMember } from '../../types';

const MobileDetails: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const { movies, series, loading: catalogLoading } = useCatalog();

    const [details, setDetails] = useState<Media | any>(null);
    const [cast, setCast] = useState<CastMember[]>([]);
    const [loading, setLoading] = useState(true);

    // Find media in catalog first (to get stream_url)
    const mediaFromCatalog = useMemo(() => {
        const all = [...movies, ...series];
        return all.find(m => String(m.id) === id || String(m.tmdb_id) === id);
    }, [id, movies, series]);

    useEffect(() => {
        const loadDetails = async () => {
            if (!id) return;
            setLoading(true);
            try {
                // If we have it in catalog, use its type and tmdb_id
                const tmdbId = mediaFromCatalog?.tmdb_id || Number(id.replace(/^(movie|series)-/, ''));
                const type = mediaFromCatalog?.type || (id.startsWith('series') ? 'series' : 'movie');

                if (tmdbId) {
                    const data = await getMediaDetailsByID(Number(tmdbId), type as 'movie' | 'series');
                    setDetails(data);

                    // Load real cast
                    const credits = await fetchSeriesCredits(Number(tmdbId), type);
                    if (credits?.cast) setCast(credits.cast.slice(0, 10));
                } else if (mediaFromCatalog) {
                    setDetails(mediaFromCatalog);
                }

            } catch (err) {
                console.error('Error loading details:', err);
                if (mediaFromCatalog) setDetails(mediaFromCatalog);
            } finally {
                setLoading(false);
            }
        };
        loadDetails();
    }, [id, mediaFromCatalog]);

    if (loading || catalogLoading) return (
        <div className="min-h-screen bg-black flex items-center justify-center">
            <div className="w-10 h-10 border-4 border-[#8A3FFC] border-t-transparent rounded-full animate-spin" />
        </div>
    );

    const mergedDetails = {
        ...details,
        ...mediaFromCatalog,
        poster: mediaFromCatalog?.poster || getImageUrl(details?.poster_path, 'w780') || details?.poster
    };

    const year = mergedDetails?.year || (mergedDetails?.release_date ? new Date(mergedDetails.release_date).getFullYear() : '2024');

    return (
        <div className="flex flex-col min-h-screen bg-[#050505] animate-fade-in relative pb-20">
            {/* Background Glow */}
            <div className="fixed top-0 left-0 w-full h-screen bg-[#8A3FFC]/5 blur-[120px] pointer-events-none" />

            {/* Hero Header Section */}
            <div className="relative w-full aspect-[4/5] overflow-hidden">
                <img
                    src={mergedDetails?.poster || 'https://image.tmdb.org/t/p/w780/k68nPLbEU6_9U6qy9o9wSUI8rMB.jpg'}
                    alt=""
                    className="w-full h-full object-cover animate-slow-zoom"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#050505] via-transparent to-black/20" />

                {/* Floating Controls */}
                <div className="absolute top-12 left-6 right-6 flex justify-between items-center z-20">
                    <button
                        onClick={() => navigate(-1)}
                        className="w-12 h-12 rounded-full glass-effect flex items-center justify-center text-white active:scale-90 transition-all shadow-2xl"
                    >
                        <ChevronLeft size={24} />
                    </button>
                    <button className="w-12 h-12 rounded-full glass-effect flex items-center justify-center text-white">
                        <Menu size={24} />
                    </button>
                </div>

                {/* Floating Play Button with visionOS Ring */}
                <div className="absolute right-8 bottom-20 z-30">
                    <button
                        onClick={() => navigate(`/mobile/player/${id}`)}
                        className="w-16 h-16 rounded-full bg-white flex items-center justify-center text-black shadow-[0_0_30px_rgba(255,255,255,0.4)] relative group active:scale-90 transition-all"
                    >
                        <div className="absolute inset-[-4px] rounded-full border-2 border-transparent group-active:border-[#8A3FFC] transition-all duration-500 animate-pulse" />
                        <Play size={28} fill="currentColor" className="ml-1" />
                    </button>
                </div>
            </div>

            {/* Content HUD */}
            <div className="px-8 -mt-20 relative z-10 flex flex-col items-center">
                <h1 className="text-3xl font-black text-white text-center mb-3 tracking-tighter uppercase italic leading-none drop-shadow-2xl">
                    {mergedDetails?.title || 'Unknown Title'}
                </h1>

                <div className="flex items-center gap-3 text-[10px] font-black text-white/40 uppercase tracking-[0.2em] mb-4">
                    <span>{year}</span>
                    <div className="w-1 h-1 rounded-full bg-[#8A3FFC]" />
                    <span>{mergedDetails?.type === 'series' || mergedDetails?.type === 'tv' ? 'Série' : 'Filme'}</span>
                    <div className="w-1 h-1 rounded-full bg-[#8A3FFC]" />
                    <span>{mergedDetails?.vote_average || mergedDetails?.rating || '8.5'} Rating</span>
                </div>

                <div className="flex gap-1 mb-6">
                    {[1, 2, 3, 4].map(i => <Star key={i} size={14} fill="#8A3FFC" className="text-[#8A3FFC]" />)}
                    {[5].map(i => <Star key={i} size={14} className="text-white/20" />)}
                </div>

                <p className="text-sm text-center text-white/60 leading-relaxed mb-8 max-w-xs font-medium italic">
                    {mergedDetails?.overview?.slice(0, 240) || 'Sem descrição disponível.'}...
                </p>

                <div className="w-full h-[1px] bg-white/5 mb-10 shadow-[0_0_10px_rgba(138,63,252,0.1)]" />

                {/* Casts Section */}
                <div className="w-full mb-12">
                    <h3 className="text-xl font-black text-white mb-8 tracking-tighter uppercase italic drop-shadow-2xl">Casts</h3>
                    <div className="grid grid-cols-2 gap-y-8 gap-x-6">
                        {cast.map((person, i) => (
                            <div key={i} className="flex items-center gap-4 group">
                                <div className="w-14 h-14 rounded-3xl overflow-hidden border-2 border-white/5 group-active:border-[#8A3FFC] transition-all shadow-2xl bg-[#121214]">
                                    <img
                                        src={getImageUrl(person.profile_path, 'w200') || 'https://via.placeholder.com/200'}
                                        className="w-full h-full object-cover"
                                        alt={person.name}
                                        onError={(e) => { e.currentTarget.src = 'https://via.placeholder.com/200'; }}
                                    />
                                </div>
                                <div className="flex flex-col">
                                    <span className="text-[11px] font-black text-white uppercase italic leading-none truncate w-28">{person.name}</span>
                                    <span className="text-[10px] font-bold text-white/30 truncate w-24 uppercase tracking-tighter">{person.character && person.character.split(' ')[0]}</span>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default MobileDetails;
