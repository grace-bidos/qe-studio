import { auth } from "~/server/auth";
import { redirect } from "next/navigation";
import AdminPageClient from "./client";

export default async function AdminPage() {
  const session = await auth();
  
  if (!session) {
    redirect("/auth/signin");
  }
  
  if (!session.user.isAdmin) {
    redirect("/");
  }

  return <AdminPageClient />;
}