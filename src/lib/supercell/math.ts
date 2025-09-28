import type { Atom } from "~/lib/atom-types";
import {
  LatticeParameters,
  LatticeVectors,
  SupercellBuildRequest,
  SupercellBuildResponse,
  SupercellBuildResponseSchema,
  parseSupercellSequence,
  scaleLatticeForSupercell,
} from "~/lib/supercell";

const EPSILON = 1e-9;

function dot(a: readonly number[], b: readonly number[]): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

function length(vec: readonly number[]): number {
  return Math.sqrt(dot(vec, vec));
}

function addVec(a: readonly number[], b: readonly number[]): [number, number, number] {
  return [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
}

function multiplyMatrixVector(matrix: number[][], vector: readonly number[]): [number, number, number] {
  return [
    matrix[0][0] * vector[0] + matrix[0][1] * vector[1] + matrix[0][2] * vector[2],
    matrix[1][0] * vector[0] + matrix[1][1] * vector[1] + matrix[1][2] * vector[2],
    matrix[2][0] * vector[0] + matrix[2][1] * vector[1] + matrix[2][2] * vector[2],
  ];
}

function invert3x3(matrix: number[][]): number[][] {
  const det =
    matrix[0][0] * (matrix[1][1] * matrix[2][2] - matrix[1][2] * matrix[2][1]) -
    matrix[0][1] * (matrix[1][0] * matrix[2][2] - matrix[1][2] * matrix[2][0]) +
    matrix[0][2] * (matrix[1][0] * matrix[2][1] - matrix[1][1] * matrix[2][0]);

  if (Math.abs(det) < EPSILON) {
    throw new Error("格子マトリクスの行列式がゼロで、逆行列を計算できません");
  }

  const invDet = 1.0 / det;

  return [
    [
      (matrix[1][1] * matrix[2][2] - matrix[1][2] * matrix[2][1]) * invDet,
      (matrix[0][2] * matrix[2][1] - matrix[0][1] * matrix[2][2]) * invDet,
      (matrix[0][1] * matrix[1][2] - matrix[0][2] * matrix[1][1]) * invDet,
    ],
    [
      (matrix[1][2] * matrix[2][0] - matrix[1][0] * matrix[2][2]) * invDet,
      (matrix[0][0] * matrix[2][2] - matrix[0][2] * matrix[2][0]) * invDet,
      (matrix[1][0] * matrix[0][2] - matrix[0][0] * matrix[1][2]) * invDet,
    ],
    [
      (matrix[1][0] * matrix[2][1] - matrix[2][0] * matrix[1][1]) * invDet,
      (matrix[2][0] * matrix[0][1] - matrix[0][0] * matrix[2][1]) * invDet,
      (matrix[0][0] * matrix[1][1] - matrix[1][0] * matrix[0][1]) * invDet,
    ],
  ];
}

function mod1(value: number): number {
  return ((value % 1) + 1) % 1;
}

export function calculateLatticeVectors(params: LatticeParameters): LatticeVectors {
  const { a, b, c, cosab, cosac, cosbc } = params;

  if (a <= 0 || b <= 0 || c <= 0) {
    throw new Error("格子定数 a, b, c は正の値である必要があります");
  }

  const gamma = Math.acos(cosab);
  const beta = Math.acos(cosac);
  const alpha = Math.acos(cosbc);
  const sinGamma = Math.sin(gamma);

  if (Math.abs(sinGamma) < EPSILON) {
    throw new Error("γ のサイン値が 0 に近すぎます");
  }

  const va: [number, number, number] = [a, 0.0, 0.0];
  const vb: [number, number, number] = [b * cosab, b * sinGamma, 0.0];

  const cx = c * cosac;
  const cy = (c * (cosbc - cosac * cosab)) / sinGamma;
  const volumeTerm = 1 - cosbc ** 2 - cosac ** 2 - cosab ** 2 + 2 * cosbc * cosac * cosab;

  if (volumeTerm < -EPSILON) {
    throw new Error("格子定数が物理的に矛盾しています");
  }

  const cz = (c * Math.sqrt(Math.max(volumeTerm, 0))) / sinGamma;
  const vc: [number, number, number] = [cx, cy, cz];

  return { va, vb, vc };
}

export function latticeVectorsToParameters(vectors: LatticeVectors): LatticeParameters {
  const { va, vb, vc } = vectors;
  const aLen = length(va);
  const bLen = length(vb);
  const cLen = length(vc);

  if (aLen < EPSILON || bLen < EPSILON || cLen < EPSILON) {
    throw new Error("格子ベクトルの長さが 0 です");
  }

  const cosab = dot(va, vb) / (aLen * bLen);
  const cosac = dot(va, vc) / (aLen * cLen);
  const cosbc = dot(vb, vc) / (bLen * cLen);

  const clamp = (value: number) => Math.max(-1, Math.min(1, value));

  return {
    a: aLen,
    b: bLen,
    c: cLen,
    cosab: clamp(cosab),
    cosac: clamp(cosac),
    cosbc: clamp(cosbc),
  };
}

export function foldAtomsIntoCell(atoms: Atom[], lattice: LatticeParameters): Atom[] {
  if (!atoms.length) {
    return [];
  }

  const { va, vb, vc } = calculateLatticeVectors(lattice);
  const matrix: number[][] = [
    [va[0], vb[0], vc[0]],
    [va[1], vb[1], vc[1]],
    [va[2], vb[2], vc[2]],
  ];

  const inverse = invert3x3(matrix);

  return atoms.map((atom) => {
    const fractional = multiplyMatrixVector(inverse, [atom.x, atom.y, atom.z]);
    const wrapped: [number, number, number] = [
      mod1(fractional[0]),
      mod1(fractional[1]),
      mod1(fractional[2]),
    ];
    const cartesian = multiplyMatrixVector(matrix, wrapped);

    return {
      ...atom,
      x: cartesian[0],
      y: cartesian[1],
      z: cartesian[2],
    };
  });
}

function ensureSourceAtoms(symbol: string, atoms: Atom[]): void {
  if (!atoms.length) {
    throw new Error(`シーケンス '${symbol}' に対応する原子データが存在しません`);
  }
}

export function buildSupercell(request: SupercellBuildRequest): SupercellBuildResponse {
  const { lattice, atomsA, atomsB, sequence } = request;
  const sequenceInfo = parseSupercellSequence(sequence);

  if (!sequenceInfo.blocks.length) {
    throw new Error("有効なシーケンスブロックが見つかりません");
  }

  const { va, vb } = calculateLatticeVectors(lattice);
  const supercellAtoms: Atom[] = [];

  let bShift: [number, number, number] = [0, 0, 0];

  for (const block of sequenceInfo.blocks) {
    let aShift: [number, number, number] = [0, 0, 0];

    for (const slab of block) {
      const symbol = slab.toUpperCase();
      let source: Atom[];

      if (symbol === "A") {
        ensureSourceAtoms(symbol, atomsA);
        source = atomsA;
      } else if (symbol === "B") {
        ensureSourceAtoms(symbol, atomsB);
        source = atomsB;
      } else {
        throw new Error(`サポートされていないスラブタイプ: ${symbol}`);
      }

      const totalShift = addVec(aShift, bShift);

      for (const atom of source) {
        supercellAtoms.push({
          ...atom,
          x: atom.x + totalShift[0],
          y: atom.y + totalShift[1],
          z: atom.z + totalShift[2],
        });
      }

      aShift = addVec(aShift, va);
    }

    bShift = addVec(bShift, vb);
  }

  if (!supercellAtoms.length) {
    throw new Error("スーパーセルに配置された原子がありません");
  }

  const metadata = {
    na: sequenceInfo.maxColumns,
    nb: sequenceInfo.blocks.length,
    totalAtoms: supercellAtoms.length,
  };

  const scaledLattice = scaleLatticeForSupercell(lattice, metadata.na, metadata.nb);

  return SupercellBuildResponseSchema.parse({
    atoms: supercellAtoms,
    metadata,
    lattice: scaledLattice,
  });
}
