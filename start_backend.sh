#!/usr/bin/env bash
set -e
cd "$(dirname "$0")"
echo "Starting Student Mental Wellness API on http://127.0.0.1:2200"
python3 -m uvicorn main:app --host 127.0.0.1 --port 2200
