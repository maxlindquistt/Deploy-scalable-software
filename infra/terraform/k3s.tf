# kubectl on your own computer talks to the Kubernetes API on the server.
# The API demands a client certificate, so an open port is not an open door.
resource "openstack_networking_secgroup_rule_v2" "k3s_api_ingress" {
  direction         = "ingress"
  ethertype         = "IPv4"
  protocol          = "tcp"
  port_range_min    = 6443
  port_range_max    = 6443
  remote_ip_prefix  = var.allow_cidr
  security_group_id = openstack_networking_secgroup_v2.cloudbook.id
}

# The nodes talk to each other on several ports (API 6443, kubelet 10250,
# the pod network over UDP 8472, ...). Instead of listing them, allow
# everything *between members of this security group* — nothing from
# outside gets in through this rule.
resource "openstack_networking_secgroup_rule_v2" "cluster_internal" {
  direction         = "ingress"
  ethertype         = "IPv4"
  remote_group_id   = openstack_networking_secgroup_v2.cloudbook.id
  security_group_id = openstack_networking_secgroup_v2.cloudbook.id
}
