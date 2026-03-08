/**
 * Serviço de Atualização de Dados
 * Coordena scraping e atualização do cache
 */

import { scrapeStandings, scrapeUpcomingMatches, scrapeRecentResults, scrapeScorers } from '../scrapers/cbf.js';
import { scrapeBroadcasts } from '../scrapers/ge.js';
import { scrapeGEStandings, scrapeGEMatches, scrapeGEScorers } from '../scrapers/ge-brasileirao.js';
import { scrapeStreamingPlatforms } from '../scrapers/prime-cazetv.js';
import { setCache } from './cache.js';

/**
 * Atualiza classificação
 */
export async function updateStandings() {
  try {
    // Tentar GE Globo primeiro (fonte principal)
    let standings = await scrapeGEStandings();
    
    // Fallback para CBF se GE não retornar dados
    if (!standings || standings.length === 0) {
      console.log('⚠️  GE sem dados, tentando CBF...');
      standings = await scrapeStandings();
    }
    
    if (standings && standings.length > 0) {
      await setCache('standings', standings, parseInt(process.env.CACHE_TTL_STANDINGS) || 60);
      return standings;
    }
    return null;
  } catch (error) {
    console.error('❌ Erro ao atualizar classificação:', error.message);
    return null;
  }
}

/**
 * Atualiza jogos
 */
export async function updateMatches() {
  try {
    // Tentar GE Globo primeiro
    let geMatches = await scrapeGEMatches();
    
    // Separar em próximos e resultados
    const upcoming = geMatches.filter(m => m.status === 'SCHED' || m.status === 'LIVE');
    const results = geMatches.filter(m => m.status === 'FT');
    
    // Fallback para CBF se GE não retornar dados
    if (geMatches.length === 0) {
      console.log('⚠️  GE sem jogos, tentando CBF...');
      const cbfUpcoming = await scrapeUpcomingMatches();
      const cbfResults = await scrapeRecentResults();
      upcoming.push(...(cbfUpcoming || []));
      results.push(...(cbfResults || []));
    }
    
    const matches = {
      upcoming: upcoming || [],
      results: results || [],
      updatedAt: new Date().toISOString()
    };
    
    await setCache('matches', matches, parseInt(process.env.CACHE_TTL_MATCHES) || 30);
    return matches;
  } catch (error) {
    console.error('❌ Erro ao atualizar jogos:', error.message);
    return null;
  }
}

/**
 * Atualiza artilharia
 */
export async function updateScorers() {
  try {
    // Tentar GE Globo primeiro
    let scorers = await scrapeGEScorers();
    
    // Fallback para CBF se GE não retornar dados
    if (!scorers || scorers.length === 0) {
      console.log('⚠️  GE sem artilharia, tentando CBF...');
      scorers = await scrapeScorers();
    }
    
    if (scorers && scorers.length > 0) {
      await setCache('scorers', scorers, parseInt(process.env.CACHE_TTL_SCORERS) || 120);
      return scorers;
    }
    return null;
  } catch (error) {
    console.error('❌ Erro ao atualizar artilharia:', error.message);
    return null;
  }
}

/**
 * Atualiza transmissões
 */
export async function updateBroadcasts() {
  try {
    const broadcasts = await scrapeBroadcasts();
    if (broadcasts && broadcasts.length > 0) {
      await setCache('broadcasts', broadcasts, parseInt(process.env.CACHE_TTL_BROADCASTS) || 120);
      return broadcasts;
    }
    return null;
  } catch (error) {
    console.error('❌ Erro ao atualizar transmissões:', error.message);
    return null;
  }
}

/**
 * Atualiza jogos de plataformas de streaming (Prime Video e CazéTV)
 */
export async function updateStreamingPlatforms() {
  try {
    const platforms = await scrapeStreamingPlatforms();
    if (platforms && platforms.total > 0) {
      await setCache('streaming_platforms', platforms, parseInt(process.env.CACHE_TTL_BROADCASTS) || 120);
      return platforms;
    }
    return null;
  } catch (error) {
    console.error('❌ Erro ao atualizar plataformas de streaming:', error.message);
    return null;
  }
}

/**
 * Atualiza todos os dados
 */
export async function updateAllData() {
  console.log('🔄 Iniciando atualização completa...');
  
  const results = await Promise.allSettled([
    updateStandings(),
    updateMatches(),
    updateScorers(),
    updateBroadcasts(),
    updateStreamingPlatforms()
  ]);
  
  const summary = {
    standings: results[0].status === 'fulfilled' ? '✅' : '❌',
    matches: results[1].status === 'fulfilled' ? '✅' : '❌',
    scorers: results[2].status === 'fulfilled' ? '✅' : '❌',
    broadcasts: results[3].status === 'fulfilled' ? '✅' : '❌',
    streamingPlatforms: results[4].status === 'fulfilled' ? '✅' : '❌',
    timestamp: new Date().toISOString()
  };
  
  console.log('📊 Atualização completa:', summary);
  return summary;
}
