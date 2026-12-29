import { readFile, readdir } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';
import { beforeAll, afterAll, describe, expect, it } from 'vitest';

const alice = '10000000-0000-4000-8000-000000000001';
const bob = '10000000-0000-4000-8000-000000000002';
const carol = '10000000-0000-4000-8000-000000000003';
const stagedTables = ['time_logs', 'daily_records', 'friendships', 'blocks', 'groups', 'memberships', 'group_invites', 'messages', 'edit_history', 'removal_votes', 'removal_vote_eligibility', 'ballots', 'reports'];
let db;

async function asUser(userId, sql, params = [], { anonymous = false, role = 'authenticated' } = {}) {
  return db.transaction(async (tx) => {
    await tx.exec(role === 'anon' ? 'set local role anon' : 'set local role authenticated');
    await tx.query("select set_config('request.jwt.claims', $1, true)", [JSON.stringify({ sub: userId, is_anonymous: anonymous })]);
    return tx.query(sql, params);
  });
}

beforeAll(async () => {
  db = new PGlite();
  // Real PostgreSQL via WASM; only Supabase's auth schema/roles are simulated.
  await db.exec(`
    create role anon nologin;
    create role authenticated nologin;
    create role service_role nologin;
    create schema auth;
    create table auth.users (id uuid primary key, email text);
    create function auth.uid() returns uuid language sql stable as $$
      select (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub')::uuid;
    $$;
    create function auth.jwt() returns jsonb language sql stable as $$
      select coalesce(nullif(current_setting('request.jwt.claims', true), '')::jsonb, '{}'::jsonb);
    $$;
    grant usage on schema public, auth to anon, authenticated, service_role;
    alter default privileges in schema public grant all on tables to anon, authenticated;
  `);
  const migrationDirectory = new URL('../supabase/migrations/', import.meta.url);
  const migrations = (await readdir(migrationDirectory)).filter((name) => name.endsWith('.sql')).sort();
  for (const migration of migrations) {
    await db.exec(await readFile(new URL(migration, migrationDirectory), 'utf8'));
  }
  await db.query('insert into auth.users(id) values ($1), ($2), ($3)', [alice, bob, carol]);
  await asUser(alice, "select public.onboard_profile('alice_1', 'Alice', 'Asia/Manila', true)");
  await asUser(bob, "select public.onboard_profile('bob_1', 'Bob', 'UTC', true)");
});

afterAll(async () => { await db?.close(); });

describe('migration and database-enforced permissions', () => {
  it('enables row-level security on every application table', async () => {
    const result = await db.query("select relname, relrowsecurity from pg_class join pg_namespace on pg_namespace.oid = relnamespace where nspname = 'public' and relkind = 'r'");
    expect(result.rows).toHaveLength(15);
    expect(result.rows.every((row) => row.relrowsecurity)).toBe(true);
  });

  it('returns only the caller profile even when all profiles are requested directly', async () => {
    const { rows } = await asUser(alice, 'select id, username from public.profiles');
    expect(rows).toEqual([{ id: alice, username: 'alice_1' }]);
    const targeted = await asUser(alice, 'select * from public.profiles where id = $1', [bob]);
    expect(targeted.rows).toEqual([]);
  });

  it('limits role reads to the owner and prevents self-promotion', async () => {
    await db.query("insert into public.workspace_roles(user_id, role) values ($1, 'supervisor')", [alice]);
    expect((await asUser(alice, 'select role from public.workspace_roles')).rows).toEqual([{ role: 'supervisor' }]);
    expect((await asUser(bob, 'select role from public.workspace_roles')).rows).toEqual([]);
    expect((await asUser(alice, 'select role from public.workspace_roles', [], { anonymous: true })).rows).toEqual([]);
    await expect(asUser(null, 'select * from public.workspace_roles', [], { role: 'anon' })).rejects.toMatchObject({ code: '42501' });
    for (const sql of ["insert into public.workspace_roles(user_id, role) values (auth.uid(), 'administrator')", "update public.workspace_roles set role = 'administrator'", 'delete from public.workspace_roles']) {
      await expect(asUser(alice, sql)).rejects.toMatchObject({ code: '42501' });
    }
    expect((await asUser(alice, 'select id from public.profiles')).rows).toEqual([{ id: alice }]);
  });

  it('keeps username-to-email lookup server-only and follows the current Auth address', async () => {
    for (const role of ['anon', 'authenticated']) {
      await expect(asUser(alice, "select public.resolve_username_login('alice_1')", [], { role })).rejects.toMatchObject({ code: '42501' });
    }
    await db.query('update auth.users set email = $1 where id = $2', ['current@example.invalid', alice]);
    const lookup = await db.transaction(async (tx) => {
      await tx.exec('set local role service_role');
      return tx.query("select public.resolve_username_login(' ALICE_1 ') as email, public.resolve_username_login('missing_user') as missing");
    });
    expect(lookup.rows).toEqual([{ email: 'current@example.invalid', missing: null }]);
  });

  it('denies unauthenticated profile reads and RPC execution', async () => {
    await expect(asUser(null, 'select * from public.profiles', [], { role: 'anon' })).rejects.toMatchObject({ code: '42501' });
    await expect(asUser(null, "select public.onboard_profile('eve', 'Eve', 'UTC', true)", [], { role: 'anon' })).rejects.toMatchObject({ code: '42501' });
  });

  it('does not treat an anonymous Auth account as a signed-in user', async () => {
    const { rows } = await asUser(alice, 'select * from public.profiles', [], { anonymous: true });
    expect(rows).toEqual([]);
    await expect(asUser(carol, "select public.onboard_profile('carol', 'Carol', 'UTC', true)", [], { anonymous: true })).rejects.toMatchObject({ code: '42501' });
  });

  it.each([
    "update public.profiles set display_name = 'Forged'",
    'delete from public.profiles',
    "insert into public.profiles(id, username, display_name) values (auth.uid(), 'forged', 'Forged')",
  ])('denies direct profile writes: %s', async (sql) => {
    await expect(asUser(alice, sql)).rejects.toMatchObject({ code: '42501' });
  });

  it.each(stagedTables)('keeps the staged %s table inaccessible to clients', async (table) => {
    await expect(asUser(alice, `select * from public.${table}`)).rejects.toMatchObject({ code: '42501' });
    await expect(asUser(null, `select * from public.${table}`, [], { role: 'anon' })).rejects.toMatchObject({ code: '42501' });
    await expect(asUser(alice, `insert into public.${table} default values`)).rejects.toMatchObject({ code: '42501' });
  });

  it('preserves caller ownership when updating a profile', async () => {
    const { rows } = await asUser(alice, "select (public.update_my_profile('Alice Updated', 'Asia/Tokyo')).*");
    expect(rows[0]).toMatchObject({ id: alice, username: 'alice_1', display_name: 'Alice Updated', time_zone: 'Asia/Tokyo' });
    const other = await asUser(bob, 'select display_name from public.profiles');
    expect(other.rows).toEqual([{ display_name: 'Bob' }]);
  });

  it('validates username uniqueness and normalization in SQL', async () => {
    await expect(asUser(carol, "select public.onboard_profile('  ALICE_1  ', 'Carol', 'UTC', true)")).rejects.toMatchObject({ code: '23505' });
  });

  it.each([
    ["select public.onboard_profile('carol', 'Carol', 'UTC', false)", '22023'],
    ["select public.onboard_profile('carol', 'Carol', 'UTC', null)", '22023'],
    ["select public.onboard_profile('carol', 'Carol', 'Invalid/Zone', true)", '22023'],
    ["select public.onboard_profile('bad name', 'Carol', 'UTC', true)", '23514'],
    ["select public.onboard_profile('carol', '   ', 'UTC', true)", '23514'],
  ])('validates onboarding even when Express is bypassed', async (sql, code) => {
    await expect(asUser(carol, sql)).rejects.toMatchObject({ code });
  });

  it('validates profile updates in SQL', async () => {
    await expect(asUser(alice, "select public.update_my_profile('Alice', 'Invalid/Zone')")).rejects.toMatchObject({ code: '22023' });
    await expect(asUser(alice, "select public.update_my_profile(' ', 'UTC')")).rejects.toMatchObject({ code: '23514' });
    await expect(asUser(carol, "select public.update_my_profile('Carol', 'UTC')")).rejects.toMatchObject({ code: 'P0002' });
  });

  it('creates the identity and consent timestamp server-side and makes retries idempotent', async () => {
    const { rows } = await asUser(carol, "select (public.onboard_profile(' CAROL_1 ', ' Carol ', 'Asia/Manila', true)).*");
    expect(rows[0]).toMatchObject({ id: carol, username: 'carol_1', display_name: 'Carol', privacy_version: '2026-12-29' });
    expect(Math.abs(Date.now() - new Date(rows[0].privacy_accepted_at).getTime())).toBeLessThan(10_000);
    const again = await asUser(carol, "select (public.onboard_profile('carol_1', 'Carol', 'Asia/Manila', true)).*");
    expect(again.rows).toEqual(rows);
    const changed = await asUser(carol, "select (public.update_my_profile('Caroline', 'UTC')).*");
    expect(changed.rows[0].privacy_accepted_at).toEqual(rows[0].privacy_accepted_at);
    expect(changed.rows[0].privacy_version).toEqual(rows[0].privacy_version);
  });
});
