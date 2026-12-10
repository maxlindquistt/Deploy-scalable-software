variable "os_cloud" {
  description = "Name of the cloud entry in ~/.config/openstack/clouds.yaml"
  type        = string
  default     = "openstack"
}

# The values below are specific to your OpenStack project — see
# docs/OPENSTACK.md for how to find them. Set them in terraform.tfvars
# (copy terraform.tfvars.example), never here: this file ships to every
# student and must stay environment-agnostic.

variable "external_network_name" {
  description = "The shared external network that provides internet access and floating IPs"
  type        = string
}

variable "image_name" {
  description = "Exact Glance image name, e.g. from `openstack image list`"
  type        = string
}

variable "flavor_name" {
  description = "Exact Nova flavor name, e.g. from `openstack flavor list`"
  type        = string
}

variable "keypair_name" {
  description = "Name of an SSH keypair that already exists in your project (create/import it in Horizon or via `openstack keypair create/import` first — this config does not manage the keypair itself)"
  type        = string
}

# Everything below has a reasonable default and rarely needs changing.

variable "network_name" {
  type    = string
  default = "cloudbook-network"
}

variable "subnet_cidr" {
  description = "CIDR for the private subnet — arbitrary, isolated behind the router's NAT"
  type        = string
  default     = "10.20.0.0/24"
}

variable "router_name" {
  type    = string
  default = "cloudbook-router"
}

variable "security_group_name" {
  type    = string
  default = "cloudbook-secgroup"
}

variable "instance_name" {
  type    = string
  default = "cloudbook-server"
}

variable "allow_cidr" {
  description = "CIDR allowed inbound for SSH (tcp/22), ICMP, HTTP (tcp/80), and HTTPS (tcp/443) on the cloudbook security group"
  type        = string
  default     = "0.0.0.0/0"
}

variable "node_count" {
  description = "Number of nodes in the cluster: the first is the k3s server, any others are agents"
  type        = number
  default     = 1
}
