import React, { useState, useMemo } from 'react';
import { Search, X, ChevronDown, Star } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useCatalog } from '../../contexts/CatalogContext';

const MobileSearch: React.FC = () => {
    const navigate = useNavigate();
    const { movies, series, loading } = useCatalog();
    const [query, setQuery] = useState('');
    const [activeTab, setActiveTab] = useState('Movies');

    const tabs = ['Movies', 'Series', 'Categories'];

    const filteredResults = useMemo(() => {
        if (!query) return [];
        const all = activeTab === 'Movies' ? movies : activeTab === 'Series' ? series : [...movies, ...series];
        return all.filter(m => m.title?.toLowerCase().includes(query.toLowerCase())).slice(0, 20);
    }, [query, activeTab, movies, series]);

    if (loading) return (
        <div className="min-h-screen bg-black flex items-center justify-center">
            <div className="w-10 h-10 border-4 border-[#8A3FFC] border-t-transparent rounded-full animate-spin" />
        </div>
    );

    return (
        <div className="flex flex-col min-h-screen bg-[#050505] animate-fade-in pb-32">
            {/* Header Search Bar */}
            <div className="px-8 pt-16 mb-8 flex items-center gap-4">
                <div className="flex-1 relative">
                    <input
                        autoFocus
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        className="w-full bg-[#1C1C1E] border border-white/5 rounded-3xl py-4 pl-12 pr-12 text-white placeholder:text-white/20 outline-none focus:border-[#8A3FFC]/50 transition-all font-medium"
                        placeholder="Pesquisar..."
                    />
                    <Search size={20} className="absolute left-4 top-1/2 -translate-y-1/2 text-white/20" />
                    {query && (
                        <button onClick={() => setQuery('')} className="absolute right-4 top-1/2 -translate-y-1/2 text-white/40 active:scale-90 transition-all">
                            <X size={18} />
                        </button>
                    )}
                </div>
            </div>

            {/* Tabs / Filter Pills */}
            <div className="flex gap-4 px-8 mb-10 overflow-x-auto no-scrollbar">
                {tabs.map((tab) => (
                    <button
                        key={tab}
                        onClick={() => setActiveTab(tab)}
                        className={`px-6 py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all border ${activeTab === tab
                                ? 'bg-[#8A3FFC] text-white border-transparent'
                                : 'bg-white/5 text-white/40 border-white/5'
                            }`}
                    >
                        {tab}
                        {tab === 'Categories' && <ChevronDown size={14} className="inline ml-1" />}
                    </button>
                ))}
            </div>

            {/* Content Context Case */}
            {!query && activeTab === 'Categories' && (
                <div className="px-8 grid grid-cols-2 gap-4">
                    {['Ação', 'Aventura', 'Drama', 'Horror', 'Comédia', 'Documentário'].map(genre => (
                        <div key={genre} className="relative aspect-video rounded-[24px] overflow-hidden group border border-white/5 active:scale-95 transition-all">
                            <img src={`https://images.unsplash.com/photo-1536440136628-849c177e76a1?q=80&w=400`} className="w-full h-full object-cover grayscale opacity-40 group-hover:opacity-100" alt="" />
                            <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                                <span className="text-sm font-black text-white italic tracking-tighter uppercase">{genre}</span>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Empty State */}
            {!query && activeTab !== 'Categories' && (
                <div className="flex-1 flex flex-col items-center justify-center px-20 text-center opacity-20">
                    <Search size={64} strokeWidth={1} className="mb-4" />
                    <p className="text-[10px] font-black uppercase tracking-[0.3em]">Comece a pesquisar por títulos ou gêneros</p>
                </div>
            )}

            {/* Search results list */}
            {query && (
                <div className="px-8 flex flex-col gap-8">
                    {filteredResults.map((item, i) => (
                        <div
                            key={item.id}
                            className="flex gap-6 items-center animate-slide-up"
                            style={{ animationDelay: `${(i % 10) * 0.05}s` }}
                            onClick={() => navigate(`/mobile/details/${item.tmdb_id || item.id}`)}
                        >
                            <div className="w-[100px] aspect-square rounded-[24px] overflow-hidden flex-none border border-white/10 shadow-2xl active:scale-95 transition-all">
                                <img src={item.poster} className="w-full h-full object-cover" alt="" />
                            </div>
                            <div className="flex-1 flex flex-col gap-1 min-w-0">
                                <h3 className="text-[15px] font-black text-white truncate uppercase italic tracking-tighter leading-tight">{item.title}</h3>
                                <div className="flex items-center gap-2">
                                    <Star size={10} fill="#8A3FFC" className="text-[#8A3FFC]" />
                                    <span className="text-[10px] font-bold text-white/20 uppercase tracking-widest">{item.year || '2024'}</span>
                                </div>
                                <p className="text-[10px] text-white/40 font-bold uppercase truncate tracking-tight">{item.type === 'series' ? 'Série' : 'Filme'}</p>
                            </div>
                        </div>
                    ))}

                    {filteredResults.length === 0 && (
                        <div className="text-center py-20 opacity-20">
                            <p className="text-[10px] font-black uppercase tracking-[0.3em]">Nenhum resultado encontrado</p>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

export default MobileSearch;
