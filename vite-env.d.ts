/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL: string;
  readonly VITE_SUPABASE_ANON_KEY: string;
  readonly VITE_TMDB_API_KEY?: string;
  readonly VITE_TMDB_READ_TOKEN?: string;
  readonly VITE_TMDB_READ_TOKENS?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
