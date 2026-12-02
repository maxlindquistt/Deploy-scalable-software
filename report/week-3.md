# Week 3 — MongoDB, Redis and Docker Compose

## What I did

I connected the app to MongoDB (`src/db.js`) and added a form and routes to submit and list
cloud reports, newest first. Then I added Redis (`src/redis.js`) and a counter: every new report
runs `INCR reports:count` and `GET /api/reports/count` reads it. I wrote tests for the routes,
added `mongo` and `redis` as services in the CI test job, and finally put both databases in a
`docker-compose.yml` with volumes so I start them with one command.

## What I learned

The app has to connect before it starts listening, and every route has to handle a database
that's down. The tests are integration tests, so CI needs the real databases as services too; I
forgot Redis the first time and the pipeline failed. Compose is just the `docker run` flags written
down.

## Notes to remember

- `docker compose up -d`, `docker compose ps`, `docker compose down` (add `-v` to also delete the
  volumes and the data).
- `docker exec -it mongo mongosh cloudbook` then `db.reports.find()`;
  `docker exec -it redis redis-cli GET reports:count`.
- MongoDB driver v4+: `insertOne` returns `{ acknowledged, insertedId }`, there is no
  `result.ops` anymore.
- `import assert from 'node:assert'` is a default export, not `{ assert }`. Import `test`,
  `before`, `after` from `node:test` too.
- Redis returns strings: `parseInt(await get(...) ?? '0', 10)`.
- `container_name` in compose clashes with old containers from `docker run --name mongo`: remove
  them first.

## Questions

Answer in your own words, a few sentences each. Short and correct beats long.

1. Why does the app use two different databases? What is each one good at here?

   _Your answer:_ MongoDB stores the reports themselves: documents I can query and sort and that must not be
   lost. Redis is an in-memory key-value store, so a counter like `reports:count` is a single
   atomic `INCR` and a fast `GET` without counting every document in Mongo.

2. What happens to the data when a container is removed? What does a volume change?

   _Your answer:_ Everything written inside the container's own filesystem is deleted with the container. A
   volume is storage managed by Docker outside the container and mounted at `/data/db` (Mongo) or
   `/data` (Redis), so I can remove and recreate the container and the data is still there. Only
   `docker compose down -v` or `docker volume rm` deletes it.

3. What does `docker-compose.yml` replace compared to starting each container by hand?

   _Your answer:_ Two long `docker run` commands with names, ports, volumes and image versions that I had to
   remember and type in the right way. Now the setup is in a file in the repo, versioned, and
   `docker compose up -d` / `down` start and stop everything together.

4. The databases run in containers, yet the app reaches them on `localhost`. What in `docker-compose.yml` makes that work?

   _Your answer:_ The `ports` entries, `27017:27017` and `6379:6379`, publish each container's port on my
   machine. The app runs on the host, not in compose, so `localhost:27017` reaches Mongo through
   the published port. If the app also ran in compose, it would use the service names `mongo` and
   `redis` instead, like CI does with `mongodb://mongo:27017`.

5. What did you have to look up this week that you did not already know?

   _Your answer:_ How the MongoDB Node driver works now (`insertOne` result, `find().sort().toArray()`), that
   Redis values come back as strings, how GitLab CI `services` give the test job its own databases
   reachable by hostname, and how `node:test` imports work in ES modules.
