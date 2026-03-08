import React, { useState, useEffect } from 'react';
import { Play, Plus, Info } from 'lucide-react';
import { Media } from '../../types';
import { fetchPopularBanners } from '../../services/tmdb';

const MobileHeroBanner: React.FC = () => {
    const [featured, setFeatured] = useState<Media | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const loadFeatured = async () => {
            try {
                const banners = await fetchPopularBanners(1);
                if (banners.length > 0) {
                    setFeatured(banners[0]);
                }
            } catch (error) {
                console.error('Error loading mobile banner:', error);
            } finally {
                setLoading(false);
            }
        };
        loadFeatured();
    }, []);

    if (loading || !featured) {
        return (
            <div className="w-full aspect-[9/12] bg-[#1F222A] animate-pulse rounded-b-[40px]" />
        );
    }

    return (
        <div className="relative w-full aspect-[9/12] overflow-hidden rounded-b-[40px] shadow-2xl">
            {/* Backdrop Image */}
            <img
                src={featured.backdrop || featured.poster}
                alt={featured.title}
                className="absolute inset-0 w-full h-full object-cover"
            />

            {/* Gradient Overlay */}
            <div className="absolute inset-0 bg-gradient-to-t from-[#181A20] via-[#181A20]/20 to-transparent" />

            {/* Content */}
            <div className="absolute bottom-8 left-0 right-0 px-6 flex flex-col items-center text-center">
                <h1 className="text-3xl font-bold text-white mb-2 drop-shadow-lg">
                    {featured.title}
                </h1>

                <div className="flex items-center gap-2 mb-6 text-sm font-medium text-[#EFEFEF]">
                    <span>{featured.year}</span>
                    <span className="w-1 h-1 rounded-full bg-[#EFEFEF]" />
                    <span>{featured.genre?.[0]}</span>
                    <span className="w-1 h-1 rounded-full bg-[#EFEFEF]" />
                    <span className="px-1.5 py-0.5 rounded border border-[#EFEFEF] text-[10px]">
                        {featured.rating}
                    </span>
                </div>

                <div className="flex items-center gap-4 w-full">
                    <button className="flex-1 bg-[#E21221] text-white py-3 px-6 rounded-full font-bold flex items-center justify-center gap-2 active:scale-95 transition-transform shadow-lg shadow-[#E21221]/30">
                        <Play size={20} fill="white" />
                        Assistir
                    </button>
                    <button className="bg-white/10 backdrop-blur-md text-white p-3 rounded-full active:scale-95 transition-transform border border-white/10">
                        <Plus size={24} />
                    </button>
                    <button className="bg-white/10 backdrop-blur-md text-white p-3 rounded-full active:scale-95 transition-transform border border-white/10">
                        <Info size={24} />
                    </button>
                </div>
            </div>
        </div>
    );
};

export default MobileHeroBanner;
