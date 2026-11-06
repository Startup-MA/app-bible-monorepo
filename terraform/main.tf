# 1. Get the latest patch of the pinned Kubernetes minor version from DigitalOcean
data "digitalocean_kubernetes_versions" "latest" {
    version_prefix = var.kubernetes_version_prefix
}

data "digitalocean_project" "main_project" {
    name = "Bible"
}

resource "digitalocean_project_resources" "cluster_attachment" {
    project = data.digitalocean_project.main_project.id
    
    resources = [
        digitalocean_kubernetes_cluster.main.urn
    ]
}

# 2. Create a private Virtual Private Cloud (VPC) for security
resource "digitalocean_vpc" "main" {
    name     = "${var.cluster_name}-vpc"
    region   = var.region
    ip_range = var.vpc_ip_range
}

resource "time_sleep" "wait_for_droplets_to_die" {
    depends_on = [digitalocean_vpc.main]

    # When destroying, pause the entire pipeline for 3 minutes!
    destroy_duration = "3m" 
}

# 3. Create the Kubernetes Cluster
resource "digitalocean_kubernetes_cluster" "main" {
    name     = var.cluster_name
    region   = var.region
    version  = data.digitalocean_kubernetes_versions.latest.latest_version
    vpc_uuid = digitalocean_vpc.main.id

    ha = var.enable_ha

    destroy_all_associated_resources = var.destroy_associated_resources

    depends_on = [time_sleep.wait_for_droplets_to_die]
    
    # 4. Define the Node Pool
    node_pool {
        name       = "worker-pool"
        size       = var.node_size
        node_count = var.node_count
    }

    timeouts {
        create = "1h" #for creation
    }
}