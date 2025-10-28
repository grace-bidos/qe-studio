import { MainDashboard } from "./_components/main-dashboard";
import { HydrateClient } from "~/trpc/server";

export default function Home() {
  return (
    <HydrateClient>
      <MainDashboard />
    </HydrateClient>
  );
}
