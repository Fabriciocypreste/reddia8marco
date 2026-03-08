import { createClient } from '@supabase/supabase-js';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const SUPABASE_URL = 'https://ugjnylhmjkyagnyxvenk.supabase.co';
const SERVICE_ROLE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVnam55bGhtamt5YWdueXh2ZW5rIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc3MDgzNDc3NCwiZXhwIjoyMDg2NDEwNzc0fQ.FJ9UcmtjidjDYLs6OrzA-Ihnz_ylJ43tcA2xAgPMqq0';

const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY);

async function executeGrantPermissions() {
  console.log('🔧 Executando GRANT EXECUTE para funções RPC...\n');
  
  try {
    const sqlPath = join(__dirname, 'supabase', 'migrations', 'add_rpc_permissions.sql');
    const sql = readFileSync(sqlPath, 'utf-8');
    
    console.log('📋 SQL a executar:');
    console.log(sql);
    console.log('\n⚠️  IMPORTANTE: Execute este SQL manualmente no Supabase Dashboard');
    console.log('    SQL Editor → New query → Cole o SQL acima → Run\n');
    
    console.log('📍 URL: https://supabase.com/dashboard/project/ugjnylhmjkyagnyxvenk/sql\n');
    
  } catch (error) {
    console.error('❌ Erro:', error.message);
  }
}

executeGrantPermissions();
