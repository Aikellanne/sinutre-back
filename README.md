# SiNutre - Backend

O SiNutre é uma aplicação web para acompanhamento nutricional, permitindo registrar refeições, acompanhar consumo calórico, visualizar macronutrientes, calcular IMC e monitorar métricas alimentares. Este projeto foi desenvolvido como Projeto Final do curso de Formação em Desenvolvimento Web Moderno.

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
https://sinutre-back-production-8d77.up.railway.app

## Autoria

Projeto acadêmico com implementações e adaptações realizadas por Aikellanne Almeida.