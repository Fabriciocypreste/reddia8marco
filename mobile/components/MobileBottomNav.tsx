import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Home, PlayCircle, Search, Download, User } from 'lucide-react';

const MobileBottomNav: React.FC = () => {
    const navigate = useNavigate();
    const location = useLocation();

    const tabs = [
        { id: 'Home', icon: Home, path: '/mobile' },
        { id: 'Live', icon: PlayCircle, path: '/mobile/livetv' },
        { id: 'Search', icon: Search, path: '/mobile/search' },
        { id: 'Downloads', icon: Download, path: '/mobile/mylist' },
        { id: 'Profile', icon: User, path: '/mobile/profiles' },
    ];

    return (
        <div className="fixed bottom-0 left-0 right-0 z-50 px-8 pb-10 pt-4 bg-[#050505]/90 backdrop-blur-xl border-t border-white/5">
            <div className="flex justify-between items-center px-4">
                {tabs.map((tab) => {
                    const Icon = tab.icon;
                    const isActive = location.pathname === tab.path || (tab.path === '/mobile' && location.pathname === '/mobile/');
                    return (
                        <button
                            key={tab.id}
                            onClick={() => navigate(tab.path)}
                            className={`flex flex-col items-center gap-1.5 transition-all duration-300 ${isActive ? 'text-white' : 'text-[#8E8E93]'
                                }`}
                        >
                            <div className={`p-1 transition-all ${isActive ? 'scale-110' : 'scale-100'}`}>
                                <Icon size={24} strokeWidth={isActive ? 2.5 : 2} />
                            </div>
                            <span className="text-[10px] font-bold tracking-tight uppercase opacity-80">
                                {tab.id}
                            </span>
                        </button>
                    );
                })}
            </div>

            {/* Minimalist iPhone-style home indicator spacer */}
            <div className="mt-6 flex justify-center">
                <div className="w-32 h-1 bg-white/20 rounded-full" />
            </div>
        </div>
    );
};

export default MobileBottomNav;
