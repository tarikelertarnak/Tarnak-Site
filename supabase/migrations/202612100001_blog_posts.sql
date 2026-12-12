-- 202612100001_blog_posts.sql — Hashnode-benzeri tek-admin blog yazıları.
-- Idempotent: tekrar çalıştırılabilir. DROP TABLE / DROP COLUMN / veri silme YOK.
-- Çalıştırma: Supabase Dashboard -> SQL Editor -> paste -> Run.
-- Not: `public.posts` tablosu (eski blog sistemi) KORUNUR; yeni şema `blog_posts` adındadır.

-- ---------------------------------------------------------------------------
-- 0) Ortak yardımcı: updated_at trigger (set_updated_at zaten varsa yeniden kullan)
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

-- ---------------------------------------------------------------------------
-- 1) Yardımcı: mevcut kullanıcının admin olup olmadığı (RLS için, tek nokta)
--    SECURITY DEFINER: profiles RLS'ini bypass eder, auth.uid() her çağrıda
--    kontrol edilir; search_path sabit; EXECUTE authenticated'la sınırlı.
-- ---------------------------------------------------------------------------
create or replace function public.is_blog_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles p
    join auth.users u on u.id = p.id
    where p.id = (select auth.uid())
      and (
        p.role = 'admin'
        or coalesce(p.is_owner, false)
        or 'admin' = any (coalesce(p.roles, array[]::text[]))
        -- Onaylı e-posta: current_setting ile geir; bogsa bu kosul hiç eslesmez.
        or (
          nullif(current_setting('app.settings.admin_email', true), '') is not null
          and lower(coalesce(u.email, '')) = lower(current_setting('app.settings.admin_email', true))
        )
      )
  );
$$;

revoke all on function public.is_blog_admin() from public;
grant execute on function public.is_blog_admin() to anon, authenticated, service_role;

-- ---------------------------------------------------------------------------
-- 2) Tablolar
-- ---------------------------------------------------------------------------
create table if not exists public.blog_posts (
  id            uuid primary key default gen_random_uuid(),
  slug          text not null unique,
  title         text not null check (char_length(title) between 1 and 200),
  subtitle      text not null default '',
  excerpt       text not null default '',
  content_html  text not null default '',
  cover_url     text,
  status        text not null default 'draft'
                check (status in ('draft', 'scheduled', 'published', 'archived')),
  published_at  timestamptz,
  seo_title     text,
  seo_description text,
  version       integer not null default 1,
  author_id     uuid references auth.users(id) on delete set null,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  deleted_at    timestamptz,
  constraint blog_posts_excerpt_len check (char_length(excerpt) <= 500),
  constraint blog_posts_schedule check (
    status <> 'scheduled' or published_at is not null
  )
);

create table if not exists public.blog_tags (
  id    uuid primary key default gen_random_uuid(),
  slug  text not null unique,
  label text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.blog_post_tags (
  post_id uuid not null references public.blog_posts(id) on delete cascade,
  tag_id  uuid not null references public.blog_tags(id) on delete cascade,
  primary key (post_id, tag_id)
);

create table if not exists public.blog_post_revisions (
  id            bigint generated always as identity primary key,
  post_id       uuid not null references public.blog_posts(id) on delete cascade,
  version       integer not null,
  title         text not null,
  content_html  text not null,
  snapshot      jsonb not null default '{}'::jsonb,
  created_at    timestamptz not null default now(),
  unique (post_id, version)
);

create table if not exists public.blog_media (
  id          uuid primary key default gen_random_uuid(),
  path        text not null unique,
  public_url  text not null,
  mime_type   text,
  bytes       bigint,
  uploaded_by uuid references auth.users(id) on delete set null,
  created_at  timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- 3) İndeksler (FK'lar ve sık filtreler; parsiyel indeks soft-delete'i hariç tutar)
-- ---------------------------------------------------------------------------
create index if not exists blog_posts_status_published_idx
  on public.blog_posts (status, published_at desc)
  where deleted_at is null;

create index if not exists blog_posts_slug_active_idx
  on public.blog_posts (slug)
  where deleted_at is null;

create index if not exists blog_post_tags_tag_id_idx
  on public.blog_post_tags (tag_id);

create index if not exists blog_post_revisions_post_idx
  on public.blog_post_revisions (post_id, version desc);

-- ---------------------------------------------------------------------------
-- 4) updated_at trigger
-- ---------------------------------------------------------------------------
drop trigger if exists blog_posts_set_updated_at on public.blog_posts;
create trigger blog_posts_set_updated_at
  before update on public.blog_posts
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- 5) RLS
--    anon: yalnızca status='published' VE published_at <= now() VE deleted_at null
--    authenticated admin: is_blog_admin() ile tam erişim (SELECT/INSERT/UPDATE/DELETE)
--    service_role: policy gerekmez (RLS bypass) ama açıkça izin verilir.
-- ---------------------------------------------------------------------------
alter table public.blog_posts enable row level security;
alter table public.blog_tags enable row level security;
alter table public.blog_post_tags enable row level security;
alter table public.blog_post_revisions enable row level security;
alter table public.blog_media enable row level security;

drop policy if exists blog_posts_public_read on public.blog_posts;
create policy blog_posts_public_read on public.blog_posts
  for select to anon, authenticated
  using (
    status = 'published'
    and deleted_at is null
    and (published_at is null or published_at <= now())
  );

drop policy if exists blog_posts_admin_all on public.blog_posts;
create policy blog_posts_admin_all on public.blog_posts
  for all to authenticated
  using ((select public.is_blog_admin()))
  with check ((select public.is_blog_admin()));

drop policy if exists blog_tags_public_read on public.blog_tags;
create policy blog_tags_public_read on public.blog_tags for select to anon, authenticated using (true);

drop policy if exists blog_tags_admin_all on public.blog_tags;
create policy blog_tags_admin_all on public.blog_tags
  for all to authenticated
  using ((select public.is_blog_admin()))
  with check ((select public.is_blog_admin()));

drop policy if exists blog_post_tags_public_read on public.blog_post_tags;
create policy blog_post_tags_public_read on public.blog_post_tags
  for select to anon, authenticated
  using (
    exists (
      select 1 from public.blog_posts p
      where p.id = post_id
        and p.status = 'published'
        and p.deleted_at is null
        and (p.published_at is null or p.published_at <= now())
    )
  );

drop policy if exists blog_post_tags_admin_all on public.blog_post_tags;
create policy blog_post_tags_admin_all on public.blog_post_tags
  for all to authenticated
  using ((select public.is_blog_admin()))
  with check ((select public.is_blog_admin()));

drop policy if exists blog_post_revisions_admin_all on public.blog_post_revisions;
create policy blog_post_revisions_admin_all on public.blog_post_revisions
  for all to authenticated
  using ((select public.is_blog_admin()))
  with check ((select public.is_blog_admin()));

drop policy if exists blog_media_public_read on public.blog_media;
create policy blog_media_public_read on public.blog_media for select to anon, authenticated using (true);

drop policy if exists blog_media_admin_all on public.blog_media;
create policy blog_media_admin_all on public.blog_media
  for all to authenticated
  using ((select public.is_blog_admin()))
  with check ((select public.is_blog_admin()));

-- ---------------------------------------------------------------------------
-- 6) Storage bucket: blog-media (public read, admin write)
--    storage.objects RLS zaten açık; policy'ler idempotent.
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit)
values ('blog-media', 'blog-media', true, 16777216)
on conflict (id) do update set public = true, file_size_limit = excluded.file_size_limit;

drop policy if exists blog_media_storage_read on storage.objects;
create policy blog_media_storage_read on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'blog-media');

drop policy if exists blog_media_storage_admin_insert on storage.objects;
create policy blog_media_storage_admin_insert on storage.objects
  for insert to authenticated
  with check (bucket_id = 'blog-media' and (select public.is_blog_admin()));

drop policy if exists blog_media_storage_admin_update on storage.objects;
create policy blog_media_storage_admin_update on storage.objects
  for update to authenticated
  using (bucket_id = 'blog-media' and (select public.is_blog_admin()))
  with check (bucket_id = 'blog-media' and (select public.is_blog_admin()));

drop policy if exists blog_media_storage_admin_delete on storage.objects;
create policy blog_media_storage_admin_delete on storage.objects
  for delete to authenticated
  using (bucket_id = 'blog-media' and (select public.is_blog_admin()));

-- ---------------------------------------------------------------------------
-- 7) Seed-safe: varsayılan etiketler (çakışma yoksa eklenir)
-- ---------------------------------------------------------------------------
insert into public.blog_tags (slug, label) values
  ('nextjs', 'Next.js'),
  ('typescript', 'TypeScript'),
  ('yazilim', 'Yazılım')
on conflict (slug) do nothing;

-- PostgREST şema cache tazeleme
notify pgrst, 'reload schema';
