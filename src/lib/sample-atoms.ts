import type { Atom } from "~/lib/atom-types";

const SAMPLE_ATOMS_A_BASE: Atom[] = [
  { symbol: "C", x: 0.0, y: 0.0, z: 0.0, f1: "", f2: "", f3: "" },
  { symbol: "O", x: 1.2, y: 0.0, z: 0.0, f1: "", f2: "", f3: "" },
  { symbol: "H", x: -0.5, y: 0.866, z: 0.0, f1: "", f2: "", f3: "" },
];

const SAMPLE_ATOMS_B_BASE: Atom[] = [
  { symbol: "N", x: 2.0, y: 0.0, z: 0.0, f1: "", f2: "", f3: "" },
  { symbol: "C", x: 3.2, y: 0.0, z: 0.0, f1: "", f2: "", f3: "" },
];

function cloneAtoms(atoms: Atom[]): Atom[] {
  return atoms.map((atom) => ({ ...atom }));
}

export function createSampleAtomsA(): Atom[] {
  return cloneAtoms(SAMPLE_ATOMS_A_BASE);
}

export function createSampleAtomsB(): Atom[] {
  return cloneAtoms(SAMPLE_ATOMS_B_BASE);
}

export const SAMPLE_ATOMS_A = SAMPLE_ATOMS_A_BASE;
export const SAMPLE_ATOMS_B = SAMPLE_ATOMS_B_BASE;
