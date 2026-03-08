/**
 * Scraper CBF - Tabela de Classificação e Jogos
 * Fonte: https://www.cbf.com.br/futebol-brasileiro/competicoes/campeonato-brasileiro-serie-a/2026
 */

import axios from 'axios';
import * as cheerio from 'cheerio';
import { findTeamByName } from '../data/teams.js';

const CBF_BASE_URL = 'https://www.cbf.com.br';
const CBF_BRASILEIRAO_URL = 'https://www.cbf.com.br/futebol-brasileiro/noticias/campeonato-brasileiro/serie-a';

/**
 * Scrape da tabela de classificação
 */
export async function scrapeStandings() {
  try {
    console.log('🔍 Scraping CBF - Classificação...');
    
    const { data: html } = await axios.get(CBF_BRASILEIRAO_URL, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
      },
      timeout: 10000
    });

    const $ = cheerio.load(html);
    const standings = [];

    // Seletor da tabela de classificação (ajustar conforme HTML real da CBF)
    $('.classificacao-table tbody tr, .tabela-classificacao tbody tr, table.table tbody tr').each((index, element) => {
      const $row = $(element);
      
      // Extrair dados da linha
      const position = parseInt($row.find('td:nth-child(1), .posicao').text().trim()) || index + 1;
      const teamName = $row.find('td:nth-child(2) .time-nome, .time-nome, .equipe-nome').text().trim();
      const points = parseInt($row.find('td:nth-child(3), .pontos').text().trim()) || 0;
      const played = parseInt($row.find('td:nth-child(4), .jogos').text().trim()) || 0;
      const won = parseInt($row.find('td:nth-child(5), .vitorias').text().trim()) || 0;
      const drawn = parseInt($row.find('td:nth-child(6), .empates').text().trim()) || 0;
      const lost = parseInt($row.find('td:nth-child(7), .derrotas').text().trim()) || 0;
      const goalsFor = parseInt($row.find('td:nth-child(8), .gols-pro').text().trim()) || 0;
      const goalsAgainst = parseInt($row.find('td:nth-child(9), .gols-contra').text().trim()) || 0;

      if (teamName) {
        const team = findTeamByName(teamName);
        
        standings.push({
          position,
          team: team?.name || teamName,
          teamId: team?.id || teamName.toLowerCase().replace(/\s+/g, '-'),
          logo: team?.logo || null,
          logoSvg: team?.logoSvg || null,
          points,
          played,
          won,
          drawn,
          lost,
          goalsFor,
          goalsAgainst,
          goalDifference: goalsFor - goalsAgainst,
          form: [] // Será preenchido depois
        });
      }
    });

    console.log(`✅ Classificação scraped: ${standings.length} times`);
    return standings;

  } catch (error) {
    console.error('❌ Erro ao scrape CBF classificação:', error.message);
    return [];
  }
}

/**
 * Scrape dos próximos jogos
 */
export async function scrapeUpcomingMatches() {
  try {
    console.log('🔍 Scraping CBF - Próximos Jogos...');
    
    const { data: html } = await axios.get(`${CBF_BRASILEIRAO_URL}/jogos`, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
      },
      timeout: 10000
    });

    const $ = cheerio.load(html);
    const matches = [];

    // Seletor dos jogos (ajustar conforme HTML real)
    $('.jogo-item, .partida-item, .match-item').each((index, element) => {
      const $match = $(element);
      
      const homeTeam = $match.find('.time-casa .nome, .home-team').text().trim();
      const awayTeam = $match.find('.time-visitante .nome, .away-team').text().trim();
      const dateStr = $match.find('.data, .match-date').text().trim();
      const timeStr = $match.find('.horario, .match-time').text().trim();
      const venue = $match.find('.estadio, .venue').text().trim();
      const round = parseInt($match.find('.rodada, .round').text().match(/\d+/)?.[0]) || 0;

      if (homeTeam && awayTeam) {
        const homeTeamData = findTeamByName(homeTeam);
        const awayTeamData = findTeamByName(awayTeam);

        matches.push({
          homeTeam: homeTeamData?.name || homeTeam,
          homeTeamId: homeTeamData?.id || homeTeam.toLowerCase().replace(/\s+/g, '-'),
          homeTeamLogo: homeTeamData?.logoSvg || homeTeamData?.logo || null,
          awayTeam: awayTeamData?.name || awayTeam,
          awayTeamId: awayTeamData?.id || awayTeam.toLowerCase().replace(/\s+/g, '-'),
          awayTeamLogo: awayTeamData?.logoSvg || awayTeamData?.logo || null,
          date: dateStr,
          time: timeStr,
          venue: venue || 'A definir',
          round,
          status: 'SCHED'
        });
      }
    });

    console.log(`✅ Próximos jogos scraped: ${matches.length} jogos`);
    return matches;

  } catch (error) {
    console.error('❌ Erro ao scrape CBF jogos:', error.message);
    return [];
  }
}

/**
 * Scrape dos resultados recentes
 */
export async function scrapeRecentResults() {
  try {
    console.log('🔍 Scraping CBF - Resultados...');
    
    const { data: html } = await axios.get(`${CBF_BRASILEIRAO_URL}/resultados`, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
      },
      timeout: 10000
    });

    const $ = cheerio.load(html);
    const results = [];

    $('.jogo-finalizado, .resultado-item, .match-result').each((index, element) => {
      const $match = $(element);
      
      const homeTeam = $match.find('.time-casa .nome').text().trim();
      const awayTeam = $match.find('.time-visitante .nome').text().trim();
      const homeScore = parseInt($match.find('.placar-casa, .home-score').text().trim()) || 0;
      const awayScore = parseInt($match.find('.placar-visitante, .away-score').text().trim()) || 0;
      const dateStr = $match.find('.data').text().trim();
      const round = parseInt($match.find('.rodada').text().match(/\d+/)?.[0]) || 0;

      if (homeTeam && awayTeam) {
        const homeTeamData = findTeamByName(homeTeam);
        const awayTeamData = findTeamByName(awayTeam);

        results.push({
          homeTeam: homeTeamData?.name || homeTeam,
          homeTeamId: homeTeamData?.id || homeTeam.toLowerCase().replace(/\s+/g, '-'),
          homeTeamLogo: homeTeamData?.logoSvg || homeTeamData?.logo || null,
          awayTeam: awayTeamData?.name || awayTeam,
          awayTeamId: awayTeamData?.id || awayTeam.toLowerCase().replace(/\s+/g, '-'),
          awayTeamLogo: awayTeamData?.logoSvg || awayTeamData?.logo || null,
          homeScore,
          awayScore,
          date: dateStr,
          round,
          status: 'FT'
        });
      }
    });

    console.log(`✅ Resultados scraped: ${results.length} jogos`);
    return results;

  } catch (error) {
    console.error('❌ Erro ao scrape CBF resultados:', error.message);
    return [];
  }
}

/**
 * Scrape da artilharia
 */
export async function scrapeScorers() {
  try {
    console.log('🔍 Scraping CBF - Artilharia...');
    
    const { data: html } = await axios.get(`${CBF_BRASILEIRAO_URL}/artilharia`, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
      },
      timeout: 10000
    });

    const $ = cheerio.load(html);
    const scorers = [];

    $('.artilheiro-item, .scorer-item, .top-scorer').each((index, element) => {
      const $scorer = $(element);
      
      const playerName = $scorer.find('.jogador-nome, .player-name').text().trim();
      const teamName = $scorer.find('.time-nome, .team-name').text().trim();
      const goals = parseInt($scorer.find('.gols, .goals').text().trim()) || 0;
      const assists = parseInt($scorer.find('.assistencias, .assists').text().trim()) || 0;

      if (playerName && goals > 0) {
        const teamData = findTeamByName(teamName);

        scorers.push({
          playerName,
          team: teamData?.name || teamName,
          teamId: teamData?.id || teamName.toLowerCase().replace(/\s+/g, '-'),
          teamLogo: teamData?.logoSvg || teamData?.logo || null,
          goals,
          assists
        });
      }
    });

    console.log(`✅ Artilharia scraped: ${scorers.length} jogadores`);
    return scorers;

  } catch (error) {
    console.error('❌ Erro ao scrape CBF artilharia:', error.message);
    return [];
  }
}
