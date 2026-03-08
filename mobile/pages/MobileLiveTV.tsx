import React, { useState, useEffect, useMemo } from 'react';
import { Search, Bell, Play, ChevronRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { channelsService, getCachedChannelsSync } from '../../services/channelsService';
import { Channel } from '../../types';

const MobileLiveTV: React.FC = () => {
    const navigate = useNavigate();
    const [channels, setChannels] = useState<Channel[]>([]);
    const [selectedCategory, setSelectedCategory] = useState('Todos');
    const [loading, setLoading] = useState(true);

    const categories = ['Todos', 'Esportes', 'Filmes', 'Canais Abertos', 'Notícias', 'Infantil', 'Documentários'];

    useEffect(() => {
        const load = async () => {
            setLoading(true);
            const cached = getCachedChannelsSync();
            if (cached.length > 0) {
                setChannels(cached);
                setLoading(false);
            }

            const fresh = await channelsService.loadChannels((updated) => {
                setChannels(updated);
            });
            setChannels(fresh);
            setLoading(false);
        };
        load();
    }, []);

    const filteredChannels = useMemo(() => {
        if (selectedCategory === 'Todos') return channels;
        return channels.filter(c => c.category?.toLowerCase().includes(selectedCategory.toLowerCase()));
    }, [channels, selectedCategory]);

    if (loading) return (
        <div className="min-h-screen bg-black flex items-center justify-center">
            <div className="w-10 h-10 border-4 border-[#8A3FFC] border-t-transparent rounded-full animate-spin" />
        </div>
    );

    return (
        <div className="flex flex-col min-h-screen bg-[#050505] animate-fade-in pb-32">
            {/* Premium Header */}
            <div className="px-8 pt-16 flex justify-between items-center mb-10">
                <div className="flex flex-col gap-1">
                    <h1 className="text-3xl font-black text-white italic tracking-tighter uppercase leading-none drop-shadow-2xl">Live TV</h1>
                    <p className="text-[10px] font-black text-[#8A3FFC] uppercase tracking-[0.4em]">Ao Vivo Agora</p>
                </div>
                <div className="flex gap-4">
                    <button className="p-4 bg-white/5 rounded-2xl border border-white/10 text-white/40 active:scale-95 transition-all">
                        <Search size={22} />
                    </button>
                    <button className="p-4 bg-white/5 rounded-2xl border border-white/10 text-white/40 active:scale-95 transition-all">
                        <Bell size={22} />
                    </button>
                </div>
            </div>

            {/* Category Tabs */}
            <div className="flex gap-4 overflow-x-auto px-8 mb-10 no-scrollbar">
                {categories.map((cat) => (
                    <button
                        key={cat}
                        onClick={() => setSelectedCategory(cat)}
                        className={`px-8 py-3.5 rounded-[20px] text-[10px] font-black uppercase tracking-widest transition-all duration-300 whitespace-nowrap border ${selectedCategory === cat
                                ? 'bg-[#8A3FFC] text-white border-transparent shadow-[0_10px_30px_rgba(138,63,252,0.3)] scale-105'
                                : 'bg-white/5 text-white/40 border-white/5'
                            }`}
                    >
                        {cat}
                    </button>
                ))}
            </div>

            {/* Channel List - Vision Style */}
            <div className="px-8 grid grid-cols-1 gap-5">
                <h2 className="text-[10px] font-black text-white/20 uppercase tracking-[0.4em] mb-2 px-2">Canais Disponíveis ({filteredChannels.length})</h2>
                {filteredChannels.slice(0, 50).map((channel, i) => (
                    <div
                        key={i}
                        className="flex items-center gap-5 p-5 rounded-[28px] bg-white/5 border border-white/5 active:border-[#8A3FFC]/30 active:bg-white/10 transition-all group animate-slide-up"
                        style={{ animationDelay: `${(i % 10) * 0.05}s` }}
                        onClick={() => {
                            if (channel.stream_url) {
                                localStorage.setItem('redx_last_stream_url', channel.stream_url);
                                localStorage.setItem('redx_last_channel', channel.name || '');
                                navigate(`/canais?channel=${encodeURIComponent(channel.name || '')}`);
                            }
                        }}
                    >
                        <div className="relative w-16 h-16 rounded-2xl bg-black flex items-center justify-center overflow-hidden border border-white/5 group-active:border-[#8A3FFC]/50 transition-colors shadow-2xl">
                            <img
                                src={channel.logo || '/logored.png'}
                                className="w-10 h-10 object-contain group-hover:scale-110 transition-transform"
                                alt=""
                                onError={(e) => { e.currentTarget.src = '/logored.png'; }}
                            />
                        </div>
                        <div className="flex-1 min-w-0">
                            <h3 className="text-[15px] font-black text-white truncate uppercase italic tracking-tighter">{channel.name}</h3>
                            <p className="text-[10px] font-bold text-white/30 uppercase tracking-[0.1em] truncate italic">{channel.category || 'Geral'}</p>
                        </div>
                        <div className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center text-white/10 group-active:text-[#8A3FFC]">
                            <ChevronRight size={20} />
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};

export default MobileLiveTV;
