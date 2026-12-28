import { put } from '@vercel/blob';
import { route, bad, MAX_IMAGES } from '@/lib/server';

// Photos des produits : stockées sur Vercel Blob (4 Mo maximum par envoi sur Vercel)
export const POST = route(async ({ req }) => {
  const files = (await req.formData()).getAll('images').slice(0, MAX_IMAGES);
  const urls = [];
  for (const f of files) {
    if (!f.type?.startsWith('image/') || f.size > 4 * 1024 * 1024) throw bad('Images uniquement, 4 Mo maximum');
    const name = `products/${f.name || 'photo'}`.replace(/[^\w./-]/g, '_');
    const { url } = await put(name, f, { access: 'public', addRandomSuffix: true });
    urls.push(url);
  }
  return { urls };
}, { admin: true });
