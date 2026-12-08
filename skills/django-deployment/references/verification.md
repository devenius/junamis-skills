# Verification: the Django release evidence pack

Load this when you need to prove a release rather than describe it. Every check is reported as **passed**, **failed** or **not run**, with its command and output.

## 1. Settings and deployment checks

```bash
export DJANGO_SETTINGS_MODULE=project.settings.production
python manage.py check --deploy
```

Treat every warning as a finding and quote the exact IDs and messages. Typical categories:

- `DEBUG` enabled;
- `ALLOWED_HOSTS` empty or wildcard;
- `SECRET_KEY` weak, short or committed;
- `SECURE_SSL_REDIRECT`, HSTS, secure session and CSRF cookies;
- missing `CSRF_TRUSTED_ORIGINS` or proxy header configuration.

Do not "fix" a warning by disabling the check. Record the resolved settings diff per environment.

## 2. Migration state

```bash
python manage.py makemigrations --check --dry-run
python manage.py showmigrations
python manage.py migrate --plan
python manage.py sqlmigrate <app> <migration>
```

Expected: no missing migrations; the plan contains only the reviewed operations; the SQL does not include an unexpected table rewrite or destructive drop in this release.

## 3. Static and media

```bash
python manage.py collectstatic --noinput
python manage.py findstatic <asset>
curl -sI https://<host>/static/<hashed-asset>
curl -sI https://<host>/media/<uploaded-file>
```

Expected: 200 for both, the intended content type, cache headers for hashed assets, and the same file still served after a process restart.

## 4. Application smoke tests

```bash
python manage.py test
curl -s -o /dev/null -w '%{http_code}\n' https://<host>/
curl -s -o /dev/null -w '%{http_code}\n' https://<host>/healthz
curl -s -o /dev/null -w '%{http_code}\n' https://<host>/readyz
```

Expected: the suite passes; the home page returns the intended status; liveness returns 200 without depending on the database; readiness reflects the dependencies it claims.

## 5. Workers and scheduler

- Enqueue a representative task and record its ID.
- Confirm it completes once, with the expected retry/timeout behaviour on a forced failure.
- Confirm only one scheduler instance is running (logs, lock, process count).
- Confirm a deploy drains or re-queues in-flight work.

## 6. Shutdown

Send `SIGTERM` to a web worker under a slow in-flight request. Expected: the request completes within the graceful timeout, the process exits, and the platform does not need `SIGKILL`.

## 7. Rollback

- Record the previous artifact and the exact command to restore it.
- Confirm the schema is backward compatible with the previous code, or state that a restore is required.
- If a reverse migration exists, exercise it on a copy; otherwise write and test the forward fix.

## Completion checklist

- [ ] Django, Python, server, worker, storage and database versions recorded.
- [ ] `check --deploy` output quoted before and after.
- [ ] Release steps ordered, with single-runner steps identified.
- [ ] Static and media persistence proved across a restart.
- [ ] Migration plan reviewed; rollback path stated.
- [ ] Worker task and single scheduler proved.
- [ ] Health endpoints and graceful shutdown observed.
- [ ] Passed/failed/not-run reported honestly; residual risks listed.
