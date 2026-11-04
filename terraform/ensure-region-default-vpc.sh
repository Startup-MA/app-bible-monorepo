#!/bin/bash
# DigitalOcean refuses to delete the default VPC in a region. Keep an empty
# spare network and mark it as the default so the cluster VPC can be removed.
set -euo pipefail

region="${1:?region is required}"
name="bible-${region}-default"
range="172.31.0.0/16"

find_id() {
  doctl vpcs list --output json | jq -r --arg name "$name" --arg region "$region" \
    '.[] | select(.name == $name and .region == $region) | .id' | head -n 1
}

id="$(find_id)"
if [ -z "$id" ]; then
  echo "Creating spare default VPC ${name} (${range}) in ${region}"
  doctl vpcs create --name "$name" --region "$region" --ip-range "$range"
  id="$(find_id)"
fi

if [ -z "$id" ]; then
  echo "Spare VPC ${name} was not created in ${region}" >&2
  exit 1
fi

echo "Setting ${name} (${id}) as the default VPC in ${region}"
doctl vpcs update "$id" --default=true
