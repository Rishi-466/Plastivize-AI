# Security policy

## Supported versions

Plastivize is a static web app with no release tags. Only the latest commit on `main`, which is what
https://plastivize.nikshith.cv serves, gets fixes. Copies hosted by others are not supported.

## Reporting a vulnerability

Please don't open a public issue for a security problem. Report it privately through GitHub security advisories:
[Report a vulnerability](https://github.com/nikshith-nooka/Plastivize-AI/security/advisories/new)
(the repository's **Security** tab, then **Report a vulnerability**).

Include what you found, steps to reproduce it, the browser and version, and what an attacker could do with it. You
should get a first reply within 7 days. When a fix is live, the advisory is published, with credit if you want it.

## Scope

Plastivize runs in the browser. It has no accounts, no backend and no API of its own; the Cloudflare Worker only serves
files. Data stays in the browser (localStorage and IndexedDB) and is not encrypted.

In scope:

- anything that could run script from typed or stored text (chat, contact form, place search, scan history)
- the photo scanner's handling of uploaded files (`components/Scanner.tsx`, `services/classifier.ts`)
- the security headers and Content Security Policy (`cloudflare/prepare.mjs`) and the Worker (`cloudflare/worker.js`)
- the service worker's cache (`vite.config.ts`)
- dependencies

Out of scope:

- someone with access to the device or browser profile reading the stored data
- attacks that need a malicious browser extension or a compromised browser
- wrong scanner predictions: open a normal issue for those
