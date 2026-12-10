# Operations

## Environments

| Environment | UI | API | Namespace | Notes |
| :--- | :--- | :--- | :--- | :--- |
| local | `http://localhost:8081` | `http://localhost:8080` | – | `make run`; see [development](development.md). |
| dev | `https://dev.rottenbik.es` | `https://api-dev.rottenbik.es` | `rottenbikes-dev` | Real users: real hCaptcha and real emails. |
| prod | `https://rottenbik.es` | `https://api.rottenbik.es` | `rottenbikes-prd` | |

## Deployment

Releases run on the nodes managed by the private `rottenbikes-infra` repo (Docker Compose + Caddy, rolled out by its `ops deploy` command), which is expected next to this repo (`../rottenbikes-infra`, or set `INFRA_DIR`). The version being released is recorded in `VERSION` and as a `vX.Y.Z` git tag; images are `monorailisland/rottenbikes:api-`/`ui-`/`migrate-vX.Y.Z`.

Releasing a new version, from a clean `main` in sync with `origin`:

```sh
make release-prep                   # latest tag, commits since it, then asks patch/minor/major and releases
make release V=1.2.2                # dev, then prd
make release V=1.2.2 ENVS=prd       # prd only
.scripts/release.sh --skip-tests 1.2.2 prd   # flags: --skip-tests, --yes
```

`.scripts/release.sh`:
1. runs the Go tests;
2. writes `VERSION`, commits `release vX.Y.Z`, tags `vX.Y.Z` and pushes both;
3. builds and pushes the three images (`.scripts/build-and-push.sh --skip-migrations`), unless they're already on Docker Hub;
4. runs `uv run ops deploy <env> --tag vX.Y.Z` in the infra repo for each environment (migrations from the migrate image, then a zero-downtime rolling update), asking before prd;
5. commits and pushes the infra repo's `config/releases.yml`, then checks `/readyz`.

It is safe to re-run with the same version after a failure. Rollback: `uv run ops deploy prd --tag <previous>` in the infra repo (migrations are not rolled back). The `k8s/` manifests are from the previous Kubernetes setup and are no longer what prd runs.

## Admin roles

Admin (moderation) access is a database role, `posters.role` (`'user'` | `'admin'`), managed out-of-band, so **no admin identity ever lives in git, env files or k8s manifests**. The role is read from the database on every request, so promotion and demotion take effect immediately, without a restart or redeploy.

Manage admins with the `adminctl` CLI (or the Make wrappers). It uses the same database configuration as the API (`DATABASE_URL` or the `DB_*` variables). Pass `ENV_FILE` to target a remote environment:

```sh
make admin-promote USER=alice@example.com                     # local DB
make admin-promote USER=alice@example.com ENV_FILE=.env.prod  # prod DB
make admin-demote  USER=alice@example.com [ENV_FILE=...]
make admin-list [ENV_FILE=...]
make admin-delete-bike BIKE=1234 [ENV_FILE=...]              # not audited: no admin to attribute it to
# or directly: go run ./cmd/adminctl promote|demote|list|delete-bike <arg>
```

Notes:
- **Admins can't purge other admins.** Demote them first, so one compromised admin can't wipe the rest.
- **Audit log:** purging a poster deletes all their content and writes a row to `moderation_actions`, as does deleting a bike through the API.
- **Seed data:** the seeded dev database promotes `alice` as the dev admin.

## Observability

- **Metrics:** Prometheus, on `METRICS_PORT` (default `9091`) at `/metrics`. This port is not exposed publicly.
  - `http_requests_total{method,path,status}`, `http_request_duration_seconds`, `http_response_size_bytes`, `http_requests_in_flight`: generic HTTP metrics.
  - `captcha_verifications_total{result}`. Values:
    - `success`;
    - `failure`: hCaptcha rejected the token;
    - `error`: hCaptcha unreachable or bad response;
    - `not_configured`: no `HCAPTCHA_SECRET` outside dev;
    - `skipped`: dev without a secret.
  - `emails_sent_total{sender,kind,result}`: `kind` is `register`, `magic_link` or `existing_account`, and `result` is `success` or `failure`. Emails are sent in the background, so a failed send only shows up here and in the logs, never in the HTTP response.
- **Logs:** structured JSON (zerolog), one line per request with status, duration and username; secrets such as magic-link tokens are redacted. Lines to watch: `failed to send registration email`, `failed to send magic link email`, `failed to send existing account email`, `hCaptcha request error`.
- **Health checks:** `/healthz` (liveness) and `/readyz` (readiness, pings the database), used by the Kubernetes probes.

Prod can't be tested with a real captcha, so sign-up and login problems there (an expired Mailtrap token, a rotated hCaptcha secret, an hCaptcha outage) show up in `captcha_verifications_total`, `emails_sent_total` and `5xx` rates on `/auth/*`.
