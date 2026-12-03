-- How to return to a saved draft. Email or an E.164 phone.
-- Stored by the service role only. Nothing is sent to a mail or WhatsApp provider.
-- Anon and authenticated cannot read or write these columns.

alter table public.families
  add column if not exists contact_channel text,
  add column if not exists contact_value text;

comment on column public.families.contact_channel is
  'email or whatsapp. A return channel for the draft, not a send list.';

comment on column public.families.contact_value is
  'Email address or E.164 phone. Service role only.';

revoke select (contact_channel, contact_value) on table public.families from anon, authenticated;
revoke update (contact_channel, contact_value) on table public.families from anon, authenticated;
