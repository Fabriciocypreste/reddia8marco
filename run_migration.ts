/**
 * Script para executar migration SQL no Supabase
 * Execute: npx tsx run_migration.ts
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

const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY);

async function runMigration() {
  console.log('🚀 Iniciando migration...\n');

  // Ler arquivo SQL
  const sqlPath = path.join(__dirname, 'supabase', 'migrations', 'create_access_codes_table.sql');
  const sqlContent = fs.readFileSync(sqlPath, 'utf8');

  // Dividir em comandos individuais
  const commands = sqlContent
    .split(';')
    .map(cmd => cmd.trim())
    .filter(cmd => cmd.length > 0 && !cmd.startsWith('--') && !cmd.startsWith('COMMENT'));

  console.log(`📦 Total de comandos: ${commands.length}\n`);

  let success = 0;
  let failed = 0;

  for (let i = 0; i < commands.length; i++) {
    const cmd = commands[i] + ';';
    const preview = cmd.substring(0, 80).replace(/\n/g, ' ').trim();
    
    console.log(`[${i + 1}/${commands.length}] ${preview}...`);

    try {
      const { error } = await supabase.rpc('exec_sql', { sql: cmd });
      
      if (error) {
        // Ignorar erros de "já existe"
        if (error.message.includes('already exists') || error.message.includes('duplicate')) {
          console.log('⚠️  Já existe (ignorado)');
          success++;
        } else {
          throw error;
        }
      } else {
        console.log('✅ Sucesso');
        success++;
      }
    } catch (error: any) {
      console.error(`❌ Erro: ${error.message}`);
      failed++;
    }
  }

  console.log(`\n📊 Resultado Final:`);
  console.log(`   ✅ Sucesso: ${success}`);
  console.log(`   ❌ Falhas: ${failed}`);

  if (success > 0) {
    console.log('\n✅ Migration concluída!');
    console.log('\n🧪 Testando tabela...');
    
    // Testar se a tabela foi criada
    const { data, error } = await supabase.from('access_codes').select('*').limit(1);
    
    if (error) {
      console.error('❌ Erro ao testar tabela:', error.message);
    } else {
      console.log('✅ Tabela access_codes criada com sucesso!');
      console.log(`   Registros: ${data?.length || 0}`);
    }

    // Testar função de gerar código
    console.log('\n🧪 Testando função generate_access_code...');
    const { data: codeData, error: codeError } = await supabase.rpc('generate_access_code', { length: 8 });
    
    if (codeError) {
      console.error('❌ Erro ao testar função:', codeError.message);
    } else {
      console.log(`✅ Função funcionando! Código gerado: ${codeData}`);
    }
  }

  console.log('\n🎉 Processo finalizado!');
}

runMigration().catch(console.error);
