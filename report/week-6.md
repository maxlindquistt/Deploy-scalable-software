# Week 6 — Releases, and looking back

## What I did

<!-- A few sentences in your own words. -->

## What I learned

<!-- The things that clicked, or that you want to remember. -->

## Notes to remember

<!-- Commands, gotchas, links — what you would want to find again in a year. -->

## State before destroy

<!-- Paste the output of the commands in the wrap-up issue's "Take a last look" step, as text in a code block. Add a screenshot of the site with the address bar visible. -->

## Questions

Answer in your own words, a few sentences each. Short and correct beats long.

1. Walk through what happens from `git tag` to new pods running. Which step could fail, and how would you notice?

   _Your answer:_

2. Why does CI connect over ssh instead of using `kubectl` against the API directly? What are the trade-offs of that choice?

   _Your answer:_

3. What protects visitors during a release, and what does a rollback do that a new release does not?

   _Your answer:_

4. If you did the HTTPS step: where is the certificate stored, and what renews it? If you skipped it: what would it take?

   _Your answer:_

5. Looking at all six weeks: which shortcut in the setup (single control plane, databases on one disk, secrets by hand, ...) would hurt first with real visitors, and what would you change first? What is the most important thing you learned, and what would you like to learn next?

   _Your answer:_
