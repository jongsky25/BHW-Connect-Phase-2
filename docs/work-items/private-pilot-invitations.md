# Private pilot invitations

The existing [inbox](https://bhw-connect-phase-2.vercel.app/notifications)
renders the recipient's preferred language and opens the supplied training
link. No new sender endpoint, app permissions, feature changes or automatic
delivery. The schema change requires a private recipient and one round ID.
The partial unique index prevents a second invitation to that person for
the same round. Do not include a roster in source control or migrations.

## Release and recovery

Base `ce19f329`. Check the disposable database privacy test, bilingual
notification component tests and full migration replay in CI. Apply
`20261223131100_private_pilot_invitations.sql` once at merge. Verify the
production deployment and constraints before separate, approved delivery.

Use a single transaction with the approved roster, current eligibility
and enabled inbox checks. Verify totals per role, destinations and no
broadcast rows. If the transaction result is uncertain, check the existing
round before retrying. Never allocate a new round ID to retry delivery.
A saved inbox item does not prove a recipient read or accepted it.

To halt delivery, stop the operation. The previous app can still render
these rows. Leave the additive schema in place while any invitations exist.
If a link needs correction, scope the reviewed repair to the affected
round and recipients. Do not resend or reset anyone's read state.
