#!/usr/bin/env bash
# One-time: apply the CORS rule on the Hetzner Object Storage bucket so the admin web app can upload
# directly from the browser (presigned PUT). Keys are typed at a prompt, never stored or echoed.
# Usage: bash s3-setup.sh <bucket> <location>      e.g.  bash s3-setup.sh zatgolearn-media fsn1
set -euo pipefail
BUCKET="${1:?bucket name}"; LOC="${2:?location: fsn1 | nbg1 | hel1}"
ENDPOINT="https://${LOC}.your-objectstorage.com"
ORIGIN="${WEB_ORIGIN:-https://zatgolearn.zatgoinnovation.com}"

read -r -p "S3 access key: " AWS_ACCESS_KEY_ID
read -r -s -p "S3 secret key: " AWS_SECRET_ACCESS_KEY; echo
export AWS_ACCESS_KEY_ID AWS_SECRET_ACCESS_KEY AWS_DEFAULT_REGION="$LOC"

CORS=$(mktemp); trap 'rm -f "$CORS"' EXIT
cat >"$CORS" <<JSON
{"CORSRules":[{
  "AllowedOrigins":["$ORIGIN"],
  "AllowedMethods":["PUT","GET","HEAD"],
  "AllowedHeaders":["*"],
  "ExposeHeaders":["ETag"],
  "MaxAgeSeconds":3600
}]}
JSON

AWS="docker run --rm -i -v $CORS:/cors.json:ro -e AWS_ACCESS_KEY_ID -e AWS_SECRET_ACCESS_KEY -e AWS_DEFAULT_REGION amazon/aws-cli"
$AWS --endpoint-url "$ENDPOINT" s3api put-bucket-cors --bucket "$BUCKET" --cors-configuration file:///cors.json
echo "--- CORS now:"; $AWS --endpoint-url "$ENDPOINT" s3api get-bucket-cors --bucket "$BUCKET"
