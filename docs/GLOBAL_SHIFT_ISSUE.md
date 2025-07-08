# Global Shift Implementation Discrepancy Issue

## Issue Summary

**Title**: T3 Stack implementation missing reactive global shift functionality for "Shift Table by Selected Coords"

**Priority**: High

**Found during**: Manual verification testing between PyQt prototype and T3 Stack implementation

## Problem Description

The "Shift Table A/B by Selected Coords" functionality behaves differently between PyQt prototype and T3 Stack implementation:

- **PyQt prototype**: Checkbox state change immediately triggers global shift/revert
- **T3 Stack implementation**: Checkbox state change has no effect (missing reactive behavior)

## Technical Analysis

### PyQt Implementation (Working correctly)
```python
# prototype-pyqt.py lines 499-508
def _toggle_table_shift(self, state: int, table: AtomTable, x_edit: QLineEdit, y_edit: QLineEdit, z_edit: QLineEdit, chkBox: QCheckBox):
    if state == Qt.Checked:
        if not table._original_atoms_on_load: QMessageBox.warning(self,"シフトエラー",f"{table.name}に元のデータ無"); chkBox.setChecked(False); return
        try: shift_x=float(x_edit.text()); shift_y=float(y_edit.text()); shift_z=float(z_edit.text())
        except ValueError: QMessageBox.warning(self,"シフトエラー","X,Y,Z座標が無効"); chkBox.setChecked(False); return
        table.apply_global_shift(shift_x, shift_y, shift_z)
    else: table.revert_global_shift()
    if table == self.tA: self._update_coord_display_A()
    else: self._update_coord_display_B()
    self.refresh()
```

**Key behavior**: Checkbox state change immediately triggers `apply_global_shift()` or `revert_global_shift()`

### T3 Stack Implementation (Missing functionality)
```tsx
// atomic-coordinate-editor.tsx lines 578-584
<input 
  type="checkbox" 
  checked={shiftTableA} 
  onChange={(e) => setShiftTableA(e.target.checked)} 
/>
<span className="text-xs">Shift Table A by Selected Coords</span>
```

**Missing**: No useEffect or handler to respond to `shiftTableA` state changes and trigger global shift operations.

## Root Cause

The T3 Stack implementation has:
1. ✅ Global shift functions: `handleApplyGlobalShiftA/B`, `handleRevertGlobalShiftA/B`
2. ✅ UI checkbox state: `shiftTableA`, `shiftTableB`
3. ❌ **Missing**: Reactive connection between checkbox state and global shift functions

## Expected Fix

Add useEffect hooks to respond to global shift checkbox state changes:

```tsx
// Add to atomic-coordinate-editor.tsx
useEffect(() => {
  if (shiftTableA) {
    const shiftX = parseFloat(coordA.x) || 0;
    const shiftY = parseFloat(coordA.y) || 0;
    const shiftZ = parseFloat(coordA.z) || 0;
    handleApplyGlobalShiftA(shiftX, shiftY, shiftZ);
  } else {
    handleRevertGlobalShiftA();
  }
}, [shiftTableA, coordA.x, coordA.y, coordA.z]);

useEffect(() => {
  if (shiftTableB) {
    const shiftX = parseFloat(coordB.x) || 0;
    const shiftY = parseFloat(coordB.y) || 0;
    const shiftZ = parseFloat(coordB.z) || 0;
    handleApplyGlobalShiftB(shiftX, shiftY, shiftZ);
  } else {
    handleRevertGlobalShiftB();
  }
}, [shiftTableB, coordB.x, coordB.y, coordB.z]);
```

## Verification Steps

1. Load test data into both tables
2. Select an atom in Table A 
3. Check "Shift Table A by Selected Coords" checkbox
4. Verify that all Table A coordinates shift relative to selected atom
5. Uncheck the checkbox
6. Verify that Table A coordinates revert to original positions

## Impact

This discrepancy affects the integrity verification between PyQt prototype and T3 Stack implementation, preventing complete functional equivalence.

## Files Affected

- `qe-studio/src/app/_components/atomic-coordinate-editor.tsx` (primary fix location)
- Verification test scenarios

## Testing

This issue was discovered through comprehensive manual verification testing using the verification package in `/verification_package/`.

## Related Files

- `verification_package/PYQT_VERIFICATION_GUIDE.md` - Manual verification steps
- `prototype-pyqt.py` - Reference implementation
- `test_pyqt_logic.py` - Automated logic verification
- `test_t3_logic.js` - T3 Stack logic verification