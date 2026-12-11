import type { FastifyInstance } from "fastify";
import { pool } from "../lib/db.js";
import { requireUser } from "../lib/request-context.js";

type Slots = Record<string, ("morning" | "late" | "night")[]>;
const path = "/profile/shift-availability";

export function registerShiftAvailability(app: FastifyInstance) {
  app.get(path, async (request, reply) => {
    const user = await requireUser(request, reply);
    if (!user) return;
    reply.header("Cache-Control", "private, no-store");
    const { rows } = await pool.query(
      `SELECT to_char(day, 'YYYY-MM-DD') AS day, shifts
       FROM profile_shift_availability WHERE user_id = $1`, [user.id],
    );
    return { slots: Object.fromEntries(rows.map(row => [row.day, row.shifts])) };
  });

  app.patch<{ Body: { slots: Slots } }>(path, {
    schema: {
      body: {
        type: "object", required: ["slots"], additionalProperties: false,
        properties: {
          slots: {
            type: "object", minProperties: 1, maxProperties: 3660,
            propertyNames: { type: "string", format: "date", pattern: "^[1-9][0-9]{3}-[0-9]{2}-[0-9]{2}$" },
            additionalProperties: {
              type: "array", uniqueItems: true, maxItems: 3,
              items: { type: "string", enum: ["morning", "late", "night"] },
            },
          },
        },
      },
    },
  }, async (request, reply) => {
    const user = await requireUser(request, reply);
    if (!user) return;
    // Only replace edited days; an empty array explicitly overrides the default pattern.
    await pool.query(
      `INSERT INTO profile_shift_availability (user_id, day, shifts)
       SELECT $1, key::date, value FROM jsonb_each($2::jsonb) ORDER BY key
       ON CONFLICT (user_id, day) DO UPDATE SET shifts = EXCLUDED.shifts`,
      [user.id, JSON.stringify(request.body.slots)],
    );
    return reply.code(204).send();
  });
}
