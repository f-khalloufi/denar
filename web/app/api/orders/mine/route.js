import { route, listOrders } from '@/lib/server';

export const GET = route(async ({ user }) => listOrders(user.id), { auth: true });
