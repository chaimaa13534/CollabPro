
#!/bin/bash
set -e

psql -v ON_ERROR_STOP=1 \
  --username "$POSTGRES_USER" \
  --dbname "$POSTGRES_DB" <<'EOSQL'

SELECT 'CREATE DATABASE project_db'
WHERE NOT EXISTS (
  SELECT FROM pg_database WHERE datname = 'project_db'
)\gexec

SELECT 'CREATE DATABASE task_db'
WHERE NOT EXISTS (
  SELECT FROM pg_database WHERE datname = 'task_db'
)\gexec

EOSQL

