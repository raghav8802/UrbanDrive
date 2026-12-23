import { getDb, getSettings } from "@urban/db";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Rental terms" };

/** Written in admin settings: a blank line starts a new section, whose first line is the heading. */
export default async function Terms() {
  const { terms } = await getSettings(await getDb());
  return (
    <div className="wrap narrow page prose">
      <h1>Rental terms</h1>
      {terms.split(/\r?\n\s*\r?\n/).map((block, i) => {
        const [head, ...rest] = block.split(/\r?\n/);
        return rest.length ? <section key={i}><h2>{head}</h2><p>{rest.join("\n")}</p></section> : <p key={i}>{head}</p>;
      })}
    </div>
  );
}
