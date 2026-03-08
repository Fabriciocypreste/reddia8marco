import React from 'react';
import { GlassPanel } from '../../../components/GlassPanel';
import { Device } from '../../../services/supabaseService';

interface DevicesTabProps {
    devices: Device[];
    currentPlan: any;
    handleAddDevice: () => void;
    handleRemoveDevice: (id: string) => void;
}

export const DevicesTab: React.FC<DevicesTabProps> = React.memo(({ devices, currentPlan, handleAddDevice, handleRemoveDevice }) => {
    return (
        <div className="space-y-4 sm:space-y-6 lg:space-y-8 animate-in fade-in slide-in-from-right-5 duration-500">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-4">
                <div className="space-y-1 sm:space-y-2">
                    <h2 className="text-xl sm:text-2xl md:text-3xl lg:text-4xl xl:text-5xl font-black tracking-tighter">Aparelhos</h2>
                    <p className="text-[7px] sm:text-[8px] font-black uppercase tracking-[0.2em] sm:tracking-[0.35em] text-white/30">
                        LIMITE ATUAL: {devices.length} DE {currentPlan?.device_limit} ({currentPlan?.name})
                    </p>
                </div>
                <button
                    onClick={handleAddDevice}
                    disabled={devices.length >= (currentPlan?.device_limit || 0)}
                    className={`vision-btn px-4 sm:px-5 lg:px-6 py-2 sm:py-2.5 lg:py-3 rounded-lg sm:rounded-xl font-black text-[7px] sm:text-[8px] uppercase tracking-widest flex items-center gap-1.5 sm:gap-2 group shadow-xl transition-all shrink-0 ${devices.length >= (currentPlan?.device_limit || 0) ? 'opacity-20 cursor-not-allowed' : 'text-violet-400 hover:text-white border border-violet-600/20'}`}
                >
                    <div className={`w-4 h-4 sm:w-5 sm:h-5 rounded-full flex items-center justify-center text-white transition-all shrink-0 ${devices.length >= (currentPlan?.device_limit || 0) ? 'bg-zinc-700' : 'bg-violet-600 group-hover:scale-105'}`}>
                        <svg className="w-2 h-2 sm:w-2.5 sm:h-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="4" d="M12 4v16m8-8H4" /></svg>
                    </div>
                    Vincular Aparelho
                </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 lg:gap-6">
                {devices.map((device) => (
                    <GlassPanel key={device.id} className={`p-4! sm:p-5! md:p-6! lg:p-7! rounded-[1.4rem]! sm:rounded-[1.6rem]! lg:rounded-[2rem]! border ${device.is_current_session ? 'border-violet-600/40 shadow-[0_0_40px_rgba(139,92,246,0.15)]' : 'border-white/5'} flex flex-col gap-3 sm:gap-4 lg:gap-5 group hover:border-white/20 transition-all animate-in zoom-in-95 duration-500`}>
                        <div className="flex items-center justify-between">
                            <div className={`w-8 h-8 sm:w-9 sm:h-9 lg:w-12 lg:h-12 rounded-lg sm:rounded-xl lg:rounded-2xl flex items-center justify-center shrink-0 ${device.is_current_session ? 'bg-violet-600 text-white shadow-lg' : 'bg-white/5 text-white/30 group-hover:text-white transition-colors'}`}>
                                <svg className="w-4 h-4 sm:w-5 sm:h-5 lg:w-6 lg:h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d={device.icon} /></svg>
                            </div>
                            {device.is_current_session && <span className="text-[6px] sm:text-[7px] font-black uppercase tracking-[0.2em] sm:tracking-[0.3em] text-violet-400 animate-pulse">SESSION_LIVE</span>}
                        </div>
                        <div>
                            <h5 className="text-base sm:text-lg lg:text-xl font-black tracking-tight">{device.name}</h5>
                            <p className="text-[8px] sm:text-[9px] font-black uppercase tracking-widest text-white/15">{device.type}</p>
                            <p className={`mt-2 sm:mt-3 lg:mt-4 text-[10px] sm:text-xs ${device.is_current_session ? 'text-violet-400 font-bold' : 'text-white/30 font-light'}`}>
                                {device.is_current_session ? 'Ativo agora' : new Date(device.last_active).toLocaleDateString()}
                            </p>
                        </div>
                        {!device.is_current_session && (
                            <button
                                onClick={() => handleRemoveDevice(device.id)}
                                className="vision-btn py-2 sm:py-2.5 rounded-md sm:rounded-lg font-black text-[7px] sm:text-[8px] uppercase tracking-widest text-white/15 hover:text-violet-500 transition-colors"
                            >
                                Encerrar Sessão
                            </button>
                        )}
                    </GlassPanel>
                ))}
            </div>
        </div>
    );
});


