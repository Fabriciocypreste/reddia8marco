import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY;

if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  console.error('❌ Variáveis de ambiente necessárias: SUPABASE_URL e SUPABASE_ANON_KEY');
  console.error('   Defina-as no arquivo .env ou no ambiente antes de executar este script.');
  process.exit(1);
}

const ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'admin@redx.tv';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;

if (!ADMIN_PASSWORD) {
  console.error('❌ Variável de ambiente ADMIN_PASSWORD é obrigatória.');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

async function testAdminLogin() {
  console.log('🔐 Testando login do admin...\n');
  
  try {
    // Fazer login com credenciais admin
    const { data, error } = await supabase.auth.signInWithPassword({
      email: ADMIN_EMAIL,
      password: ADMIN_PASSWORD
    });
    
    if (error) {
      console.error('❌ Erro no login:', error.message);
      return;
    }
    
    console.log('✅ Login bem-sucedido!');
    console.log('👤 Usuário:', data.user?.email);
    console.log('🎯 Role (user_metadata):', data.user?.user_metadata?.role);
    console.log('🎯 Role (app_metadata):', data.user?.app_metadata?.role);
    console.log('📅 Criado em:', new Date(data.user?.created_at || '').toLocaleDateString('pt-BR'));
    
    // Verificar se tem role admin
    const hasRole = data.user?.user_metadata?.role === 'admin' || 
                   data.user?.app_metadata?.role === 'admin';
    
    if (hasRole) {
      console.log('\n✅ Usuário TEM role admin! Deve acessar o dashboard.');
      console.log('\n📋 PASSOS PARA ACESSAR O ADMIN:');
      console.log('1. Acesse: http://localhost:3000');
      console.log('2. Faça login com:');
      console.log('   📧 Email: admin@redx.tv');
      console.log('   🔑 Senha: admin123');
      console.log('3. Após login, acesse: http://localhost:3000/admin');
      console.log('4. Ou clique no link "Acesso Admin" na tela de login\n');
    } else {
      console.log('\n❌ Usuário NÃO tem role admin!');
      console.log('🔧 Corrigindo metadata...');
      
      // Atualizar metadata do usuário
      const { error: updateError } = await supabase.auth.admin.updateUserById(
        data.user.id,
        { 
          user_metadata: { role: 'admin' },
          app_metadata: { role: 'admin' }
        }
      );
      
      if (updateError) {
        console.error('❌ Erro ao atualizar:', updateError.message);
      } else {
        console.log('✅ Role admin atualizado! Faça login novamente.');
      }
    }
    
  } catch (error) {
    console.error('❌ Erro:', error.message);
  }
}

testAdminLogin();
