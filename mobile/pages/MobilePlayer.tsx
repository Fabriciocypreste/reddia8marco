import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
    Play, Pause, ChevronLeft, Search, Airplay,
    ThumbsUp, ThumbsDown, Share2, Download,
    Maximize2, Volume2
} from 'lucide-react';
import { useCatalog } from '../../contexts/CatalogContext';
import { getMediaDetailsByID, fetchSeriesCredits, getImageUrl } from '../../services/tmdb';
import { Media } from '../../types';

const MobilePlayer: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const { movies, series, loading: catalogLoading } = useCatalog();
    const videoRef = useRef<HTMLVideoElement>(null);

    const [details, setDetails] = useState<Media | any>(null);
    const [isPlaying, setIsPlaying] = useState(true);
    const [currentTime, setCurrentTime] = useState(0);
    const [duration, setDuration] = useState(0);
    const [activeTab, setActiveTab] = useState('Episodes');

    const tabs = ['Episodes', 'Collection', 'More Like This', 'Trailers'];

    const mediaFromCatalog = useMemo(() => {
        const all = [...movies, ...series];
        return all.find(m => String(m.tmdb_id) === id || String(m.id) === id);
    }, [id, movies, series]);

    useEffect(() => {
        const loadDetails = async () => {
            if (!id) return;
            try {
                const numericId = Number(id.replace(/^(movie|series)-/, ''));
                const type = id.startsWith('series') ? 'series' : 'movie';
                const data = await getMediaDetailsByID(numericId, type as 'movie' | 'series');
                setDetails(data);
            } catch (err) {
                if (mediaFromCatalog) setDetails(mediaFromCatalog);
            }
        };
        loadDetails();
    }, [id, mediaFromCatalog]);

    const mergedDetails = { ...details, ...mediaFromCatalog };
    const streamUrl = mergedDetails?.stream_url;

    const handleTimeUpdate = () => {
        if (videoRef.current) {
            setCurrentTime(videoRef.current.currentTime);
            setDuration(videoRef.current.duration);
        }
    };

    const togglePlay = () => {
        if (videoRef.current) {
            if (isPlaying) videoRef.current.pause();
            else videoRef.current.play();
            setIsPlaying(!isPlaying);
        }
    };

    if (catalogLoading) return (
        <div className="min-h-screen bg-black flex items-center justify-center">
            <div className="w-10 h-10 border-4 border-[#8A3FFC] border-t-transparent rounded-full animate-spin" />
        </div>
    );

    return (
        <div className="flex flex-col min-h-screen bg-[#050505] animate-fade-in relative pb-10">
            {/* Background Glow */}
            <div className="fixed top-0 left-0 w-full h-[600px] bg-gradient-to-b from-[#8A3FFC]/10 to-transparent pointer-events-none z-0" />

            {/* Video Player Section */}
            <div className="relative w-full aspect-video z-10 bg-black shadow-2xl overflow-hidden sm:rounded-b-[40px]">
                {streamUrl ? (
                    <video
                        ref={videoRef}
                        src={streamUrl}
                        className="w-full h-full object-contain"
                        autoPlay
                        onTimeUpdate={handleTimeUpdate}
                        onPlay={() => setIsPlaying(true)}
                        onPause={() => setIsPlaying(false)}
                    />
                ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center bg-[#121214] border-b border-white/5">
                        <img src={mergedDetails?.poster} className="absolute inset-0 w-full h-full object-cover opacity-20 blur-md" />
                        <span className="relative z-10 text-white/40 font-black uppercase tracking-widest text-xs italic">Stream Indisponível</span>
                    </div>
                )}

                {/* HUD: Top Controls */}
                <div className="absolute top-8 left-6 right-6 flex justify-between items-center z-20">
                    <button onClick={() => navigate(-1)} className="w-12 h-12 rounded-full glass-effect flex items-center justify-center text-white active:scale-95 transition-all">
                        <ChevronLeft size={24} />
                    </button>
                    <div className="flex gap-4">
                        <button className="w-12 h-12 rounded-full glass-effect flex items-center justify-center text-white"><Search size={22} /></button>
                        <button className="w-12 h-12 rounded-full glass-effect flex items-center justify-center text-white"><Airplay size={22} /></button>
                    </div>
                </div>

                {/* HUD: Center Play Button (only shown if stream available) */}
                {streamUrl && (
                    <div className="absolute inset-0 flex items-center justify-center z-20 pointer-events-none">
                        <button
                            onClick={togglePlay}
                            className={`w-16 h-16 rounded-full bg-white/10 backdrop-blur-3xl border border-white/20 flex items-center justify-center text-white active:scale-90 transition-all pointer-events-auto ${!isPlaying ? 'opacity-100' : 'opacity-0 hover:opacity-100'} transition-opacity`}
                        >
                            {isPlaying ? <Pause size={28} fill="white" /> : <Play size={28} fill="white" className="ml-1" />}
                        </button>
                    </div>
                )}

                {/* HUD: Bottom Progress */}
                <div className="absolute bottom-6 left-6 right-6 z-20">
                    <div className="relative h-1.5 w-full bg-white/20 rounded-full mb-3 overflow-hidden">
                        <div
                            className="absolute h-full bg-[#8A3FFC] rounded-full shadow-[0_0_15px_rgba(138,63,252,0.8)]"
                            style={{ width: `${(currentTime / (duration || 1)) * 100}%` }}
                        />
                    </div>
                    <div className="flex justify-between items-center px-1">
                        <span className="text-[10px] font-black text-white/60 tracking-widest italic">{Math.floor(currentTime / 60)}:{Math.floor(currentTime % 60).toString().padStart(2, '0')}</span>
                        <div className="flex gap-4">
                            <Volume2 size={16} className="text-white/60" />
                            <Maximize2 size={16} className="text-white/60" />
                        </div>
                    </div>
                </div>
            </div>

            {/* Info Section */}
            <div className="px-8 mt-10 relative z-10">
                <div className="mb-8">
                    <h1 className="text-2xl font-black text-white tracking-tighter italic uppercase leading-tight mb-2 drop-shadow-2xl">
                        {mergedDetails?.title}
                    </h1>
                    <p className="text-[11px] font-bold text-[#8A3FFC] uppercase tracking-[0.2em] italic">
                        {mergedDetails?.year || 2024} • {mergedDetails?.genre?.[0] || 'Drama'} • {mergedDetails?.rating || '8.5'}
                    </p>
                </div>

                {/* Interaction Buttons */}
                <div className="flex items-center gap-4 mb-10 overflow-x-auto no-scrollbar">
                    <div className="flex items-center glass-effect rounded-[24px] p-1 h-14 pr-4 border border-white/10">
                        <button className="w-12 h-12 flex items-center justify-center text-white border-r border-white/10 active:scale-90 transition-all">
                            <ThumbsUp size={20} className="text-[#8A3FFC]" />
                        </button>
                        <div className="px-4 text-[12px] font-black text-white/60 italic">95%</div>
                        <button className="w-12 h-12 flex items-center justify-center text-white active:scale-90 transition-all">
                            <ThumbsDown size={20} />
                        </button>
                    </div>
                    <button className="flex-none h-14 flex items-center gap-3 glass-effect rounded-[24px] px-8 text-[12px] font-black text-white/80 uppercase italic tracking-widest border border-white/10 active:scale-95 transition-all">
                        <Share2 size={18} />
                        Share
                    </button>
                    <button className="flex-none h-14 flex items-center gap-3 glass-effect rounded-[24px] px-8 text-[12px] font-black text-white/80 uppercase italic tracking-widest border border-white/10 active:scale-95 transition-all">
                        <Download size={18} />
                        Save
                    </button>
                </div>

                {/* Synopsis */}
                <div className="mb-12">
                    <p className="text-sm text-white/40 leading-relaxed font-medium">
                        {mergedDetails?.overview?.slice(0, 250) || 'No description available for this titles.'}...
                    </p>
                </div>

                {/* Tabs */}
                <div className="flex justify-between items-center mb-10 border-b border-white/5 pb-2 overflow-x-auto no-scrollbar gap-6">
                    {tabs.map(tab => (
                        <button
                            key={tab}
                            onClick={() => setActiveTab(tab)}
                            className={`text-[11px] font-black uppercase tracking-widest pb-4 transition-all flex-none italic ${activeTab === tab ? 'text-[#8A3FFC] border-b-2 border-[#8A3FFC]' : 'text-white/20'}`}
                        >
                            {tab}
                        </button>
                    ))}
                </div>

                {/* Recommendations Grid */}
                <div className="grid grid-cols-2 gap-6 pb-40">
                    {movies.slice(5, 11).map((m, i) => (
                        <div key={m.id} className="flex flex-col gap-4 animate-slide-up" style={{ animationDelay: `${i * 0.05}s` }} onClick={() => navigate(`/mobile/player/${m.id}`)}>
                            <div className="vision-card aspect-square rounded-[32px] overflow-hidden border border-white/10 shadow-2xl active:scale-95 transition-all">
                                <img src={m.poster} className="w-full h-full object-cover" alt="" />
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};

export default MobilePlayer;
