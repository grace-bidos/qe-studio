import Link from "next/link";

import { LatestPost } from "~/app/_components/post";
import { MolecularViewer } from "~/app/_components/molecular-viewer";
import { MolstarViewer } from "~/app/_components/molstar-viewer";
import { MolstarViewerV2 } from "~/app/_components/molstar-viewer-v2";
import { AtomicCoordinateEditor } from "~/app/_components/atomic-coordinate-editor";
import { auth } from "~/server/auth";
import { api, HydrateClient } from "~/trpc/server";

export default async function Home() {
  const hello = await api.post.hello({ text: "from tRPC" });
  const session = await auth();

  if (session?.user) {
    void api.post.getLatest.prefetch();
  }

  return (
    <HydrateClient>
      <main className="min-h-screen bg-gray-100">
        {/* Atomic Coordinate Editor - Main Feature */}
        <AtomicCoordinateEditor />
        
        {/* Legacy/Demo Section */}
        <div className="bg-gradient-to-b from-[#2e026d] to-[#15162c] text-white py-16">
          <div className="container mx-auto px-4 flex flex-col items-center justify-center gap-12">
            <h1 className="text-4xl font-extrabold tracking-tight">
              3D分子<span className="text-[hsl(280,100%,70%)]">ビューワー</span>開発版
            </h1>
            <div className="flex justify-center">
              <MolecularViewer width={600} height={400} />
            </div>
            <div className="mt-8">
              <h2 className="text-2xl font-bold mb-4">実験的実装</h2>
              <div className="space-y-6">
                <div>
                  <h3 className="text-lg font-semibold mb-2 text-yellow-300">3Dmol.js実装</h3>
                  <MolecularViewer width={500} height={300} />
                </div>
                <div>
                  <h3 className="text-lg font-semibold mb-2 text-green-300">Molstar実装</h3>
                  <MolstarViewer />
                </div>
              </div>
            </div>
            
            <div className="flex flex-col items-center gap-2">
              <p className="text-xl text-white">
                {hello ? hello.greeting : "Loading tRPC query..."}
              </p>

              <div className="flex flex-col items-center justify-center gap-4">
                <p className="text-center text-lg text-white">
                  {session && <span>Logged in as {session.user?.name}</span>}
                </p>
                <Link
                  href={session ? "/api/auth/signout" : "/api/auth/signin"}
                  className="rounded-full bg-white/10 px-6 py-2 font-semibold no-underline transition hover:bg-white/20"
                >
                  {session ? "Sign out" : "Sign in"}
                </Link>
              </div>
            </div>

            {session?.user && <LatestPost />}
          </div>
        </div>
      </main>
    </HydrateClient>
  );
}
