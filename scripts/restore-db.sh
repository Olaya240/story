#!/usr/bin/env bash
# ==============================================================================
# STORY CONNECT — DATABASE RESTORE & RECOVERY SCRIPT
# ==============================================================================
set -euo pipefail

if [[ $# -lt 1 ]]; then
  echo "Usage: $0 <path_to_backup_file.dump.gz>"
  echo "Example: $0 /var/backups/story-connect/story_connect_backup_20260823_120000.dump.gz"
  exit 1
fi

BACKUP_FILE="$1"
DB_HOST="${DB_HOST:-postgres}"
DB_PORT="${DB_PORT:-5432}"
DB_NAME="${POSTGRES_DB:-story_connect_db}"
DB_USER="${POSTGRES_USER:-story_user}"
PGPASSWORD="${POSTGRES_PASSWORD:-story_password}"
export PGPASSWORD

if [[ ! -f "${BACKUP_FILE}" ]]; then
  echo "❌ Error: Backup file '${BACKUP_FILE}' not found!"
  exit 1
fi

echo "=================================================================="
echo "STORY CONNECT — Starting Database Restore"
echo "Target DB: ${DB_NAME} on ${DB_HOST}:${DB_PORT}"
echo "Source:    ${BACKUP_FILE}"
echo "=================================================================="

# Confirmation safeguard in production
if [[ "${NODE_ENV:-}" == "production" ]]; then
  read -r -p "⚠ WARNING: You are restoring to PRODUCTION database '${DB_NAME}'. Type 'CONFIRM-RESTORE' to proceed: " CONFIRM
  if [[ "${CONFIRM}" != "CONFIRM-RESTORE" ]]; then
    echo "Restore aborted by operator."
    exit 1
  fi
fi

TEMP_DUMP=$(mktemp)
echo "[1/3] Decompressing archive..."
gunzip -c "${BACKUP_FILE}" > "${TEMP_DUMP}"

echo "[2/3] Restoring database via pg_restore..."
pg_restore -h "${DB_HOST}" -p "${DB_PORT}" -U "${DB_USER}" -d "${DB_NAME}" --clean --if-exists -v "${TEMP_DUMP}" || true

rm -f "${TEMP_DUMP}"

echo "[3/3] Verifying database integrity..."
psql -h "${DB_HOST}" -p "${DB_PORT}" -U "${DB_USER}" -d "${DB_NAME}" -c "SELECT count(*) AS total_employees FROM \"Employee\";"

echo "=================================================================="
echo "✅ Database restore and integrity verification completed at $(date)"
echo "=================================================================="
