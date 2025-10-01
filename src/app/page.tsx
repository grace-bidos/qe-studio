import Link from "next/link";

import { AtomicCoordinateEditor } from "~/app/_components/atomic-coordinate-editor";
import { HydrateClient } from "~/trpc/server";
import { auth } from "~/server/auth";
import { DemoHeader } from "~/app/_components/demo-header";
import { cookies } from "next/headers";

export default async function Home() {
  const session = await auth();
  const cookieStore = await cookies();
  const demoSession = cookieStore.get('demo-session');
  const isDemo = demoSession?.value === process.env.DEMO_SESSION_TOKEN;

  const Header = (
    <div className="relative flex items-center justify-between border-b border-gray-200 bg-white px-4 py-3 shadow-sm">
      <div>
        <h1 className="text-xl font-bold text-gray-900">QE Studio</h1>
        <p className="text-xs text-gray-500">Atomic Coordinate Editor</p>
      </div>
      <div className="flex items-center space-x-3">
        <Link
          href="/supercell-builder"
          className="rounded border border-gray-300 px-3 py-1 text-sm text-gray-700 transition-colors hover:bg-gray-100"
        >
          Supercell Builder
        </Link>
        {session ? (
          <>
            <span className="text-sm text-gray-600">
              {session.user?.name || session.user?.email}
            </span>
            <form action="/api/auth/signout" method="post">
              <button className="text-sm text-red-600 transition-colors hover:text-red-700">
                ログアウト
              </button>
            </form>
          </>
        ) : (
          isDemo && <DemoHeader />
        )}
      </div>
    </div>
  );

  // If demo auth is present, show demo version
  if (!session && isDemo) {
    return (
      <HydrateClient>
        <main className="min-h-screen bg-gray-100">
          {Header}
          <AtomicCoordinateEditor />
        </main>
      </HydrateClient>
    );
  }

  return (
    <HydrateClient>
      <main className="min-h-screen bg-gray-100">
        {Header}
        {/* Atomic Coordinate Editor - Main Feature */}
        <AtomicCoordinateEditor />
      </main>
    </HydrateClient>
  );
}
