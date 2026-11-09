#!/bin/bash
set -euo pipefail

mode="${1:-fail}"
shift

missing=0
for name in "$@"; do
  value="${!name-}"
  if [ -z "$value" ]; then
    if [ "$mode" = "fail" ]; then
      echo "::error::Required setting ${name} is empty"
    else
      echo "::warning::Required setting ${name} is empty"
    fi
    missing=1
  fi
done

if [ "$missing" -ne 0 ] && [ "$mode" = "fail" ]; then
  exit 1
fi
