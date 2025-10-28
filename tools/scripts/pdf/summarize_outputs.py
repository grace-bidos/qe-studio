#!/usr/bin/env python3
import argparse
import json
import re
from pathlib import Path


H_RE = re.compile(r"^#{1,6} ")
MD_IMG_RE = re.compile(r"!\[[^\]]*\]\((?!https?://|data:)[^)]+\)")
DATA_URI_RE = re.compile(r"data:image/")


def count_lines(p: Path) -> int:
    try:
        with p.open("r", encoding="utf-8", errors="ignore") as f:
            return sum(1 for _ in f)
    except Exception:
        return 0


def count_matches(p: Path, pattern: re.Pattern) -> int:
    c = 0
    try:
        with p.open("r", encoding="utf-8", errors="ignore") as f:
            for line in f:
                if pattern.search(line):
                    c += 1
    except Exception:
        pass
    return c


def detect_origin(md_path: Path, md_root: Path, src_root: Path) -> str:
    rel = md_path.relative_to(md_root)
    base = rel.with_suffix("")
    pdf = src_root / base.with_suffix(".pdf")
    docx = src_root / base.with_suffix(".docx")
    if pdf.exists():
        return "pdf"
    if docx.exists():
        return "docx"
    return "unknown"


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--md-root", required=True)
    ap.add_argument("--src-root", default="docs_src/thesis_ref/docx")
    ap.add_argument("--out-json", required=True)
    ap.add_argument("--out-report", required=True)
    args = ap.parse_args()

    md_root = Path(args.md_root).resolve()
    src_root = Path(args.src_root).resolve()

    entries = []
    for p in md_root.rglob("*.md"):
        size = p.stat().st_size if p.exists() else 0
        lines = count_lines(p)
        heads = count_matches(p, H_RE)
        md_imgs = count_matches(p, MD_IMG_RE)
        data_imgs = count_matches(p, DATA_URI_RE)
        origin = detect_origin(p, md_root, src_root)
        entries.append({
            "path": str(p.relative_to(md_root)),
            "size_bytes": size,
            "lines": lines,
            "headings": heads,
            "markdown_images": md_imgs,
            "data_uri_images": data_imgs,
            "origin": origin,
        })

    # Write JSON
    out_json = Path(args.out_json)
    out_json.parent.mkdir(parents=True, exist_ok=True)
    with out_json.open("w", encoding="utf-8") as f:
        json.dump({"items": entries}, f, ensure_ascii=False, indent=2)

    # Write report
    out_md = Path(args.out_report)
    out_md.parent.mkdir(parents=True, exist_ok=True)
    total = len(entries)
    pdf_n = sum(1 for e in entries if e["origin"] == "pdf")
    docx_n = sum(1 for e in entries if e["origin"] == "docx")
    unk_n = total - pdf_n - docx_n
    entries_sorted = sorted(entries, key=lambda e: e["size_bytes"], reverse=True)

    def fmt_size(n: int) -> str:
        for unit in ["B", "KB", "MB", "GB"]:
            if n < 1024:
                return f"{n:.1f}{unit}" if unit != "B" else f"{n}{unit}"
            n /= 1024.0
        return f"{n:.1f}TB"

    with out_md.open("w", encoding="utf-8") as f:
        f.write("# 変換成果サマリ\n\n")
        f.write(f"- 総Markdown数: {total}\n")
        f.write(f"- うちPDF由来: {pdf_n}, DOCX由来: {docx_n}, 不明: {unk_n}\n\n")
        f.write("## 上位サイズ (トップ20)\n")
        for e in entries_sorted[:20]:
            f.write(
                f"- {e['path']} | size={fmt_size(e['size_bytes'])} | lines={e['lines']} | headings={e['headings']} | imgs(md)={e['markdown_images']} | imgs(data)={e['data_uri_images']} | origin={e['origin']}\n"
            )

    print(f"manifest: {out_json}")
    print(f"report:   {out_md}")


if __name__ == "__main__":
    main()

