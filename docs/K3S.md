# k3s

Reference for the cluster built from `k3s-one-node` onward. The
Kubernetes objects and `kubectl` commands are the same as in
`docs/KUBERNETES.md`; this file covers what is different when the
cluster is real.

## What k3s is

A lightweight, certified Kubernetes distribution: the control plane and
the node agent are one binary, started as a systemd service. It bundles
what a cluster usually needs added by hand:

- **Traefik** as the ingress controller, with a `LoadBalancer` that uses
  ports 80 and 443 on the nodes.
- **CoreDNS** for cluster DNS (Service names such as `mongo`).
- **local-path-provisioner**, a default StorageClass that keeps volumes
  as directories on the node.
- **metrics-server**, for `kubectl top`.

## Server and agents

|                                        | `k3s server` | `k3s agent`                |
| -------------------------------------- | ------------ | -------------------------- |
| Kubernetes API (`kubectl` talks to it) | yes          | no                         |
| Runs your pods                         | yes          | yes                        |
| Service name on the node               | `k3s`        | `k3s-agent`                |
| Joins a cluster with                   | —            | the server's URL and token |

This course has one server (node 1) and, from `add-nodes`, two agents.

## Ports

| Port        | Used for                                                                                    | Opened to                                            |
| ----------- | ------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| 6443/tcp    | Kubernetes API                                                                              | `allow_cidr` (so `kubectl` works from your computer) |
| 80, 443/tcp | Traefik: HTTP and HTTPS to your apps; port 80 is also where the CA's ACME challenge arrives | `allow_cidr`                                         |
| 22/tcp      | SSH, for Ansible, and for the CI deploy job                                                 | `allow_cidr`                                         |
| everything  | node to node (kubelet 10250, pod network UDP 8472, ...)                                     | the security group itself                            |

## Ingress and Traefik

An **Ingress** is a Kubernetes object that says "send requests that look
like this to that Service". It does nothing by itself: an **ingress
controller** reads Ingresses and does the routing. In k3s that is Traefik.

```yaml
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: cloudbook
spec:
  rules:
    - host: <hostname> # leave out to match any address
      http:
        paths:
          - path: /
            pathType: Prefix
            backend:
              service:
                name: cloudbook
                port:
                  number: 3000
```

- **How a request travels:** floating IP on node 1 → port 80/443 on the node
  → Traefik's Service (a `LoadBalancer` that k3s implements on every node)
  → the Traefik pod → the Service named in the Ingress → one of its pods.
  Any node would do as the entry; the floating IP happens to be on node 1.
- **Entry points.** Traefik listens on `web` (port 80) and `websecure`
  (port 443). An Ingress annotation chooses which:
  `traefik.ingress.kubernetes.io/router.entrypoints: websecure`.
- **No matching rule** gives Traefik's own `404 page not found`. `no
available server` means a rule matched but the Service has no ready pods.
- **Changing Traefik itself.** k3s installs Traefik with Helm. You adjust it
  with a `HelmChartConfig` in `kube-system`, whose `valuesContent` is merged
  over k3s's defaults; k3s then re-installs Traefik, with a few seconds
  without an ingress:

  ```bash
  kubectl apply -f infra/k3s/traefik-config.yaml
  kubectl -n kube-system get pods -w           # helm-install-traefik, then a new traefik pod
  kubectl -n kube-system logs deployment/traefik
  kubectl -n kube-system get helmchartconfig,helmchart
  ```

- **HTTPS with ACME.** A _certificate resolver_ in `valuesContent` makes
  Traefik request certificates from a CA over ACME for the host in an
  Ingress that carries the annotation
  `traefik.ingress.kubernetes.io/router.tls.certresolver: <resolver>`. A CA
  Traefik does not know by default (LNU's Campus CA) needs its root
  certificate mounted from a ConfigMap and named in `LEGO_CA_CERTIFICATES`.
  Certificates are kept in `/data/acme.json` inside the pod, which is
  lost whenever the pod is replaced (they are requested again, and until
  that works the browser sees Traefik's default certificate). Read the ACME
  messages with `kubectl -n kube-system logs deployment/traefik | grep -i
acme`.
- **Redirecting HTTP to HTTPS** for the whole port 80 is a setting on the
  `web` port in the same `valuesContent`
  (`ports.web.http.redirections.entryPoint`).

## Kubeconfig

`kubectl` reads the clusters it knows about from the file named by the
`KUBECONFIG` environment variable, or `~/.kube/config` if unset. The k3s
role fetches the cluster's own file to `infra/ansible/kubeconfig`
(gitignored: it contains your admin credentials).

```bash
export KUBECONFIG=$PWD/infra/ansible/kubeconfig   # this terminal only
kubectl config get-contexts                       # which clusters/contexts
kubectl cluster-info                              # API address and core services
unset KUBECONFIG                                  # back to ~/.kube/config (minikube)
```

## On the node

```bash
ssh ubuntu@<floating-ip>
sudo systemctl status k3s                  # or k3s-agent on an agent
sudo journalctl -u k3s -n 50               # the server's log
sudo k3s kubectl get nodes                 # kubectl without a kubeconfig
sudo cat /var/lib/rancher/k3s/server/node-token   # what agents join with
/usr/local/bin/k3s-uninstall.sh            # remove k3s from a server node
```

## Troubleshooting

- **`kubectl` times out** — port 6443 is not reachable: check the
  security group (`terraform apply`) and whether your network allows
  outgoing 6443. From the node, `sudo k3s kubectl get nodes` shows if the
  cluster itself is up.
- **`x509: certificate is valid for ..., not <ip>`** — the API
  certificate does not list the address you connect to. The role passes
  `--tls-san <floating-ip>` at install; reinstalling after an IP change
  is needed (`k3s-uninstall.sh`, then rerun the playbook).
- **Node `NotReady`** — `sudo journalctl -u k3s` (or `k3s-agent`) on the
  node; `kubectl describe node <name>` shows the conditions.

## Taking the cluster down

`terraform destroy` in `infra/terraform/` removes the servers, floating
IPs, network and security group, and with them everything stored on the
nodes' disks: the databases' volumes, the images, the cluster state. It
cannot be undone. Terraform destroys only what is in its state file, so run
it on the computer that ran `apply`. Check afterwards with `openstack server
list` and `openstack floating ip list`; both should be empty. A later
`apply` gives new floating IPs, so `inventory.ini`, the kubeconfig and the
hostname derived from the IP all change.

## Further reading

- [k3s documentation](https://docs.k3s.io/)
- [k3s requirements and ports](https://docs.k3s.io/installation/requirements)
