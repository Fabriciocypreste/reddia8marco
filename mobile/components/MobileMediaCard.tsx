import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Media } from '../../types';
import { Star, Play } from 'lucide-react';

interface MobileMediaCardProps {
    media: Media;
    variant?: 'grid' | 'row' | 'featured';
}

const MobileMediaCard: React.FC<MobileMediaCardProps> = ({ media, variant = 'row' }) => {
    const navigate = useNavigate();

    const handleClick = () => {
        navigate(`/mobile/details/${media.id}`);
    };

    return (
        <div
            onClick={handleClick}
            className={`relative group cursor-pointer active:scale-95 transition-all duration-500 ${variant === 'row' ? 'flex-none w-[150px]' : 'w-full'
                }`}
        >
            <div className="relative aspect-[2/3] rounded-[32px] overflow-hidden shadow-2xl border border-white/5 bg-[#1A1A1E]">
                <img
                    src={media.poster}
                    alt={media.title}
                    className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-1000"
                    loading="lazy"
                />

                {/* Cinematic Overlays */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-100 group-hover:opacity-40 transition-opacity" />

                {/* Rating Badge - Top Right */}
                <div className="absolute top-4 right-4 bg-black/40 backdrop-blur-md px-2 py-1 rounded-xl flex items-center gap-1 border border-white/10">
                    <Star size={10} fill="#E21221" className="text-[#E21221]" />
                    <span className="text-[10px] font-black text-white">{media.rating}</span>
                </div>

                {/* Hover/Active Play Button */}
                <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                    <div className="w-12 h-12 bg-[#E21221] rounded-full flex items-center justify-center shadow-[0_0_20px_rgba(226,18,33,0.5)]">
                        <Play size={20} fill="white" className="ml-1" />
                    </div>
                </div>
            </div>

            {/* Info labels if needed (some references show below, some don't) */}
            <div className="mt-3 px-2">
                <h3 className="text-[12px] font-bold text-white truncate group-hover:text-[#E21221] transition-colors">
                    {media.title}
                </h3>
                <div className="flex items-center gap-2 mt-1">
                    <span className="text-[9px] font-bold text-white/20 uppercase tracking-widest">{media.year}</span>
                    <span className="w-1 h-1 rounded-full bg-white/10" />
                    <span className="text-[9px] font-bold text-white/20 uppercase tracking-widest truncate max-w-[60px]">Action</span>
                </div>
            </div>
        </div>
    );
};

export default MobileMediaCard;
