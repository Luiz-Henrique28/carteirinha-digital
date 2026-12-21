# Carteirinha Digital Estudantil 🪪

Sistema web full-stack para solicitação, emissão e validação de carteirinhas de transporte estudantil com controle semestral, mecanismo visual antifraude e suporte offline.

---

## 🚀 Tecnologias

- **Framework Full-Stack:** [Nuxt 3](https://nuxt.com/) (Vue 3 + Nitro Engine)
- **Estilização:** [Tailwind CSS](https://tailwindcss.com/)
- **Backend-as-a-Service:** [Supabase](https://supabase.com/) (PostgreSQL, Auth e Storage)
- **Validação de Dados:** [Zod](https://zod.dev/) e validação binária de arquivos (*magic bytes*)

---

## 🔒 Princípios de Segurança e Regras

- **Arquitetura Server-Side Only:** Toda a comunicação com o Supabase é feita exclusivamente pelas rotas de servidor (`server/api/*`). Chaves de serviço e tokens confidenciais nunca chegam ao cliente.
- **Sessão Persistente de 180 dias:** Gerenciamento transparente via cookies `HttpOnly` com renovação de token no servidor.
- **Validação de Documentos:** Proteção contra manipulação de extensões via verificação de assinatura binária de arquivos (PDF e JPEG/WebP).
- **Controle Semestral Global:** Gestão do semestre vigente centralizada para evitar solicitações fora do período.

Consulte o arquivo [PRD.md](./PRD.md) para detalhes completos dos requisitos e regras de negócio (`RN01` a `RN08`).

---

## 🛠️ Como Executar Localmente

### 1. Clonar o repositório e instalar dependências

```bash
git clone https://github.com/Luiz-Henrique28/carteirinha-digital.git
cd carteirinha-digital
npm install
```

### 2. Configurar o Banco de Dados (Supabase)

1. Crie um projeto no Supabase.
2. Acesse o **SQL Editor** do Supabase e execute o script contido em:
   ```
   supabase/migrations/0001_init.sql
   ```
3. No painel do Supabase, acesse **Authentication > Providers > Email** e desative a opção **"Confirm email"** (o sistema utiliza autenticação via CPF).

### 3. Configurar variáveis de ambiente

Copie o arquivo de exemplo e preencha com as credenciais do seu projeto Supabase:

```bash
cp .env.example .env
```

Campos necessários no `.env`:
```env
NUXT_SUPABASE_URL=https://seu-projeto.supabase.co
NUXT_SUPABASE_ANON_KEY=sua-anon-key
NUXT_SUPABASE_SERVICE_KEY=sua-service-role-key
```

### 4. Iniciar o servidor de desenvolvimento

```bash
npm run dev
```

A aplicação estará disponível em `http://localhost:3000`.

---

## 🧪 Testando as APIs

Uma coleção pronta para o **Postman** com todas as rotas de autenticação e exemplos de requisição está disponível no diretório:

```
postman/carteirinha-auth.postman_collection.json
```

Importe o arquivo no Postman e execute as requisições apontando para `http://localhost:3000`.

---

## 📋 Próximas Melhorias (Backlog)

As melhorias planejadas pós-core e o plano de infraestrutura/deploy estão documentados em [ROADMAP.md](./ROADMAP.md), incluindo:
- Card de **Lista de Presença de Hoje** diretamente em `/aluno` (para confirmar e cancelar presença dentro do PWA sem precisar voltar ao link do WhatsApp).
- **Travas de frequência / Rate Limit geral** (incluindo proteção contra confirmações e cancelamentos repetidos na lista de presença).
- Exportação/impressão de relatórios, limpeza de PDFs de semestres encerrados, termo LGPD e redefinição de senha pelo Admin.
