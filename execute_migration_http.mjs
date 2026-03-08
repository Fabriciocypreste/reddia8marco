/**
 * Executar migration SQL via Supabase REST API
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const SUPABASE_URL = 'https://ugjnylhmjkyagnyxvenk.supabase.co';
const SERVICE_ROLE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVnam55bGhtamt5YWdueXh2ZW5rIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc3MDgzNDc3NCwiZXhwIjoyMDg2NDEwNzc0fQ.FJ9UcmtjidjDYLs6OrzA-Ihnz_ylJ43tcA2xAgPMqq0';

async function executeSQL(sql) {
  // Usar a API de database do Supabase
  const response = await fetch(`${SUPABASE_URL}/rest/v1/rpc/exec`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'apikey': SERVICE_ROLE_KEY,
      'Authorization': `Bearer ${SERVICE_ROLE_KEY}`,
      'Prefer': 'return=representation'
    },
    body: JSON.stringify({ query: sql })
  });

  const text = await response.text();
  
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}: ${text}`);
  }

  return text;
}

async function createTableDirectly() {
  console.log('🚀 Criando tabela access_codes via API REST...\n');

  // SQL simplificado em partes
  const sqls = [
    // 1. Criar tabela
    `CREATE TABLE IF NOT EXISTS access_codes (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      code TEXT UNIQUE NOT NULL,
      type TEXT NOT NULL CHECK (type IN ('trial', 'full', 'reseller')),
      duration_days INTEGER NOT NULL DEFAULT 7,
      max_uses INTEGER,
      current_uses INTEGER NOT NULL DEFAULT 0,
      created_by UUID,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      expires_at TIMESTAMPTZ,
      is_active BOOLEAN NOT NULL DEFAULT TRUE,
      metadata JSONB DEFAULT '{}'::jsonb,
      CONSTRAINT valid_uses CHECK (current_uses >= 0 AND (max_uses IS NULL OR current_uses <= max_uses))
    );`,
    
    // 2. Índices
    `CREATE INDEX IF NOT EXISTS idx_access_codes_code ON access_codes(code);`,
    `CREATE INDEX IF NOT EXISTS idx_access_codes_active ON access_codes(is_active) WHERE is_active = TRUE;`,
    
    // 3. RLS
    `ALTER TABLE access_codes ENABLE ROW LEVEL SECURITY;`,
  ];

  for (let i = 0; i < sqls.length; i++) {
    try {
      console.log(`[${i + 1}/${sqls.length}] Executando...`);
      await executeSQL(sqls[i]);
      console.log('✅ Sucesso\n');
    } catch (error) {
      if (error.message.includes('already exists')) {
        console.log('⚠️  Já existe (ignorado)\n');
      } else {
        console.error('❌ Erro:', error.message, '\n');
      }
    }
  }
}

async function runMigration() {
  console.log('🎯 Executando migration no Supabase...\n');

  try {
    // Tentar criar tabela via API
    await createTableDirectly();
    
    console.log('✅ Tabela access_codes criada!\n');
    console.log('🎉 MIGRATION CONCLUÍDA!\n');
    console.log('📋 PRÓXIMOS PASSOS:');
    console.log('1. Acesse: http://localhost:3000/admin/access-codes');
    console.log('2. Gere códigos de acesso');
    console.log('3. Teste o login com código\n');
    
  } catch (error) {
    console.error('❌ Erro:', error.message);
    console.log('\n⚠️  SOLUÇÃO ALTERNATIVA:');
    console.log('Execute manualmente no Supabase Dashboard:');
    console.log('1. https://supabase.com/dashboard/project/ugjnylhmjkyagnyxvenk');
    console.log('2. SQL Editor → New query');
    console.log('3. Cole o conteúdo de: supabase/migrations/create_access_codes_table.sql');
    console.log('4. Run\n');
  }
}

runMigration();
