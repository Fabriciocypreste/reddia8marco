/**
 * Utilitário para debug de logos de canais
 * Verifica se as URLs das logos são válidas e carregam corretamente
 */

import { logger } from './logger';

interface LogoTestResult {
  channelName: string;
  logoUrl: string;
  status: 'ok' | 'error' | 'empty';
  error?: string;
}

/**
 * Testa se uma URL de logo é válida e carrega
 */
export async function testLogoUrl(url: string): Promise<boolean> {
  if (!url) return false;
  
  try {
    const response = await fetch(url, { method: 'HEAD', mode: 'no-cors' });
    return true; // Se não deu erro, assume que está OK
  } catch (error) {
    return false;
  }
}

/**
 * Testa as logos de uma lista de canais
 */
export async function testChannelLogos(channels: Array<{ name: string; logo: string }>, maxToTest = 10): Promise<LogoTestResult[]> {
  const results: LogoTestResult[] = [];
  const toTest = channels.slice(0, maxToTest);
  
  logger.log(`[LogoDebug] Testando ${toTest.length} logos de canais...`);
  
  for (const channel of toTest) {
    if (!channel.logo) {
      results.push({
        channelName: channel.name,
        logoUrl: '',
        status: 'empty'
      });
      continue;
    }
    
    const isValid = await testLogoUrl(channel.logo);
    
    results.push({
      channelName: channel.name,
      logoUrl: channel.logo,
      status: isValid ? 'ok' : 'error',
      error: isValid ? undefined : 'Falha ao carregar'
    });
  }
  
  const okCount = results.filter(r => r.status === 'ok').length;
  const errorCount = results.filter(r => r.status === 'error').length;
  const emptyCount = results.filter(r => r.status === 'empty').length;
  
  logger.log(`[LogoDebug] Resultados: ${okCount} OK, ${errorCount} com erro, ${emptyCount} vazias`);
  
  // Log de exemplos
  const firstOk = results.find(r => r.status === 'ok');
  const firstError = results.find(r => r.status === 'error');
  
  if (firstOk) {
    logger.log(`[LogoDebug] Exemplo OK: "${firstOk.channelName}" -> ${firstOk.logoUrl.substring(0, 80)}...`);
  }
  
  if (firstError) {
    logger.warn(`[LogoDebug] Exemplo ERRO: "${firstError.channelName}" -> ${firstError.logoUrl.substring(0, 80)}...`);
  }
  
  return results;
}

/**
 * Verifica se uma URL de logo está acessível via Image
 */
export function testLogoWithImage(url: string): Promise<boolean> {
  return new Promise((resolve) => {
    if (!url) {
      resolve(false);
      return;
    }
    
    const img = new Image();
    img.onload = () => resolve(true);
    img.onerror = () => resolve(false);
    img.src = url;
    
    // Timeout de 5 segundos
    setTimeout(() => resolve(false), 5000);
  });
}

/**
 * Analisa URLs de logos e identifica padrões
 */
export function analyzeLogoUrls(channels: Array<{ name: string; logo: string }>): void {
  const urls = channels.filter(c => c.logo).map(c => c.logo);
  
  if (urls.length === 0) {
    logger.warn('[LogoDebug] Nenhuma URL de logo encontrada!');
    return;
  }
  
  // Identificar domínios
  const domains = new Set<string>();
  const protocols = new Set<string>();
  
  urls.forEach(url => {
    try {
      const parsed = new URL(url);
      domains.add(parsed.hostname);
      protocols.add(parsed.protocol);
    } catch (e) {
      logger.warn(`[LogoDebug] URL inválida: ${url.substring(0, 50)}...`);
    }
  });
  
  logger.log('[LogoDebug] Análise de URLs:');
  logger.log(`  - Total de URLs: ${urls.length}`);
  logger.log(`  - Domínios únicos: ${Array.from(domains).join(', ')}`);
  logger.log(`  - Protocolos: ${Array.from(protocols).join(', ')}`);
  logger.log(`  - Exemplo de URL: ${urls[0].substring(0, 100)}...`);
}
