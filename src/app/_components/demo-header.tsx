'use client'

import { useRouter } from 'next/navigation'

export function DemoHeader() {
  const router = useRouter()

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/demo-logout', {
        method: 'POST',
      })
      router.push('/login')
    } catch (error) {
      console.error('Logout error:', error)
    }
  }

  return (
    <div className="absolute top-4 right-4">
      <button
        onClick={handleLogout}
        className="text-sm bg-red-600 text-white px-4 py-2 rounded hover:bg-red-700 transition-colors"
      >
        ログアウト
      </button>
    </div>
  )
}