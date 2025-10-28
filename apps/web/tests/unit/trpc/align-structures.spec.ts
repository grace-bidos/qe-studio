/* @vitest-environment node */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
// Mock server/auth to avoid next-auth/next dependency during tests
vi.mock('~/server/auth', () => ({ auth: async () => null }));
import { createCaller } from '~/server/api/root';
import type { PrismaClient } from '@prisma/client';
import type { AppRouter } from '~/server/api/root';
import type { Atom } from '~/lib/atom-types';
import { nearlyEqual, vectorsNearlyEqual } from '../../utils/tolerance';

// Minimal headers for createTRPCContext
const headers = new Headers();
const mockDb = {} as PrismaClient;
const caller = createCaller({ headers, db: mockDb, session: null });

describe('tRPC calculations.alignStructures', () => {
  const ref: Atom[] = [
    { symbol: 'C', x: 0, y: 0, z: 0, f1: '', f2: '', f3: '' },
    { symbol: 'O', x: 1, y: 2, z: 3, f1: '', f2: '', f3: '' },
    { symbol: 'H', x: -1, y: -2, z: -3, f1: '', f2: '', f3: '' },
  ];
  const tgt: Atom[] = [
    { symbol: 'N', x: 10, y: 10, z: 10, f1: '', f2: '', f3: '' },
    { symbol: 'C', x: 11, y: 12, z: 13, f1: '', f2: '', f3: '' },
    { symbol: 'H', x: 9, y: 8, z: 7, f1: '', f2: '', f3: '' },
  ];

  describe('fallback translation (when Python API unavailable)', () => {
    it('aligns selected A atoms to B reference by pure translation', async () => {
      // No Python backend; server will fallback internally
      const result = await (caller as any).calculations.alignStructures({
        referenceAtoms: ref,
        targetAtoms: tgt,
        referenceIndices: [0, 1],
        targetIndices: [1], // use B index 1 as reference
        alignmentMethod: 'translation',
      });

      expect(result.alignmentInfo.success).toBe(true);
      expect(['translation', 'translation_fallback']).toContain(result.alignmentInfo.method);

      // Expected translation vector: B[1] - A[1]
      const dx = tgt[1]!.x - ref[1]!.x;
      const dy = tgt[1]!.y - ref[1]!.y;
      const dz = tgt[1]!.z - ref[1]!.z;

      // referenceIndices [0,1] in output should be A[0],A[1] translated by (dx,dy,dz)
      const a0t = result.alignedAtoms[0]!;
      const a1t = result.alignedAtoms[1]!;

      expect(vectorsNearlyEqual([a0t.x, a0t.y, a0t.z], [ref[0]!.x + dx, ref[0]!.y + dy, ref[0]!.z + dz])).toBe(true);
      expect(vectorsNearlyEqual([a1t.x, a1t.y, a1t.z], [ref[1]!.x + dx, ref[1]!.y + dy, ref[1]!.z + dz])).toBe(true);
    });
  });

  describe('RMSD / Kabsch path (mocked Python API)', () => {
    const originalFetch = global.fetch;

    beforeEach(() => {
      // Mock fetch to emulate Python API response
      global.fetch = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          aligned_atoms: ref.map(a => ({ ...a, x: a.x + 5, y: a.y + 5, z: a.z + 5 })),
          alignment_info: {
            method: 'kabsch',
            rmsd: 1.23e-7,
            rotation_matrix: [[1,0,0],[0,1,0],[0,0,1]],
            translation_vector: [5,5,5],
            success: true,
            message: 'ok'
          },
        }),
      } as any);
    });

    afterEach(() => {
      global.fetch = originalFetch;
    });

    it('returns mocked aligned atoms and info', async () => {
      const result = await (caller as any).calculations.alignStructures({
        referenceAtoms: ref,
        targetAtoms: tgt,
        referenceIndices: [0, 1, 2],
        targetIndices: [0, 1, 2],
        alignmentMethod: 'kabsch',
      });

      expect(result.alignmentInfo.success).toBe(true);
      expect(result.alignmentInfo.method).toBe('kabsch');
      // check translation applied
      const t0 = result.alignedAtoms[0]!;
      expect(vectorsNearlyEqual([t0.x, t0.y, t0.z], [ref[0]!.x + 5, ref[0]!.y + 5, ref[0]!.z + 5])).toBe(true);
    });
  });
});
