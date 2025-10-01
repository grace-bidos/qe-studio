import { z } from "zod";

import {
  AtomSchema,
  FoldAtomsSchema,
  LatticeParamsRequestSchema,
  LatticeParametersSchema,
  LatticeVectorsRequestSchema,
  LatticeVectorsSchema,
  SupercellBuildRequestSchema,
  SupercellBuildResponseSchema,
  buildSupercell,
  calculateLatticeVectors,
  foldAtomsIntoCell,
  latticeVectorsToParameters,
} from "~/lib/supercell";
import { createTRPCRouter, publicProcedure } from "~/server/api/trpc";

const PYTHON_API_URL = process.env.PYTHON_API_URL ?? "http://localhost:8000";
const SUPERCELL_ENDPOINT = `${PYTHON_API_URL}/api/supercell`;

/* eslint-disable @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-argument, @typescript-eslint/no-unsafe-member-access */
async function postJSON<T>(path: string, payload: unknown): Promise<T> {
  const response = await fetch(`${SUPERCELL_ENDPOINT}${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    throw new Error(response.statusText);
  }

  return (await response.json()) as T;
}
/* eslint-enable @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-argument, @typescript-eslint/no-unsafe-member-access */

export const supercellRouter = createTRPCRouter({
  vectorsToParameters: publicProcedure
    .input(LatticeVectorsRequestSchema)
    .output(LatticeParametersSchema)
    .mutation(async ({ input }) => {
      try {
        const result = await postJSON<unknown>("/lattice/from-vectors", input);
        return LatticeParametersSchema.parse(result);
      } catch (error) {
        console.warn("Supercell API unavailable, falling back to TypeScript implementation", error);
        return latticeVectorsToParameters(input.vectors);
      }
    }),

  parametersToVectors: publicProcedure
    .input(LatticeParamsRequestSchema)
    .output(LatticeVectorsSchema)
    .mutation(async ({ input }) => {
      try {
        const result = await postJSON<unknown>("/lattice/to-vectors", input);
        return LatticeVectorsSchema.parse(result);
      } catch (error) {
        console.warn("Supercell API unavailable, falling back to TypeScript implementation", error);
        return calculateLatticeVectors(input.lattice);
      }
    }),

  foldAtoms: publicProcedure
    .input(FoldAtomsSchema)
    .output(z.array(AtomSchema))
    .mutation(async ({ input }) => {
      try {
        const result = await postJSON<unknown>("/fold", input);
        return z.array(AtomSchema).parse(result);
      } catch (error) {
        console.warn("Supercell API unavailable, falling back to TypeScript implementation", error);
        return foldAtomsIntoCell(input.atoms, input.lattice);
      }
    }),

  buildSupercell: publicProcedure
    .input(SupercellBuildRequestSchema)
    .output(SupercellBuildResponseSchema)
    .mutation(async ({ input }) => {
      try {
        const result = await postJSON<unknown>("/build", {
          lattice: input.lattice,
          atoms_a: input.atomsA,
          atoms_b: input.atomsB,
          sequence: input.sequence,
        });

        return SupercellBuildResponseSchema.parse(result);
      } catch (error) {
        console.warn("Supercell API unavailable, falling back to TypeScript implementation", error);
        return buildSupercell(input);
      }
    }),
});
