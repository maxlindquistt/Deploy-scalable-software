# CI/CD (GitLab)

Reference for the pipeline in `.gitlab-ci.yml` and `.gitlab/ci/`. The
issues change one job at a time; this page shows the whole thing and what
each part needs.

```mermaid
flowchart LR
  P["git push (any branch)"] --> Q["quality"]
  P --> T["test"]
  G["git push of a tag"] --> Q
  G --> T
  T --> B["build: image to the registry"]
  B --> D["deploy: ssh to the server"]
```

## Stages and when they run

| Stage     | File                     | Runs on                                     | What it does                                                      |
| --------- | ------------------------ | ------------------------------------------- | ----------------------------------------------------------------- |
| `quality` | `.gitlab/ci/quality.yml` | every push, branches and tags               | `npm ci`, lint, `format:check`                                    |
| `test`    | `.gitlab/ci/test.yml`    | every push                                  | the tests, with MongoDB and Redis as service containers           |
| `build`   | `.gitlab/ci/build.yml`   | tags only                                   | builds the image with kaniko, pushes `<registry>/<project>:<tag>` |
| `deploy`  | `.gitlab/ci/deploy.yml`  | tags only, and only if `DEPLOY_HOST` is set | connects to the server over ssh and releases the tagged image     |

The root `.gitlab-ci.yml` only lists the stages and `include:`s one file per
stage. A tag is the release signal: an ordinary push never deploys.

## What the `deploy` job did in each week

| Week | Target                    | What the job runs over ssh                                                               |
| ---- | ------------------------- | ---------------------------------------------------------------------------------------- |
| 1    | the single server         | `rsync public/` to the web root                                                          |
| 2    | the single server         | `docker login`, `docker pull`, replace the container with `docker run`                   |
| 6    | node 1 of the k3s cluster | `sudo k3s kubectl apply -f -` for each file in `k8s/`, `annotate`, then `rollout status` |

Between the single server and the cluster (week 5) you deployed by hand,
so the job had no target.

## Variables

Set in GitLab under **Settings → CI/CD → Variables**.

| Variable                          | Used by                | Notes                                                                                      |
| --------------------------------- | ---------------------- | ------------------------------------------------------------------------------------------ |
| `DEPLOY_HOST`                     | `deploy`               | the floating IP; Protected, Masked. If it is missing the job is silently skipped           |
| `SSH_PRIVATE_KEY`                 | `deploy`               | the dedicated deploy key; Protected, Visible (a multi-line value cannot be masked)         |
| `REGISTRY_USER`, `REGISTRY_TOKEN` | `deploy` (week 2 only) | a deploy token with `read_registry`; not needed once the cluster pulls with its own Secret |
| `SITE_PASSWORD`, `JWT_SECRET`     | `deploy` (week 2 only) | passed to `docker run`; in the cluster they are a Secret instead                           |

GitLab provides `CI_COMMIT_TAG`, `CI_REGISTRY`, `CI_REGISTRY_IMAGE`,
`CI_REGISTRY_USER` and `CI_REGISTRY_PASSWORD` itself. The build job uses
them to log in to and push to your project's own registry.

**Protected** means "only passed to pipelines on protected branches and
tags". `main` is protected by default; tags are not, so add a pattern such
as `v*` under **Settings → Repository → Protected tags**, or the tag
pipeline will not receive the variables and `deploy` is skipped.

## Reading a pipeline

1. **CI/CD → Pipelines**, open the pipeline for your tag.
2. A green pipeline is not proof of a deploy: look for the `deploy` job
   itself. It is absent when `DEPLOY_HOST` is missing or the tag is not
   protected.
3. Open the job to read its log. Find the failing line; the lines above it
   say which command it was.
4. A job that failed before it changed anything can be fixed and the tag
   moved (`git tag -f`, `git push -f origin <tag>`). If `deploy` already
   ran, use a new tag.

Useful from a terminal, with the `glab` CLI (set `GITLAB_HOST` for a
self-hosted GitLab):

```bash
glab ci status                 # the latest pipeline on this branch
glab ci view                   # interactive view of its jobs
glab ci trace deploy           # follow a job's log
```

## Common failures

- **Pipeline fails at once with no jobs** — the CI file has a YAML error;
  GitLab shows it under **CI/CD → Editor** or on the pipeline.
- **`quality` fails, so nothing after it runs** — run `npm run check`
  locally and commit the formatted result.
- **`Permission denied (publickey)` in `deploy`** — the public half of the
  deploy key is not in `~/.ssh/authorized_keys` on the target, or
  `SSH_PRIVATE_KEY` has the wrong content (header and footer lines
  included, no extra characters).
- **Host key error** — `DEPLOY_HOST` contains quotes or a newline; copy it
  with `terraform output -raw floating_ip`.
- **`ImagePullBackOff` after a green job on the cluster** — the pull Secret
  or the image tag is wrong, see `docs/KUBERNETES.md`.
- **`rollout status` times out** — a new pod does not become ready;
  `kubectl get pods` and `kubectl describe pod <name>` show why.
