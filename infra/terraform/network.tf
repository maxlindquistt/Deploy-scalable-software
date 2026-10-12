# Own network + subnet, and a router out to the shared external network.
# This stays the same shape through the later k3s cluster — only
# compute.tf grows from one instance to several.

data "openstack_networking_network_v2" "external" {
  name = var.external_network_name
}

# A dedicated group, not the project's shared "default" one — so opening
# SSH/ICMP here doesn't silently apply to every other instance in the
# project too (Nova assigns "default" automatically to any instance that
# doesn't list security_groups explicitly).
resource "openstack_networking_secgroup_v2" "cloudbook" {
  name        = var.security_group_name
  description = "Cloudbook server: SSH, ICMP, HTTP, and HTTPS inbound"
}

resource "openstack_networking_network_v2" "network" {
  name           = var.network_name
  admin_state_up = true
}

resource "openstack_networking_subnet_v2" "subnet" {
  name        = "${var.network_name}-subnet"
  network_id  = openstack_networking_network_v2.network.id
  cidr        = var.subnet_cidr
  ip_version  = 4
  enable_dhcp = true
}

resource "openstack_networking_router_v2" "router" {
  name                = var.router_name
  external_network_id = data.openstack_networking_network_v2.external.id
}

resource "openstack_networking_router_interface_v2" "router_interface" {
  router_id = openstack_networking_router_v2.router.id
  subnet_id = openstack_networking_subnet_v2.subnet.id
}

resource "openstack_networking_secgroup_rule_v2" "ssh_ingress" {
  direction         = "ingress"
  ethertype         = "IPv4"
  protocol          = "tcp"
  port_range_min    = 22
  port_range_max    = 22
  remote_ip_prefix  = var.allow_cidr
  security_group_id = openstack_networking_secgroup_v2.cloudbook.id
}

resource "openstack_networking_secgroup_rule_v2" "icmp_ingress" {
  direction         = "ingress"
  ethertype         = "IPv4"
  protocol          = "icmp"
  remote_ip_prefix  = var.allow_cidr
  security_group_id = openstack_networking_secgroup_v2.cloudbook.id
}

resource "openstack_networking_secgroup_rule_v2" "http_ingress" {
  direction         = "ingress"
  ethertype         = "IPv4"
  protocol          = "tcp"
  port_range_min    = 80
  port_range_max    = 80
  remote_ip_prefix  = var.allow_cidr
  security_group_id = openstack_networking_secgroup_v2.cloudbook.id
}

resource "openstack_networking_secgroup_rule_v2" "https_ingress" {
  direction         = "ingress"
  ethertype         = "IPv4"
  protocol          = "tcp"
  port_range_min    = 443
  port_range_max    = 443
  remote_ip_prefix  = var.allow_cidr
  security_group_id = openstack_networking_secgroup_v2.cloudbook.id
}
