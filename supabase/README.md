# Supabase

O frontend usa chamadas RPC do Supabase em vez dos endpoints `/api` do Spring. A migração
cria o esquema PostgreSQL, as visões de priorização e as funções RPC usadas pelas telas atuais.

## Configurar o banco de dados

1. No novo projeto Supabase, abra o **Editor SQL** e execute
   [`migrations/20261215193300_create_sad_pe_schema.sql`](./migrations/20261215193300_create_sad_pe_schema.sql).
2. Execute [`seed.sql`](./seed.sql) para carregar os dados de referência do sistema. O arquivo não contém dados de estudantes.
3. Se você tiver um dump local de dados de demonstração no formato MySQL, importe-o pelo terminal usando os
   dados do pooler de sessão disponíveis em **Conectar**. Aponte `SADPE_DATA_SQL` para o dump local; ele
   não é copiado para este repositório:

   ```sh
   export SADPE_DATA_SQL='/path/to/03-dados-alunos.sql'
   export SUPABASE_DB_HOST='your-session-pooler-host'
   export SUPABASE_DB_PORT='5432'
   export SUPABASE_DB_USER='postgres.your-project-ref'
   bash supabase/import-student-demo-data.sh
   ```

   O `psql` solicitará a senha do banco; ela não é incluída no comando nem no código-fonte.
   O importador converte a sintaxe `INSERT` do MySQL para PostgreSQL e remove o arquivo
   temporário ao terminar. Não envie o dump nem os dados convertidos para o Git.

A migração habilita RLS em todas as tabelas, não concede acesso direto a elas para os papéis
do navegador e expõe somente as funções RPC usadas pelo aplicativo. Visitantes podem ler as
visões públicas da demonstração e chamar a função restrita de registro de atendimentos, mas
não podem atualizar nem excluir diretamente os registros do banco.

## Conectar o frontend da Vercel

Configure estas variáveis de ambiente na Vercel para os ambientes de Pré-visualização e Produção:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY`

Os mesmos valores podem ser definidos em `frontend/.env.local` para desenvolvimento local;
esse arquivo é ignorado pelo Git. A chave publicável foi feita para uso no navegador com as
permissões de banco definidas na migração. Nunca use uma chave `service_role` ou secreta no
código do frontend.
