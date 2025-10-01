"""Supercell-related endpoints"""

from __future__ import annotations

from fastapi import APIRouter, HTTPException

from models.supercell import (
    FoldAtomsRequest,
    LatticeParamsRequest,
    LatticeVectorsRequest,
    SupercellBuildRequest,
    SupercellBuildResponse,
    LatticeParameters,
    LatticeVectors,
    AtomData,
)
from services.supercell import (
    build_supercell,
    calculate_lattice_vectors,
    fold_atoms_into_cell,
    lattice_vectors_to_parameters,
)


router = APIRouter()


@router.post("/lattice/from-vectors", response_model=LatticeParameters)
async def vectors_to_parameters(request: LatticeVectorsRequest) -> LatticeParameters:
    try:
        return lattice_vectors_to_parameters(request.vectors)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@router.post("/lattice/to-vectors", response_model=LatticeVectors)
async def parameters_to_vectors(request: LatticeParamsRequest) -> LatticeVectors:
    try:
        return calculate_lattice_vectors(request.lattice)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@router.post("/fold", response_model=list[AtomData])
async def fold_atoms(request: FoldAtomsRequest) -> list[AtomData]:
    try:
        return fold_atoms_into_cell(request)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@router.post("/build", response_model=SupercellBuildResponse)
async def build(request: SupercellBuildRequest) -> SupercellBuildResponse:
    try:
        return build_supercell(request)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
