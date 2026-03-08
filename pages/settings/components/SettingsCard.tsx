import React from 'react';
import { GlassPanel } from '../../../components/GlassPanel';
import { playSelectSound } from '../../../utils/soundEffects';

interface SettingsCardProps {
    title: string;
    description?: string;
    icon: React.ReactNode;
    badge?: string;
    onClick?: () => void;
    accent?: boolean;
}

export const SettingsCard: React.FC<SettingsCardProps> = ({ title, description, icon, badge, onClick, accent }) => (
    <GlassPanel
        className={`py-4! sm:py-5! lg:py-6! px-4! sm:px-6! lg:px-8! hover:bg-white/5 transition-all cursor-pointer group rounded-[1.6rem]! sm:rounded-[2rem]! lg:rounded-[2.5rem]! border ${accent ? 'border-red-600/30' : 'border-white/5'} flex items-center justify-between outline-none focus-within:ring-2 focus-within:ring-white/35`}
        onClick={() => { playSelectSound(); onClick?.(); }}
        tabIndex={0}
        onKeyDown={(e: React.KeyboardEvent) => { if (e.key === 'Enter') { e.preventDefault(); playSelectSound(); onClick?.(); } }}
    >
        <div className="flex items-center gap-3 sm:gap-4 lg:gap-6 min-w-0">
            <div className={`w-9 h-9 sm:w-10 sm:h-10 lg:w-12 lg:h-12 rounded-xl sm:rounded-2xl flex items-center justify-center shadow-xl shrink-0 ${accent ? 'bg-red-600 text-white' : 'bg-white/10 text-white/60 group-hover:text-white transition-colors'}`}>
                {icon}
            </div>
            <div className="min-w-0">
                <h5 className="text-sm sm:text-base lg:text-lg font-black tracking-tight flex items-center gap-2 sm:gap-3 flex-wrap">
                    <span className="truncate">{title}</span>
                    {badge && <span className="text-[7px] sm:text-[8px] font-black uppercase tracking-[0.15em] sm:tracking-[0.2em] text-red-500 bg-red-600/10 px-1.5 sm:px-2 py-0.5 rounded-md shrink-0">{badge}</span>}
                </h5>
                {description && <p className="text-[10px] sm:text-xs text-white/40 font-light leading-relaxed line-clamp-2">{description}</p>}
            </div>
        </div>
        <svg className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-white/10 group-hover:text-white transition-all transform group-hover:translate-x-1 shrink-0 ml-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M9 5l7 7-7 7" /></svg>
    </GlassPanel>
);

