/**
 * Rota: Artilharia do Brasileirão
 */

import express from 'express';
import { withCache } from '../services/cache.js';
import { scrapeScorers } from '../scrapers/cbf.js';

const router = express.Router();

/**
 * GET /api/artilharia
 * Retorna artilheiros do campeonato
 */
router.get('/', async (req, res) => {
  try {
    const scorers = await withCache(
      'scorers',
      parseInt(process.env.CACHE_TTL_SCORERS) || 120,
      scrapeScorers
    );

    if (!scorers || scorers.length === 0) {
      return res.status(404).json({
        error: 'Dados não disponíveis',
        message: 'Não foi possível obter a artilharia no momento.'
      });
    }

    res.json({
      season: 2026,
      competition: 'Brasileirão Série A',
      scorers,
      updatedAt: new Date().toISOString()
    });

  } catch (error) {
    console.error('❌ Erro na rota /api/artilharia:', error);
    res.status(500).json({
      error: 'Erro ao buscar artilharia',
      message: error.message
    });
  }
});

export default router;
