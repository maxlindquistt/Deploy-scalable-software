# docs/

Reference material per tool/technology that doesn't fit in a single
issue: command references, common pitfalls, and troubleshooting. Ships
with the student repo (unlike `teacher/`). See `/CLAUDE.md` for the full
repo structure.

Start with [`ARCHITECTURE.md`](ARCHITECTURE.md) for the big picture of how
everything built in the module fits together.

| File                                               | Covers                                                         |
| -------------------------------------------------- | -------------------------------------------------------------- |
| [`ARCHITECTURE.md`](ARCHITECTURE.md)               | how everything fits together, week by week                     |
| [`TROUBLESHOOTING.md`](TROUBLESHOOTING.md)         | symptom to cause, across all tools                             |
| [`OPENSTACK.md`](OPENSTACK.md)                     | the CLI, credentials, keys, flavors and quota, HTTPS hostnames |
| [`TERRAFORM.md`](TERRAFORM.md)                     | plan/apply/destroy, reading a plan, `-replace`, state          |
| [`ANSIBLE.md`](ANSIBLE.md)                         | inventory, playbooks and roles, common errors                  |
| [`CI.md`](CI.md)                                   | the GitLab pipeline, its variables, common failures            |
| [`DOCKER.md`](DOCKER.md)                           | images, containers, the GitLab registry                        |
| [`DOCKER-COMPOSE.md`](DOCKER-COMPOSE.md)           | local multi-container development                              |
| [`MONGODB.md`](MONGODB.md), [`REDIS.md`](REDIS.md) | the data stores, locally and in the cluster                    |
| [`KUBERNETES.md`](KUBERNETES.md)                   | `kubectl`, minikube, rollouts, probes                          |
| [`K3S.md`](K3S.md)                                 | the real cluster: ports, Traefik and Ingress, teardown         |
