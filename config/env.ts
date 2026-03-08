/**
 * config/env.ts — Validação centralizada de variáveis de ambiente
 * Garante que as variáveis obrigatórias estejam configuradas antes de usar.
 */

function requireEnv(key: string): string {
  const value = import.meta.env[key] as string | undefined;
  if (!value || value.trim() === '') {
    throw new Error(
      `Variável de ambiente "${key}" não configurada. Defina no arquivo .env e faça o build novamente.`
    );
  }
  return value.trim();
}

function optionalEnv(key: string, fallback = ''): string {
  const value = import.meta.env[key] as string | undefined;
  return value?.trim() || fallback;
}

const rawAdultPin = optionalEnv('VITE_ADULT_PIN', '0000');
const WEAK_PINS = ['0000', '1234', '1111', '2222'];
const isProd = import.meta.env.PROD;
if (isProd && WEAK_PINS.includes(rawAdultPin)) {
  console.warn('[env] VITE_ADULT_PIN fraco em produção. Use um PIN mais seguro.');
}

export const env = {
  supabaseUrl: requireEnv('VITE_SUPABASE_URL'),
  supabaseAnonKey: requireEnv('VITE_SUPABASE_ANON_KEY'),
  /** Chave service_role para acesso total (enriquecimento de plataformas, etc). Opcional. */
  supabaseServiceRoleKey: optionalEnv('VITE_SUPABASE_SERVICE_ROLE_KEY'),
  tmdbApiKey: optionalEnv('VITE_TMDB_API_KEY'),
  tmdbReadToken: optionalEnv('VITE_TMDB_READ_TOKEN'),
  sportsApiToken: optionalEnv('VITE_SPORTS_API_TOKEN'),
  adultPin: rawAdultPin,
} as const;
