# Kubernetes (minikube and k3s)

Reference for the Kubernetes basics introduced from `minikube-setup`
onward, used in weeks 4–6. The objects and `kubectl` commands are the same
on minikube and on the k3s cluster; the minikube-only parts are marked.
See each issue for what to actually deploy, and `docs/K3S.md` for what is
different on the real cluster.

```mermaid
flowchart LR
  K["kubectl"] -->|"talks to the API of"| C["Cluster (minikube locally)"]
  C --- N["Node: a machine that runs pods"]
  D["Deployment\nkeeps N pods running"] -->|"creates from a template"| P["Pod\nwraps your container(s)"]
  S["Service\nstable name and address"] -->|"finds pods by label"| P
  CF["ConfigMap / Secret\nsettings and passwords"] -.->|"envFrom"| P
  P -->|"runs on"| N
```

## Install

- **minikube**: [minikube start](https://minikube.sigs.k8s.io/docs/start/)
  has current instructions for Linux, macOS, and WSL — pick the "docker"
  driver option, since Docker is already installed from `dockerize`.
- **kubectl**: minikube can run it for you as `minikube kubectl --`, but a
  standalone install is more convenient — see
  [Install Tools](https://kubernetes.io/docs/tasks/tools/) and use the
  same `kubectl` for every week 4/5/6 issue.

## Cluster lifecycle (minikube)

```bash
minikube start --driver=docker   # create and start the local cluster
minikube status                  # is it running?
minikube stop                    # stop it, keeps its state
minikube delete                  # tear it down completely
minikube dashboard               # open a web UI in the browser
minikube image load <image>      # copy a local Docker image into the cluster
minikube image ls                # images the cluster's node has
minikube service <name> --url    # URL for a NodePort Service
```

## Useful kubectl commands

```bash
kubectl get nodes                     # the cluster's node(s)
kubectl get pods                      # pods in the current namespace
kubectl get all                       # pods, services, deployments, etc.
kubectl describe pod <name>           # events, image, status — first stop when something won't start
kubectl logs <pod-name>               # a pod's stdout/stderr
kubectl port-forward pod/<name> 8080:8080   # reach a pod from localhost (Ctrl-C to stop)
kubectl delete pod/deployment/service <name>
kubectl apply -f <file-or-dir>        # create/update from a manifest (or every manifest in a directory)
kubectl delete -f <file-or-dir>       # remove what a manifest created
kubectl get deployments,services      # several kinds at once
kubectl get pods --show-labels        # labels are how Services find pods
kubectl describe service <name>       # shows Endpoints: the pod IPs it forwards to
kubectl exec deploy/<name> -- <cmd>   # run a command inside a Deployment's pod
kubectl scale deployment <name> --replicas=N
kubectl rollout restart deployment/<name>   # new pods; needed after a ConfigMap/image change
kubectl rollout status deployment/<name>    # wait for a rollout to finish
kubectl port-forward service/<name> 3000:3000
kubectl create secret generic <name> --from-literal=KEY=value
kubectl get storageclass,pvc,pv       # storage: classes, claims, volumes
kubectl describe pvc <name>           # Bound or Pending, and why
kubectl get secret <name> -o jsonpath='{.data.KEY}' | base64 -d   # base64 is encoding, not encryption
kubectl get pods -o wide              # which node each pod runs on
kubectl get pods -w                   # watch pods change; Ctrl-C to stop
kubectl describe node <name>          # conditions, capacity, the pods on it
kubectl diff -f <file>                # what apply would change, without applying
kubectl apply -f <file> --dry-run=server   # ask the API to validate it, change nothing
kubectl drain <node> --ignore-daemonsets --delete-emptydir-data   # empty a node for maintenance
kubectl uncordon <node>               # let pods be scheduled on it again
```

## Releases and rollouts

A **rollout** is what a Deployment does when its pod template changes
(a new image, a changed environment variable): it starts new pods and
stops old ones, a few at a time, so the app stays up.

```bash
kubectl set image deployment/<name> <container>=<image>:<tag>   # change the image by hand
kubectl rollout status deployment/<name> --timeout=120s         # wait; non-zero exit if it stalls
kubectl rollout history deployment/<name>                       # the revisions, with CHANGE-CAUSE
kubectl rollout undo deployment/<name>                          # back to the previous revision
kubectl rollout undo deployment/<name> --to-revision=3          # back to a specific one
kubectl annotate deployment/<name> kubernetes.io/change-cause='Release v1.2.3' --overwrite
kubectl rollout restart deployment/<name>                       # new pods, same template
```

- **Surge and unavailable.** By default a Deployment may run 25 % more
  pods than `replicas` during a rollout (`maxSurge`) and may have 25 %
  fewer ready (`maxUnavailable`). Both round to whole pods: at 3 replicas
  that is one extra pod and none missing.
- **A new pod that never gets ready** (a failing readiness probe) never
  gets traffic, and the old pods are kept. The rollout stalls; after
  `progressDeadlineSeconds` (10 minutes by default) it is marked as failed,
  and `rollout status` exits non-zero.
- **`rollout undo` changes the cluster, not your files.** The Deployment
  goes back to the earlier template while the manifest in Git still has
  the bad change. kubectl warns that the resource was managed with
  `apply` and that the `last-applied-configuration` annotation is not
  updated. Fix the file and release again; do not leave the cluster and
  Git disagreeing.
- **Hand changes do not survive a release.** `kubectl scale` or
  `kubectl set image` change the live object; the next `kubectl apply` of
  the file puts the file's values back.
- **Dropped requests during a release** (a few `502` or connection
  errors) come from a pod receiving a request just as it stops. A
  `preStop` hook that sleeps for a few seconds gives the load balancer time
  to stop sending to it.
- **`CHANGE-CAUSE` is `<none>`** for revisions where nobody set the
  annotation. It is only written when you (or the deploy job) set it.

## Troubleshooting

- **`minikube start` fails or hangs** — confirm Docker itself is working
  first (`docker ps`); minikube's docker driver runs the cluster as a
  Docker container and can't start if Docker can't.
- **The node stays `NotReady`** — look at what is failing:
  `kubectl get pods -A` shows pods in `kube-system` that crash, and
  `kubectl describe node minikube` shows why under `Conditions`. A pod
  that stays `Pending` with "untolerated taint" in its events is the same
  problem seen from the pod's side. On Linux, `kube-proxy` crashing with
  "too many open files" means the host has run out of inotify instances,
  often because other containers or clusters are running: raise the limit
  with `sudo sysctl fs.inotify.max_user_instances=512`, then
  `minikube delete` and `minikube start --driver=docker`.
- **A pod stays `Pending`** — `kubectl describe pod <name>` shows why at
  the bottom, under `Events`: not enough memory on any node, a volume
  that is not bound, or a node that is drained.
- **Changes to a manifest don't seem to apply** — `kubectl apply -f`
  updates existing resources by name; a typo'd `name:` field creates a
  new one alongside the old rather than replacing it. `kubectl get all`
  to check what's actually there.
- **`unknown field "..."` or `error converting YAML` from `kubectl apply`**
  — almost always indentation. YAML's structure is its indentation: a
  key that should be nested under another (like `name:` under
  `configMapRef:`) but lines up with it is read as a separate field.
  Check the line the error names, use spaces (never tabs), and compare
  with the example in the issue. A `null` in the error text, such as
  `"configMapRef":null`, shows which key ended up empty.
- **Starting fresh (minikube)** — `minikube delete` followed by
  `minikube start --driver=docker` discards all cluster state and starts
  clean.
- **`ErrImagePull` / `ImagePullBackOff` for your own image** — on
  minikube the node has its own image store: `minikube image load <image>`
  copies yours in, and the tag must not be `latest` (or absent) or
  Kubernetes tries to pull it from a registry. On the k3s cluster the
  image comes from the GitLab registry, and the usual cause is the pull
  secret: `unauthorized` means a wrong or expired deploy token, `not
found` a wrong image name or a tag that was never built.
- **Changed a ConfigMap but nothing happened** — environment variables
  are read when a pod starts: `kubectl rollout restart deployment/<name>`.
- **`CreateContainerConfigError`** — the pod refers to a ConfigMap or
  Secret that doesn't exist. `kubectl describe pod` says which.
- **Is a pod "Running" but broken?** — without a readiness probe,
  Kubernetes only knows the process started, not that the app works.
  `kubectl logs` tells the truth.

## Health checks (probes)

- **Readiness probe** — may the pod get traffic? Failing keeps it out of
  the Service's endpoints; rolling updates wait for it.
- **Liveness probe** — is the container stuck? Failing restarts it.
- `kubectl describe pod <name>` shows both under the container, and the
  failures under **Events** (`Readiness probe failed`, `Liveness probe
failed`, `will be restarted`). `kubectl describe service <name>` shows
  the ready pods as `Endpoints:`.
- `kubectl rollout status deployment/<name> --timeout=30s` waits for a
  rollout, and gives up if it can't finish.

## Further reading

- [kubectl Quick Reference](https://kubernetes.io/docs/reference/kubectl/quick-reference/)
- [Kubernetes Concepts](https://kubernetes.io/docs/concepts/)
