export type MolstarColorTheme = 'uniform' | 'chain-id' | 'hydrophobicity';

export type MiewModeOverride = 'default' | 'ball-and-stick' | 'cartoon' | 'wireframe';

export interface ViewerMetrics {
  loadTimeMs: number;
  modelCount: number;
  datasetId?: string;
  timestamp: number;
}
