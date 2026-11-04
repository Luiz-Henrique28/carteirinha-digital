# Especificação Técnica (PRD) — Sistema de Carteirinha Digital Estudantil

## 1. Stack Tecnológica e Arquitetura
* **Framework Full-Stack**: Nuxt 3 (`vue` 3 + servidor Nitro)
* **Estilização**: Tailwind CSS (`@nuxtjs/tailwindcss`)
* **Banco de Dados, Autenticação e Arquivos**: Supabase (PostgreSQL + Auth + Storage)
* **Validação de Dados**: Zod + validação binária (*magic bytes*) no servidor
* **Princípio de Segurança**: Toda comunicação com o Supabase ocorre **exclusivamente no servidor** (rotas `/api/*`). O navegador nunca recebe chaves do Supabase nem tokens legíveis via JavaScript — apenas cookies `HttpOnly`.

---

## 2. Regras de Negócio (`RN01` a `RN08`)

* **RN01 — Sessão Persistente de 180 dias (`HttpOnly`)**:
  O aluno não deve precisar fazer login toda vez que abrir o app no ponto de ônibus. A sessão dura **180 dias** por meio de dois cookies `HttpOnly` (`cd_at` para o *access token* e `cd_rt` para o *refresh token*). Quando o *access token* do Supabase expira (~1h), o servidor Nitro renova os tokens de forma transparente (`server/utils/session.ts`).
* **RN02 — Entrada Unificada por CPF e Cadastro em Chamada Única**:
  O aluno digita apenas o CPF na tela inicial:
  * Se o CPF **já existir**, o sistema exibe o primeiro nome e pede apenas a **senha**.
  * Se o CPF **não existir**, abre o formulário completo (dados pessoais + dados acadêmicos + foto 3x4 + 3 PDFs) e envia tudo em uma única requisição `multipart/form-data` para `POST /api/auth/register`, que cria o usuário, sobe os arquivos e cria o passe do semestre vigente com *rollback* automático se qualquer etapa falhar (`server/api/auth/register.post.ts`).
* **RN03 — Solicitação Semestral e Renovação Simplificada**:
  Cada aluno pode ter apenas **1 solicitação por semestre** (`UNIQUE (user_id, semester)`). Na virada de semestre (renovação), o aluno já possui conta e perfil (`profiles`), enviando apenas os dados/comprovantes atualizados do novo semestre para `POST /api/passes` (reaproveitando foto e RG se não houver alteração).
* **RN04 — Correção Seletiva de Pendências (`NEEDS_CORRECTION`)**:
  Quando o administrador recusa algum documento na triagem, ele marca quais campos específicos foram recusados em `rejected_fields` (`id_doc_path`, `residence_doc_path`, `enrollment_doc_path`, `photo_path`) e escreve o motivo em `admin_feedback`. O aluno vê apenas os campos recusados liberados para reenvio (`PATCH /api/passes/current`), e ao reenviar o status volta automaticamente para `PENDING`.
* **RN05 — Validade por Dia da Semana (`America/Sao_Paulo`)**:
  A carteirinha possui os dias autorizados do aluno (`days_of_week`: `MON`, `TUE`, `WED`, `THU`, `FRI`, `SAT`, `SUN`). Na tela da carteirinha, o sistema destaca se o passe é **VÁLIDO HOJE** ou **NÃO VÁLIDO HOJE** comparando com o dia da semana no fuso `America/Sao_Paulo`.
* **RN06 — Elemento Visual Anti-Print (Relógio em Tempo Real + Cor Temática)**:
  Para evitar fraude por captura de tela (*screenshot*), a carteirinha aprovada exibe um **relógio digital em tempo real com segundos**, indicador animado e aplica a **cor temática do semestre** (`theme_color`) definida pelo Admin.
* **RN07 — Funcionamento Offline (PWA / Cache Local)**:
  Quando a carteirinha do semestre ativo está `APPROVED`, os dados essenciais e a foto 3x4 ficam disponíveis em cache no dispositivo para que o aluno consiga exibir a carteirinha ao motorista mesmo sem sinal de internet no momento do embarque.
* **RN08 — Semestre Vigente Global (`app_settings`)**:
  O semestre ativo (ex.: `2027.1`) é controlado globalmente na tabela `app_settings` pelo administrador (`server/utils/semester.ts`). Nenhuma rota de aluno aceita o semestre enviado pelo cliente.

---

## 3. Estrutura do Banco de Dados e Storage

### Enums
* `user_role`: `'STUDENT'` | `'ADMIN'`
* `pass_status`: `'PENDING'` | `'NEEDS_CORRECTION'` | `'APPROVED'` | `'REJECTED'`

### Tabelas
1. **`profiles`** (1:1 com `auth.users`):
   * `id` (UUID, PK), `full_name` (VARCHAR 150), `cpf` (VARCHAR 11, único, somente números), `phone` (VARCHAR 20), `photo_path` (TEXT), `role` (`user_role`, padrão `'STUDENT'`), `created_at`.
2. **`semester_passes`** (1 por aluno por semestre):
   * `id` (UUID, PK), `user_id` (FK `profiles.id`), `semester` (`YYYY.1` ou `YYYY.2`), `institution`, `course`, `days_of_week` (`TEXT[]`).
   * Documentos: `id_doc_path`, `residence_doc_path`, `enrollment_doc_path`.
   * Triagem: `status` (`pass_status`), `rejected_fields` (`TEXT[]`), `admin_feedback`, `reviewed_by`, `reviewed_at`, `created_at`, `updated_at`.
3. **`app_settings`** (linha única `id = TRUE`):
   * `active_semester` (ex.: `'2027.1'`), `theme_color` (ex.: `'#0ea5e9'`).

### Buckets do Supabase Storage
* **`avatars`** (privado): Fotos 3x4 em `image/jpeg` ou `image/webp`, limite de 300 KB (`{uid}/photo.{ext}`).
* **`documents`** (privado): PDFs de RG, Residência e Matrícula, limite de 1,2 MB por PDF (`{uid}/{semester}/rg.pdf`, `residencia.pdf`, `matricula.pdf`).
* Leitura de fotos e documentos é sempre feita via **Signed URLs** geradas no servidor.

---

## 4. Mapa de Rotas da API (`server/api/`)

### Autenticação
* `POST /api/auth/check-cpf` — Verifica se o CPF já possui conta e retorna `{ exists, firstName }`.
* `POST /api/auth/register` — Cadastro completo + upload de foto e 3 PDFs + criação do 1º passe + login automático.
* `POST /api/auth/login` — Autentica com CPF e senha, gravando cookies `cd_at`/`cd_rt`.
* `POST /api/auth/logout` — Limpa os cookies `HttpOnly`.
* `GET /api/auth/me` — Retorna `{ user: { id, role } }` da sessão atual.

### Aluno
* `GET /api/passes/current` — Retorna perfil do aluno, passe do semestre vigente, `theme_color`, Signed URL da foto 3x4 e status atual.
* `POST /api/passes` — Renovação semestral para alunos já cadastrados.
* `PATCH /api/passes/current` — Reenvio dos arquivos recusados em `rejected_fields` quando `status = 'NEEDS_CORRECTION'`.

### Admin
* `GET /api/admin/passes` — Lista solicitações filtradas por semestre e status.
* `GET /api/admin/passes/:id` — Detalhes da solicitação + Signed URLs para visualizar documentos.
* `PATCH /api/admin/passes/:id/review` — Aprova, reprova ou solicita correção com feedback.
* `PATCH /api/admin/settings` — Atualiza `active_semester` e `theme_color`.
