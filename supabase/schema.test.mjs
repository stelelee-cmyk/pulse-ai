// Runs schema.sql on a throwaway Postgres and tries to cheat it.
// npm i --no-save @electric-sql/pglite && node supabase/schema.test.mjs
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';

const A = '11111111-1111-1111-1111-111111111111', B = '22222222-2222-2222-2222-222222222222';
const db = new PGlite();

// the parts of Supabase the schema leans on
await db.exec(`
  create role anon; create role authenticated;
  create schema auth; create table auth.users (id uuid primary key, raw_user_meta_data jsonb);
  create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
  grant usage on schema auth, public to anon, authenticated;
  alter default privileges in schema public grant all on tables to anon, authenticated;`);
await db.exec(readFileSync(new URL('schema.sql', import.meta.url), 'utf8'));
await db.exec(`insert into auth.users values ('${A}', '{"name": "  Ana  "}'), ('${B}', null)`);

async function as(role, uid, sql) {
  await db.exec(`set role ${role}; set test.uid = '${uid}'`);
  try { return (await db.query(sql)).rows; } finally { await db.exec('reset role'); }
}
const refused = (role, uid, sql) => assert.rejects(as(role, uid, sql), /permission denied/, sql);
const row = async (id, what = 'plan, wanted_plan') => (await db.query(`select ${what} from public.profiles where id = '${id}'`)).rows[0];

assert.deepEqual(await row(A), { plan: 'free', wanted_plan: null }, 'a new account starts on Free');
assert.equal((await as('authenticated', A, 'select * from public.profiles')).length, 1, 'people see only their own row');

await as('authenticated', A, `update public.profiles set wanted_plan = 'pro'`);
assert.deepEqual(await row(A), { plan: 'free', wanted_plan: 'pro' }, 'asking for Pro is noted, the plan stays Free');
assert.deepEqual(await row(B), { plan: 'free', wanted_plan: null }, 'nobody else changes');

await refused('authenticated', A, `update public.profiles set plan = 'max'`);
await refused('authenticated', A, `insert into public.profiles (id, plan) values ('${A}', 'max')`);
await refused('authenticated', A, 'delete from public.profiles');
await refused('anon', '', 'select * from public.profiles');
await assert.rejects(as('authenticated', A, `update public.profiles set wanted_plan = 'gold'`), /check constraint/);

const PIC = 'data:image/jpeg;base64,/9j/4AAQSkZJRg==';
assert.deepEqual(await row(A, 'name, photo'), { name: 'Ana', photo: null }, 'the name given at sign-up is kept, without the spaces around it');
await as('authenticated', A, `update public.profiles set name = 'Ana B.', photo = '${PIC}'`);
assert.deepEqual(await row(A, 'name, photo'), { name: 'Ana B.', photo: PIC }, 'people can change their own name and picture');
assert.deepEqual(await row(B, 'name, photo'), { name: null, photo: null }, 'and nobody else’s');
for (const bad of [`name = ''`, `name = repeat('a', 61)`, `photo = 'https://example.com/me.jpg'`, `photo = 'data:image/svg+xml;base64,PHN2Zz4='`, `photo = '${PIC}" onerror="x'`, `photo = 'data:image/jpeg;base64,' || repeat('A', 100000)`])
  await assert.rejects(as('authenticated', A, `update public.profiles set ${bad}`), /check constraint/, bad);

const odd = '33333333-3333-3333-3333-333333333333';
for (const [given, kept] of [['   ', null], ['x'.repeat(80), 'x'.repeat(60)], [{ a: 1 }, '{"a": 1}'], [7, '7']]) {
  await db.query('insert into auth.users values ($1, $2)', [odd, JSON.stringify({ name: given })]);
  assert.equal((await row(odd, 'name')).name, kept, 'a strange name never blocks a sign-up');
  await db.exec(`delete from auth.users where id = '${odd}'`);
}

await db.exec(`delete from auth.users where id = '${B}'`);
assert.equal(await row(B), undefined, 'deleting an account deletes its row');
console.log('schema.sql: all checks passed');
