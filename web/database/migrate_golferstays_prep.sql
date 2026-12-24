-- Prepare AGM for hotel data imported from GolferStays (GS).
-- Additive only: nothing existing is changed or removed.
-- GS is the source of truth for its stays; AGM keeps its own data only for
-- hotels GS does not have. Categories are computed in GS and copied as-is.

-- 1. Link + category + SEO fields on hotels
alter table hotels
  add column if not exists gs_id integer unique,
  add column if not exists gs_slug text,
  add column if not exists golf_category text
    check (golf_category in ('golfer_ready', 'golf_basic', 'golf_friendly', 'full_golf')),
  add column if not exists category_points smallint,
  add column if not exists seo_description text,
  add column if not exists seo_title text,
  add column if not exists meta_description text,
  add column if not exists gs_synced_at timestamptz;

-- 2. Service catalogue (GS's 64 keys + a few AGM-only keys such as late_checkout)
create table if not exists attribute_definitions (
  key         text primary key,
  block       smallint,
  label_en    text not null,
  value_type  text not null default 'bool',  -- bool | number | time | text | minutes
  sort_order  smallint,
  origin      text not null default 'golferstays' check (origin in ('golferstays', 'agm'))
);

-- 3. One table for every hotel service (replaces hotel_services once verified)
create table if not exists hotel_attributes (
  hotel_id      uuid not null references hotels(id) on delete cascade,
  key           text not null references attribute_definitions(key),
  value_bool    boolean,
  value_number  numeric,
  value_time    time,
  value_text    text,
  is_paid       boolean,
  detail        text,          -- short English note (AGM rows)
  quote         text,          -- verbatim evidence (AGM rows)
  source        text,          -- website | booking_site | questionnaire | tour_operator
  source_url    text,          -- AGM rows only (GS keeps its URLs private)
  verified_at   date,
  origin        text not null check (origin in ('golferstays', 'agm')),
  synced_at     timestamptz not null default now(),
  primary key (hotel_id, key)
);
create index if not exists hotel_attributes_key_idx on hotel_attributes (key);

-- 4. Hotel–course relation (table already existed, empty)
alter table hotel_courses
  add column if not exists relation    text check (relation in ('in_resort', 'adjacent')),
  add column if not exists source      text,
  add column if not exists verified_at date,
  add column if not exists origin      text check (origin in ('golferstays', 'agm'));

-- Security: public read, writes only with the service role key
alter table attribute_definitions enable row level security;
alter table hotel_attributes      enable row level security;

drop policy if exists "public read" on attribute_definitions;
create policy "public read" on attribute_definitions for select using (true);
drop policy if exists "public read" on hotel_attributes;
create policy "public read" on hotel_attributes for select using (true);

revoke all on attribute_definitions, hotel_attributes from anon, authenticated;
grant select on attribute_definitions, hotel_attributes to anon, authenticated;
grant all on attribute_definitions, hotel_attributes to service_role;
