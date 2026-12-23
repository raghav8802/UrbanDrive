import { formatPhone } from "@urban/core";
import { getDb, getSettings } from "@urban/db";
import { ActionForm, Field } from "@/components/form";
import { saveSettings } from "@/lib/admin-actions";
import { requireAdmin } from "@/lib/auth";

export default async function SettingsPage() {
  await requireAdmin();
  const s = await getSettings(await getDb());
  return (
    <>
      <h1>Settings</h1>
      <div className="panel">
        <ActionForm action={saveSettings} submit="Save settings" className="grid-form">
          <Field name="phone" label="Phone" hint="Leave empty to hide the call buttons"><input name="phone" type="tel" defaultValue={formatPhone(s.phone)} /></Field>
          <Field name="whatsapp" label="WhatsApp" hint="Leave empty to hide the WhatsApp buttons"><input name="whatsapp" type="tel" defaultValue={formatPhone(s.whatsapp)} /></Field>
          <Field name="email" label="Email (optional)"><input name="email" type="email" defaultValue={s.email} /></Field>
          <Field name="hours" label="Opening hours"><input name="hours" defaultValue={s.hours} /></Field>
          <Field name="address" label="Address" wide><textarea name="address" rows={2} defaultValue={s.address} /></Field>
          <Field name="terms" label="Rental terms" hint="Leave a blank line between sections. The first line of each section is its heading." wide><textarea name="terms" rows={22} defaultValue={s.terms} /></Field>
        </ActionForm>
      </div>
    </>
  );
}
