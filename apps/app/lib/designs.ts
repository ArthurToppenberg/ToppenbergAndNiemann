// Server only: the saved designs. The whole team shares them. Callers check who is logged in, which
// also makes sure the database is ready.
import { pool } from "./db.ts";

export type Design = {
  id: number;
  name: string;
  /** The truss editor's design code, as it puts it in the address. */
  code: string;
  updatedAt: string;
  updatedBy: string | null;
};

export async function listDesigns(): Promise<Design[]> {
  const { rows } = await pool().query(`
    select designs.id, designs.name, designs.code, designs.updated_at, u.name as updated_by
    from designs left join "user" u on u.id = designs.updated_by
    order by designs.updated_at desc`);
  return rows.map((r) => ({ id: r.id, name: r.name, code: r.code, updatedAt: r.updated_at.toISOString(), updatedBy: r.updated_by }));
}

export async function insertDesign(name: string, code: string, userId: string): Promise<number> {
  const { rows } = await pool().query("insert into designs (name, code, created_by, updated_by) values ($1, $2, $3, $3) returning id", [name, code, userId]);
  return rows[0].id;
}

/** False if there is no such design (someone else deleted it). */
export async function updateDesign(id: number, change: { name: string } | { code: string }, userId: string): Promise<boolean> {
  const [column, value] = "name" in change ? ["name", change.name] : ["code", change.code];
  const { rowCount } = await pool().query(`update designs set ${column} = $1, updated_by = $2, updated_at = now() where id = $3`, [value, userId, id]);
  return !!rowCount;
}

export async function deleteDesign(id: number) {
  await pool().query("delete from designs where id = $1", [id]);
}
