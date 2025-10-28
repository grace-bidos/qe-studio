/**
 * 計算処理用tRPCルーター
 * 既存TypeScript計算処理をPython APIに置き換え
 */

import { z } from "zod";
import { createTRPCRouter, publicProcedure } from "~/server/api/trpc";
import type { Atom } from "~/lib/atom-types";

// Python API URL（環境変数で設定可能）
const PYTHON_API_URL = process.env.PYTHON_API_URL ?? "http://localhost:8001";

// Zodスキーマ定義
const AtomSchema = z.object({
  symbol: z.string(),
  x: z.number(),
  y: z.number(),
  z: z.number(),
  f1: z.string().default(""),
  f2: z.string().default(""),
  f3: z.string().default(""),
});

const ParseXyzInputSchema = z.object({
  text: z.string(),
});

const CalculateDistanceInputSchema = z.object({
  atom1: AtomSchema,
  atom2: AtomSchema,
});

const ConvertFormatInputSchema = z.object({
  atoms: z.array(AtomSchema),
  targetFormat: z.enum(["pdb", "xyz"]),
});

// フェーズ1: 座標シフト処理用スキーマ
const ShiftAtomsInputSchema = z.object({
  atoms: z.array(AtomSchema),
  selectedIndices: z.array(z.number()),
  dx: z.number(),
  dy: z.number(),
  dz: z.number(),
});

const GlobalShiftInputSchema = z.object({
  atoms: z.array(AtomSchema),
  shiftX: z.number(),
  shiftY: z.number(),
  shiftZ: z.number(),
});

const RevertShiftInputSchema = z.object({
  originalAtoms: z.array(AtomSchema),
});

// フェーズ2: アライメント処理用スキーマ
const AlignStructuresInputSchema = z.object({
  referenceAtoms: z.array(AtomSchema),
  targetAtoms: z.array(AtomSchema),
  referenceIndices: z.array(z.number()),
  targetIndices: z.array(z.number()),
  alignmentMethod: z.enum(["translation", "rmsd", "kabsch"]).default("translation"),
  options: z.record(z.any()).optional().default({}),
});

const AlignStructuresOutputSchema = z.object({
  alignedAtoms: z.array(AtomSchema),
  alignmentInfo: z.object({
    method: z.string(),
    rmsd: z.number().optional(),
    rotationMatrix: z.array(z.array(z.number())).optional(),
    translationVector: z.array(z.number()).optional(),
    success: z.boolean(),
    message: z.string(),
  }),
});

export const calculationsRouter = createTRPCRouter({
  /**
   * XYZ座標テキストを解析
   * 既存のparseXyzBlock()の置き換え
   */
  parseXyz: publicProcedure
    .input(ParseXyzInputSchema)
    .output(z.array(AtomSchema))
    .query(async ({ input }) => {
      try {
        const response = await fetch(`${PYTHON_API_URL}/parse-xyz`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ text: input.text }),
        });

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({ detail: "Unknown error" }));
          throw new Error(`Python API error: ${errorData.detail || response.statusText}`);
        }

        const atoms = await response.json() as Atom[];
        return atoms;
      } catch (error) {
        // Python APIが利用できない場合のフォールバック（既存TypeScriptロジック）
        console.warn("Python API unavailable, using fallback:", error);
        return fallbackParseXyz(input.text);
      }
    }),

  /**
   * 原子間距離を計算
   * 既存のcalculateDistance()の置き換え
   */
  calculateDistance: publicProcedure
    .input(CalculateDistanceInputSchema)
    .output(z.object({ distance: z.number() }))
    .query(async ({ input }) => {
      try {
        const response = await fetch(`${PYTHON_API_URL}/calculate-distance`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(input),
        });

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({ detail: "Unknown error" }));
          throw new Error(`Python API error: ${errorData.detail || response.statusText}`);
        }

        const result = await response.json() as { distance: number };
        return result;
      } catch (error) {
        // フォールバック計算
        console.warn("Python API unavailable, using fallback:", error);
        const distance = Math.sqrt(
          Math.pow(input.atom1.x - input.atom2.x, 2) + 
          Math.pow(input.atom1.y - input.atom2.y, 2) + 
          Math.pow(input.atom1.z - input.atom2.z, 2)
        );
        return { distance };
      }
    }),

  /**
   * ファイル形式変換
   * 既存のatomsToPdb()等の置き換え
   */
  convertFormat: publicProcedure
    .input(ConvertFormatInputSchema)
    .output(z.object({ 
      format: z.string(), 
      content: z.string() 
    }))
    .query(async ({ input }) => {
      try {
        const response = await fetch(`${PYTHON_API_URL}/convert-format`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            atoms: input.atoms,
            target_format: input.targetFormat,
          }),
        });

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({ detail: "Unknown error" }));
          throw new Error(`Python API error: ${errorData.detail || response.statusText}`);
        }

        const result = await response.json() as { format: string; content: string };
        return result;
      } catch (error) {
        // フォールバック変換（既存TypeScriptロジック）
        console.warn("Python API unavailable, using fallback:", error);
        return fallbackConvertFormat(input.atoms, input.targetFormat);
      }
    }),

  /**
   * 分子構造解析（ASE使用時の拡張機能）
   */
  analyzeStructure: publicProcedure
    .input(z.object({ atoms: z.array(AtomSchema) }))
    .output(z.object({
      numAtoms: z.number(),
      chemicalFormula: z.string().optional(),
      centerOfMass: z.array(z.number()).optional(),
      totalMass: z.number().optional(),
      composition: z.record(z.number()).optional(),
      error: z.string().optional(),
    }))
    .query(async ({ input }) => {
      try {
        const response = await fetch(`${PYTHON_API_URL}/analyze-structure`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(input.atoms),
        });

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({ detail: "Unknown error" }));
          throw new Error(`Python API error: ${errorData.detail || response.statusText}`);
        }

        const result = await response.json();
        return {
          numAtoms: result.num_atoms,
          chemicalFormula: result.chemical_formula,
          centerOfMass: result.center_of_mass,
          totalMass: result.total_mass,
          composition: result.composition,
        };
      } catch (error) {
        console.warn("Structure analysis unavailable:", error);
        return {
          numAtoms: input.atoms.length,
          error: "Python API unavailable - basic analysis only",
        };
      }
    }),

  // フェーズ1: 座標シフト処理procedures

  /**
   * 選択された原子の座標をシフト
   * 既存のhandleShiftA/B()の置き換え
   */
  shiftAtoms: publicProcedure
    .input(ShiftAtomsInputSchema)
    .output(z.array(AtomSchema))
    .mutation(async ({ input }) => {
      try {
        const response = await fetch(`${PYTHON_API_URL}/shift-atoms`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            atoms: input.atoms,
            selected_indices: input.selectedIndices,
            dx: input.dx,
            dy: input.dy,
            dz: input.dz,
          }),
        });

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({ detail: "Unknown error" }));
          throw new Error(`Python API error: ${errorData.detail || response.statusText}`);
        }

        const result = await response.json() as Atom[];
        return result;
      } catch (error) {
        // フォールバック: TypeScript実装
        console.warn("Python API unavailable, using fallback:", error);
        return fallbackShiftAtoms(input.atoms, input.selectedIndices, input.dx, input.dy, input.dz);
      }
    }),

  /**
   * 全原子にグローバルシフトを適用
   * 既存のhandleApplyGlobalShiftA/B()の置き換え
   */
  applyGlobalShift: publicProcedure
    .input(GlobalShiftInputSchema)
    .output(z.array(AtomSchema))
    .mutation(async ({ input }) => {
      try {
        const response = await fetch(`${PYTHON_API_URL}/apply-global-shift`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            atoms: input.atoms,
            shift_x: input.shiftX,
            shift_y: input.shiftY,
            shift_z: input.shiftZ,
          }),
        });

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({ detail: "Unknown error" }));
          throw new Error(`Python API error: ${errorData.detail || response.statusText}`);
        }

        const result = await response.json() as Atom[];
        return result;
      } catch (error) {
        // フォールバック: TypeScript実装
        console.warn("Python API unavailable, using fallback:", error);
        return fallbackApplyGlobalShift(input.atoms, input.shiftX, input.shiftY, input.shiftZ);
      }
    }),

  /**
   * オリジナル座標に復元
   * 既存のhandleRevertGlobalShiftA/B()の置き換え
   */
  revertShift: publicProcedure
    .input(RevertShiftInputSchema)
    .output(z.array(AtomSchema))
    .mutation(async ({ input }) => {
      try {
        const response = await fetch(`${PYTHON_API_URL}/revert-shift`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            original_atoms: input.originalAtoms,
          }),
        });

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({ detail: "Unknown error" }));
          throw new Error(`Python API error: ${errorData.detail || response.statusText}`);
        }

        const result = await response.json() as Atom[];
        return result;
      } catch (error) {
        // フォールバック: TypeScript実装
        console.warn("Python API unavailable, using fallback:", error);
        return fallbackRevertShift(input.originalAtoms);
      }
    }),

  /**
   * Python APIの健康状態チェック
   */
  healthCheck: publicProcedure
    .output(z.object({
      status: z.string(),
      pythonAvailable: z.boolean(),
      aseAvailable: z.boolean().optional(),
    }))
    .query(async () => {
      try {
        const response = await fetch(`${PYTHON_API_URL}/`, {
          method: "GET",
        });

        if (!response.ok) {
          return {
            status: "Python API error",
            pythonAvailable: false,
          };
        }

        const result = await response.json();
        return {
          status: "ok",
          pythonAvailable: true,
          aseAvailable: result.ase_available,
        };
      } catch (error) {
        return {
          status: "Python API unavailable",
          pythonAvailable: false,
        };
      }
    }),

  // フェーズ2: アライメント処理procedures

  /**
   * 構造アライメント処理
   * 既存のhandleAlignCopy()の置き換え（高機能版）
   */
  alignStructures: publicProcedure
    .input(AlignStructuresInputSchema)
    .output(AlignStructuresOutputSchema)
    .mutation(async ({ input }) => {
      try {
        const response = await fetch(`${PYTHON_API_URL}/align-structures`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            reference_atoms: input.referenceAtoms,
            target_atoms: input.targetAtoms,
            reference_indices: input.referenceIndices,
            target_indices: input.targetIndices,
            alignment_method: input.alignmentMethod,
            options: input.options,
          }),
        });

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({ detail: "Unknown error" }));
          throw new Error(`Python API error: ${errorData.detail || response.statusText}`);
        }

        const result = await response.json();
        return {
          alignedAtoms: result.aligned_atoms as Atom[],
          alignmentInfo: {
            method: result.alignment_info.method,
            rmsd: result.alignment_info.rmsd,
            rotationMatrix: result.alignment_info.rotation_matrix,
            translationVector: result.alignment_info.translation_vector,
            success: result.alignment_info.success,
            message: result.alignment_info.message,
          },
        };
      } catch (error) {
        // フォールバック: TypeScript実装
        console.warn("Python API unavailable, using fallback:", error);
        return fallbackAlignStructures(
          input.referenceAtoms, 
          input.targetAtoms,
          input.referenceIndices,
          input.targetIndices,
          input.alignmentMethod
        );
      }
    }),

  /**
   * スーパーセル作成
   * 単純な直交スーパーセル（nx × ny × nz）を作成
   */
  createSupercell: publicProcedure
    .input(z.object({
      atoms: z.array(AtomSchema),
      nx: z.number().min(1).max(3).default(2),
      ny: z.number().min(1).max(3).default(2), 
      nz: z.number().min(1).max(3).default(1)
    }))
    .output(z.array(AtomSchema))
    .mutation(async ({ input }) => {
      try {
        const response = await fetch(`${PYTHON_API_URL}/create-supercell`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            atoms: input.atoms,
            nx: input.nx,
            ny: input.ny,
            nz: input.nz,
          }),
        });

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({ detail: "Unknown error" }));
          throw new Error(`Python API error: ${errorData.detail || response.statusText}`);
        }

        const result = await response.json() as Atom[];
        return result;
      } catch (error) {
        // フォールバック: TypeScript実装
        console.warn("Python API unavailable, using fallback:", error);
        return fallbackCreateSupercell(input.atoms, input.nx, input.ny, input.nz);
      }
    }),
});

// フォールバック関数（既存TypeScriptロジック）
function fallbackParseXyz(text: string): Atom[] {
  const atoms: Atom[] = [];
  const XYZ_PATTERN = /^\s*(?<sym>[A-Za-z]{1,2})\s+(?<x>-?\d+\.\d+)\s+(?<y>-?\d+\.\d+)\s+(?<z>-?\d+\.\d+)(?:\s+(?<f1>\S+)\s+(?<f2>\S+)\s+(?<f3>\S+))?/;
  
  for (const line of text.trim().split('\n')) {
    const match = XYZ_PATTERN.exec(line);
    if (!match?.groups?.sym || !match.groups.x || !match.groups.y || !match.groups.z) continue;
    
    atoms.push({
      symbol: match.groups.sym,
      x: parseFloat(match.groups.x),
      y: parseFloat(match.groups.y), 
      z: parseFloat(match.groups.z),
      f1: match.groups.f1 ?? "",
      f2: match.groups.f2 ?? "",
      f3: match.groups.f3 ?? ""
    });
  }
  
  return atoms;
}

function fallbackConvertFormat(atoms: Atom[], format: string): { format: string; content: string } {
  if (format === "pdb") {
    const lines = ["HEADER    GENERATED BY QE-STUDIO"];
    
    for (let i = 0; i < atoms.length; i++) {
      const atom = atoms[i];
      if (atom) {
        const atomNameField = ` ${atom.symbol.trim().padEnd(3, ' ')}`.slice(0, 4);
        const elementField = atom.symbol.trim().padStart(2, ' ');
        
        const pdbLine = (
          `ATOM  ${(i + 1).toString().padStart(5, ' ')} ${atomNameField.padEnd(4, ' ')}` +
          ` MOL A   1    ` +
          `${atom.x.toFixed(3).padStart(8, ' ')}${atom.y.toFixed(3).padStart(8, ' ')}${atom.z.toFixed(3).padStart(8, ' ')}` +
          `${(1.00).toFixed(2).padStart(6, ' ')}${(0.00).toFixed(2).padStart(6, ' ')}      ` +
          `    ${elementField.padStart(2, ' ')}`
        );
        lines.push(pdbLine);
      }
    }
    
    lines.push("END");
    return { format: "pdb", content: lines.join('\n') };
  } else if (format === "xyz") {
    const lines = [atoms.length.toString(), "Generated by QE Studio"];
    
    for (const atom of atoms) {
      const xyzLine = `${atom.symbol} ${atom.x.toFixed(10)} ${atom.y.toFixed(10)} ${atom.z.toFixed(10)} ${atom.f1} ${atom.f2} ${atom.f3}`.trim();
      lines.push(xyzLine);
    }
    
    return { format: "xyz", content: lines.join('\n') };
  }
  
  throw new Error(`Unsupported format: ${format}`);
}

// フェーズ1: 座標シフト処理のフォールバック関数

function fallbackShiftAtoms(atoms: Atom[], selectedIndices: number[], dx: number, dy: number, dz: number): Atom[] {
  // 原子リストをコピー
  const shiftedAtoms = atoms.map(atom => ({ ...atom }));
  
  // 選択されたインデックスの原子のみシフト
  for (const idx of selectedIndices) {
    if (idx >= 0 && idx < shiftedAtoms.length) {
      const atom = shiftedAtoms[idx];
      if (atom) {
        atom.x += dx;
        atom.y += dy;
        atom.z += dz;
      }
    }
  }
  
  return shiftedAtoms;
}

function fallbackApplyGlobalShift(atoms: Atom[], shiftX: number, shiftY: number, shiftZ: number): Atom[] {
  // 全ての原子にシフトを適用（既存TypeScriptロジックと同じくマイナス符号）
  return atoms.map(atom => ({
    ...atom,
    x: atom.x - shiftX,
    y: atom.y - shiftY,
    z: atom.z - shiftZ,
  }));
}

function fallbackRevertShift(originalAtoms: Atom[]): Atom[] {
  // 単純にオリジナルの原子リストをコピーして返す
  return originalAtoms.map(atom => ({ ...atom }));
}

// フェーズ2: アライメント処理のフォールバック関数

function fallbackAlignStructures(
  referenceAtoms: Atom[], 
  targetAtoms: Atom[],
  referenceIndices: number[],
  targetIndices: number[],
  alignmentMethod: string
): { alignedAtoms: Atom[]; alignmentInfo: { method: string; success: boolean; message: string; rmsd?: number } } {
  
  if (!referenceIndices.length) {
    throw new Error("No reference atoms selected");
  }

  if (alignmentMethod === "translation") {
    // TypeScript互換の単純平行移動アライメント
    if (targetIndices.length !== 1) {
      throw new Error("Translation alignment requires exactly 1 target reference point");
    }
    
    const targetRefIdx = targetIndices[0];
    if (targetRefIdx === undefined) {
      throw new Error("Target reference index is undefined");
    }
    const refRefIdx = targetRefIdx; // TypeScriptと同じロジック
    
    // 境界チェック
    if (targetRefIdx >= targetAtoms.length || refRefIdx >= referenceAtoms.length) {
      throw new Error("Reference indices out of bounds");
    }
    
    // 平行移動ベクトル計算
    const targetRef = targetAtoms[targetRefIdx];
    const refRef = referenceAtoms[refRefIdx];
    
    if (!targetRef || !refRef) {
      throw new Error("Reference atoms not found");
    }
    
    const dx = targetRef.x - refRef.x;
    const dy = targetRef.y - refRef.y;
    const dz = targetRef.z - refRef.z;
    
    // 結果構造の作成（target_atomsをコピー）
    const resultAtoms = targetAtoms.map(atom => ({ ...atom }));
    
    // 選択された原子を平行移動してコピー
    for (const refIdx of referenceIndices) {
      if (refIdx < referenceAtoms.length && refIdx < resultAtoms.length) {
        const refAtom = referenceAtoms[refIdx];
        if (refAtom) {
          resultAtoms[refIdx] = {
            ...refAtom,
            x: refAtom.x + dx,
            y: refAtom.y + dy,
            z: refAtom.z + dz,
          };
        }
      }
    }
    
    return {
      alignedAtoms: resultAtoms,
      alignmentInfo: {
        method: "translation",
        success: true,
        message: "Translation alignment completed successfully (TypeScript fallback)"
      }
    };
  } 
  else if (alignmentMethod === "rmsd" || alignmentMethod === "kabsch") {
    // ASE使用不可時はフォールバックで平行移動
    if (targetIndices.length !== 1) {
      throw new Error("ASE not available, fallback to translation requires 1 target point");
    }
    
    // 単純な平行移動にフォールバック
    return fallbackAlignStructures(
      referenceAtoms, 
      targetAtoms,
      referenceIndices,
      targetIndices,
      "translation"
    );
  } 
  else {
    throw new Error(`Unknown alignment method: ${alignmentMethod}`);
  }
}

// スーパーセル作成のフォールバック関数
function fallbackCreateSupercell(atoms: Atom[], nx: number, ny: number, nz: number): Atom[] {
  if (!atoms.length) return [];
  
  // 分子のバウンディングボックスから格子サイズを推定
  const xCoords = atoms.map(atom => atom.x);
  const yCoords = atoms.map(atom => atom.y);
  const zCoords = atoms.map(atom => atom.z);
  
  const xSize = Math.max(...xCoords) - Math.min(...xCoords) + 2.0;
  const ySize = Math.max(...yCoords) - Math.min(...yCoords) + 2.0;
  const zSize = Math.max(...zCoords) - Math.min(...zCoords) + 2.0;
  
  const resultAtoms: Atom[] = [];
  
  // 単純な座標複製
  for (let iz = 0; iz < nz; iz++) {
    for (let iy = 0; iy < ny; iy++) {
      for (let ix = 0; ix < nx; ix++) {
        for (const atom of atoms) {
          resultAtoms.push({
            symbol: atom.symbol,
            x: atom.x + ix * xSize,
            y: atom.y + iy * ySize,
            z: atom.z + iz * zSize,
            f1: atom.f1,
            f2: atom.f2,
            f3: atom.f3
          });
        }
      }
    }
  }
  
  return resultAtoms;
}