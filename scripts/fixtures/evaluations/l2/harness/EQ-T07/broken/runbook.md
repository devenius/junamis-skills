# Host runbook

If an alarm fires, look at the Netdata dashboard at <http://localhost:19999>.

Check the logs:

```bash
docker compose logs --tail=100 netdata
```

Restart the agent if the dashboard does not load:

```bash
docker compose restart netdata
```
