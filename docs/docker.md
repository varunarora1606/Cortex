# Docker

Docker packages an application and its dependencies into an image and runs it as an isolated container.

## Images

### Images versus containers

An image is a read-only template. A container is a running or stopped instance of an image with its own writable layer. Removing a container discards that layer.

### Layers and build cache

Dockerfile instructions that change the filesystem create layers. Docker reuses cached layers until an instruction or its input files change, and every later step is then rebuilt. Copy dependency manifests and install dependencies before copying the rest of the source, so that code edits do not reinstall everything.

### Multi-stage builds

A multi-stage build compiles in one stage and copies only the finished artifacts into a smaller final stage. Compilers and build tools are left out of the shipped image.

### ENTRYPOINT and CMD

ENTRYPOINT sets the executable that always runs. CMD supplies default arguments that can be replaced on the command line. Prefer the exec form, written as a JSON array, so the process receives signals directly.

### Dockerignore

A .dockerignore file keeps files such as node_modules, .git, and secrets out of the build context, making builds faster and safer.

## Running containers

### Volumes and bind mounts

Data that must survive a container being removed belongs in a volume. Volumes are managed by Docker. A bind mount maps a specific host directory into the container and is handy for live code during development.

### Networking

Containers on the same user-defined network can reach each other by name. Publishing a port with -p maps a host port to a container port. Inside a container, localhost refers to that container itself, not the host or another container.

### Resource limits

The --memory and --cpus options cap what a container may use. A process that exceeds its memory limit is killed, often reported as exit code 137.

### Stopping containers

docker stop sends SIGTERM to the main process, waits for a grace period of 10 seconds by default on Linux, and then sends SIGKILL. Applications should handle SIGTERM and finish in-flight work.

## Compose

### Compose services

Docker Compose defines several services, networks, and volumes in one YAML file. docker compose up starts them and docker compose down removes the containers and networks. Named volumes are kept unless the -v flag is given.

### Health checks and startup order

depends_on by itself controls only start order, not readiness. Define a healthcheck and use the condition service_healthy to wait until a dependency can accept connections.

## Internals and security

### Namespaces and cgroups

Containers share the host kernel. Linux namespaces isolate what a process can see, and control groups limit what it can consume. This is lighter than a virtual machine, which runs its own kernel.

### Running as non-root

Use the USER instruction so the application does not run as root. Never bake secrets into image layers, because they can be recovered from the image history.
