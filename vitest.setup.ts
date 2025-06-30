import '@testing-library/jest-dom'

// Mock 3dmol for testing
vi.mock('3dmol', () => ({
  createViewer: vi.fn(() => ({
    addModel: vi.fn(),
    setStyle: vi.fn(),
    zoomTo: vi.fn(),
    render: vi.fn(),
  })),
}))