#!/usr/bin/env bash
set -euo pipefail

# Recursively convert PDFs to Markdown using Docling (image: referenced).
# Usage: convert_docling.sh <SRC_DIR> <DST_MD_DIR>
# Notes:
#   - Defaults to --no-ocr（OCR不要のPDFを高速処理）。必要なら DOCLING_FLAGS で上書き。
#   - 生成物は <DST_MD_DIR>/<relative>/<basename>.md と画像(PNG)。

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

# Allow caller to override (e.g., DOCLING_FLAGS="--ocr")
: "${DOCLING_FLAGS:=--no-ocr}"

ok=0
ng=0

find "$SRC_DIR" -type f \( -iname '*.pdf' -o -iname '*.PDF' \) -print0 | \
while IFS= read -r -d '' pdf; do
  rel="${pdf#"$SRC_DIR"/}"
  base_noext="${rel%.pdf}"; base_noext="${base_noext%.PDF}"
  out_dir="$DST_MD_DIR/$(dirname "$base_noext")"
  mkdir -p "$out_dir"

  echo "[docling] $rel -> ${out_dir#$PWD/} (referenced images)"
  # Minimal, single-line invocation (caller’s env must have models ready)
  if docling $DOCLING_FLAGS --to md --image-export-mode referenced --output "$out_dir" "$pdf" >/dev/null 2>&1; then
    ((ok+=1))
  else
    echo "[warn] docling failed: $rel" >&2
    ((ng+=1))
  fi
done

echo "docling_summary: ok=$ok ng=$ng out=$DST_MD_DIR"

