import { describe, it, expect, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MolecularViewer } from '../molecular-viewer'

// Mock the dynamic import
vi.mock('3dmol', () => ({
  createViewer: vi.fn(() => ({
    addModel: vi.fn(),
    setStyle: vi.fn(),
    zoomTo: vi.fn(),
    render: vi.fn(),
  })),
}))

describe('MolecularViewer', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('should render the molecular viewer container', () => {
    render(<MolecularViewer />)
    
    expect(screen.getByText('3Dmol.js Molecular Viewer')).toBeInTheDocument()
  })

  it('should render with default dimensions', () => {
    const { container } = render(<MolecularViewer />)
    
    const viewerDiv = container.querySelector('div[style*="width: 500px"]')
    expect(viewerDiv).toBeInTheDocument()
    expect(viewerDiv).toHaveStyle({
      width: '500px',
      height: '400px'
    })
  })

  it('should render with custom dimensions', () => {
    const { container } = render(<MolecularViewer width={800} height={600} />)
    
    const viewerDiv = container.querySelector('div[style*="width: 800px"]')
    expect(viewerDiv).toBeInTheDocument()
    expect(viewerDiv).toHaveStyle({
      width: '800px',
      height: '600px'
    })
  })

  it('should have proper container styling', () => {
    const { container } = render(<MolecularViewer />)
    
    const outerContainer = container.querySelector('.border.rounded-lg.overflow-hidden.shadow-lg')
    expect(outerContainer).toBeInTheDocument()
  })

  it('should render the footer with library name', () => {
    render(<MolecularViewer />)
    
    const footer = screen.getByText('3Dmol.js Molecular Viewer')
    expect(footer).toHaveClass('p-2', 'bg-gray-50', 'text-sm', 'text-gray-600')
  })
})