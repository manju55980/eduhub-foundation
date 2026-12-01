# Course completion webhook

Specifies the signed inbound webhook that writes one HubSpot contact for a completed enrollment. The certificate email stays on `student-email`. The certificate row and the in-app notices stay in `student-certificates-and-notifications.md`. `resend-webhook` stays the mail-delivery path and does not write this contact.

This feature adds the Edge Function `completion-webhook`. It adds no table and no column. `supabase/migrations/20261201120000_completion_crm_events.sql` allows `email_events.kind` of `completion` and grants the service role the update and delete that claim uses. That migration is not applied. Do not apply it until that is asked for. Do not deploy the function until the migration is applied.

## Who calls it

The browser still calls `student-email` with `{ action: "completion", courseId }` after the learning view sees enrollment `status` `completed`. The route stays as it is. The browser does not call `completion-webhook` and does not receive `COMPLETION_WEBHOOK_SECRET`.

When that enrollment `status` is `completed`, `student-email` sends the certificate email, then signs `{ "enrollmentId" }` and POSTs it to `{SUPABASE_URL}/functions/v1/completion-webhook`. When the status is not `completed`, it does not call the webhook. The contact upsert for that unfinished call stays as it is.

`verify_jwt` is false. The Svix signature is the check. The function reads the enrollment with the service role and writes `email_events` with the service role. It does not use the caller’s JWT.

## Signature

The headers are `svix-id`, `svix-timestamp`, and `svix-signature`. The secret is `COMPLETION_WEBHOOK_SECRET`, in the same `whsec_` form as `RESEND_WEBHOOK_SECRET`. The signed value is `{id}.{timestamp}.{payload}`. The window is five minutes, the same window as `resend-webhook`.

A missing secret returns 500 and “Email is not configured.” A bad signature returns 400 and “The webhook signature was not valid.” Neither call reads the enrollment or calls HubSpot.

The sender’s `svix-id` is `completion:{enrollmentId}`. Each try signs the same body. A 200 stops the tries, including a 200 that stored nothing because the row already exists. A status below 500, other than 200, is not tried again. A network error or a 500 is tried again.

## One CRM record

The body is `{ "enrollmentId": "<uuid>" }`. Any other shape returns 200 and `{ "ok": true, "stored": false }` and does not call HubSpot.

The function loads that enrollment. It continues only when `status` is `completed` and `profiles.email` is non-blank. It reads `profiles.full_name` for the contact name. It does not read `profiles.phone`. An enrollment that is missing or not `completed`, or a blank email, returns 200 and stores nothing.

The event key is `completion:{enrollmentId}`. The first delivery inserts one `email_events` row:

| Column              | Value                                                            |
| ------------------- | ---------------------------------------------------------------- |
| `event_key`         | `completion:{enrollmentId}`                                      |
| `student_id`        | The enrollment’s student                                         |
| `kind`              | `completion`                                                     |
| `status`            | `pending`, then `sent` after HubSpot accepts the contact         |
| `provider_email_id` | The HubSpot contact id, or `customer` when the response has none |

The insert uses `on conflict (event_key) do nothing`. A second delivery finds that row and does not call HubSpot.

The HubSpot call is the existing contact upsert, `https://api.hubapi.com/crm/objects/2026-09/contacts/batch/upsert`, with `HUBSPOT_ACCESS_TOKEN`. The properties are `email`, `firstname`, `lastname`, and `lifecyclestage` `customer`. `lifecyclestage` is a standard HubSpot property. The course title is not sent. A custom property is not created. The contact is one row per email. The event row is what stops a second write for the same enrollment.

HubSpot is tried three times on that delivery. The brief does not give this count. Three is the count used here. If all three fail, the pending row is deleted and the function returns 500 with “The request could not be completed.” The sender then tries the signed POST again, up to three times, and can claim the key on a later try. If HubSpot accepts the contact and the status update fails, the pending row stays so the next delivery still does not call HubSpot.

A missing HubSpot token returns 500 and “Email is not configured.” and does not insert a claim. A missing service-role client does the same after a valid signature.

Authenticated users still cannot insert a `completion` row. Their insert policy allows `kind` `outbound` only. The service role bypasses that policy. The check constraint allows the new kind.

## Out of scope

- Replacing `resend-webhook` or the certificate email.
- A HubSpot deal, note, or custom property.
- Applying the migration or deploying the function.
- The Decision Log, the `assessment-4` tag, and the demo script.

## Acceptance criteria

- A changed body, a stale timestamp, or a missing secret does not call HubSpot.
- A completed enrollment writes one HubSpot contact with lifecycle `customer`.
- A second delivery of that enrollment does not call HubSpot.
- A failed HubSpot call is tried three times, and the pending row is removed when all three fail.
- An enrollment that is not `completed` does not call the webhook from `student-email`, and the webhook does not write a contact for it.
- The certificate email still sends once for a completed enrollment.
