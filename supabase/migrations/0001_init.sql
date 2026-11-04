-- Fase 1: schema inicial, RLS e buckets
-- Execute no SQL Editor do Supabase (ou via supabase CLI).

CREATE TYPE user_role AS ENUM ('STUDENT', 'ADMIN');
CREATE TYPE pass_status AS ENUM ('PENDING', 'NEEDS_CORRECTION', 'APPROVED', 'REJECTED');

CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name VARCHAR(150) NOT NULL,
  cpf VARCHAR(11) UNIQUE NOT NULL CHECK (cpf ~ '^[0-9]{11}$'),
  phone VARCHAR(20) NOT NULL,
  photo_path TEXT,
  role user_role DEFAULT 'STUDENT' NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE semester_passes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  semester VARCHAR(10) NOT NULL CHECK (semester ~ '^[0-9]{4}\.[12]$'),
  institution VARCHAR(120) NOT NULL,
  course VARCHAR(120) NOT NULL,
  days_of_week TEXT[] NOT NULL
    CHECK (days_of_week <@ ARRAY['MON','TUE','WED','THU','FRI','SAT','SUN']
           AND cardinality(days_of_week) > 0),

  id_doc_path TEXT NOT NULL,
  residence_doc_path TEXT NOT NULL,
  enrollment_doc_path TEXT NOT NULL,

  status pass_status DEFAULT 'PENDING' NOT NULL,
  rejected_fields TEXT[]
    CHECK (rejected_fields IS NULL OR rejected_fields <@
      ARRAY['id_doc_path','residence_doc_path','enrollment_doc_path','photo_path']),
  admin_feedback TEXT,
  reviewed_by UUID REFERENCES profiles(id),
  reviewed_at TIMESTAMPTZ,

  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),

  CONSTRAINT unique_student_per_semester UNIQUE (user_id, semester)
);

CREATE INDEX idx_passes_semester_status ON semester_passes(semester, status);

-- Configuração global (semestre ativo) — RN08
CREATE TABLE app_settings (
  id BOOLEAN PRIMARY KEY DEFAULT TRUE CHECK (id),  -- linha única
  active_semester VARCHAR(10) NOT NULL CHECK (active_semester ~ '^[0-9]{4}\.[12]$'),
  theme_color VARCHAR(7) NOT NULL DEFAULT '#0ea5e9'
);
INSERT INTO app_settings (active_semester) VALUES ('2027.1');

-- updated_at automático
CREATE OR REPLACE FUNCTION set_updated_at() RETURNS trigger AS $$
BEGIN NEW.updated_at = NOW(); RETURN NEW; END; $$ LANGUAGE plpgsql;
CREATE TRIGGER trg_passes_updated BEFORE UPDATE ON semester_passes
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ===== RLS (defesa em profundidade; a API usa service role no servidor) =====
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE semester_passes ENABLE ROW LEVEL SECURITY;
ALTER TABLE app_settings ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION is_admin() RETURNS boolean
LANGUAGE sql SECURITY DEFINER SET search_path = public AS
$$ SELECT EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'ADMIN') $$;

CREATE POLICY profiles_self_select ON profiles FOR SELECT
  USING (id = auth.uid() OR is_admin());
-- Sem UPDATE direto pelo cliente: evita auto-promoção a ADMIN.

CREATE POLICY passes_self_select ON semester_passes FOR SELECT
  USING (user_id = auth.uid() OR is_admin());
-- INSERT/UPDATE somente via API (service role), que aplica RN03/RN04.

CREATE POLICY settings_read ON app_settings FOR SELECT USING (true);

-- Permissões de acesso aos roles do PostgREST (Supabase API)
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;
GRANT SELECT ON public.profiles, public.semester_passes, public.app_settings TO authenticated;
GRANT SELECT ON public.app_settings TO anon;

-- ===== Storage =====
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types) VALUES
  ('avatars', 'avatars', false, 512000, ARRAY['image/jpeg','image/webp']),
  ('documents', 'documents', false, 3145728, ARRAY['application/pdf'])
ON CONFLICT (id) DO NOTHING;

-- Upload apenas na própria pasta: {auth.uid()}/arquivo
CREATE POLICY avatars_own_insert ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'avatars' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY avatars_own_select ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'avatars' AND ((storage.foldername(name))[1] = auth.uid()::text OR is_admin()));
CREATE POLICY documents_own_insert ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'documents' AND (storage.foldername(name))[1] = auth.uid()::text);
-- Leitura de documents: somente via Signed URL gerada no servidor (service role).
