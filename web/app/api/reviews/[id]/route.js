import { sql } from '@/lib/db';
import { route } from '@/lib/server';

export const DELETE = route(async ({ params }) => {
  await sql`delete from reviews where id = ${Number(params.id)}`;
  return { ok: true };
}, { admin: true });
