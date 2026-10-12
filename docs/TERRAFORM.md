# Terraform

## Install

See the [official install guide](https://developer.hashicorp.com/terraform/install).

```bash
terraform version
```

## The commands

```bash
terraform init                    # download providers; once, and after changing them
terraform plan                    # what would change, nothing is done
terraform apply                   # do it (asks for yes)
terraform output -raw floating_ip # one output, without quotes
terraform destroy                 # remove everything in the state (asks for yes)
```

Reading a plan: `+` is created, `-` destroyed, `~` changed in place and
`-/+` replaced (destroyed, then created). The last line counts them:
`Plan: 3 to add, 1 to change, 0 to destroy`. Read it every time; a
destroy you did not expect is the thing to catch before typing `yes`.

- **`-replace='<address>'`** makes Terraform recreate one resource even
  when the configuration has not changed, for example
  `terraform apply -replace='openstack_compute_instance_v2.instance[0]'`.
  `terraform state list` shows the addresses.
- **`terraform plan -destroy`** shows what `destroy` would remove, without
  removing it.
- **Quota is not checked by `plan`.** An `apply` that asks for more than
  the project may have fails partway; fix the quota or the numbers and run
  `apply` again, it continues from where it stopped.

## State

Terraform records what it has created in a _state file_, by default
`terraform.tfstate` next to your `.tf` files. A `plan` compares three
things: your configuration (what you want), the state (what Terraform
believes exists) and the real cloud. Without the state Terraform cannot
tell "this server is mine" from "this server was made by someone else".

```bash
terraform state list                              # every resource in the state
terraform state show 'openstack_compute_instance_v2.instance[0]'
```

- **It can hold secrets.** The state stores every attribute of every
  resource, in plain text. It is gitignored here (`*.tfstate`), and
  should never be committed or shared in a chat.
- **Losing it hurts.** If the file is gone, Terraform thinks nothing
  exists and tries to create everything again — alongside the servers
  already running. `terraform.tfstate.backup` is only the previous
  version, not a safety net.
- **This course keeps it local**, since you work alone from one computer.
  A team cannot: two people with two state files would each be wrong about
  what exists. Teams use a _remote backend_ — the state lives in shared
  storage, with locking so two `apply`s don't run at once. GitLab has one
  built in, and others use object storage.
  It is a few lines in a `backend` block and a `terraform init`, but not
  something this module needs.
