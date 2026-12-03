-- Album screens keep the buyer's choices next to the photo.
-- Animation stays a separate job. These columns do not call a provider.

alter table public.photos
  add column if not exists caption text,
  add column if not exists place_name text,
  add column if not exists prefer_original boolean not null default false,
  add column if not exists restore_choice text not null default 'pending',
  add column if not exists motion text not null default 'pending',
  add column if not exists animate_attempts integer not null default 0,
  add column if not exists audio_url text;

alter table public.photos drop constraint if exists photos_restore_choice_check;
alter table public.photos
  add constraint photos_restore_choice_check
  check (restore_choice in ('pending', 'keep', 'original'));

alter table public.photos drop constraint if exists photos_motion_check;
alter table public.photos
  add constraint photos_motion_check
  check (motion in ('pending', 'still', 'approved'));
