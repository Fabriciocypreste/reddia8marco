import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !SERVICE_ROLE_KEY) {
  console.error('❌ Variáveis de ambiente necessárias: SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY');
  console.error('   Defina-as no arquivo .env ou no ambiente antes de executar este script.');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY);

async function testCodeValidation() {
  console.log('🧪 Testando validação de código de acesso...\n');
  
  try {
    // Buscar um código ativo
    const { data: codes, error: fetchError } = await supabase
      .from('access_codes')
      .select('*')
      .eq('is_active', true)
      .order('created_at', { ascending: false })
      .limit(1);
    
    if (fetchError) {
      console.error('❌ Erro ao buscar códigos:', fetchError.message);
      return;
    }
    
    if (!codes || codes.length === 0) {
      console.log('⚠️  Nenhum código ativo encontrado. Gere um código primeiro no admin.');
      return;
    }
    
    const testCode = codes[0];
    console.log('📋 Código encontrado:', testCode.code);
    console.log('   Tipo:', testCode.type);
    console.log('   Duração:', testCode.duration_days, 'dias');
    console.log('   Usos:', testCode.current_uses, '/', testCode.max_uses || '∞');
    console.log('   Ativo:', testCode.is_active);
    console.log('   Expira em:', testCode.expires_at ? new Date(testCode.expires_at).toLocaleString('pt-BR') : 'Nunca');
    
    // Testar função de validação
    console.log('\n🔍 Testando função validate_and_use_access_code...');
    
    const { data, error } = await supabase.rpc('validate_and_use_access_code', {
      code_input: testCode.code
    });
    
    if (error) {
      console.error('❌ Erro na função RPC:', error.message);
      console.log('\n🔧 SOLUÇÃO: A função validate_and_use_access_code pode não existir.');
      console.log('Verifique se o SQL foi executado corretamente no Supabase.');
      return;
    }
    
    console.log('\n✅ Função executada com sucesso!');
    console.log('📋 Resultado:', JSON.stringify(data, null, 2));
    
    if (data && data.length > 0) {
      const result = data[0];
      if (result.success) {
        console.log('\n🎉 CÓDIGO VÁLIDO!');
        console.log('   Mensagem:', result.message);
        console.log('   Dados:', result.code_data);
      } else {
        console.log('\n❌ Código inválido ou erro:');
        console.log('   Mensagem:', result.message);
      }
    }
    
    // Verificar se o uso foi incrementado
    console.log('\n🔍 Verificando incremento de uso...');
    const { data: updatedCode } = await supabase
      .from('access_codes')
      .select('current_uses')
      .eq('code', testCode.code)
      .single();
    
    if (updatedCode) {
      console.log('✅ Usos atualizados:', updatedCode.current_uses);
    }
    
  } catch (error) {
    console.error('❌ Erro:', error.message);
  }
}

testCodeValidation();
