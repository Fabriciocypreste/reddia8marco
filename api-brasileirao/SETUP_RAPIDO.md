# 🚀 Setup Rápido - API Brasileirão

## Passo 1: Executar SQL no Supabase (VOCÊ)

1. Acesse: https://supabase.com/dashboard/project/ugjnylhmjkyagnyxvenk/sql
2. Clique em "New query"
3. Cole o SQL abaixo:

```sql
-- Tabela de cache da API
CREATE TABLE IF NOT EXISTS api_cache (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    cache_key TEXT UNIQUE NOT NULL,
    data JSONB NOT NULL,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Índices para performance
CREATE INDEX IF NOT EXISTS idx_api_cache_key ON api_cache(cache_key);
CREATE INDEX IF NOT EXISTS idx_api_cache_expires ON api_cache(expires_at);

-- RLS
ALTER TABLE api_cache ENABLE ROW LEVEL SECURITY;

-- Política: permitir leitura pública
CREATE POLICY "Allow public read access"
ON api_cache FOR SELECT
USING (true);

-- Política: apenas service_role pode inserir/atualizar
CREATE POLICY "Service role can manage cache"
ON api_cache FOR ALL
USING (auth.role() = 'service_role');
```

4. Clique em "Run"
5. Aguarde "Success"

## Passo 2: Configurar .env

Crie arquivo `.env` em `api-brasileirao/`:

```env
SUPABASE_URL=https://ugjnylhmjkyagnyxvenk.supabase.co
SUPABASE_ANON_KEY=sua_anon_key
SUPABASE_SERVICE_KEY=sua_service_role_key
PORT=3001
NODE_ENV=development
```

**Onde encontrar as chaves:**
- Acesse: https://supabase.com/dashboard/project/ugjnylhmjkyagnyxvenk/settings/api
- Copie `anon` (public) e `service_role`

## Passo 3: Instalar e Rodar

```bash
cd api-brasileirao
npm install
npm start
```

## Passo 4: Testar

```bash
curl http://localhost:3001/health
curl http://localhost:3001/api/tabela
```

## ✅ Pronto!

Agora a página de futebol pode usar a API!
