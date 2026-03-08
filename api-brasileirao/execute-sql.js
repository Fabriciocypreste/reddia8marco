/**
 * Executa SQL diretamente no Supabase via API REST
 */

import fetch from 'node-fetch';

const SUPABASE_URL = 'https://ugjnylhmjkyagnyxvenk.supabase.co';
const SERVICE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVnam55bGhtamt5YWdueXh2ZW5rIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc3MDgzNDc3NCwiZXhwIjoyMDg2NDEwNzc0fQ.FJ9UcmtjidjDYLs6OrzA-Ihnz_ylJ43tcA2xAgPMqq0';

const SQL = `
-- Criar tabela api_cache
CREATE TABLE IF NOT EXISTS api_cache (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cache_key TEXT UNIQUE NOT NULL,
  data JSONB NOT NULL,
  expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Criar índices
CREATE INDEX IF NOT EXISTS idx_api_cache_key ON api_cache(cache_key);
CREATE INDEX IF NOT EXISTS idx_api_cache_expires ON api_cache(expires_at);

-- Habilitar RLS
ALTER TABLE api_cache ENABLE ROW LEVEL SECURITY;

-- Remover políticas antigas
DROP POLICY IF EXISTS "Allow public read access" ON api_cache;
DROP POLICY IF EXISTS "Service role can manage cache" ON api_cache;

-- Criar políticas
CREATE POLICY "Allow public read access" ON api_cache FOR SELECT USING (true);
CREATE POLICY "Service role can manage cache" ON api_cache FOR ALL USING (auth.role() = 'service_role');
`;

async function executeSql() {
  console.log('🔧 Executando SQL no Supabase...\n');

  try {
    const response = await fetch(`${SUPABASE_URL}/rest/v1/rpc/exec_sql`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'apikey': SERVICE_KEY,
        'Authorization': `Bearer ${SERVICE_KEY}`
      },
      body: JSON.stringify({ query: SQL })
    });

    if (response.ok) {
      console.log('✅ SQL executado com sucesso!');
    } else {
      const error = await response.text();
      console.log('⚠️  Resposta:', response.status);
      console.log('Executando via SQL Editor...\n');
      console.log('Cole este SQL no Supabase Dashboard:');
      console.log('https://supabase.com/dashboard/project/ugjnylhmjkyagnyxvenk/sql\n');
      console.log(SQL);
    }
  } catch (error) {
    console.log('⚠️  Erro ao executar via API');
    console.log('\n📋 Execute manualmente no Supabase Dashboard:');
    console.log('https://supabase.com/dashboard/project/ugjnylhmjkyagnyxvenk/sql\n');
    console.log(SQL);
  }
}

executeSql();
