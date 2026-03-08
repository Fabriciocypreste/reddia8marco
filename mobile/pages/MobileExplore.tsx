import React from 'react';
import { ChevronLeft, Grid, List as ListIcon, Filter } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useCatalog } from '../../contexts/CatalogContext';

const MobileExplore: React.FC = () => {
    const navigate = useNavigate();
    const { movies, series, loading } = useCatalog();

    const allItems = [...movies, ...series];

    if (loading) return (
        <div className="min-h-screen bg-black flex items-center justify-center">
            <div className="w-10 h-10 border-4 border-[#8A3FFC] border-t-transparent rounded-full animate-spin" />
        </div>
    );

    return (
        <div className="flex flex-col min-h-screen bg-[#050505] animate-fade-in pb-32">
            {/* Header Content */}
            <div className="px-8 pt-6 mb-10 flex flex-col gap-6">
                <div className="flex justify-between items-center">
                    <div className="flex items-center gap-4">
                        <button onClick={() => navigate(-1)} className="p-3 bg-white/5 border border-white/10 rounded-2xl text-white active:scale-95 transition-all">
                            <ChevronLeft size={24} />
                        </button>
                        <h1 className="text-2xl font-black text-white tracking-tight uppercase italic">Catalog</h1>
                    </div>
                </div>

                {/* Sub-header / Stats */}
                <div className="flex justify-between items-center bg-white/5 p-4 rounded-3xl border border-white/10 backdrop-blur-xl">
                    <p className="text-[10px] font-black text-white/40 uppercase tracking-[0.3em]">{allItems.length} ITEMS</p>
                    <div className="flex gap-2">
                        <button className="p-2.5 bg-[#8A3FFC] rounded-xl text-white shadow-[0_0_15px_rgba(138,63,252,0.4)]">
                            <Grid size={18} />
                        </button>
                        <button className="p-2.5 bg-white/5 rounded-xl text-white/40 border border-white/10">
                            <ListIcon size={18} />
                        </button>
                    </div>
                </div>
            </div>

            {/* Movies Grid - 3 per row with real content */}
            <div className="px-8 grid grid-cols-3 gap-x-4 gap-y-10">
                {allItems.slice(0, 48).map((m, i) => (
                    <div
                        key={m.id}
                        className="flex flex-col gap-2 animate-slide-up"
                        style={{ animationDelay: `${(i % 12) * 0.05}s` }}
                        onClick={() => navigate(`/mobile/details/${m.id}`)}
                    >
                        <div className="aspect-[2/3] rounded-[12px] overflow-hidden border border-white/5 bg-[#121214] shadow-2xl active:scale-95 transition-all">
                            <img src={m.poster} className="w-full h-full object-cover" alt={m.title} loading="lazy" />
                        </div>
                        <div className="flex flex-col gap-0.5">
                            <h3 className="text-[11px] font-bold text-white truncate leading-tight uppercase tracking-tighter italic">{m.title}</h3>
                            <p className="text-[9px] font-medium text-[#8A3FFC] truncate uppercase tracking-widest">{m.type === 'movie' ? 'Filme' : 'Série'}</p>
                        </div>
                    </div>
                ))}
            </div>

            {/* Quick Action FAB */}
            <div className="fixed bottom-32 right-8 z-50">
                <button className="w-14 h-14 bg-[#8A3FFC] rounded-3xl flex items-center justify-center text-white shadow-[0_8px_32px_rgba(138,63,252,0.4)] border border-white/20 active:scale-90 transition-all">
                    <Filter size={24} />
                </button>
            </div>
        </div>
    );
};

export default MobileExplore;
