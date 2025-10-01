import { z } from "zod";
import type { Atom } from "~/lib/atom-types";

export const LatticeParametersSchema = z.object({
  a: z.number().finite().positive(),
  b: z.number().finite().positive(),
  c: z.number().finite().positive(),
  cosab: z.number().finite().min(-1).max(1),
  cosac: z.number().finite().min(-1).max(1),
  cosbc: z.number().finite().min(-1).max(1),
});

export type LatticeParameters = z.infer<typeof LatticeParametersSchema>;

export const LatticeVectorSchema = z.tuple([
  z.number().finite(),
  z.number().finite(),
  z.number().finite(),
]);

export const LatticeVectorsSchema = z.object({
  va: LatticeVectorSchema,
  vb: LatticeVectorSchema,
  vc: LatticeVectorSchema,
});

export type LatticeVectors = z.infer<typeof LatticeVectorsSchema>;

export const SupercellSequenceSchema = z
  .string()
  .min(1, "シーケンスを入力してください")
  .regex(/^[AB,\s]+$/i, "シーケンスは A/B とカンマのみ使用できます");

export interface SupercellSequenceInfo {
  raw: string;
  blocks: string[];
  maxColumns: number;
}

export const AtomSchema = z.object({
  symbol: z.string(),
  x: z.number().finite(),
  y: z.number().finite(),
  z: z.number().finite(),
  f1: z.string(),
  f2: z.string(),
  f3: z.string(),
});

export type AtomDTO = z.infer<typeof AtomSchema>;

export interface FoldAtomsRequest {
  atoms: Atom[];
  lattice: LatticeParameters;
}

export const FoldAtomsSchema = z.object({
  atoms: z.array(AtomSchema),
  lattice: LatticeParametersSchema,
});

export interface LatticeVectorsRequest {
  vectors: LatticeVectors;
}

export const LatticeVectorsRequestSchema = z.object({
  vectors: LatticeVectorsSchema,
});

export interface LatticeParamsRequest {
  lattice: LatticeParameters;
}

export const LatticeParamsRequestSchema = z.object({
  lattice: LatticeParametersSchema,
});

export interface SupercellBuildRequest {
  lattice: LatticeParameters;
  atomsA: Atom[];
  atomsB: Atom[];
  sequence: string;
}

export const SupercellBuildRequestSchema = z.object({
  lattice: LatticeParametersSchema,
  atomsA: z.array(AtomSchema),
  atomsB: z.array(AtomSchema),
  sequence: SupercellSequenceSchema,
});

export interface SupercellBuildMetadata {
  na: number;
  nb: number;
  totalAtoms: number;
}

export interface SupercellBuildResponse {
  atoms: Atom[];
  metadata: SupercellBuildMetadata;
  lattice: LatticeParameters;
}

export const SupercellBuildResponseSchema = z.object({
  atoms: z.array(AtomSchema),
  metadata: z.object({
    na: z.number().int().positive(),
    nb: z.number().int().positive(),
    totalAtoms: z.number().int().nonnegative(),
  }),
  lattice: LatticeParametersSchema,
});

export function parseSupercellSequence(sequence: string): SupercellSequenceInfo {
  const normalized = sequence
    .toUpperCase()
    .split(",")
    .map((block) => block.trim())
    .filter((block) => block.length > 0);

  const maxColumns = normalized.reduce(
    (max, block) => (block.length > max ? block.length : max),
    0,
  );

  return {
    raw: sequence,
    blocks: normalized,
    maxColumns: maxColumns || 1,
  };
}

export function scaleLatticeForSupercell(
  base: LatticeParameters,
  na: number,
  nb: number,
): LatticeParameters {
  return {
    a: base.a * na,
    b: base.b * nb,
    c: base.c,
    cosab: base.cosab,
    cosac: base.cosac,
    cosbc: base.cosbc,
  };
}
