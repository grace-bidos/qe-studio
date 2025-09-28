"""Supercell math utilities ported from the prototype application."""

from __future__ import annotations

from math import acos, sin, sqrt
from typing import List, Sequence

from models.supercell import (
    AtomData,
    FoldAtomsRequest,
    LatticeParameters,
    LatticeVectors,
    SupercellBuildRequest,
    SupercellBuildResponse,
)

EPSILON = 1e-9


def _dot(a: Sequence[float], b: Sequence[float]) -> float:
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]


def _length(vec: Sequence[float]) -> float:
    return sqrt(_dot(vec, vec))


def _add(a: Sequence[float], b: Sequence[float]) -> List[float]:
    return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]


def _matrix_vector(matrix: List[List[float]], vector: Sequence[float]) -> List[float]:
    return [
        matrix[0][0] * vector[0] + matrix[0][1] * vector[1] + matrix[0][2] * vector[2],
        matrix[1][0] * vector[0] + matrix[1][1] * vector[1] + matrix[1][2] * vector[2],
        matrix[2][0] * vector[0] + matrix[2][1] * vector[1] + matrix[2][2] * vector[2],
    ]


def _invert_3x3(matrix: List[List[float]]) -> List[List[float]]:
    det = (
        matrix[0][0] * (matrix[1][1] * matrix[2][2] - matrix[1][2] * matrix[2][1])
        - matrix[0][1] * (matrix[1][0] * matrix[2][2] - matrix[1][2] * matrix[2][0])
        + matrix[0][2] * (matrix[1][0] * matrix[2][1] - matrix[1][1] * matrix[2][0])
    )

    if abs(det) < EPSILON:
        raise ValueError("格子マトリクスの行列式がゼロで、逆行列を計算できません")

    inv_det = 1.0 / det

    return [
        [
            (matrix[1][1] * matrix[2][2] - matrix[1][2] * matrix[2][1]) * inv_det,
            (matrix[0][2] * matrix[2][1] - matrix[0][1] * matrix[2][2]) * inv_det,
            (matrix[0][1] * matrix[1][2] - matrix[0][2] * matrix[1][1]) * inv_det,
        ],
        [
            (matrix[1][2] * matrix[2][0] - matrix[1][0] * matrix[2][2]) * inv_det,
            (matrix[0][0] * matrix[2][2] - matrix[0][2] * matrix[2][0]) * inv_det,
            (matrix[1][0] * matrix[0][2] - matrix[0][0] * matrix[1][2]) * inv_det,
        ],
        [
            (matrix[1][0] * matrix[2][1] - matrix[2][0] * matrix[1][1]) * inv_det,
            (matrix[2][0] * matrix[0][1] - matrix[0][0] * matrix[2][1]) * inv_det,
            (matrix[0][0] * matrix[1][1] - matrix[1][0] * matrix[0][1]) * inv_det,
        ],
    ]


def _mod1(value: float) -> float:
    return (value % 1.0 + 1.0) % 1.0


def calculate_lattice_vectors(params: LatticeParameters) -> LatticeVectors:
    if params.a <= 0 or params.b <= 0 or params.c <= 0:
        raise ValueError("格子定数 a, b, c は正の値である必要があります")

    gamma = acos(params.cosab)
    beta = acos(params.cosac)
    alpha = acos(params.cosbc)
    sin_gamma = sin(gamma)

    if abs(sin_gamma) < EPSILON:
        raise ValueError("γ のサイン値が 0 に近すぎます")

    va = [params.a, 0.0, 0.0]
    vb = [params.b * params.cosab, params.b * sin_gamma, 0.0]

    cx = params.c * params.cosac
    cy = params.c * (params.cosbc - params.cosac * params.cosab) / sin_gamma
    volume_term = 1 - params.cosbc ** 2 - params.cosac ** 2 - params.cosab ** 2 + 2 * params.cosbc * params.cosac * params.cosab

    if volume_term < -EPSILON:
        raise ValueError("格子定数が物理的に矛盾しています")

    cz = params.c * sqrt(max(volume_term, 0.0)) / sin_gamma
    vc = [cx, cy, cz]

    return LatticeVectors(va=va, vb=vb, vc=vc)


def lattice_vectors_to_parameters(vectors: LatticeVectors) -> LatticeParameters:
    a_len = _length(vectors.va)
    b_len = _length(vectors.vb)
    c_len = _length(vectors.vc)

    if a_len < EPSILON or b_len < EPSILON or c_len < EPSILON:
        raise ValueError("格子ベクトルの長さが 0 です")

    def clamp(value: float) -> float:
        return max(-1.0, min(1.0, value))

    cosab = clamp(_dot(vectors.va, vectors.vb) / (a_len * b_len))
    cosac = clamp(_dot(vectors.va, vectors.vc) / (a_len * c_len))
    cosbc = clamp(_dot(vectors.vb, vectors.vc) / (b_len * c_len))

    return LatticeParameters(
        a=a_len,
        b=b_len,
        c=c_len,
        cosab=cosab,
        cosac=cosac,
        cosbc=cosbc,
    )


def fold_atoms_into_cell(request: FoldAtomsRequest) -> List[AtomData]:
    if not request.atoms:
        return []

    vectors = calculate_lattice_vectors(request.lattice)
    matrix = [
        [vectors.va[0], vectors.vb[0], vectors.vc[0]],
        [vectors.va[1], vectors.vb[1], vectors.vc[1]],
        [vectors.va[2], vectors.vb[2], vectors.vc[2]],
    ]

    inverse = _invert_3x3(matrix)
    folded: List[AtomData] = []

    for atom in request.atoms:
        fractional = _matrix_vector(inverse, [atom.x, atom.y, atom.z])
        wrapped = [_mod1(fractional[0]), _mod1(fractional[1]), _mod1(fractional[2])]
        cart = _matrix_vector(matrix, wrapped)

        folded.append(
            AtomData(
                symbol=atom.symbol,
                x=cart[0],
                y=cart[1],
                z=cart[2],
                f1=atom.f1,
                f2=atom.f2,
                f3=atom.f3,
            )
        )

    return folded


def _parse_sequence_blocks(sequence: str) -> List[str]:
    blocks = [block.strip().upper() for block in sequence.split(",") if block.strip()]
    if not blocks:
        raise ValueError("有効なシーケンスブロックが見つかりません")
    for block in blocks:
        for symbol in block:
            if symbol not in {"A", "B"}:
                raise ValueError(f"サポートされていないスラブタイプ: {symbol}")
    return blocks


def _scale_lattice(lattice: LatticeParameters, na: int, nb: int) -> LatticeParameters:
    return LatticeParameters(
        a=lattice.a * na,
        b=lattice.b * nb,
        c=lattice.c,
        cosab=lattice.cosab,
        cosac=lattice.cosac,
        cosbc=lattice.cosbc,
    )


def build_supercell(request: SupercellBuildRequest) -> SupercellBuildResponse:
    blocks = _parse_sequence_blocks(request.sequence)
    vectors = calculate_lattice_vectors(request.lattice)

    supercell_atoms: List[AtomData] = []
    b_shift = [0.0, 0.0, 0.0]

    for block in blocks:
        a_shift = [0.0, 0.0, 0.0]

        for symbol in block:
            if symbol == "A":
                source_atoms = request.atoms_a
            else:
                source_atoms = request.atoms_b

            if not source_atoms:
                raise ValueError(f"シーケンス '{symbol}' に対応する原子データが存在しません")

            total_shift = _add(a_shift, b_shift)

            for atom in source_atoms:
                supercell_atoms.append(
                    AtomData(
                        symbol=atom.symbol,
                        x=atom.x + total_shift[0],
                        y=atom.y + total_shift[1],
                        z=atom.z + total_shift[2],
                        f1=atom.f1,
                        f2=atom.f2,
                        f3=atom.f3,
                    )
                )

            a_shift = _add(a_shift, vectors.va)

        b_shift = _add(b_shift, vectors.vb)

    if not supercell_atoms:
        raise ValueError("スーパーセルに配置された原子がありません")

    na = max(len(block) for block in blocks)
    nb = len(blocks)
    scaled_lattice = _scale_lattice(request.lattice, na, nb)

    return SupercellBuildResponse(
        atoms=supercell_atoms,
        metadata={
            "na": na,
            "nb": nb,
            "total_atoms": len(supercell_atoms),
        },
        lattice=scaled_lattice,
    )


__all__ = [
    "calculate_lattice_vectors",
    "lattice_vectors_to_parameters",
    "fold_atoms_into_cell",
    "build_supercell",
]
