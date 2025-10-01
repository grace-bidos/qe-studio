import json
from pathlib import Path

import numpy as np

from services import zpe_parser
from services import zpe_vibrations


def test_parse_namelist_blocks_extracts_values():
    text = """
&SYSTEM
  ecutwfc = 50,
  occupations = 'smearing'
/
&ELECTRONS
  conv_thr = 1.0d-8
/
"""

    parsed = zpe_parser.parse_namelist_blocks(text)

    assert parsed["system"]["ecutwfc"] == 50
    assert parsed["system"]["occupations"] == "smearing"
    assert parsed["electrons"]["conv_thr"] == 1.0e-8


def test_parse_kpoints_automatic(tmp_path: Path):
    content = """
K_POINTS automatic
 2 2 1 0 0 0
"""
    path = tmp_path / "sample.in"
    path.write_text(content)

    parsed = zpe_vibrations.parse_kpoints_automatic(path)

    assert parsed == ((2, 2, 1), (0, 0, 0))


def test_build_preview_from_bytes(tmp_path: Path):
    qe_input = """
&SYSTEM
  ibrav = 0,
  ecutwfc = 40
/
&ELECTRONS
  conv_thr = 1.0d-8
/
ATOMIC_SPECIES
 O 15.999 O.pbe.UPF
 H 1.008 H.pbe.UPF
ATOMIC_POSITIONS angstrom
O 0.000000 0.000000 0.000000 0 0 0
H 0.000000 0.000000 0.900000 1 1 1
K_POINTS automatic
 1 1 1 0 0 0
CELL_PARAMETERS angstrom
1 0 0
0 1 0
0 0 1
"""

    preview = zpe_parser.build_preview_from_bytes(qe_input.encode("utf-8"))

    assert preview.natoms == 2
    assert preview.atoms[0].element == "O"
    assert preview.atoms[1].fixed is False
    assert preview.kpoints == {"mesh": [1, 1, 1], "shift": [0, 0, 0], "type": "automatic"}


def test_sanitize_vib_cache_removes_invalid(tmp_path: Path):
    name = "vib_test"
    cache_dir = tmp_path / f"{name}.0x+"
    cache_dir.mkdir(parents=True)
    good = cache_dir / "cache.good.json"
    bad = cache_dir / "cache.bad.json"

    good.write_text(json.dumps({"forces": [[0.0, 0.0, 0.0]]}), encoding="utf-8")
    bad.write_text("{}", encoding="utf-8")

    report = zpe_vibrations.sanitize_vib_cache(name)

    assert report["deleted_files"] >= 1
    assert good.exists()
    assert not bad.exists()
