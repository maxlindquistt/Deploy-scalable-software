terraform {
  required_version = ">= 1.5"

  required_providers {
    openstack = {
      source  = "terraform-provider-openstack/openstack"
      version = "~> 3.0"
    }
  }
}

# Reuses the same clouds.yaml as the openstack CLI
# (~/.config/openstack/clouds.yaml), selected by the "cloud" name below
# (matches OS_CLOUD) — see docs/OPENSTACK.md.
provider "openstack" {
  cloud = var.os_cloud
}
