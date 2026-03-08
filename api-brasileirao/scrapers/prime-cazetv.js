/**
 * Scraper específico para Prime Video e CazéTV
 * Detecta jogos transmitidos por essas plataformas
 */

import axios from 'axios';
import * as cheerio from 'cheerio';

/**
 * Scrape de jogos do Prime Video
 * Busca na página do GE por menções ao Prime Video
 */
export async function scrapePrimeVideoMatches() {
  try {
    console.log('🔍 Scraping Prime Video - Jogos...');
    
    const searchUrl = 'https://ge.globo.com/busca/?q=prime+video+brasileirao';
    
    const { data: html } = await axios.get(searchUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
      },
      timeout: 10000
    });

    const $ = cheerio.load(html);
    const matches = [];

    // Procurar por artigos sobre Prime Video
    $('article, .widget--info__text-container').each((index, element) => {
      const $article = $(element);
      const title = $article.find('h2, .widget--info__title').text();
      const description = $article.find('p, .widget--info__description').text();
      const link = $article.find('a').first().attr('href');
      
      const fullText = (title + ' ' + description).toLowerCase();
      
      if (fullText.includes('prime video') || fullText.includes('amazon prime')) {
        matches.push({
          title: title.trim(),
          description: description.trim(),
          broadcaster: 'Prime Video',
          link: link || null,
          scrapedAt: new Date().toISOString()
        });
      }
    });

    console.log(`✅ Prime Video: ${matches.length} jogos encontrados`);
    return matches;

  } catch (error) {
    console.error('❌ Erro ao scrape Prime Video:', error.message);
    return [];
  }
}

/**
 * Scrape de jogos da CazéTV
 * Busca na página do GE por menções à CazéTV
 */
export async function scrapeCazeTVMatches() {
  try {
    console.log('🔍 Scraping CazéTV - Jogos...');
    
    const searchUrl = 'https://ge.globo.com/busca/?q=cazetv+brasileirao';
    
    const { data: html } = await axios.get(searchUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
      },
      timeout: 10000
    });

    const $ = cheerio.load(html);
    const matches = [];

    // Procurar por artigos sobre CazéTV
    $('article, .widget--info__text-container').each((index, element) => {
      const $article = $(element);
      const title = $article.find('h2, .widget--info__title').text();
      const description = $article.find('p, .widget--info__description').text();
      const link = $article.find('a').first().attr('href');
      
      const fullText = (title + ' ' + description).toLowerCase();
      
      if (fullText.includes('cazetv') || fullText.includes('cazé tv') || fullText.includes('casimiro')) {
        matches.push({
          title: title.trim(),
          description: description.trim(),
          broadcaster: 'CazéTV',
          link: link || null,
          scrapedAt: new Date().toISOString()
        });
      }
    });

    console.log(`✅ CazéTV: ${matches.length} jogos encontrados`);
    return matches;

  } catch (error) {
    console.error('❌ Erro ao scrape CazéTV:', error.message);
    return [];
  }
}

/**
 * Scrape combinado de Prime Video e CazéTV
 */
export async function scrapeStreamingPlatforms() {
  try {
    console.log('🔍 Scraping plataformas de streaming...');
    
    const [primeMatches, cazeMatches] = await Promise.all([
      scrapePrimeVideoMatches(),
      scrapeCazeTVMatches()
    ]);

    return {
      primeVideo: primeMatches,
      cazeTV: cazeMatches,
      total: primeMatches.length + cazeMatches.length,
      updatedAt: new Date().toISOString()
    };

  } catch (error) {
    console.error('❌ Erro ao scrape plataformas:', error.message);
    return {
      primeVideo: [],
      cazeTV: [],
      total: 0,
      updatedAt: new Date().toISOString()
    };
  }
}
