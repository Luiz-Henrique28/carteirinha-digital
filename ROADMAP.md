# Carteirinha Digital — Roadmap e análise do PRD

## Fases
1. **Fundação** (feito): Nuxt 3 + Tailwind + Supabase, migration SQL (`supabase/migrations/0001_init.sql`), utils de CPF/cliente servidor.
2. **Auth**: `check-cpf`, `login`, `register`, `logout`, cookies HttpOnly 180d, middleware.
3. **Aluno**: `GET/POST/PATCH /api/passes`, uploads, telas `/entrar` e `/`.
4. **Carteirinha**: RN05/RN06, relógio, PWA/offline (RN07).
5. **Admin**: triagem, signed URLs, revisão, tabela de aprovados + impressão.
6. **Deploy**: Vercel, variáveis, testes.

## Problemas encontrados no PRD
1. **Cookie JWT de 180 dias**: o JWT do Supabase expira em 1h por padrão (máx. configurável 1 semana no plano free). Solução: guardar access + refresh token em cookies HttpOnly e renovar no servidor.
2. **Login por CPF**: Supabase Auth exige e-mail. Usamos `cpf@carteirinha.local` internamente (sem confirmação de e-mail). Não há recuperação de senha por padrão: definir fluxo (admin redefine).
3. **Bucket `avatars` "Público/Autenticado"** é ambíguo e a foto é dado pessoal: criado **privado**, servido por Signed URL.
4. **Upload antes de existir usuário**: no `/register` os arquivos são enviados "antes" do cadastro, mas não há `auth.uid()`. Solução: o servidor cria o usuário primeiro e o upload ocorre autenticado em `{uid}/…`, ou o upload passa pela API.
5. **Falta `photo_path` e `id_doc_path` na renovação**: `POST /api/passes` não recebe `id_doc_path`, mas a coluna é NOT NULL. Na renovação, reutilizar o RG do semestre anterior (ou exigir novo).
6. **`rejected_fields` não inclui `photo_path`**, que fica em `profiles`; incluído no CHECK. Falta endpoint para trocar foto.
7. **Semestre global (RN08)** sem fonte definida: criada tabela `app_settings`. Também faltam cor temática (RN06) e fuso horário: RN05 deve usar `America/Sao_Paulo`, não só o relógio do dispositivo.
8. **RN06 "anti-print" é fraca** (relógio é só visual, offline falha). Aceitável como MVP; documentar.
9. **RN07 offline + RN05**: offline o dia vem do relógio do aparelho, burlável. Aceitável.
10. **RLS ausente** no PRD; adicionada. Sem UPDATE direto em `profiles` (evita virar ADMIN).
11. **Falta transição `REJECTED`/`APPROVED` → corrigir** e como criar o primeiro ADMIN (manual no SQL).
12. **LGPD**: guarda de RG/CPF de alunos; precisa de aviso de consentimento e política de retenção.
13. **Rate limit** em `check-cpf`/`login` (enumeração de CPF e força bruta) — `check-cpf` revela se o CPF existe e o primeiro nome.
14. **Free tier Supabase pausa o projeto após 7 dias sem atividade** e Vercel Hobby proíbe uso comercial/governamental, avaliar.
15. **`PATCH /api/passes/current` deve exigir `status = NEEDS_CORRECTION`** e aceitar só campos de `rejected_fields`; ao salvar volta para `PENDING`.
16. **Magic bytes/tamanho** dos PDFs devem ser validados no servidor, não só no cliente.

## Ações manuais (você)
- Criar projeto no Supabase e rodar `0001_init.sql` no SQL Editor (cria tabelas, RLS e buckets).
- Em Auth → Providers → Email: **desativar "Confirm email"**.
- Copiar `SUPABASE_URL`, anon key e service role key para `.env` (modelo em `.env.example`).
- Criar o primeiro ADMIN: cadastrar-se e rodar `UPDATE profiles SET role='ADMIN' WHERE cpf='...'`.
- Conectar o repositório na Vercel e configurar as variáveis.
