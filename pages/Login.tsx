import React, { useState, useEffect } from 'react';
import { Mail, Lock, Eye, EyeOff, ArrowRight, Loader2 } from 'lucide-react';
import { useSpatialNav } from '../hooks/useSpatialNavigation';
import { useAuth } from '../contexts/AuthContext';
import AdminLoginModal from '../components/AdminLoginModal';
import { logger } from '../utils/logger';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const EMAIL_MAX_LENGTH = 254;
const PASSWORD_MAX_LENGTH = 128;

const Login: React.FC<{ onLogin: () => void; onAdminAccess?: () => void }> = ({ onLogin, onAdminAccess }) => {
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showAdminModal, setShowAdminModal] = useState(false);
  const { setPosition, focusToFirstRow } = useSpatialNav();

  const { signIn } = useAuth();
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // TV Box: sinalizar para __dispatchTVKey__ enviar setas ao window (como LiveTV/Details)
  useEffect(() => {
    (window as any).__loginActive = true;
    return () => { (window as any).__loginActive = false; };
  }, []);

  // TV Box: garantir foco inicial ao montar (Login é lazy, pode atrasar)
  useEffect(() => {
    const t = setTimeout(focusToFirstRow, 100);
    return () => clearTimeout(t);
  }, [focusToFirstRow]);

  const consumePostLoginRedirect = (): string | null => {
    try {
      const redirect = localStorage.getItem('redx_post_login_redirect');
      if (redirect) localStorage.removeItem('redx_post_login_redirect');
      return redirect;
    } catch {
      return null;
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    try {
      const trimmedEmail = email.trim();
      if (!trimmedEmail || !password) {
        setError("Preencha e-mail e senha");
        setIsLoading(false);
        return;
      }
      if (trimmedEmail.length > EMAIL_MAX_LENGTH || password.length > PASSWORD_MAX_LENGTH) {
        setError("E-mail ou senha muito longos");
        setIsLoading(false);
        return;
      }
      if (!EMAIL_REGEX.test(trimmedEmail)) {
        setError("Digite um e-mail válido");
        setIsLoading(false);
        return;
      }

      const { error } = await signIn(trimmedEmail, password);
      if (error) {
        setError("Falha ao entrar: " + error);
        setIsLoading(false);
      } else {
        setIsLoading(false);
        const redirect = consumePostLoginRedirect();
        // Prevenção contra falsos positivos string "null"/"undefined" no localStorage salvos em outras instâncias
        const isRedirectValid = redirect && redirect !== 'null' && redirect !== 'undefined' && redirect.trim() !== '';
        if (isRedirectValid) {
          window.location.href = redirect;
        } else {
          onLogin();
        }
      }
    } catch (err) {
      logger.error('Login erro de conexão:', err);
      setError("Erro de conexão");
      setIsLoading(false);
    }
  };

  return (
    <>
      <div className="fixed inset-0 flex items-center justify-center overflow-hidden font-sans">
      {/* Main glass card - Scale 0.65 (35% smaller for TV Box) */}
      <div className="relative z-10 w-full max-w-[440px] px-5 scale-[0.65]">
        <div
          className="rounded-[44px] p-10 flex flex-col gap-8 transition-all duration-500 bg-gradient-to-br from-purple-900/40 to-indigo-950/65 border-[1.5px] border-purple-400/30 shadow-[0_40px_120px_rgba(0,0,0,0.8),inset_0_1px_0_rgba(255,255,255,0.15)] backdrop-blur-[30px] saturate-150"
        >
          {/* Logo */}
          <div className="flex flex-col items-center gap-4 pt-2">
            <img src="/logored.png" alt="REDX" className="h-16 w-auto object-contain drop-shadow-[0_4px_30px_rgba(168,85,247,0.4)]" />
            <p className="text-[12px] font-bold tracking-[0.5em] uppercase text-white/40">
              Red X Experience
            </p>
          </div>

          {/* Error message */}
          {error && (
            <div
              className="rounded-2xl px-5 py-4 text-[12px] font-bold text-red-400 text-center uppercase tracking-widest border border-red-500/20 bg-red-500/10"
            >
              {error}
            </div>
          )}


          {/* Form */}
          <form onSubmit={handleSubmit} className="flex flex-col gap-6" autoComplete="on">

            <div className="flex flex-col gap-2">
              <label className="text-[10px] uppercase font-bold text-white/40 tracking-[0.3em] ml-2">
                Identidade
              </label>
              <div className="relative" data-nav-row="1">
                <Mail
                  size={18}
                  className="absolute left-5 top-1/2 -translate-y-1/2 text-white/20"
                />
                <input
                  type="email"
                  name="email"
                  inputMode="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value.slice(0, EMAIL_MAX_LENGTH))}
                  maxLength={EMAIL_MAX_LENGTH}
                  onFocus={() => setPosition(1, 0)}
                  onKeyDown={e => e.stopPropagation()}
                  placeholder="seuemail@redx.com"
                  className="w-full rounded-[22px] py-4.5 pl-14 pr-5 text-[13px] font-bold text-white placeholder-white/10 outline-none transition-all duration-300 focus:ring-2 focus:ring-purple-500/50 bg-white/5 border border-white/10"
                  data-nav-item
                  data-nav-col="0"
                />
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <label className="text-[10px] uppercase font-bold text-white/30 tracking-[0.3em] ml-2">
                Senha Privada
              </label>
              <div className="relative" data-nav-row="2">
                <Lock
                  size={18}
                  className="absolute left-5 top-1/2 -translate-y-1/2 text-white/20"
                />
                <input
                  type={showPassword ? "text" : "password"}
                  name="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value.slice(0, PASSWORD_MAX_LENGTH))}
                  maxLength={PASSWORD_MAX_LENGTH}
                  onFocus={() => setPosition(2, 0)}
                  onKeyDown={e => e.stopPropagation()}
                  placeholder="••••••••"
                  className="w-full rounded-[22px] py-4.5 pl-14 pr-14 text-[13px] font-bold text-white placeholder-white/10 outline-none transition-all duration-300 focus:ring-2 focus:ring-purple-500/50 bg-white/5 border border-white/10"
                  data-nav-item
                  data-nav-col="0"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  tabIndex={0}
                  data-nav-item
                  data-nav-col="1"
                  onFocus={() => { setPosition(2, 1); }}
                  className="absolute right-5 top-1/2 -translate-y-1/2 text-white/20 hover:text-white/60 focus:text-white/90 focus:outline-none transition-colors"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>


            <div data-nav-row="3">
              <button
                id="login-submit"
                type="submit"
                disabled={isLoading}
                tabIndex={0}
                onFocus={() => setPosition(3, 0)}
                className="relative w-full py-5 rounded-[22px] font-black text-[14px] tracking-[0.3em] flex items-center justify-center gap-3 transition-all duration-500 overflow-hidden group disabled:opacity-50 outline-none focus:ring-4 focus:ring-white/40 bg-gradient-to-br from-[#7C3AED] to-[#4C1D95] shadow-[0_10px_40px_rgba(124,58,237,0.4)] text-white"
                data-nav-item
                data-nav-col="0"
              >
                <span className="relative z-10 flex items-center gap-2">
                  {isLoading ? (
                    <Loader2 size={20} className="animate-spin" />
                  ) : (
                    <>
                      ENTRAR AGORA
                      <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform" />
                    </>
                  )}
                </span>
              </button>
            </div>
          </form>

          {/* Footer */}
          <div className="flex flex-col items-center gap-6 pt-2" data-nav-row="4">
            <div className="h-px w-full bg-gradient-to-r from-transparent via-white/10 to-transparent" />

            <div className="flex items-center gap-6">
              <button
                type="button"
                onClick={() => {
                  setShowAdminModal(true);
                  if (onAdminAccess) onAdminAccess();
                }}
                tabIndex={0}
                data-nav-item
                data-nav-col="1"
                onFocus={() => setPosition(4, 1)}
                className="text-[10px] text-white/20 hover:text-white/50 focus:text-white/80 outline-none focus:ring-2 focus:ring-white/30 rounded-md px-2 py-1 transition-all font-black uppercase tracking-[0.2em]"
              >
                ADMIN
              </button>
            </div>
          </div>
        </div>

        {/* Subtle bottom reflection */}
        <div
          className="mx-auto mt-10 w-[80%] h-12 rounded-full opacity-20 pointer-events-none bg-gradient-to-b from-purple-400/40 to-transparent blur-[30px]"
        />
      </div>

      {showAdminModal && (
        <AdminLoginModal
          onClose={() => setShowAdminModal(false)}
          onSuccess={() => {
            setShowAdminModal(false);
            window.location.href = '/admin';
          }}
        />
      )}
      </div>
    </>
  );
};

export default Login;
