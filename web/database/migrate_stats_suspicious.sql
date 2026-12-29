-- Suspicious visits (2026-12-29), shown apart on /admin/stats. Nothing is deleted.
-- Suspicious = a visitor who, that day, saw one single page, came from nowhere (no referrer)
-- and clicked no outbound link. An estimate: some real people do the same.
-- Visitor codes change every day, so one code = one visitor on one day.
-- Only the server (service role) may call these.

create or replace function stats_suspicious_visitors()
returns table (today bigint, d7 bigint, d30 bigint, total bigint)
language sql stable as $$
  with s as (
    select max(created_at) as created_at
    from page_views v
    where visitor is not null
    group by visitor
    having count(*) = 1 and max(coalesce(referrer, '')) = ''
      and not exists (select 1 from outbound_clicks c where c.visitor = v.visitor)
  )
  select
    count(*) filter (where (created_at at time zone 'Europe/Lisbon')::date = (now() at time zone 'Europe/Lisbon')::date),
    count(*) filter (where created_at >= now() - interval '7 days'),
    count(*) filter (where created_at >= now() - interval '30 days'),
    count(*)
  from s
$$;

create or replace function stats_suspicious_daily()
returns table (day date, visitors bigint)
language sql stable as $$
  with s as (
    select max(created_at) as created_at
    from page_views v
    where visitor is not null
    group by visitor
    having count(*) = 1 and max(coalesce(referrer, '')) = ''
      and not exists (select 1 from outbound_clicks c where c.visitor = v.visitor)
  )
  select (created_at at time zone 'Europe/Lisbon')::date, count(*)
  from s
  group by 1
  order by 1
$$;

revoke execute on function stats_suspicious_visitors(), stats_suspicious_daily() from public, anon, authenticated;
grant execute on function stats_suspicious_visitors(), stats_suspicious_daily() to service_role;
