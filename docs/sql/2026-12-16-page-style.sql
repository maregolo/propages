-- Page styles (Print, Portrait, Letterhead).
-- Run once in the Supabase SQL Editor. Safe to run before or after the code is
-- deployed, and safe to run twice. Existing pages stay on Print.

alter table public.reps
  add column if not exists page_style text default 'print';

alter table public.reps drop constraint if exists reps_page_style_check;
alter table public.reps
  add constraint reps_page_style_check
    check (page_style is null or page_style in ('print', 'portrait', 'letterhead'));

-- reps uses column-level read grants (PR #16), so the new column needs its own.
grant select (page_style) on public.reps to anon, authenticated;

-- Undo:
-- alter table public.reps drop column page_style;
