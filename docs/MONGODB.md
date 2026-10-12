# MongoDB

Reference for the MongoDB container introduced in `mongodb`.

## Run locally

If the repo has a `docker-compose.yml`, start it with Compose:

```bash
docker compose up -d mongo
```

The data lives in the named volume `mongo-data`, so it survives
`docker compose down` and is wiped only by `docker compose down -v`.

Before you have a `docker-compose.yml`, start the container by hand:

```bash
docker run -d --name mongo -p 27017:27017 mongo:7
```

No volume is mounted then, so `docker rm mongo` wipes all data — fine for
local development.

## Useful commands

Open a shell inside the running container:

```bash
docker exec -it mongo mongosh
```

From there:

```js
use cloudbook
db.reports.find().pretty()
db.reports.countDocuments()
db.reports.deleteMany({}) // wipe the collection, keep the container
```

Or run a single command without an interactive shell:

```bash
docker exec -it mongo mongosh cloudbook --eval "db.reports.find().pretty()"
```

## GUI: MongoDB Compass

Prefer a GUI over `mongosh`? [MongoDB
Compass](https://www.mongodb.com/products/tools/compass) connects to
`mongodb://localhost:27017` and lets you browse the `cloudbook.reports`
collection visually — a good way to see field types and confirm
`createdAt` is actually a `Date`, not a string.

## Troubleshooting

- **"Name is already in use"** from `docker run --name mongo ...` or
  `docker compose up` — another container is called `mongo` (an old one
  you started by hand, or from another project): `docker rm mongo` (or
  `docker start mongo` to reuse it) before starting it again.
- **Port 27017 already in use** — something else is bound to it:
  ```bash
  docker ps --format '{{.Names}}\t{{.Image}}\t{{.Ports}}' | grep 27017
  ```
  Stop that container, or map an alternate host port (e.g. `-p
27099:27017`) and update `MONGODB_URI` to match.
- **Tests hang or fail to connect** — the container isn't running:
  `docker ps` (start it with `docker start mongo` or `docker compose up -d`). It doesn't restart automatically the way the app does with
  `--watch`.

## Inside the cluster

From the Kubernetes weeks on, MongoDB runs as one pod (a Deployment) behind
a Service called `mongo`, with its data on a PersistentVolumeClaim in week 5. The app reaches it as `mongodb://mongo:27017`.

```bash
kubectl exec -it deploy/mongo -- mongosh      # a shell inside the database pod
kubectl logs deploy/mongo                     # why it does not start
kubectl port-forward service/mongo 27017:27017   # reach it from Compass on your computer
```

- The image is `mongo:7`, not the newest. `mongo:8` crashes on the Ubuntu
  nodes the course uses (a MongoDB bug with the newer Linux kernel on
  them), so every issue uses `mongo:7`.
- Without a volume the data is lost when the pod is deleted. With one it
  survives, but lives on one node's disk: if that node is gone, so is the
  data.

## Further reading

- [MongoDB manual](https://www.mongodb.com/docs/manual/)
- [Node.js driver docs](https://www.mongodb.com/docs/drivers/node/current/)
