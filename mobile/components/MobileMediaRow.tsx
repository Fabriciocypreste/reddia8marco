import React from 'react';
import MobileMediaCard from './MobileMediaCard';
import { Media } from '../../types';
import { ChevronRight } from 'lucide-react';

interface MobileMediaRowProps {
    title: string;
    items: Media[];
    onSeeAll?: () => void;
    variant?: 'normal' | 'large';
}

const MobileMediaRow: React.FC<MobileMediaRowProps> = ({ title, items, onSeeAll, variant = 'normal' }) => {
    if (!items || items.length === 0) return null;

    return (
        <div className="mb-12">
            <div className="flex justify-between items-end px-8 mb-8">
                <div>
                    <h2 className="text-sm font-black text-white/20 uppercase tracking-[0.3em] mb-2">{title}</h2>
                    <h3 className="text-2xl font-black text-white tracking-tighter">Recommended for you</h3>
                </div>
                <button
                    onClick={onSeeAll}
                    className="p-3 bg-white/5 rounded-2xl text-white/40 active:text-[#E21221] transition-colors"
                >
                    <ChevronRight size={20} />
                </button>
            </div>

            <div className="flex gap-6 overflow-x-auto px-8 pb-4 no-scrollbar scroll-smooth">
                {items.map((item) => (
                    <MobileMediaCard key={item.id} media={item} variant="row" />
                ))}
                {/* Cinematic end spacer */}
                <div className="w-10 flex-none opacity-0">.</div>
            </div>
        </div>
    );
};

export default MobileMediaRow;
