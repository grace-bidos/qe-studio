/* @vitest-environment node */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
// Mock server/auth to avoid next-auth/next dependency during tests
vi.mock('~/server/auth', () => ({ auth: async () => null }));
import { createCaller } from '~/server/api/root';
import type { PrismaClient } from '@prisma/client';

// Minimal headers for createTRPCContext
const headers = new Headers();
const mockDb = {} as PrismaClient;
const caller = createCaller({ headers, db: mockDb, session: null });

describe('tRPC calculations.alignStructures - error handling & validation (fallback path)', () => {
  const ref = [
    { symbol: 'C', x: 0, y: 0, z: 0, f1: '', f2: '', f3: '' },
    { symbol: 'O', x: 1, y: 2, z: 3, f1: '', f2: '', f3: '' },
  ];
  const tgt = [
    { symbol: 'N', x: 10, y: 10, z: 10, f1: '', f2: '', f3: '' },
    { symbol: 'C', x: 11, y: 12, z: 13, f1: '', f2: '', f3: '' },
  ];

  const originalFetch = global.fetch;

  beforeEach(() => {
    // Force Python API to be unavailable to exercise fallback validation errors
    global.fetch = vi.fn().mockRejectedValue(new Error('network down')) as any;
  });

  afterEach(() => {
    global.fetch = originalFetch;
  });

  it('throws when no reference atoms are selected', async () => {
    await expect(
      (caller as any).calculations.alignStructures({
        referenceAtoms: ref,
        targetAtoms: tgt,
        referenceIndices: [],
        targetIndices: [0],
        alignmentMethod: 'translation',
      })
    ).rejects.toThrow(/No reference atoms selected/);
  });

  it('throws when translation has zero target indices', async () => {
    await expect(
      (caller as any).calculations.alignStructures({
        referenceAtoms: ref,
        targetAtoms: tgt,
        referenceIndices: [0],
        targetIndices: [],
        alignmentMethod: 'translation',
      })
    ).rejects.toThrow(/requires exactly 1 target reference point/);
  });

  it('throws when translation has more than one target index', async () => {
    await expect(
      (caller as any).calculations.alignStructures({
        referenceAtoms: ref,
        targetAtoms: tgt,
        referenceIndices: [0, 1],
        targetIndices: [0, 1],
        alignmentMethod: 'translation',
      })
    ).rejects.toThrow(/requires exactly 1 target reference point/);
  });

  it('throws when reference indices are out of bounds', async () => {
    await expect(
      (caller as any).calculations.alignStructures({
        referenceAtoms: ref,
        targetAtoms: tgt,
        referenceIndices: [0],
        targetIndices: [5], // out of bounds for target
        alignmentMethod: 'translation',
      })
    ).rejects.toThrow(/Reference indices out of bounds/);
  });

  it('throws for unknown alignment method (zod enum validation)', async () => {
    await expect(
      (caller as any).calculations.alignStructures({
        referenceAtoms: ref,
        targetAtoms: tgt,
        referenceIndices: [0],
        targetIndices: [0],
        alignmentMethod: 'unknown' as any,
      })
    ).rejects.toThrow(/Invalid enum value/);
  });
});
