import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    X, Home, Film, Tv, Baby, Trophy,
    List, Download, Settings, LogOut, ChevronRight
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';

interface MobileDrawerProps {
    isOpen: boolean;
    onClose: () => void;
    userProfile?: any;
}

const MobileDrawer: React.FC<MobileDrawerProps> = ({ isOpen, onClose, userProfile }) => {
    const navigate = useNavigate();

    const menuItems = [
        { icon: Home, label: 'Início', path: '/mobile' },
        { icon: Film, label: 'Filmes', path: '/mobile/explore' },
        { icon: Tv, label: 'Séries', path: '/mobile/explore' },
        { icon: Tv, label: 'Canais TV', path: '/mobile/livetv' },
        { icon: Baby, label: 'Kids', path: '/mobile/explore' },
        { icon: Trophy, label: 'Futebol', path: '/mobile/explore' },
        { type: 'divider' },
        { icon: List, label: 'Minha Lista', path: '/mobile/mylist' },
        { icon: Download, label: 'Downloads', path: '/mobile/mylist' },
        { type: 'divider' },
        { icon: Settings, label: 'Configurações', path: '/mobile/profile' },
    ];

    const handleNavigate = (path: string) => {
        navigate(path);
        onClose();
    };

    return (
        <AnimatePresence>
            {isOpen && (
                <>
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={onClose}
                        className="fixed inset-0 bg-black/40 z-[100] backdrop-blur-md"
                    />
                    <motion.div
                        initial={{ x: '-100%' }}
                        animate={{ x: 0 }}
                        exit={{ x: '-100%' }}
                        transition={{ type: 'spring', damping: 25, stiffness: 200 }}
                        className="fixed top-0 left-0 bottom-0 w-[80%] max-w-[320px] bg-[#050505]/90 z-[101] flex flex-col shadow-2xl border-r border-white/10 backdrop-blur-2xl"
                    >
                        {/* Header / Profile Section */}
                        <div className="p-8 pt-16 border-b border-white/5 bg-gradient-to-br from-[#8A3FFC]/10 to-transparent">
                            <div className="flex justify-between items-start mb-8">
                                <div className="w-16 h-16 rounded-3xl overflow-hidden border-2 border-[#8A3FFC] shadow-[0_0_20px_rgba(138,63,252,0.3)]">
                                    <img
                                        src={userProfile?.avatar || 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?q=80&w=200&auto=format&fit=crop'}
                                        className="w-full h-full object-cover"
                                        alt="Profile"
                                    />
                                </div>
                                <button onClick={onClose} className="p-3 bg-white/5 rounded-2xl border border-white/10 text-white/40">
                                    <X size={24} />
                                </button>
                            </div>
                            <div>
                                <h3 className="text-xl font-black text-white italic tracking-tighter uppercase">
                                    {userProfile?.name || 'REDX USER'}
                                </h3>
                                <p className="text-[#8E8E93] text-[10px] font-black uppercase tracking-[0.3em] mt-1">Premium Member</p>
                            </div>
                        </div>

                        {/* Menu Items */}
                        <div className="flex-1 overflow-y-auto p-6 space-y-2 no-scrollbar">
                            {menuItems.map((item, index) => {
                                if (item.type === 'divider') {
                                    return <div key={index} className="h-[1px] bg-white/5 my-4 mx-2" />;
                                }
                                const Icon = item.icon!;
                                return (
                                    <button
                                        key={index}
                                        onClick={() => handleNavigate(item.path!)}
                                        className="w-full flex items-center justify-between p-4 rounded-2xl hover:bg-white/5 text-[#8E8E93] hover:text-white active:scale-95 transition-all group"
                                    >
                                        <div className="flex items-center gap-5">
                                            <Icon size={22} className="group-hover:text-[#8A3FFC] transition-colors" />
                                            <span className="font-bold text-sm tracking-tight">{item.label}</span>
                                        </div>
                                        <ChevronRight size={16} className="text-white/10 group-hover:text-white/40" />
                                    </button>
                                );
                            })}
                        </div>

                        {/* Footer */}
                        <div className="p-8 border-t border-white/5 bg-black/40">
                            <button
                                onClick={() => {
                                    onClose();
                                    navigate('/mobile/profiles');
                                }}
                                className="w-full flex items-center gap-5 p-4 rounded-2xl text-[#FF4D4D] hover:bg-[#FF4D4D]/10 transition-colors"
                            >
                                <LogOut size={22} />
                                <span className="font-bold text-sm">Sair da Conta</span>
                            </button>
                            <p className="text-center text-[8px] font-black text-white/10 uppercase tracking-[0.4em] mt-6">
                                RedX Mobile v2.0.0
                            </p>
                        </div>
                    </motion.div>
                </>
            )}
        </AnimatePresence>
    );
};

export default MobileDrawer;
