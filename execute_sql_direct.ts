/**
 * Script para executar migration SQL diretamente no Supabase
 * usando a API do Supabase Management
 */

import { createClient } from '@supabase/supabase-js';
import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// ⚠️ NUNCA commite estas chaves! Use variáveis de ambiente
const SUPABASE_URL = process.env.SUPABASE_URL || 'https://ugjnylhmjkyagnyxvenk.supabase.co';
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SERVICE_ROLE_KEY) {
  console.error('❌ ERRO: SUPABASE_SERVICE_ROLE_KEY não definida!');
  console.error('Configure: export SUPABASE_SERVICE_ROLE_KEY="sua_chave_aqui"');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
  db: { schema: 'public' },
  auth: { persistSession: false }
});

async function executeSQLDirect(sql: string) {
  const response = await fetch(`${SUPABASE_URL}/rest/v1/rpc/exec`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'apikey': SERVICE_ROLE_KEY as string,
      'Authorization': `Bearer ${SERVICE_ROLE_KEY}`,
    },
    body: JSON.stringify({ sql })
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`HTTP ${response.status}: ${error}`);
  }

  return response.json();
}

async function runMigration() {
  console.log('🚀 Executando migration SQL no Supabase...\n');

  // Ler arquivo SQL completo
  const sqlPath = path.join(__dirname, 'supabase', 'migrations', 'create_access_codes_table.sql');
  const sqlContent = fs.readFileSync(sqlPath, 'utf8');

  console.log('📄 SQL carregado. Executando como bloco único...\n');

  try {
    // Tentar executar SQL completo de uma vez
    await executeSQLDirect(sqlContent);
    console.log('✅ Migration executada com sucesso!\n');
  } catch (error: any) {
    console.log('⚠️  Método 1 falhou. Tentando método alternativo...\n');

    // Método alternativo: usar client do Supabase para criar tabela manualmente
    console.log('📦 Criando tabela access_codes...');

    try {
      // Criar tabela via SQL direto
      const { error: tableError } = await supabase.rpc('exec', {
        sql: `
          CREATE TABLE IF NOT EXISTS access_codes (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            code TEXT UNIQUE NOT NULL,
            type TEXT NOT NULL CHECK (type IN ('trial', 'full', 'reseller')),
            duration_days INTEGER NOT NULL DEFAULT 7,
            max_uses INTEGER,
            current_uses INTEGER NOT NULL DEFAULT 0,
            created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
            created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            expires_at TIMESTAMPTZ,
            is_active BOOLEAN NOT NULL DEFAULT TRUE,
            metadata JSONB DEFAULT '{}'::jsonb,
            CONSTRAINT valid_uses CHECK (current_uses >= 0 AND (max_uses IS NULL OR current_uses <= max_uses))
          );
        `
      });

      if (tableError && !tableError.message.includes('already exists')) {
        throw tableError;
      }

      console.log('✅ Tabela criada!\n');
    } catch (err: any) {
      console.error('❌ Erro ao criar tabela:', err.message);
      console.log('\n⚠️  Por favor, execute manualmente no Supabase Dashboard:');
      console.log('   1. Acesse: https://supabase.com/dashboard/project/ugjnylhmjkyagnyxvenk');
      console.log('   2. SQL Editor → New query');
      console.log('   3. Cole o conteúdo de: supabase/migrations/create_access_codes_table.sql');
      console.log('   4. Clique em Run\n');
      return;
    }
  }

  // Testar se a tabela foi criada
  console.log('🧪 Testando tabela access_codes...');
  const { data, error } = await supabase.from('access_codes').select('*').limit(1);

  if (error) {
    console.error('❌ Tabela não encontrada:', error.message);
    console.log('\n📋 AÇÃO NECESSÁRIA:');
    console.log('Execute manualmente no Supabase Dashboard (SQL Editor):');
    console.log('Arquivo: supabase/migrations/create_access_codes_table.sql\n');
  } else {
    console.log('✅ Tabela access_codes funcionando!');
    console.log(`   Registros: ${data?.length || 0}\n`);

    console.log('🎉 Migration concluída com sucesso!');
    console.log('\n📋 PRÓXIMOS PASSOS:');
    console.log('1. Acesse: http://localhost:3000/admin/access-codes');
    console.log('2. Gere um código de teste');
    console.log('3. Teste o login com código\n');
  }
}

runMigration().catch((error) => {
  console.error('❌ Erro fatal:', error.message);
  console.log('\n📋 SOLUÇÃO:');
  console.log('Execute manualmente no Supabase Dashboard:');
  console.log('1. https://supabase.com/dashboard/project/ugjnylhmjkyagnyxvenk');
  console.log('2. SQL Editor → Cole: supabase/migrations/create_access_codes_table.sql');
  console.log('3. Run\n');
});
