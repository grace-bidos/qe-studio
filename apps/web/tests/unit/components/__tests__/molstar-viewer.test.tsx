import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MolstarViewer } from '../molstar-viewer'

// Mock the molstar imports
vi.mock('molstar/lib/mol-plugin/spec', () => ({
  DefaultPluginSpec: vi.fn(() => ({}))
}))

vi.mock('molstar/lib/mol-plugin-ui/index', () => ({
  createPluginUI: vi.fn(() => ({
    builders: {
      data: {
        download: vi.fn(() => Promise.resolve({}))
      },
      structure: {
        parseTrajectory: vi.fn(() => Promise.resolve({})),
        hierarchy: {
          applyPreset: vi.fn(() => Promise.resolve())
        }
      }
    },
    dispose: vi.fn()
  }))
}))

vi.mock('molstar/build/viewer/molstar.css', () => ({}))

describe('MolstarViewer', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('should render the Molstar viewer container', () => {
    render(<MolstarViewer />)
    
    expect(screen.getByText('Molstar Viewer (Direct Implementation)')).toBeInTheDocument()
  })

  it('should render with correct dimensions', () => {
    const { container } = render(<MolstarViewer />)
    
    const viewerDiv = container.querySelector('div[style*="width: 600px"]')
    expect(viewerDiv).toBeInTheDocument()
    expect(viewerDiv).toHaveStyle({
      width: '600px',
      height: '400px',
      position: 'relative'
    })
  })

  it('should have proper container styling', () => {
    const { container } = render(<MolstarViewer />)
    
    const outerContainer = container.querySelector('.border.rounded-lg.overflow-hidden.shadow-lg')
    expect(outerContainer).toBeInTheDocument()
  })
})