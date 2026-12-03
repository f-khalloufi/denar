import { col, createDoc, row } from '@/lib/db';
import { route, bad } from '@/lib/server';

export const GET = route(async () =>
  (await col('categories').get()).docs.map(row).sort((a, b) => a.id - b.id));

export const POST = route(async ({ body }) => {
  const name = String(body.name || '').trim();
  if (!name) throw bad('Nom requis');
  if (!(await col('categories').where('name', '==', name).limit(1).get()).empty) throw bad('Cette valeur existe déjà', 409);
  return { id: await createDoc('categories', { name }), name };
}, { admin: true });
