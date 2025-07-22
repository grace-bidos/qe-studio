# Global Shift機能デバッグの教訓

## 問題の概要

Issue #1の実装において、global shift機能で表の内容が高速で点滅する問題が発生。チェックボックスを有効にすると、座標値が連続的に更新され、視覚的に不安定な状態となった。

## 失敗したアプローチと教訓

### 失敗アプローチ 1: 依存配列からの関数除去

**試行内容:**
```typescript
// 修正前
}, [shiftTableA, coordA.x, coordA.y, coordA.z, handleApplyGlobalShiftA, handleRevertGlobalShiftA]);

// 修正後
}, [shiftTableA, coordA.x, coordA.y, coordA.z]);
```

**失敗理由:**
- 根本的な循環依存問題を解決していない
- useEffectが座標変更を監視し続ける限り、無限ループは継続

**教訓:**
- 表面的な修正では根本問題は解決しない
- 依存配列の調整だけでは循環依存は解決できない

### 失敗アプローチ 2: useRefによる前回値追跡

**試行内容:**
```typescript
const prevCoordsARef = useRef({ x: '', y: '', z: '' });

useEffect(() => {
  if (shiftTableA) {
    const prevCoords = prevCoordsARef.current;
    const currentCoords = { x: coordA.x, y: coordA.y, z: coordA.z };
    
    // 座標が実際に変更された場合のみ処理
    if (prevCoords.x !== currentCoords.x || 
        prevCoords.y !== currentCoords.y || 
        prevCoords.z !== currentCoords.z) {
      handleApplyGlobalShiftA(shiftX, shiftY, shiftZ);
      prevCoordsARef.current = currentCoords;
    }
  }
}, [shiftTableA, coordA.x, coordA.y, coordA.z]);
```

**失敗理由:**
- より洗練されたアプローチだが、依然として循環依存の根本問題は残存
- useEffectが座標変更を監視し続ける設計そのものが問題

**教訓:**
- 技術的に洗練された解決策でも、設計パラダイムが間違っていると効果なし
- 問題の根本原因を特定せずに技術的な解決策を重ねても無効

## 成功したアプローチ

### 根本原因の特定

**循環依存の発生メカニズム:**
1. useEffect が座標変更を監視
2. global shift適用でatomsAが更新
3. atoms更新により座標表示が更新
4. 座標表示更新でuseEffectが再実行
5. 1に戻る（無限ループ）

### 参照実装の分析

**PyQt プロトタイプの調査:**
```python
# PyQt: 座標表示はread-only
self.coordA_x_display.setReadOnly(True)

# PyQt: イベント駆動でのglobal shift適用
self.chkShiftTableA.stateChanged.connect(self._toggle_table_shift_A)

def _toggle_table_shift_A(self, state):
    if state == Qt.Checked:
        # 明示的なタイミングでのみ実行
        table.apply_global_shift(shift_x, shift_y, shift_z)
```

**重要な発見:**
- PyQtでは座標表示が完全にread-only
- global shiftはチェックボックスクリック時のみ実行
- 自動的な座標監視は一切行わない

### 成功した解決策

**useCallback ベースの実装:**
```typescript
// useEffectを完全に削除し、明示的なイベントハンドラーに変更
const handleShiftTableAChange = useCallback((checked: boolean) => {
  setShiftTableA(checked);
  if (checked) {
    const shiftX = parseFloat(coordA.x) || 0;
    const shiftY = parseFloat(coordA.y) || 0;
    const shiftZ = parseFloat(coordA.z) || 0;
    handleApplyGlobalShiftA(shiftX, shiftY, shiftZ);
  } else {
    handleRevertGlobalShiftA();
  }
}, [coordA.x, coordA.y, coordA.z, handleApplyGlobalShiftA, handleRevertGlobalShiftA]);

// チェックボックスで直接呼び出し
<input 
  type="checkbox" 
  checked={shiftTableA} 
  onChange={(e) => handleShiftTableAChange(e.target.checked)} 
/>
```

## 重要な教訓

### 1. パラダイム選択の重要性

**Reactive vs Imperative:**
- **Reactive（失敗）**: useEffectによる自動的な状態監視
- **Imperative（成功）**: 明示的なイベントハンドラーによる処理

**教訓:**
- Reactの"reactive"パラダイムが常に最適解ではない
- 従来のGUIフレームワーク的なイベント駆動パターンが適切な場合もある

### 2. 参照実装の価値

**PyQt プロトタイプの分析が転換点:**
- 意図された動作パターンの理解
- 技術的制約ではなく、UX設計の理解
- 同じ動作を実現するための異なるアプローチの発見

**教訓:**
- 参照実装は技術的解決策のヒントの宝庫
- 問題の技術的側面だけでなく、UX設計の意図も重要

### 3. デバッグアプローチの進化

**段階的なアプローチ:**
1. **表面的修正**: 依存配列の調整
2. **技術的洗練**: useRefによる最適化
3. **根本分析**: 循環依存メカニズムの理解
4. **参照分析**: PyQt実装の調査
5. **パラダイム変更**: Reactive → Imperative

**教訓:**
- 段階的なアプローチは学習には有効だが、効率的ではない
- 早期の根本原因分析と参照実装調査が重要

### 4. React特有の落とし穴

**useEffect の誤用パターン:**
```typescript
// 危険: 循環依存を生みやすい
useEffect(() => {
  // 状態更新処理
}, [状態A, 状態B, 関数C]);
```

**安全なパターン:**
```typescript
// 安全: 明示的なタイミング制御
const handleExplicitAction = useCallback(() => {
  // 状態更新処理
}, [依存値]);
```

**教訓:**
- useEffectは慎重に使用し、循環依存を常に警戒
- 明示的なイベントハンドラーの方が予測可能で安全

## 今後の開発指針

### 1. 複雑な状態連携の実装

- useEffectによる自動監視より、明示的なイベント処理を優先
- 参照実装がある場合は、まず動作パターンを理解
- 循環依存の可能性を常に検討

### 2. デバッグプロセス

- 表面的修正の前に根本原因を分析
- 参照実装の調査を早期に実施
- パラダイム選択の妥当性を検討

### 3. コードレビューポイント

- useEffectの依存配列に状態更新を引き起こす関数が含まれていないか
- 状態監視による自動更新が循環依存を生む可能性はないか
- より簡潔な明示的イベント処理で代替可能か

---

**結論**: 
技術的な解決策の追求よりも、適切な設計パラダイムの選択と参照実装の理解が、効果的な問題解決の鍵となった。React の reactive な特性を活かしつつ、必要に応じて imperative なアプローチを組み合わせることの重要性を学んだ。