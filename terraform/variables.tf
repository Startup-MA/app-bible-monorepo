variable "do_token" {
    type        = string
    description = "DigitalOcean Personal Access Token"
    sensitive   = true
}

variable "region" {
    type        = string
    description = "DigitalOcean Region slug"
}

variable "vpc_ip_range" {
    type        = string
    description = "Private CIDR for this cluster's VPC. Unique per region so two clusters can exist together."
}

variable "cluster_name" {
    type        = string
    description = "Name of the Kubernetes cluster"
}

variable "node_size" {
	type    = string
	default = "s-2vcpu-4gb" # A safe default, but we will override it for Prod
}

variable "node_count" {
	type    = number
	default = 3
}

variable "enable_ha" {
  description = "Enable High Availability control plane"
  type        = bool
  default     = false
}

variable "destroy_associated_resources" {
  description = "Automatically delete orphaned resources like load balancers and volumes when the cluster is destroyed."
  type        = bool
  default     = true 
}

variable "kubernetes_version_prefix" {
  description = "Kubernetes minor version to run, as a DigitalOcean version prefix. The latest patch of it is used."
  type        = string
  default     = "1.37."
}
