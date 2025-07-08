import { AtomicCoordinateEditor } from "~/app/_components/atomic-coordinate-editor";
import { HydrateClient } from "~/trpc/server";
import { auth } from "~/server/auth";
import { redirect } from "next/navigation";

export default async function Home() {
  const session = await auth();
  
  if (!session) {
    redirect("/auth/signin");
  }

  return (
    <HydrateClient>
      <main className="min-h-screen bg-gray-100">
        <div className="flex justify-between items-center p-4 bg-white shadow-sm">
          <h1 className="text-xl font-bold">QE Studio</h1>
          <div className="flex items-center space-x-4">
            <span className="text-sm text-gray-600">
              {session.user?.name || session.user?.email}
            </span>
            <form action="/api/auth/signout" method="post">
              <button className="text-sm text-red-600 hover:text-red-700">
                ログアウト
              </button>
            </form>
          </div>
        </div>
        {/* Atomic Coordinate Editor - Main Feature */}
        <AtomicCoordinateEditor />
      </main>
    </HydrateClient>
  );
}
