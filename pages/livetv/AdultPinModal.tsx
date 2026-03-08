import React, { memo, useState, useRef, useEffect, useCallback } from 'react';
import { Lock, X } from 'lucide-react';
import { playSelectSound, playNavigateSound } from '@/utils/soundEffects';
import { env } from '@/config/env';

interface AdultPinModalProps {
    onSuccess: () => void;
    onCancel: () => void;
}

/** PIN configurável via env VITE_ADULT_PIN */
function getAdultPin(): string {
    return env.adultPin;
}
const CORRECT_PIN = getAdultPin();
const PIN_LENGTH = 4;
const STORAGE_KEY = 'redx-adult-unlocked';

/** Verifica se adulto já foi desbloqueado nesta sessão */
export function isAdultUnlocked(): boolean {
    try {
        return sessionStorage.getItem(STORAGE_KEY) === '1';
    } catch {
        return false;
    }
}

/** Marca adulto como desbloqueado para a sessão */
export function setAdultUnlocked(): void {
    try {
        sessionStorage.setItem(STORAGE_KEY, '1');
    } catch {}
}

/** Verifica se um canal é adulto pela categoria */
export function isAdultChannel(category: string): boolean {
    if (!category) return false;
    const cat = category.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    return cat.includes('adulto') || cat.includes('adult') || cat.includes('+18') || cat.includes('xxx');
}

const AdultPinModal: React.FC<AdultPinModalProps> = ({ onSuccess, onCancel }) => {
    const [pin, setPin] = useState('');
    const [error, setError] = useState(false);
    const [shake, setShake] = useState(false);
    const inputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        const t = setTimeout(() => inputRef.current?.focus(), 100);
        return () => clearTimeout(t);
    }, []);

    const handleDigit = useCallback((digit: string) => {
        setError(false);
        setPin(prev => {
            const next = (prev + digit).slice(0, PIN_LENGTH);
            if (next.length === PIN_LENGTH) {
                if (next === CORRECT_PIN) {
                    playSelectSound();
                    setAdultUnlocked();
                    setTimeout(() => onSuccess(), 150);
                } else {
                    setError(true);
                    setShake(true);
                    setTimeout(() => { setShake(false); setPin(''); }, 600);
                }
            } else {
                playNavigateSound();
            }
            return next;
        });
    }, [onSuccess]);

    const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
        if (e.key === 'Escape' || e.key === 'Backspace') {
            if (pin.length > 0 && e.key === 'Backspace') {
                e.preventDefault();
                setPin(prev => prev.slice(0, -1));
                setError(false);
            } else {
                e.preventDefault();
                onCancel();
            }
            return;
        }
        if (/^[0-9]$/.test(e.key)) {
            e.preventDefault();
            handleDigit(e.key);
        }
    }, [pin, handleDigit, onCancel]);

    return (
        <div
            className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/80 backdrop-blur-xl"
            onKeyDown={handleKeyDown}
            tabIndex={-1}
            ref={el => el?.focus()}
        >
            <div
                className={`w-[380px] rounded-[28px] p-10 flex flex-col items-center gap-8 transition-transform ${shake ? 'animate-shake' : ''}`}
                style={{
                    background: 'linear-gradient(135deg, rgba(255,255,255,0.12) 0%, rgba(255,255,255,0.06) 100%)',
                    border: '1px solid rgba(255,255,255,0.1)',
                    boxShadow: '0 24px 80px rgba(0,0,0,0.6), 0 2px 0 rgba(255,255,255,0.06) inset, 0 -1px 0 rgba(0,0,0,0.3) inset',
                    backdropFilter: 'blur(40px)',
                    WebkitBackdropFilter: 'blur(40px)',
                }}
            >
                {/* Header */}
                <div className="flex flex-col items-center gap-4 w-full">
                    <div className="p-4 rounded-2xl bg-red-600/20 border border-red-500/30 shadow-[0_0_20px_rgba(229,9,20,0.2)]">
                        <Lock size={32} className="text-red-500" />
                    </div>
                    <div className="text-center">
                        <h2 className="text-2xl font-bold text-white tracking-tight">Conteúdo Restrito</h2>
                        <p className="text-[11px] font-medium tracking-[0.2em] uppercase text-white/30 mt-1">Digite o PIN de acesso</p>
                    </div>
                </div>

                {/* PIN dots */}
                <div className="flex items-center gap-4">
                    {Array.from({ length: PIN_LENGTH }).map((_, i) => (
                        <div
                            key={i}
                            className={`w-14 h-16 rounded-2xl flex items-center justify-center text-2xl font-bold transition-all duration-300 ${
                                i < pin.length
                                    ? error
                                        ? 'bg-red-500/10 border-red-500/40 text-red-400 shadow-[0_0_15px_rgba(239,68,68,0.2)]'
                                        : 'bg-white/10 border-white/20 text-white shadow-[0_0_15px_rgba(255,255,255,0.1)]'
                                    : 'bg-white/[0.04] border-white/10 text-white/10'
                            }`}
                            style={{ border: '1px solid' }}
                        >
                            {i < pin.length ? '●' : ''}
                        </div>
                    ))}
                </div>

                {/* Hidden input for keyboard capture */}
                <input
                    ref={inputRef}
                    type="tel"
                    maxLength={PIN_LENGTH}
                    className="sr-only"
                    value={pin}
                    onChange={(e) => {
                        const val = e.target.value.replace(/\D/g, '').slice(0, PIN_LENGTH);
                        setPin(val);
                        if (val.length === PIN_LENGTH) {
                            if (val === CORRECT_PIN) {
                                playSelectSound();
                                setAdultUnlocked();
                                setTimeout(() => onSuccess(), 150);
                            } else {
                                setError(true);
                                setShake(true);
                                setTimeout(() => { setShake(false); setPin(''); }, 600);
                            }
                        }
                    }}
                    onKeyDown={handleKeyDown}
                    autoComplete="off"
                />

                {/* Numpad for TV remote (visual) */}
                <div className="grid grid-cols-3 gap-3 w-full max-w-[280px]">
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9, null, 0, 'del'].map((key, i) => {
                        if (key === null) return <div key={i} />;
                        return (
                            <button
                                key={i}
                                tabIndex={0}
                                onClick={() => {
                                    if (key === 'del') {
                                        setPin(prev => prev.slice(0, -1));
                                        setError(false);
                                    } else {
                                        handleDigit(String(key));
                                    }
                                }}
                                className="h-14 rounded-2xl bg-white/[0.04] hover:bg-white/10 border border-white/10 text-white font-bold text-lg transition-all duration-200 active:scale-95 focus:outline-none focus:ring-2 focus:ring-white/20 focus:bg-white/10"
                            >
                                {key === 'del' ? (
                                    <span className="text-white/40">⌫</span>
                                ) : key}
                            </button>
                        );
                    })}
                </div>

                <div className="flex flex-col items-center gap-4 w-full">
                    {error && (
                        <p className="text-[12px] font-semibold text-red-400 animate-in fade-in slide-in-from-top-1">PIN Incorreto. Tente novamente.</p>
                    )}
                    
                    <button
                        onClick={onCancel}
                        className="text-[10px] font-bold uppercase tracking-[0.3em] text-white/20 hover:text-white/50 transition-colors duration-200"
                    >
                        Cancelar
                    </button>
                </div>
            </div>

            {/* Shake animation */}
            <style>{`
                @keyframes shake {
                    0%, 100% { transform: translateX(0); }
                    10%, 30%, 50%, 70%, 90% { transform: translateX(-6px); }
                    20%, 40%, 60%, 80% { transform: translateX(6px); }
                }
                .animate-shake { animation: shake 0.5s ease-in-out; }
            `}</style>
        </div>
    );
};

export default memo(AdultPinModal);
