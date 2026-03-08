-- ═══════════════════════════════════════════════════════════════
-- Tabelas para Histórico de Reprodução e Controle de Sessões
-- ═══════════════════════════════════════════════════════════════

-- ────────────────────────────────────────────────────────────────
-- 1. Tabela de Progresso de Reprodução (Watch Progress)
-- ────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS watch_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  media_id TEXT NOT NULL,
  media_type TEXT NOT NULL CHECK (media_type IN ('movie', 'series')),
  season_number INTEGER,
  episode_number INTEGER,
  current_time INTEGER NOT NULL DEFAULT 0,
  duration INTEGER NOT NULL DEFAULT 0,
  progress_percent INTEGER NOT NULL DEFAULT 0,
  completed BOOLEAN NOT NULL DEFAULT FALSE,
  last_watched TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  
  -- Índices para performance
  CONSTRAINT watch_progress_unique UNIQUE (user_id, media_id, media_type, season_number, episode_number)
);

-- Índices
CREATE INDEX IF NOT EXISTS idx_watch_progress_user ON watch_progress(user_id);
CREATE INDEX IF NOT EXISTS idx_watch_progress_media ON watch_progress(media_id);
CREATE INDEX IF NOT EXISTS idx_watch_progress_last_watched ON watch_progress(last_watched DESC);

-- RLS (Row Level Security)
ALTER TABLE watch_progress ENABLE ROW LEVEL SECURITY;

-- Política: usuário só vê seu próprio progresso
CREATE POLICY "Users can view own watch progress"
  ON watch_progress FOR SELECT
  USING (auth.uid() = user_id);

-- Política: usuário só insere seu próprio progresso
CREATE POLICY "Users can insert own watch progress"
  ON watch_progress FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Política: usuário só atualiza seu próprio progresso
CREATE POLICY "Users can update own watch progress"
  ON watch_progress FOR UPDATE
  USING (auth.uid() = user_id);

-- Política: usuário só deleta seu próprio progresso
CREATE POLICY "Users can delete own watch progress"
  ON watch_progress FOR DELETE
  USING (auth.uid() = user_id);

-- ────────────────────────────────────────────────────────────────
-- 2. Tabela de Sessões Ativas (Active Sessions)
-- ────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS active_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  device_fingerprint TEXT NOT NULL,
  device_info TEXT NOT NULL,
  ip_address TEXT,
  last_activity TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  
  -- Índice único por usuário + dispositivo
  CONSTRAINT active_sessions_unique UNIQUE (user_id, device_fingerprint)
);

-- Índices
CREATE INDEX IF NOT EXISTS idx_active_sessions_user ON active_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_active_sessions_activity ON active_sessions(last_activity DESC);

-- RLS (Row Level Security)
ALTER TABLE active_sessions ENABLE ROW LEVEL SECURITY;

-- Política: usuário só vê suas próprias sessões
CREATE POLICY "Users can view own sessions"
  ON active_sessions FOR SELECT
  USING (auth.uid() = user_id);

-- Política: usuário só insere suas próprias sessões
CREATE POLICY "Users can insert own sessions"
  ON active_sessions FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Política: usuário só atualiza suas próprias sessões
CREATE POLICY "Users can update own sessions"
  ON active_sessions FOR UPDATE
  USING (auth.uid() = user_id);

-- Política: usuário só deleta suas próprias sessões
CREATE POLICY "Users can delete own sessions"
  ON active_sessions FOR DELETE
  USING (auth.uid() = user_id);

-- ────────────────────────────────────────────────────────────────
-- 3. Função para Limpar Sessões Inativas (Cron Job)
-- ────────────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION cleanup_inactive_sessions()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- Remove sessões inativas há mais de 24 horas
  DELETE FROM active_sessions
  WHERE last_activity < NOW() - INTERVAL '24 hours';
END;
$$;

-- ────────────────────────────────────────────────────────────────
-- 4. Comentários nas Tabelas
-- ────────────────────────────────────────────────────────────────

COMMENT ON TABLE watch_progress IS 'Histórico de reprodução de vídeos/séries';
COMMENT ON TABLE active_sessions IS 'Sessões ativas de usuários (limite 3 por conta)';
COMMENT ON FUNCTION cleanup_inactive_sessions IS 'Remove sessões inativas (executar via cron)';
