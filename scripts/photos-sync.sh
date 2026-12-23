#!/usr/bin/env bash
# Keep the product photos in the S3 bucket and the repo copy (photos/) in step.
#   scripts/photos-sync.sh push   repo -> bucket (new environments, restores)
#   scripts/photos-sync.sh pull   bucket -> repo (backup of photos uploaded in /admin)
# Bucket: PHOTO_BUCKET (default 372377820193-online-shop), region PHOTO_BUCKET_REGION
# (default ap-southeast-2). Only the products/ prefix is synced; nothing is deleted.
set -euo pipefail
cd "$(dirname "$0")/.."
BUCKET="${PHOTO_BUCKET:-372377820193-online-shop}"
REGION="${PHOTO_BUCKET_REGION:-ap-southeast-2}"
case "${1:-}" in
  push)
    aws s3 sync photos/products "s3://$BUCKET/products" --region "$REGION" \
      --exclude "*" --include "*.webp" --include "*.jpg" --include "*.png" \
      --cache-control "public, max-age=31536000, immutable" --only-show-errors
    ;;
  pull)
    aws s3 sync "s3://$BUCKET/products" photos/products --region "$REGION" --only-show-errors
    echo "Pulled. Commit photos/ to keep the backup."
    ;;
  *) echo "usage: $0 push|pull" >&2; exit 2 ;;
esac
echo "$(aws s3 ls "s3://$BUCKET/products/" --region "$REGION" | wc -l | tr -d ' ') photos in s3://$BUCKET/products/, $(ls photos/products | wc -l | tr -d ' ') in photos/products/"
