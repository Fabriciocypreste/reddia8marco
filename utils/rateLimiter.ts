/**
 * Rate Limiter - Cliente para verificar rate limiting
 */

import { supabase } from '../services/supabaseService';
import { getDeviceFingerprint } from './deviceFingerprint';
import { logRateLimitExceeded } from './securityLogger';
import { logger } from './logger';

export type RateLimitAction = 'login' | 'code_validation' | 'password_reset' | 'api_request';

interface RateLimitResult {
  allowed: boolean;
  attemptsRemaining: number;
  blockedUntil: string | null;
  message: string;
}

/**
 * Verifica rate limit para uma ação
 */
export async function checkRateLimit(
  identifier: string,
  actionType: RateLimitAction,
  maxAttempts: number = 5,
  windowMinutes: number = 15,
  blockMinutes: number = 30
): Promise<RateLimitResult> {
  try {
    const { data, error } = await supabase.rpc('check_rate_limit', {
      p_identifier: identifier,
      p_action_type: actionType,
      p_max_attempts: maxAttempts,
      p_window_minutes: windowMinutes,
      p_block_minutes: blockMinutes,
    });

    if (error) {
      logger.error('Erro ao verificar rate limit:', error);
      // Em caso de erro, permitir (fail open)
      return {
        allowed: true,
        attemptsRemaining: maxAttempts,
        blockedUntil: null,
        message: 'OK',
      };
    }

    const result = data[0];

    // Se bloqueado, registrar log
    if (!result.allowed) {
      await logRateLimitExceeded(identifier, actionType);
    }

    return {
      allowed: result.allowed,
      attemptsRemaining: result.attempts_remaining,
      blockedUntil: result.blocked_until,
      message: result.message,
    };
  } catch (error) {
    logger.error('Erro ao verificar rate limit:', error);
    // Em caso de erro, permitir (fail open)
    return {
      allowed: true,
      attemptsRemaining: maxAttempts,
      blockedUntil: null,
      message: 'OK',
    };
  }
}

/**
 * Verifica rate limit para login
 */
export async function checkLoginRateLimit(email: string): Promise<RateLimitResult> {
  return checkRateLimit(email.toLowerCase(), 'login', 5, 15, 30);
}

/**
 * Verifica rate limit para validação de código
 */
export async function checkCodeValidationRateLimit(): Promise<RateLimitResult> {
  const fingerprint = getDeviceFingerprint();
  return checkRateLimit(fingerprint, 'code_validation', 10, 15, 30);
}

/**
 * Verifica rate limit para reset de senha
 */
export async function checkPasswordResetRateLimit(email: string): Promise<RateLimitResult> {
  return checkRateLimit(email.toLowerCase(), 'password_reset', 3, 60, 60);
}

/**
 * Formata mensagem de bloqueio para o usuário
 */
export function formatRateLimitMessage(result: RateLimitResult): string {
  if (result.allowed) {
    if (result.attemptsRemaining <= 2) {
      return `Atenção: Restam ${result.attemptsRemaining} tentativa(s)`;
    }
    return '';
  }

  if (result.blockedUntil) {
    const blockedUntil = new Date(result.blockedUntil);
    const minutesRemaining = Math.ceil((blockedUntil.getTime() - Date.now()) / 60000);
    return `Muitas tentativas. Tente novamente em ${minutesRemaining} minuto(s).`;
  }

  return result.message;
}
