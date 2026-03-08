import React, { useState } from 'react';
import { Plus, Settings, Bell, LogOut } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { getProfiles } from '../../services/profileService';
import { UserProfile } from '../../types';

const MobileProfiles: React.FC = () => {
    const navigate = useNavigate();
    const { user, markProfileSelected, signOut } = useAuth();

    const [profiles, setProfiles] = useState<UserProfile[]>([]);

    React.useEffect(() => {
        const load = async () => {
            if (user) {
                const data = await getProfiles(user.id);
                setProfiles(data);
            }
        };
        load();
    }, [user]);

    const handleProfileSelect = (profile: UserProfile) => {
        sessionStorage.setItem('redx-active-profile', JSON.stringify(profile));
        markProfileSelected();
        navigate('/mobile');
    };

    const handleLogout = async () => {
        await signOut();
        navigate('/');
    };

    return (
        <div className="flex flex-col min-h-screen bg-[#050505] animate-fade-in relative overflow-hidden">
            {/* Background glow */}
            <div className="fixed top-0 left-0 w-full h-full bg-[radial-gradient(circle_at_top_right,#1A0B2E_0%,#050505_100%)] pointer-events-none" />
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-[#8A3FFC]/5 rounded-full blur-[140px] pointer-events-none" />

            {/* Header */}
            <div className="relative z-10 px-10 pt-16 mb-16 flex justify-between items-center">
                <div className="flex flex-col gap-1">
                    <h1 className="text-4xl font-black text-white italic tracking-tighter uppercase leading-none drop-shadow-2xl">REDX</h1>
                    <p className="text-[10px] font-black text-[#8A3FFC] uppercase tracking-[0.4em]">Cinematic Evolution</p>
                </div>
                <button className="p-4 bg-white/5 rounded-2xl border border-white/5 text-white/40 active:scale-95 transition-all">
                    <Settings size={22} />
                </button>
            </div>

            <div className="relative z-10 px-12 text-center mb-16">
                <h2 className="text-3xl font-black text-white tracking-tight leading-tight uppercase italic drop-shadow-2xl">
                    Bem-vindo!<br />
                    <span className="text-white/20 not-italic text-sm tracking-widest font-bold">Quem está assistindo?</span>
                </h2>
            </div>

            <div className="relative z-10 px-10 grid grid-cols-2 gap-x-12 gap-y-12">
                {profiles.map((profile) => (
                    <div
                        key={profile.id}
                        className="flex flex-col items-center gap-6 group cursor-pointer"
                        onClick={() => handleProfileSelect(profile)}
                    >
                        <div className="relative">
                            <div className="absolute inset-0 bg-[#8A3FFC]/20 rounded-full blur-xl opacity-0 group-active:opacity-100 transition-opacity duration-500" />
                            <div className="relative w-32 h-32 rounded-full p-1 bg-gradient-to-tr from-transparent via-white/10 to-transparent group-active:via-[#8A3FFC] transition-all duration-500 shadow-2xl">
                                <div className="w-full h-full rounded-full overflow-hidden border-4 border-[#050505]">
                                    <img src={profile.avatar} className="w-full h-full object-cover grayscale-[20%] group-active:grayscale-0 transition-all duration-500" alt={profile.name} />
                                </div>
                            </div>
                            {/* Selection Marker */}
                            <div className="absolute -bottom-1 -right-1 w-6 h-6 bg-[#8A3FFC] rounded-full border-2 border-[#050505] opacity-0 group-active:opacity-100 transition-all" />
                        </div>

                        <div className="space-y-1 text-center">
                            <span className="text-sm font-black text-white/40 group-active:text-[#8A3FFC] transition-all duration-300 tracking-widest uppercase italic">
                                {profile.name}
                            </span>
                        </div>
                    </div>
                ))}

                <div className="flex flex-col items-center gap-6 group cursor-pointer">
                    <div className="w-32 h-32 rounded-full bg-white/5 border border-white/5 flex items-center justify-center group-active:bg-white/10 transition-all duration-300">
                        <Plus size={40} className="text-white/10 group-active:text-[#8A3FFC] transition-colors" />
                    </div>
                    <span className="text-[10px] font-black text-white/10 group-active:text-white/40 tracking-[0.3em] uppercase transition-colors">
                        Novo Perfil
                    </span>
                </div>
            </div>

            {/* Footer */}
            <div className="mt-auto relative z-10 px-10 pb-20 pt-10">
                <div className="bg-white/5 backdrop-blur-3xl rounded-[32px] p-2 flex border border-white/5">
                    <button className="flex-1 flex items-center justify-center gap-3 py-4 text-[10px] font-black text-white/20 hover:text-white transition-colors uppercase tracking-[0.3em] border-r border-white/5">
                        <Bell size={16} />
                        Updates
                    </button>
                    <button
                        onClick={handleLogout}
                        className="flex-1 flex items-center justify-center gap-3 py-4 text-[10px] font-black text-white/20 hover:text-[#8A3FFC] transition-colors uppercase tracking-[0.3em]"
                    >
                        <LogOut size={16} />
                        Sair
                    </button>
                </div>
            </div>
        </div>
    );
};

export default MobileProfiles;
