# Design note: attendance from "Culture" → automatic member points

Status: design only. No live integration yet; nothing here is built into the console.

## Goal
When the club's register system (Culture) records that a member attended a class, the console awards that member points automatically, once, with no coach typing.

## Shape of the flow
1. **Import** – a small server-side job (Supabase Edge Function on a schedule, or a webhook if Culture offers one) fetches new attendance rows from Culture. Keys and tokens stay server-side, never in the app.
2. **Match** – each Culture attendance is matched to a console member through a mapping table (`culture_member_id` ↔ `member_id`). Unmatched rows go to a review list for a coach/admin, never guessed.
3. **Record** – the row is stored as an `attendance` event, then points are written to a `points_ledger`.
4. **Show** – coaches see totals and history; members/parents (later) see their own only.

## Tables (proposed, all with row-level security)
- `members` – id, display name (first name / nickname only), belt, date of birth held as age band only, guardian link.
- `culture_links` – member_id, culture_member_id (unique), linked_by, linked_at.
- `attendance_events` – id, member_id, session_id, session_date, source (`culture` | `manual`), source_ref, created_at. **Unique (source, source_ref)** so a re-import can never double count.
- `points_rules` – event_type, points, optional cap per week/month (e.g. attendance 10, streak bonus 5 after 4 in a row, grading pass 50). Editable by admins, versioned by date.
- `points_ledger` – id, member_id, delta, reason, event_id (nullable), rule_id, created_at. Append-only; a correction is a new negative row. Totals are a sum or a view.

## Rules to settle with the club
- Points per class, any caps, streak or milestone bonuses, whether late/trial/guest attendance counts.
- Whether coach awards (effort, behaviour) sit in the same ledger as `manual` events (recommended: yes, with the awarding coach recorded).

## Safeguards
- **Idempotent**: unique source reference plus a stored import cursor.
- **Auditable**: ledger is append-only; every row says why and from which event.
- **Privacy / children**: store the minimum (first name or nickname, age band). Parent/guardian consent and a clear retention period before any member-facing view. Do not expose other members' data.
- **Failure-safe**: if Culture is unreachable the console is unaffected; the importer resumes from its cursor.
- **Access**: coaches read points; only admins change rules or merge/unlink members.

## What is ready now
The console already has coach sign-in with RLS, a timetable with session ids, and coach check-ins. Culture sessions can map to timetable `session_id`, so attendance rows land against known classes.

## Open questions for Culture
Does it expose an API or webhook, what identifies a member and a class, how are late changes/cancellations represented, and what are the rate limits and terms of use for the data.
