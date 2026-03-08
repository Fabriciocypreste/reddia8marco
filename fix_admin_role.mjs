import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://ugjnylhmjkyagnyxvenk.supabase.co';
const SERVICE_ROLE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVnam55bGhtamt5YWdueXh2ZW5rIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc3MDgzNDc3NCwiZXhwIjoyMDg2NDEwNzc0fQ.FJ9UcmtjidjDYLs6OrzA-Ihnz_ylJ43tcA2xAgPMqq0';

const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY);

async function fixAdminRole() {
  console.log('🔧 Corrigindo role do usuário admin...\n');
  
  try {
    // Buscar usuário admin
    const { data: users, error } = await supabase.auth.admin.listUsers();
    
    if (error) {
      console.error('❌ Erro:', error.message);
      return;
    }
    
    const adminUser = users.users.find(u => u.email === 'admin@redx.tv');
    
    if (!adminUser) {
      console.log('❌ Usuário admin@redx.tv não encontrado');
      return;
    }
    
    console.log('👤 Usuário encontrado:', adminUser.email);
    console.log('📋 Role atual (user_metadata):', adminUser.user_metadata?.role);
    console.log('📋 Role atual (app_metadata):', adminUser.app_metadata?.role);
    
    // Atualizar metadata para garantir role admin
    const { data: updatedUser, error: updateError } = await supabase.auth.admin.updateUserById(
      adminUser.id,
      {
        user_metadata: { 
          role: 'admin',
          name: 'Admin User'
        },
        app_metadata: { 
          role: 'admin',
          provider: 'email'
        }
      }
    );
    
    if (updateError) {
      console.error('❌ Erro ao atualizar:', updateError.message);
      return;
    }
    
    console.log('\n✅ Usuário atualizado com sucesso!');
    console.log('🎯 Novo role (user_metadata):', updatedUser.user?.user_metadata?.role);
    console.log('🎯 Novo role (app_metadata):', updatedUser.user?.app_metadata?.role);
    
    // Criar entrada na tabela crm_admins se não existir
    console.log('\n🔍 Verificando tabela crm_admins...');
    
    const { data: existingAdmin, error: checkError } = await supabase
      .from('crm_admins')
      .select('*')
      .eq('user_id', adminUser.id)
      .maybeSingle();
    
    if (checkError && !checkError.message.includes('No rows')) {
      console.error('❌ Erro ao verificar crm_admins:', checkError.message);
    } else if (!existingAdmin) {
      console.log('📝 Criando entrada em crm_admins...');
      
      const { error: insertError } = await supabase
        .from('crm_admins')
        .insert({
          user_id: adminUser.id,
          email: adminUser.email,
          role: 'admin',
          created_at: new Date().toISOString()
        });
      
      if (insertError) {
        console.error('❌ Erro ao criar em crm_admins:', insertError.message);
      } else {
        console.log('✅ Entrada criada em crm_admins');
      }
    } else {
      console.log('✅ Entrada já existe em crm_admins');
    }
    
    console.log('\n🎉 CORREÇÃO CONCLUÍDA!');
    console.log('\n📋 PRÓXIMOS PASSOS:');
    console.log('1. Limpe o cache do navegador (Ctrl+Shift+Del)');
    console.log('2. Faça logout se estiver logado');
    console.log('3. Acesse: http://localhost:3000/admin');
    console.log('4. Faça login com admin@redx.tv / admin123');
    console.log('5. Deve entrar no dashboard admin agora!\n');
    
  } catch (error) {
    console.error('❌ Erro:', error.message);
  }
}

fixAdminRole();
