import { sql } from '@/lib/db';
import { route, bad } from '@/lib/server';

export const GET = route(async () => sql`select id, name from categories order by id`);

export const POST = route(async ({ body }) => {
  const name = String(body.name || '').trim();
  if (!name) throw bad('Nom requis');
  const [c] = await sql`insert into categories (name) values (${name}) returning id, name`;
  return c;
}, { admin: true });
