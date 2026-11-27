#!/usr/bin/env bash
# Optional: builds a regulatory.db that adds the permissive ZZ domain used by superchannel.
# Usage: scripts/build-regdb.sh <files_dir>
# WARNING: higher TX power and extra channels may be illegal where you live. You are responsible.
set -euo pipefail

FILES_DIR="${1:?usage: $0 <files_dir>}"
WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT

git clone --depth 1 https://git.kernel.org/pub/scm/linux/kernel/git/sforshee/wireless-regdb.git "$WORK/regdb"
cd "$WORK/regdb"

cat >> db.txt <<'EOF'

# Alameer custom ZZ domain (permissive, user responsibility)
country ZZ: DFS-ETSI
	(2400 - 2483 @ 40), (20)
	(5150 - 5250 @ 80), (23)
	(5250 - 5350 @ 80), (23), DFS
	(5470 - 5725 @ 160), (30), DFS
	(5725 - 5850 @ 80), (30)
EOF

python3 db2bin.py regulatory.db db.txt
mkdir -p "$FILES_DIR/lib/firmware"
cp regulatory.db "$FILES_DIR/lib/firmware/regulatory.db"
echo "[+] regulatory.db written to $FILES_DIR/lib/firmware/"
