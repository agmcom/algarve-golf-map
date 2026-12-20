-- Stats counted inside the database (2026-12-20), so /admin/stats receives totals,
-- not every row. "today" = calendar day in Portugal; 7/30 days = rolling.
-- Only the server (service role) may call these.

create or replace function stats_page_counts()
returns table (page text, slug text, today bigint, d7 bigint, d30 bigint, total bigint)
language sql stable as $$
  select page, slug,
    count(*) filter (where (created_at at time zone 'Europe/Lisbon')::date = (now() at time zone 'Europe/Lisbon')::date),
    count(*) filter (where created_at >= now() - interval '7 days'),
    count(*) filter (where created_at >= now() - interval '30 days'),
    count(*)
  from page_views
  group by page, slug
  order by page, slug
$$;

create or replace function stats_unique_visitors()
returns table (today bigint, d7 bigint, d30 bigint, total bigint)
language sql stable as $$
  select
    count(distinct visitor) filter (where (created_at at time zone 'Europe/Lisbon')::date = (now() at time zone 'Europe/Lisbon')::date),
    count(distinct visitor) filter (where created_at >= now() - interval '7 days'),
    count(distinct visitor) filter (where created_at >= now() - interval '30 days'),
    count(distinct visitor)
  from page_views
$$;

create or replace function stats_daily()
returns table (day date, views bigint, visitors bigint)
language sql stable as $$
  select (created_at at time zone 'Europe/Lisbon')::date as day, count(*), count(distinct visitor)
  from page_views
  group by 1
  order by 1
$$;

create or replace function stats_filter_counts()
returns table (filter_key text, today bigint, d7 bigint, d30 bigint, total bigint)
language sql stable as $$
  select filter_key,
    count(*) filter (where (created_at at time zone 'Europe/Lisbon')::date = (now() at time zone 'Europe/Lisbon')::date),
    count(*) filter (where created_at >= now() - interval '7 days'),
    count(*) filter (where created_at >= now() - interval '30 days'),
    count(*)
  from filter_events
  group by filter_key
  order by filter_key
$$;

create or replace function stats_click_counts()
returns table (url text, page text, today bigint, d7 bigint, d30 bigint, total bigint)
language sql stable as $$
  select url, page,
    count(*) filter (where (created_at at time zone 'Europe/Lisbon')::date = (now() at time zone 'Europe/Lisbon')::date),
    count(*) filter (where created_at >= now() - interval '7 days'),
    count(*) filter (where created_at >= now() - interval '30 days'),
    count(*)
  from outbound_clicks
  group by url, page
  order by url, page
$$;

revoke execute on function stats_page_counts(), stats_unique_visitors(), stats_daily(),
  stats_filter_counts(), stats_click_counts() from public, anon, authenticated;
grant execute on function stats_page_counts(), stats_unique_visitors(), stats_daily(),
  stats_filter_counts(), stats_click_counts() to service_role;
