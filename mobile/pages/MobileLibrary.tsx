import React, { useState } from 'react';
import { Plus, Bookmark, Clock, Heart, Download, Info, Play, Trash2, ArrowRight } from 'lucide-react';

const MobileLibrary: React.FC = () => {
    const [activeTab, setActiveTab] = useState('Recently watched');

    const tabs = [
        { label: 'Recently watched', icon: Clock },
        { label: 'Favorites', icon: Heart },
        { label: 'Downloaded', icon: Download },
    ];

    const items = [
        { title: 'The Avengers', image: 'https://image.tmdb.org/t/p/w342/or06vSfvNkaGvI6p0pbiHuvSECC.jpg', progress: 'S1-E4', rating: '4.8' },
        { title: 'Moonlight', image: 'https://image.tmdb.org/t/p/w342/vX013R9Sxl9vGv5pY0mBf0I0A0n.jpg', progress: '', rating: '4.2' },
        { title: 'Dark', image: 'https://image.tmdb.org/t/p/w342/apbrVmU8Ps9m9ACxt9osgoI179L.jpg', progress: 'S3-E1', rating: '4.9' },
        { title: 'Interstellar', image: 'https://image.tmdb.org/t/p/w342/gEU2QniE6EwfVDxjvunQp2pGPbe.jpg', progress: '', rating: '4.7' },
        { title: 'Joker', image: 'https://image.tmdb.org/t/p/w342/udDclKVb9hp1C36rPZkNYjndas9.jpg', progress: '', rating: '4.5' },
        { title: 'Stranger Things', image: 'https://image.tmdb.org/t/p/w342/49WJfev0moxSIPoRbi9s9mN30M9.jpg', progress: 'S4-E8', rating: '4.8' },
    ];

    return (
        <div className="flex flex-col min-h-screen bg-[#0A0A0B] animate-cinematic pb-32">
            {/* Premium Header */}
            <div className="flex justify-between items-center px-10 pt-12 mb-10">
                <div>
                    <h1 className="text-3xl font-bold text-white tracking-tight">Library</h1>
                    <p className="text-[10px] font-black text-white/20 uppercase tracking-[0.4em] mt-1">Personal Collection</p>
                </div>
                <button className="p-4 bg-white/5 border border-white/5 rounded-2xl text-white/40 active:scale-90 transition-all">
                    <Plus size={24} />
                </button>
            </div>

            {/* Tabs - Modern Cinematic Style */}
            <div className="flex gap-4 overflow-x-auto px-10 mb-10 no-scrollbar">
                {tabs.map((tab) => {
                    const Icon = tab.icon;
                    const isActive = activeTab === tab.label;
                    return (
                        <button
                            key={tab.label}
                            onClick={() => setActiveTab(tab.label)}
                            className={`flex items-center gap-3 px-6 py-4 rounded-3xl text-[11px] font-black uppercase tracking-widest transition-all duration-500 whitespace-nowrap ${isActive
                                    ? 'bg-white text-black shadow-2xl scale-105'
                                    : 'bg-white/5 text-white/40 border border-white/5 hover:bg-white/10'
                                }`}
                        >
                            <Icon size={14} />
                            {tab.label}
                        </button>
                    );
                })}
            </div>

            {/* Library Grid - Avengers Inspired Grid */}
            <div className="grid grid-cols-2 gap-x-8 gap-y-12 px-10">
                {items.map((item, i) => (
                    <div key={i} className="flex flex-col gap-4 group animate-fade-in" style={{ animationDelay: `${i * 0.1}s` }}>
                        <div className="relative aspect-[3/4.2] rounded-[36px] overflow-hidden shadow-[0_20px_40px_rgba(0,0,0,0.5)] border border-white/5 group active:scale-95 transition-all duration-500">
                            <img src={item.image} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-1000" alt="" />

                            {/* Overlay with details */}
                            <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-transparent opacity-100 group-hover:opacity-100 transition-opacity" />

                            <div className="absolute bottom-5 left-0 right-0 px-6 flex justify-between items-end">
                                {item.progress ? (
                                    <div className="px-3 py-1 bg-[#E21221] rounded-lg text-[8px] font-black text-white uppercase shadow-lg">
                                        {item.progress}
                                    </div>
                                ) : (
                                    <div className="flex items-center gap-1">
                                        <Heart size={10} fill="#E21221" className="text-[#E21221]" />
                                        <span className="text-[10px] font-black text-white">{item.rating}</span>
                                    </div>
                                )}
                                <button className="w-10 h-10 bg-white/10 backdrop-blur-xl border border-white/20 rounded-xl flex items-center justify-center text-white scale-75 opacity-0 group-hover:opacity-100 group-hover:scale-100 transition-all">
                                    <Play size={16} fill="white" />
                                </button>
                            </div>
                        </div>
                        <div className="px-2">
                            <h4 className="text-sm font-bold text-white truncate tracking-tight">{item.title}</h4>
                            <p className="text-[10px] text-white/20 font-bold uppercase tracking-widest mt-1">2024 • Action</p>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};

export default MobileLibrary;
