-- 20261207_live_alignment.sql — canlı Supabase şeması ile repo SQL dosyalarını hizalar.
-- Çalıştırma: Supabase Dashboard -> SQL Editor -> paste -> Run.
-- Idempotent: tekrar çalıştırılabilir. DROP TABLE / DROP COLUMN / veri silme YOK.
-- RLS ve policy değişikliklerinden önce yedek / checkpoint alın.
-- Doğrulama SELECT sorguları dosyanın sonundadır.

-- ---------------------------------------------------------------------------
-- 1) profiles yetki alanlarını service_role dışındaki istemcilerden koruma
-- ---------------------------------------------------------------------------
create or replace function public.protect_profile_privileges()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_new jsonb := to_jsonb(new);
  v_old jsonb := '{}'::jsonb;
  v_jwt_role text := coalesce(current_setting('request.jwt.claim.role', true), '');
  v_key text;
  v_privileged jsonb := jsonb_build_array(
    'role', 'is_owner', 'roles', 'permissions', 'permission_overrides', 'limits'
  );
begin
  if tg_op = 'UPDATE' then
    v_old := to_jsonb(old);
  end if;

  if v_jwt_role = 'service_role' then
    return new;
  end if;

  if tg_op = 'UPDATE' then
    for v_key in select jsonb_array_elements_text(v_privileged) loop
      if v_new -> v_key is distinct from v_old -> v_key then
        raise exception 'profiles.% değiştirilemez', v_key
          using errcode = '42501';
      end if;
    end loop;
  elsif tg_op = 'INSERT' then
    if coalesce(v_new ->> 'role', 'user') <> 'user'
      or coalesce((v_new ->> 'is_owner')::boolean, false)
      or coalesce(nullif(v_new -> 'roles', 'null'::jsonb), '[]'::jsonb) <> '[]'::jsonb
      or coalesce(nullif(v_new -> 'permissions', 'null'::jsonb), '[]'::jsonb) <> '[]'::jsonb
      or coalesce(nullif(v_new -> 'permission_overrides', 'null'::jsonb), '{}'::jsonb) <> '{}'::jsonb
      or coalesce(nullif(v_new -> 'limits', 'null'::jsonb), '{}'::jsonb) <> '{}'::jsonb
    then
      raise exception 'profiles ayrıcalıklı alanlar insert edilemez'
        using errcode = '42501';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists protect_profile_privileges on public.profiles;
create trigger protect_profile_privileges
  before insert or update on public.profiles
  for each row
  execute function public.protect_profile_privileges();

-- ---------------------------------------------------------------------------
-- 2) profiles UPDATE politikası: yalnızca kendi satırı (public SELECT korunur)
-- ---------------------------------------------------------------------------
drop policy if exists "users can update own profile" on public.profiles;
create policy "users can update own profile"
  on public.profiles
  for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- ---------------------------------------------------------------------------
-- 3) languages yazma: yalnızca admin / is_owner / roles ? 'admin'
--    SELECT politikasına dokunulmaz; yalnızca SELECT olmayan policy'ler yenilenir.
-- ---------------------------------------------------------------------------
do $$
declare
  v_policy text;
begin
  for v_policy in
    select policyname
    from pg_policies
    where schemaname = 'public'
      and tablename = 'languages'
      and cmd <> 'SELECT'
  loop
    execute format('drop policy %I on public.languages', v_policy);
  end loop;
end $$;

create policy "languages_insert_admin"
  on public.languages
  for insert
  to authenticated
  with check (
    exists (
      select 1
      from public.profiles p
      where p.id = (select auth.uid())
        and (
          p.role = 'admin'
          or coalesce(p.is_owner, false)
          or (p.roles ? 'admin')
        )
    )
  );

create policy "languages_update_admin"
  on public.languages
  for update
  to authenticated
  using (
    exists (
      select 1
      from public.profiles p
      where p.id = (select auth.uid())
        and (
          p.role = 'admin'
          or coalesce(p.is_owner, false)
          or (p.roles ? 'admin')
        )
    )
  )
  with check (
    exists (
      select 1
      from public.profiles p
      where p.id = (select auth.uid())
        and (
          p.role = 'admin'
          or coalesce(p.is_owner, false)
          or (p.roles ? 'admin')
        )
    )
  );

create policy "languages_delete_admin"
  on public.languages
  for delete
  to authenticated
  using (
    exists (
      select 1
      from public.profiles p
      where p.id = (select auth.uid())
        and (
          p.role = 'admin'
          or coalesce(p.is_owner, false)
          or (p.roles ? 'admin')
        )
    )
  );

-- ---------------------------------------------------------------------------
-- 4) RLS + grant kısıtlaması: service-only tablolar (policy DROP YOK)
-- ---------------------------------------------------------------------------
do $$
begin
  if to_regclass('public.visits') is not null then
    alter table public.visits enable row level security;
    revoke all on public.visits from anon, authenticated;
  end if;

  if to_regclass('public.visitor_links') is not null then
    alter table public.visitor_links enable row level security;
    revoke all on public.visitor_links from anon, authenticated;
  end if;

  if to_regclass('public.app_settings') is not null then
    alter table public.app_settings enable row level security;
    revoke all on public.app_settings from anon, authenticated;
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- 5) Eksik chat kolonları + kind CHECK constraint (poll eklenir)
-- ---------------------------------------------------------------------------
do $$
begin
  if to_regclass('public.chat_participants') is not null then
    alter table public.chat_participants add column if not exists muted_until timestamptz;
    alter table public.chat_participants add column if not exists hidden_before timestamptz;
  end if;

  if to_regclass('public.chat_messages') is not null then
    alter table public.chat_messages add column if not exists pinned_until timestamptz;
  end if;
end $$;

do $$
declare
  v_constraint text;
  v_definition text;
  v_has_poll_check boolean := false;
begin
  if to_regclass('public.chat_messages') is not null then
    for v_definition in
      select pg_get_constraintdef(c.oid)
      from pg_constraint c
      join pg_attribute a
        on a.attrelid = c.conrelid
       and a.attnum = any(c.conkey)
      where c.conrelid = 'public.chat_messages'::regclass
        and c.contype = 'c'
        and a.attname = 'kind'
    loop
      if exists (
        select 1
        from unnest(string_to_array(v_definition, ',')) as part
        where part ilike '%''poll''%'
      ) then
        v_has_poll_check := true;
      end if;
    end loop;

    if not v_has_poll_check then
      for v_constraint in
        select c.conname
        from pg_constraint c
        join pg_attribute a
          on a.attrelid = c.conrelid
         and a.attnum = any(c.conkey)
        where c.conrelid = 'public.chat_messages'::regclass
          and c.contype = 'c'
          and a.attname = 'kind'
      loop
        execute format('alter table public.chat_messages drop constraint %I', v_constraint);
      end loop;

      alter table public.chat_messages
        add constraint chat_messages_kind_check
        check (kind in ('text', 'image', 'file', 'audio', 'video', 'poll'));
    end if;
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- 6) Performans indeksleri
-- ---------------------------------------------------------------------------
do $$
begin
  if to_regclass('public.chat_participants') is not null then
    create index if not exists chat_participants_user_conversation_idx
      on public.chat_participants (user_id, conversation_id);
  end if;

  if to_regclass('public.chat_messages') is not null then
    create index if not exists chat_messages_sender_created_idx
      on public.chat_messages (sender_id, created_at desc);
  end if;

  if to_regclass('public.messages') is not null then
    create index if not exists messages_is_read_created_idx
      on public.messages (is_read, created_at desc);
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- 7) cvs uniqueness: önce MANUEL pre-check. Tekrar eden (lang, href) yoksa
--    aşağıdaki yorumlu CREATE UNIQUE INDEX satırını açın. Körü körüne açmayın.
-- ---------------------------------------------------------------------------
-- select lang, lower(href) as href_lower, count(*) as n
-- from public.cvs
-- group by lang, lower(href)
-- having count(*) > 1;
--
-- select count(*) as duplicate_groups
-- from (
--   select 1
--   from public.cvs
--   group by lang, lower(href)
--   having count(*) > 1
-- ) d;
--
-- create unique index if not exists cvs_lang_href_lower_unique
--   on public.cvs (lang, lower(href));

-- ---------------------------------------------------------------------------
-- 8) updated_at yardımcıları + handle_new_user RPC erişimini kapatma
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

do $$
begin
  if to_regprocedure('public.handle_new_user()') is not null then
    revoke execute on function public.handle_new_user() from public;
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- DOĞRULAMA (SQL Editor'da ayrıca çalıştırın)
-- ---------------------------------------------------------------------------
-- select proname
-- from pg_proc
-- where proname in ('protect_profile_privileges', 'set_updated_at', 'touch_updated_at')
-- order by proname;
--
-- select tgname, tgtype
-- from pg_trigger
-- where tgrelid = 'public.profiles'::regclass
--   and tgname = 'protect_profile_privileges';
--
-- select tablename, policyname, cmd, ARRAY_TO_STRING(roles, ',') as roles
-- from pg_policies
-- where schemaname = 'public'
--   and tablename in ('profiles', 'languages')
-- order by tablename, policyname;
--
-- select t.name, c.relrowsecurity
-- from (values ('visits'), ('visitor_links'), ('app_settings')) as t(name)
-- left join pg_class c on c.oid = to_regclass('public.' || t.name);
--
-- select table_name, column_name, data_type
-- from information_schema.columns
-- where table_schema = 'public'
--   and (
--     (table_name = 'chat_participants' and column_name in ('muted_until', 'hidden_before'))
--     or (table_name = 'chat_messages' and column_name = 'pinned_until')
--     or (table_name = 'messages' and column_name in ('email', 'subject', 'body', 'is_read', 'phone'))
--   )
-- order by table_name, column_name;
--
-- select conname, pg_get_constraintdef(oid) as definition
-- from pg_constraint
-- where conrelid = to_regclass('public.chat_messages')
--   and contype = 'c'
--   and pg_get_constraintdef(oid) ilike '%kind%';
--
-- select indexname, indexdef
-- from pg_indexes
-- where schemaname = 'public'
--   and indexname in (
--     'chat_participants_user_conversation_idx',
--     'chat_messages_sender_created_idx',
--     'messages_is_read_created_idx'
--   )
-- order by indexname;
--
-- select count(*) as cvs_duplicate_groups
-- from (
--   select 1
--   from public.cvs
--   group by lang, lower(href)
--   having count(*) > 1
-- ) d;
