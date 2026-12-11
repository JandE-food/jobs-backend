BEGIN;

ALTER TABLE jobs
  ADD COLUMN IF NOT EXISTS work_mode text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS employment_type text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS shifts text[] NOT NULL DEFAULT '{}';

CREATE TABLE IF NOT EXISTS job_bookmarks (
  job_id bigint NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
  user_id bigint NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  PRIMARY KEY (job_id, user_id)
);

CREATE TABLE IF NOT EXISTS job_applications (
  job_id bigint NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
  user_id bigint NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (job_id, user_id)
);

COMMIT;
