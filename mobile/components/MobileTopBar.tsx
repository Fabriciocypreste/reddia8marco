import React from 'react';
import { Menu, Search, Bell } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

interface MobileTopBarProps {
    onMenuClick: () => void;
}

const MobileTopBar: React.FC<MobileTopBarProps> = ({ onMenuClick }) => {
    const navigate = useNavigate();

    return (
        <header className="fixed top-0 left-0 right-0 z-[100] px-8 py-6 flex justify-between items-center backdrop-blur-3xl bg-[#050505]/60 border-b border-white/5">
            <div className="flex items-center gap-6">
                <button
                    onClick={onMenuClick}
                    className="w-12 h-12 flex items-center justify-center bg-white/5 border border-white/10 rounded-2xl text-white active:scale-90 transition-all"
                >
                    <Menu size={24} />
                </button>
                <div
                    onClick={() => navigate('/mobile')}
                    className="flex flex-col gap-0.5 cursor-pointer"
                >
                    <h1 className="text-xl font-black text-white italic tracking-tighter uppercase leading-none">REDX</h1>
                    <span className="text-[8px] font-black text-[#8A3FFC] uppercase tracking-[0.4em]">VISION</span>
                </div>
            </div>

            <div className="flex items-center gap-4">
                <button
                    onClick={() => navigate('/mobile/search')}
                    className="w-12 h-12 flex items-center justify-center bg-white/5 border border-white/10 rounded-2xl text-white/60 active:scale-95 transition-all"
                >
                    <Search size={22} />
                </button>
                <div className="relative">
                    <button
                        className="w-12 h-12 flex items-center justify-center bg-white/5 border border-white/10 rounded-2xl text-white/60 active:scale-95 transition-all"
                    >
                        <Bell size={22} />
                    </button>
                    <div className="absolute top-3 right-3 w-2 h-2 bg-[#8A3FFC] rounded-full border-2 border-[#050505] shadow-[0_0_10px_rgba(138,63,252,0.5)]" />
                </div>
            </div>
        </header>
    );
};

export default MobileTopBar;
