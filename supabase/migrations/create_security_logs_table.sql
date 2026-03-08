-- Tabela para logs de segurança
CREATE TABLE IF NOT EXISTS security_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id TEXT,
    event_type TEXT NOT NULL CHECK (event_type IN (
        'login_success',
        'login_failed',
        'code_validation_failed',
        'token_expired',
        'token_invalid',
        'device_blocked',
        'suspicious_activity',
        'multiple_devices',
        'rate_limit_exceeded',
        'unauthorized_access'
    )),
    severity TEXT NOT NULL CHECK (severity IN ('low', 'medium', 'high', 'critical')),
    ip_address TEXT,
    user_agent TEXT,
    device_fingerprint TEXT,
    details JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Índices para performance
CREATE INDEX IF NOT EXISTS idx_security_logs_user_id ON security_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_security_logs_event_type ON security_logs(event_type);
CREATE INDEX IF NOT EXISTS idx_security_logs_severity ON security_logs(severity);
CREATE INDEX IF NOT EXISTS idx_security_logs_created_at ON security_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_security_logs_ip ON security_logs(ip_address);

-- RLS Policies
ALTER TABLE security_logs ENABLE ROW LEVEL SECURITY;

-- Apenas admins podem ver logs
CREATE POLICY "Only admins can view security logs"
ON security_logs FOR SELECT
USING (
    EXISTS (
        SELECT 1 FROM crm_admins
        WHERE user_id = auth.uid()::text
    )
);

-- Sistema pode inserir logs (via service_role)
CREATE POLICY "System can insert logs"
ON security_logs FOR INSERT
WITH CHECK (true);

-- Função para limpar logs antigos (manter últimos 90 dias)
CREATE OR REPLACE FUNCTION cleanup_old_security_logs()
RETURNS void AS $$
BEGIN
    DELETE FROM security_logs
    WHERE created_at < NOW() - INTERVAL '90 days';
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Comentários
COMMENT ON TABLE security_logs IS 'Registra eventos de segurança do sistema';
COMMENT ON COLUMN security_logs.event_type IS 'Tipo de evento de segurança';
COMMENT ON COLUMN security_logs.severity IS 'Gravidade do evento: low, medium, high, critical';
