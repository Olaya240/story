#!/usr/bin/env bash
# ==============================================================================
# STORY CONNECT — AUTOMATED POSTGRESQL BACKUP SCRIPT
# ==============================================================================
set -euo pipefail

TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
BACKUP_DIR="${BACKUP_DIR:-/var/backups/story-connect}"
DB_HOST="${DB_HOST:-postgres}"
DB_PORT="${DB_PORT:-5432}"
DB_NAME="${POSTGRES_DB:-story_connect_db}"
DB_USER="${POSTGRES_USER:-story_user}"
PGPASSWORD="${POSTGRES_PASSWORD:-story_password}"
export PGPASSWORD

RETENTION_DAYS="${RETENTION_DAYS:-30}"
FILENAME="story_connect_backup_${TIMESTAMP}.dump.gz"
FILEPATH="${BACKUP_DIR}/${FILENAME}"

mkdir -p "${BACKUP_DIR}"

echo "=================================================================="
echo "STORY CONNECT — Starting Database Backup: ${TIMESTAMP}"
echo "Database: ${DB_NAME} on ${DB_HOST}:${DB_PORT}"
echo "=================================================================="

# 1. Execute pg_dump with gzip compression
echo "[1/4] Dumping database with pg_dump..."
pg_dump -h "${DB_HOST}" -p "${DB_PORT}" -U "${DB_USER}" -F c -b -v "${DB_NAME}" | gzip > "${FILEPATH}"

BACKUP_SIZE=$(du -h "${FILEPATH}" | cut -f1)
echo "[2/4] Backup created successfully: ${FILEPATH} (${BACKUP_SIZE})"

# 2. Upload to S3 / Cloud Storage if configured
if [[ -n "${BACKUP_S3_BUCKET:-}" ]]; then
  echo "[3/4] Uploading backup to S3 bucket: s3://${BACKUP_S3_BUCKET}/backups/${FILENAME}..."
  if command -v aws >/dev/null 2>&1; then
    aws s3 cp "${FILEPATH}" "s3://${BACKUP_S3_BUCKET}/backups/${FILENAME}" \
      --region "${BACKUP_S3_REGION:-us-east-1}" \
      --storage-class STANDARD_IA
    echo "✓ S3 upload complete."
  else
    echo "⚠ AWS CLI not found on host. Backup saved locally."
  fi
else
  echo "[3/4] S3 bucket not configured. Keeping local archive."
fi

# 3. Clean up backups older than RETENTION_DAYS
echo "[4/4] Applying retention policy (${RETENTION_DAYS} days)..."
find "${BACKUP_DIR}" -type f -name "story_connect_backup_*.dump.gz" -mtime +"${RETENTION_DAYS}" -exec rm -f {} +
echo "✓ Old archives purged."

echo "=================================================================="
echo "Backup completed successfully at $(date)"
echo "=================================================================="
