import { neon } from '@neondatabase/serverless';
import bcrypt from 'bcryptjs';

// Connexion créée à la demande (le build n'a pas besoin de la base)
let client;
const db = () => (client ||= neon(process.env.DATABASE_URL));
export const sql = (strings, ...values) => db()(strings, ...values);
sql.transaction = queries => db().transaction(queries);

// Crée les tables et les données de départ au premier appel : aucune commande à lancer
let ready;
export function init() {
  if (!ready) ready = setup().catch(e => { ready = null; throw e; });
  return ready;
}

async function setup() {
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL manquant');
  await sql.transaction([
    sql`create table if not exists users (
      id serial primary key, name text not null, email text unique not null, password text not null,
      phone text, address text, role text not null default 'CLIENT', created_at timestamptz not null default now())`,
    sql`create table if not exists categories (id serial primary key, name text unique not null)`,
    sql`create table if not exists products (
      id serial primary key, name text not null, description text not null default '',
      price numeric(10,3) not null, stock int not null default 0,
      images jsonb not null default '[]', colors jsonb not null default '[]', nicotine jsonb not null default '[]',
      specs text not null default '', active boolean not null default true,
      category_id int references categories(id) on delete set null, created_at timestamptz not null default now())`,
    sql`create table if not exists payment_methods (
      code text primary key, label text not null, info text not null default '', enabled boolean not null default false)`,
    sql`create table if not exists orders (
      id serial primary key, user_id int references users(id) on delete set null,
      customer_name text not null, phone text not null, address text not null,
      total numeric(10,3) not null, payment text not null, status text not null default 'PENDING',
      created_at timestamptz not null default now())`,
    sql`create table if not exists order_items (
      id serial primary key, order_id int not null references orders(id) on delete cascade,
      product_id int not null references products(id), name text not null, color text, nicotine text,
      quantity int not null, price numeric(10,3) not null)`,
    sql`create table if not exists reviews (
      id serial primary key, product_id int not null references products(id) on delete cascade,
      user_id int references users(id) on delete set null, name text not null,
      rating int not null check (rating between 1 and 5), text text not null,
      created_at timestamptz not null default now())`,
  ]);

  const [{ n }] = await sql`select count(*)::int as n from users where role = 'ADMIN'`;
  if (!n) {
    const email = process.env.ADMIN_EMAIL, pw = process.env.ADMIN_PASSWORD;
    if (!email || !pw) throw new Error('ADMIN_EMAIL et ADMIN_PASSWORD manquants');
    await sql`insert into users (name, email, password, role)
      values ('Admin', ${email.trim().toLowerCase()}, ${await bcrypt.hash(pw, 10)}, 'ADMIN')
      on conflict (email) do update set role = 'ADMIN'`;
  }
  await sql`insert into categories (name)
    select v from (values ('Portefeuilles'), ('Puffs')) t(v) where not exists (select 1 from categories)`;
  await sql`insert into payment_methods (code, label, info, enabled) values
    ('cod', 'Paiement à la livraison', '', true),
    ('bank', 'Virement bancaire', 'RIB : (à compléter dans Admin)', false),
    ('d17', 'D17 / Flouci', 'Numéro : (à compléter dans Admin)', false)
    on conflict do nothing`;
}
