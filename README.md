# Sistema de Gerenciamento de Chamados

Aplicação web desenvolvida para o gerenciamento de chamados de suporte técnico, permitindo a abertura, acompanhamento e resolução de solicitações de acordo com o perfil de cada usuário.

## Tecnologias utilizadas

- Next.js (App Router)
- TypeScript
- Tailwind CSS
- shadcn/ui
- Better Auth
- Prisma ORM
- PostgreSQL
- Docker
- Bun

## Funcionalidades

- Cadastro, login e logout de usuários.
- Dashboard com indicadores dos chamados.
- Cadastro, listagem, edição e exclusão de chamados.
- Visualização detalhada dos chamados.
- Pesquisa por título.
- Filtros por status e prioridade.
- Gerenciamento de usuários.
- Controle de acesso por perfil.
- Interface responsiva.

## Perfis de usuário

### Administrador

- Visualizar todos os chamados.
- Criar, editar e excluir chamados.
- Atribuir chamados aos técnicos.
- Gerenciar os perfis dos usuários.
- Desativar e reativar usuários.

### Técnico

- Visualizar os chamados atribuídos a ele.
- Editar os chamados sob sua responsabilidade.
- Atualizar o status dos chamados.

### Solicitante

- Criar chamados.
- Visualizar seus próprios chamados.
- Acompanhar o andamento das solicitações.

## Status dos chamados

- Aberto
- Em andamento
- Concluído

## Prioridades

- Baixa
- Média
- Alta

## Pré-requisitos

Antes de executar o projeto, tenha instalado em sua máquina:

- Node.js 24
- Bun
- Docker
- Git

## Como executar o projeto

### 1. Clonar o repositório

```bash
git clone <URL_DO_REPOSITORIO>
```

Acesse a pasta do projeto:

```bash
cd Chamado
```

### 2. Instalar as dependências

```bash
bun install
```

### 3. Configurar o banco de dados

Execute o comando abaixo para criar um container PostgreSQL utilizando o Docker:

```bash
docker run --name postgres-chamado \
  -e POSTGRES_USER=postgres \
  -e POSTGRES_PASSWORD=docker \
  -e POSTGRES_DB=chamado \
  -p 127.0.0.1:5433:5432 \
  -v chamado_data:/var/lib/postgresql/data \
  -d postgres:17
```

Verifique se o container está em execução:

```bash
docker ps
```

### 4. Configurar as variáveis de ambiente

Crie um arquivo `.env` na raiz do projeto e adicione as seguintes variáveis:

```env
DATABASE_URL="postgresql://postgres:docker@localhost:5433/chamado?schema=public"

BETTER_AUTH_SECRET="SUA_CHAVE_SECRETA"

BETTER_AUTH_URL="http://localhost:3000"
```

Para gerar uma chave secreta, execute:

```bash
openssl rand -hex 32
```

Copie o valor gerado e substitua `SUA_CHAVE_SECRETA`.

O arquivo `.env` não deve ser enviado ao repositório.

### 5. Configurar o Prisma

Gere o Prisma Client:

```bash
bunx prisma generate
```

Execute as migrations para criar as tabelas no banco de dados:

```bash
bunx prisma migrate deploy
```

### 6. Iniciar a aplicação

```bash
bun dev
```

Acesse a aplicação pelo navegador:

http://localhost:3000

## Visualizar o banco de dados

Para visualizar e gerenciar os registros do banco de dados utilizando o Prisma Studio, execute:

```bash
bunx prisma studio
```

## Gerenciamento do container

Para parar o container:

```bash
docker stop postgres-chamado
```

Para iniciar novamente:

```bash
docker start postgres-chamado
```

## Estrutura do projeto

```text
Chamado/
├── prisma/
│   ├── migrations/
│   └── schema.prisma
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── auth/
│   │   │   │   └── [...all]/
│   │   │   │       └── route.ts
│   │   │   └── painel/
│   │   │       └── route.ts
│   │   ├── layout.tsx
│   │   ├── page.tsx
│   │   ├── painel.tsx
│   │   └── style.css
│   ├── components/
│   │   └── ui/
│   │       └── button.tsx
│   └── lib/
│       ├── auth.ts
│       ├── options.ts
│       ├── painel.ts
│       └── utils.ts
├── .env
├── .gitignore
├── package.json
├── next.config.mjs
└── tsconfig.json
```

## Banco de dados

O projeto utiliza o PostgreSQL para persistência dos dados e o Prisma ORM para realizar as operações no banco.

| Tabela | Descrição |
|--------|-----------|
| User | Armazena os dados e perfis dos usuários. |
| Session | Armazena as sessões de autenticação. |
| Account | Armazena as informações das contas de autenticação. |
| Verification | Armazena registros de verificação. |
| Ticket | Armazena os chamados de suporte técnico. |

## Autenticação

A autenticação é realizada pelo Better Auth, responsável pelo cadastro, login, logout, gerenciamento de sessões e proteção das senhas.

O controle de permissões é realizado no servidor, de acordo com o perfil do usuário autenticado.

## Observações

O sistema está configurado para demonstração local e permite selecionar o perfil durante o cadastro, incluindo o perfil de administrador. Para utilização em produção, essa funcionalidade deve ser restringida.

As credenciais do PostgreSQL apresentadas neste documento são destinadas exclusivamente ao ambiente de desenvolvimento.

## Finalidade

Projeto de referência para estudo de desenvolvimento web com Next.js, TypeScript, autenticação e integração com banco de dados, elaborado com auxílio de inteligência artificial.