# Docker Compose

Reference for Compose, introduced in `docker-compose` to coordinate
the MongoDB and Redis containers for local development.

## Start and stop

```bash
docker compose up -d     # start (or recreate) everything, in the background
docker compose down      # stop and remove the containers, keep the volumes
docker compose down -v   # also remove the volumes — full reset
```

## Useful commands

```bash
docker compose ps             # status of every service
docker compose logs -f        # follow every service's logs together
docker compose logs -f mongo  # follow just one service
docker compose restart redis  # restart a single service
```

`docker compose up -d` is also how you apply a change to
`docker-compose.yml` — it recreates only the services whose config
actually changed.

## Troubleshooting

- **"Port is already allocated"** — something is already bound to that
  port, most often a standalone container started by hand before Compose
  existed (e.g. the `docker run --name mongo ...` / `--name redis ...`
  from `mongodb`/`redis-counter`): `docker rm -f mongo redis`, then `docker compose up
-d` again.
- **"The container name is already in use"** — Compose pins the names
  `mongo` and `redis`, so any other container with one of those names
  (an old one, or from another project) blocks it: `docker rm -f mongo
redis`. For the same reason two projects that both pin these names
  cannot run at the same time.
- **A config change (e.g. a new volume or port) doesn't take effect** —
  `docker compose up -d` only recreates a container if something about
  its own config changed; removing a `volumes:` entry still leaves the
  old volume on disk. `docker compose down -v` first, then `up -d`, forces
  a clean recreation.
- **`docker-compose` (with a hyphen) not found** — that was the old
  standalone tool (Compose V1, Python-based). Modern Docker ships Compose
  as a plugin, invoked as `docker compose` (two words) — what every
  command on this page uses.

## Further reading

- [Compose CLI reference](https://docs.docker.com/reference/cli/docker/compose/)
- [Compose file reference](https://docs.docker.com/reference/compose-file/)
