-- Run this whole file once in Supabase > SQL Editor.
create extension if not exists postgis with schema extensions;
set search_path = public, extensions;

drop table if exists villages, stops, walksheds, boundary, lines, labels cascade;

create table villages (
  id        serial primary key,
  name      text not null,
  district  text not null,
  regency   text not null,
  pop       double precision not null default 0,
  c5        double precision not null default 0,  -- residents within 5 min
  c10       double precision not null default 0,  -- residents within 10 min
  f5        double precision not null default 0,  -- share of village area within 5 min
  f10       double precision not null default 0,
  geom      geometry(MultiPolygon, 4326) not null
);
create table stops (
  id    serial primary key,
  name  text,
  type  text not null check (type in ('railway_station','bus_station','bus_stop')),
  geom  geometry(Point, 4326) not null
);
create table walksheds (
  minutes smallint primary key check (minutes in (5, 10)),
  geom    geometry(MultiPolygon, 4326) not null
);
create table boundary (
  id   smallint primary key default 1 check (id = 1),
  geom geometry(MultiPolygon, 4326) not null
);
create table lines (
  id    serial primary key,
  layer text not null check (layer in ('city','district','major1','major2','major3')),
  geom  geometry(MultiLineString, 4326) not null
);
create table labels (
  id    serial primary key,
  layer text not null check (layer in ('city','district')),
  name  text not null,
  geom  geometry(Point, 4326) not null
);

create index villages_geom_gix on villages using gist (geom);
create index stops_geom_gix    on stops    using gist (geom);
create index lines_layer_idx   on lines (layer);

-- Only the server (service role) reads these tables; no public policies on purpose.
alter table villages  enable row level security;
alter table stops     enable row level security;
alter table walksheds enable row level security;
alter table boundary  enable row level security;
alter table lines     enable row level security;
alter table labels    enable row level security;

-- All map layers in the same shape the front end already uses.
create or replace function map_payload() returns jsonb
language sql stable set search_path = public, extensions as $$
  select jsonb_build_object(
    'v', jsonb_build_object('type','FeatureCollection','features', coalesce((
          select jsonb_agg(jsonb_build_object(
                   'type','Feature',
                   'properties', jsonb_build_object('n',name,'d',district,'k',regency,'pop',pop,'c5',c5,'c10',c10,'f5',f5,'f10',f10),
                   'geometry', st_asgeojson(geom, 5)::jsonb) order by id)
          from villages), '[]'::jsonb)),
    'i5',  (select st_asgeojson(geom, 5)::jsonb from walksheds where minutes = 5),
    'i10', (select st_asgeojson(geom, 5)::jsonb from walksheds where minutes = 10),
    'bd',  (select st_asgeojson(geom, 5)::jsonb from boundary),
    'nodes', coalesce((select jsonb_agg(jsonb_build_array(
                round(st_x(geom)::numeric, 5), round(st_y(geom)::numeric, 5), type, name) order by id)
              from stops), '[]'::jsonb),
    'city', coalesce((select jsonb_agg(st_asgeojson(geom, 5)::jsonb order by id) from lines where layer = 'city'), '[]'::jsonb),
    'dist', coalesce((select jsonb_agg(st_asgeojson(geom, 5)::jsonb order by id) from lines where layer = 'district'), '[]'::jsonb),
    'maj', jsonb_build_array(
      coalesce((select jsonb_agg(st_asgeojson(geom, 5)::jsonb order by id) from lines where layer = 'major1'), '[]'::jsonb),
      coalesce((select jsonb_agg(st_asgeojson(geom, 5)::jsonb order by id) from lines where layer = 'major2'), '[]'::jsonb),
      coalesce((select jsonb_agg(st_asgeojson(geom, 5)::jsonb order by id) from lines where layer = 'major3'), '[]'::jsonb)),
    'cl', coalesce((select jsonb_agg(jsonb_build_array(round(st_x(geom)::numeric,5), round(st_y(geom)::numeric,5), name) order by id)
              from labels where layer = 'city'), '[]'::jsonb),
    'dl', coalesce((select jsonb_agg(jsonb_build_array(round(st_x(geom)::numeric,5), round(st_y(geom)::numeric,5), name) order by id)
              from labels where layer = 'district'), '[]'::jsonb),
    'net', '[]'::jsonb
  );
$$;

-- Headline numbers: totals, walkshed areas (km2) and the six largest gaps.
create or replace function summary_payload() returns jsonb
language sql stable set search_path = public, extensions as $$
  select jsonb_build_object(
    'total',   (select coalesce(sum(pop), 0) from villages),
    'areaAll', (select st_area(geom::geography) / 1e6 from boundary),
    '5', jsonb_build_object(
      'covered', (select coalesce(sum(c5), 0) from villages),
      'area',    (select st_area(geom::geography) / 1e6 from walksheds where minutes = 5),
      'gaps',    (select coalesce(jsonb_agg(jsonb_build_object('n', n, 'd', d, 'u', u)), '[]'::jsonb)
                  from (select name n, district d, pop - c5 u from villages order by pop - c5 desc limit 6) g)),
    '10', jsonb_build_object(
      'covered', (select coalesce(sum(c10), 0) from villages),
      'area',    (select st_area(geom::geography) / 1e6 from walksheds where minutes = 10),
      'gaps',    (select coalesce(jsonb_agg(jsonb_build_object('n', n, 'd', d, 'u', u)), '[]'::jsonb)
                  from (select name n, district d, pop - c10 u from villages order by pop - c10 desc limit 6) g))
  );
$$;

-- Re-derive coverage from the stored walksheds: population is spread evenly over each village,
-- so residents covered = population x share of village area inside the walkshed.
-- (EPSG:32748 = UTM zone 48S, accurate for Tangerang.)
create or replace function recompute_coverage() returns void
language plpgsql set search_path = public, extensions as $$
begin
  with w5  as (select st_makevalid(st_transform(geom, 32748)) g from walksheds where minutes = 5),
       w10 as (select st_makevalid(st_transform(geom, 32748)) g from walksheds where minutes = 10),
       s   as (select id, st_makevalid(st_transform(geom, 32748)) g from villages),
       r   as (select s.id,
                      st_area(s.g) a,
                      st_area(st_intersection(s.g, (select g from w5)))  a5,
                      st_area(st_intersection(s.g, (select g from w10))) a10
               from s)
  update villages v
     set f5  = least(1, coalesce(r.a5  / nullif(r.a, 0), 0)),
         f10 = least(1, coalesce(r.a10 / nullif(r.a, 0), 0))
    from r where r.id = v.id;
  update villages set c5 = pop * f5, c10 = pop * f10;
end $$;

revoke execute on function map_payload(), summary_payload(), recompute_coverage()
  from public, anon, authenticated;
