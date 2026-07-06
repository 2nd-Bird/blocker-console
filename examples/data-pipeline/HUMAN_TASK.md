# HUMAN_TASK.md — Data Pipeline

## Access

- [x] Grant the service account BigQuery read access
  - unblocks: nightly ingest wired up 2026-06-28

- [ ] Rotate the warehouse credential and paste the new secret
  - why: secret handling — human must copy it from the vault
  - unblocks: agent redeploys the loader with the fresh credential
  - est: 8 min
