import { describe, expect, it } from "vitest";

import { buildSupercell, calculateLatticeVectors, foldAtomsIntoCell, latticeVectorsToParameters, type LatticeParameters } from "~/lib/supercell";
import type { Atom } from "~/lib/atom-types";

const baseLattice: LatticeParameters = {
  a: 3.0,
  b: 4.0,
  c: 5.0,
  cosab: 0,
  cosac: 0,
  cosbc: 0,
};

const atomsA: Atom[] = [
  { symbol: "A", x: 0, y: 0, z: 0, f1: "", f2: "", f3: "" },
];

const atomsB: Atom[] = [
  { symbol: "B", x: 0.5, y: 0.5, z: 0.5, f1: "", f2: "", f3: "" },
];

describe("supercell math utilities", () => {
  it("calculates lattice vectors and round-trips to parameters", () => {
    const vectors = calculateLatticeVectors(baseLattice);
    const reconstructed = latticeVectorsToParameters(vectors);

    expect(reconstructed.a).toBeCloseTo(baseLattice.a, 6);
    expect(reconstructed.b).toBeCloseTo(baseLattice.b, 6);
    expect(reconstructed.c).toBeCloseTo(baseLattice.c, 6);
    expect(reconstructed.cosab).toBeCloseTo(baseLattice.cosab, 6);
    expect(reconstructed.cosac).toBeCloseTo(baseLattice.cosac, 6);
    expect(reconstructed.cosbc).toBeCloseTo(baseLattice.cosbc, 6);
  });

  it("builds a layered supercell according to the sequence", () => {
    const result = buildSupercell({
      lattice: baseLattice,
      atomsA,
      atomsB,
      sequence: "AB,AA",
    });

    expect(result.metadata.na).toBe(2);
    expect(result.metadata.nb).toBe(2);
    expect(result.metadata.totalAtoms).toBe(4);
    expect(result.atoms).toHaveLength(4);

    const firstAtom = result.atoms[0];
    const secondAtom = result.atoms[1];
    const thirdAtom = result.atoms[2];

    expect(secondAtom.x).toBeGreaterThan(firstAtom.x);
    expect(thirdAtom.y).toBeGreaterThan(firstAtom.y);

    expect(result.lattice.a).toBeCloseTo(baseLattice.a * 2, 6);
    expect(result.lattice.b).toBeCloseTo(baseLattice.b * 2, 6);
    expect(result.lattice.c).toBeCloseTo(baseLattice.c, 6);
  });

  it("folds atoms into the primitive cell", () => {
    const folded = foldAtomsIntoCell(
      [
        { symbol: "A", x: 6.1, y: -4.2, z: 5.9, f1: "", f2: "", f3: "" },
      ],
      baseLattice,
    );

    expect(folded).toHaveLength(1);
    const atom = folded[0];
    expect(atom.x).toBeGreaterThanOrEqual(0);
    expect(atom.x).toBeLessThan(baseLattice.a);
    expect(atom.y).toBeGreaterThanOrEqual(0);
    expect(atom.y).toBeLessThan(baseLattice.b);
    expect(atom.z).toBeGreaterThanOrEqual(0);
    expect(atom.z).toBeLessThan(baseLattice.c);
  });
});
