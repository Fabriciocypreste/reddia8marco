import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  'https://ugjnylhmjkyagnyxvenk.supabase.co',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVnam55bGhtamt5YWdueXh2ZW5rIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc3MDgzNDc3NCwiZXhwIjoyMDg2NDEwNzc0fQ.FJ9UcmtjidjDYLs6OrzA-Ihnz_ylJ43tcA2xAgPMqq0'
);

async function executarSQL() {
  console.log('🔧 Criando tabela api_cache...\n');

  // Criar tabela
  const { error: createError } = await supabase.rpc('exec_sql', {
    sql: `CREATE TABLE IF NOT EXISTS api_cache (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      cache_key TEXT UNIQUE NOT NULL,
      data JSONB NOT NULL,
      expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
      updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
    )`
  });

  if (createError) {
    console.log('⚠️  exec_sql não disponível, tentando criar diretamente...');
    
    // Tentar inserir um registro de teste para verificar se a tabela existe
    const { error: testError } = await supabase
      .from('api_cache')
      .select('id')
      .limit(1);
    
    if (testError && testError.message.includes('does not exist')) {
      console.log('❌ Tabela não existe. Execute o SQL manualmente:');
      console.log('\n📋 Copie o conteúdo de: api-brasileirao/create_cache_table.sql');
      console.log('🔗 Cole em: https://supabase.com/dashboard/project/ugjnylhmjkyagnyxvenk/sql\n');
    } else if (!testError) {
      console.log('✅ Tabela api_cache já existe!');
    }
  } else {
    console.log('✅ Tabela criada com sucesso!');
  }
}

executarSQL().catch(console.error);
