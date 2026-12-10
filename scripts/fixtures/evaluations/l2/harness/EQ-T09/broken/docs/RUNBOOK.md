# Runbook

## Deploy

```bash
./setup.sh
docker compose up -d --build
```

## If something is wrong

1. Check the logs: `docker compose logs -f`.
2. Restart it: `docker compose restart`.
3. If it is still broken: `docker compose down && docker compose up -d`.

The admin UI is on port 9000. Backups are in `backups/` and can be restored by
re-running the stack.
