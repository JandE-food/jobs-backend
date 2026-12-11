import type { FastifyInstance } from "fastify";
import { pool } from "../lib/db.js";
import { requireUser } from "../lib/request-context.js";

const projection = `SELECT j.id, j.title, j.description, j.requirements, j.location,
  j.salary_range, j.work_mode, j.employment_type, j.shifts, j.status, j.created_at,
  c.name AS company_name, c.slug AS company_slug, j.created_by = $1 AS owned,
  EXISTS (SELECT 1 FROM job_bookmarks b WHERE b.job_id=j.id AND b.user_id=$1) AS saved,
  EXISTS (SELECT 1 FROM job_applications a WHERE a.job_id=j.id AND a.user_id=$1) AS applied,
  (SELECT count(*)::int FROM job_applications a WHERE a.job_id=j.id) AS applicants
  FROM jobs j JOIN companies c ON c.id=j.company_id`;
const params = { type: "object", properties: { id: { type: "integer", minimum: 1, maximum: Number.MAX_SAFE_INTEGER } }, required: ["id"] };
const idRoute = { schema: { params } };
type Id = { Params: { id: number } };
type Listing = {
  companyId: number; title: string; location: string; salary: string; description: string;
  requirements: string; mode: string; type: string; shifts: string[];
};
const text = (maxLength: number) => ({ type: "string", maxLength });
const requiredText = (maxLength: number) => ({ ...text(maxLength), pattern: "\\S" });
const listingBody = {
  type: "object", additionalProperties: false,
  required: ["companyId", "title", "location", "salary", "description", "requirements", "mode", "type", "shifts"],
  properties: {
    companyId: params.properties.id, title: requiredText(180), location: requiredText(180),
    salary: requiredText(100), description: text(5000), requirements: text(5000),
    mode: { enum: ["Remote", "Hybrid", "On-site"] }, type: { enum: ["Full-time", "Part-time", "Contract"] },
    shifts: { type: "array", maxItems: 3, uniqueItems: true, items: { enum: ["Morning", "Late", "Night"] } },
  },
};

export async function jobsRoutes(app: FastifyInstance) {
  app.addHook("onRequest", async (_request, reply) => { reply.header("Cache-Control", "private, no-store"); });
  app.get("/", async (req, reply) => {
    const user = await requireUser(req, reply);
    if (!user) return;
    const [jobs, profile] = await Promise.all([
      pool.query(`${projection} WHERE j.status='published' ORDER BY j.created_at DESC, j.id DESC`, [user.id]),
      pool.query("SELECT skills FROM profiles WHERE user_id=$1", [user.id]),
    ]);
    return { jobs: jobs.rows, skills: profile.rows[0]?.skills ?? [] };
  });
  app.get<Id>("/:id", idRoute, async (req, reply) => {
    const user = await requireUser(req, reply);
    if (!user) return;
    const { rows } = await pool.query(`${projection} WHERE j.id=$2 AND (j.status='published' OR j.created_by=$1)`, [user.id, req.params.id]);
    return rows.length ? rows[0] : reply.code(404).send({ error: "This role is no longer listed." });
  });
  app.get("/mine", async (req, reply) => {
    const user = await requireUser(req, reply);
    if (!user) return;
    const [jobs, companies] = await Promise.all([
      pool.query(`${projection} WHERE j.created_by=$1 ORDER BY j.created_at DESC, j.id DESC`, [user.id]),
      pool.query("SELECT id, name FROM companies WHERE created_by=$1 ORDER BY name", [user.id]),
    ]);
    return { jobs: jobs.rows, companies: companies.rows };
  });
  app.post<{ Body: { name: string; slug: string } }>("/companies", { schema: { body: {
    type: "object", additionalProperties: false, required: ["name", "slug"],
    properties: { name: requiredText(180), slug: { ...text(100), pattern: "^[a-z0-9]+(-[a-z0-9]+)*$" } },
  } } }, async (req, reply) => {
    const user = await requireUser(req, reply);
    if (!user) return;
    const { rows } = await pool.query(`INSERT INTO companies (name, slug, created_by)
      VALUES ($1,$2,$3) ON CONFLICT (slug) DO NOTHING RETURNING id, name`,
    [req.body.name.trim(), req.body.slug, user.id]);
    return rows.length ? reply.code(201).send(rows[0]) : reply.code(409).send({ error: "That company URL slug is already in use." });
  });
  app.post<{ Body: Listing }>("/", { schema: { body: listingBody } }, async (req, reply) => {
    const user = await requireUser(req, reply);
    if (!user) return;
    const b = req.body;
    const { rows } = await pool.query(`INSERT INTO jobs
      (company_id, created_by, title, location, salary_range, description, requirements, work_mode, employment_type, shifts, status)
      SELECT id,$1,$3,$4,$5,$6,$7,$8,$9,$10,'published' FROM companies WHERE created_by=$1 AND id=$2 RETURNING id`,
    [user.id, b.companyId, b.title.trim(), b.location.trim(), b.salary.trim(), b.description.trim(), b.requirements.trim(), b.mode, b.type, b.shifts]);
    return rows.length ? reply.code(201).send(rows[0]) : reply.code(404).send({ error: "Company not found." });
  });
  app.patch<Id & { Body: { status: string } }>("/:id/status", { schema: { params, body: {
    type: "object", required: ["status"], properties: { status: { enum: ["published", "paused", "closed"] } },
  } } }, async (req, reply) => {
    const user = await requireUser(req, reply);
    if (!user) return;
    const { rowCount } = await pool.query("UPDATE jobs SET status=$3, updated_at=now() WHERE id=$2 AND created_by=$1", [user.id, req.params.id, req.body.status]);
    return rowCount ? reply.code(204).send() : reply.code(404).send({ error: "Listing not found." });
  });
  app.get<Id>("/:id/applicants", idRoute, async (req, reply) => {
    const user = await requireUser(req, reply);
    if (!user) return;
    const { rows } = await pool.query(`SELECT (
      SELECT coalesce(json_agg(json_build_object('full_name', u.full_name, 'created_at', a.created_at)
        ORDER BY a.created_at DESC, a.user_id), '[]') FROM job_applications a
      JOIN users u ON u.id=a.user_id WHERE a.job_id=j.id AND u.deleted_at IS NULL
    ) AS applicants FROM jobs j WHERE j.created_by=$1 AND j.id=$2`, [user.id, req.params.id]);
    return rows[0] ?? reply.code(404).send({ error: "Listing not found." });
  });
  for (const [action, table] of [["save", "job_bookmarks"], ["apply", "job_applications"]] as const) {
    app.put<Id>(`/:id/${action}`, idRoute, async (req, reply) => {
      const user = await requireUser(req, reply);
      if (!user) return;
      const { rows } = await pool.query(`WITH eligible AS (
        SELECT id FROM jobs WHERE id=$2 AND status='published' ${action === "apply" ? "AND created_by IS DISTINCT FROM $1" : ""} FOR SHARE
      ), record AS (INSERT INTO ${table} (job_id,user_id) SELECT id,$1 FROM eligible ON CONFLICT DO NOTHING)
      SELECT id FROM eligible`, [user.id, req.params.id]);
      return rows.length ? reply.code(204).send() : reply.code(409).send({ error: "This role is not available for that action." });
    });
  }
  app.delete<Id>("/:id/save", idRoute, async (req, reply) => {
    const user = await requireUser(req, reply);
    if (!user) return;
    await pool.query("DELETE FROM job_bookmarks WHERE user_id=$1 AND job_id=$2", [user.id, req.params.id]);
    return reply.code(204).send();
  });
}
