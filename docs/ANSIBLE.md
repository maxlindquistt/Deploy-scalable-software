# Ansible

## Install

See the [official install guide](https://docs.ansible.com/ansible/latest/installation_guide/index.html).

```bash
ansible --version
```

## What you run

- **Inventory** (`inventory.ini`): the list of machines and how to reach
  them. Each issue's `inventory.example.ini` is the template; the real file
  is gitignored.
- **Playbook** (`playbook.yml`, `k3s.yml`): which roles run on which
  hosts. **Role** (`roles/<name>/`): the tasks, templates and handlers for
  one job, such as `caddy` or `k3s_server`.
- **Idempotent**: running a playbook twice gives the same result; the
  second run reports `ok` instead of `changed`. That is what makes it safe
  to re-run after a failure.

```bash
ansible all -m ping                       # can Ansible reach every host?
ansible-playbook playbook.yml             # run; the final PLAY RECAP counts ok/changed/failed
ansible-playbook k3s.yml --limit <host>   # only one host
ansible-playbook playbook.yml --check     # dry run, change nothing
ansible-playbook playbook.yml -v          # more output (-vvv for a lot)
```

## Troubleshooting

- **`UNREACHABLE` / `Permission denied (publickey)`** — wrong IP in
  `inventory.ini`, wrong user (`ubuntu`) or key, or the server is not up
  yet. Try the same `ssh` command by hand first.
- **A new server on an old address** — `Host key verification failed`:
  `ssh-keygen -R <ip>`.
- **A task fails halfway** — fix the cause and run the playbook again; the
  finished tasks are skipped.
