# Carteirinha Digital — Roadmap e análise do PRD

## Fases
1. **Fundação** (feito): Nuxt 3 + Tailwind + Supabase, migration SQL (`supabase/migrations/0001_init.sql`), utils de CPF/cliente servidor.
2. **Auth** (feito): `check-cpf`, `login`, `register`, `logout`, `me`, cookies HttpOnly 180d, middlewares.
3. **Aluno** (feito): `GET /api/passes/current`, `POST /api/passes` (renovação e reenvio completo), uploads validados por magic bytes, telas `/`, `/login`, `/cadastro`, `/aluno`, `/aluno/corrigir`, `/aluno/renovar`.
4. **Carteirinha** (feito): RN05/RN06 (horário de Brasília, status de embarque diário, relógio ao vivo), PWA/offline real (RN07).
5. **Admin & Presença** (feito): triagem com paginação no servidor, signed URLs com renovação automática, revisão, configurações de semestre/cor, lista de presença diária (`/admin/presenca` e `/presenca/[id]`).
6. **Deploy e Comercialização** (em andamento): deploy de demonstração, transição para produção e backlog pós-core.

## Plano de Infraestrutura e Deploy (Apresentação → Produção)
- **Fase 1 — Demonstração para a Prefeitura (custo zero)**:
  - Subir o projeto na **Vercel (plano Hobby)** conectado ao repositório GitHub para testar no celular e apresentar ao vivo na reunião.
  - Usar o projeto atual no **Supabase (plano Free)** durante a demonstração.
- **Fase 2 — Pós-fechamento de contrato (Produção oficial)**:
  - **Hospedagem**: na Vercel é possível fazer upgrade direto do projeto já deployado para o plano Pro, **ou** migrar o mesmo repositório para uma **VPS (R$ 30–50/mês)** rodando o build Node do Nuxt (`node .output/server/index.mjs` + Nginx/SSL), evitando o limite de 4,5 MB de payload e *cold starts*, além de permitir hospedar outros municípios na mesma máquina.
  - **Supabase (plano Free — 1 GB Storage / 500 MB Banco / 50 mil MAU)**:
    - Manter atividade nas férias escolares (acesso semanal do admin ou ping automático) para evitar pausa após 7 dias de inatividade.
    - Fazer backup manual do banco no início e no fim de cada semestre.
    - Limpar os usuários de teste antes de entregar à prefeitura, mantendo apenas a conta Admin limpa.
    - Manter apenas os PDFs do semestre ativo no Storage (ver item de limpeza no backlog abaixo) para ficar sempre bem abaixo de 1 GB.

## Backlog Pós-Core (Estudar com calma antes de implementar)
1. **Redefinição de senha pelo Admin ("Esqueci minha senha")**: permitir que o administrador gere/defina uma nova senha para o aluno no painel (sem precisar acessar o Supabase manualmente).
2. **Exportação e impressão de relatórios (CSV / Impressão)**: exportar lista de aprovados do semestre e lista de presença diária para prestação de contas e controle da prefeitura.
3. **Termo de consentimento LGPD no cadastro**: checkbox de ciência e consentimento no `/cadastro` para armazenamento dos documentos estudantis.
4. **Limpeza de PDFs de semestres encerrados**: ação em `/admin/configuracoes` para apagar do bucket `documents` apenas os PDFs de semestres já finalizados (mantendo o histórico no banco e a foto 3x4).
5. **Identidade institucional**: inclusão do brasão oficial da Prefeitura de Ferreiros - PE na carteirinha e no cabeçalho.
6. **Card de Lista de Presença de Hoje dentro de `/aluno`**: exibir um card na tela do aluno (dentro do PWA) quando houver lista aberta no dia, permitindo confirmar ou cancelar a presença em 1 toque sem depender de reabrir o link enviado no WhatsApp.
7. **Revisão geral de travas e rate limiting (anti-abuso)**: aplicar `rateLimit` e travas de frequência de uma só vez em todos os endpoints sensíveis ainda sem proteção — em especial `POST /api/presenca/[id]/confirmar` e `POST /api/presenca/[id]/cancelar` (evitar loop de confirmar/cancelar repetidamente), além de revisão geral das demais rotas de escrita.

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
