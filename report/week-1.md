# Week 1 — A static site, a server and a pipeline

## What I did

I provisioned a server on OpenStack with Terraform and set it up with Ansible so Caddy serves the
site. I added a `deploy` job that rsyncs `public/` to the server when I push a tag, and an Ansible
role that gives the site HTTPS through LNU's Campus CA.

## What I learned

Terraform creates the server, Ansible configures it, and the pipeline ships new versions to it.
Most of my problems were about keys and credentials, not code.

## Notes to remember

<!-- Commands, gotchas, links — what you would want to find again in a year. -->

## Questions

Answer in your own words, a few sentences each. Short and correct beats long.

1. What is the difference between Terraform and Ansible? What does each one know about, and what would break if you only had one of them?

   _Your answer:_ Terraform creates infrastructure (server, network, floating IP) through the
   OpenStack API. Ansible configures the inside of a running machine over SSH (packages, files,
   services). With only Terraform I'd have an empty server; with only Ansible I'd have nothing to
   configure.

2. Why does the `deploy` job run on a tag and not on every push to `main`? When would the opposite be the right choice?

   _Your answer:_ A tag is a deliberate release, so unfinished work on `main` doesn't go live and
   it's clear which version is deployed. Deploying every push makes sense with good automated
   tests, or for a staging environment.

3. What does the CI deploy key give access to, and why is it a separate key from your own?

   _Your answer:_ SSH access as `ubuntu` on this one server. If it leaks, I can revoke just that
   key without losing my own access or exposing my personal key.

4. What did Caddy do for you in the HTTPS step, and what does a certificate authority actually vouch for?

   _Your answer:_ Caddy requested, installed and renews the certificate from the Campus CA by
   itself. A CA only vouches that the key holder controls the domain, not that the site is safe.

5. What went wrong for you this week, and how did you find the cause?

   _Your answer:_ Terraform couldn't find `clouds.yaml`, so I added one from an application
   credential. Then SSH gave `Permission denied (publickey)` because my key isn't a default name;
   I tested each key with `ssh -i` and set the right one in `inventory.ini`.
