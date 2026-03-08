/**
 * Stream Tokens - Tokens JWT com HMAC SHA256 para URLs de streaming
 * Previne acesso direto a vídeos sem autenticação
 * Usa Web Crypto API nativa (sem dependências externas)
 */

import { getDeviceFingerprint } from './deviceFingerprint';

interface StreamTokenPayload {
  userId: string;
  mediaId: string;
  mediaType: 'movie' | 'series';
  deviceFingerprint: string;
  expiresAt: number;
  iat: number; // issued at
  jti: string; // JWT ID (único por token)
}

/**
 * Base64 URL-safe encode (RFC 4648)
 */
function base64UrlEncode(str: string): string {
  return btoa(str)
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=/g, '');
}

/**
 * Base64 URL-safe decode
 */
function base64UrlDecode(str: string): string {
  let base64 = str.replace(/-/g, '+').replace(/_/g, '/');
  while (base64.length % 4) {
    base64 += '=';
  }
  return atob(base64);
}

/**
 * Converte ArrayBuffer para hex string
 */
function ab2hex(buffer: ArrayBuffer): string {
  return Array.from(new Uint8Array(buffer))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
}

/**
 * Gera HMAC SHA256 usando Web Crypto API
 */
async function hmacSha256(message: string, secret: string): Promise<string> {
  const encoder = new TextEncoder();
  const keyData = encoder.encode(secret);
  const messageData = encoder.encode(message);

  const key = await crypto.subtle.importKey(
    'raw',
    keyData,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );

  const signature = await crypto.subtle.sign('HMAC', key, messageData);
  return ab2hex(signature);
}

/**
 * Gera um token JWT com HMAC SHA256
 */
async function generateJWT(payload: StreamTokenPayload, secret: string): Promise<string> {
  // Header
  const header = {
    alg: 'HS256',
    typ: 'JWT',
  };
  
  const encodedHeader = base64UrlEncode(JSON.stringify(header));
  const encodedPayload = base64UrlEncode(JSON.stringify(payload));
  
  // Criar assinatura HMAC SHA256
  const message = `${encodedHeader}.${encodedPayload}`;
  const signature = await hmacSha256(message, secret);
  const encodedSignature = base64UrlEncode(signature);
  
  return `${encodedHeader}.${encodedPayload}.${encodedSignature}`;
}

/**
 * Valida um token JWT com HMAC SHA256
 */
async function validateJWT(token: string, secret: string): Promise<StreamTokenPayload | null> {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) {
      // Token malformado - não logar em produção
      return null;
    }
    
    const [encodedHeader, encodedPayload, encodedSignature] = parts;
    
    // Verificar assinatura
    const message = `${encodedHeader}.${encodedPayload}`;
    const expectedSignature = await hmacSha256(message, secret);
    const expectedEncodedSignature = base64UrlEncode(expectedSignature);
    
    if (encodedSignature !== expectedEncodedSignature) {
      // Assinatura inválida - não logar em produção
      return null;
    }
    
    // Decodificar payload
    const payloadJson = base64UrlDecode(encodedPayload);
    const payload: StreamTokenPayload = JSON.parse(payloadJson);
    
    // Verificar expiração
    if (payload.expiresAt < Date.now()) {
      // Token expirado - não logar em produção
      return null;
    }
    
    // Verificar device fingerprint
    const currentFingerprint = getDeviceFingerprint();
    if (payload.deviceFingerprint !== currentFingerprint) {
      // Dispositivo diferente - não logar em produção
      return null;
    }
    
    return payload;
  } catch {
    // Erro de validação - não logar em produção
    return null;
  }
}

/**
 * Gera ID único para o token (jti)
 */
function generateJti(): string {
  return `${Date.now()}-${Math.random().toString(36).substring(2, 15)}`;
}

/**
 * Gera token para streaming de vídeo
 * @param userId ID do usuário
 * @param mediaId ID do vídeo/série
 * @param mediaType Tipo de mídia
 * @param expirationMinutes Tempo de expiração em minutos (padrão: 30)
 */
export async function generateStreamToken(
  userId: string,
  mediaId: string,
  mediaType: 'movie' | 'series',
  expirationMinutes: number = 30
): Promise<string> {
  const deviceFingerprint = getDeviceFingerprint();
  const now = Date.now();
  const expiresAt = now + (expirationMinutes * 60 * 1000);
  
  const payload: StreamTokenPayload = {
    userId,
    mediaId,
    mediaType,
    deviceFingerprint,
    expiresAt,
    iat: now,
    jti: generateJti(),
  };
  
  // Secret key da variável de ambiente (OBRIGATÓRIO em produção)
  const secret = import.meta.env.VITE_STREAM_TOKEN_SECRET;
  if (!secret) {
    throw new Error('VITE_STREAM_TOKEN_SECRET não configurado. Defina no .env antes de usar geração de tokens.');
  }
  
  const token = await generateJWT(payload, secret);
  
  if (import.meta.env.DEV) {
    console.log('🎫 Token de streaming gerado:', {
      mediaId,
      expiresIn: `${expirationMinutes} minutos`,
      expiresAt: new Date(expiresAt).toLocaleString('pt-BR'),
      jti: payload.jti,
    });
  }
  
  return token;
}

/**
 * Valida token de streaming
 */
export async function validateStreamToken(token: string): Promise<StreamTokenPayload | null> {
  const secret = import.meta.env.VITE_STREAM_TOKEN_SECRET;
  if (!secret) {
    throw new Error('VITE_STREAM_TOKEN_SECRET não configurado.');
  }
  return await validateJWT(token, secret);
}

/**
 * Adiciona token a uma URL de streaming
 */
export function addTokenToStreamUrl(url: string, token: string): string {
  const separator = url.includes('?') ? '&' : '?';
  return `${url}${separator}token=${encodeURIComponent(token)}`;
}

/**
 * Extrai token de uma URL
 */
export function extractTokenFromUrl(url: string): string | null {
  try {
    const urlObj = new URL(url);
    return urlObj.searchParams.get('token');
  } catch {
    return null;
  }
}

/**
 * Verifica se URL tem token válido
 */
export async function hasValidToken(url: string): Promise<boolean> {
  const token = extractTokenFromUrl(url);
  if (!token) return false;
  
  const payload = await validateStreamToken(token);
  return payload !== null;
}

/**
 * Gera URL assinada com expiração
 */
export async function generateSignedUrl(
  baseUrl: string,
  userId: string,
  mediaId: string,
  mediaType: 'movie' | 'series',
  expirationMinutes: number = 30
): Promise<string> {
  const token = await generateStreamToken(userId, mediaId, mediaType, expirationMinutes);
  return addTokenToStreamUrl(baseUrl, token);
}
