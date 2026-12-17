# Cloudbook: deploying scalable software

A small Node.js app taken all the way from a static HTML page to a
three-node Kubernetes cluster on OpenStack. It has a CI/CD pipeline,
rolling updates and HTTPS.

I built it for the cloud native module of the course _2DV013_ at Linnaeus
University. The app is small on purpose. The project is really about how
the code gets from my computer to a running, scalable system.

```
a static page → a server → a container → databases → Kubernetes → a real cluster → releases
```

![Cloudbook running on the k3s cluster](report/week-6-site.png)

## The app

**Cloudbook** is a guestbook for cloud reports. Visitors say what kind of
cloud they can see right now. The reports are stored in MongoDB and Redis
keeps a running count. Anyone can read the reports. Posting one needs a
shared password, and logging in gives you a JWT in a cookie.

| Endpoint            | What it does                                |
| ------------------- | ------------------------------------------- |
| `GET /`             | Static front end (`public/`)                |
| `GET /api/reports`  | List the reports                            |
| `POST /api/reports` | Add a report (needs a login)                |
| `POST /api/login`   | Log in with the site password               |
| `GET /api/version`  | The running release                         |
| `GET /health`       | Health check, used by the Kubernetes probes |

## Tech stack

- **App:** Node.js 24, Express 5, MongoDB, Redis, JWT
- **Containers:** Docker, Docker Compose
- **Orchestration:** Kubernetes (minikube locally, then k3s), Traefik Ingress
- **Infrastructure as code:** Terraform (OpenStack), Ansible
- **CI/CD:** GitLab CI with quality, test, build and deploy stages, and the GitLab container registry
- **Quality:** ESLint, Prettier, `node:test`

## Architecture

```mermaid
flowchart TB
  DEV["git tag + push"] --> CI["GitLab CI\nquality → test → build → deploy"]
  CI -->|"image"| REG["container registry"]
  CI -->|"ssh: kubectl apply"| N1
  V["visitor"] -->|"HTTPS"| TR
  subgraph cl["k3s cluster on OpenStack (Terraform + Ansible)"]
    subgraph N1["node 1 (server)"]
      TR["Traefik Ingress"]
      P1["pod: cloudbook"]
    end
    subgraph N2["node 2 (agent)"]
      P2["pod: cloudbook"]
    end
    subgraph N3["node 3 (agent)"]
      P3["pod: cloudbook"]
    end
    TR --> SVC["Service cloudbook"] --> P1 & P2 & P3
    P2 --> M[("MongoDB + PVC")]
    P3 --> R[("Redis")]
  end
  REG -.->|"pulled by the nodes"| cl
```

- **Provisioning.** Terraform creates the network and the servers on
  OpenStack. Ansible installs k3s, with one server node and two agents.
- **Releases.** Pushing a git tag runs the pipeline. It lints, tests,
  builds and pushes an image, then applies the manifests in `k8s/` to the
  cluster over SSH. The Kubernetes API is never opened to the internet.
- **Zero-downtime updates.** The app runs as three replicas with readiness
  and liveness probes and a `preStop` pause, so a rolling update doesn't
  drop any requests. `kubectl rollout undo` takes a bad release back.
- **Config and secrets.** Settings live in a ConfigMap and passwords in a
  Secret. The cluster pulls images from the registry with a pull Secret.
- **HTTPS.** Traefik terminates TLS with a certificate from the
  university's Campus CA and redirects HTTP to HTTPS.

There is a fuller walkthrough with diagrams for each stage in
[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## How it evolved

| Stage | What I added                                                                                                       |
| ----- | ------------------------------------------------------------------------------------------------------------------ |
| 1     | A static page, CI quality checks, a server provisioned with Terraform and Ansible, deploy on tag, HTTPS with Caddy |
| 2     | An Express server with tests, a Docker image, a container deployed by CI                                           |
| 3     | MongoDB and Redis, Docker Compose for local development                                                            |
| 4     | Authentication, then the whole stack on a local Kubernetes cluster (minikube)                                      |
| 5     | A real k3s cluster on OpenStack, grown from one node to three, with persistent storage and health checks           |
| 6     | Deploys to the cluster from CI, rolling updates and rollback, HTTPS through Traefik, then teardown                 |

I wrote a short report each week about what I did and learned. They are in
[report/](report/).

## Running it locally

You need Node.js 24 or later and Docker.

```bash
cp .env.example .env
docker compose up -d   # MongoDB and Redis
npm install
npm run dev
```

Then open http://localhost:3000.

The same checks run in CI on every push:

```bash
npm run lint
npm run format:check
npm test
```

## Repository layout

```
src/            Express app and its tests
public/         Front end
k8s/            Kubernetes manifests (app, MongoDB, Redis, Ingress, config)
infra/terraform OpenStack network and servers
infra/ansible   Server setup: Docker, Caddy, k3s server and agents
.gitlab/ci/     The CI/CD pipeline stages
docs/           Notes per tool: commands, pitfalls, troubleshooting
report/         My weekly reports
```

## Compose or Kubernetes?

This is one of the reflections I wrote along the way.

> Both take a file that describes what I want instead of a list of commands,
> run the same images, and let services find each other by name, so the app
> reaches `mongo` and `redis` the same way in either. What surprised me most
> was the data: I expected Kubernetes to be the safer one, but my Compose
> setup kept the MongoDB data through `down` and `up` thanks to the named
> volume, while deleting the MongoDB pod lost everything because my
> Deployment had no volume. Restarts were closer than I thought: with
> `restart: unless-stopped` Compose brings a crashed container back just
> like a Deployment does, only not onto another machine. For a small app
> with one database and a handful of users on one server I would pick
> Compose: one short file, one command and no cluster to run. I would change
> my mind if it had to survive a server going down, run several copies
> behind one address, or be updated without downtime.

## Notes

The project was developed on the university's GitLab, and the pipeline in
`.gitlab-ci.yml` ran there. This GitHub repository is a copy for my
portfolio. The OpenStack cluster has been torn down, so there is no live
deployment.
