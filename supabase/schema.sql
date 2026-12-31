-- ============================================================================
-- Flipora — Supabase Database Schema, Storage Bucket, RLS & Secure Sharing RPCs
-- Run this SQL in your Supabase project's SQL Editor.
-- Safe to re-run (uses IF NOT EXISTS / DROP POLICY IF EXISTS / CREATE OR REPLACE).
-- ============================================================================

create extension if not exists "pgcrypto";

-- 1. Profiles
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text,
  avatar_url text,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

drop policy if exists "Profiles are viewable by everyone" on public.profiles;
create policy "Profiles are viewable by everyone"
  on public.profiles for select using (true);

drop policy if exists "Users can insert own profile" on public.profiles;
create policy "Users can insert own profile"
  on public.profiles for insert with check (auth.uid() = id);

drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile"
  on public.profiles for update using (auth.uid() = id);

-- Auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, username, avatar_url)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'username', split_part(new.email, '@', 1)),
    new.raw_user_meta_data->>'avatar_url'
  )
  on conflict (id) do nothing;
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 2. Flipbooks
create table if not exists public.flipbooks (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  title text not null default 'Untitled Flipbook',
  description text not null default '',
  cover_image text,
  theme text not null default 'vintage',
  design_settings jsonb not null default '{}'::jsonb,
  visibility text not null default 'private' check (visibility in ('private', 'unlisted', 'public')),
  password_hash text,
  share_slug text not null unique,
  published boolean not null default false,
  views_count integer not null default 0,
  likes_count integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_flipbooks_owner on public.flipbooks (owner_id);
create index if not exists idx_flipbooks_slug on public.flipbooks (share_slug);
create index if not exists idx_flipbooks_public on public.flipbooks (visibility, published);

alter table public.flipbooks enable row level security;

drop policy if exists "Owners can view own flipbooks" on public.flipbooks;
create policy "Owners can view own flipbooks"
  on public.flipbooks for select using (auth.uid() = owner_id);

drop policy if exists "Anyone can view published public or unlisted flipbooks" on public.flipbooks;
drop policy if exists "Anyone can view unprotected public flipbooks" on public.flipbooks;
create policy "Anyone can view unprotected public flipbooks"
  on public.flipbooks for select using (
    published = true
    and visibility = 'public'
    and password_hash is null
  );

drop policy if exists "Users can create own flipbooks" on public.flipbooks;
create policy "Users can create own flipbooks"
  on public.flipbooks for insert with check (auth.uid() = owner_id);

drop policy if exists "Owners can update own flipbooks" on public.flipbooks;
create policy "Owners can update own flipbooks"
  on public.flipbooks for update using (auth.uid() = owner_id) with check (auth.uid() = owner_id);

drop policy if exists "Owners can delete own flipbooks" on public.flipbooks;
create policy "Owners can delete own flipbooks"
  on public.flipbooks for delete using (auth.uid() = owner_id);

-- Auto-update updated_at
create or replace function public.touch_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists flipbooks_updated_at on public.flipbooks;
create trigger flipbooks_updated_at
  before update on public.flipbooks
  for each row execute function public.touch_updated_at();

-- 3. Flipbook Pages
create table if not exists public.flipbook_pages (
  id uuid primary key default gen_random_uuid(),
  flipbook_id uuid not null references public.flipbooks (id) on delete cascade,
  page_order integer not null default 0,
  page_type text not null default 'photo_text',
  content jsonb not null default '{}'::jsonb,
  background text,
  layout_settings jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_pages_flipbook_order on public.flipbook_pages (flipbook_id, page_order);

alter table public.flipbook_pages enable row level security;

drop policy if exists "Pages readable by flipbook owner or public/unlisted viewers" on public.flipbook_pages;
drop policy if exists "Pages readable by owner or unprotected public viewers" on public.flipbook_pages;
create policy "Pages readable by owner or unprotected public viewers"
  on public.flipbook_pages for select using (
    exists (
      select 1 from public.flipbooks f
      where f.id = flipbook_id
        and (
          f.owner_id = auth.uid()
          or (f.published = true and f.visibility = 'public' and f.password_hash is null)
        )
    )
  );

drop policy if exists "Owners can insert pages" on public.flipbook_pages;
create policy "Owners can insert pages"
  on public.flipbook_pages for insert with check (
    exists (
      select 1 from public.flipbooks f
      where f.id = flipbook_id and f.owner_id = auth.uid()
    )
  );

drop policy if exists "Owners can update pages" on public.flipbook_pages;
create policy "Owners can update pages"
  on public.flipbook_pages for update using (
    exists (
      select 1 from public.flipbooks f
      where f.id = flipbook_id and f.owner_id = auth.uid()
    )
  );

drop policy if exists "Owners can delete pages" on public.flipbook_pages;
create policy "Owners can delete pages"
  on public.flipbook_pages for delete using (
    exists (
      select 1 from public.flipbooks f
      where f.id = flipbook_id and f.owner_id = auth.uid()
    )
  );

-- 4. Flipbook Assets
create table if not exists public.flipbook_assets (
  id uuid primary key default gen_random_uuid(),
  flipbook_id uuid not null references public.flipbooks (id) on delete cascade,
  page_id uuid references public.flipbook_pages (id) on delete set null,
  asset_url text not null,
  asset_type text not null default 'image',
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_assets_flipbook on public.flipbook_assets (flipbook_id);

alter table public.flipbook_assets enable row level security;

drop policy if exists "Assets readable by flipbook owner or public/unlisted viewers" on public.flipbook_assets;
drop policy if exists "Assets readable by owner or unprotected public viewers" on public.flipbook_assets;
create policy "Assets readable by owner or unprotected public viewers"
  on public.flipbook_assets for select using (
    exists (
      select 1 from public.flipbooks f
      where f.id = flipbook_id
        and (
          f.owner_id = auth.uid()
          or (f.published = true and f.visibility = 'public' and f.password_hash is null)
        )
    )
  );

drop policy if exists "Owners can manage assets" on public.flipbook_assets;
create policy "Owners can manage assets"
  on public.flipbook_assets for all using (
    exists (
      select 1 from public.flipbooks f
      where f.id = flipbook_id and f.owner_id = auth.uid()
    )
  );

-- 5. Secure RPC: Get ONLY public metadata (NEVER leaks pages or password hash)
create or replace function public.get_flipbook_preview_meta(book_slug text)
returns jsonb
language sql
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'id', f.id,
    'title', f.title,
    'description', f.description,
    'theme', f.theme,
    'visibility', f.visibility,
    'published', f.published,
    'has_password', (f.password_hash is not null),
    'is_owner', (f.owner_id = auth.uid()),
    'owner_name', p.username
  )
  from public.flipbooks f
  left join public.profiles p on p.id = f.owner_id
  where f.share_slug = book_slug
    and (
      f.owner_id = auth.uid()
      or (f.published = true and f.visibility in ('public', 'unlisted'))
    )
  limit 1;
$$;

-- 6. Secure RPC: Unlock flipbook & return pages ONLY after server-side password check
create or replace function public.unlock_flipbook(book_slug text, input_password text default '')
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_book public.flipbooks%rowtype;
  v_pages jsonb;
  v_owner_name text;
  v_expected_hash text;
  v_input_hash text;
begin
  select * into v_book
  from public.flipbooks
  where share_slug = book_slug
    and (
      owner_id = auth.uid()
      or (published = true and visibility in ('public', 'unlisted'))
    )
  limit 1;

  if not found then
    return null;
  end if;

  -- Verify password server-side for non-owners whenever password_hash is set
  if v_book.owner_id <> coalesce(auth.uid(), '00000000-0000-0000-0000-000000000000'::uuid)
     and v_book.password_hash is not null then
    v_expected_hash := v_book.password_hash;
    v_input_hash := encode(digest('flipora:' || coalesce(input_password, ''), 'sha256'), 'hex');
    if v_input_hash <> v_expected_hash then
      return null;
    end if;
  end if;

  -- Increment views for non-owner reads
  if v_book.owner_id <> coalesce(auth.uid(), '00000000-0000-0000-0000-000000000000'::uuid) then
    update public.flipbooks
    set views_count = views_count + 1
    where id = v_book.id;
    v_book.views_count := v_book.views_count + 1;
  end if;

  select username into v_owner_name
  from public.profiles
  where id = v_book.owner_id;

  select coalesce(jsonb_agg(
    jsonb_build_object(
      'id', pg.id,
      'flipbook_id', pg.flipbook_id,
      'page_order', pg.page_order,
      'page_type', pg.page_type,
      'content', pg.content,
      'background', pg.background,
      'layout_settings', pg.layout_settings
    ) order by pg.page_order
  ), '[]'::jsonb)
  into v_pages
  from public.flipbook_pages pg
  where pg.flipbook_id = v_book.id;

  return jsonb_build_object(
    'id', v_book.id,
    'owner_id', v_book.owner_id,
    'owner_name', v_owner_name,
    'title', v_book.title,
    'description', v_book.description,
    'cover_image', v_book.cover_image,
    'theme', v_book.theme,
    'design_settings', v_book.design_settings,
    'visibility', v_book.visibility,
    'has_password', (v_book.password_hash is not null),
    'share_slug', v_book.share_slug,
    'published', v_book.published,
    'views_count', v_book.views_count,
    'likes_count', v_book.likes_count,
    'created_at', v_book.created_at,
    'updated_at', v_book.updated_at,
    'flipbook_pages', v_pages
  );
end;
$$;

grant execute on function public.get_flipbook_preview_meta(text) to anon, authenticated;
grant execute on function public.unlock_flipbook(text, text) to anon, authenticated;

-- 7. Helper RPC to increment public view count safely
create or replace function public.increment_flipbook_views(book_slug text)
returns void as $$
begin
  update public.flipbooks
  set views_count = views_count + 1
  where share_slug = book_slug and published = true and visibility in ('public', 'unlisted');
end;
$$ language plpgsql security definer;

-- 8. Storage Bucket for Flipbook Photos
insert into storage.buckets (id, name, public)
values ('flipbook-assets', 'flipbook-assets', true)
on conflict (id) do nothing;

drop policy if exists "Public read access for flipbook-assets" on storage.objects;
create policy "Public read access for flipbook-assets"
  on storage.objects for select using (bucket_id = 'flipbook-assets');

drop policy if exists "Authenticated users can upload to own folder" on storage.objects;
create policy "Authenticated users can upload to own folder"
  on storage.objects for insert with check (
    bucket_id = 'flipbook-assets'
    and auth.role() = 'authenticated'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Users can delete own uploaded files" on storage.objects;
create policy "Users can delete own uploaded files"
  on storage.objects for delete using (
    bucket_id = 'flipbook-assets'
    and auth.uid()::text = (storage.foldername(name))[1]
  );
