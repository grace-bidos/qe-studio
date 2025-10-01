import { z } from "zod";

import { createTRPCRouter, publicProcedure } from "~/server/api/trpc";

const PYTHON_API_URL = process.env.PYTHON_API_URL ?? "http://localhost:8001";

const ZPEAtomSchema = z.object({
  index: z.number(),
  element: z.string(),
  position: z.tuple([z.number(), z.number(), z.number()]),
  fixed: z.boolean(),
});

const ZPEPreviewSchema = z.object({
  file_id: z.string(),
  filename: z.string(),
  formula: z.string(),
  natoms: z.number(),
  atoms: z.array(ZPEAtomSchema),
  system_params: z.record(z.any()),
  electrons_params: z.record(z.any()),
  kpoints: z
    .object({
      mesh: z.array(z.number()),
      shift: z.array(z.number()),
      type: z.string(),
    })
    .optional()
    .nullable(),
  cell_parameters: z.array(z.array(z.number())).optional().nullable(),
  warnings: z.array(z.string()),
});

const FileRecordSchema = z.object({
  id: z.string(),
  filename: z.string(),
  file_type: z.string(),
  upload_date: z.string().nullable().optional(),
  file_size: z.number().optional(),
});

const CalculationResponseSchema = z.object({
  calculation_id: z.string(),
  status: z.string(),
  input_file_id: z.string(),
  output_file_id: z.string().nullable().optional(),
  calculation_type: z.string(),
  start_time: z.string().nullable().optional(),
  end_time: z.string().nullable().optional(),
  results: z.any().optional(),
  error_message: z.string().nullable().optional(),
});

const StartZpeInputSchema = z.object({
  fileId: z.string(),
  mobileIndices: z.array(z.number()),
  useEnviron: z.boolean().optional(),
  newCalc: z.boolean().optional(),
  delta: z.number().optional(),
  lowCut: z.number().optional(),
  kpts: z.tuple([z.number(), z.number(), z.number()]).optional(),
  pseudoMap: z.record(z.string()).optional(),
  token: z.string().optional(),
});

const GetCalculationInputSchema = z.object({
  calculationId: z.string(),
  token: z.string().optional(),
});

export const zpeRouter = createTRPCRouter({
  listInputFiles: publicProcedure.query(async () => {
    const response = await fetch(
      `${PYTHON_API_URL}/api/files/list?file_type=input`,
      {
        cache: "no-store",
      },
    );

    if (!response.ok) {
      const detail = await response
        .json()
        .catch(() => ({ detail: response.statusText }));
      throw new Error(`Failed to list QE input files: ${detail.detail}`);
    }

    const payload = await response.json();
    const FilesSchema = z.object({
      files: z.array(FileRecordSchema),
      total: z.number(),
    });
    return FilesSchema.parse(payload);
  }),

  previewInput: publicProcedure
    .input(z.object({ fileId: z.string() }))
    .output(ZPEPreviewSchema)
    .query(async ({ input }) => {
      const response = await fetch(
        `${PYTHON_API_URL}/api/zpe/preview/${input.fileId}`,
        {
          cache: "no-store",
        },
      );

      if (!response.ok) {
        const detail = await response
          .json()
          .catch(() => ({ detail: response.statusText }));
        throw new Error(`Failed to preview QE input: ${detail.detail}`);
      }

      const data = await response.json();
      return ZPEPreviewSchema.parse(data);
    }),

  startCalculation: publicProcedure
    .input(StartZpeInputSchema)
    .output(CalculationResponseSchema)
    .mutation(async ({ input }) => {
      const response = await fetch(`${PYTHON_API_URL}/api/calculations/start`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(input.token ? { Authorization: `Bearer ${input.token}` } : {}),
        },
        body: JSON.stringify({
          input_file_id: input.fileId,
          calculation_type: "ZPE",
          parameters: {
            mobile_indices: input.mobileIndices,
            use_environ: input.useEnviron ?? false,
            new_calc: input.newCalc ?? false,
            delta: input.delta,
            low_cut_cm: input.lowCut,
            kpts: input.kpts,
            pseudopotentials: input.pseudoMap,
          },
        }),
      });

      if (!response.ok) {
        const detail = await response
          .json()
          .catch(() => ({ detail: response.statusText }));
        throw new Error(`Failed to start ZPE calculation: ${detail.detail}`);
      }

      const payload = await response.json();
      return CalculationResponseSchema.parse(payload);
    }),

  getCalculation: publicProcedure
    .input(GetCalculationInputSchema)
    .output(CalculationResponseSchema)
    .query(async ({ input }) => {
      const response = await fetch(
        `${PYTHON_API_URL}/api/calculations/${input.calculationId}`,
        {
          headers: {
            ...(input.token ? { Authorization: `Bearer ${input.token}` } : {}),
          },
          cache: "no-store",
        },
      );

      if (!response.ok) {
        const detail = await response
          .json()
          .catch(() => ({ detail: response.statusText }));
        throw new Error(`Failed to fetch calculation: ${detail.detail}`);
      }

      const payload = await response.json();
      return CalculationResponseSchema.parse(payload);
    }),
});

export type ZPEPreview = z.infer<typeof ZPEPreviewSchema>;
export type ZPEAtom = z.infer<typeof ZPEAtomSchema>;
export type ZPECalculation = z.infer<typeof CalculationResponseSchema>;
