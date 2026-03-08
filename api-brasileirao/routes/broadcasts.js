/**
 * Rota: Transmissões dos jogos
 */

import express from 'express';
import { withCache } from '../services/cache.js';
import { scrapeBroadcasts } from '../scrapers/ge.js';
import { scrapeStreamingPlatforms } from '../scrapers/prime-cazetv.js';

const router = express.Router();

/**
 * GET /api/transmissoes
 * Retorna informações sobre onde assistir aos jogos
 */
router.get('/', async (req, res) => {
  try {
    const broadcasts = await withCache(
      'broadcasts',
      parseInt(process.env.CACHE_TTL_BROADCASTS) || 120,
      scrapeBroadcasts
    );

    res.json({
      broadcasts: broadcasts || [],
      updatedAt: new Date().toISOString()
    });

  } catch (error) {
    console.error('❌ Erro na rota /api/transmissoes:', error);
    res.status(500).json({
      error: 'Erro ao buscar transmissões',
      message: error.message
    });
  }
});

/**
 * GET /api/transmissoes/streaming
 * Retorna jogos transmitidos por Prime Video e CazéTV
 */
router.get('/streaming', async (req, res) => {
  try {
    const platforms = await withCache(
      'streaming_platforms',
      parseInt(process.env.CACHE_TTL_BROADCASTS) || 120,
      scrapeStreamingPlatforms
    );

    res.json({
      primeVideo: platforms?.primeVideo || [],
      cazeTV: platforms?.cazeTV || [],
      total: platforms?.total || 0,
      updatedAt: platforms?.updatedAt || new Date().toISOString()
    });

  } catch (error) {
    console.error('❌ Erro na rota /api/transmissoes/streaming:', error);
    res.status(500).json({
      error: 'Erro ao buscar plataformas de streaming',
      message: error.message
    });
  }
});

/**
 * GET /api/transmissoes/prime-video
 * Retorna apenas jogos do Prime Video
 */
router.get('/prime-video', async (req, res) => {
  try {
    const platforms = await withCache(
      'streaming_platforms',
      parseInt(process.env.CACHE_TTL_BROADCASTS) || 120,
      scrapeStreamingPlatforms
    );

    res.json({
      matches: platforms?.primeVideo || [],
      total: platforms?.primeVideo?.length || 0,
      updatedAt: platforms?.updatedAt || new Date().toISOString()
    });

  } catch (error) {
    console.error('❌ Erro na rota /api/transmissoes/prime-video:', error);
    res.status(500).json({
      error: 'Erro ao buscar jogos do Prime Video',
      message: error.message
    });
  }
});

/**
 * GET /api/transmissoes/cazetv
 * Retorna apenas jogos da CazéTV
 */
router.get('/cazetv', async (req, res) => {
  try {
    const platforms = await withCache(
      'streaming_platforms',
      parseInt(process.env.CACHE_TTL_BROADCASTS) || 120,
      scrapeStreamingPlatforms
    );

    res.json({
      matches: platforms?.cazeTV || [],
      total: platforms?.cazeTV?.length || 0,
      updatedAt: platforms?.updatedAt || new Date().toISOString()
    });

  } catch (error) {
    console.error('❌ Erro na rota /api/transmissoes/cazetv:', error);
    res.status(500).json({
      error: 'Erro ao buscar jogos da CazéTV',
      message: error.message
    });
  }
});

export default router;
