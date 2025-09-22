#!/usr/bin/env bash
set -euo pipefail

# Recursively convert PDFs to Markdown using Poppler + Pandoc.
# Usage: convert_poppler.sh <SRC_DIR> <DST_MD_DIR>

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

tmp_root="${DST_MD_DIR%/}/.tmp_pdf_html"
mkdir -p "$tmp_root"

conv_ok=0
conv_ng=0

find "$SRC_DIR" -type f \( -iname '*.pdf' -o -iname '*.PDF' \) -print0 | \
while IFS= read -r -d '' pdf; do
  rel="${pdf#"$SRC_DIR"/}"
  base_noext="${rel%.pdf}"; base_noext="${base_noext%.PDF}"
  out_md_dir="$DST_MD_DIR/$(dirname "$base_noext")"
  out_md_path="$DST_MD_DIR/$base_noext.md"
  out_img_dir="$DST_MD_DIR/$base_noext"
  tmp_dir="$tmp_root/$(dirname "$base_noext")"

  mkdir -p "$out_md_dir" "$out_img_dir" "$tmp_dir"

  echo "[poppler] $rel -> ${out_md_path#$PWD/}"
  # 1) HTML化（レイアウト保持寄り）
  html_out="$tmp_dir/$(basename "$base_noext").html"
  pdftohtml -c -s -noframes -q -i -enc UTF-8 "$pdf" "$html_out" || true

  # 2) Markdown化（見出しは期待薄だが可読テキストを確保）
  if [[ -f "$html_out" ]]; then
    pandoc -f html -t gfm --wrap=none -o "$out_md_path" "$html_out" || true
  fi

  # 3) 代替: テキスト抽出（HTMLが空/失敗時の保険として追記）
  if [[ ! -s "$out_md_path" ]]; then
    pdftotext -layout "$pdf" - | sed 's/\t/    /g' > "$out_md_path" || true
  fi

  # 4) 画像抽出（埋め込み画像）
  pdfimages -png "$pdf" "$out_img_dir/image" >/dev/null 2>&1 || true

  if [[ -s "$out_md_path" ]]; then
    ((conv_ok+=1))
  else
    echo "[warn] Failed to create MD for: $rel" >&2
    ((conv_ng+=1))
  fi
done

echo "poppler_summary: ok=$conv_ok ng=$conv_ng out=$DST_MD_DIR"

