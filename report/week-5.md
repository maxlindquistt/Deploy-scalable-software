# Week 5 — A real cluster on OpenStack

## What I did

I changed Terraform to create three servers (`node_count`) and opened port 6443 for the
Kubernetes API, plus all traffic between members of the security group so the nodes can talk
to each other. A new Ansible playbook (`k3s.yml`) installs k3s as a server on node 1 and joins
nodes 2 and 3 as agents with the server's token. Then I deployed Cloudbook to the cluster with
an Ingress on my hostname and an `imagePullSecret` for the GitLab registry, scaled it to three
replicas, and gave MongoDB and Redis PersistentVolumeClaims so the data survives a pod dying.

## What I learned

Moving from minikube to a real cluster barely changed the manifests. The new work was all
around them: networking between nodes, the join token, the registry login. k3s brings its own
container runtime, ingress (Traefik) and storage (`local-path`), so I didn't need Docker or Caddy
on the nodes. A PVC keeps data when a pod dies, but only on the disk of one node.

## Notes to remember

- `ansible-playbook k3s.yml` fetches a `kubeconfig` to my machine; `export
KUBECONFIG=infra/ansible/kubeconfig` and `kubectl` works from my laptop.
- `kubectl get pods -o wide` shows which node each pod runs on.
- Private registry: `kubectl create secret docker-registry gitlab-registry ...` and
  `imagePullSecrets` in the Deployment, or the pod ends up in `ImagePullBackOff`.
- Databases with a `ReadWriteOnce` volume need `strategy: Recreate`, otherwise the new pod waits
  for a volume the old pod still holds.
- Redis needs `--appendonly yes` to actually write its data to disk.
- `kubectl drain <node> --ignore-daemonsets` and `kubectl uncordon <node>` to test a node going
  away.

## Questions

Answer in your own words, a few sentences each. Short and correct beats long.

1. What do the control plane and an agent node each do? What happens to the app if node 1 disappears? If node 2 does?

   _Your answer:_ The control plane (node 1) runs the API server, the scheduler and the cluster
   state, and decides what should run where. Agents only run the pods they are given. It also runs
   pods itself in k3s. If node 1 disappears, the pods on nodes 2 and 3 keep serving, but nothing
   can be rescheduled and `kubectl` and deploys stop working. If node 2 disappears, the control
   plane notices after a few minutes and moves its Cloudbook pod elsewhere, but Redis is stuck,
   because its volume lives on node 2.

2. Why can any node's floating IP reach the app? Follow one request from your browser to a pod.

   _Your answer:_ k3s runs Traefik behind a LoadBalancer Service, which listens on ports 80/443 on
   every node. The browser hits any node's floating IP, Traefik on that node matches the host
   `cu2060.camp.lnu.se` in the Ingress and forwards to the `cloudbook` Service. The Service picks one
   of the three pods, which can be on another node, and the packet goes there over the pod
   network between the nodes.

3. Where does a PersistentVolume live with `local-path`, and what does that mean when a node is drained?

   _Your answer:_ It's just a folder on the disk of the node where the pod first ran (under
   `/var/lib/rancher/k3s/storage`), and the volume is pinned to that node. When I drain that
   node, the database pod can't start anywhere else. It stays `Pending` until the node is back,
   because the data doesn't move with it.

4. What is the difference between a readiness and a liveness probe? Why does `/health` not check the databases?

   _Your answer:_ Readiness asks "can this pod take traffic now?". If it fails, the pod is taken
   out of the Service but keeps running. Liveness asks "is this process stuck?". If it fails, the
   container is restarted. If `/health` checked MongoDB, a database outage would make every app
   pod fail at the same time and get restarted over and over, which doesn't fix the database and
   only makes things worse.

5. What would you change in this setup before trusting it with real users' data?

   _Your answer:_ Back up MongoDB somewhere off the cluster, and put the data on storage that
   isn't tied to one node (or use a replicated or managed database). I'd also add more than one
   control plane node, resource limits on the pods, and some monitoring so I know when something
   is down before users tell me.
