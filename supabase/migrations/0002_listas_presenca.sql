-- Fase 2: lista diária de presença no ônibus
-- Execute no SQL Editor do Supabase após 0001_init.sql.

-- =====================================================================
-- Tabela: listas_presenca
-- Uma lista por dia para todo o ônibus.
-- =====================================================================
CREATE TABLE listas_presenca (
  id           UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  data_referencia DATE      NOT NULL,
  abre_em      TIMESTAMPTZ NOT NULL,
  encerra_em   TIMESTAMPTZ NOT NULL,
  criado_por   UUID        NOT NULL REFERENCES profiles(id),
  criado_em    TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  -- Apenas uma lista por dia
  CONSTRAINT unique_lista_por_dia UNIQUE (data_referencia),

  -- Encerramento deve ser posterior à abertura
  CONSTRAINT chk_intervalo_valido CHECK (encerra_em > abre_em)
);

CREATE INDEX idx_listas_data ON listas_presenca(data_referencia DESC);

-- =====================================================================
-- Tabela: presencas
-- Registra a confirmação de cada aluno numa lista diária.
-- =====================================================================
CREATE TABLE presencas (
  id            UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  lista_id      UUID        NOT NULL REFERENCES listas_presenca(id) ON DELETE CASCADE,
  aluno_id      UUID        NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  confirmado_em TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  -- Impede dupla confirmação do mesmo aluno (inclusive cliques simultâneos)
  CONSTRAINT unique_aluno_por_lista UNIQUE (lista_id, aluno_id)
);

CREATE INDEX idx_presencas_lista ON presencas(lista_id);
CREATE INDEX idx_presencas_aluno ON presencas(aluno_id);

-- =====================================================================
-- RLS
-- =====================================================================
ALTER TABLE listas_presenca ENABLE ROW LEVEL SECURITY;
ALTER TABLE presencas       ENABLE ROW LEVEL SECURITY;

-- Apenas usuários autenticados (alunos e admins) podem ver as listas
CREATE POLICY listas_select ON listas_presenca FOR SELECT TO authenticated
  USING (true);

-- Apenas admins criam/editam/excluem listas
CREATE POLICY listas_admin_all ON listas_presenca FOR ALL
  USING (is_admin()) WITH CHECK (is_admin());

-- Aluno vê somente as próprias presenças; admin vê todas
CREATE POLICY presencas_select ON presencas FOR SELECT
  USING (aluno_id = auth.uid() OR is_admin());

-- INSERT/UPDATE/DELETE de presenças apenas via API (service role)
-- A API valida a janela de tempo (abre_em <= NOW() <= encerra_em) antes de inserir.

-- =====================================================================
-- Permissões PostgREST
-- =====================================================================
GRANT ALL ON public.listas_presenca TO service_role;
GRANT ALL ON public.presencas       TO service_role;
GRANT SELECT ON public.listas_presenca TO authenticated;
GRANT SELECT ON public.presencas       TO authenticated;
