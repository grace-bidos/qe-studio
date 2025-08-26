export type Tolerance = { atol: number; rtol: number };

export const DEFAULT_TOLERANCE: Tolerance = {
  atol: Number(process.env.TOL_ATOL ?? 1e-6),
  rtol: Number(process.env.TOL_RTOL ?? 1e-6),
};

export function nearlyEqual(a: number, b: number, tol: Tolerance = DEFAULT_TOLERANCE): boolean {
  const { atol, rtol } = tol;
  return Math.abs(a - b) <= atol + rtol * Math.max(Math.abs(a), Math.abs(b));
}

export function vectorsNearlyEqual(a: number[], b: number[], tol: Tolerance = DEFAULT_TOLERANCE): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (!nearlyEqual(a[i]!, b[i]!, tol)) return false;
  }
  return true;
}

