/**
 * Script para executar migration SQL diretamente no Supabase
 * Usando PostgreSQL client direto
 */

import pg from 'pg';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Configuração do Supabase
const connectionString = 'postgresql://postgres.ugjnylhmjkyagnyxvenk:Fabricio@2025@aws-0-sa-east-1.pooler.supabase.com:6543/postgres';

const { Client } = pg;

async function runMigration() {
  console.log('🚀 Conectando ao Supabase PostgreSQL...\n');

  const client = new Client({
    connectionString,
    ssl: { rejectUnauthorized: false }
  });

  try {
    await client.connect();
    console.log('✅ Conectado ao banco de dados!\n');

    // Ler arquivo SQL
    const sqlPath = path.join(__dirname, 'supabase', 'migrations', 'create_access_codes_table.sql');
    const sqlContent = fs.readFileSync(sqlPath, 'utf8');

    console.log('📄 Executando migration SQL...\n');

    // Executar SQL completo
    await client.query(sqlContent);

    console.log('✅ Migration executada com sucesso!\n');

    // Verificar tabela
    console.log('🧪 Verificando tabela access_codes...');
    const { rows } = await client.query('SELECT COUNT(*) FROM access_codes');
    console.log(`✅ Tabela criada! Registros: ${rows[0].count}\n`);

    // Testar função
    console.log('🧪 Testando função generate_access_code...');
    const { rows: codeRows } = await client.query('SELECT generate_access_code(8) as code');
    console.log(`✅ Função funcionando! Código gerado: ${codeRows[0].code}\n`);

    // Inserir código de teste
    console.log('🧪 Inserindo código de teste...');
    const { rows: testRows } = await client.query(`
      INSERT INTO access_codes (code, type, duration_days, max_uses, expires_at)
      VALUES ('TESTE123', 'trial', 7, 1, NOW() + INTERVAL '7 days')
      ON CONFLICT (code) DO NOTHING
      RETURNING *
    `);
    
    if (testRows.length > 0) {
      console.log(`✅ Código de teste criado: ${testRows[0].code}\n`);
    } else {
      console.log(`⚠️  Código TESTE123 já existe\n`);
    }

    // Testar validação
    console.log('🧪 Testando função validate_and_use_access_code...');
    const { rows: validateRows } = await client.query(`
      SELECT * FROM validate_and_use_access_code('TESTE123')
    `);
    console.log(`✅ Validação funcionando! Resultado:`, validateRows[0]);

    console.log('\n🎉 MIGRATION CONCLUÍDA COM SUCESSO!\n');
    console.log('📋 PRÓXIMOS PASSOS:');
    console.log('1. Acesse: http://localhost:3000/admin/access-codes');
    console.log('2. Gere códigos de acesso');
    console.log('3. Teste o login com código\n');

  } catch (error) {
    console.error('❌ Erro ao executar migration:', error.message);
    console.error('\nDetalhes:', error);
  } finally {
    await client.end();
    console.log('🔌 Conexão fechada.');
  }
}

runMigration();
