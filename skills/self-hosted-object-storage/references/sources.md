# Sources

Opened 2026-12-09. Versions, licences and maintenance status change; re-check before acting.

| Source | Version / claim | URL |
|---|---|---|
| SeaweedFS repository | Apache-2.0 core; active; distributed object/file/table/vector store | https://github.com/seaweedfs/seaweedfs |
| SeaweedFS releases | 4.57 released 2026-12-07 | https://github.com/seaweedfs/seaweedfs/releases |
| SeaweedFS Enterprise deploy guide | Enterprise edition is commercially licensed; production use requires a licence | https://seaweedfs.com/docs/deploy/ |
| Garage releases | v2.6.0 released 2026-11-24; v1.x end-of-life; v3.0.0-beta1 in progress | https://garagehq.deuxfleurs.fr/_releases.html |
| Garage S3 compatibility | No ACL/policy, no versioning, no SSE (beyond SSE-C), no object lock, partial lifecycle | https://garagehq.deuxfleurs.fr/documentation/reference-manual/s3-compatibility/ |
| MinIO community repository | Archived 2026-04-25; AGPL-3.0; read-only, no longer maintained | https://github.com/minio/minio |
| MinIO AIStor lifecycle | Commercial successor product line | https://docs.min.io/aistor/operations/software-lifecycle/ |
| Cloudflare R2 S3 compatibility | Managed alternative; partial S3 surface | https://developers.cloudflare.com/r2/api/s3/api/ |

## Notes

- SeaweedFS open-source code is Apache-2.0. The commercial SeaweedFS Enterprise edition is a separate product whose deployment guide states that production deployments require a licence. Confirm which edition and binaries you run.
- Garage is AGPL-3.0; its compatibility page explicitly warns that comparison tables may be outdated and that you must test for serious decisions.
- MinIO's archived community edition still runs, but receives no fixes. The project redirects users to AIStor.

Research used here is documentary. No cluster was built, upgraded or restored while authoring this skill.
