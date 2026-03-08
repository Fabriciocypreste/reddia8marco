/**
 * Rota: Classificação do Brasileirão
 */

import express from 'express';
import { withCache } from '../services/cache.js';
import { scrapeStandings } from '../scrapers/cbf.js';

const router = express.Router();

/**
 * GET /api/tabela
 * Retorna classificação atualizada
 */
router.get('/', async (req, res) => {
  try {
    const standings = await withCache(
      'standings',
      parseInt(process.env.CACHE_TTL_STANDINGS) || 60,
      scrapeStandings
    );

    if (!standings || standings.length === 0) {
      return res.status(404).json({
        error: 'Dados não disponíveis',
        message: 'Não foi possível obter a classificação no momento.'
      });
    }

    res.json({
      season: 2026,
      competition: 'Brasileirão Série A',
      standings,
      updatedAt: new Date().toISOString()
    });

  } catch (error) {
    console.error('❌ Erro na rota /api/tabela:', error);
    res.status(500).json({
      error: 'Erro ao buscar classificação',
      message: error.message
    });
  }
});

export default router;
