import { atomsToPdb } from '~/lib/atom-types';
import type { Atom } from '~/lib/atom-types';

export type BackgroundColor = 'white' | 'black';
export type RepresentationStyle = 'ball-and-stick' | 'cartoon' | 'wireframe';

export interface ViewerModel {
  id: string;
  name: string;
  pdb: string;
  color: string;
  opacity: number; // 0.0 - 1.0
  showLabel: boolean;
  visible: boolean;
  representation: RepresentationStyle;
}

interface ModelDefinition {
  id: string;
  name: string;
  color: string;
  atoms?: Atom[];
  pdb?: string;
  representation: RepresentationStyle;
  visible?: boolean;
  showLabel?: boolean;
  opacity?: number;
}

export interface ViewerDataset {
  id: string;
  name: string;
  description: string;
  models: ModelDefinition[];
}

const sampleAtomsA: Atom[] = [
  { symbol: 'C', x: 0.0, y: 0.0, z: 0.0, f1: '', f2: '', f3: '' },
  { symbol: 'O', x: 1.2, y: 0.0, z: 0.0, f1: '', f2: '', f3: '' },
  { symbol: 'H', x: -0.5, y: 0.866, z: 0.0, f1: '', f2: '', f3: '' },
];

const sampleAtomsB: Atom[] = [
  { symbol: 'N', x: 2.0, y: 0.0, z: 0.0, f1: '', f2: '', f3: '' },
  { symbol: 'C', x: 3.2, y: 0.0, z: 0.0, f1: '', f2: '', f3: '' },
  { symbol: 'H', x: 3.7, y: 0.866, z: 0.0, f1: '', f2: '', f3: '' },
];

const protein1crnPdb = `HEADER    PLANT PROTEIN                           07-JUL-73   1CRN              
TITLE     BETA-BARREL STRUCTURE OF CRAMBIN                                             
ATOM      1  N   THR A   1      11.104  13.207   8.678  1.00 14.44           N  
ATOM      2  CA  THR A   1      11.467  11.949   9.336  1.00 14.44           C  
ATOM      3  C   THR A   1      12.910  11.515   9.048  1.00 13.17           C  
ATOM      4  O   THR A   1      13.696  12.330   8.574  1.00 13.17           O  
ATOM      5  CB  THR A   1      10.535  10.868   8.737  1.00 16.07           C  
ATOM      6  OG1 THR A   1       9.167  11.329   8.820  1.00 20.31           O  
ATOM      7  CG2 THR A   1      10.938   9.549   9.419  1.00 15.32           C  
ATOM      8  N   PRO A   2      13.299  10.252   9.358  1.00 11.15           N  
ATOM      9  CA  PRO A   2      14.658   9.779   9.116  1.00 10.54           C  
ATOM     10  C   PRO A   2      15.330  10.497   7.926  1.00 10.08           C  
ATOM     11  O   PRO A   2      16.531  10.382   7.742  1.00 10.74           O  
ATOM     12  CB  PRO A   2      14.516   8.256   8.907  1.00 10.62           C  
ATOM     13  CG  PRO A   2      13.018   7.990   9.016  1.00 11.55           C  
ATOM     14  CD  PRO A   2      12.457   9.305   9.589  1.00 12.44           C  
TER                                                                            
END                                                                             
`;

const dimerPeptidePdb = `HEADER    MODEL PEPTIDE                                      
ATOM      1  N   ALA A   1      -2.000   0.000   0.000  1.00 20.00           N  
ATOM      2  CA  ALA A   1      -0.632   0.000   0.000  1.00 20.00           C  
ATOM      3  C   ALA A   1       0.000   1.326   0.500  1.00 20.00           C  
ATOM      4  O   ALA A   1      -0.500   2.412   0.100  1.00 20.00           O  
ATOM      5  CB  ALA A   1      -0.100  -1.326   0.500  1.00 20.00           C  
ATOM      6  N   GLY B   2       1.257   1.268   1.291  1.00 20.00           N  
ATOM      7  CA  GLY B   2       2.020   2.423   1.873  1.00 20.00           C  
ATOM      8  C   GLY B   2       1.534   2.663   3.313  1.00 20.00           C  
ATOM      9  O   GLY B   2       1.813   3.712   3.881  1.00 20.00           O  
TER                                                                            
END                                                                             
`;

const FRAGMENT_DATASET_ID = 'fragments';

export const DATASETS: ViewerDataset[] = [
  {
    id: FRAGMENT_DATASET_ID,
    name: '小分子フラグメント (A/B)',
    description: 'AtomicCoordinateEditor のサンプル原子から生成した 2 分子。',
    models: [
      {
        id: 'A',
        name: 'Fragment A',
        color: '#38bdf8',
        atoms: sampleAtomsA,
        representation: 'ball-and-stick',
        visible: true,
      },
      {
        id: 'B',
        name: 'Fragment B',
        color: '#f97316',
        atoms: sampleAtomsB,
        representation: 'cartoon',
        opacity: 0.9,
        visible: true,
      },
    ],
  },
  {
    id: 'protein-1crn',
    name: 'タンパク質 (1CRN)',
    description: 'PDB ID 1CRN の一部。Cartoon 表現などの比較に使用。',
    models: [
      {
        id: '1CRN',
        name: 'Crambin (1CRN)',
        color: '#22c55e',
        pdb: protein1crnPdb,
        representation: 'cartoon',
        visible: true,
        showLabel: true,
      },
    ],
  },
  {
    id: 'dual-peptide',
    name: 'ペプチド二量体',
    description: '簡易な二量体ペプチドを異なる表示モードで比較。',
    models: [
      {
        id: 'ChainA',
        name: 'Peptide Chain A',
        color: '#a855f7',
        pdb: dimerPeptidePdb,
        representation: 'ball-and-stick',
        visible: true,
      },
      {
        id: 'ChainB',
        name: 'Peptide Chain B',
        color: '#f43f5e',
        pdb: dimerPeptidePdb,
        representation: 'wireframe',
        opacity: 0.6,
        visible: false,
      },
    ],
  },
];

export const DEFAULT_DATASET_ID = FRAGMENT_DATASET_ID;

function resolvePdb(definition: ModelDefinition): string {
  if (definition.pdb) return definition.pdb;
  if (definition.atoms) return atomsToPdb(definition.atoms);
  return '';
}

export function createModelsFromDataset(datasetId: string, datasets: ViewerDataset[] = DATASETS): ViewerModel[] {
  const datasetList = datasets.length > 0 ? datasets : DATASETS;
  const dataset = datasetList.find((entry) => entry.id === datasetId) ?? datasetList[0] ?? DATASETS[0];

  if (!dataset) {
    return [];
  }

  return dataset.models.map((definition, index) => ({
    id: definition.id,
    name: definition.name,
    color: definition.color,
    pdb: resolvePdb(definition),
    representation: definition.representation,
    opacity: definition.opacity ?? 1,
    showLabel: definition.showLabel ?? false,
    visible: definition.visible ?? index === 0,
  }));
}

export function createInitialModels(): ViewerModel[] {
  return createModelsFromDataset(DEFAULT_DATASET_ID);
}

export const DEFAULT_BACKGROUND: BackgroundColor = 'white';
