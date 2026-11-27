#!/usr/bin/env bash
# Injects alameer.css and alameer.js into LuCI's bootstrap header.ut (OpenWrt 23.05.x).
# Usage: scripts/inject-theme-assets.sh <imagebuilder_dir>
# The patched header.ut is written to files/ so ImageBuilder overlays it onto the image.
set -euo pipefail

IB_DIR="${1:?usage: $0 <imagebuilder_dir>}"
REPO_DIR="$(cd "$(dirname "$0")/.." && pwd)"
DEST="$REPO_DIR/files/usr/share/ucode/luci/template/themes/bootstrap"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

IPK="$(ls "$IB_DIR"/packages/luci-base_*.ipk 2>/dev/null | head -n 1 || true)"
if [ -z "$IPK" ]; then
	echo "[*] luci-base not found in ImageBuilder packages/, fetching from the 23.05.5 luci feed"
	FEED="https://downloads.openwrt.org/releases/23.05.5/packages/mipsel_24kc/luci"
	NAME="$(curl -fsSL "$FEED/Packages.gz" | gunzip -c | awk '/^Filename: luci-base_/ {print $2; exit}')"
	[ -n "$NAME" ] || { echo "[!] luci-base not found in the feed index"; exit 1; }
	curl -fsSL -o "$TMP/luci-base.ipk" "$FEED/$NAME"
	IPK="$TMP/luci-base.ipk"
fi

# An .ipk is a tar.gz that contains data.tar.gz with the package files.
tar -xzf "$IPK" -C "$TMP" ./data.tar.gz 2>/dev/null || tar -xzf "$IPK" -C "$TMP" data.tar.gz
mkdir -p "$TMP/data"
tar -xzf "$TMP/data.tar.gz" -C "$TMP/data"

HDR="$TMP/data/usr/share/ucode/luci/template/themes/bootstrap/header.ut"
[ -f "$HDR" ] || { echo "[!] header.ut not found inside luci-base"; exit 1; }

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
