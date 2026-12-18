--> statement-breakpoint
WITH ranked AS (
  SELECT id, name, row_number() OVER (PARTITION BY lower(name) ORDER BY created_at, id) AS rn FROM users
)
UPDATE users SET name = ranked.name || ' (' || users.id || ')' FROM ranked WHERE users.id = ranked.id AND ranked.rn > 1;--> statement-breakpoint
WITH ranked AS (
  SELECT id, row_number() OVER (PARTITION BY lower(email) ORDER BY created_at, id) AS rn FROM users WHERE email IS NOT NULL
)
UPDATE users SET email = users.email || '+' || users.id FROM ranked WHERE users.id = ranked.id AND ranked.rn > 1;--> statement-breakpoint
CREATE UNIQUE INDEX "users_name_lower_idx" ON "users" USING btree (lower("name"));--> statement-breakpoint
CREATE UNIQUE INDEX "users_email_lower_idx" ON "users" USING btree (lower("email"));