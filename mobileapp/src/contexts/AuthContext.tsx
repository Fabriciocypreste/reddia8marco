import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { supabase } from '../services/supabaseService';
import { logger } from '../utils/logger';
import { checkLoginRateLimit, formatRateLimitMessage } from '../utils/rateLimiter';
import { addTrustKey, removeTrustKey } from '../utils/securityGate';
import type { User, Session } from '@supabase/supabase-js';
import { hasActiveTrialSession, clearTrialSession } from '../hooks/useTrialSession';

interface AuthContextType {
  user: User | null;
  session: Session | null;
  isAdmin: boolean;
  isProfileSelected: boolean;
  isTrial: boolean;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  signUp: (email: string, password: string) => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
  markProfileSelected: () => void;
  resetProfileSelection: () => void;
}

const PROFILE_SELECTED_STORAGE_KEY = 'redx-profile-selected';

const getProfileSelectionStorageKey = (userId: string): string =>
  `${PROFILE_SELECTED_STORAGE_KEY}:${userId}`;

const readProfileSelection = (userId: string | null | undefined): boolean => {
  if (!userId) return false;
  try {
    return sessionStorage.getItem(getProfileSelectionStorageKey(userId)) === '1';
  } catch {
    return false;
  }
};

const persistProfileSelection = (userId: string | null | undefined, selected: boolean): void => {
  if (!userId) return;
  try {
    const key = getProfileSelectionStorageKey(userId);
    if (selected) sessionStorage.setItem(key, '1');
    else sessionStorage.removeItem(key);
  } catch {
    // noop
  }
};

const AuthContext = createContext<AuthContextType>({
  user: null,
  session: null,
  isAdmin: false,
  isProfileSelected: false,
  isTrial: false,
  loading: true,
  signIn: async () => ({ error: null }),
  signUp: async () => ({ error: null }),
  signOut: async () => { },
  markProfileSelected: () => { },
  resetProfileSelection: () => { },
});

export const useAuth = () => useContext(AuthContext);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isProfileSelected, setIsProfileSelected] = useState(false);
  const [isTrial, setIsTrial] = useState(false);
  const [loading, setLoading] = useState(true);
  const lastUserIdRef = useRef<string | null>(null);

  const hasAdminClaim = (currentSession: Session | null): boolean => {
    const appRole = currentSession?.user?.app_metadata?.role;
    const userRole = currentSession?.user?.user_metadata?.role;
    return appRole === 'admin' || appRole === 'superadmin' || userRole === 'admin' || userRole === 'superadmin';
  };

  const resolveIsAdmin = async (currentSession: Session | null): Promise<boolean> => {
    const currentUser = currentSession?.user;
    if (!currentUser) return false;
    if (hasAdminClaim(currentSession)) return true;

    try {
      const { data, error } = await supabase
        .from('crm_admins')
        .select('id')
        .eq('user_id', currentUser.id)
        .limit(1)
        .maybeSingle();

      if (error) return false;
      return Boolean(data?.id);
    } catch {
      return false;
    }
  };

  useEffect(() => {
    let cancelled = false;

    // ⚡ FAST PATH: Verificar sessão trial primeiro
    const hasTrial = hasActiveTrialSession();
    if (hasTrial) {
      setIsTrial(true);
      setIsProfileSelected(true); // Trial users skip profile selection
      setLoading(false);
      logger.log('✅ Sessão trial ativa detectada');
      return; // Skip Supabase auth check for trial users
    }

    // ⚡ FAST PATH: lê sessão do localStorage SINCRONAMENTE → zero espera para users já logados
    // Supabase JS v2 salva a sessão nesta chave automaticamente
    // Deriva o project ref da URL de ambiente para não hardcodar
    const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string || '';
    const projectRef = supabaseUrl.match(/\/\/([a-z0-9]+)\.supabase\.co/)?.[1] ?? 'unknown';
    const SUPABASE_STORAGE_KEY = `sb-${projectRef}-auth-token`;
    try {
      const raw = localStorage.getItem(SUPABASE_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        // Supabase v2: pode estar em parsed.currentSession ou diretamente em parsed
        const cachedSession: Session | null = parsed?.currentSession ?? (parsed?.access_token ? parsed : null);
        if (cachedSession?.user && cachedSession?.expires_at) {
          const expiresAt = Number(cachedSession.expires_at);
          // Usa sessão cached se ainda válida (margem de 60s para clock skew)
          if (expiresAt > Date.now() / 1000 + 60) {
            setSession(cachedSession);
            setUser(cachedSession.user);
            const uid = cachedSession.user.id ?? null;
            setIsProfileSelected(readProfileSelection(uid));
            lastUserIdRef.current = uid;
            const claimAdmin = hasAdminClaim(cachedSession);
            setIsAdmin(claimAdmin);
            setLoading(false); // ⚡ UI aparece IMEDIATAMENTE sem aguardar rede!
          } else {
            // Token expirado → mostra login page imediatamente
            setLoading(false);
          }
        } else {
          // Sessão inválida no localStorage → mostra login imediatamente
          setLoading(false);
        }
      } else {
        // Sem token salvo → usuário não logado → mostra login page imediatamente
        setLoading(false);
      }
    } catch {
      // localStorage inacessível (ex: modo privativo) → aguarda getSession()
    }

    // Background: refresca token com Supabase (não bloqueia a UI)
    // Sem setTimeout — o fast path acima já resolveu loading se houver sessão
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (cancelled) return;
      const currentUserId = session?.user?.id ?? null;
      setSession(session);
      setUser(session?.user ?? null);
      setIsProfileSelected(readProfileSelection(currentUserId));
      lastUserIdRef.current = currentUserId;
      // ⚡ PERFORMANCE: Se metadata confirma admin, libera loading imediatamente
      const claimAdmin = hasAdminClaim(session);
      setIsAdmin(claimAdmin);
      setLoading(false);
      // Query DB apenas se metadata não tem claim (roda em background, sem bloquear)
      if (!claimAdmin && session?.user) {
        resolveIsAdmin(session).then((admin) => {
          if (!cancelled) setIsAdmin(admin);
        });
      }
    }).catch(() => {
      if (cancelled) return;
      setLoading(false);
    });

    // Escutar mudanças de auth
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        if (cancelled) return;
        const currentUserId = session?.user?.id ?? null;
        if (!currentUserId && lastUserIdRef.current) {
          persistProfileSelection(lastUserIdRef.current, false);
        }
        setSession(session);
        setUser(session?.user ?? null);
        setIsProfileSelected(readProfileSelection(currentUserId));
        lastUserIdRef.current = currentUserId;
        setLoading(false);
        void resolveIsAdmin(session).then((admin) => {
          if (!cancelled) setIsAdmin(admin);
        });
      }
    );

    return () => {
      cancelled = true;
      subscription.unsubscribe();
    };
  }, []);

  const signIn = async (email: string, password: string) => {
    try {
      // Rate limiting para prevenir brute force
      const rateLimit = await checkLoginRateLimit(email);
      if (!rateLimit.allowed) {
        logger.warn('Login bloqueado por rate limiting:', email);
        return { error: formatRateLimitMessage(rateLimit) };
      }

      setLoading(true);
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });

      if (error) {
        logger.error('Login error:', error.message);
        setLoading(false);
        return { error: error.message };
      }

      if (data.session) {
        const currentUserId = data.session.user?.id ?? null;
        persistProfileSelection(currentUserId, false);
        setSession(data.session);
        setUser(data.session.user);
        setIsProfileSelected(false);
        lastUserIdRef.current = currentUserId;
        const admin = await resolveIsAdmin(data.session);
        setIsAdmin(admin);
        // Marca estado de confiança de autenticação
        addTrustKey('auth');
        setLoading(false);
        return { error: null };
      }

      setLoading(false);
      return { error: 'Sessão não criada' };
    } catch (err) {
      setLoading(false);
      return { error: 'Erro inesperado' };
    }
  };

  const signUp = async (email: string, password: string) => {
    try {
      setLoading(true);
      const { error } = await supabase.auth.signUp({ email, password });
      setLoading(false);
      if (error) return { error: error.message };
      return { error: null };
    } catch (err) {
      setLoading(false);
      return { error: 'Erro inesperado no cadastro' };
    }
  };

  const signOut = async () => {
    const currentUserId = session?.user?.id ?? user?.id ?? lastUserIdRef.current;
    try {
      await supabase.auth.signOut();
    } catch (err) {
      logger.error('Erro ao fazer logout:', err);
    } finally {
      // Remove estado de confiança de autenticação
      removeTrustKey('auth');
      // Clear trial session
      clearTrialSession();
      persistProfileSelection(currentUserId, false);
      setUser(null);
      setSession(null);
      setIsAdmin(false);
      setIsProfileSelected(false);
      setIsTrial(false);
      lastUserIdRef.current = null;
    }
  };

  const markProfileSelected = () => {
    const currentUserId = session?.user?.id ?? user?.id ?? lastUserIdRef.current;
    if (!currentUserId) return;
    persistProfileSelection(currentUserId, true);
    setIsProfileSelected(true);
  };

  const resetProfileSelection = () => {
    const currentUserId = session?.user?.id ?? user?.id ?? lastUserIdRef.current;
    persistProfileSelection(currentUserId, false);
    setIsProfileSelected(false);
  };

  return (
    <AuthContext.Provider value={{
      user,
      session,
      isAdmin,
      isProfileSelected,
      isTrial,
      loading,
      signIn,
      signUp,
      signOut,
      markProfileSelected,
      resetProfileSelection,
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export default AuthContext;
