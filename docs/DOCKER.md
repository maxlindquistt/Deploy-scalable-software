# Docker

Reference for the Docker basics introduced in `dockerize`.

## Build and run

```bash
docker build -t cloudbook .
docker run -d --name cloudbook -p 3000:3000 cloudbook
```

`-d` runs it in the background — drop it to run in the foreground instead,
where `Ctrl-C` sends `SIGINT` and you see the app's logs directly without
needing `docker logs`.

## Useful commands

```bash
docker ps                    # running containers
docker ps -a                 # running and stopped containers
docker logs -f cloudbook     # follow a container's logs
docker exec -it cloudbook sh # shell inside a running container
docker stop cloudbook        # sends SIGTERM, then SIGKILL after a grace period
docker rm cloudbook          # remove a stopped container
docker rmi cloudbook         # remove the built image
```

## Troubleshooting

- **"Name is already in use"** from `docker run --name cloudbook ...` — a
  previous container with that name still exists (stopped containers
  count too, unless run with `--rm`): `docker rm cloudbook` before running
  it again.
- **Port already in use** — something else is bound to it:
  ```bash
  docker ps --format '{{.Names}}\t{{.Image}}\t{{.Ports}}' | grep 3000
  ```
  Stop that container, or map an alternate host port (e.g. `-p
3001:3000`).
- **Code changes don't show up** — `docker build` doesn't run
  automatically. Rebuild the image (`docker build -t cloudbook .`), then
  remove and recreate the container — a running container keeps running
  the image it was started from, however new.
- **Container exits immediately after `docker run`** — check what it
  logged before dying: `docker logs cloudbook`.

## The GitLab container registry

A **registry** stores images so that other machines can pull them. Every
GitLab project has one. In CI the `build` job pushes
`<registry>/<group>/<project>:<tag>` (`$CI_REGISTRY_IMAGE:$CI_COMMIT_TAG`);
see **Deploy → Container Registry** in GitLab for what is there.

- A private project's registry needs a login to pull from. A **deploy
  token** with only `read_registry` is made for this: it reads images and
  nothing else. On a server you give it to `docker login`; in the cluster
  you store it in a `docker-registry` Secret and name it under
  `imagePullSecrets`.
- A tag that was never built (the pipeline failed, or the tag was pushed
  before the image existed) gives `not found` on pull. `unauthorized` means
  a wrong or revoked token.
- Try a pull by hand: `docker login registry.example.com`, then
  `docker pull <image>:<tag>`.

## Further reading

- [Docker CLI reference](https://docs.docker.com/reference/cli/docker/)
- [Dockerfile reference](https://docs.docker.com/reference/dockerfile/)
