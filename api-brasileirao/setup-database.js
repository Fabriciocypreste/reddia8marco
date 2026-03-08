/**
 * Script para criar tabela de cache no Supabase
 * Execute: node setup-database.js
 */

import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://ugjnylhmjkyagnyxvenk.supabase.co';
const SUPABASE_SERVICE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVnam55bGhtamt5YWdueXh2ZW5rIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc3MDgzNDc3NCwiZXhwIjoyMDg2NDEwNzc0fQ.FJ9UcmtjidjDYLs6OrzA-Ihnz_ylJ43tcA2xAgPMqq0';

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

async function setupDatabase() {
  console.log('🔧 Criando tabela api_cache no Supabase...\n');

  const sqlStatements = [
    // Criar tabela
    `CREATE TABLE IF NOT EXISTS api_cache (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      cache_key TEXT UNIQUE NOT NULL,
      data JSONB NOT NULL,
      expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
      updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
    )`,
    
    // Criar índices
    `CREATE INDEX IF NOT EXISTS idx_api_cache_key ON api_cache(cache_key)`,
    `CREATE INDEX IF NOT EXISTS idx_api_cache_expires ON api_cache(expires_at)`,
    
    // Habilitar RLS
    `ALTER TABLE api_cache ENABLE ROW LEVEL SECURITY`,
    
    // Remover políticas antigas (se existirem)
    `DROP POLICY IF EXISTS "Allow public read access" ON api_cache`,
    `DROP POLICY IF EXISTS "Service role can manage cache" ON api_cache`,
    
    // Criar políticas
    `CREATE POLICY "Allow public read access" ON api_cache FOR SELECT USING (true)`,
    `CREATE POLICY "Service role can manage cache" ON api_cache FOR ALL USING (auth.role() = 'service_role')`
  ];

  for (let i = 0; i < sqlStatements.length; i++) {
    const sql = sqlStatements[i];
    const description = sql.substring(0, 50).replace(/\n/g, ' ');
    
    try {
      const { error } = await supabase.rpc('exec_sql', { sql });
      
      if (error) {
        // Tentar executar diretamente via query
        const { error: queryError } = await supabase.from('_sql').select('*').limit(0);
        
        console.log(`⚠️  [${i + 1}/${sqlStatements.length}] ${description}...`);
        console.log(`   Nota: Execute manualmente no Supabase Dashboard`);
      } else {
        console.log(`✅ [${i + 1}/${sqlStatements.length}] ${description}...`);
      }
    } catch (err) {
      console.log(`⚠️  [${i + 1}/${sqlStatements.length}] ${description}...`);
      console.log(`   Erro: ${err.message}`);
    }
  }

  console.log('\n📋 SQL Completo para executar manualmente:\n');
  console.log('-- Cole este SQL no Supabase Dashboard (SQL Editor)');
  console.log('-- https://supabase.com/dashboard/project/ugjnylhmjkyagnyxvenk/sql\n');
  console.log(sqlStatements.join(';\n\n') + ';');
  
  console.log('\n✅ Setup concluído!');
  console.log('\nPróximos passos:');
  console.log('1. Execute o SQL acima no Supabase Dashboard');
  console.log('2. Configure o arquivo .env');
  console.log('3. Execute: npm start');
}

setupDatabase().catch(console.error);
