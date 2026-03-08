-- Tabela para rate limiting
CREATE TABLE IF NOT EXISTS rate_limit_attempts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    identifier TEXT NOT NULL, -- IP, email, ou device fingerprint
    action_type TEXT NOT NULL CHECK (action_type IN (
        'login',
        'code_validation',
        'password_reset',
        'api_request'
    )),
    attempts INTEGER DEFAULT 1,
    first_attempt TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    last_attempt TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    blocked_until TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Índices
CREATE INDEX IF NOT EXISTS idx_rate_limit_identifier ON rate_limit_attempts(identifier, action_type);
CREATE INDEX IF NOT EXISTS idx_rate_limit_blocked ON rate_limit_attempts(blocked_until);

-- Função para verificar rate limit
CREATE OR REPLACE FUNCTION check_rate_limit(
    p_identifier TEXT,
    p_action_type TEXT,
    p_max_attempts INTEGER DEFAULT 5,
    p_window_minutes INTEGER DEFAULT 15,
    p_block_minutes INTEGER DEFAULT 30
)
RETURNS TABLE(
    allowed BOOLEAN,
    attempts_remaining INTEGER,
    blocked_until TIMESTAMP WITH TIME ZONE,
    message TEXT
) AS $$
DECLARE
    v_record RECORD;
    v_window_start TIMESTAMP WITH TIME ZONE;
BEGIN
    v_window_start := NOW() - (p_window_minutes || ' minutes')::INTERVAL;
    
    -- Buscar registro existente
    SELECT * INTO v_record
    FROM rate_limit_attempts
    WHERE identifier = p_identifier
    AND action_type = p_action_type
    AND last_attempt > v_window_start;
    
    -- Se bloqueado, verificar se ainda está no período de bloqueio
    IF v_record.blocked_until IS NOT NULL AND v_record.blocked_until > NOW() THEN
        RETURN QUERY SELECT 
            FALSE,
            0,
            v_record.blocked_until,
            'Bloqueado temporariamente. Tente novamente em ' || 
            EXTRACT(MINUTE FROM (v_record.blocked_until - NOW())) || ' minutos.';
        RETURN;
    END IF;
    
    -- Se não existe registro ou janela expirou, criar novo
    IF v_record IS NULL OR v_record.last_attempt <= v_window_start THEN
        INSERT INTO rate_limit_attempts (identifier, action_type, attempts)
        VALUES (p_identifier, p_action_type, 1)
        ON CONFLICT (identifier, action_type) 
        DO UPDATE SET 
            attempts = 1,
            first_attempt = NOW(),
            last_attempt = NOW(),
            blocked_until = NULL;
            
        RETURN QUERY SELECT 
            TRUE,
            p_max_attempts - 1,
            NULL::TIMESTAMP WITH TIME ZONE,
            'OK';
        RETURN;
    END IF;
    
    -- Incrementar tentativas
    UPDATE rate_limit_attempts
    SET 
        attempts = attempts + 1,
        last_attempt = NOW(),
        blocked_until = CASE 
            WHEN attempts + 1 >= p_max_attempts 
            THEN NOW() + (p_block_minutes || ' minutes')::INTERVAL
            ELSE NULL
        END
    WHERE identifier = p_identifier
    AND action_type = p_action_type;
    
    -- Se atingiu o limite, bloquear
    IF v_record.attempts + 1 >= p_max_attempts THEN
        RETURN QUERY SELECT 
            FALSE,
            0,
            NOW() + (p_block_minutes || ' minutes')::INTERVAL,
            'Muitas tentativas. Bloqueado por ' || p_block_minutes || ' minutos.';
        RETURN;
    END IF;
    
    -- Ainda permitido
    RETURN QUERY SELECT 
        TRUE,
        p_max_attempts - (v_record.attempts + 1),
        NULL::TIMESTAMP WITH TIME ZONE,
        'OK';
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Adicionar constraint única
ALTER TABLE rate_limit_attempts 
ADD CONSTRAINT unique_identifier_action 
UNIQUE (identifier, action_type);

-- Função para limpar registros antigos
CREATE OR REPLACE FUNCTION cleanup_rate_limit_attempts()
RETURNS void AS $$
BEGIN
    DELETE FROM rate_limit_attempts
    WHERE last_attempt < NOW() - INTERVAL '24 hours';
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Comentários
COMMENT ON TABLE rate_limit_attempts IS 'Rastreia tentativas de ações para rate limiting';
COMMENT ON FUNCTION check_rate_limit IS 'Verifica se ação é permitida baseado em rate limiting';
