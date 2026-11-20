# The server itself. This is the file that grows from one instance to a
# multi-node k3s cluster later — network.tf stays untouched.

data "openstack_images_image_v2" "instance_image" {
  name        = var.image_name
  most_recent = true
}

data "openstack_compute_keypair_v2" "keypair" {
  name = var.keypair_name
}

# Deliberately no "block_device" block: this project's volume quota is 0,
# so the instance must boot straight from the image onto local/ephemeral
# disk (Horizon's "Boot from image", not "...creates a new volume") —
# see docs/OPENSTACK.md.
resource "openstack_compute_instance_v2" "instance" {
  count           = var.node_count
  name            = "${var.instance_name}-${count.index + 1}"
  image_id        = data.openstack_images_image_v2.instance_image.id
  flavor_name     = var.flavor_name
  key_pair        = data.openstack_compute_keypair_v2.keypair.name
  security_groups = [openstack_networking_secgroup_v2.cloudbook.name]

  network {
    uuid = openstack_networking_network_v2.network.id
  }

  depends_on = [openstack_networking_router_interface_v2.router_interface]
}

resource "openstack_networking_floatingip_v2" "floating_ip" {
  count = var.node_count
  pool  = var.external_network_name
}

# openstack_compute_instance_v2's own "network[0].port" attribute isn't
# reliably populated when the instance is created via network { uuid = ... }
# (a long-standing provider quirk), so look the port up independently by
# the instance's ID instead.
data "openstack_networking_port_v2" "instance_port" {
  count     = var.node_count
  device_id = openstack_compute_instance_v2.instance[count.index].id
}

resource "openstack_networking_floatingip_associate_v2" "floating_ip_assoc" {
  count       = var.node_count
  floating_ip = openstack_networking_floatingip_v2.floating_ip[count.index].address
  port_id     = data.openstack_networking_port_v2.instance_port[count.index].id
}
