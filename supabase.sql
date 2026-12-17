create table public.workspaces(owner text primary key, version integer not null, body text not null);
alter table public.workspaces enable row level security;
revoke all on public.workspaces from anon, authenticated;
grant select, insert, update on public.workspaces to service_role;
