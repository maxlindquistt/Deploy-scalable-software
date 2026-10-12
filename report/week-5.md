# Week 5 — A real cluster on OpenStack

## What I did

<!-- A few sentences in your own words. -->

## What I learned

<!-- The things that clicked, or that you want to remember. -->

## Notes to remember

<!-- Commands, gotchas, links — what you would want to find again in a year. -->

## Questions

Answer in your own words, a few sentences each. Short and correct beats long.

1. What do the control plane and an agent node each do? What happens to the app if node 1 disappears? If node 2 does?

   _Your answer:_

2. Why can any node's floating IP reach the app? Follow one request from your browser to a pod.

   _Your answer:_

3. Where does a PersistentVolume live with `local-path`, and what does that mean when a node is drained?

   _Your answer:_

4. What is the difference between a readiness and a liveness probe? Why does `/health` not check the databases?

   _Your answer:_

5. What would you change in this setup before trusting it with real users' data?

   _Your answer:_
