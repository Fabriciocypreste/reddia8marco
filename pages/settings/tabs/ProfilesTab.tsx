import React from 'react';
import { SettingsCard } from '../components/SettingsCard';
import { UserProfileDB } from '../../../services/supabaseService';

interface ProfilesTabProps {
    profiles: UserProfileDB[];
    setCurrentSubView: (view: string) => void;
    prepareAddProfile: () => void;
}

export const ProfilesTab: React.FC<ProfilesTabProps> = React.memo(({ profiles, setCurrentSubView, prepareAddProfile }) => {
    return (
        <div className="space-y-6 sm:space-y-8 lg:space-y-10 animate-in fade-in slide-in-from-right-5 duration-500">
            <div className="space-y-2 sm:space-y-3 md:space-y-4 pt-6 sm:pt-10 md:pt-14 lg:pt-20">
                <h2 className="text-xl sm:text-2xl md:text-3xl lg:text-5xl font-black tracking-tighter">Perfis</h2>
                <p className="text-[9px] sm:text-[10px] font-black uppercase tracking-[0.3em] sm:tracking-[0.5em] text-red-600/60">Controle parental e permissões</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6 lg:gap-8">
                <SettingsCard
                    onClick={() => setCurrentSubView('parental-control')}
                    title="Ajustar o controle parental"
                    description="Definir limites de classificação etária, bloquear títulos"
                    icon={<svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>}
                />
                <SettingsCard
                    onClick={prepareAddProfile}
                    title="Adicionar novo perfil"
                    description="Criar uma nova identidade no ecossistema RED X"
                    icon={<svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" /></svg>}
                />
            </div>

            <div className="space-y-4 sm:space-y-6 lg:space-y-8">
                <h4 className="text-[9px] sm:text-[10px] font-black uppercase tracking-[0.3em] sm:tracking-[0.4em] text-white/20 border-b border-white/5 pb-3 sm:pb-4">Perfis configurados</h4>

                <div className="space-y-3 sm:space-y-4">
                    {profiles.map((prof, i) => (
                        <SettingsCard
                            key={i}
                            title={prof.name}
                            badge={prof.is_kids ? 'Kids Safe' : 'Seu Perfil'}
                            icon={
                                <div className={`w-full h-full rounded-2xl overflow-hidden shadow-2xl flex items-center justify-center text-white font-black ${(prof as any).avatar_color || 'bg-blue-600'}`}>
                                    {prof.name[0]}
                                </div>
                            }
                        />
                    ))}
                </div>

                <button
                    onClick={prepareAddProfile}
                    className="w-full vision-btn py-6 sm:py-8 lg:py-10 rounded-[1.8rem] sm:rounded-[2rem] lg:rounded-[2.5rem] font-black text-[10px] sm:text-[11px] uppercase tracking-[0.4em] sm:tracking-[0.6em] text-white/30 hover:text-white hover:bg-white/10 border-dashed border-2 border-white/10 transition-all flex items-center justify-center gap-4 sm:gap-6 group"
                >
                    <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full border border-white/20 flex items-center justify-center group-hover:scale-110 group-hover:bg-white group-hover:text-black transition-all shrink-0">
                        <svg className="w-3.5 h-3.5 sm:w-4 sm:h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M12 4v16m8-8H4" /></svg>
                    </div>
                    Adicionar perfil
                </button>
                <p className="text-center text-[8px] sm:text-[9px] font-black uppercase tracking-[0.3em] sm:tracking-[0.5em] text-white/10">Controle total sobre o ecossistema familiar RED X.</p>
            </div>
        </div>
    );
});

