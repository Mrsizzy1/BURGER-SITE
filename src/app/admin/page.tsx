import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AdminDashboard } from "@/components/AdminDashboard";
import { getAdminSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Administration", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const session = await getAdminSession();
  if (!session) redirect("/admin/login");
  const user = await prisma.user.findFirst({
    where: { id: session.userId, role: { in: ["ADMIN", "STAFF"] } },
    select: { name: true },
  });
  if (!user) redirect("/admin/login");
  return <AdminDashboard userName={user.name} />;
}
