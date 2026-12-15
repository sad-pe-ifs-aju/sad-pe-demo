#!/usr/bin/env bash
set -euo pipefail

root="$(cd "$(dirname "$0")/.." && pwd)"
source_file="${SADPE_DATA_SQL:-$root/database/init/03-dados-alunos.sql}"

if [[ ! -f "$source_file" ]]; then
  echo "Missing demo-data dump at $source_file. Set SADPE_DATA_SQL to its local path." >&2
  exit 1
fi

if [[ -z "${SUPABASE_DB_HOST:-}" || -z "${SUPABASE_DB_USER:-}" ]]; then
  echo "Set SUPABASE_DB_HOST and SUPABASE_DB_USER from the Supabase session-pooler settings." >&2
  exit 1
fi

temporary_sql="$(mktemp)"
trap 'rm -f "$temporary_sql"' EXIT

{
  printf 'SET CONSTRAINTS ALL DEFERRED;\n'
  sed -n '/^INSERT INTO /p' "$source_file" \
    | sed -e 's/`//g' -e 's/_utf8mb4//g' -e "s/\\\\'/''/g"
  cat <<'SQL'
SELECT setval(
  pg_get_serial_sequence('public.execucoes_priorizacao', 'id_execucao'),
  COALESCE(MAX(id_execucao), 1),
  COUNT(*) > 0
)
FROM public.execucoes_priorizacao;
SQL
} >"$temporary_sql"

if command -v psql >/dev/null 2>&1 && psql --version >/dev/null 2>&1; then
  psql \
    --host="$SUPABASE_DB_HOST" \
    --port="${SUPABASE_DB_PORT:-5432}" \
    --username="$SUPABASE_DB_USER" \
    --dbname="${SUPABASE_DB_NAME:-postgres}" \
    --set=ON_ERROR_STOP=1 \
    --quiet \
    --single-transaction \
    --file="$temporary_sql"
elif command -v docker >/dev/null 2>&1; then
  docker_arguments=(run --rm --interactive --network host --env PGPASSWORD)
  if [[ -t 0 ]]; then
    docker_arguments+=(--tty)
  elif [[ -z "${PGPASSWORD:-}" ]]; then
    echo "Run this script in a terminal to enter the database password securely." >&2
    exit 1
  fi
  docker "${docker_arguments[@]}" \
    --volume "$temporary_sql:/tmp/student-demo-data.sql:ro" \
    postgres:17-alpine \
    psql \
      --host="$SUPABASE_DB_HOST" \
      --port="${SUPABASE_DB_PORT:-5432}" \
      --username="$SUPABASE_DB_USER" \
      --dbname="${SUPABASE_DB_NAME:-postgres}" \
      --set=ON_ERROR_STOP=1 \
      --quiet \
      --single-transaction \
      --file=/tmp/student-demo-data.sql
else
  echo "Install psql or Docker before importing data." >&2
  exit 1
fi

echo "Demo data imported."
