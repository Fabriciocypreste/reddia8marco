/**
 * Rota: Jogos do Brasileirão
 */

import express from 'express';
import { withCache } from '../services/cache.js';
import { scrapeUpcomingMatches, scrapeRecentResults } from '../scrapers/cbf.js';

const router = express.Router();

/**
 * GET /api/jogos
 * Retorna todos os jogos (próximos + resultados)
 */
router.get('/', async (req, res) => {
  try {
    const matches = await withCache(
      'matches',
      parseInt(process.env.CACHE_TTL_MATCHES) || 30,
      async () => {
        const upcoming = await scrapeUpcomingMatches();
        const results = await scrapeRecentResults();
        return {
          upcoming: upcoming || [],
          results: results || [],
          updatedAt: new Date().toISOString()
        };
      }
    );

    res.json(matches);

  } catch (error) {
    console.error('❌ Erro na rota /api/jogos:', error);
    res.status(500).json({
      error: 'Erro ao buscar jogos',
      message: error.message
    });
  }
});

/**
 * GET /api/jogos/proximos
 * Retorna apenas próximos jogos
 */
router.get('/proximos', async (req, res) => {
  try {
    const upcoming = await withCache(
      'matches_upcoming',
      parseInt(process.env.CACHE_TTL_MATCHES) || 30,
      scrapeUpcomingMatches
    );

    res.json({
      matches: upcoming || [],
      updatedAt: new Date().toISOString()
    });

  } catch (error) {
    console.error('❌ Erro na rota /api/jogos/proximos:', error);
    res.status(500).json({
      error: 'Erro ao buscar próximos jogos',
      message: error.message
    });
  }
});

/**
 * GET /api/jogos/resultados
 * Retorna apenas resultados recentes
 */
router.get('/resultados', async (req, res) => {
  try {
    const results = await withCache(
      'matches_results',
      parseInt(process.env.CACHE_TTL_MATCHES) || 30,
      scrapeRecentResults
    );

    res.json({
      matches: results || [],
      updatedAt: new Date().toISOString()
    });

  } catch (error) {
    console.error('❌ Erro na rota /api/jogos/resultados:', error);
    res.status(500).json({
      error: 'Erro ao buscar resultados',
      message: error.message
    });
  }
});

export default router;
