-- Tabela de códigos de acesso para login/teste
CREATE TABLE IF NOT EXISTS access_codes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code TEXT UNIQUE NOT NULL,
    type TEXT NOT NULL CHECK (type IN ('trial', 'full', 'reseller')),
    duration_days INTEGER NOT NULL DEFAULT 7,
    max_uses INTEGER, -- NULL = ilimitado
    current_uses INTEGER NOT NULL DEFAULT 0,
    created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    expires_at TIMESTAMPTZ,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    metadata JSONB DEFAULT '{}'::jsonb,
    
    -- Índices para performance
    CONSTRAINT valid_uses CHECK (current_uses >= 0 AND (max_uses IS NULL OR current_uses <= max_uses))
);

-- Índices
CREATE INDEX IF NOT EXISTS idx_access_codes_code ON access_codes(code);
CREATE INDEX IF NOT EXISTS idx_access_codes_active ON access_codes(is_active) WHERE is_active = TRUE;
CREATE INDEX IF NOT EXISTS idx_access_codes_created_by ON access_codes(created_by);
CREATE INDEX IF NOT EXISTS idx_access_codes_expires_at ON access_codes(expires_at);

-- RLS (Row Level Security)
ALTER TABLE access_codes ENABLE ROW LEVEL SECURITY;

-- Políticas RLS
-- Admin pode ver/criar/editar todos os códigos
CREATE POLICY "Admin full access to access_codes"
ON access_codes
FOR ALL
TO authenticated
USING (
    EXISTS (
        SELECT 1 FROM auth.users
        WHERE auth.users.id = auth.uid()
        AND auth.users.raw_user_meta_data->>'role' = 'admin'
    )
);

-- Usuários autenticados podem validar códigos (SELECT apenas)
CREATE POLICY "Users can validate access codes"
ON access_codes
FOR SELECT
TO authenticated
USING (is_active = TRUE AND (expires_at IS NULL OR expires_at > NOW()));

-- Função para gerar código aleatório
CREATE OR REPLACE FUNCTION generate_access_code(length INTEGER DEFAULT 8)
RETURNS TEXT AS $$
DECLARE
    chars TEXT := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; -- Remove letras/números confusos (I, O, 0, 1)
    result TEXT := '';
    i INTEGER;
BEGIN
    FOR i IN 1..length LOOP
        result := result || substr(chars, floor(random() * length(chars) + 1)::int, 1);
    END LOOP;
    RETURN result;
END;
$$ LANGUAGE plpgsql;

-- Função para validar e usar código
CREATE OR REPLACE FUNCTION validate_and_use_access_code(code_input TEXT)
RETURNS TABLE(
    success BOOLEAN,
    message TEXT,
    code_data JSONB
) AS $$
DECLARE
    code_record RECORD;
BEGIN
    -- Buscar código
    SELECT * INTO code_record
    FROM access_codes
    WHERE code = UPPER(code_input)
    AND is_active = TRUE
    AND (expires_at IS NULL OR expires_at > NOW())
    FOR UPDATE; -- Lock para evitar race condition

    -- Código não encontrado ou inválido
    IF NOT FOUND THEN
        RETURN QUERY SELECT FALSE, 'Código inválido ou expirado'::TEXT, NULL::JSONB;
        RETURN;
    END IF;

    -- Verificar limite de usos
    IF code_record.max_uses IS NOT NULL AND code_record.current_uses >= code_record.max_uses THEN
        RETURN QUERY SELECT FALSE, 'Código já atingiu o limite de usos'::TEXT, NULL::JSONB;
        RETURN;
    END IF;

    -- Incrementar uso
    UPDATE access_codes
    SET current_uses = current_uses + 1
    WHERE id = code_record.id;

    -- Retornar sucesso com dados do código
    RETURN QUERY SELECT 
        TRUE,
        'Código válido'::TEXT,
        jsonb_build_object(
            'type', code_record.type,
            'duration_days', code_record.duration_days,
            'metadata', code_record.metadata
        );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Comentários
COMMENT ON TABLE access_codes IS 'Códigos de acesso para login sem senha (trial/teste)';
COMMENT ON COLUMN access_codes.code IS 'Código alfanumérico único (ex: ABCD1234)';
COMMENT ON COLUMN access_codes.type IS 'Tipo: trial (teste), full (completo), reseller (revenda)';
COMMENT ON COLUMN access_codes.duration_days IS 'Duração em dias do acesso';
COMMENT ON COLUMN access_codes.max_uses IS 'Máximo de usos permitidos (NULL = ilimitado)';
COMMENT ON COLUMN access_codes.current_uses IS 'Número atual de usos';
COMMENT ON COLUMN access_codes.metadata IS 'Dados extras: plano, features, notas, etc.';
