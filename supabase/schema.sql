-- One row per account. "plan" is what someone has, "wanted_plan" is what they asked for.
create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  plan text not null default 'free' check (plan in ('free', 'pro', 'max')),
  wanted_plan text check (wanted_plan in ('pro', 'max')),
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
create policy "read own" on public.profiles for select to authenticated using ((select auth.uid()) = id);
create policy "change own" on public.profiles for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

-- Nobody can give themselves a paid plan: wanted_plan is the only column a visitor may write.
revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
grant update (wanted_plan) on public.profiles to authenticated;

create function public.new_profile() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id) values (new.id);
  return new;
end $$;
revoke execute on function public.new_profile() from public, anon, authenticated;
create trigger on_signup after insert on auth.users for each row execute function public.new_profile();
