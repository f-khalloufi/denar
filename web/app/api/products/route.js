import { sql } from '@/lib/db';
import { route, productRows, productOut, readProduct } from '@/lib/server';

export const GET = route(async () => (await productRows(null)).map(productOut));

export const POST = route(async ({ body }) => {
  const p = await readProduct(body);
  const [r] = await sql`insert into products (name, description, price, stock, images, colors, nicotine, specs, category_id)
    values (${p.name}, ${p.description}, ${p.price}, ${p.stock}, ${JSON.stringify(p.images)}::jsonb,
      ${JSON.stringify(p.colors)}::jsonb, ${JSON.stringify(p.nicotine)}::jsonb, ${p.specs}, ${p.categoryId}) returning id`;
  return productOut((await productRows(r.id))[0]);
}, { admin: true });
