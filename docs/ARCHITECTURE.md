# Architecture — how the pieces fit together

A map of everything the module builds, week by week, and where each piece
runs. Each issue zooms in on one part; this page is for stepping back and
seeing the whole.

## The app: Cloudbook

A guestbook for cloud reports. Visitors say what cloud they see; the app
stores the reports and counts them.

```mermaid
flowchart LR
  V["visitor's browser"] -->|"GET /, static files"| E["Express app\nsrc/server.js"]
  V -->|"GET /api/reports, /api/version, /health"| E
  V -->|"POST /api/login"| E
  V -->|"POST /api/reports (needs login cookie)"| E
  E -->|"reports"| M[("MongoDB\ncloudbook.reports")]
  E -->|"report counter"| R[("Redis")]
```

Reading is open to everyone; posting needs the shared password (`auth`).
The app reads its settings from environment variables: `MONGODB_URI`,
`REDIS_URL`, `SITE_PASSWORD`, `JWT_SECRET`.

## The big picture

Four places things run, and one thing that connects them.

```mermaid
flowchart LR
  subgraph pc["Your computer"]
    CODE["the repo\nsrc/, public/, infra/, k8s/"]
    DEV["local dev:\nnpm run dev + docker compose\n(MongoDB, Redis)"]
    MK["minikube cluster\n(week 4)"]
  end
  subgraph gl["GitLab"]
    REPO["repository"]
    CI["CI/CD pipeline\nquality, test, build, deploy"]
    REG["container registry"]
  end
  subgraph os["LNU OpenStack"]
    VM["server (weeks 1-4)\nCaddy + Docker\nreplaced in week 5"]
    K3["k3s cluster, 3 nodes\n(weeks 5-6)"]
  end
  CODE -->|"git push, git tag"| REPO
  REPO --> CI
  CI -->|"push image"| REG
  CI -->|"ssh: pull + run\n(week 2)"| VM
  CI -->|"ssh: kubectl apply\n(week 6)"| K3
  REG -->|"image pulled"| VM
  REG -->|"image pulled\n(weeks 5-6)"| K3
  CODE -->|"terraform + ansible"| os
  CODE -->|"kubectl apply"| MK
  V["visitor"] -->|"HTTPS"| VM
  V -->|"HTTPS via Traefik"| K3
```

Weeks 1–2 use the server; weeks 5–6 replace it with the cluster, which
CI then deploys to.

## Week by week

| Week | What gets added                                                                                                  | Where it runs                     |
| ---- | ---------------------------------------------------------------------------------------------------------------- | --------------------------------- |
| 1    | A static page, CI quality checks, an OpenStack server provisioned with Terraform + Ansible, deploy on tag, HTTPS | Your computer, GitLab, the server |
| 2    | Express server with tests, a Docker image, Docker on the server, the container deployed by CI                    | + GitLab's container registry     |
| 3    | MongoDB and Redis, reports and a counter, Compose for local dev                                                  | Your computer (Docker)            |
| 4    | A login, then the whole app on a local Kubernetes cluster                                                        | minikube on your computer         |
| 5    | A real k3s cluster on OpenStack: one node, then three; manifests deployed by hand; storage and health checks     | OpenStack                         |
| 6    | Deploy to the cluster from CI, rolling updates and rollback, HTTPS through Traefik, wrap-up and teardown         | OpenStack                         |

### Weeks 1–2: one server, deployed by CI

```mermaid
flowchart LR
  T["git tag + push"] --> CI["GitLab CI:\nquality, test, build"]
  CI -->|"image"| REG["registry"]
  CI -->|"ssh"| D["docker pull + run"]
  V["visitor"] -->|"HTTPS :443"| C
  subgraph vm["OpenStack server"]
    C["Caddy\nTLS certificate from LNU's Campus CA"] -->|"reverse_proxy 127.0.0.1:3000"| A["container: Cloudbook"]
    D --> A
  end
  REG -.->|"pulled by"| D
```

Caddy terminates HTTPS and forwards to the container; the container is
only reachable through Caddy. The infrastructure is described as code
(`infra/terraform/` for the network and the server, `infra/ansible/` for
what's installed on it) so it can be recreated.

### Week 3: local development with state

```mermaid
flowchart LR
  APP["npm run dev\nthe app, outside Docker"] -->|"localhost:27017"| M["mongo container"]
  APP -->|"localhost:6379"| R["redis container"]
  M --- MV[("volume")]
  R --- RV[("volume")]
```

MongoDB and Redis run as containers started by `docker-compose.yml`, with
volumes so their data survives restarts. This is for development on your
own computer: the Compose file never reaches the server (see
`compose-or-kubernetes`).

### Week 4: the same app in Kubernetes (minikube)

```mermaid
flowchart LR
  B["browser or curl"] -->|"NodePort"| S["Service cloudbook"]
  subgraph cl["minikube cluster"]
    S --> A["pods: cloudbook\n(Deployment)"]
    CM["ConfigMap\nMONGODB_URI, REDIS_URL"] -.-> A
    SE["Secret\nSITE_PASSWORD, JWT_SECRET"] -.-> A
    A --> SM["Service mongo"] --> M["pod: mongo"]
    A --> SR["Service redis"] --> R["pod: redis"]
  end
```

Every Compose concept has a Kubernetes counterpart: a service name becomes
a Service, `.env` becomes a ConfigMap and Secret, a container becomes a
pod managed by a Deployment. See `docs/KUBERNETES.md` for the objects and
commands.

### Where the databases live

In this module MongoDB and Redis run inside the cluster, as one pod each
with a claim on the node's disk (week 5). That is a deliberate
simplification: easy to see and reason about, and fine for a small service
if you also take backups. Larger or more important systems usually use a
managed database outside the cluster, or run it in Kubernetes with a
StatefulSet, an operator and storage that isn't tied to one node. The
week 5 storage issue has a section on the trade-offs.

### Week 5: a real cluster

```mermaid
flowchart TB
  V["you / visitor"] -->|"floating IP :80"| N1
  subgraph cl["k3s cluster on OpenStack"]
    subgraph N1["node 1 (server)"]
      TR["Traefik\nIngress controller"]
      CP["control plane"]
      P1["pod: cloudbook"]
    end
    subgraph N2["node 2 (agent)"]
      P2["pod: cloudbook"]
    end
    subgraph N3["node 3 (agent)"]
      P3["pod: cloudbook"]
    end
    TR --> SVC["Service cloudbook"]
    SVC --> P1
    SVC --> P2
    SVC --> P3
    P2 --> M["pod: mongo"]
    M --- MV[("mongo-data\non one node's disk")]
  end
```

Terraform creates `node_count` servers and the Ansible `k3s_server` and
`k3s_agent` roles install k3s on them. The week 4 manifests carry over, plus
an Ingress, an image pulled from the GitLab registry with a pull Secret,
PersistentVolumeClaims and health probes. Pods are spread over the nodes by
the scheduler; a claim ties a database pod to the node that holds its
data. See `docs/K3S.md`.

### Week 6: release from CI

```mermaid
sequenceDiagram
  actor D as You
  participant G as GitLab
  participant R as Registry
  participant N as Node 1
  participant K as Cluster
  D->>G: git tag v6.x.0, push
  G->>G: quality, test
  G->>R: build: push image with the tag
  G->>N: deploy: ssh, kubectl apply -f - (k8s/ files)
  N->>K: Deployment changed to the new image
  K->>R: nodes pull the image
  K-->>N: rollout: new pods ready, old ones stop
  N-->>G: rollout status OK, job green
```

The pipeline only talks to node 1, over ssh, and runs `kubectl` there, so the
Kubernetes API port stays closed to GitLab. Releases are rolling updates
with readiness probes and a `preStop` pause, so visitors do not notice
them; `kubectl rollout undo` goes back. Last, an optional step puts HTTPS on
Traefik with a certificate from LNU's Campus CA (see `docs/K3S.md`), and the
wrap-up ends with `terraform destroy`. See `docs/CI.md` for the pipeline and
`docs/KUBERNETES.md` for rollouts.

## Where does each setting live?

| Setting                       | Local dev             | Single server (week 2) | minikube (week 4)                | k3s (weeks 5–6)                         |
| ----------------------------- | --------------------- | ---------------------- | -------------------------------- | --------------------------------------- |
| `MONGODB_URI`, `REDIS_URL`    | defaults to localhost | not set                | ConfigMap, Service names         | the same ConfigMap                      |
| `SITE_PASSWORD`, `JWT_SECRET` | `.env`                | masked CI/CD variables | Secret (`kubectl create secret`) | the same Secret, created on the cluster |
| Image                         | not used              | GitLab registry        | `minikube image load`            | GitLab registry, via a pull Secret      |
| How you reach the app         | `localhost:3000`      | HTTPS through Caddy    | `minikube service` / NodePort    | Ingress on Traefik, HTTP or HTTPS       |

## Which doc covers what

- `docs/OPENSTACK.md`, `docs/TERRAFORM.md`, `docs/ANSIBLE.md` — the servers.
- `docs/K3S.md` — the cluster: nodes, ports, Traefik and Ingress, teardown.
- `docs/CI.md` — the pipeline, its variables and common failures.
- `docs/DOCKER.md`, `docs/DOCKER-COMPOSE.md` — containers locally.
- `docs/MONGODB.md`, `docs/REDIS.md` — the data stores.
- `docs/KUBERNETES.md` — `kubectl`, minikube, rollouts.
- `docs/TROUBLESHOOTING.md` — symptom to cause, across all of the above.
