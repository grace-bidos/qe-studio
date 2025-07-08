import { AtomicCoordinateEditor } from "~/app/_components/atomic-coordinate-editor";
import { HydrateClient } from "~/trpc/server";

export default async function Home() {
  return (
    <HydrateClient>
      <main className="min-h-screen bg-gray-100">
        {/* Atomic Coordinate Editor - Main Feature */}
        <AtomicCoordinateEditor />
      </main>
    </HydrateClient>
  );
}
