-- Tabela para rastrear dispositivos dos usuários
CREATE TABLE IF NOT EXISTS user_devices (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id TEXT NOT NULL,
    fingerprint TEXT NOT NULL,
    device_type TEXT CHECK (device_type IN ('mobile', 'tvbox', 'desktop')),
    user_agent TEXT,
    screen_resolution TEXT,
    timezone TEXT,
    language TEXT,
    platform TEXT,
    is_blocked BOOLEAN DEFAULT FALSE,
    last_seen TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Adicionar constraint única após criar a tabela
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint 
        WHERE conname = 'unique_user_device'
    ) THEN
        ALTER TABLE user_devices ADD CONSTRAINT unique_user_device UNIQUE (user_id, fingerprint);
    END IF;
END $$;

-- Índices para performance
CREATE INDEX IF NOT EXISTS idx_user_devices_user_id ON user_devices(user_id);
CREATE INDEX IF NOT EXISTS idx_user_devices_fingerprint ON user_devices(fingerprint);
CREATE INDEX IF NOT EXISTS idx_user_devices_last_seen ON user_devices(last_seen);

-- RLS Policies
ALTER TABLE user_devices ENABLE ROW LEVEL SECURITY;

-- Usuários podem ver apenas seus próprios dispositivos
CREATE POLICY "Users can view own devices"
ON user_devices FOR SELECT
USING (auth.uid()::text = user_id);

-- Usuários podem inserir/atualizar seus próprios dispositivos
CREATE POLICY "Users can insert own devices"
ON user_devices FOR INSERT
WITH CHECK (auth.uid()::text = user_id);

CREATE POLICY "Users can update own devices"
ON user_devices FOR UPDATE
USING (auth.uid()::text = user_id);

-- Admins podem ver e gerenciar todos os dispositivos
CREATE POLICY "Admins can manage all devices"
ON user_devices FOR ALL
USING (
    EXISTS (
        SELECT 1 FROM crm_admins
        WHERE user_id = auth.uid()::text
    )
);

-- Função para limitar número de dispositivos por usuário
CREATE OR REPLACE FUNCTION check_device_limit()
RETURNS TRIGGER AS $$
DECLARE
    device_count INTEGER;
    max_devices INTEGER := 5; -- Limite padrão: 5 dispositivos
BEGIN
    -- Contar dispositivos ativos do usuário
    SELECT COUNT(*) INTO device_count
    FROM user_devices
    WHERE user_id = NEW.user_id
    AND is_blocked = FALSE;
    
    -- Se exceder o limite, bloquear o dispositivo mais antigo
    IF device_count >= max_devices THEN
        -- Bloquear o dispositivo menos usado
        UPDATE user_devices
        SET is_blocked = TRUE
        WHERE id = (
            SELECT id FROM user_devices
            WHERE user_id = NEW.user_id
            AND is_blocked = FALSE
            ORDER BY last_seen ASC
            LIMIT 1
        );
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger para verificar limite de dispositivos
CREATE TRIGGER check_device_limit_trigger
AFTER INSERT ON user_devices
FOR EACH ROW
EXECUTE FUNCTION check_device_limit();

-- Comentários
COMMENT ON TABLE user_devices IS 'Rastreia dispositivos usados por cada usuário';
COMMENT ON COLUMN user_devices.fingerprint IS 'Hash único identificando o dispositivo';
COMMENT ON COLUMN user_devices.is_blocked IS 'Dispositivo bloqueado por exceder limite ou suspeita';
