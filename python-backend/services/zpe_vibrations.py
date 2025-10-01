"""ASE Vibrations を用いたZPE計算ラッパー"""

from __future__ import annotations

import json
import math
import shutil
from dataclasses import dataclass
from datetime import datetime
from pathlib import Path
from typing import Dict, List, Optional

import numpy as np
from ase.calculators.espresso import Espresso, EspressoProfile
from ase.constraints import FixAtoms
from ase.io import read
from ase.vibrations import Vibrations


@dataclass
class ZPEComputationConfig:
    vib_name: str = "vib_ads"
    delta: float = 0.01
    kpts_default: tuple[int, int, int] = (3, 3, 1)
    low_cut_cm: float = 50.0
    outdir: str = "calc_scratch"
    pseudo_map: Dict[str, str] | None = None
    use_mpi: bool = True
    np_core: int = 12

    def __post_init__(self) -> None:
        if self.pseudo_map is None:
            self.pseudo_map = {"W": "W.upf", "O": "O.upf", "H": "H.upf"}


@dataclass
class ZPEComputationResult:
    start_time: datetime
    end_time: datetime
    frequencies_cm: List[float]
    zpe_ev: float
    mobile_indices: List[int]
    kpts: tuple[int, int, int]
    cache_report: Dict[str, int]
    use_environ: bool
    mode: str
    summary_path: Path
    csv_path: Path


def _decode_value(raw: str):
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


def parse_namelist(path: Path, name: str) -> Dict[str, object]:
    import re

    text = path.read_text(encoding="utf-8", errors="ignore")
    match = re.search(rf"&\s*{name}\b(.*?)\n\s*/", text, re.I | re.S)
    if not match:
        return {}
    body = match.group(1)
    out: Dict[str, object] = {}
    for line in body.splitlines():
        line = line.split("!")[0].strip().rstrip(",")
        if not line or "=" not in line:
            continue
        key, value = line.split("=", 1)
        out[key.strip().lower()] = _decode_value(value.strip())
    return out


def parse_kpoints_automatic(path: Path) -> Optional[tuple[tuple[int, int, int], tuple[int, int, int]]]:
    import re

    text = path.read_text(encoding="utf-8", errors="ignore")
    match = re.search(
        r"K_POINTS\s*\(\s*automatic\s*\)\s*\n\s*"
        r"([-\d]+)\s+([-\d]+)\s+([-\d]+)\s+([-\d]+)\s+([-\d]+)\s+([-\d]+)",
        text,
        re.I,
    )
    if not match:
        return None
    nkx, nky, nkz, sx, sy, sz = (int(match.group(i)) for i in range(1, 7))
    return (nkx, nky, nkz), (sx, sy, sz)


def read_qe_atoms(qe_input: Path):
    import re

    atoms = read(qe_input, format="espresso-in")
    text = qe_input.read_text(encoding="utf-8", errors="ignore")
    match = re.search(r"ATOMIC_POSITIONS[^\n]*\n(.*?)\n\s*CELL_PARAMETERS", text, re.S)
    fixed_idx: List[int] = []
    if match:
        lines = match.group(1).strip().splitlines()
        for idx, line in enumerate(lines):
            if re.search(r"\s0\s+0\s+0\s*$", line):
                fixed_idx.append(idx)
    if fixed_idx:
        atoms.set_constraint(FixAtoms(indices=fixed_idx))
    return atoms, fixed_idx


def build_espresso_profile(
    pseudo_dir: Path,
    use_mpi: bool,
    np_core: int,
    environ: bool,
) -> EspressoProfile:
    import shutil as _shutil

    pw = _shutil.which("pw.x")
    if pw is None:
        raise RuntimeError("pw.x not found in PATH")

    argv: List[str] = []
    if use_mpi:
        argv += ["mpirun", "-np", str(np_core), pw]
    else:
        argv += [pw]
    if environ:
        argv.append("-environ")

    sig = EspressoProfile.__init__  # type: ignore[attr-defined]
    params = sig.__code__.co_varnames  # type: ignore[attr-defined]
    required = set(params)
    if {"command", "pseudo_dir", "argv"} <= required:
        return EspressoProfile(  # type: ignore[call-arg]
            command=("mpirun" if use_mpi else pw),
            pseudo_dir=str(pseudo_dir),
            argv=(argv[2:] if use_mpi else argv[1:]),
        )
    if {"command", "pseudo_dir"} <= required:
        return EspressoProfile(  # type: ignore[call-arg]
            command=" ".join(argv),
            pseudo_dir=str(pseudo_dir),
        )
    if {"argv"} <= required:
        return EspressoProfile(argv=argv)  # type: ignore[call-arg]
    raise RuntimeError("Unsupported EspressoProfile signature")


def _prepare_environ_files(vib_name: str, n_mobile: int, environ_src: Path) -> None:
    def _copy(target: Path) -> None:
        target.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(environ_src, target)

    eq_dir = Path(f"{vib_name}.eq")
    eq_dir.mkdir(parents=True, exist_ok=True)
    _copy(eq_dir / "environ.in")

    for i in range(n_mobile):
        for axis in ("x", "y", "z"):
            for sign in ("+", "-"):
                d = Path(f"{vib_name}.{i}{axis}{sign}")
                d.mkdir(parents=True, exist_ok=True)
                _copy(d / "environ.in")

    alt_root = Path("vib_ads_vac")
    if alt_root.exists():
        _copy(alt_root / f"{vib_name}.eq" / "environ.in")
        for i in range(n_mobile):
            for axis in ("x", "y", "z"):
                for sign in ("+", "-"):
                    dest = alt_root / f"{vib_name}.{i}{axis}{sign}" / "environ.in"
                    _copy(dest)


def sanitize_vib_cache(name: str, natoms: Optional[int] = None) -> Dict[str, int | List[str]]:
    roots = [
        Path("."),
        Path("vib_ads_vac"),
        Path(name),
        Path("vib_ads_vac") / name,
    ]

    deleted = 0
    checked = 0
    deleted_list: List[str] = []

    def check_and_maybe_delete(path: Path) -> None:
        nonlocal deleted, checked, deleted_list
        if not path.exists():
            return
        checked += 1
        try:
            if path.stat().st_size == 0:
                raise ValueError("empty cache")
            data = json.loads(path.read_text(encoding="utf-8"))
            forces = data.get("forces")
            if forces is None or (isinstance(forces, list) and len(forces) == 0):
                raise ValueError("forces missing")
            if natoms is not None and len(forces) != natoms:
                raise ValueError("forces length mismatch")
            arr = np.array(forces, dtype=float)
            if arr.ndim != 2 or arr.shape[1] != 3:
                raise ValueError("forces bad shape")
            if not np.isfinite(arr).all():
                raise ValueError("forces contains NaN/inf")
        except Exception:
            try:
                path.unlink()
                deleted += 1
                deleted_list.append(str(path))
            except Exception:
                pass

    for root in (Path("."), Path("vib_ads_vac")):
        eq = root / f"{name}.eq" / "cache.eq.json"
        check_and_maybe_delete(eq)
        for directory in root.glob(f"{name}.*"):
            if directory.is_dir():
                for json_file in directory.glob("cache*.json"):
                    check_and_maybe_delete(json_file)

    for base in (Path(name), Path("vib_ads_vac") / name):
        if base.exists() and base.is_dir():
            for json_file in base.rglob("cache*.json"):
                check_and_maybe_delete(json_file)

    return {
        "deleted_files": deleted,
        "checked_files": checked,
        "deleted_list": deleted_list,
    }


def run_vibrations(
    qe_input: Path,
    mobile_indices: List[int],
    *,
    config: Optional[ZPEComputationConfig] = None,
    use_environ: bool = False,
    new_calc: bool = False,
) -> ZPEComputationResult:
    config = config or ZPEComputationConfig()

    if not mobile_indices:
        raise ValueError("No mobile atoms selected")

    atoms, fixed_idx = read_qe_atoms(qe_input)
    mobile = [idx for idx in mobile_indices if idx not in fixed_idx]
    if not mobile:
        raise ValueError("All selected atoms are fixed")

    vib_name = config.vib_name
    if new_calc:
        for directory in Path(".").glob(f"{vib_name}.*"):
            if directory.is_dir():
                shutil.rmtree(directory, ignore_errors=True)

    profile = build_espresso_profile(
        pseudo_dir=qe_input.parent,
        use_mpi=config.use_mpi,
        np_core=config.np_core,
        environ=use_environ,
    )

    start_time = datetime.now()

    Path(config.outdir).mkdir(parents=True, exist_ok=True)
    cleaned = sanitize_vib_cache(vib_name, natoms=len(atoms))

    environ_src: Optional[Path] = None
    if use_environ:
        candidates = [qe_input.parent / "environ.in", Path.cwd() / "environ.in"]
        environ_src = next((c for c in candidates if c.exists()), None)
        if environ_src is None:
            raise FileNotFoundError("environ.in not found while Environ mode is enabled")
        _prepare_environ_files(vib_name, len(mobile), environ_src)

    system_dict = {
        **{
            "occupations": "smearing",
            "smearing": "mp",
            "degauss": 0.02,
        },
        **parse_namelist(qe_input, "system"),
    }
    electrons_dict = {
        **{
            "conv_thr": 1.0e-6,
            "mixing_beta": 0.3,
            "mixing_mode": "plain",
            "electron_maxstep": 100,
        },
        **parse_namelist(qe_input, "electrons"),
    }

    kpoints = config.kpts_default
    kp_auto = parse_kpoints_automatic(qe_input)
    if kp_auto:
        kpoints = kp_auto[0]

    atoms.calc = Espresso(
        pseudopotentials=config.pseudo_map or {},
        input_data={
            "control": {
                "calculation": "scf",
                "prefix": "ase_calc",
                "pseudo_dir": str(qe_input.parent),
                "outdir": config.outdir,
                "tprnfor": True,
                "tstress": False,
            },
            "system": system_dict,
            "electrons": electrons_dict,
        },
        kpts=kpoints,
        profile=profile,
        directory="vib_ads_vac",
    )

    vib = Vibrations(atoms, indices=mobile, delta=config.delta, name=vib_name)
    if use_environ and environ_src is not None:
        dest = Path("vib_ads_vac") / "environ.in"
        dest.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(environ_src, dest)

    sanitize_vib_cache(vib_name, natoms=len(atoms))
    vib.run()
    freqs_cm = vib.get_frequencies()
    vib.summary()

    end_time = datetime.now()
    hc_eV_cm = 1.239841984e-4
    valid_freqs = [float(f) for f in freqs_cm if f > config.low_cut_cm]
    zpe_ev = 0.5 * hc_eV_cm * float(np.sum(valid_freqs))

    ts = end_time.strftime("%Y%m%d-%H%M%S")
    base = f"{vib_name}_{ts}"
    summary_path = Path(f"zpe_summary_{base}.txt")
    csv_path = Path(f"zpe_freqs_{base}.csv")

    elapsed = end_time - start_time
    minutes = int(elapsed.total_seconds() // 60)
    seconds = int(elapsed.total_seconds() % 60)

    summary_lines = [
        "# ZPE summary (ASE Vibrations)",
        f"calc_start_time: {start_time:%Y-%m-%d %H:%M:%S}",
        f"calc_end_time: {end_time:%Y-%m-%d %H:%M:%S}",
        f"elapsed: {minutes}m {seconds}s ({elapsed.total_seconds():.1f} s)",
        f"qe_input: {qe_input}",
        f"selected_indices (mobile): {mobile}",
        f"delta (Å): {config.delta}",
        f"kpts: {kpoints}",
        f"ecutwfc/ecutrho: {system_dict.get('ecutwfc', 'N/A')}/{system_dict.get('ecutrho', 'N/A')}",
        f"low_cut (cm^-1): {config.low_cut_cm}",
        f"ZPE (eV): {zpe_ev:.6f}",
        f"use_environ: {use_environ}",
        f"cache_checked: {cleaned['checked_files']}",
        f"cache_deleted: {cleaned['deleted_files']}",
        f"mode: {'new' if new_calc else 'continue'}",
    ]

    summary_path.write_text("\n".join(summary_lines) + "\n", encoding="utf-8")

    with csv_path.open("w", encoding="utf-8") as handle:
        handle.write("frequency_cm^-1\n")
        for value in freqs_cm:
            handle.write(f"{float(value):.6f}\n")

    return ZPEComputationResult(
        start_time=start_time,
        end_time=end_time,
        frequencies_cm=[float(f) for f in freqs_cm],
        zpe_ev=zpe_ev,
        mobile_indices=mobile,
        kpts=kpoints,
        cache_report={
            "checked_files": int(cleaned["checked_files"]),
            "deleted_files": int(cleaned["deleted_files"]),
        },
        use_environ=use_environ,
        mode="new" if new_calc else "continue",
        summary_path=summary_path,
        csv_path=csv_path,
    )
