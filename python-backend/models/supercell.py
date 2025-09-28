"""Supercell data models shared across endpoints"""

from __future__ import annotations

from typing import List

from pydantic import BaseModel, Field, conlist, constr, field_validator


Vector3 = conlist(float, min_length=3, max_length=3)


class AtomData(BaseModel):
    symbol: constr(strip_whitespace=True, min_length=1, max_length=3)
    x: float
    y: float
    z: float
    f1: str = ""
    f2: str = ""
    f3: str = ""


class LatticeParameters(BaseModel):
    a: float = Field(..., gt=0)
    b: float = Field(..., gt=0)
    c: float = Field(..., gt=0)
    cosab: float = Field(..., ge=-1.0, le=1.0)
    cosac: float = Field(..., ge=-1.0, le=1.0)
    cosbc: float = Field(..., ge=-1.0, le=1.0)


class LatticeVectors(BaseModel):
    va: Vector3
    vb: Vector3
    vc: Vector3


class FoldAtomsRequest(BaseModel):
    atoms: List[AtomData]
    lattice: LatticeParameters

    @field_validator("atoms")
    @classmethod
    def ensure_atoms_present(cls, atoms: List[AtomData]) -> List[AtomData]:
        if not atoms:
            raise ValueError("atoms list cannot be empty")
        return atoms


class LatticeVectorsRequest(BaseModel):
    vectors: LatticeVectors


class LatticeParamsRequest(BaseModel):
    lattice: LatticeParameters


class SupercellBuildRequest(BaseModel):
    lattice: LatticeParameters
    atoms_a: List[AtomData]
    atoms_b: List[AtomData]
    sequence: constr(strip_whitespace=True, min_length=1)

    @field_validator("atoms_a", "atoms_b")
    @classmethod
    def ensure_atom_tables_not_empty(cls, atoms: List[AtomData]) -> List[AtomData]:
        if not atoms:
            raise ValueError("atom tables cannot be empty")
        return atoms

    @field_validator("sequence")
    @classmethod
    def validate_sequence(cls, sequence: str) -> str:
        allowed = {"A", "B", ",", " "}
        if any(ch.upper() not in allowed for ch in sequence):
            raise ValueError("sequence must contain only A/B characters and commas")
        blocks = [block.strip() for block in sequence.split(",") if block.strip()]
        if not blocks:
            raise ValueError("sequence must contain at least one block")
        return ",".join(blocks)

    def parsed_blocks(self) -> List[str]:
        return [block.strip().upper() for block in self.sequence.split(",") if block.strip()]


class SupercellMetadata(BaseModel):
    na: int = Field(..., gt=0)
    nb: int = Field(..., gt=0)
    total_atoms: int = Field(..., ge=0)


class SupercellBuildResponse(BaseModel):
    atoms: List[AtomData]
    metadata: SupercellMetadata
    lattice: LatticeParameters
