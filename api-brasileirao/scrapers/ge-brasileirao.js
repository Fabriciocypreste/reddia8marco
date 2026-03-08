/**
 * Scraper GE Globo - Brasileirão Série A
 * Fonte principal: https://ge.globo.com/futebol/brasileirao-serie-a/
 * Contém: Tabela, Rodadas, Artilharia
 */

import axios from 'axios';
import * as cheerio from 'cheerio';
import { findTeamByName } from '../data/teams.js';

const GE_BRASILEIRAO_URL = 'https://ge.globo.com/futebol/brasileirao-serie-a/';

/**
 * Scrape da tabela de classificação do GE
 */
export async function scrapeGEStandings() {
  try {
    console.log('🔍 Scraping GE - Classificação...');
    
    const { data: html } = await axios.get(GE_BRASILEIRAO_URL, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
      },
      timeout: 15000
    });

    const $ = cheerio.load(html);
    const standings = [];

    // Procurar pela tabela de classificação
    $('.tabela-times tbody tr, .classificacao__tabela tbody tr, table tbody tr').each((index, element) => {
      const $row = $(element);
      
      const position = parseInt($row.find('.tabela-times__posicao, .classificacao__posicao, td:first-child').text().trim()) || index + 1;
      const teamName = $row.find('.tabela-times__nome, .classificacao__equipe, .time-nome').text().trim();
      const points = parseInt($row.find('.tabela-times__pontos, .classificacao__pontos').text().trim()) || 0;
      const played = parseInt($row.find('.tabela-times__jogos, td').eq(2).text().trim()) || 0;
      const won = parseInt($row.find('.tabela-times__vitorias, td').eq(3).text().trim()) || 0;
      const drawn = parseInt($row.find('.tabela-times__empates, td').eq(4).text().trim()) || 0;
      const lost = parseInt($row.find('.tabela-times__derrotas, td').eq(5).text().trim()) || 0;
      const goalsFor = parseInt($row.find('.tabela-times__gols-pro, td').eq(6).text().trim()) || 0;
      const goalsAgainst = parseInt($row.find('.tabela-times__gols-contra, td').eq(7).text().trim()) || 0;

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
          form: []
        });
      }
    });

    console.log(`✅ GE Classificação: ${standings.length} times`);
    return standings;

  } catch (error) {
    console.error('❌ Erro ao scrape GE classificação:', error.message);
    return [];
  }
}

/**
 * Scrape dos jogos/rodadas do GE
 */
export async function scrapeGEMatches() {
  try {
    console.log('🔍 Scraping GE - Jogos...');
    
    const { data: html } = await axios.get(GE_BRASILEIRAO_URL, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
      },
      timeout: 15000
    });

    const $ = cheerio.load(html);
    const matches = [];

    // Procurar pelos jogos
    $('.lista-de-jogos__jogo, .jogo-ao-vivo, .partida').each((index, element) => {
      const $match = $(element);
      
      const homeTeam = $match.find('.placar-ao-vivo__equipe--mandante .placar-ao-vivo__equipe-nome, .time-casa').text().trim();
      const awayTeam = $match.find('.placar-ao-vivo__equipe--visitante .placar-ao-vivo__equipe-nome, .time-visitante').text().trim();
      const homeScore = parseInt($match.find('.placar-ao-vivo__placar--mandante, .placar-casa').text().trim()) || 0;
      const awayScore = parseInt($match.find('.placar-ao-vivo__placar--visitante, .placar-visitante').text().trim()) || 0;
      const dateStr = $match.find('.jogo__data, .data-jogo').text().trim();
      const timeStr = $match.find('.jogo__horario, .horario-jogo').text().trim();
      const status = $match.find('.jogo__status, .status-jogo').text().trim();

      if (homeTeam && awayTeam) {
        const homeTeamData = findTeamByName(homeTeam);
        const awayTeamData = findTeamByName(awayTeam);

        let matchStatus = 'SCHED';
        if (status.toLowerCase().includes('encerrado') || status.toLowerCase().includes('final')) {
          matchStatus = 'FT';
        } else if (status.toLowerCase().includes('ao vivo') || status.toLowerCase().includes('tempo')) {
          matchStatus = 'LIVE';
        }

        matches.push({
          homeTeam: homeTeamData?.name || homeTeam,
          homeTeamId: homeTeamData?.id || homeTeam.toLowerCase().replace(/\s+/g, '-'),
          homeTeamLogo: homeTeamData?.logoSvg || homeTeamData?.logo || null,
          awayTeam: awayTeamData?.name || awayTeam,
          awayTeamId: awayTeamData?.id || awayTeam.toLowerCase().replace(/\s+/g, '-'),
          awayTeamLogo: awayTeamData?.logoSvg || awayTeamData?.logo || null,
          homeScore,
          awayScore,
          date: dateStr,
          time: timeStr,
          status: matchStatus,
          venue: 'A definir'
        });
      }
    });

    console.log(`✅ GE Jogos: ${matches.length} partidas`);
    return matches;

  } catch (error) {
    console.error('❌ Erro ao scrape GE jogos:', error.message);
    return [];
  }
}

/**
 * Scrape da artilharia do GE
 */
export async function scrapeGEScorers() {
  try {
    console.log('🔍 Scraping GE - Artilharia...');
    
    const { data: html } = await axios.get(GE_BRASILEIRAO_URL, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
      },
      timeout: 15000
    });

    const $ = cheerio.load(html);
    const scorers = [];

    // Procurar pela tabela de artilharia
    $('.artilharia__item, .artilheiro, .top-scorer').each((index, element) => {
      const $scorer = $(element);
      
      const playerName = $scorer.find('.artilharia__nome, .jogador-nome, .player-name').text().trim();
      const teamName = $scorer.find('.artilharia__time, .time-nome, .team-name').text().trim();
      const goals = parseInt($scorer.find('.artilharia__gols, .gols, .goals').text().trim()) || 0;

      if (playerName && goals > 0) {
        const teamData = findTeamByName(teamName);

        scorers.push({
          playerName,
          team: teamData?.name || teamName,
          teamId: teamData?.id || teamName.toLowerCase().replace(/\s+/g, '-'),
          teamLogo: teamData?.logoSvg || teamData?.logo || null,
          goals,
          assists: 0
        });
      }
    });

    console.log(`✅ GE Artilharia: ${scorers.length} jogadores`);
    return scorers;

  } catch (error) {
    console.error('❌ Erro ao scrape GE artilharia:', error.message);
    return [];
  }
}
