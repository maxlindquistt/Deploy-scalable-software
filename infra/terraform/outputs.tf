output "fixed_ip" {
  value = openstack_compute_instance_v2.instance[0].access_ip_v4
}

output "floating_ip" {
  value = openstack_networking_floatingip_v2.floating_ip[0].address
}

output "ssh_command" {
  value = "ssh ubuntu@${openstack_networking_floatingip_v2.floating_ip[0].address}"
}

output "floating_ips" {
  value = openstack_networking_floatingip_v2.floating_ip[*].address
}

output "fixed_ips" {
  value = openstack_compute_instance_v2.instance[*].access_ip_v4
}
