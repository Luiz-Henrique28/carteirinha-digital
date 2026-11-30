-- Fase 3: função RPC atômica para confirmação de presença
-- Execute no SQL Editor do Supabase após 0002_listas_presenca.sql.

-- =====================================================================
-- confirmar_presenca(lista_id UUID)
--
-- Executada pelo aluno autenticado via /api/presenca/[id]/confirmar.
-- Toda a lógica fica no banco para garantir atomicidade e uso do
-- relógio do servidor (not the client's clock).
--
-- Retorna JSON com:
--   { confirmado: true,  id, lista_id, aluno_id, confirmado_em }  → sucesso ou já confirmado
--   { confirmado: false, motivo: "..." }                          → fora do período / não elegível
-- =====================================================================
CREATE OR REPLACE FUNCTION confirmar_presenca(p_lista_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_aluno_id    UUID;
  v_lista       listas_presenca%ROWTYPE;
  v_now         TIMESTAMPTZ;
  v_pass_ok     BOOLEAN;
  v_presenca    presencas%ROWTYPE;
BEGIN
  -- 1. Identidade vem do JWT, nunca do parâmetro do cliente.
  v_aluno_id := auth.uid();
  IF v_aluno_id IS NULL THEN
    RETURN jsonb_build_object('confirmado', false, 'motivo', 'Não autenticado.');
  END IF;

  -- 2. Hora atual do servidor em America/Recife.
  v_now := NOW() AT TIME ZONE 'America/Recife';

  -- 3. Localizar a lista.
  SELECT * INTO v_lista FROM listas_presenca WHERE id = p_lista_id;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('confirmado', false, 'motivo', 'Lista não encontrada.');
  END IF;

  -- 4. Verificar se a lista corresponde ao dia atual em America/Recife.
  IF v_lista.data_referencia <> (v_now::DATE) THEN
    RETURN jsonb_build_object('confirmado', false, 'motivo', 'Esta lista não corresponde ao dia de hoje.');
  END IF;

  -- 5. Verificar janela de tempo (relógio do servidor).
  IF v_now < (v_lista.abre_em AT TIME ZONE 'America/Recife') THEN
    RETURN jsonb_build_object('confirmado', false, 'motivo', 'A lista ainda não está aberta.');
  END IF;
  IF v_now >= (v_lista.encerra_em AT TIME ZONE 'America/Recife') THEN
    RETURN jsonb_build_object('confirmado', false, 'motivo', 'O período de confirmação já encerrou.');
  END IF;

  -- 6. Verificar elegibilidade: aluno com carteirinha APPROVED no semestre vigente.
  SELECT EXISTS (
    SELECT 1
    FROM semester_passes sp
    JOIN app_settings s ON TRUE
    WHERE sp.user_id = v_aluno_id
      AND sp.semester = s.active_semester
      AND sp.status = 'APPROVED'
  ) INTO v_pass_ok;

  IF NOT v_pass_ok THEN
    RETURN jsonb_build_object('confirmado', false, 'motivo', 'Você não possui carteirinha aprovada no semestre vigente.');
  END IF;

  -- 7. Se já confirmou, retorna o registro existente sem erro.
  SELECT * INTO v_presenca FROM presencas
  WHERE lista_id = p_lista_id AND aluno_id = v_aluno_id;

  IF FOUND THEN
    RETURN jsonb_build_object(
      'confirmado', true,
      'ja_confirmado', true,
      'id', v_presenca.id,
      'lista_id', v_presenca.lista_id,
      'aluno_id', v_presenca.aluno_id,
      'confirmado_em', v_presenca.confirmado_em
    );
  END IF;

  -- 8. Registrar presença (horário gerado pelo banco).
  INSERT INTO presencas (lista_id, aluno_id)
  VALUES (p_lista_id, v_aluno_id)
  RETURNING * INTO v_presenca;

  RETURN jsonb_build_object(
    'confirmado', true,
    'ja_confirmado', false,
    'id', v_presenca.id,
    'lista_id', v_presenca.lista_id,
    'aluno_id', v_presenca.aluno_id,
    'confirmado_em', v_presenca.confirmado_em
  );
END;
$$;

-- Apenas usuários autenticados podem chamar a função.
REVOKE ALL ON FUNCTION confirmar_presenca(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION confirmar_presenca(UUID) TO authenticated;
