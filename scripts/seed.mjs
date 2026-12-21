// One-off loader: copies the data embedded in the old index.html (data/D.json) into Supabase.
// Usage: npm run seed   (needs DATABASE_URL in .env.local; Node >= 20.6)
import fs from 'node:fs';
import pg from 'pg';

const D = JSON.parse(fs.readFileSync(new URL('../data/D.json', import.meta.url), 'utf8'));
if (!process.env.DATABASE_URL) throw new Error('Set DATABASE_URL in .env.local');

const client = new pg.Client({ connectionString: process.env.DATABASE_URL, ssl: { rejectUnauthorized: false } });
await client.connect();

const geom = (expr) => `st_multi(st_force2d(st_setsrid(st_geomfromgeojson(${expr}), 4326)))`;
const J = (v) => JSON.stringify(v);

try {
  await client.query('begin');
  await client.query('set local search_path = public, extensions');
  await client.query('truncate villages, stops, walksheds, boundary, lines, labels restart identity');

  await client.query(`
    insert into villages (name, district, regency, pop, c5, c10, f5, f10, geom)
    select f->'properties'->>'n', f->'properties'->>'d', f->'properties'->>'k',
           (f->'properties'->>'pop')::float8, (f->'properties'->>'c5')::float8, (f->'properties'->>'c10')::float8,
           (f->'properties'->>'f5')::float8, (f->'properties'->>'f10')::float8,
           ${geom("(f->'geometry')::text")}
    from jsonb_array_elements($1::jsonb) f`, [J(D.v.features)]);

  await client.query(`
    insert into stops (name, type, geom)
    select e->>3, e->>2, st_setsrid(st_makepoint((e->>0)::float8, (e->>1)::float8), 4326)
    from jsonb_array_elements($1::jsonb) e`, [J(D.nodes)]);

  for (const [minutes, g] of [[5, D.i5], [10, D.i10]]) {
    await client.query(`insert into walksheds (minutes, geom) values ($1, ${geom('$2::text')})`, [minutes, J(g)]);
  }
  await client.query(`insert into boundary (id, geom) values (1, ${geom('$1::text')})`, [J(D.bd)]);

  const lineSets = { city: D.city, district: D.dist, major1: D.maj[0], major2: D.maj[1], major3: D.maj[2] };
  for (const [layer, arr] of Object.entries(lineSets)) {
    await client.query(`
      insert into lines (layer, geom)
      select $1::text, ${geom('g::text')} from jsonb_array_elements($2::jsonb) g`, [layer, J(arr)]);
  }
  for (const [layer, arr] of [['city', D.cl], ['district', D.dl]]) {
    await client.query(`
      insert into labels (layer, name, geom)
      select $1::text, e->>2, st_setsrid(st_makepoint((e->>0)::float8, (e->>1)::float8), 4326)
      from jsonb_array_elements($2::jsonb) e`, [layer, J(arr)]);
  }
  await client.query('commit');

  const { rows } = await client.query(`
    select (select count(*) from villages) villages, (select count(*) from stops) stops,
           (select count(*) from lines) lines, (select count(*) from labels) labels`);
  console.log('Seeded:', rows[0]);
} catch (e) {
  await client.query('rollback');
  console.error(e);
  process.exitCode = 1;
} finally {
  await client.end();
}
