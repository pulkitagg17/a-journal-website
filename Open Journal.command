#!/bin/sh
# Double-click to open My Journal.
cd "$(dirname "$0")" || exit 1
exec /usr/bin/python3 journal.py
