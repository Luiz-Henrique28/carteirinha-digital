-- Fase 4: cancelamento de presença pelo aluno
-- Execute no SQL Editor do Supabase após 0003_presenca_rpc.sql.

-- 1. Coluna para registrar horário do cancelamento sem perder o histórico
ALTER TABLE presencas
  ADD COLUMN IF NOT EXISTS cancelado_em TIMESTAMPTZ DEFAULT NULL;

-- 2. Atualiza confirmar_presenca para permitir re-confirmação se estava cancelada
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
  v_aluno_id := auth.uid();
  IF v_aluno_id IS NULL THEN
    RETURN jsonb_build_object('confirmado', false, 'motivo', 'Não autenticado.');
  END IF;

  v_now := NOW() AT TIME ZONE 'America/Recife';

  SELECT * INTO v_lista FROM listas_presenca WHERE id = p_lista_id;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('confirmado', false, 'motivo', 'Lista não encontrada.');
  END IF;

  IF v_lista.data_referencia <> (v_now::DATE) THEN
    RETURN jsonb_build_object('confirmado', false, 'motivo', 'Esta lista não corresponde ao dia de hoje.');
  END IF;

  IF v_now < (v_lista.abre_em AT TIME ZONE 'America/Recife') THEN
    RETURN jsonb_build_object('confirmado', false, 'motivo', 'A lista ainda não está aberta.');
  END IF;
  IF v_now >= (v_lista.encerra_em AT TIME ZONE 'America/Recife') THEN
    RETURN jsonb_build_object('confirmado', false, 'motivo', 'O período de confirmação já encerrou.');
  END IF;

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

  SELECT * INTO v_presenca FROM presencas
  WHERE lista_id = p_lista_id AND aluno_id = v_aluno_id;

  IF FOUND THEN
    IF v_presenca.cancelado_em IS NULL THEN
      RETURN jsonb_build_object(
        'confirmado', true,
        'ja_confirmado', true,
        'id', v_presenca.id,
        'lista_id', v_presenca.lista_id,
        'aluno_id', v_presenca.aluno_id,
        'confirmado_em', v_presenca.confirmado_em
      );
    END IF;

    -- Estava cancelada: re-confirma dentro do período
    UPDATE presencas
    SET confirmado_em = NOW(),
        cancelado_em = NULL
    WHERE id = v_presenca.id
    RETURNING * INTO v_presenca;

    RETURN jsonb_build_object(
      'confirmado', true,
      'ja_confirmado', false,
      'id', v_presenca.id,
      'lista_id', v_presenca.lista_id,
      'aluno_id', v_presenca.aluno_id,
      'confirmado_em', v_presenca.confirmado_em
    );
  END IF;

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

-- 3. Função RPC atômica para cancelar presença
CREATE OR REPLACE FUNCTION cancelar_presenca(p_lista_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_aluno_id    UUID;
  v_lista       listas_presenca%ROWTYPE;
  v_now         TIMESTAMPTZ;
  v_presenca    presencas%ROWTYPE;
BEGIN
  v_aluno_id := auth.uid();
  IF v_aluno_id IS NULL THEN
    RETURN jsonb_build_object('cancelado', false, 'motivo', 'Não autenticado.');
  END IF;

  v_now := NOW() AT TIME ZONE 'America/Recife';

  SELECT * INTO v_lista FROM listas_presenca WHERE id = p_lista_id;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('cancelado', false, 'motivo', 'Lista não encontrada.');
  END IF;

  IF v_lista.data_referencia <> (v_now::DATE) THEN
    RETURN jsonb_build_object('cancelado', false, 'motivo', 'Esta lista não corresponde ao dia de hoje.');
  END IF;

  IF v_now < (v_lista.abre_em AT TIME ZONE 'America/Recife') THEN
    RETURN jsonb_build_object('cancelado', false, 'motivo', 'A lista ainda não está aberta.');
  END IF;
  IF v_now >= (v_lista.encerra_em AT TIME ZONE 'America/Recife') THEN
    RETURN jsonb_build_object('cancelado', false, 'motivo', 'O período da lista já encerrou.');
  END IF;

  SELECT * INTO v_presenca FROM presencas
  WHERE lista_id = p_lista_id AND aluno_id = v_aluno_id;

  IF NOT FOUND OR v_presenca.cancelado_em IS NOT NULL THEN
    RETURN jsonb_build_object('cancelado', false, 'motivo', 'Você não possui presença confirmada nesta lista.');
  END IF;

  UPDATE presencas
  SET cancelado_em = NOW()
  WHERE id = v_presenca.id
  RETURNING * INTO v_presenca;

  RETURN jsonb_build_object(
    'cancelado', true,
    'id', v_presenca.id,
    'lista_id', v_presenca.lista_id,
    'aluno_id', v_presenca.aluno_id,
    'confirmado_em', v_presenca.confirmado_em,
    'cancelado_em', v_presenca.cancelado_em
  );
END;
$$;

REVOKE ALL ON FUNCTION cancelar_presenca(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION cancelar_presenca(UUID) TO authenticated;
