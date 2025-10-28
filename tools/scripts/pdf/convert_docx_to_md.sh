#!/usr/bin/env bash
set -euo pipefail

if [[ $# -lt 2 ]]; then
  echo "Usage: $0 <SRC_DIR> <DST_MD_DIR>" >&2
  exit 1
fi

SRC_DIR="$1"
DST_MD_DIR="$2"

if [[ ! -d "$SRC_DIR" ]]; then
  echo "[ERR] SRC_DIR not found: $SRC_DIR" >&2
  exit 1
fi

mkdir -p "$DST_MD_DIR"

# find all .docx (case-insensitive), convert recursively
find "$SRC_DIR" -type f \( -iname '*.docx' -o -iname '*.DOCX' \) -print0 | \
while IFS= read -r -d '' f; do
  # relative path from SRC_DIR
  rel="${f#"$SRC_DIR"/}"
  # strip .docx extension (case-insensitive) for base path
  base="$rel"
  base="${base%.docx}"
  base="${base%.DOCX}"

  out_md_dir="$DST_MD_DIR/$(dirname "$base")"
  out_media_dir="$DST_MD_DIR/$base"
  out_md_path="$DST_MD_DIR/$base.md"

  mkdir -p "$out_md_dir" "$out_media_dir"

  echo "[pandoc] $rel -> ${out_md_path#$PWD/}"
  pandoc -s "$f" -t gfm --wrap=none \
    --extract-media="$out_media_dir" \
    -o "$out_md_path"
done

echo "Done. Markdown written under: $DST_MD_DIR"

