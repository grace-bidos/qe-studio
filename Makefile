# Simple docx -> Markdown pipeline (Pandoc)

DOCS_ZIP ?= resources/thesis-pdf/thesis_ref/_archive/過去卒論.zip
UNZIP_DIR ?= resources/thesis-pdf/thesis_ref/docx
MD_DIR ?= resources/thesis-md/thesis_ref

.PHONY: all unzip convert clean

all: convert

# 1) 手動で unzip 実行を推奨（ファイル名に日本語/空白が含まれるため）。
#    例) unzip -O cp932 -q "$(DOCS_ZIP)" -d "$(UNZIP_DIR)"
unzip:
	@echo "Run: unzip -q \"$(DOCS_ZIP)\" -d \"$(UNZIP_DIR)\""

# 2) 変換（再帰）: $(UNZIP_DIR) 配下の .docx をすべて $(MD_DIR) 配下に出力
convert:
	bash tools/scripts/pdf/convert_docx_to_md.sh "$(UNZIP_DIR)" "$(MD_DIR)"

clean:
	rm -rf "$(MD_DIR)"
