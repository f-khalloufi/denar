import { route, listProducts, createProduct } from '@/lib/server';

export const GET = route(async () => listProducts());
export const POST = route(async ({ body }) => createProduct(body), { admin: true });
