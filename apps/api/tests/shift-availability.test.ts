import assert from "node:assert/strict";
import test from "node:test";

test("shift edits reload by account and preserve untouched days", {
  skip: !process.env.AVAILABILITY_TEST_DATABASE_URL,
}, async () => {
  process.env.DATABASE_URL = process.env.AVAILABILITY_TEST_DATABASE_URL;
  const { buildApp } = await import("../src/app.js");
  const { pool } = await import("../src/lib/db.js");
  const { signAuthToken } = await import("../src/lib/auth.js");
  const app = buildApp();
  const url = "/profile/shift-availability";
  const headersFor = (userId: number) => ({
    authorization: `Bearer ${signAuthToken({ userId, role: "", email: "", fullName: "" })}`,
  });
  const write = (slots: Record<string, string[]>, headers?: Record<string, string>) =>
    app.inject({ method: "PATCH", url, headers, payload: { slots } });
  const read = async (id: number) => {
    const response = await app.inject({ method: "GET", url, headers: headersFor(id) });
    assert.equal(response.statusCode, 200, response.body);
    return response.json().slots;
  };
  try {
    assert.equal((await pool.query("SELECT to_regclass('users') AS existing")).rows[0].existing,
      null, "Use an empty disposable database");
    await app.ready();
    const { rows: [first, second] } = await pool.query("SELECT id FROM users ORDER BY id LIMIT 2");
    const headers = headersFor(Number(first.id));
    const slots = { "2031-04-14": ["night"], "2031-04-15": ["morning", "late"] };
    assert.equal((await app.inject({ method: "GET", url })).statusCode, 401);
    assert.equal((await write(slots)).statusCode, 401);
    assert.equal((await write(slots, headers)).statusCode, 204);
    assert.deepEqual(await read(Number(first.id)), slots);
    assert.equal((await write({ "2031-04-14": [] }, headers)).statusCode, 204);
    assert.equal((await write({ "2031-04-15": ["unrecognized"] }, headers)).statusCode, 400);
    assert.deepEqual(await read(Number(first.id)), { ...slots, "2031-04-14": [] });
    assert.deepEqual(await read(Number(second.id)), {});
  } finally {
    await app.close();
    await pool.end();
  }
});
