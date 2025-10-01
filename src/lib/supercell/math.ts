import type { Atom } from "~/lib/atom-types";
import type {
  LatticeParameters,
  LatticeVectors,
  SupercellBuildRequest,
  SupercellBuildResponse,
} from "./types";
import { parseSupercellSequence, scaleLatticeForSupercell } from "./types";

const EPSILON = 1e-9;

type Matrix3 = [
  [number, number, number],
  [number, number, number],
  [number, number, number],
];

function vectorLength([x, y, z]: [number, number, number]): number {
  return Math.sqrt(x * x + y * y + z * z);
}

function dot(a: [number, number, number], b: [number, number, number]): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

function scaleVector(
  [x, y, z]: [number, number, number],
  scale: number,
): [number, number, number] {
  return [x * scale, y * scale, z * scale];
}

function addVectors(
  a: [number, number, number],
  b: [number, number, number],
): [number, number, number] {
  return [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
}

function matrixFromVectors(vectors: LatticeVectors): Matrix3 {
  return [
    [vectors.va[0], vectors.vb[0], vectors.vc[0]],
    [vectors.va[1], vectors.vb[1], vectors.vc[1]],
    [vectors.va[2], vectors.vb[2], vectors.vc[2]],
  ] as Matrix3;
}

function determinant3(m: Matrix3): number {
  return (
    m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) -
    m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) +
    m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0])
  );
}

function invertMatrix3(m: Matrix3): Matrix3 {
  const det = determinant3(m);
  if (Math.abs(det) < EPSILON) {
    throw new Error("行列が特異です (determinant ≈ 0)");
  }

  const invDet = 1 / det;

  return [
    [
      (m[1][1] * m[2][2] - m[1][2] * m[2][1]) * invDet,
      (m[0][2] * m[2][1] - m[0][1] * m[2][2]) * invDet,
      (m[0][1] * m[1][2] - m[0][2] * m[1][1]) * invDet,
    ],
    [
      (m[1][2] * m[2][0] - m[1][0] * m[2][2]) * invDet,
      (m[0][0] * m[2][2] - m[0][2] * m[2][0]) * invDet,
      (m[0][2] * m[1][0] - m[0][0] * m[1][2]) * invDet,
    ],
    [
      (m[1][0] * m[2][1] - m[1][1] * m[2][0]) * invDet,
      (m[0][1] * m[2][0] - m[0][0] * m[2][1]) * invDet,
      (m[0][0] * m[1][1] - m[0][1] * m[1][0]) * invDet,
    ],
  ] as Matrix3;
}

function multiplyMatrixVector(matrix: Matrix3, vector: [number, number, number]): [number, number, number] {
  return [
    matrix[0][0] * vector[0] + matrix[0][1] * vector[1] + matrix[0][2] * vector[2],
    matrix[1][0] * vector[0] + matrix[1][1] * vector[1] + matrix[1][2] * vector[2],
    matrix[2][0] * vector[0] + matrix[2][1] * vector[1] + matrix[2][2] * vector[2],
  ];
}

export function latticeVectorsToParameters(vectors: LatticeVectors): LatticeParameters {
  const a = vectorLength(vectors.va);
  const b = vectorLength(vectors.vb);
  const c = vectorLength(vectors.vc);

  const cosab = dot(vectors.va, vectors.vb) / (a * b);
  const cosac = dot(vectors.va, vectors.vc) / (a * c);
  const cosbc = dot(vectors.vb, vectors.vc) / (b * c);

  return {
    a,
    b,
    c,
    cosab,
    cosac,
    cosbc,
  };
}

export function calculateLatticeVectors(lattice: LatticeParameters): LatticeVectors {
  const { a, b, c, cosab, cosac, cosbc } = lattice;

  const gamma = Math.acos(cosab);
  const beta = Math.acos(cosac);
  const alpha = Math.acos(cosbc);

  const sinGamma = Math.sin(gamma);

  const va: [number, number, number] = [a, 0, 0];
  const vb: [number, number, number] = [b * cosab, b * sinGamma, 0];

  const cx = c * Math.cos(beta);
  const cyNumerator = Math.cos(alpha) - cosab * Math.cos(beta);
  const cy = c * (sinGamma > EPSILON ? cyNumerator / sinGamma : 0);
  const czSquared = c * c - cx * cx - cy * cy;
  const cz = czSquared > EPSILON ? Math.sqrt(czSquared) : 0;

  const vc: [number, number, number] = [cx, cy, cz];

  return { va, vb, vc };
}

export function foldAtomsIntoCell(atoms: Atom[], lattice: LatticeParameters): Atom[] {
  if (atoms.length === 0) return [];

  const vectors = calculateLatticeVectors(lattice);
  const matrix = matrixFromVectors(vectors);
  const inverse = invertMatrix3(matrix);

  return atoms.map((atom) => {
    const cart: [number, number, number] = [atom.x, atom.y, atom.z];
    const fractional = multiplyMatrixVector(inverse, cart).map((value) => {
      const wrapped = value % 1;
      return wrapped < 0 ? wrapped + 1 : wrapped;
    }) as [number, number, number];

    const folded = multiplyMatrixVector(matrix, fractional);

    return {
      ...atom,
      x: folded[0],
      y: folded[1],
      z: folded[2],
    };
  });
}

export function buildSupercell(input: SupercellBuildRequest): SupercellBuildResponse {
  const { lattice, atomsA, atomsB, sequence } = input;
  const seqInfo = parseSupercellSequence(sequence);

  const latticeVectors = calculateLatticeVectors(lattice);
  const resultAtoms: Atom[] = [];

  seqInfo.blocks.forEach((block, columnIndex) => {
    Array.from(block).forEach((symbol, rowIndex) => {
      const sourceAtoms = symbol.toUpperCase() === "B" ? atomsB : atomsA;
      const columnOffset = scaleVector(latticeVectors.vb, columnIndex);
      const rowOffset = scaleVector(latticeVectors.vc, rowIndex);
      const offset = addVectors(columnOffset, rowOffset);

      sourceAtoms.forEach((atom) => {
        resultAtoms.push({
          ...atom,
          x: atom.x + offset[0],
          y: atom.y + offset[1],
          z: atom.z + offset[2],
        });
      });
    });
  });

  const metadata = {
    na: Math.max(1, seqInfo.blocks.length),
    nb: Math.max(1, seqInfo.maxColumns),
    totalAtoms: resultAtoms.length,
  };

  const scaledLattice = scaleLatticeForSupercell(lattice, metadata.na, metadata.nb);

  return {
    atoms: resultAtoms,
    metadata,
    lattice: scaledLattice,
  };
}
