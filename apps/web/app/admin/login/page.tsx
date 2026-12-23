import { isDatabaseConfigured } from "@urban/db";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ActionForm, Field } from "@/components/form";
import { SetupNeeded } from "@/components/setup-needed";
import { login } from "@/lib/admin-actions";
import { isAdmin, isAdminConfigured } from "@/lib/auth";

export const metadata: Metadata = { title: "Admin sign in", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function Login() {
  if (!isDatabaseConfigured()) return <SetupNeeded />;
  if (await isAdmin()) redirect("/admin");
  return (
    <main className="wrap narrow page">
      <p className="plate">URBAN DRIVE</p>
      <h1 style={{ marginTop: "2rem" }}>Admin sign in</h1>
      {isAdminConfigured() ? (
        <ActionForm action={login} submit="Sign in" busy="Signing in…" className="grid-form single">
          <Field name="password" label="Password"><input name="password" type="password" autoComplete="current-password" /></Field>
        </ActionForm>
      ) : (
        <p className="notice wait">Set an ADMIN_PASSWORD of at least 8 characters in the project’s environment variables, then redeploy.</p>
      )}
    </main>
  );
}
