import { AtomicCoordinateEditor } from '../_components/atomic-coordinate-editor';
import { HydrateClient } from '~/trpc/server';

export default function LegacyEditorPage() {
  return (
    <HydrateClient>
      <main className="min-h-screen bg-gray-100">
        <div className="flex items-center justify-between bg-white p-4 shadow-sm">
          <h1 className="text-xl font-bold">QE Studio</h1>
        </div>
        <AtomicCoordinateEditor />
      </main>
    </HydrateClient>
  );
}
