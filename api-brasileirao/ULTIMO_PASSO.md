# ⚠️ ÚLTIMO PASSO - Execute o SQL

A tabela `api_cache` **NÃO existe** ainda no Supabase.

## 🚀 Execute Agora (30 segundos)

### 1. Abra o SQL Editor do Supabase:
https://supabase.com/dashboard/project/ugjnylhmjkyagnyxvenk/sql

### 2. Cole este SQL:

```sql
CREATE TABLE IF NOT EXISTS api_cache (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cache_key TEXT UNIQUE NOT NULL,
  data JSONB NOT NULL,
  expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_api_cache_key ON api_cache(cache_key);
CREATE INDEX IF NOT EXISTS idx_api_cache_expires ON api_cache(expires_at);

ALTER TABLE api_cache ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow public read access" ON api_cache;
DROP POLICY IF EXISTS "Service role can manage cache" ON api_cache;

CREATE POLICY "Allow public read access" ON api_cache FOR SELECT USING (true);
CREATE POLICY "Service role can manage cache" ON api_cache FOR ALL USING (auth.role() = 'service_role');
```

### 3. Clique em "Run"

### 4. Inicie a API:

```bash
cd api-brasileirao
npm start
```

## ✅ Pronto!

A API estará rodando em `http://localhost:3001` com:
- ✅ Classificação atualizada
- ✅ Jogos (próximos + resultados)
- ✅ Artilharia
- ✅ **Prime Video**
- ✅ **CazéTV**
- ✅ Atualização automática a cada 30min

---

**Arquivo SQL puro:** `create_cache_table.sql` (sem comentários)
