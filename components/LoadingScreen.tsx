import React from 'react';

export const LoadingScreen = ({ text = 'Carregando...' }: { text?: string }) => {
    const isTV = typeof document !== 'undefined' && (
        document.documentElement.classList.contains('tv-box-mode') ||
        document.documentElement.classList.contains('tv-box') ||
        typeof (window as any).Capacitor !== 'undefined'
    );

    return (
        <div className="fixed inset-0 z-9999 flex items-center justify-center" style={{
          background: 'radial-gradient(circle at 60% 40%, rgba(247, 37, 133, 0.25), transparent 40%), linear-gradient(135deg, #0f051d, #1a0833, #2d0b4f, #3a0ca3, #0f051d)',
        }}>
            <div className="flex flex-col items-center gap-5">
                <img src="/logored.png" alt="Redflix" className="h-12 w-auto object-contain opacity-90" />
                <div className="relative">
                    {isTV ? (
                        <div className="w-20 h-20 rounded-full bg-white/10" />
                    ) : (
                        <svg className="w-20 h-20 animate-spin-slow" viewBox="0 0 80 80">
                            <circle cx="40" cy="40" r="36" fill="none" stroke="rgba(168,85,247,0.15)" strokeWidth="2" />
                            <circle cx="40" cy="40" r="36" fill="none" stroke="#A855F7" strokeWidth="2.5" strokeLinecap="round" strokeDasharray="60 170" />
                        </svg>
                    )}
                </div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.4em] text-white/25">{text}</p>
            </div>
        </div>
    );
};
