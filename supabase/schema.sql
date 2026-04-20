-- ============================================================
-- Gallant Tracker — Schema Supabase
-- Execute este SQL no SQL Editor do seu projeto Supabase
-- ============================================================

-- Tabela de atividades
CREATE TABLE IF NOT EXISTS activities (
  id             UUID        DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id        UUID        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  started_at     TIMESTAMPTZ NOT NULL,
  ended_at       TIMESTAMPTZ,
  duration_seconds INTEGER,
  -- métricas resumidas (calculadas ao encerrar a atividade)
  avg_speed      NUMERIC(5,2),
  max_speed      NUMERIC(5,2),
  avg_cadence    NUMERIC(5,1),
  max_cadence    INTEGER,
  avg_power      NUMERIC(6,1),
  max_power      INTEGER,
  total_distance NUMERIC(8,2),
  total_calories INTEGER,
  created_at     TIMESTAMPTZ DEFAULT NOW()
);

-- Tabela de pontos de dados (log contínuo durante a atividade)
CREATE TABLE IF NOT EXISTS activity_data_points (
  id           UUID        DEFAULT gen_random_uuid() PRIMARY KEY,
  activity_id  UUID        NOT NULL REFERENCES activities(id) ON DELETE CASCADE,
  recorded_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  speed        NUMERIC(5,2),   -- km/h
  cadence      INTEGER,         -- RPM
  power        INTEGER,         -- Watts
  distance     NUMERIC(8,2),   -- km acumulado
  calories     INTEGER          -- kcal acumulado
);

-- Índices para consultas de histórico
CREATE INDEX IF NOT EXISTS idx_activities_user_id    ON activities(user_id, started_at DESC);
CREATE INDEX IF NOT EXISTS idx_data_points_activity  ON activity_data_points(activity_id, recorded_at ASC);

-- ============================================================
-- Row Level Security — cada usuário acessa apenas seus dados
-- ============================================================

ALTER TABLE activities           ENABLE ROW LEVEL SECURITY;
ALTER TABLE activity_data_points ENABLE ROW LEVEL SECURITY;

-- Policies para activities
CREATE POLICY "Usuário gerencia suas atividades"
  ON activities FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Policies para activity_data_points
CREATE POLICY "Usuário gerencia seus pontos de dados"
  ON activity_data_points FOR ALL
  USING (
    activity_id IN (
      SELECT id FROM activities WHERE user_id = auth.uid()
    )
  )
  WITH CHECK (
    activity_id IN (
      SELECT id FROM activities WHERE user_id = auth.uid()
    )
  );
