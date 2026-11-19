# CRM Lustro

Painel da operação Lustro: leads do Respondi, funil comercial, agenda, métricas, propostas, passagem de bastão, clientes, entregas, mídia, metas e financeiro.

## Desenvolvimento

Requer Node.js 22 e um projeto Supabase com o schema da Lustro.

```sh
npm ci
npm run dev
```

Crie `.env.local` com as variáveis abaixo. Não versione valores nem copie a chave de serviço para variáveis `NEXT_PUBLIC_`.

```dotenv
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
RESPONDI_WEBHOOK_TOKEN=
```

## Banco de dados

Em um banco novo, aplique primeiro o SQL de estrutura em `CRM-LUSTRO-SPEC.md`. Em seguida, execute no SQL Editor do projeto correto:

1. `sql/2026-09-25-pontuacao-condicional.sql`
2. `sql/2026-10-20-conclusao.sql`

A segunda migração é transacional e pode ser executada novamente. Mantém os IDs existentes de etapas, inclui follow-up para agendamento e pós reunião, adiciona armazenamento privado de materiais e habilita realtime. As tabelas da aplicação terminam em `_lustro`, pois o banco pode ser compartilhado.

Ela instala as funções que agendam reuniões, registram resultados, programam follow-ups, criam funis e alteram propostas. O frontend e essas funções devem ser atualizados juntos. A passagem de bastão cria cliente e mensalidades em uma transação e rejeita fechamento duplicado.

Horários da agenda usam `America/Fortaleza` (UTC-3). O período global não altera a semana da agenda.

## Verificações

```sh
npm test
npm run lint
npm run build
```

`npm test` executa PostgreSQL em memória com PGlite. Usa o schema documentado e testa migração repetida, follow-ups, conflito de horários, reagendamento, resultados de reunião, fechamento sem duplicação, geração de mensalidades, histórico de propostas e criação de funil. Não acessa dados reais e não substitui a validação no projeto Supabase.

`node scripts/verificar-banco.cjs` usa `.env.local` para conferir, somente por leitura, a disponibilidade das tabelas. Exibe apenas status HTTP e contagens.

## Vercel

Use `crm-lustro` como Root Directory quando o repositório contiver a pasta externa. Framework: Next.js. Build: `npm run build`. Configure as quatro variáveis de ambiente em cada ambiente utilizado. Depois de alterar variáveis, faça um novo deploy.

O build verifica TypeScript. Não desative essa verificação para contornar erros. A função `criar_funil_lustro` está declarada em `src/types/database.ts`; mudanças no schema devem ser acompanhadas da atualização dos tipos.

Após aplicar as migrações e publicar, valide com uma conta interna:

1. Cadastre um closer em Configurações e um lead de teste no CRM.
2. Arraste o lead para cada follow-up, informe a data e confira o histórico e o próximo contato.
3. Arraste para Reunião agendada, confirme data/hora/closer e confira a agenda. Cancele o diálogo em outra tentativa e confira que o card mantém a etapa anterior.
4. Tente agendar outro lead no mesmo horário do closer. O sistema deve recusar sem alterar etapas.
5. Marque uma reunião como realizada, registre uma proposta e conclua a passagem de bastão.
6. Confira um cliente e a quantidade correta de mensalidades no financeiro. Repita a tentativa de fechamento e confirme que não duplica registros.

## Escopo

Marketing permite lançar investimento de mídia. Gestão completa de campanhas, metas de marketing, Assistente IA e conexão com Google Agenda continuam como funcionalidades futuras, conforme a especificação. Não há envio de WhatsApp, email, cobrança ou integração de pagamento.

Metas de NPS e retenção usam a situação atual dos clientes; a interface identifica esses indicadores. Não há pesquisa automática de NPS ou histórico mensal de status de clientes.
