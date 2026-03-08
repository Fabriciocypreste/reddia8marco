# 🏆 API do Brasileirão Série A 2026

API REST completa do Campeonato Brasileiro com scraping de dados oficiais da CBF e GE Globo.

## 🚀 Características

- ✅ **Scraping CBF**: Classificação, jogos, artilharia
- ✅ **Scraping GE Globo**: Transmissões e notícias
- ✅ **Cache inteligente**: PostgreSQL (Supabase)
- ✅ **Atualização automática**: Cron jobs
- ✅ **Logos dos times**: SVG sem fundo (vetorial)
- ✅ **Rate limiting**: 100 req/15min por IP
- ✅ **Leve**: Apenas Cheerio (sem Puppeteer)

## 📋 Requisitos

- Node.js 18+
- Conta Supabase (grátis)
- 512MB RAM (servidor básico)

## 🔧 Instalação

### 1. Instalar dependências

```bash
cd api-brasileirao
npm install
```

### 2. Configurar variáveis de ambiente

Copie `.env.example` para `.env`:

```bash
cp .env.example .env
```

Edite `.env` com suas credenciais do Supabase:

```env
SUPABASE_URL=https://ugjnylhmjkyagnyxvenk.supabase.co
SUPABASE_ANON_KEY=sua_anon_key
SUPABASE_SERVICE_KEY=sua_service_role_key

PORT=3001
NODE_ENV=development
```

### 3. Criar tabela no Supabase

Execute o SQL em `supabase/tables.sql` no Supabase Dashboard:

1. Acesse: https://supabase.com/dashboard/project/ugjnylhmjkyagnyxvenk/sql
2. Cole o conteúdo de `supabase/tables.sql`
3. Execute

### 4. Iniciar servidor

```bash
# Desenvolvimento
npm run dev

# Produção
npm start
```

Servidor rodando em: `http://localhost:3001`

## 📡 Endpoints

### Classificação

```http
GET /api/tabela
```

**Response:**
```json
{
  "season": 2026,
  "competition": "Brasileirão Série A",
  "standings": [
    {
      "position": 1,
      "team": "São Paulo",
      "teamId": "sao-paulo",
      "points": 10,
      "played": 4,
      "won": 3,
      "drawn": 1,
      "lost": 0,
      "goalsFor": 7,
      "goalsAgainst": 2,
      "goalDifference": 5
    }
  ],
  "updatedAt": "2026-02-26T08:00:00Z"
}
```

### Jogos

```http
GET /api/jogos              # Todos os jogos
GET /api/jogos/proximos     # Próximos jogos
GET /api/jogos/resultados   # Resultados recentes
```

**Response:**
```json
{
  "upcoming": [...],
  "results": [...],
  "updatedAt": "2026-02-26T08:00:00Z"
}
```

### Artilharia

```http
GET /api/artilharia
```

**Response:**
```json
{
  "season": 2026,
  "scorers": [
    {
      "playerName": "Gabigol",
      "team": "Flamengo",
      "teamId": "flamengo",
      "goals": 4,
      "assists": 1
    }
  ],
  "updatedAt": "2026-02-26T08:00:00Z"
}
```

### Times

```http
GET /api/times              # Lista todos os times
GET /api/times/:id          # Informações de um time
GET /api/times/:id/logo     # Logo do time (SVG ou PNG)
```

**Response (lista):**
```json
{
  "season": 2026,
  "teams": [
    {
      "id": "flamengo",
      "name": "Flamengo",
      "shortName": "FLA",
      "logo": "https://...",
      "logoSvg": "https://..."
    }
  ],
  "total": 20
}
```

### Transmissões

```http
GET /api/transmissoes              # Todas as transmissões
GET /api/transmissoes/streaming    # Prime Video + CazéTV
GET /api/transmissoes/prime-video  # Apenas Prime Video
GET /api/transmissoes/cazetv       # Apenas CazéTV
```

**Response (todas):**
```json
{
  "broadcasts": [
    {
      "broadcasters": ["Globo", "Premiere", "SporTV", "Prime Video", "CazéTV"],
      "matchInfo": "Flamengo x Palmeiras",
      "source": "GE Globo",
      "link": "https://...",
      "scrapedAt": "2026-02-26T08:00:00Z"
    }
  ],
  "updatedAt": "2026-02-26T08:00:00Z"
}
```

**Response (streaming):**
```json
{
  "primeVideo": [
    {
      "title": "Flamengo x Palmeiras ao vivo",
      "description": "Assista no Prime Video",
      "broadcaster": "Prime Video",
      "link": "https://...",
      "scrapedAt": "2026-02-26T08:00:00Z"
    }
  ],
  "cazeTV": [
    {
      "title": "Corinthians x São Paulo",
      "description": "Transmissão na CazéTV",
      "broadcaster": "CazéTV",
      "link": "https://...",
      "scrapedAt": "2026-02-26T08:00:00Z"
    }
  ],
  "total": 2,
  "updatedAt": "2026-02-26T08:00:00Z"
}
```

### Health Check

```http
GET /health
```

## ⏰ Cron Jobs

A API atualiza dados automaticamente:

- **A cada 30 minutos**: Atualiza todos os dados (classificação, jogos, artilharia, transmissões)
- **A cada 6 horas**: Limpa cache expirado

## 💾 Cache

Dados são cacheados no PostgreSQL (Supabase) com TTL configurável:

- **Classificação**: 60 minutos
- **Jogos**: 30 minutos
- **Artilharia**: 120 minutos
- **Transmissões**: 120 minutos

## 🔐 Segurança

- ✅ Helmet (headers de segurança)
- ✅ CORS habilitado
- ✅ Rate limiting (100 req/15min por IP)
- ✅ User-Agent customizado para scraping
- ✅ Timeout de 10s nas requisições

## 📊 Performance

- **Tamanho**: ~50MB (sem Puppeteer)
- **RAM**: ~50-100MB em uso
- **Latência**: ~50-200ms (com cache)
- **Scraping**: ~500ms por fonte

## 🚀 Deploy na Hostinger

### 1. Upload dos arquivos

Via FTP ou Git:

```bash
git clone <seu-repo>
cd api-brasileirao
```

### 2. Instalar dependências

```bash
npm install --production
```

### 3. Configurar PM2 (manter rodando)

```bash
npm install -g pm2
pm2 start server.js --name "api-brasileirao"
pm2 save
pm2 startup
```

### 4. Configurar proxy reverso

No painel da Hostinger, configure proxy para porta 3001.

## 🧪 Testes

```bash
# Testar endpoint
curl http://localhost:3001/api/tabela

# Health check
curl http://localhost:3001/health
```

## 📝 Logs

```bash
# Ver logs em tempo real
pm2 logs api-brasileirao

# Ver status
pm2 status
```

## 🔄 Atualização Manual

Forçar atualização de dados:

```bash
curl http://localhost:3001/api/tabela
```

Isso força scraping se cache expirou.

## ⚠️ Troubleshooting

### Erro: "Cannot find module"

```bash
npm install
```

### Erro: "ECONNREFUSED" (Supabase)

Verifique credenciais no `.env`

### Cache não expira

Execute SQL para limpar:

```sql
DELETE FROM api_cache WHERE expires_at < NOW();
```

### Scraping retorna vazio

Sites podem ter mudado HTML. Ajuste seletores em:
- `scrapers/cbf.js`
- `scrapers/ge.js`

## 📚 Estrutura do Projeto

```
api-brasileirao/
├── server.js              # Servidor Express
├── package.json
├── .env
├── data/
│   └── teams.js          # Dados dos times + logos
├── scrapers/
│   ├── cbf.js            # Scraping CBF
│   └── ge.js             # Scraping GE Globo
├── services/
│   ├── cache.js          # Sistema de cache
│   └── updater.js        # Atualização de dados
├── routes/
│   ├── standings.js      # Rota /api/tabela
│   ├── matches.js        # Rota /api/jogos
│   ├── scorers.js        # Rota /api/artilharia
│   ├── teams.js          # Rota /api/times
│   └── broadcasts.js     # Rota /api/transmissoes
└── supabase/
    └── tables.sql        # SQL para criar tabelas
```

## 🎯 Próximos Passos

1. ✅ Executar SQL no Supabase
2. ✅ Configurar `.env`
3. ✅ Instalar dependências
4. ✅ Testar localmente
5. ⏳ Deploy na Hostinger

## 📞 Suporte

Se scraping quebrar (sites mudarem HTML), ajuste os seletores CSS em:
- `scrapers/cbf.js` - linhas 20-50
- `scrapers/ge.js` - linhas 25-60

## 🏆 Créditos

- **Dados**: CBF + GE Globo
- **Logos**: CDN público do GE
- **Stack**: Node.js + Express + Cheerio + Supabase

---

**Desenvolvido para Red X Streaming** 🎬
