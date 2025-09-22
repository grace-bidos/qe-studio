import tkinter as tk
from tkinter import filedialog, messagebox, scrolledtext
import numpy as np
import re
from pathlib import Path

def wrap_qe_input_content(content: str) -> tuple[bool, str]:
    """
    Quantum ESPRESSOの入力ファイル内容（文字列）を処理し、
    原子を単位格子内に移動させます。

    Args:
        content (str): 入力ファイルの内容。

    Returns:
        tuple[bool, str]: (成功フラグ, 処理後の内容 or エラーメッセージ)
    """
    # --- 1. 格子パラメータの抽出 ---
    params = {}
    system_block_match = re.search(r"&system(.*?)&", content, re.IGNORECASE | re.DOTALL)
    if not system_block_match:
        return False, "エラー: '&SYSTEM' ブロックが見つかりません。"

    system_block = system_block_match.group(1)
    param_keys = ['a', 'b', 'c', 'cosab', 'cosac', 'cosbc']
    for key in param_keys:
        match = re.search(fr"{key}\s*=\s*([0-9.dDeE+-]+)", system_block, re.IGNORECASE)
        if match:
            value_str = match.group(1).replace('d', 'e').replace('D', 'e')
            params[key] = float(value_str)
        else:
            return False, f"エラー: パラメータ '{key}' が '&SYSTEM' ブロックに見つかりません。"

    a, b, c = params['a'], params['b'], params['c']
    cos_gamma, cos_beta, cos_alpha = params['cosab'], params['cosac'], params['cosbc']

    # --- 2. 格子ベクトルの計算 ---
    sin_gamma_sq = 1.0 - cos_gamma**2
    if sin_gamma_sq < 1e-9:
        return False, "エラー: sin(gamma)が0に近く、格子ベクトルを計算できません。"
    sin_gamma = np.sqrt(sin_gamma_sq)

    volume_term_sq = 1.0 - cos_alpha**2 - cos_beta**2 - cos_gamma**2 + 2.0 * cos_alpha * cos_beta * cos_gamma
    if volume_term_sq < 1e-9:
        return False, "エラー: セルの体積が0に近く、格子ベクトルを計算できません。"

    v1 = np.array([a, 0.0, 0.0])
    v2 = np.array([b * cos_gamma, b * sin_gamma, 0.0])
    v3 = np.array([
        c * cos_beta,
        c * (cos_alpha - cos_beta * cos_gamma) / sin_gamma,
        c * np.sqrt(volume_term_sq) / sin_gamma
    ])

    M = np.array([v1, v2, v3]).T
    inv_M = np.linalg.inv(M)

    # --- 3. 原子座標の抽出と変換 (修正箇所) ---
    # {angstrom} と angstrom の両方に対応する正規表現パターン
    pattern_header = r"ATOMIC_POSITIONS\s+(?:\{angstrom\}|angstrom)"
    
    atomic_pos_match = re.search(rf"({pattern_header})(.*?)(K_POINTS|&|\Z)", content, re.IGNORECASE | re.DOTALL)
    
    if not atomic_pos_match:
        # エラーメッセージを修正
        return False, "エラー: 'ATOMIC_POSITIONS angstrom' ブロックが見つかりません。"

    atomic_lines_str = atomic_pos_match.group(2).strip()
    atomic_lines = atomic_lines_str.split('\n')

    new_atomic_lines = []
    for line in atomic_lines:
        if not line.strip(): continue
        parts = line.split()
        r_cart = np.array([float(p) for p in parts[1:4]])
        f_frac = inv_M @ r_cart
        f_new_frac = f_frac - np.floor(f_frac)
        r_new_cart = M @ f_new_frac
        if_pos = parts[4:] if len(parts) > 4 else []
        new_line = f"  {parts[0]:<15s} {r_new_cart[0]:>15.10f} {r_new_cart[1]:>15.10f} {r_new_cart[2]:>15.10f}"
        if if_pos: new_line += "   " + " ".join(if_pos)
        new_atomic_lines.append(new_line)

    # --- 4. 新しい入力ファイルの生成 (修正箇所) ---
    # 出力は常に {} なしの形式に統一
    new_header_str = "ATOMIC_POSITIONS angstrom"
    new_atomic_positions_str = f"{new_header_str}\n" + "\n".join(new_atomic_lines) + "\n"
    
    # 置換対象のパターンも修正
    new_content = re.sub(
        rf"{pattern_header}.*?(K_POINTS|&|\Z)",
        new_atomic_positions_str + atomic_pos_match.group(3),
        content, count=1, flags=re.DOTALL | re.IGNORECASE
    )
    return True, new_content

class App:
    def __init__(self, root):
        self.root = root
        self.root.title("原子座標変換ツール (Quantum ESPRESSO)")
        self.root.geometry("700x550")

        self.filepath = None
        self.original_content = None

        # --- Frames ---
        top_frame = tk.Frame(root, pady=5)
        top_frame.pack(fill=tk.X)
        
        middle_frame = tk.Frame(root, pady=5)
        middle_frame.pack(fill=tk.BOTH, expand=True)

        bottom_frame = tk.Frame(root, pady=5)
        bottom_frame.pack(fill=tk.X)

        # --- Top Widgets ---
        self.file_label = tk.Label(top_frame, text="ファイルが選択されていません", fg="grey", width=60)
        self.file_label.pack(side=tk.LEFT, padx=10)

        self.select_button = tk.Button(top_frame, text="ファイルを選択...", command=self.select_file)
        self.select_button.pack(side=tk.LEFT, padx=5)

        # --- Middle Widgets ---
        self.text_area = scrolledtext.ScrolledText(middle_frame, wrap=tk.WORD, font=("Courier New", 10))
        self.text_area.pack(fill=tk.BOTH, expand=True, padx=10)
        self.text_area.insert(tk.END, "ここに処理結果が表示されます。")
        self.text_area.configure(state='disabled')

        # --- Bottom Widgets ---
        self.run_button = tk.Button(bottom_frame, text="実行", command=self.process_file, state=tk.DISABLED)
        self.run_button.pack(side=tk.LEFT, padx=(10, 5))
        
        self.save_button = tk.Button(bottom_frame, text="結果を保存...", command=self.save_file, state=tk.DISABLED)
        self.save_button.pack(side=tk.LEFT, padx=5)

    def select_file(self):
        path = filedialog.askopenfilename(
            title="Quantum ESPRESSO 入力ファイルを選択",
            filetypes=[("QE input files", "*.in"), ("All files", "*.*")]
        )
        if path:
            self.filepath = Path(path)
            self.file_label.config(text=f"選択中: {self.filepath.name}", fg="black")
            try:
                self.original_content = self.filepath.read_text()
                self.run_button.config(state=tk.NORMAL)
                self.text_area.configure(state='normal')
                self.text_area.delete('1.0', tk.END)
                self.text_area.insert(tk.END, "ファイルを選択しました。「実行」ボタンを押してください。")
                self.text_area.configure(state='disabled')
                self.save_button.config(state=tk.DISABLED)
            except Exception as e:
                messagebox.showerror("ファイル読み込みエラー", f"ファイルの読み込み中にエラーが発生しました:\n{e}")

    def process_file(self):
        if not self.original_content:
            messagebox.showwarning("ファイル未選択", "まずファイルを選択してください。")
            return

        success, result = wrap_qe_input_content(self.original_content)
        
        self.text_area.configure(state='normal')
        self.text_area.delete('1.0', tk.END)
        self.text_area.insert(tk.END, result)
        self.text_area.configure(state='disabled')

        if success:
            self.save_button.config(state=tk.NORMAL)
            messagebox.showinfo("成功", "原子座標の変換が完了しました。\n結果をテキストエリアに表示します。")
        else:
            self.save_button.config(state=tk.DISABLED)
            messagebox.showerror("処理エラー", result)

    def save_file(self):
        self.text_area.configure(state='normal')
        content_to_save = self.text_area.get("1.0", tk.END).strip()
        self.text_area.configure(state='disabled')

        if not content_to_save:
            messagebox.showwarning("保存エラー", "保存する内容がありません。")
            return
        
        original_stem = self.filepath.stem
        save_path = filedialog.asksaveasfilename(
            title="結果を保存",
            initialfile=f"{original_stem}_wrapped.in",
            defaultextension=".in",
            filetypes=[("QE input files", "*.in"), ("All files", "*.*")]
        )
        if save_path:
            try:
                with open(save_path, 'w', encoding='utf-8') as f:
                    f.write(content_to_save)
                messagebox.showinfo("保存完了", f"ファイルを正常に保存しました:\n{save_path}")
            except Exception as e:
                messagebox.showerror("保存エラー", f"ファイルの保存中にエラーが発生しました:\n{e}")

if __name__ == "__main__":
    root = tk.Tk()
    app = App(root)
    root.mainloop()