# 🚀 EXECUTE ESTE SQL AGORA!

## ✅ Arquivo .env Criado!

O arquivo `.env` já foi criado com suas credenciais! ✅

## 📋 Passo 1: Execute o SQL no Supabase

1. **Acesse:** https://supabase.com/dashboard/project/ugjnylhmjkyagnyxvenk/sql

2. **Clique em:** "New query"

3. **Cole este SQL:**

```sql
-- Criar tabela api_cache
CREATE TABLE IF NOT EXISTS api_cache (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cache_key TEXT UNIQUE NOT NULL,
  data JSONB NOT NULL,
  expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Criar índices
CREATE INDEX IF NOT EXISTS idx_api_cache_key ON api_cache(cache_key);
CREATE INDEX IF NOT EXISTS idx_api_cache_expires ON api_cache(expires_at);

-- Habilitar RLS
ALTER TABLE api_cache ENABLE ROW LEVEL SECURITY;

-- Remover políticas antigas (se existirem)
DROP POLICY IF EXISTS "Allow public read access" ON api_cache;
DROP POLICY IF EXISTS "Service role can manage cache" ON api_cache;

-- Criar políticas
CREATE POLICY "Allow public read access" ON api_cache FOR SELECT USING (true);
CREATE POLICY "Service role can manage cache" ON api_cache FOR ALL USING (auth.role() = 'service_role');
```

4. **Clique em:** "Run" (ou pressione Ctrl+Enter)

5. **Aguarde:** "Success. No rows returned"

## 🚀 Passo 2: Iniciar a API

```bash
cd api-brasileirao
npm start
```

A API vai rodar em: `http://localhost:3001`

## ✅ Passo 3: Testar

```bash
# Health check
curl http://localhost:3001/health

# Classificação
curl http://localhost:3001/api/tabela

# Transmissões (Prime Video + CazéTV)
curl http://localhost:3001/api/transmissoes/streaming
```

## 🎉 Pronto!

Depois que a API estiver rodando, a página de futebol pode usar os dados atualizados automaticamente!

---

**Tempo total: 2 minutos** ⏱️
