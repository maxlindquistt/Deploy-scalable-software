# OpenStack (LNU / Cumulus)

Reference for the OpenStack project you were given for this course
(`https://cumulus.lnu.se:5000`). `infra/terraform/` codifies most of this
as Terraform, but it helps to understand what it's actually doing — and
the CLI is the fastest way to check on or fix things by hand.

## 1. Install the CLI

```bash
sudo apt install python3-openstackclient
openstack --version
```

## 2. Authenticate with an application credential

Horizon offers two kinds of downloadable `clouds.yaml`:

- A plain RC file / `clouds.yaml` with `username` + `project_name` —
  Horizon deliberately leaves the password blank, so the CLI either
  prompts for it interactively every time or fails outright
  non-interactively (`No password entered, or found via --os-password or
OS_PASSWORD`).
- An **application credential** — `Identity → Application Credentials →
Create Application Credential`, then **Download clouds.yaml**. It
  carries an `application_credential_id` + secret instead of a password,
  so it works non-interactively out of the box. **Use this one.**

```bash
mkdir -p ~/.config/openstack
mv ~/Downloads/clouds.yaml ~/.config/openstack/clouds.yaml
chmod 600 ~/.config/openstack/clouds.yaml
export OS_CLOUD=openstack
openstack network list   # sanity check
```

A valid application-credential `clouds.yaml` looks like this (secret
excluded):

```yaml
clouds:
  openstack:
    auth:
      auth_url: https://cumulus.lnu.se:5000
      application_credential_id: '...'
      application_credential_secret: '...'
    region_name: 'RegionOne'
    interface: 'public'
    identity_api_version: 3
    auth_type: 'v3applicationcredential'
```

`infra/terraform/versions.tf` reuses the same `clouds.yaml`, selected via
the `os_cloud` Terraform variable (defaults to `openstack`, matching
`OS_CLOUD` above).

## 3. Create or import an SSH key pair

Instances have no password login — access is SSH-key-only, injected via
cloud-init at creation time.

```bash
openstack keypair list   # empty on a fresh project
```

Two options:

- **Create**: let OpenStack generate a pair and download the private key
  (`.pem`) — this is the only time it's shown. `chmod 600` it afterwards.
  From the CLI: `openstack keypair create <name> > <name>.pem`.
- **Import** (recommended if you already have a key): paste in a public
  key you already have, e.g. `~/.ssh/id_ed25519.pub`. From the CLI:
  `openstack keypair create --public-key ~/.ssh/id_ed25519.pub <name>`.

```bash
openstack keypair list
# Name       | Fingerprint
# some-key   | af:f1:17:...
```

If you forget which local key you imported, match by fingerprint:

```bash
for f in ~/.ssh/*.pub; do echo -n "$f: "; ssh-keygen -E md5 -lf "$f"; done
```

The keypair's **name** is what `infra/terraform/terraform.tfvars`'
`keypair_name` needs to match.

## 4. The volume-quota-0 gotcha

A course project's Cinder **volume quota is usually 0**, which pushes you
towards booting straight from the image onto local/ephemeral disk instead
of a Cinder volume.

```bash
openstack quota show --volume
# volumes: 0   <- this is why "boot from image (creates a new volume)" fails
```

In Horizon's Launch Instance wizard, the **Source** step must be set to
**"Boot from image"**, not "Boot from image (creates a new volume)" — the
latter always tries to create at least one volume and the instance ends
up in `ERROR`. `infra/terraform/compute.tf`'s instance resource does this
correctly by omitting the `block_device` block entirely.

Diagnose a failed instance and clean it up before retrying:

```bash
openstack server show <instance-name> -c fault -f json
openstack server delete <instance-name>
```

## 5. Useful things to check with the CLI

```bash
openstack network list
openstack subnet list
openstack router list
openstack security group rule list cloudbook-secgroup -f json
openstack server list -f json
openstack floating ip list -f json
```

An unused floating IP (easy to end up with if you double-click through a
wizard) still counts against your quota:

```bash
openstack floating ip delete <id-of-the-unused-one>
```

## 6. SSH in

```bash
ssh ubuntu@<floating-ip>
```

The cloud image's default user is `ubuntu`; there's no password set, so
Horizon's console login won't work unless you set one yourself
(`sudo passwd ubuntu` over an existing SSH session).

## 7. What's specific to this course's project

The exact values below live in `infra/terraform/terraform.tfvars` (copy
`terraform.tfvars.example`), never in issue text or in `variables.tf`
itself:

- **External network**: `campus` (LNU's shared network — provides
  internet access and floating IPs).
- **Image** and **flavor names**: exact strings from `openstack image
list` / `openstack flavor list` — these can change between OpenStack
  deployments, so always check rather than assuming last year's value.
- **Keypair name**: whatever you named yours in step 3 above.

## Flavor and quota

A **flavor** is a size: vCPUs, RAM and disk. The names tell which
(`c1-r2-d10` is 1 vCPU, 2 GB RAM, 10 GB disk); `openstack flavor list`
shows what exists.

- Use a flavor with **at least 2 GB of RAM** from the start. A plain web
  server runs on 1 GB, but **k3s needs at least 2 GB per node**: with 1 GB
  the node runs out of memory, the API times out and Traefik never
  installs. Starting on 2 GB means the server never has to be resized.
- Three nodes of 2 GB must fit your quota. Check how much is left before
  `terraform apply`; Terraform does not check it for you and a too-large
  request fails halfway:

```bash
openstack limits show --absolute      # instances, cores and RAM, with what is used
```

If an old server from week 1 still uses quota, `terraform apply` replaces
it; delete servers you made by hand in the dashboard.

## 8. HTTPS: hostname and certificates via LNU's Campus CA

Full details: [ca.camp.lnu.se](https://ca.camp.lnu.se/). Summary of what
`https` (see `infra/ansible/roles/https/`) automates:

- **Hostname**: LNU derives a DNS name for every instance directly from
  its floating IP, in the form `cu<X><YYY>.camp.lnu.se`, where `<X>` is
  the last digit of the IP's 3rd octet and `<YYY>` is the zero-padded 4th
  octet. Example: `172.27.63.14` → `cu3014.camp.lnu.se`. Computed on the
  server itself via its OpenStack metadata endpoint:

  ```bash
  curl -s http://169.254.169.254/2009-04-04/meta-data/public-ipv4 |
    awk -F. '{printf "cu%d%03d.camp.lnu.se", $3 % 10, $4}'
  ```

- **Certificates**: issued by LNU's own **FTK Campus CA** over ACME, not
  Let's Encrypt — so the CA's root certificate has to be trusted first.
  LNU documents two ACME clients for this: `certbot` (`--nginx`/`--apache`
  plugins) and **Caddy**, which has ACME support built in. This course
  uses Caddy — it's the reverse proxy `provision-server` already
  installs, so turning HTTPS on is a config change, not a new tool:

  ```bash
  sudo wget https://ca.camp.lnu.se/LNU_FTK_Campus_Root_CA_2025.crt \
    -P /usr/local/share/ca-certificates/
  sudo update-ca-certificates
  ```

  ```
  cu3014.camp.lnu.se {
      tls {
          ca https://ca.camp.lnu.se:9000/acme/acme/directory
          ca_root /etc/ssl/certs/LNU_FTK_Campus_Root_CA_2025.pem
      }

      reverse_proxy 127.0.0.1:3000
  }
  ```

  Reloading Caddy with a real hostname in its `tls` block is enough — it
  requests the certificate itself against the `ca`/`ca_root` directives
  above, no separate `certbot run` step needed.

  Caddy also sidesteps a certbot-specific gotcha: certbot installs as a
  **snap** package, and snap packages carry their own trust store
  separate from the OS's — `update-ca-certificates` alone doesn't reach
  it, which is why certbot additionally needs a `REQUESTS_CA_BUNDLE`
  environment variable on every invocation (LNU's own docs mention this
  explicitly). Caddy installs via its own apt repository, uses the normal
  OS trust store, and needs nothing extra once the CA root is trusted.

- **Renewal**: fully automatic — Caddy renews its own certificates in the
  background for as long as it keeps running. Nothing to configure, no
  systemd timer to point at the right CA.
