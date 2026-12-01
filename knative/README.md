# Run Hello on GKE with Knative Serving

Run from the repository root in Bash with `gcloud` and `kubectl` installed. This
creates a billable two-node GKE cluster and an external load balancer.

## How the Hello URL reaches the app

For `http://hello.default.<external-ip>.sslip.io`, DNS resolves the hostname to
Kourier’s load balancer IP. Kourier uses the HTTP `Host` header to select the
revision. The Deployment manages the Pods; the request goes to a Pod.

```mermaid
flowchart TD
    Client["Browser or curl"] -->|"HTTP request"| LB["GKE load balancer"]
    LB --> Kourier["Kourier gateway"]
    Kourier -->|"Ready capacity"| Queue["queue-proxy in a hello-00001 Pod"]
    Kourier -->|"Scaled to zero"| Activator["Knative activator"]
    Activator -->|"Forward when a Pod is ready"| Queue
    Queue --> App["user-container: Hello World!"]

    KS["Knative Service: hello"] -.-> Route["Route: hello"]
    Route -.->|"Configures host routing to hello-00001"| Kourier
    KS -.-> Config["Configuration: hello"]
    Config -.-> Rev["Revision: hello-00001"]
    Rev -.-> Dep["Deployment: hello-00001-deployment"]
    Dep -.->|"Manages Pods via a ReplicaSet"| Queue
```

Solid arrows show request traffic. Dotted arrows show how Knative and Kubernetes
configure routing and create the Pods.

## Run Ping-pong serverless

```bash
kubectl create namespace exercises
openssl rand -hex 32 | tr -d '\n' | kubectl -n exercises create secret generic \
  ping-pong-postgres-secret --from-file=POSTGRES_PASSWORD=/dev/stdin
```

Apply just the database manifest and Knative Service. PostgreSQL keeps the
counter on a PVC while Knative scales the HTTP application to zero when idle.

```bash
kubectl apply -f log_output/manifests/postgres.yaml
kubectl apply -f knative/ping-pong.yaml
kubectl -n exercises get ksvc ping-pong
URL=$(kubectl -n exercises get ksvc ping-pong -o jsonpath='{.status.url}')
curl -fsS "$URL/"; echo       # prints "pong N", then the stored count is N+1
curl -fsS "$URL/pings"; echo  # reads the stored count without incrementing
```

Stop sending requests and wait for the revision's Pod to disappear. Fetching
`/pings` again starts a new Pod and should return the same stored count:

```bash
curl -fsS --max-time 60 "$URL/pings"; echo
```
