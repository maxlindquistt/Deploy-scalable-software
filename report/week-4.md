# Week 4 — A login, and the whole app in Kubernetes

## What I did

I added a login: `POST /api/login` checks `SITE_PASSWORD` and sets a signed JWT in an httpOnly
cookie, and `requireAuth` protects posting a report. Then I set up minikube and ran the whole app
in Kubernetes: a Deployment and a Service each for MongoDB, Redis and Cloudbook in `k8s/`, the
database URLs in a ConfigMap and `SITE_PASSWORD`/`JWT_SECRET` in a Secret created with `kubectl`.
I finished by comparing Compose and Kubernetes in the README.

## What I learned

In Kubernetes I describe what I want and the cluster keeps making it true: delete a pod and the
Deployment makes a new one. Services give pods a stable name, so `mongodb://mongo:27017` works
just like in Compose. But it doesn't keep data unless I ask for it, which Compose did with a
volume.

## Notes to remember

- `minikube start`, then `kubectl apply -f k8s/` and `kubectl get pods,svc`.
- minikube has its own image store: build `cloudbook:local` and `minikube image load
cloudbook:local`, or the pod gets stuck in `ErrImagePull`.
- `minikube service cloudbook --url` or `kubectl port-forward service/cloudbook 3000:3000` to open
  the app.
- `kubectl create secret generic cloudbook-secrets --from-literal=SITE_PASSWORD=...
--from-literal=JWT_SECRET=...`, never committed to the repo.
- Pods read env vars only when they start: `kubectl rollout restart deployment/cloudbook` after
  changing the ConfigMap, Secret or image.
- `kubectl logs deploy/cloudbook` and `kubectl describe pod <name>` when something doesn't start.
- Don't commit the `kubectl` binary (62 MB); it's in `.gitignore` now.

## Questions

Answer in your own words, a few sentences each. Short and correct beats long.

1. Name the Kubernetes objects you created and say in one sentence what each one is for (Pod, Deployment, Service, ConfigMap, Secret).

   _Your answer:_ A Pod is one or more containers running together, the smallest thing Kubernetes runs. A
   Deployment keeps a number of identical pods running from a template and replaces them when they
   die or change. A Service gives a set of pods (picked by label) one stable name and address, like
   `mongo`. A ConfigMap holds non-secret settings such as `MONGODB_URI`, and a Secret holds
   passwords and keys; both become env vars through `envFrom`.

2. Why is a Secret not safe just because it is called Secret? What does base64 do and not do?

   _Your answer:_ The values are only base64-encoded, which is a reversible encoding and not encryption:
   anyone who can read the Secret can run `base64 -d` and get the password. Its safety comes from who
   is allowed to read it (access control on the cluster) and from keeping it out of git, not from
   the name.

3. What happened to the data when you deleted the MongoDB pod, and why?

   _Your answer:_ It was gone. The Deployment started a new MongoDB pod right away, but the data lived in the
   old container's own filesystem, and my `mongo.yaml` has no volume, so the new pod started empty.
   The reports disappeared while the Redis counter could still show the old number.

4. What is the difference between a Deployment's desired state and what is actually running? Show an example from your own commands.

   _Your answer:_ The desired state is what I wrote in the manifest, like `replicas: 1` for `mongo`; the actual
   state is what's running right now. When I ran `kubectl delete pod -l app=mongo`,
   `kubectl get pods` showed the old pod terminating and a new one already being created, because
   the Deployment saw 0 running pods where it wanted 1. With
   `kubectl scale deployment cloudbook --replicas=3`, `kubectl get deployment` showed `READY 1/3`
   until the new pods started.

5. Compose or Kubernetes: when would you pick which? (Your answer from `4-60` can be a start.)

   _Your answer:_ Compose for a small app on one machine: one file, one command, nothing more to run. Kubernetes
   when it has to stay up if a server dies, run several copies behind one address, or be updated
   without downtime, because then the extra YAML and concepts pay for themselves.
