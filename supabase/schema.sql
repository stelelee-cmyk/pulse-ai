-- One row per account. "plan" is what someone has, "wanted_plan" is what they asked for.
-- "photo" is the picture itself: the page makes it 256 pixels wide before sending it.
create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  name text check (char_length(name) between 1 and 60),
  photo text check (char_length(photo) <= 100000 and photo ~ '^data:image/jpeg;base64,[A-Za-z0-9+/]+=*$'),
  plan text not null default 'free' check (plan in ('free', 'pro', 'max')),
  wanted_plan text check (wanted_plan in ('pro', 'max')),
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
create policy "read own" on public.profiles for select to authenticated using ((select auth.uid()) = id);
create policy "change own" on public.profiles for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

-- Nobody can give themselves a paid plan: these three are the only columns a visitor may write.
revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
grant update (name, photo, wanted_plan) on public.profiles to authenticated;

create function public.new_profile() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, name) values (new.id, left(nullif(btrim(new.raw_user_meta_data ->> 'name'), ''), 60));
  return new;
end $$;
revoke execute on function public.new_profile() from public, anon, authenticated;
create trigger on_signup after insert on auth.users for each row execute function public.new_profile();
