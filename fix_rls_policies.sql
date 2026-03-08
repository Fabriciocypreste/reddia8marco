-- ═══════════════════════════════════════════════════════════════
-- FIX RLS POLICIES - PRODUÇÃO
-- Remove política permissiva e implementa controle adequado
-- ═══════════════════════════════════════════════════════════════

-- Remover políticas antigas
DROP POLICY IF EXISTS "Admin full access to access_codes" ON access_codes;
DROP POLICY IF EXISTS "Users can validate access codes" ON access_codes;
DROP POLICY IF EXISTS "Allow all operations in development" ON access_codes;

-- ────────────────────────────────────────────────────────────────
-- POLÍTICA DE LEITURA: Apenas admins podem listar códigos
-- ────────────────────────────────────────────────────────────────
CREATE POLICY "Admins can read access_codes"
ON access_codes
FOR SELECT
TO authenticated
USING (
    EXISTS (
        SELECT 1 FROM crm_admins
        WHERE user_id = auth.uid()::text
    )
);

-- ────────────────────────────────────────────────────────────────
-- POLÍTICA DE INSERÇÃO: Apenas admins podem criar códigos
-- ────────────────────────────────────────────────────────────────
CREATE POLICY "Admins can create access_codes"
ON access_codes
FOR INSERT
TO authenticated
WITH CHECK (
    EXISTS (
        SELECT 1 FROM crm_admins
        WHERE user_id = auth.uid()::text
    )
);

-- ────────────────────────────────────────────────────────────────
-- POLÍTICA DE UPDATE: Admins ou validação via RPC
-- ────────────────────────────────────────────────────────────────
CREATE POLICY "Admins can update access_codes"
ON access_codes
FOR UPDATE
TO authenticated
USING (
    EXISTS (
        SELECT 1 FROM crm_admins
        WHERE user_id = auth.uid()::text
    )
);

-- ────────────────────────────────────────────────────────────────
-- POLÍTICA DE DELETE: Apenas admins podem deletar
-- ────────────────────────────────────────────────────────────────
CREATE POLICY "Admins can delete access_codes"
ON access_codes
FOR DELETE
TO authenticated
USING (
    EXISTS (
        SELECT 1 FROM crm_admins
        WHERE user_id = auth.uid()::text
    )
);

-- ────────────────────────────────────────────────────────────────
-- FUNÇÃO RPC PARA VALIDAÇÃO (executa como SECURITY DEFINER)
-- Permite que usuários não-admin validem códigos via função
-- ────────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION validate_access_code_secure(p_code TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_code RECORD;
    v_result JSONB;
BEGIN
    -- Buscar código (bypass RLS via SECURITY DEFINER)
    SELECT * INTO v_code
    FROM access_codes
    WHERE code = UPPER(TRIM(p_code))
    AND is_active = true
    AND (expires_at IS NULL OR expires_at > NOW())
    AND (max_uses IS NULL OR current_uses < max_uses);
    
    IF NOT FOUND THEN
        RETURN jsonb_build_object(
            'valid', false,
            'message', 'Código inválido ou expirado'
        );
    END IF;
    
    -- Incrementar uso
    UPDATE access_codes
    SET current_uses = current_uses + 1,
        updated_at = NOW()
    WHERE id = v_code.id;
    
    RETURN jsonb_build_object(
        'valid', true,
        'message', 'Código validado com sucesso',
        'type', v_code.type,
        'duration_days', v_code.duration_days
    );
END;
$$;

-- Permitir que usuários anônimos chamem a função de validação
GRANT EXECUTE ON FUNCTION validate_access_code_secure(TEXT) TO anon;
GRANT EXECUTE ON FUNCTION validate_access_code_secure(TEXT) TO authenticated;

-- Comentários
COMMENT ON POLICY "Admins can read access_codes" ON access_codes IS 
'Apenas administradores podem listar códigos de acesso';
COMMENT ON FUNCTION validate_access_code_secure(TEXT) IS 
'Função segura para validar códigos - usuários não veem lista de códigos';
