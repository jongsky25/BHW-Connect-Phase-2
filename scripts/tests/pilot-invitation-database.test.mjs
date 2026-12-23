// @vitest-environment node
import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { expect, it } from "vitest";

const migration = name => readFileSync(`supabase/migrations/${name}.sql`, "utf8");

it("keeps pilot invitations private and unique per recipient and round", async () => {
  const db = new PGlite();
  try {
    const schema = migration("20260802000000_inc16_notifications").split("alter table public.users")[0];
    await db.exec(`
      create role authenticated;
      create table public.users(id uuid primary key);
      create table public.org_units(id uuid primary key);
      create function public.current_app_user() returns public.users language sql stable as $$
        select u from public.users u where u.id::text = current_setting('test.actor')
      $$;
      create function public.current_org_path() returns text language sql as $$ select '1.' $$;
      create function public.org_unit_path(uuid) returns text language sql as $$ select '1.' $$;
      ${schema}
      grant select on public.notifications, public.users to authenticated;
    `);
    const [first, second, org, round] = Array.from({ length: 4 }, () => randomUUID());
    await db.query("insert into public.users values ($1), ($2)", [first, second]);
    await db.query("insert into public.org_units values ($1)", [org]);
    await db.exec(migration("20261223131100_private_pilot_invitations"));
    const invite = (user, batch, scope = null) => db.query(`
      insert into public.notifications
        (notification_type, subject_type, recipient_user_id, subject_id, org_unit_id, title_fil, title_en)
      values ('pilot.invitation', 'pilot_invitation', $1, $2, $3, 'Paanyaya', 'Invitation')
    `, [user, batch, scope]);
    await invite(first, round);
    await expect(invite(first, round)).rejects.toMatchObject({ code: "23505" });
    await expect(invite(null, round, org)).rejects.toMatchObject({ code: "23514" });
    await expect(invite(first, null)).rejects.toMatchObject({ code: "23514" });
    await invite(second, round);
    await invite(first, randomUUID());
    await db.exec("set role authenticated");
    await db.query("select set_config('test.actor', $1, false)", [second]);
    expect((await db.query("select recipient_user_id from public.notifications")).rows)
      .toEqual([{ recipient_user_id: second }]);
    await expect(invite(second, randomUUID())).rejects.toMatchObject({ code: "42501" });
  } finally {
    await db.close();
  }
});
