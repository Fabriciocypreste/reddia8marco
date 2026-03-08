/**
 * Scraper GE Globo - Transmissões e Notícias
 * Fonte: https://ge.globo.com/futebol/brasileirao-serie-a/
 */

import axios from 'axios';
import * as cheerio from 'cheerio';

const GE_BASE_URL = 'https://ge.globo.com';
const GE_BRASILEIRAO_URL = `${GE_BASE_URL}/futebol/brasileirao-serie-a/`;

/**
 * Normaliza nome de broadcaster
 */
function normalizeBroadcaster(text) {
  const normalized = text.toLowerCase();
  
  if (normalized.includes('globo') && !normalized.includes('sportv')) return 'Globo';
  if (normalized.includes('premiere')) return 'Premiere';
  if (normalized.includes('sportv') || normalized.includes('sport tv')) return 'SporTV';
  if (normalized.includes('prime video') || normalized.includes('amazon prime') || normalized.includes('amazon')) return 'Prime Video';
  if (normalized.includes('record')) return 'Record';
  if (normalized.includes('caze') || normalized.includes('cazé') || normalized.includes('cazetv')) return 'CazéTV';
  if (normalized.includes('youtube')) return 'YouTube';
  if (normalized.includes('twitch')) return 'Twitch';
  if (normalized.includes('band')) return 'Band';
  if (normalized.includes('espn')) return 'ESPN';
  
  return text;
}

/**
 * Detecta broadcasters em um texto
 */
function detectBroadcasters(text) {
  const normalized = text.toLowerCase();
  const broadcasters = [];
  
  if (normalized.includes('globo') && !normalized.includes('sportv')) broadcasters.push('Globo');
  if (normalized.includes('premiere')) broadcasters.push('Premiere');
  if (normalized.includes('sportv') || normalized.includes('sport tv')) broadcasters.push('SporTV');
  if (normalized.includes('prime video') || normalized.includes('amazon prime') || normalized.includes('amazon')) broadcasters.push('Prime Video');
  if (normalized.includes('record')) broadcasters.push('Record');
  if (normalized.includes('caze') || normalized.includes('cazé') || normalized.includes('cazetv')) broadcasters.push('CazéTV');
  if (normalized.includes('youtube')) broadcasters.push('YouTube');
  if (normalized.includes('twitch')) broadcasters.push('Twitch');
  if (normalized.includes('band')) broadcasters.push('Band');
  if (normalized.includes('espn')) broadcasters.push('ESPN');
  
  // Remover duplicatas
  return [...new Set(broadcasters)];
}

/**
 * Scrape das transmissões dos jogos
 */
export async function scrapeBroadcasts() {
  try {
    console.log('🔍 Scraping GE - Transmissões...');
    
    // Buscar página de transmissões
    const { data: html } = await axios.get(GE_BRASILEIRAO_URL, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
      },
      timeout: 10000
    });

    const $ = cheerio.load(html);
    const broadcasts = [];

    // Procurar por artigos/notícias sobre transmissões
    $('article, .feed-post-body, .bastian-feed-item').each((index, element) => {
      const $article = $(element);
      const title = $article.find('h2, .feed-post-link, .bastian-feed-item-title').text().toLowerCase();
      
      // Verificar se é sobre transmissões
      if (title.includes('onde assistir') || title.includes('transmissão') || title.includes('transmitir')) {
        const content = $article.text();
        const link = $article.find('a').first().attr('href');
        
        // Extrair informações de transmissão
        const lines = content.split('\n').filter(line => line.trim());
        
        lines.forEach(line => {
          const lowerLine = line.toLowerCase();
          
          // Procurar por padrões de transmissão
          if (lowerLine.includes('transmissão:') || 
              lowerLine.includes('onde assistir:') || 
              lowerLine.includes('assista') ||
              lowerLine.includes('ao vivo')) {
            
            // Usar função detectBroadcasters para capturar todos
            const broadcasters = detectBroadcasters(line);
            
            if (broadcasters.length > 0) {
              broadcasts.push({
                broadcasters,
                matchInfo: title,
                source: 'GE Globo',
                link: link ? (link.startsWith('http') ? link : `${GE_BASE_URL}${link}`) : null,
                scrapedAt: new Date().toISOString()
              });
            }
          }
        });
        
        // Também detectar broadcasters no título e conteúdo completo
        const allBroadcasters = detectBroadcasters(content);
        if (allBroadcasters.length > 0) {
          broadcasts.push({
            broadcasters: allBroadcasters,
            matchInfo: title,
            source: 'GE Globo',
            link: link ? (link.startsWith('http') ? link : `${GE_BASE_URL}${link}`) : null,
            scrapedAt: new Date().toISOString()
          });
        }
      }
    });

    console.log(`✅ Transmissões scraped: ${broadcasts.length} registros`);
    return broadcasts;

  } catch (error) {
    console.error('❌ Erro ao scrape GE transmissões:', error.message);
    return [];
  }
}

/**
 * Scrape de notícias do Brasileirão
 */
export async function scrapeNews(limit = 10) {
  try {
    console.log('🔍 Scraping GE - Notícias...');
    
    const { data: html } = await axios.get(GE_BRASILEIRAO_URL, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
      },
      timeout: 10000
    });

    const $ = cheerio.load(html);
    const news = [];

    $('article, .feed-post-body, .bastian-feed-item').slice(0, limit).each((index, element) => {
      const $article = $(element);
      
      const title = $article.find('h2, .feed-post-link, .bastian-feed-item-title').text().trim();
      const link = $article.find('a').first().attr('href');
      const image = $article.find('img').first().attr('src');
      const summary = $article.find('.feed-post-body-resumo, p').first().text().trim();
      
      if (title && link) {
        news.push({
          title,
          link: link.startsWith('http') ? link : `${GE_BASE_URL}${link}`,
          image: image || null,
          summary: summary || null,
          source: 'GE Globo',
          scrapedAt: new Date().toISOString()
        });
      }
    });

    console.log(`✅ Notícias scraped: ${news.length} artigos`);
    return news;

  } catch (error) {
    console.error('❌ Erro ao scrape GE notícias:', error.message);
    return [];
  }
}
