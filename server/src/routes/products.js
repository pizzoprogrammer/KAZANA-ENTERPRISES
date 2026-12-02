import { Router } from 'express';
import { z } from 'zod';
import { q, tx } from '../db.js';
import { CATS } from '../config.js';
import { HttpError } from '../util.js';

const SQL = `SELECT p.*, COALESCE(json_object_agg(s.size, s.price ORDER BY s.price) FILTER (WHERE s.size IS NOT NULL), '{}'::json) AS sizes
  FROM products p LEFT JOIN product_sizes s ON s.product_id = p.id`;

const toApi = (r) => ({
  id: r.id, name: r.name, cat: r.category, d: r.description, col: r.color, img: r.image_url,
  hot: r.hot, off: r.discount_pct, spec: [r.material, r.thickness, r.warranty], sizes: r.sizes, active: r.active,
});

export const listProducts = async (all = false) =>
  (await q(`${SQL} ${all ? '' : 'WHERE p.active'} GROUP BY p.id ORDER BY p.id`)).rows.map(toApi);

export const ProductIn = z.object({
  name: z.string().trim().min(2).max(120),
  cat: z.enum(CATS),
  d: z.string().max(1000).default(''),
  col: z.string().regex(/^#[0-9a-f]{6}$/i).default('#d6dccf'),
  hot: z.boolean().default(false),
  off: z.number().int().min(0).max(80).default(0),
  spec: z.tuple([z.string().max(120), z.string().max(120), z.string().max(120)]).default(['', '', '']),
  sizes: z.record(z.string().min(1).max(20), z.number().int().positive().max(1_000_000))
    .refine((o) => Object.keys(o).length > 0, 'At least one size is required'),
});

export async function saveProduct(id, d) {
  return tx(async (c) => {
    const v = [d.name, d.cat, d.d, d.col, d.hot, d.off, d.spec[0], d.spec[1], d.spec[2]];
    if (id) {
      const r = await c.query(
        `UPDATE products SET name=$1, category=$2, description=$3, color=$4, hot=$5, discount_pct=$6, material=$7, thickness=$8, warranty=$9 WHERE id=$10`,
        [...v, id]);
      if (!r.rowCount) throw new HttpError(404, 'Product not found');
    } else {
      id = (await c.query(
        `INSERT INTO products (name, category, description, color, hot, discount_pct, material, thickness, warranty)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING id`, v)).rows[0].id;
    }
    await c.query('DELETE FROM product_sizes WHERE product_id = $1', [id]);
    for (const [size, price] of Object.entries(d.sizes))
      await c.query('INSERT INTO product_sizes (product_id, size, price) VALUES ($1,$2,$3)', [id, size, price]);
    return id;
  });
}

const r = Router();
r.get('/', async (_req, res) => res.json(await listProducts()));
r.get('/:id', async (req, res) => {
  const p = (await listProducts()).find((x) => x.id === Number(req.params.id));
  if (!p) throw new HttpError(404, 'Product not found');
  res.json(p);
});
export default r;
