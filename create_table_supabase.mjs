/**
 * Criar tabela access_codes usando Supabase Client
 * Como a API não permite SQL direto, vamos usar o método de schema
 */

import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://ugjnylhmjkyagnyxvenk.supabase.co';
const SERVICE_ROLE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVnam55bGhtamt5YWdueXh2ZW5rIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc3MDgzNDc3NCwiZXhwIjoyMDg2NDEwNzc0fQ.FJ9UcmtjidjDYLs6OrzA-Ihnz_ylJ43tcA2xAgPMqq0';

const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY);

async function testConnection() {
  console.log('🧪 Testando conexão com Supabase...\n');
  
  try {
    // Testar se já existe a tabela
    const { data, error } = await supabase
      .from('access_codes')
      .select('*')
      .limit(1);

    if (error) {
      if (error.message.includes('does not exist')) {
        console.log('⚠️  Tabela access_codes NÃO existe ainda.\n');
        return false;
      }
      throw error;
    }

    console.log('✅ Tabela access_codes JÁ EXISTE!');
    console.log(`   Registros: ${data?.length || 0}\n`);
    return true;

  } catch (err) {
    console.error('❌ Erro ao testar:', err.message);
    return false;
  }
}

async function createTestCode() {
  console.log('🧪 Criando código de teste...\n');

  try {
    const testCode = {
      code: 'TESTE' + Math.random().toString(36).substring(2, 6).toUpperCase(),
      type: 'trial',
      duration_days: 7,
      max_uses: 1,
      current_uses: 0,
      is_active: true,
      expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
      metadata: { notes: 'Código de teste gerado automaticamente' }
    };

    const { data, error } = await supabase
      .from('access_codes')
      .insert(testCode)
      .select()
      .single();

    if (error) {
      throw error;
    }

    console.log('✅ Código de teste criado:', data.code);
    console.log('   Tipo:', data.type);
    console.log('   Duração:', data.duration_days, 'dias');
    console.log('   Expira em:', new Date(data.expires_at).toLocaleDateString('pt-BR'));
    console.log('\n🎉 Use este código para testar o login!\n');

    return data;

  } catch (err) {
    console.error('❌ Erro ao criar código:', err.message);
    return null;
  }
}

async function main() {
  console.log('🚀 Verificando Supabase...\n');

  const exists = await testConnection();

  if (exists) {
    console.log('📋 A tabela já existe! Criando código de teste...\n');
    await createTestCode();
  } else {
    console.log('❌ A tabela access_codes precisa ser criada.\n');
    console.log('📋 EXECUTE MANUALMENTE NO SUPABASE DASHBOARD:');
    console.log('');
    console.log('1. Acesse: https://supabase.com/dashboard/project/ugjnylhmjkyagnyxvenk');
    console.log('2. Vá em: SQL Editor → New query');
    console.log('3. Cole o conteúdo completo de:');
    console.log('   supabase/migrations/create_access_codes_table.sql');
    console.log('4. Clique em Run (Ctrl+Enter)');
    console.log('5. Execute este script novamente: node create_table_supabase.mjs');
    console.log('');
    console.log('⏱️  Tempo estimado: 3 minutos');
    console.log('');
  }
}

main();
