import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !SERVICE_ROLE_KEY) {
  console.error('❌ Variáveis de ambiente necessárias: SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY');
  console.error('   Defina-as no arquivo .env ou no ambiente antes de executar este script.');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY);

async function testGenerateCode() {
  console.log('🧪 Testando função generate_access_code...\n');
  
  try {
    // Testar função RPC
    const { data, error } = await supabase.rpc('generate_access_code', { length: 8 });
    
    if (error) {
      console.error('❌ Erro ao chamar função:', error.message);
      console.log('\n🔧 SOLUÇÃO: A função generate_access_code não existe no banco.');
      console.log('Execute novamente o SQL no Supabase Dashboard.');
      return;
    }
    
    console.log('✅ Função funcionando!');
    console.log('📋 Código gerado:', data);
    
    // Testar inserção de código
    console.log('\n🧪 Testando inserção de código...');
    
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);
    
    const { data: insertData, error: insertError } = await supabase
      .from('access_codes')
      .insert({
        code: data,
        type: 'trial',
        duration_days: 7,
        max_uses: 1,
        expires_at: expiresAt.toISOString(),
        metadata: { notes: 'Teste automático' }
      })
      .select()
      .single();
    
    if (insertError) {
      console.error('❌ Erro ao inserir:', insertError.message);
      return;
    }
    
    console.log('✅ Código inserido com sucesso!');
    console.log('📋 Dados:', insertData);
    console.log('\n🎉 Sistema de códigos funcionando 100%!');
    
  } catch (error) {
    console.error('❌ Erro:', error.message);
  }
}

testGenerateCode();
