import Link from "next/link";
import { cookies } from "next/headers";

import { HydrateClient } from "~/trpc/server";
import { auth } from "~/server/auth";
import { DemoHeader } from "~/app/_components/demo-header";
import { SupercellWorkspace } from "~/app/_components/supercell-workspace";

export default async function SupercellBuilderPage() {
  const session = await auth();
  const cookieStore = await cookies();
  const demoSession = cookieStore.get("demo-session");
  const isDemo = demoSession?.value === process.env.DEMO_SESSION_TOKEN;

  return (
    <HydrateClient>
      <main className="min-h-screen bg-gray-100">
        <div className="flex items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 py-3 shadow-sm">
          <div className="flex flex-col">
            <span className="text-sm text-slate-500">QE Studio</span>
            <h1 className="text-xl font-bold text-slate-900">Supercell Builder</h1>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="rounded border border-slate-300 px-3 py-1 text-sm text-slate-600 hover:bg-slate-100"
            >
              原子座標エディタへ戻る
            </Link>
            {session ? (
              <form action="/api/auth/signout" method="post">
                <button className="text-sm text-red-600 hover:text-red-700">ログアウト</button>
              </form>
            ) : (
              isDemo && <DemoHeader />
            )}
          </div>
        </div>

        <SupercellWorkspace />
      </main>
    </HydrateClient>
  );
}
