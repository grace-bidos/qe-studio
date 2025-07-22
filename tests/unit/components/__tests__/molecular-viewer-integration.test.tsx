import { describe, it, expect, beforeEach } from 'vitest'
import { render, waitFor } from '@testing-library/react'
import { MolecularViewer } from '../molecular-viewer'

// Mock 3dmol with spy functions
const mockViewer = {
  addModel: vi.fn(),
  setStyle: vi.fn(),
  zoomTo: vi.fn(),
  render: vi.fn(),
}

const mockCreateViewer = vi.fn(() => mockViewer)

vi.mock('3dmol', () => ({
  createViewer: mockCreateViewer,
}))

describe('MolecularViewer Integration', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('should initialize 3Dmol viewer on mount', async () => {
    render(<MolecularViewer />)
    
    await waitFor(() => {
      expect(mockCreateViewer).toHaveBeenCalledWith(
        expect.any(HTMLElement),
        expect.objectContaining({
          backgroundColor: 'white',
        })
      )
    })
  })

  it('should load sample molecule when no pdbData provided', async () => {
    render(<MolecularViewer />)
    
    await waitFor(() => {
      expect(mockViewer.addModel).toHaveBeenCalledWith(
        expect.stringContaining('HEADER    SAMPLE MOLECULE'),
        'pdb'
      )
    })
  })

  it('should load custom PDB data when provided', async () => {
    const customPDB = 'HEADER    CUSTOM MOLECULE\nATOM      1  CA  ALA A   1      10.000  10.000  10.000  1.00 10.00           C\nEND'
    
    render(<MolecularViewer pdbData={customPDB} />)
    
    await waitFor(() => {
      expect(mockViewer.addModel).toHaveBeenCalledWith(customPDB, 'pdb')
    })
  })

  it('should apply cartoon style with spectrum coloring', async () => {
    render(<MolecularViewer />)
    
    await waitFor(() => {
      expect(mockViewer.setStyle).toHaveBeenCalledWith(
        {},
        { cartoon: { color: 'spectrum' } }
      )
    })
  })

  it('should zoom and render the molecule', async () => {
    render(<MolecularViewer />)
    
    await waitFor(() => {
      expect(mockViewer.zoomTo).toHaveBeenCalled()
      expect(mockViewer.render).toHaveBeenCalled()
    })
  })

  it('should handle viewer initialization error gracefully', async () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    mockCreateViewer.mockImplementationOnce(() => {
      throw new Error('Failed to create viewer')
    })
    
    render(<MolecularViewer />)
    
    await waitFor(() => {
      expect(consoleSpy).toHaveBeenCalledWith(
        'Failed to initialize 3Dmol viewer:',
        expect.any(Error)
      )
    })
    
    consoleSpy.mockRestore()
  })
})