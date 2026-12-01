# Deploy runbook

Every push to `main` runs `.github/workflows/deploy.yml`: install, `pnpm check`, `pnpm lint`, `tsc --noEmit`, `pnpm test`, `pnpm check-api` (against `levireg-core`'s `api/openapi.yaml`, checked out next to this repo), `pnpm build`, then sync `dist/` to `/opt/levireg/console` on the VPS. Caddy (managed in `levireg-core/deploy/`) serves that folder at `console.levireg.dev`; no restart is needed.

## Sync order

1. `dist/assets/` is uploaded without `--delete`, so tabs still on the previous build keep their chunks.
2. Other static files (favicon, `robots.txt`) are synced with `--delete`, leaving `assets/` and `index.html` alone.
3. `index.html` is uploaded last, so it never points at chunks that are not there yet.
4. Assets that are not in this build **and** older than `ASSET_RETENTION_DAYS` (7) are deleted. Retention is counted at deploy time; there is no cron on the VPS.

A tab that still loses a chunk reloads once (`vite:preloadError` handler in `src/main.tsx`).

## One-time setup

The CI key can only run `rsync` inside `/opt/levireg/console`; it is not the root-equivalent key `levireg-core` uses. Do not reuse that one here.

1. On your laptop, create the key:
   ```bash
   ssh-keygen -t ed25519 -N '' -C levireg-console-ci -f levireg-console-ci
   ssh-keyscan -t ed25519 <VPS_IP> > known_hosts
   ```
2. On the VPS, as `deploy`, confirm `command -v rrsync` prints a path (it ships with `rsync` 3.2.4+; the path below may differ). Then append one line to `~/.ssh/authorized_keys`, with your `levireg-console-ci.pub` contents at the end:
   ```
   command="/usr/bin/rrsync /opt/levireg/console",restrict ssh-ed25519 AAAA... levireg-console-ci
   ```
3. Check from your laptop that it is locked down: `ssh -i levireg-console-ci deploy@<VPS_IP> id` must be refused, and `rsync -e "ssh -i levireg-console-ci" --list-only deploy@<VPS_IP>:/` must list the console folder.
4. Add GitHub repo secrets (Settings → Secrets and variables → Actions) on this repo:

   | Secret            | Value                                          |
   | ----------------- | ---------------------------------------------- |
   | `VPS_HOST`        | VPS IP or hostname                             |
   | `VPS_USER`        | `deploy`                                       |
   | `VPS_SSH_KEY`     | contents of `levireg-console-ci` (private key) |
   | `VPS_KNOWN_HOSTS` | contents of `known_hosts`                      |

5. Delete the local copy of the private key.

## Operations

- Manual deploy: Actions → deploy → Run workflow.
- Rollback: revert the commit on `main`, or run the workflow on an older ref. Old assets from the last 7 days are still on the VPS, so tabs on the bad build keep working meanwhile.
- `VITE_API_URL` is set in the workflow (`https://api.levireg.dev`); it is public, since it ends up in the bundle.
