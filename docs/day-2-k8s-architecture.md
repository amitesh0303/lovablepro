# Day 2 Architecture: Kubernetes-Based Sandbox Orchestration

> **Status: Documentation only – not yet implemented.**
>
> This document describes the target Day-2 architecture for replacing e2b managed sandboxes with a self-hosted Kubernetes cluster. Implement when you need cost control at scale (> ~500 concurrent sandboxes) or when you need custom runtime guarantees.

---

## High-Level Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                         Internet                                │
└─────────────────────────┬───────────────────────────────────────┘
                          │
                ┌─────────▼──────────┐
                │   Ingress / NGINX  │  (TLS termination, routing)
                └─────────┬──────────┘
                          │
          ┌───────────────┼───────────────┐
          │               │               │
   ┌──────▼──────┐  ┌─────▼──────┐  ┌────▼─────────┐
   │  API Server  │  │  Frontend  │  │  Sandbox Mgr │
   │  (Express)   │  │  (Vite/CDN)│  │  (controller)│
   └──────┬──────┘  └────────────┘  └────┬─────────┘
          │                               │
          │  create/teardown              │  manage
          └───────────────────────────────┤
                                          │
              ┌───────────────────────────▼──────────────────────┐
              │                 Kubernetes Cluster                │
              │                                                   │
              │  ┌─────────────┐  ┌─────────────┐  ┌──────────┐ │
              │  │ sandbox-pod │  │ sandbox-pod │  │  ...     │ │
              │  │  (user A)   │  │  (user B)   │  │          │ │
              │  │             │  │             │  │          │ │
              │  │  Vite :5173 │  │  Vite :5173 │  │          │ │
              │  └──────┬──────┘  └──────┬──────┘  └──────────┘ │
              │         │                │                        │
              │  ┌──────▼──────────────────────┐                 │
              │  │  Preview Ingress Controller  │                 │
              │  │  (session-id → pod service)  │                 │
              │  └─────────────────────────────┘                 │
              └──────────────────────────────────────────────────┘
```

---

## Why Kubernetes over Firecracker at scale

| Criteria | Kubernetes | Firecracker (raw) |
|---|---|---|
| Maturity | Very mature; large ecosystem | Lower-level; more DIY |
| Startup time | ~2–5 s (pod) | ~125ms (MicroVM) |
| Isolation | Process/namespace | Hardware VM |
| Orchestration | Built-in | Need to build yourself |
| Cost tooling | Node autoscaling, spot instances | Manual |
| Networking | Rich Ingress/Service model | Custom routing required |
| **Verdict** | ✅ Better for most teams | Only if <150ms startup is critical |

At the scale of 0–500 concurrent sandboxes, Kubernetes is the right choice. Firecracker wins only if you need sub-200ms cold starts and strong multi-tenant security guarantees (think: untrusted arbitrary code execution from the public).

---

## Pod-per-session design

Each user session maps to **one Kubernetes Pod**:

```yaml
# sandbox-pod template
apiVersion: v1
kind: Pod
metadata:
  name: sandbox-{sessionId}
  labels:
    app: sandbox
    sessionId: "{sessionId}"
spec:
  containers:
    - name: sandbox
      image: ghcr.io/yourorg/lovablepro-sandbox:latest
      ports:
        - containerPort: 5173
      resources:
        limits:
          cpu: "1"
          memory: "1Gi"
        requests:
          cpu: "200m"
          memory: "256Mi"
      env:
        - name: SESSION_ID
          value: "{sessionId}"
  restartPolicy: Never
  terminationGracePeriodSeconds: 5
```

The corresponding **Service** exposes port 5173:

```yaml
apiVersion: v1
kind: Service
metadata:
  name: sandbox-{sessionId}
spec:
  selector:
    sessionId: "{sessionId}"
  ports:
    - port: 80
      targetPort: 5173
```

---

## Preview URL routing

Each sandbox needs a unique HTTPS preview URL. Two patterns:

### Option A: Subdomain per session (preferred)

```
https://{sessionId}.preview.lovablepro.com
```

- A wildcard DNS entry `*.preview.lovablepro.com → Ingress IP` is configured at the DNS provider.
- The Ingress controller (NGINX or Traefik) routes by subdomain to the correct Service.

```yaml
# Example NGINX ingress snippet
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: sandbox-{sessionId}
  annotations:
    nginx.ingress.kubernetes.io/proxy-read-timeout: "3600"
spec:
  rules:
    - host: "{sessionId}.preview.lovablepro.com"
      http:
        paths:
          - path: /
            pathType: Prefix
            backend:
              service:
                name: sandbox-{sessionId}
                port:
                  number: 80
```

### Option B: Path-based routing

```
https://preview.lovablepro.com/{sessionId}/
```

- Simpler DNS, but requires Vite's `base` config to be set dynamically.

---

## Sandbox lifecycle management

```
User sends /prompt
       │
       ▼
SandboxManager.getOrCreate(sessionId)
       │
       ├─ exists? ──yes──► return existing pod URL
       │
       └─ no ──► kubectl apply sandbox pod + service
                      │
                      ▼
              wait for pod Ready (~3s)
                      │
                      ▼
              scaffold project files via exec
                      │
                      ▼
              start Vite dev server
                      │
                      ▼
              record sessionId → podName → previewUrl
                      │
                      ▼
              return previewUrl to API
```

**Teardown** is triggered by:
1. Explicit `DELETE /session/{id}` call from the frontend.
2. TTL-based cleanup job (CronJob every 5 min, remove pods idle > 30 min).
3. Pod crash (restart policy: Never; CrashLoopBackOff triggers cleanup).

---

## Trade-offs vs managed e2b

| | Self-hosted k8s | Managed e2b |
|---|---|---|
| Setup time | 2–5 days | 30 minutes |
| Control | Full | Limited to e2b API |
| Cost at scale | ~30–50% cheaper | Pay-as-you-go per sandbox-minute |
| Maintenance | You own upgrades/security | e2b handles it |
| Cold start | 2–5 s | 1–3 s |
| Multi-region | Manual | e2b can help |
| **When to choose** | > 500 concurrent users | MVP / early-stage |

---

## Recommended migration path

1. **Day 0–1:** Use e2b managed (already implemented).
2. **Day 2–3:** Profile actual sandbox costs. If > $2K/month, start k8s migration.
3. **Day 4+:** Implement `SandboxManager` abstraction with pluggable backends (e2b or k8s).
4. **Production:** Run k8s on spot instances (GKE Spot / EKS Spot) to cut costs ~70%.
