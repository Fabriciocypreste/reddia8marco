-- Adicionar permissões GRANT EXECUTE para funções RPC de códigos de acesso
-- Isso permite que o cliente frontend (usando anon_key) execute as funções

-- Permissão para gerar código (apenas para authenticated users - admins)
GRANT EXECUTE ON FUNCTION generate_access_code(integer) TO authenticated;

-- Permissão para validar código (público - qualquer um pode validar)
GRANT EXECUTE ON FUNCTION validate_and_use_access_code(TEXT) TO anon;
GRANT EXECUTE ON FUNCTION validate_and_use_access_code(TEXT) TO authenticated;

-- Comentários
COMMENT ON FUNCTION generate_access_code IS 'Gera código alfanumérico único - apenas authenticated';
COMMENT ON FUNCTION validate_and_use_access_code IS 'Valida e usa código de acesso - público (anon + authenticated)';
