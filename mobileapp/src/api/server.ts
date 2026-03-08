/**
 * API do Brasileirão Série A 2026
 * Servidor Express com scraping CBF + GE Globo
 */

import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import dotenv from 'dotenv';
import cron from 'node-cron';

// Routes
import standingsRouter from './routes/standings.js';
import matchesRouter from './routes/matches.js';
import scorersRouter from './routes/scorers.js';
import teamsRouter from './routes/teams.js';
import broadcastsRouter from './routes/broadcasts.js';

// Services
import { cleanExpiredCache } from './services/cache.js';
import { updateAllData } from './services/updater.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// Middlewares
app.use(helmet());
app.use(cors());
app.use(express.json());

// Rate limiting simples
const rateLimitMap = new Map();

// Limpeza automática do rate limit a cada 10 minutos
setInterval(() => {
  const now = Date.now();
  for (const [ip, record] of rateLimitMap.entries()) {
    if (now > record.resetTime) {
      rateLimitMap.delete(ip);
    }
  }
}, 10 * 60 * 1000);

app.use((req, res, next) => {
  const ip = req.ip;
  const now = Date.now();
  const windowMs = 15 * 60 * 1000; // 15 min
  const maxRequests = 100;

  if (!rateLimitMap.has(ip)) {
    rateLimitMap.set(ip, { count: 1, resetTime: now + windowMs });
    return next();
  }

  const record = rateLimitMap.get(ip);
  if (now > record.resetTime) {
    record.count = 1;
    record.resetTime = now + windowMs;
    return next();
  }

  if (record.count >= maxRequests) {
    return res.status(429).json({ 
      error: 'Too many requests',
      message: 'Por favor, aguarde alguns minutos antes de tentar novamente.'
    });
  }

  record.count++;
  next();
});

// Logger
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
  next();
});

// Routes
app.use('/api/tabela', standingsRouter);
app.use('/api/jogos', matchesRouter);
app.use('/api/artilharia', scorersRouter);
app.use('/api/times', teamsRouter);
app.use('/api/transmissoes', broadcastsRouter);

// Health check
app.get('/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  });
});

// Root
app.get('/', (req, res) => {
  res.json({
    name: 'API Brasileirão Série A 2026',
    version: '1.0.0',
    endpoints: {
      standings: '/api/tabela',
      matches: '/api/jogos',
      scorers: '/api/artilharia',
      teams: '/api/times',
      broadcasts: '/api/transmissoes'
    }
  });
});

// Error handler
app.use((err, req, res, next) => {
  console.error('❌ Error:', err);
  res.status(500).json({ 
    error: 'Internal server error',
    message: err.message 
  });
});

// 404
app.use((req, res) => {
  res.status(404).json({ error: 'Not found' });
});

// Cron Jobs
if (process.env.NODE_ENV !== 'test') {
  // Atualizar dados - a cada 30 minutos
  cron.schedule('*/30 * * * *', async () => {
    console.log('🔄 Cron: Atualizando dados...');
    await updateAllData();
  });

  // Limpar cache expirado - a cada 6 horas
  cron.schedule('0 */6 * * *', async () => {
    console.log('🧹 Cron: Limpando cache expirado...');
    await cleanExpiredCache();
  });

  console.log('⏰ Cron jobs agendados');
}

// Start server
app.listen(PORT, () => {
  console.log(`🚀 API Brasileirão rodando em http://localhost:${PORT}`);
  console.log(`📊 Ambiente: ${process.env.NODE_ENV || 'development'}`);
  
  // Atualizar dados na inicialização
  if (process.env.NODE_ENV !== 'test') {
    setTimeout(() => {
      console.log('🔄 Atualizando dados iniciais...');
      updateAllData();
    }, 2000);
  }
});

export default app;
