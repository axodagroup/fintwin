# Infrastructure

Local development uses Docker Compose. Production infrastructure is intentionally absent until a cloud and launch region are chosen. The production profile must use private managed PostgreSQL/Redis/queue/object storage/KMS, workload identity, egress allowlists, encrypted backups, OpenTelemetry, and manual release approval. Kubernetes is not an MVP requirement.
