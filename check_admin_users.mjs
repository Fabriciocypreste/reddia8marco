import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://ugjnylhmjkyagnyxvenk.supabase.co';
const SERVICE_ROLE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVnam55bGhtamt5YWdueXh2ZW5rIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc3MDgzNDc3NCwiZXhwIjoyMDg2NDEwNzc0fQ.FJ9UcmtjidjDYLs6OrzA-Ihnz_ylJ43tcA2xAgPMqq0';

const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY);

async function checkAdminUsers() {
  console.log('🔍 Verificando usuários admin no Supabase...\n');
  
  try {
    // Verificar usuários com role admin
    const { data: users, error } = await supabase.auth.admin.listUsers();
    
    if (error) {
      console.error('❌ Erro ao listar usuários:', error.message);
      return;
    }
    
    console.log(`📋 Total de usuários: ${users.users.length}\n`);
    
    const adminUsers = users.users.filter(user => 
      user.user_metadata?.role === 'admin' || 
      user.user_metadata?.role === 'superadmin' ||
      user.app_metadata?.role === 'admin' ||
      user.app_metadata?.role === 'superadmin'
    );
    
    console.log('👑 Usuários Admin encontrados:');
    if (adminUsers.length === 0) {
      console.log('   ❌ Nenhum usuário admin encontrado\n');
      
      console.log('📝 Criando usuário admin padrão...');
      const { data, error: createError } = await supabase.auth.admin.createUser({
        email: 'admin@redx.tv',
        password: 'admin123',
        email_confirm: true,
        user_metadata: { role: 'admin' },
        app_metadata: { role: 'admin' }
      });
      
      if (createError) {
        console.error('❌ Erro ao criar admin:', createError.message);
      } else {
        console.log('✅ Usuário admin criado:');
        console.log('   📧 Email: admin@redx.tv');
        console.log('   🔑 Senha: admin123');
        console.log('   🎯 Role: admin\n');
      }
    } else {
      adminUsers.forEach(user => {
        console.log(`   👤 ${user.email}`);
        console.log(`   🎯 Role: ${user.user_metadata?.role || user.app_metadata?.role || 'N/A'}`);
        console.log(`   📅 Criado: ${new Date(user.created_at).toLocaleDateString('pt-BR')}\n`);
      });
    }
    
    // Verificar tabela crm_admins
    console.log('🔍 Verificando tabela crm_admins...');
    const { data: crmAdmins, error: crmError } = await supabase
      .from('crm_admins')
      .select('*');
    
    if (crmError) {
      console.log('⚠️  Tabela crm_admins não existe ou erro:', crmError.message);
    } else {
      console.log(`📋 Admins em crm_admins: ${crmAdmins.length}`);
      crmAdmins.forEach(admin => {
        console.log(`   👤 User ID: ${admin.user_id}`);
        console.log(`   📅 Criado: ${new Date(admin.created_at).toLocaleDateString('pt-BR')}\n`);
      });
    }
    
  } catch (error) {
    console.error('❌ Erro:', error.message);
  }
}

checkAdminUsers();
