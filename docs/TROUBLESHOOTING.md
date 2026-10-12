# Troubleshooting

Symptom first, cause second. Each row points to the doc with the detail.
Start with the tool's own message: most problems are described in the
last lines of its output, or under `Events` in `kubectl describe`.

## Terraform, OpenStack and Ansible

| Symptom                                    | Likely cause                                             | Fix                                                         |
| ------------------------------------------ | -------------------------------------------------------- | ----------------------------------------------------------- |
| `terraform apply` fails with a quota error | Too many instances, cores or RAM for the project         | `openstack limits show --absolute`; see `docs/OPENSTACK.md` |
| "boot from image" fails, volume quota 0    | The server tries to create a volume                      | See the volume-quota section in `docs/OPENSTACK.md`         |
| Plan wants to destroy the server you have  | Wrong folder, a missing state file, or a changed name    | Do not apply; compare with `terraform state list`           |
| `UNREACHABLE` from Ansible                 | Wrong IP in `inventory.ini`, or not on LNU's network/VPN | Try `ssh ubuntu@<ip>` by hand, see `docs/ANSIBLE.md`        |
| `Host key verification failed`             | A new server on an address you used before               | `ssh-keygen -R <ip>`                                        |

## The cluster (k3s)

| Symptom                                        | Likely cause                                                     | Fix                                                                                 |
| ---------------------------------------------- | ---------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| `kubectl` times out                            | Port 6443 blocked, or `KUBECONFIG` points at another cluster     | `echo $KUBECONFIG`; see `docs/K3S.md`                                               |
| `x509: certificate is valid for ..., not <ip>` | The API certificate lacks that address                           | Reinstall with `--tls-san`, see `docs/K3S.md`                                       |
| Node `NotReady`                                | k3s stopped or out of memory on it                               | `sudo journalctl -u k3s` (or `k3s-agent`) on the node; a 1 GB flavor is too small   |
| The agent does not join                        | Wrong server URL or token, or port 6443 closed between the nodes | `sudo journalctl -u k3s-agent`; check the security group                            |
| Traefik pod never ready                        | Low memory, or a faulty `HelmChartConfig`                        | `kubectl -n kube-system logs deployment/traefik` and the `helm-install-traefik` pod |

## Pods and releases

| Symptom                               | Likely cause                                                | Fix                                                                   |
| ------------------------------------- | ----------------------------------------------------------- | --------------------------------------------------------------------- |
| `Pending`                             | No node has room, a volume is unbound, or a node is drained | `kubectl describe pod`, see `Events`                                  |
| `ImagePullBackOff` / `ErrImagePull`   | Wrong image name or tag, or the pull Secret is wrong        | `kubectl describe pod`; see `docs/KUBERNETES.md` and `docs/DOCKER.md` |
| `CrashLoopBackOff`                    | The container starts and dies: bad config, no database      | `kubectl logs <pod>` (add `--previous` for the one that died)         |
| `CreateContainerConfigError`          | A ConfigMap or Secret it names does not exist               | `kubectl get configmap,secret`                                        |
| `mongo` crashes at once               | `mongo:8` on the course's nodes                             | Use `mongo:7`, see `docs/MONGODB.md`                                  |
| Running but `0/1` ready               | The readiness probe fails                                   | `kubectl describe pod`, then `kubectl logs`                           |
| Rollout never finishes                | The new pods never get ready                                | `kubectl rollout status`, then `rollout undo`; fix the file in Git    |
| Changed a ConfigMap, nothing happened | Variables are read at pod start                             | `kubectl rollout restart deployment/<name>`                           |
| Your `kubectl scale` was undone       | A release applies the file's `replicas`                     | Change `replicas` in the file                                         |
| A few `502`s during a release         | Traffic reached a pod that was stopping                     | The `preStop` pause, see `docs/KUBERNETES.md`                         |
| Data gone after pod deletion          | No PersistentVolumeClaim                                    | `kubectl get pvc`                                                     |

## Reaching the site

| Symptom                             | Likely cause                                           | Fix                                                              |
| ----------------------------------- | ------------------------------------------------------ | ---------------------------------------------------------------- |
| `404 page not found` (plain text)   | Traefik has no rule for that host, port or path        | `kubectl get ingress`; see Ingress in `docs/K3S.md`              |
| `no available server`               | The Ingress matched, but its Service has no ready pods | `kubectl get endpoints cloudbook`                                |
| `502 Bad Gateway`                   | A pod is gone or just stopped                          | `kubectl get pods`; retry                                        |
| Browser shows a certificate warning | The Campus root is not trusted by it, expected         | Use `curl --cacert <root>` or import the root                    |
| Still Traefik's default certificate | The ACME challenge failed                              | `kubectl -n kube-system logs deployment/traefik \| grep -i acme` |
| Works by IP, not by name            | The hostname is wrong or not on LNU's network          | `getent hosts <name>`                                            |

## Pipelines

| Symptom                                     | Likely cause                                            | Fix                                                         |
| ------------------------------------------- | ------------------------------------------------------- | ----------------------------------------------------------- |
| No `deploy` job on a tag                    | `DEPLOY_HOST` missing, or the tag is not protected      | See `docs/CI.md`                                            |
| `quality` fails                             | Formatting or lint                                      | `npm run check` locally                                     |
| `Permission denied (publickey)` in `deploy` | The deploy key is not on the server, or is pasted wrong | See `docs/CI.md`                                            |
| Green job, old version still showing        | Browser cache, or the Deployment was not changed        | `kubectl rollout history`, `kubectl get deployment -o wide` |
