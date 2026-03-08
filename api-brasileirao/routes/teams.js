/**
 * Rota: Times do Brasileirão
 */

import express from 'express';
import { BRASILEIRAO_TEAMS, findTeamByName, getTeamLogo } from '../data/teams.js';

const router = express.Router();

/**
 * GET /api/times
 * Retorna lista de todos os times
 */
router.get('/', (req, res) => {
  try {
    res.json({
      season: 2026,
      competition: 'Brasileirão Série A',
      teams: BRASILEIRAO_TEAMS,
      total: BRASILEIRAO_TEAMS.length
    });
  } catch (error) {
    console.error('❌ Erro na rota /api/times:', error);
    res.status(500).json({
      error: 'Erro ao buscar times',
      message: error.message
    });
  }
});

/**
 * GET /api/times/:id
 * Retorna informações de um time específico
 */
router.get('/:id', (req, res) => {
  try {
    const team = findTeamByName(req.params.id);
    
    if (!team) {
      return res.status(404).json({
        error: 'Time não encontrado',
        message: `Time "${req.params.id}" não encontrado no Brasileirão 2026`
      });
    }

    res.json(team);
  } catch (error) {
    console.error('❌ Erro na rota /api/times/:id:', error);
    res.status(500).json({
      error: 'Erro ao buscar time',
      message: error.message
    });
  }
});

/**
 * GET /api/times/:id/logo
 * Retorna URL da logo do time
 */
router.get('/:id/logo', (req, res) => {
  try {
    const format = req.query.format || 'svg';
    const logo = getTeamLogo(req.params.id, format);
    
    if (!logo) {
      return res.status(404).json({
        error: 'Logo não encontrada',
        message: `Logo do time "${req.params.id}" não encontrada`
      });
    }

    res.json({ logo, format });
  } catch (error) {
    console.error('❌ Erro na rota /api/times/:id/logo:', error);
    res.status(500).json({
      error: 'Erro ao buscar logo',
      message: error.message
    });
  }
});

export default router;
