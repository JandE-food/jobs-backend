# Jobs board rollout

Apply `jobs-board.sql` as a release step, not on each web request. The API image
does not include the migrations directory. Run these commands from the release
checkout, using the database owner or a migration role. Do not put credentials
in the checkout or shell history.

1. Back up the target database. On a new installation initialize the base schema
   first (`users` and `jobs` must exist); on an existing volume do not rerun
   database initialization or recreate the volume.
2. With `DATABASE_URL` pointing to the intended database, run from the repo
   root (PowerShell):

   ```powershell
   psql -X -v ON_ERROR_STOP=1 --dbname="$env:DATABASE_URL" -f apps/api/migrations/jobs-board.sql
   ```

   With Compose and no host `psql`, use the running PostgreSQL service instead:

   ```powershell
   Get-Content -Raw apps/api/migrations/jobs-board.sql | docker compose -f docker-compose.prod.yml exec -T postgres sh -c 'psql -X -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "$POSTGRES_DB"'
   ```

3. Require exit code zero before deploying the API and then `apps/web-new`. The
   transaction is additive and replayable; existing jobs keep their status,
   legacy listings have empty work mode/type/shifts until updated. A failed
   transaction can be retried; do not drop the interaction tables.
4. Through the public origin, confirm unauthenticated `GET /api/job-board`
   returns 401. Use two professional-only accounts in separate browser sessions.
   Neither account should add a recruiter role or switch roles.
5. As A, open `/jobs?mode=offer`, create a company if needed, and publish a
   **new** listing. Company creation uses `POST /api/job-board/companies`;
   the server assigns ownership. A cannot apply to their own listing.
6. As B, find the listing in `/jobs`, open its detail, save and apply, then
   refresh. Confirm both actions persist and A sees one applicant. B's Offer
   view must not show A's company or listing. Posting for A's company, reading
   its applicant list, or changing its listing status as B must return 404.
   Legacy `POST /api/companies` and `POST /api/jobs` must still return 403
   for professionals, including A.
7. As A, pause, resume, close and reopen the listing. While paused or closed,
   confirm B cannot view or apply and the listing is absent from browse and
   public company detail. After reopening, B's application must still exist.
   Do not use seeded demo listings: the initializer rewrites them on startup.

For rollback, redeploy the previous web and API builds; leave the additive
schema and user data in place. To rehearse locally, set `JOBS_TEST_DATABASE_URL`
to a disposable empty database and run `node --import tsx --test tests/jobs.test.ts`
from `apps/api`. Require both Jobs tests to pass with zero skips. Without the
database URL only session checks run. The test initializes the empty database
and leaves fixtures in it; never point it at a shared or production database.
