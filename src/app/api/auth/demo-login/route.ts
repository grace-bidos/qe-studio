import { NextRequest, NextResponse } from 'next/server'
import { cookies } from 'next/headers'

export async function POST(request: NextRequest) {
  const body = await request.json()
  const { password } = body

  if (!password) {
    return NextResponse.json(
      { error: 'パスワードが必要です' },
      { status: 400 }
    )
  }

  const demoPassword = process.env.DEMO_PASSWORD
  const sessionToken = process.env.DEMO_SESSION_TOKEN

  if (!demoPassword || !sessionToken) {
    console.error('Demo authentication environment variables not set')
    return NextResponse.json(
      { error: 'サーバー設定エラー' },
      { status: 500 }
    )
  }

  if (password === demoPassword) {
    // Set session cookie
    const cookieStore = await cookies()
    cookieStore.set('demo-session', sessionToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 7, // 7 days
      path: '/',
    })

    return NextResponse.json({ success: true })
  } else {
    return NextResponse.json(
      { error: 'パスワードが正しくありません' },
      { status: 401 }
    )
  }
}