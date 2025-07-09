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

  // If demo auth is present, show demo version
  if (!session && isDemo) {
    return (
      <HydrateClient>
        <main className="min-h-screen bg-gray-100">
          <DemoHeader />
          <AtomicCoordinateEditor />
        </main>
      </HydrateClient>
    );
  }

  return (
    <HydrateClient>
      <main className="min-h-screen bg-gray-100">
        <div className="flex justify-between items-center p-4 bg-white shadow-sm">
          <h1 className="text-xl font-bold">QE Studio</h1>
          <div className="flex items-center space-x-4">
            {session && (
              <>
                <span className="text-sm text-gray-600">
                  {session.user?.name || session.user?.email}
                </span>
                <form action="/api/auth/signout" method="post">
                  <button className="text-sm text-red-600 hover:text-red-700">
                    ログアウト
                  </button>
                </form>
              </>
            )}
            {isDemo && <DemoHeader />}
          </div>
        </div>
        {/* Atomic Coordinate Editor - Main Feature */}
        <AtomicCoordinateEditor />
      </main>
    </HydrateClient>
  );
}
