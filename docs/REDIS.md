# Redis

Reference for the Redis container introduced in `redis-counter`.

## Run locally

If the repo has a `docker-compose.yml`, start it with Compose:

```bash
docker compose up -d redis
```

The data lives in the named volume `redis-data`, so it survives
`docker compose down` and is wiped only by `docker compose down -v`.

Before you have a `docker-compose.yml`, start the container by hand:

```bash
docker run -d --name redis -p 6379:6379 redis:8
```

No volume is mounted then, so `docker rm redis` wipes the counter — fine
for local development.

## Useful commands

Open a shell inside the running container:

```bash
docker exec -it redis redis-cli
```

From there:

```
GET reports:count
INCR reports:count   # bumps the real counter — only for experimenting
DEL reports:count    # reset to 0
```

Watch every command Redis receives live, in a separate terminal, while you
submit reports through the app:

```bash
docker exec -it redis redis-cli MONITOR
```

## Troubleshooting

- **"Name is already in use"** from `docker run --name redis ...` or
  `docker compose up` — another container is called `redis` (an old one
  you started by hand, or from another project): `docker rm redis` (or
  `docker start redis` to reuse it) before starting it again.
- **`Cannot connect to Redis at ...` when the app starts** — the container
  isn't running: `docker start redis` (or `docker compose up -d`). The app
  retries for about 10 seconds and then stops with this message. If Redis
  goes down while the app is running for longer than that, the client gives
  up too: restart the app once Redis is back.
- **Port 6379 already in use** — something else is bound to it:
  ```bash
  docker ps --format '{{.Names}}\t{{.Image}}\t{{.Ports}}' | grep 6379
  ```
  Stop that container, or map an alternate host port (e.g. `-p
6390:6379`) and update `REDIS_URL` to match.
- **Count and report list disagree** — they're two independent stores
  (MongoDB and Redis); if only one container was ever removed and
  recreated, the two drift apart. Restart both fresh to bring them back in
  sync.

## Inside the cluster

Redis runs as one pod behind a Service called `redis`; the app reaches it
as `redis://redis:6379`. In week 5 its data directory is on a
PersistentVolumeClaim, like MongoDB's.

```bash
kubectl exec -it deploy/redis -- redis-cli       # a shell inside the pod
kubectl logs deploy/redis
kubectl port-forward service/redis 6379:6379      # reach it from your computer
```

## Further reading

- [Redis documentation](https://redis.io/docs/latest/)
- [node-redis client docs](https://github.com/redis/node-redis)
