import React from 'react';
import { GlassPanel } from '../../../components/GlassPanel';
import { UserSettings, Plan, Device } from '../../../services/supabaseService';

interface OverviewTabProps {
    userSettings: UserSettings | null;
    currentPlanId: string;
    currentPlan: any;
    devices: Device[];
    cardNumber: string;
}

export const OverviewTab: React.FC<OverviewTabProps> = React.memo(({ userSettings, currentPlanId, currentPlan, devices, cardNumber }) => {
    return (
        <div className="mx-auto w-full max-w-[70rem] space-y-4 sm:space-y-5 md:space-y-6 lg:space-y-7 animate-in fade-in slide-in-from-right-5 duration-500">
            <div className="space-y-1.5 sm:space-y-2 md:space-y-2.5">
                <h2 className="text-xl sm:text-2xl md:text-3xl lg:text-5xl font-black tracking-tight">Visão geral</h2>
                <p className="text-[8px] sm:text-[9px] font-black uppercase tracking-[0.25em] sm:tracking-[0.35em] text-violet-300/55">Sua central de controle RED X</p>
            </div>
            <GlassPanel className="relative overflow-hidden p-4! sm:p-5! md:p-6! lg:p-7! rounded-[1.6rem]! sm:rounded-[1.8rem]! md:rounded-[2rem]! lg:rounded-[2.2rem]! border border-white/12 bg-white/[0.05] shadow-[0_20px_50px_rgba(0,0,0,0.36)]">
                <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_15%_10%,rgba(196,164,255,0.18),transparent_46%),radial-gradient(circle_at_90%_85%,rgba(109,40,217,0.16),transparent_40%)]" />

                <div className="relative space-y-4 sm:space-y-5 md:space-y-7 lg:space-y-8">
                    <div className="flex flex-col sm:flex-row items-center gap-4 sm:gap-5 md:gap-6 lg:gap-7 border-b border-white/10 pb-4 sm:pb-5 md:pb-7 lg:pb-8">
                        <div className="w-9 h-9 sm:w-10 sm:h-10 md:w-11 md:h-11 lg:w-12 lg:h-12 rounded-[0.6rem] sm:rounded-[0.8rem] bg-[linear-gradient(145deg,rgba(99,102,241,0.92),rgba(76,29,149,0.9))] flex items-center justify-center text-lg sm:text-xl md:text-2xl font-black shadow-[0_18px_30px_rgba(46,16,101,0.35)] text-white shrink-0">
                            {userSettings?.name ? userSettings.name[0] : 'F'}
                        </div>
                        <div className="flex-1 min-w-0 text-center sm:text-left space-y-1.5 sm:space-y-2">
                            <h3 className="text-lg sm:text-xl md:text-2xl lg:text-3xl font-black tracking-tight truncate">{userSettings?.name || 'Carregando...'}</h3>
                            <p className="text-white/45 font-light text-xs sm:text-sm md:text-base truncate">{userSettings?.email || '...'}</p>
                            <div className="flex flex-wrap justify-center md:justify-start gap-2.5 pt-1">
                                <span className={`text-[8px] font-black uppercase tracking-[0.18em] px-3 py-1 rounded-full border ${currentPlanId === 'premium' ? 'text-red-400 bg-red-600/10 border-red-500/30' : 'text-blue-400 bg-blue-600/10 border-blue-500/30'}`}>
                                Membro {currentPlan?.name}
                            </span>
                                <span className="text-[8px] font-black uppercase tracking-[0.18em] text-white/35 bg-white/5 px-3 py-1 rounded-full border border-white/10">Ativo há 2 anos</span>
                            </div>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4 md:gap-5 text-center sm:text-left">
                        <div className="space-y-2 sm:space-y-3 rounded-xl sm:rounded-2xl border border-white/10 bg-white/[0.03] p-3 sm:p-4 md:p-5 backdrop-blur-xl">
                            <p className="text-[8px] sm:text-[9px] font-black uppercase tracking-[0.2em] sm:tracking-[0.28em] text-white/25">Planos & Pagamentos</p>
                            <div className="space-y-1 sm:space-y-1.5">
                                <p className="font-bold text-sm sm:text-base md:text-lg">{currentPlan?.name}</p>
                                <p className="text-[10px] sm:text-[11px] text-white/45">Próxima fatura: 12 de Jan, 2025</p>
                                <p className="text-[10px] sm:text-[11px] text-white/45">Cartão •••• {cardNumber.slice(-4)}</p>
                            </div>
                        </div>

                        <div className="space-y-2 sm:space-y-3 rounded-xl sm:rounded-2xl border border-white/10 bg-white/[0.03] p-3 sm:p-4 md:p-5 backdrop-blur-xl">
                            <p className="text-[8px] sm:text-[9px] font-black uppercase tracking-[0.2em] sm:tracking-[0.28em] text-white/25">Aparelhos Ligados</p>
                            <div className="space-y-1 sm:space-y-1.5">
                                <p className="font-bold text-sm sm:text-base md:text-lg">{devices.length} de {currentPlan?.device_limit || 3} Dispositivos</p>
                                <p className="text-[10px] sm:text-[11px] text-white/45">Vision Pro (Ativo)</p>
                                <p className="text-[10px] sm:text-[11px] text-white/45">{devices.length > 1 ? `e outros ${devices.length - 1}` : 'Nenhum outro'}</p>
                            </div>
                        </div>

                        <div className="space-y-2 sm:space-y-3 rounded-xl sm:rounded-2xl border border-white/10 bg-white/[0.03] p-3 sm:p-4 md:p-5 backdrop-blur-xl sm:col-span-2 lg:col-span-1">
                            <p className="text-[8px] sm:text-[9px] font-black uppercase tracking-[0.2em] sm:tracking-[0.28em] text-white/25">Preferências</p>
                            <div className="space-y-1 sm:space-y-1.5">
                                <p className="font-bold text-sm sm:text-base md:text-lg">Português (Brasil)</p>
                                <p className="text-[10px] sm:text-[11px] text-white/45">Legendas: Ativadas</p>
                                <p className="text-[10px] sm:text-[11px] text-white/45">Qualidade: {currentPlan?.quality}</p>
                            </div>
                        </div>
                    </div>
                </div>
            </GlassPanel>
        </div>
    );
});

