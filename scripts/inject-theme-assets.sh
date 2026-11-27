#!/usr/bin/env bash
# Injects alameer.css and alameer.js into LuCI's bootstrap header.ut (OpenWrt 23.05.x).
# Usage: scripts/inject-theme-assets.sh <imagebuilder_dir>
set -euo pipefail

IB_DIR="${1:?usage: $0 <imagebuilder_dir>}"
REPO_DIR="$(cd "$(dirname "$0")/.." && pwd)"
DEST="$REPO_DIR/files/usr/share/ucode/luci/template/themes/bootstrap"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

IPK="$(find "$IB_DIR/packages" -type f -name 'luci-theme-bootstrap_*.ipk' 2>/dev/null | head -n 1 || true)"
if [ -z "$IPK" ]; then
	echo "[*] luci-theme-bootstrap not found in ImageBuilder packages/, fetching from luci feed"
	FEED="$(awk '/luci/ && /^src\/gz/ {print $3; exit}' "$IB_DIR/repositories.conf" 2>/dev/null || true)"
	[ -n "$FEED" ] || FEED="https://openwrt.org"
	curl -fsSL -o "$TMP/Packages.gz" "$FEED/Packages.gz"
	gunzip -dc "$TMP/Packages.gz" > "$TMP/Packages"
	NAME="$(awk '/^Filename: luci-theme-bootstrap_/ {print $2; exit}' "$TMP/Packages")"
	[ -n "$NAME" ] || { echo "[!] luci-theme-bootstrap not found in $FEED/Packages.gz" >&2; exit 1; }
	curl -fsSL -o "$TMP/luci-theme-bootstrap.ipk" "$FEED/$NAME"
	IPK="$TMP/luci-theme-bootstrap.ipk"
fi

mkdir -p "$TMP/pkg" "$TMP/data"
if ! tar -xzf "$IPK" -C "$TMP/pkg" 2>/dev/null; then
	(cd "$TMP/pkg" && ar x "$IPK")
fi

DATA_TAR="$(find "$TMP/pkg" -type f -name 'data.tar*' | head -n 1)"
[ -n "$DATA_TAR" ] || { echo "[!] data.tar.* not found inside $IPK" >&2; exit 1; }

case "$DATA_TAR" in
	*.zst) tar --use-compress-program=unzstd -xf "$DATA_TAR" -C "$TMP/data" ;;
	*)     tar -xf "$DATA_TAR" -C "$TMP/data" ;;
esac

HDR="$(find "$TMP/data" -type f -path '*/themes/bootstrap/header.ut' | head -n 1)"
[ -f "$HDR" ] || { echo "[!] header.ut not found inside luci-theme-bootstrap" >&2; exit 1; }

python3 - "$HDR" <<'PY'
import sys

path = sys.argv[1]
text = open(path, encoding="utf-8").read()
if "alameer/alameer.css" in text:
    print("[=] header.ut already patched")
    sys.exit(0)
if "</head>" not in text:
    sys.exit("[!] </head> not found in header.ut")
inject = (
    '\t<link rel="stylesheet" href="{{ resource }}/alameer/alameer.css">\n'
    '\t<script src="{{ resource }}/alameer/alameer.js"></script>\n'
)
text = text.replace("</head>", inject + "</head>", 1)
open(path, "w", encoding="utf-8").write(text)
print("[+] header.ut patched")
PY

mkdir -p "$DEST"
cp "$HDR" "$DEST/header.ut"
echo "[+] overlay ready: $DEST/header.ut"
