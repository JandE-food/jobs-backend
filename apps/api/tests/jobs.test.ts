import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

if (process.env.JOBS_TEST_DATABASE_URL) process.env.DATABASE_URL = process.env.JOBS_TEST_DATABASE_URL;

test("board routes require a session on the URLs used by the web client", async () => {
  const { buildApp } = await import("../src/app.js");
  const app = buildApp({ initializeDb: false });
  try {
    for (const [method, url] of [["GET", "/job-board"], ["GET", "/job-board/mine"],
      ["GET", "/job-board/1"], ["PUT", "/job-board/1/save"], ["PUT", "/job-board/1/apply"],
      ["DELETE", "/job-board/1/save"], ["GET", "/job-board/1/applicants"]] as const) {
      const response = await app.inject({ method, url });
      assert.equal(response.statusCode, 401, `${method} ${url}`);
      assert.equal(response.headers["cache-control"], "private, no-store");
    }
  } finally { await app.close(); }
});

// Use a disposable, empty database: the application's initializer creates its seed accounts.
test("two professionals can offer and apply without switching roles", { skip: !process.env.JOBS_TEST_DATABASE_URL }, async () => {
  const { buildApp } = await import("../src/app.js");
  const { pool } = await import("../src/lib/db.js");
  const { signAuthToken } = await import("../src/lib/auth.js");
  const app = buildApp();
  try {
    assert.equal((await pool.query("SELECT to_regclass('users') AS existing")).rows[0].existing, null, "Test requires a fresh database");
    await app.ready();
    const migration = await readFile(new URL("../migrations/jobs-board.sql", import.meta.url), "utf8");
    await pool.query(migration);
    async function call(method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE", path: string, userId: number, expected: number, payload?: Record<string, unknown>) {
      const headers = userId ? { authorization: `Bearer ${signAuthToken({ userId, role: "", email: "", fullName: "" })}` } : {};
      const res = await app.inject({ method, url: `/job-board${path}`, headers, payload });
      assert.equal(res.statusCode, expected, `${method} ${path}: ${res.body}`);
      return res.body ? res.json() : null;
    }
    await call("GET", "/", 0, 401);
    const owner = 3, applicant = 2;
    const accounts = await pool.query("SELECT role, enabled_roles FROM users WHERE id IN ($1,$2)", [owner, applicant]);
    assert.equal(accounts.rowCount, 2);
    for (const account of accounts.rows) {
      assert.equal(account.role, "professional");
      assert.deepEqual(account.enabled_roles, ["professional"]);
    }
    assert.deepEqual(await call("GET", "/mine", owner, 200), { jobs: [], companies: [] });
    const company = { name: "York Shifts", slug: "york-shifts" };
    await call("POST", "/companies", 0, 401, company);
    const { id: companyId } = await call("POST", "/companies", owner, 201, company);
    await call("POST", "/companies", applicant, 409, company);
    const listing = { companyId, title: "Shift supervisor", location: "York", salary: "GBP 24 / hour",
      description: "Coordinate shifts", requirements: "Scheduling", mode: "On-site", type: "Part-time", shifts: ["Morning"] };
    const headers = { authorization: `Bearer ${signAuthToken({ userId: owner, role: "professional", email: "", fullName: "" })}` };
    for (const url of ["/companies", "/jobs"]) {
      assert.equal((await app.inject({ method: "POST", url, headers, payload: {} })).statusCode, 403);
    }
    await call("POST", "/", 0, 401, listing);
    await call("POST", "/", applicant, 404, listing);
    const { id } = await call("POST", "/", owner, 201, listing);
    const mine = await call("GET", "/mine", owner, 200);
    assert.deepEqual(mine.companies, [{ id: companyId, name: company.name }]);
    assert.deepEqual(mine.jobs.map((job: { id: string }) => job.id), [id]);
    assert.deepEqual(await call("GET", "/mine", applicant, 200), { jobs: [], companies: [] });
    const path = `/${id}`;
    const posted = await call("GET", path, applicant, 200);
    assert.equal(posted.work_mode, listing.mode);
    assert.deepEqual(posted.shifts, listing.shifts);
    await call("PUT", `${path}/apply`, owner, 409);
    await call("POST", "", owner, 400, { ...listing, title: " " });
    await call("PUT", `${path}/save`, applicant, 204);
    await call("PUT", `${path}/apply`, applicant, 204);
    await pool.query(migration);
    await call("PUT", `${path}/apply`, applicant, 204);
    const detail = await call("GET", path, applicant, 200);
    assert.equal(detail.applicants, 1);
    assert.ok(detail.saved && detail.applied);
    assert.equal((await call("GET", path, owner, 200)).saved, false);
    await call("DELETE", `${path}/save`, applicant, 204);
    assert.equal((await call("GET", path, applicant, 200)).saved, false);
    assert.equal((await call("GET", `${path}/applicants`, owner, 200)).applicants.length, 1);
    await call("GET", `${path}/applicants`, applicant, 404);
    await call("PATCH", `${path}/status`, applicant, 404, { status: "closed" });
    await call("PATCH", `${path}/status`, 0, 401, { status: "closed" });
    for (const status of ["paused", "published", "closed", "published"]) {
      await call("PATCH", `${path}/status`, owner, 204, { status });
      assert.equal((await call("GET", path, owner, 200)).status, status);
      const { jobs } = await call("GET", "/", applicant, 200);
      assert.equal(jobs.some((j: { id: string }) => j.id === id), status === "published");
      const directory = (await app.inject(`/companies/${posted.company_slug}`)).json();
      const publicJobs = (await app.inject("/jobs")).json().jobs;
      for (const entries of [directory.company.jobs, publicJobs]) {
        assert.equal(entries.some((j: { id: string }) => j.id === id), status === "published");
      }
      if (status !== "published") {
        await call("GET", path, applicant, 404);
        await call("PUT", `${path}/apply`, applicant, 409);
      }
    }
    assert.equal((await call("GET", path, applicant, 200)).applied, true);
  } finally {
    await app.close();
    await pool.end();
  }
});
