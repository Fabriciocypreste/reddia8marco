import React from 'react';
import { GlassPanel } from '../../../components/GlassPanel';

interface SubscriptionTabProps {
    currentPlan: any;
    currentPlanId: string;
    setCurrentSubView: (view: string) => void;
    cardNumber: string;
    cardExpiry: string;
}

export const SubscriptionTab: React.FC<SubscriptionTabProps> = React.memo(({ currentPlan, currentPlanId, setCurrentSubView, cardNumber, cardExpiry }) => {
    return (
        <div className="space-y-4 sm:space-y-6 lg:space-y-8 animate-in fade-in slide-in-from-right-5 duration-500">
            <div className="space-y-1 sm:space-y-1.5">
                <h2 className="text-xl sm:text-2xl md:text-3xl lg:text-4xl font-black tracking-tighter">Assinatura</h2>
                <p className="text-[8px] sm:text-[9px] font-black uppercase tracking-[0.2em] sm:tracking-[0.3em] text-red-600">SEU PORTAL DE BENEFÍCIOS ILIMITADOS</p>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 lg:gap-6 items-stretch">
                <div className="lg:col-span-7 flex">
                    <GlassPanel className={`p-0! rounded-[1.4rem]! sm:rounded-[1.8rem]! lg:rounded-[2rem]! border flex-1 flex flex-col ${currentPlanId === 'premium' ? 'border-red-600/20' : 'border-white/10'} bg-black/40 shadow-3xl overflow-hidden`}>
                        <div className="p-4 sm:p-5 md:p-6 lg:p-8 space-y-4 sm:space-y-5 lg:space-y-6 flex-1 flex flex-col justify-between">
                            <div>
                                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 sm:gap-3">
                                    <div className="min-w-0 flex-1">
                                        <h3 className="text-lg sm:text-xl md:text-2xl font-black tracking-tighter mb-1 sm:mb-2">Plano {currentPlan?.name}</h3>
                                        <p className="text-xs sm:text-sm text-white/60 font-light leading-relaxed max-w-lg text-justify">Qualidade {currentPlan?.quality} e streaming em até {currentPlan?.screens}.</p>
                                    </div>
                                    <div className={`px-2.5 sm:px-3 py-0.5 sm:py-1 rounded-full text-[6px] sm:text-[7px] font-black uppercase tracking-widest shrink-0 ${currentPlanId === 'premium' ? 'bg-red-600 text-white' : 'bg-white/10 text-white/60'}`}>Ativo</div>
                                </div>
                                <div className="space-y-1.5 sm:space-y-2 mt-3 sm:mt-4">
                                    {currentPlan?.features?.map((feat: string, i: number) => (
                                        <div key={i} className="flex items-center gap-2 sm:gap-3 text-xs sm:text-sm font-medium text-white/90">
                                            <svg className={`w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 ${currentPlanId === 'premium' ? 'text-red-600' : 'text-blue-500'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="4" d="M5 13l4 4L19 7" /></svg>
                                            {feat}
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                        <div className="px-4 sm:px-5 md:px-6 lg:px-8 py-3 sm:py-4 lg:py-5 bg-white/5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 sm:gap-3 border-t border-white/5">
                            <div>
                                <p className="text-[7px] sm:text-[8px] font-black uppercase tracking-[0.12em] sm:tracking-[0.15em] text-white/30">PRÓXIMA FATURA</p>
                                <p className="text-sm sm:text-base lg:text-lg font-black">12 de Jan, 2025</p>
                            </div>
                            <button
                                onClick={() => setCurrentSubView('change-plan')}
                                className={`vision-btn px-4 sm:px-5 lg:px-6 py-2.5 sm:py-3 rounded-lg sm:rounded-xl font-black text-[8px] sm:text-[9px] uppercase tracking-[0.12em] sm:tracking-[0.15em] hover:text-white border shrink-0 ${currentPlanId === 'premium' ? 'text-red-500 border-red-600/10 hover:border-red-600/40' : 'text-blue-500 border-blue-600/10 hover:border-blue-600/40'}`}
                            >
                                ALTERAR PLANO
                            </button>
                        </div>
                    </GlassPanel>
                </div>
                <div className="lg:col-span-5 space-y-3 sm:space-y-4 lg:space-y-5 flex flex-col justify-between">
                    <GlassPanel onClick={() => setCurrentSubView('payment-method')} className="p-4! sm:p-5! lg:p-6! rounded-[1.2rem]! sm:rounded-[1.4rem]! lg:rounded-[1.6rem]! border border-white/5 bg-white/5 shadow-xl cursor-pointer hover:bg-white/10 transition-all group">
                        <div className="flex justify-between items-center mb-3 sm:mb-4">
                            <h4 className="text-[7px] sm:text-[8px] font-black uppercase tracking-[0.15em] sm:tracking-[0.2em] text-white/30">MÉTODO DE PAGAMENTO</h4>
                            <svg className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-white/10 group-hover:text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M9 5l7 7-7 7" /></svg>
                        </div>
                        <div className="flex items-center gap-3 sm:gap-4">
                            <div className="w-10 h-6 sm:w-11 sm:h-7 lg:w-12 lg:h-8 rounded-md sm:rounded-lg bg-white/5 border border-white/10 flex items-center justify-center font-black italic text-[10px] sm:text-xs tracking-tighter shrink-0">VISA</div>
                            <div className="min-w-0">
                                <p className="font-black text-sm sm:text-base tracking-widest truncate">{cardNumber.slice(-9)}</p>
                                <p className="text-[7px] sm:text-[8px] text-white/30 uppercase tracking-[0.12em] sm:tracking-[0.15em]">EXPIRA {cardExpiry}</p>
                            </div>
                        </div>
                    </GlassPanel>
                    <GlassPanel onClick={() => setCurrentSubView('redeem-code')} className="p-4! sm:p-5! lg:p-6! rounded-[1.2rem]! sm:rounded-[1.4rem]! lg:rounded-[1.6rem]! border border-white/5 bg-white/5 shadow-xl cursor-pointer hover:bg-white/10 transition-all group">
                        <div className="flex justify-between items-center mb-3 sm:mb-4">
                            <h4 className="text-[7px] sm:text-[8px] font-black uppercase tracking-[0.15em] sm:tracking-[0.2em] text-white/30">RESGATAR CÓDIGO</h4>
                            <svg className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-white/10 group-hover:text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M9 5l7 7-7 7" /></svg>
                        </div>
                        <button className="w-full py-2.5 sm:py-3 lg:py-3.5 rounded-lg sm:rounded-xl font-black text-[8px] sm:text-[9px] uppercase tracking-widest bg-white/10 group-hover:bg-white/20 transition-all text-white border border-white/5 shadow-lg">ADICIONAR CARTÃO PRESENTE</button>
                    </GlassPanel>
                </div>
            </div>
        </div>
    );
});

