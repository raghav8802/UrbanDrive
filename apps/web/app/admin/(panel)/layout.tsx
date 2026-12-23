import type { Metadata } from "next";
import type { ReactNode } from "react";
import { ActionButton, AdminNav } from "@/components/admin-client";
import { logout } from "@/lib/admin-actions";
import { requireAdmin } from "@/lib/auth";

export const metadata: Metadata = { title: "Admin", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: ReactNode }) {
  await requireAdmin();
  return (
    <div className="admin">
      <header className="admin-header">
        <div className="wrap">
          <AdminNav />
          <a className="link" href="/" target="_blank">View website</a>
          <ActionButton className="link" action={logout}>Sign out</ActionButton>
        </div>
      </header>
      <main className="wrap page">{children}</main>
    </div>
  );
}
