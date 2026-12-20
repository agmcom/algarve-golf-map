-- Unique visitors (2026-12-20): an anonymous daily code per visitor.
-- Made on the server from a secret + the day + connection + browser type; nothing
-- personal is stored and the code changes every day.
alter table page_views add column if not exists visitor text;
create index if not exists page_views_created_at_idx on page_views (created_at);

-- Outbound clicks (2026-12-20): which external link was clicked, and on which page.
-- Written only by the server (/api/track), so no public policies.
create table if not exists outbound_clicks (
  id bigserial primary key,
  created_at timestamptz not null default now(),
  page text not null,
  url text not null,
  visitor text
);
alter table outbound_clicks enable row level security;
create index if not exists outbound_clicks_created_at_idx on outbound_clicks (created_at);
