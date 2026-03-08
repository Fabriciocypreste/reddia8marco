-- Tabelas para API do Brasileirão
-- Execute este SQL no Supabase Dashboard

-- Tabela de cache da API
CREATE TABLE IF NOT EXISTS api_cache (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    cache_key TEXT UNIQUE NOT NULL,
    data JSONB NOT NULL,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Índices para performance
CREATE INDEX IF NOT EXISTS idx_api_cache_key ON api_cache(cache_key);
CREATE INDEX IF NOT EXISTS idx_api_cache_expires ON api_cache(expires_at);

-- Comentários
COMMENT ON TABLE api_cache IS 'Cache de dados da API do Brasileirão';
COMMENT ON COLUMN api_cache.cache_key IS 'Chave única do cache (ex: standings, matches, scorers)';
COMMENT ON COLUMN api_cache.data IS 'Dados em formato JSON';
COMMENT ON COLUMN api_cache.expires_at IS 'Data/hora de expiração do cache';

-- RLS (opcional - permitir acesso público para leitura)
ALTER TABLE api_cache ENABLE ROW LEVEL SECURITY;

-- Política: permitir leitura pública
CREATE POLICY "Allow public read access"
ON api_cache FOR SELECT
USING (true);

-- Política: apenas service_role pode inserir/atualizar
CREATE POLICY "Service role can manage cache"
ON api_cache FOR ALL
USING (auth.role() = 'service_role');
