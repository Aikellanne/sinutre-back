# SiNutre - Backend

Backend da aplicação **SiNutre**, responsável pela autenticação dos usuários, gerenciamento de alimentos, refeições e dados nutricionais. Este projeto foi desenvolvido como Projeto Final da Formação em Desenvolvimento Web Moderno.

## Tecnologias

- Node.js
- Express
- TypeScript
- Prisma ORM
- SQLite
- JWT
- GitHub OAuth

## Setup

```bash
npm install
cp .env.example .env          # preencha GITHUB_CLIENT_ID/SECRET e JWT_SECRET
npx prisma migrate dev        # cria prisma/dev.db e aplica as tabelas
npm run dev
```

O banco é um único arquivo em `prisma/dev.db` (ignorado pelo git). Para zerar,
basta apagar o arquivo e rodar `npx prisma migrate dev` de novo.

## Frontend

O frontend do projeto está disponível em:

Repositório:
https://github.com/Aikellanne/sinutre-front

## Aplicação em produção

Backend (Railway): 
https://...

## Autoria

Projeto acadêmico com implementações e adaptações realizadas por Aikellanne Almeida.