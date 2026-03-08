# 🚀 Guia de Início Rápido - API Brasileirão

## ⚡ Setup em 5 Minutos

### 1️⃣ Executar SQL no Supabase

1. Acesse: https://supabase.com/dashboard/project/ugjnylhmjkyagnyxvenk/sql
2. Clique em "New query"
3. Cole o conteúdo de `supabase/tables.sql`
4. Clique em "Run"
5. Aguarde "Success"

### 2️⃣ Configurar .env

Copie `.env.example` para `.env` e preencha:

```env
SUPABASE_URL=https://ugjnylhmjkyagnyxvenk.supabase.co
SUPABASE_ANON_KEY=sua_chave_aqui
SUPABASE_SERVICE_KEY=sua_service_role_key_aqui
PORT=3001
```

**Onde encontrar as chaves:**
- Acesse: https://supabase.com/dashboard/project/ugjnylhmjkyagnyxvenk/settings/api
- Copie `anon` e `service_role`

### 3️⃣ Instalar e Rodar

```bash
npm install
npm start
```

### 4️⃣ Testar

Abra no navegador: http://localhost:3001

Ou teste endpoints:

```bash
curl http://localhost:3001/api/tabela
curl http://localhost:3001/api/jogos
curl http://localhost:3001/api/times
```

## ✅ Pronto!

API rodando em: `http://localhost:3001`

### Endpoints Disponíveis:

- `GET /api/tabela` - Classificação
- `GET /api/jogos` - Todos os jogos
- `GET /api/jogos/proximos` - Próximos jogos
- `GET /api/jogos/resultados` - Resultados
- `GET /api/artilharia` - Artilheiros
- `GET /api/times` - Lista de times
- `GET /api/times/:id` - Info de um time
- `GET /api/transmissoes` - Onde assistir

## 🔄 Atualização Automática

A API atualiza dados automaticamente a cada 30 minutos via cron jobs.

## 📊 Cache

Dados são cacheados para melhor performance:
- Classificação: 1 hora
- Jogos: 30 minutos
- Artilharia: 2 horas

## 🎯 Integrar no Frontend

No seu React:

```typescript
// services/brasileiraoApi.ts
const API_URL = 'http://localhost:3001/api';

export async function getStandings() {
  const res = await fetch(`${API_URL}/tabela`);
  return res.json();
}

export async function getMatches() {
  const res = await fetch(`${API_URL}/jogos`);
  return res.json();
}

export async function getScorers() {
  const res = await fetch(`${API_URL}/artilharia`);
  return res.json();
}
```

## 🚀 Deploy na Hostinger

1. Upload via FTP ou Git
2. `npm install --production`
3. `npm install -g pm2`
4. `pm2 start server.js --name api-brasileirao`
5. Configurar proxy reverso no painel

## ⚠️ Troubleshooting

**Erro "Cannot find module":**
```bash
npm install
```

**Erro de conexão Supabase:**
- Verifique `.env`
- Confirme que executou SQL

**Cache não funciona:**
- Verifique se tabela `api_cache` foi criada
- Execute SQL novamente

## 📚 Documentação Completa

Veja `README.md` para documentação completa.

---

**Desenvolvido para Red X Streaming** 🎬
