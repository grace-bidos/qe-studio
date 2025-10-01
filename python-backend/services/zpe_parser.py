"""ZPE関連のQuantum Espresso入力解析ユーティリティ"""

from __future__ import annotations

import io
import math
import re
from dataclasses import dataclass
from typing import Any, Dict, List, Optional

from ase.constraints import FixAtoms
from ase.io import read


_NAMELIST_RE = re.compile(r"&\s*(?P<name>[a-zA-Z0-9_]+)\b(.*?)\n\s*/", re.S)
_KPOINTS_RE = re.compile(
    r"K_POINTS\s*\(\s*automatic\s*\)\s*\n\s*"
    r"(?P<nkx>-?\d+)\s+(?P<nky>-?\d+)\s+(?P<nkz>-?\d+)\s+"
    r"(?P<sx>-?\d+)\s+(?P<sy>-?\d+)\s+(?P<sz>-?\d+)",
    re.I,
)


@dataclass
class ZPEAtomInfo:
    index: int
    element: str
    position: List[float]
    fixed: bool


@dataclass
class ZPEPreviewData:
    formula: str
    natoms: int
    atoms: List[ZPEAtomInfo]
    system_params: Dict[str, Any]
    electrons_params: Dict[str, Any]
    kpoints: Optional[Dict[str, Any]]
    cell_parameters: Optional[List[List[float]]]
    warnings: List[str]


def _decode_value(raw: str) -> Any:
    """QEのnamelist値をPython型に変換する。"""

    lower = raw.lower()

    if lower in {".true.", "true"}:
        return True
    if lower in {".false.", "false"}:
        return False

    try:
        candidate = lower.replace("d", "e")
        if any(ch in candidate for ch in [".", "e"]):
            num = float(candidate)
            if math.isfinite(num) and abs(num - int(num)) < 1e-12:
                return int(num)
            return num
        return int(candidate)
    except Exception:
        return raw.strip().strip("'\"")


def parse_namelist_blocks(text: str) -> Dict[str, Dict[str, Any]]:
    """テキスト内のQE namelist (&xxx)を辞書化する。"""

    out: Dict[str, Dict[str, Any]] = {}
    for match in _NAMELIST_RE.finditer(text):
        name = match.group("name").lower()
        body = match.group(2)
        params: Dict[str, Any] = {}
        for line in body.splitlines():
            line = line.split("!")[0].strip().rstrip(",")
            if not line or "=" not in line:
                continue
            key, value = line.split("=", 1)
            params[key.strip().lower()] = _decode_value(value.strip())
        out[name] = params
    return out


def parse_kpoints_automatic(text: str) -> Optional[Dict[str, Any]]:
    """`K_POINTS (automatic)` ブロックを抽出する。"""

    match = _KPOINTS_RE.search(text)
    if not match:
        return None
    return {
        "mesh": [
            int(match.group("nkx")),
            int(match.group("nky")),
            int(match.group("nkz")),
        ],
        "shift": [
            int(match.group("sx")),
            int(match.group("sy")),
            int(match.group("sz")),
        ],
        "type": "automatic",
    }


def _extract_atomic_lines(text: str) -> List[str]:
    pattern = re.compile(
        r"ATOMIC_POSITIONS[^\n]*\n(?P<body>.*?)(?:\n\s*[A-Z_]+\b|\Z)",
        re.S,
    )
    match = pattern.search(text)
    if not match:
        raise ValueError("ATOMIC_POSITIONS block not found in QE input")
    body = match.group("body").strip()
    lines = [line for line in body.splitlines() if line.strip()]
    if not lines:
        raise ValueError("ATOMIC_POSITIONS block is empty")
    return lines


def _extract_cell_parameters(text: str) -> Optional[List[List[float]]]:
    pattern = re.compile(
        r"CELL_PARAMETERS[^\n]*\n(?P<body>(?:.*?))(?:\n\s*[A-Z_]+\b|\Z)",
        re.S,
    )
    match = pattern.search(text)
    if not match:
        return None
    body = match.group("body").strip()
    rows: List[List[float]] = []
    for line in body.splitlines():
        numbers = [float(part) for part in line.split()[:3]]
        if numbers:
            rows.append(numbers)
    return rows if rows else None


def _read_atoms(content: str):
    buffer = io.StringIO(content)
    atoms = read(buffer, format="espresso-in")
    return atoms


def build_preview(content: str) -> ZPEPreviewData:
    atoms = _read_atoms(content)
    lines = _extract_atomic_lines(content)

    fixed_indices: List[int] = []
    for idx, line in enumerate(lines):
        if re.search(r"\s0\s+0\s+0\s*$", line):
            fixed_indices.append(idx)

    if fixed_indices:
        atoms.set_constraint(FixAtoms(indices=fixed_indices))

    atom_infos = [
        ZPEAtomInfo(
            index=i,
            element=symbol,
            position=[float(coord) for coord in position],
            fixed=i in fixed_indices,
        )
        for i, (symbol, position) in enumerate(
            zip(atoms.get_chemical_symbols(), atoms.get_positions())
        )
    ]

    namelists = parse_namelist_blocks(content)
    system_params = namelists.get("system", {})
    electrons_params = namelists.get("electrons", {})
    kpoints = parse_kpoints_automatic(content)
    cell_parameters = _extract_cell_parameters(content)

    warnings: List[str] = []
    if "occupations" not in system_params:
        warnings.append("system.occupations が入力に存在しません")

    return ZPEPreviewData(
        formula=atoms.get_chemical_formula(),
        natoms=len(atoms),
        atoms=atom_infos,
        system_params=system_params,
        electrons_params=electrons_params,
        kpoints=kpoints,
        cell_parameters=cell_parameters,
        warnings=warnings,
    )


def build_preview_from_bytes(data: bytes, encoding: str = "utf-8") -> ZPEPreviewData:
    try:
        text = data.decode(encoding)
    except UnicodeDecodeError:
        text = data.decode(encoding, errors="ignore")
    return build_preview(text)
