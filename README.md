# Cloudbook

A guestbook for cloud reports — and the example application for 2dv013's
cloud native module. You build it out incrementally, issue by issue, from
a single static HTML page to an Express app with MongoDB and Redis,
deployed on a Kubernetes cluster (k3s) across three servers.

## What this is about

You build and deploy **Cloudbook**, a guestbook for cloud reports. Visitors
say what cloud they see right now, the reports are stored in MongoDB, and
Redis counts them. The app itself is small on purpose. The point is
everything around it: how software gets from your computer to a running,
scalable system in the cloud.

```
a static page → a server → a container → databases → Kubernetes → a real cluster → releases
```

## How the work is organised

- **Issues.** The tasks are issues in this project, labelled with the week
  and as _Mandatory_ or _Optional_. Work through them in order, because each
  one builds on the one before. Every issue says what to do, why, and how to
  check that it works.
- **This repository.** It is the one place for code, infrastructure files,
  pipeline and manifests.
- **Weeks 3 and 4 are local.** You work on your own computer and do not
  deploy, because the server has no databases until the cluster exists.

---

## Prerequisites

- Node.js 24 or later
- Git
- Access to LNU's OpenStack cloud; from week 5 each server needs at least
  2 GB of memory
- Docker

---

## Getting started

```bash
cp .env.example .env
docker compose up -d
npm install
npm run dev
```

Open `http://localhost:3000`.

Run the quality tools (the same ones that run in CI on every push):

```bash
npm run lint
npm run format:check
npm run test
```

---

## Issues

Work through these in order. Each week builds on the previous one. The
`#` numbers are the issues in your project's issue list; the number in
parentheses is the one the issue texts use when they refer to each other.

**Week 1 — Repo, the CI/CD chain, one server**

- #1 (1-10) getting-starprovision-dockerted — Clone, install, run locally
- #2 (1-20) provision-server — Provision a server with Terraform and Ansible
- #3 (1-30) deploy-on-tag — Add a deploy stage that rsyncs to the server
  whenever you push a tag
- #4 (1-40) https — HTTPS via LNU's Campus CA

**Week 2 — Express and Docker**

- #5 (2-10) express-server — Express server
- #6 (2-20) dockerize — Dockerize
- #7 (2-30) provision-docker — Install Docker on the server
- #8 (2-40) deploy-container — Deploy the container

**Week 3 — MongoDB and Redis**

- #9 (3-10) mongodb — Take a real report
- #10 (3-20) list-reports — List the reports
- #11 (3-30) redis-counter — Count the reports
- #12 (3-40) docker-compose — Coordinate the containers with Compose

**Week 4 — Kubernetes locally**

- #13 (4-10) auth — Require a login to post a report
- #14 (4-20) minikube-setup — Set up a local cluster with minikube
- #15 (4-30) deploy-databases — Run MongoDB and Redis in Kubernetes
- #16 (4-40) deploy-app — Run Cloudbook in Kubernetes
- #17 (4-50) secrets — Keep passwords in a Kubernetes Secret
- #18 (4-60) compose-or-kubernetes — Compose or Kubernetes?

**Week 5 — A real cluster on OpenStack**

- #19 (5-10) k3s-one-node — A real Kubernetes cluster: k3s on one node
- #20 (5-20) deploy-manually — Deploy Cloudbook to the cluster by hand
- #21 (5-30) add-nodes — From one node to three
- #22 (5-40) persistent-storage — Keep the data when a pod dies
- #23 (5-50) health-checks — Teach Kubernetes what "healthy" means

**Week 6 — Releases**

- #24 (6-10) deploy-from-ci — Deploy to the cluster from CI
- #25 (6-20) rolling-updates — Release without downtime, and take a bad release back
- #26 (6-30) https-traefik — HTTPS on the cluster with Traefik and the Campus CA (optional)
- #27 (6-40) wrap-up — Reflect on the setup, finish the reports, tear the cluster down

## Weekly reports

At the end of each week you fill in a short report,
[`report/week-1.md`](report/week-1.md) to [`report/week-6.md`](report/week-6.md):
what you did, what you learned, notes to remember, and a few questions to
answer in your own words. The six reports are part of your submission. See
[`report/README.md`](report/README.md).

---

## Compose or Kubernetes?

Both take a file that describes what I want instead of a list of commands, run the same images,
and let services find each other by name, so the app reaches `mongo` and `redis` the same way in
either. What surprised me most was the data: I expected Kubernetes to be the safer one, but my
Compose setup kept the MongoDB data through `down` and `up` thanks to the named volume, while
deleting the MongoDB pod lost everything because my Deployment has no volume. Restarts were closer
than I thought: with `restart: unless-stopped` Compose brings a crashed container back just like
a Deployment does, only not onto another machine. For a small app with one database and a handful
of users on one server I would pick Compose: one short file, one command and no cluster to run. I
would change my mind if it had to survive a server going down, run several copies behind one
address, or be updated without downtime.

---

## Documentation

[`docs/`](docs/) has reference material per tool: commands, pitfalls and
troubleshooting. [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) shows how
all the pieces fit together.
