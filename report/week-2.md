# Week 2 — Express, Docker and a container on the server

## What I did

I replaced the static site with an Express server that has `/health` and `/api/version` routes
and a test for `/health`. I wrote a `Dockerfile` for it, added an Ansible role that installs
Docker on the server, and changed the pipeline: on a tag, Kaniko builds the image and pushes it to
the GitLab registry, and the `deploy` job SSHes to the server, pulls that tag and restarts the
`cloudbook` container. Caddy now reverse-proxies to the container instead of serving files.

## What I learned

The image is the unit I ship now, not a folder of files. The server only needs Docker and
Caddy, and whatever runs there is exactly what CI built and tagged. Caddy is still the only thing
facing the internet; the app sits behind it on localhost.

## Notes to remember

- `docker build -t cloudbook . && docker run --rm -p 3000:3000 cloudbook`: try the image locally.
- `docker ps`, `docker logs cloudbook`, `docker images`: what's running on the server and why it died.
- After the Ansible role adds `ubuntu` to the `docker` group, it only takes effect on a new SSH
  session.
- The registry needs a `docker login` on the server before `docker pull` works for a private
  project. The deploy job pipes the token in with `--password-stdin`.
- `docker stop cloudbook || true` so the first deploy doesn't fail when no container exists yet.

## Questions

Answer in your own words, a few sentences each. Short and correct beats long.

1. What is the difference between a Docker image and a container? Where does each one live in your setup?

   _Your answer:_ An image is a read-only template (Node, my code, `node_modules`); a container is a running
   instance of it with its own process and writable layer. The images live in the GitLab container
   registry, tagged per release, and a copy is pulled into the server's local image store. The
   container `cloudbook` runs on the server.

2. Why is the image built in CI and pushed to a registry instead of built on the server?

   _Your answer:_ So the server only runs things and never needs the source, build tools or npm access.
   Building once in CI also means the exact image I tested and tagged is the one that runs, and
   every version stays in the registry so I can pull an older one again.

3. What does the `Dockerfile` do line by line, and why is the order of its lines important for build speed?

   _Your answer:_ `FROM node:24-slim` picks the base image; `WORKDIR /app` sets the folder; copying
   `package.json`/`package-lock.json` and running `npm ci --omit=dev` installs production
   dependencies; `COPY src` and `COPY public` add my code; `EXPOSE 3000` documents the port; `CMD`
   starts the server. Each line is a cached layer and a change invalidates every layer after it.
   The dependency files change rarely and my code changes often, so installing dependencies before
   copying the code means a code change doesn't rerun `npm ci`.

4. Why is the container's port 3000 published only on `127.0.0.1` on the server, and how does a visitor reach the app then?

   _Your answer:_ If it was published on all interfaces, anyone could reach the app on port 3000 without HTTPS,
   and Docker's port rules bypass the `ufw` firewall. On `127.0.0.1` only processes on the server can
   reach it. A visitor connects to Caddy on 443, Caddy handles TLS and forwards the request to
   `127.0.0.1:3000`.

5. What would you do if the new container started but the site was broken? How would you get back?

   _Your answer:_ First look at `docker logs cloudbook` and `curl localhost:3000/health` on the server to see
   what's wrong. To go back, deploy the previous tag: retry the `deploy` job from the old tag's
   pipeline, or by hand `docker rm -f cloudbook` and `docker run` the old tag with the same flags.
   The old image is still in the registry (and probably on the server), so nothing needs to be
   rebuilt.
