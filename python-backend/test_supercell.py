"""Unit tests for supercell math utilities."""

import pytest

from models.supercell import (
    AtomData,
    FoldAtomsRequest,
    LatticeParameters,
    SupercellBuildRequest,
)
from services.supercell import (
    build_supercell,
    calculate_lattice_vectors,
    fold_atoms_into_cell,
    lattice_vectors_to_parameters,
)


def test_lattice_round_trip() -> None:
    params = LatticeParameters(a=3.0, b=4.0, c=5.0, cosab=0.0, cosac=0.0, cosbc=0.0)
    vectors = calculate_lattice_vectors(params)
    reconstructed = lattice_vectors_to_parameters(vectors)

    assert reconstructed.a == pytest.approx(params.a)
    assert reconstructed.b == pytest.approx(params.b)
    assert reconstructed.c == pytest.approx(params.c)
    assert reconstructed.cosab == pytest.approx(params.cosab)
    assert reconstructed.cosac == pytest.approx(params.cosac)
    assert reconstructed.cosbc == pytest.approx(params.cosbc)


def test_supercell_build_sequence() -> None:
    params = LatticeParameters(a=3.0, b=4.0, c=5.0, cosab=0.0, cosac=0.0, cosbc=0.0)
    request = SupercellBuildRequest(
        lattice=params,
        atoms_a=[AtomData(symbol="A", x=0, y=0, z=0)],
        atoms_b=[AtomData(symbol="B", x=0.5, y=0.5, z=0.5)],
        sequence="AB,AA",
    )

    result = build_supercell(request)

    assert result.metadata.na == 2
    assert result.metadata.nb == 2
    assert result.metadata.total_atoms == 4
    assert len(result.atoms) == 4
    assert result.lattice.a == pytest.approx(params.a * 2)
    assert result.lattice.b == pytest.approx(params.b * 2)


def test_fold_atoms_into_cell() -> None:
    params = LatticeParameters(a=3.0, b=4.0, c=5.0, cosab=0.0, cosac=0.0, cosbc=0.0)
    request = FoldAtomsRequest(
        atoms=[AtomData(symbol="A", x=6.1, y=-4.2, z=5.9)],
        lattice=params,
    )

    folded = fold_atoms_into_cell(request)

    assert len(folded) == 1
    atom = folded[0]
    assert 0 <= atom.x < params.a
    assert 0 <= atom.y < params.b
    assert 0 <= atom.z < params.c
