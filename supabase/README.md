# Supabase

The frontend uses Supabase RPCs instead of the Spring `/api` endpoints. The migration
creates the PostgreSQL schema, prioritization views, and RPCs for the existing screens.

## Set up the database

1. In the new Supabase project, open **SQL Editor** and run
   [`migrations/20261215193300_create_sad_pe_schema.sql`](./migrations/20261215193300_create_sad_pe_schema.sql).
2. Run [`seed.sql`](./seed.sql) to load reference/domain records. It contains no student data.
3. If you have a local MySQL-format demo-data dump, import it from a terminal with the
   session-pooler values from **Connect**. Point `SADPE_DATA_SQL` to the local dump; it is
   never copied into this repository:

   ```sh
   export SADPE_DATA_SQL='/path/to/03-dados-alunos.sql'
   export SUPABASE_DB_HOST='your-session-pooler-host'
   export SUPABASE_DB_PORT='5432'
   export SUPABASE_DB_USER='postgres.your-project-ref'
   bash supabase/import-student-demo-data.sh
   ```

   `psql` prompts for the database password; it is not placed in the command or source.
   The importer converts the MySQL `INSERT` syntax into PostgreSQL and removes its temporary
   file when finished. Do not commit the data dump or transformed data.

The migration enables RLS on every table, grants no direct table access to browser roles,
and exposes only the RPC functions used by the app. Public visitors can read the published
demo views and call the constrained attendance-registration RPC; they cannot update or
delete database rows directly.

## Connect the Vercel frontend

Set these Vercel environment variables for Preview and Production:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY`

The same values can be placed in `frontend/.env.local` for local development; that file is
gitignored. A publishable key is intended for browser use with the database permissions
defined in the migration. Never use a `service_role` or secret key in frontend code.
