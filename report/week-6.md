# Week 6 — Releases, and looking back

## What I did

I changed the `deploy` job to release to the k3s cluster. It writes the tag into the image
line, applies `k8s/` over SSH on node 1, marks the release with a `change-cause` annotation and
waits for `kubectl rollout status`. I added a readiness probe and a 10-second `preStop` sleep so
releases don't drop requests, and fixed MongoDB so it runs as its own user (999) on the volume.
Last, I moved HTTPS to Traefik with an ACME resolver for the Campus CA and a redirect from HTTP
to HTTPS.

## What I learned

A tag is now the whole release: build, push, apply, wait. The job fails if the pods never get
ready, and the old pods keep serving meanwhile. I saw that when the readiness path was wrong
(`/healthy`). Rolling back is one command because the old ReplicaSet is still there.

## Notes to remember

- `kubectl rollout history deployment/cloudbook` shows the releases by their `change-cause`.
- `kubectl rollout undo deployment/cloudbook` (or `--to-revision=N`) to go back.
- `kubectl rollout status deployment/cloudbook --timeout=120s` makes CI fail on a broken release.
- A wrong probe path doesn't crash anything: the new pods just never get ready. Check
  `kubectl describe pod`.
- Traefik in k3s is configured with a `HelmChartConfig` in `kube-system`, not by editing its
  Deployment.
- `kubectl get ingress` must show the right host, or Traefik won't route or request a cert.

## State before destroy

<!-- Paste the output of the commands in the wrap-up issue's "Take a last look" step, as text in a code block. Add a screenshot of the site with the address bar visible. -->

```
Wed 02 Dec 2026 02:49:15 PM CET
default
NAME                 STATUS   ROLES           AGE    VERSION        INTERNAL-IP   EXTERNAL-IP   OS-IMAGE             KERNEL-VERSION             CONTAINER-RUNTIME
cloudbook-server-1   Ready    control-plane   11d    v1.37.2+k3s1   10.20.0.192   <none>        Ubuntu 26.04.1 LTS   7.0.0-44-generic (amd64)   containerd://2.3.7-k3s1
cloudbook-server-2   Ready    <none>          5d1h   v1.37.2+k3s1   10.20.0.27    <none>        Ubuntu 26.04.1 LTS   7.0.0-44-generic (amd64)   containerd://2.3.7-k3s1
cloudbook-server-3   Ready    <none>          5d1h   v1.37.2+k3s1   10.20.0.156   <none>        Ubuntu 26.04.1 LTS   7.0.0-44-generic (amd64)   containerd://2.3.7-k3s1
NAME                         READY   STATUS    RESTARTS       AGE    IP           NODE                 NOMINATED NODE   READINESS GATES
cloudbook-65cf88f5db-dbvjs   1/1     Running   0              31m    10.42.1.22   cloudbook-server-2   <none>           <none>
cloudbook-65cf88f5db-lj8s4   1/1     Running   0              31m    10.42.2.27   cloudbook-server-3   <none>           <none>
cloudbook-65cf88f5db-nflfg   1/1     Running   0              31m    10.42.0.31   cloudbook-server-1   <none>           <none>
mongo-8677c7b996-rh5jm       1/1     Running   0              114m   10.42.2.19   cloudbook-server-3   <none>           <none>
redis-65c68d9897-6626t       1/1     Running   1 (4d6h ago)   5d1h   10.42.1.12   cloudbook-server-2   <none>           <none>
NAME                        READY   UP-TO-DATE   AVAILABLE   AGE
deployment.apps/cloudbook   3/3     3            3           11d
deployment.apps/mongo       1/1     1            1           5d1h
deployment.apps/redis       1/1     1            1           11d

NAME                 TYPE        CLUSTER-IP      EXTERNAL-IP   PORT(S)     AGE
service/cloudbook    ClusterIP   10.43.253.91    <none>        3000/TCP    11d
service/kubernetes   ClusterIP   10.43.0.1       <none>        443/TCP     11d
service/mongo        ClusterIP   10.43.250.46    <none>        27017/TCP   11d
service/redis        ClusterIP   10.43.158.199   <none>        6379/TCP    11d

NAME                                  CLASS     HOSTS                ADDRESS                              PORTS   AGE
ingress.networking.k8s.io/cloudbook   traefik   cu2060.camp.lnu.se   10.20.0.156,10.20.0.192,10.20.0.27   80      11d

NAME                               STATUS   VOLUME                                     CAPACITY   ACCESS MODES   STORAGECLASS   VOLUMEATTRIBUTESCLASS   AGE
persistentvolumeclaim/mongo-data   Bound    pvc-9aafd661-9a5f-4a82-b544-38ff9339fc21   1Gi        RWO            local-path     <unset>                 5d1h
persistentvolumeclaim/redis-data   Bound    pvc-ee30a4d6-ff9a-4220-9190-a2c01759725e   1Gi        RWO            local-path     <unset>                 5d1h
deployment.apps/cloudbook 
REVISION  CHANGE-CAUSE
2         <none>
3         <none>
4         Release v6.0.1
5         Release v6.0.1
6         Release v6.0.1
7         Release v6.0.1
8         Release v6.0.2
10        Release v6.1.2
11        Release v6.0.4
12        Release v6.1.5
13        Release v6.2.0

+------------------------+--------------------+--------+------------------------+--------------------------+-----------+
| ID                     | Name               | Status | Networks               | Image                    | Flavor    |
+------------------------+--------------------+--------+------------------------+--------------------------+-----------+
| 0f726edc-c912-4f79-    | cloudbook-server-2 | ACTIVE | cloudbook-             | Ubuntu server 26.04.1    | c1-r2-d10 |
| b557-066ec195f2b6      |                    |        | network=10.20.0.27,    | autoupgrade              |           |
|                        |                    |        | 172.27.60.214          |                          |           |
| 4fffd85a-34e0-4cae-    | cloudbook-server-3 | ACTIVE | cloudbook-             | Ubuntu server 26.04.1    | c1-r2-d10 |
| 84c5-53ee99ff4535      |                    |        | network=10.20.0.156,   | autoupgrade              |           |
|                        |                    |        | 172.27.62.184          |                          |           |
| 8d547096-43dd-4776-    | cloudbook-server-1 | ACTIVE | cloudbook-             | Ubuntu server 26.04.1    | c1-r2-d10 |
| 907c-ea8790b372f2      |                    |        | network=10.20.0.192,   | autoupgrade              |           |
|                        |                    |        | 172.27.62.60           |                          |           |
+------------------------+--------------------+--------+------------------------+--------------------------+-----------+
```

![The site before destroy](week-6-site.png)

## Questions

Answer in your own words, a few sentences each. Short and correct beats long.

1. Walk through what happens from `git tag` to new pods running. Which step could fail, and how would you notice?

   _Your answer:_ Pushing the tag starts a pipeline: lint and tests run, then Kaniko builds the
   image and pushes it to the registry as `:<tag>`. The deploy job puts that tag in
   `cloudbook.yaml`, applies the manifests over SSH and waits on `rollout status`. Kubernetes
   starts new pods one at a time, and each old one is removed only when a new one is ready. Any
   step can fail: tests, registry login, SSH key, `ImagePullBackOff`, or a probe that never passes.
   I'd notice from a red job in the pipeline. For the last two, `rollout status` times out after
   120 s.

2. Why does CI connect over ssh instead of using `kubectl` against the API directly? What are the trade-offs of that choice?

   _Your answer:_ This way CI only needs an SSH key, which I already had from week 1. I don't
   have to store the admin kubeconfig in GitLab or open port 6443 to the runners. The downside is
   that the key gives `sudo` on node 1, which is more than deploying needs. Deploys also depend on
   that one node. With `kubectl` directly I could use a ServiceAccount that is only allowed to
   update the Deployment.

3. What protects visitors during a release, and what does a rollback do that a new release does not?

   _Your answer:_ The rolling update with three replicas and a readiness probe, so traffic only
   goes to pods that answer. The `preStop` sleep gives Traefik and the Service time to stop
   sending to a pod before it shuts down. A rollback switches back to the previous ReplicaSet
   that's already in the cluster: no build, no pipeline, just seconds. A new release has to go
   through the whole pipeline first.

4. If you did the HTTPS step: where is the certificate stored, and what renews it? If you skipped it: what would it take?

   _Your answer:_ Traefik gets it from the Campus CA over ACME with the `campus` resolver and
   stores it in `/data/acme.json` inside the Traefik pod. Traefik also renews it by itself before
   it expires. Since that storage isn't persistent, a new Traefik pod just requests a new
   certificate.

5. Looking at all six weeks: which shortcut in the setup (single control plane, databases on one disk, secrets by hand, ...) would hurt first with real visitors, and what would you change first? What is the most important thing you learned, and what would you like to learn next?

   _Your answer:_ The databases on one node's local disk with no backup. If that node or its
   disk dies, every report is gone, and that can't be fixed afterwards. I'd add regular MongoDB
   backups off the cluster first, then move to replicated storage. The most important thing I
   learned is to describe the whole setup as code (Terraform, Ansible, manifests, CI), so I can
   rebuild it and see exactly what changed. Next I'd like to learn monitoring (Prometheus and
   Grafana) and GitOps with something like Argo CD.
