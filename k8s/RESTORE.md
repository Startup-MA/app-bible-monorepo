# Re-creating and restoring the Postgres cluster

CloudNativePG (1.22) archives WAL and base backups to
`<destinationPath>/<serverName>/` (see `k8s/{stage,prod}/database/db-cluster.yml`).
A new cluster refuses to archive into a folder that already holds another cluster's
WAL ("Expected empty archive"), so every re-created cluster needs a new `serverName`.

The destroy workflows keep the backups unless `wipe_backups` is checked.

## Re-create with the old data

1. Note the current `serverName` (for example `bible-pg-cluster`) and pick the next one
   (for example `bible-pg-cluster-v2`).
2. In `db-cluster.yml` set `backup.barmanObjectStore.serverName` to the new name and replace
   `bootstrap.initdb` with a recovery from the old name:

```yaml
spec:
  bootstrap:
    recovery:
      source: previous
      database: bible_db
      owner: bible_db_user
      # recoveryTarget:
      #   targetTime: "2026-11-06 12:00:00+00"
  externalClusters:
    - name: previous
      barmanObjectStore:
        serverName: bible-pg-cluster
        destinationPath: "s3://bible-app-db-backups-prod/database-backups/"
        endpointURL: "https://lon1.digitaloceanspaces.com"
        s3Credentials:
          accessKeyId:
            name: do-spaces-creds
            key: ACCESS_KEY_ID
          secretAccessKey:
            name: do-spaces-creds
            key: ACCESS_SECRET_KEY
        wal:
          maxParallel: 8
  backup:
    barmanObjectStore:
      serverName: bible-pg-cluster-v2
      # destinationPath, endpointURL, s3Credentials, wal as before
```

   For stage use `bible-app-db-backups-stage` and `https://nyc3.digitaloceanspaces.com`.
3. Deploy. `database` and `owner` make the operator create the `bible-pg-cluster-app` secret
   that the API, consumers and migration job read.
4. Bootstrap is only read when the cluster is created, so the recovery section can stay
   until the next re-create. Before that one, repeat from step 1 with the then-current name.

## Re-create empty

Set a new `serverName` and keep `bootstrap.initdb`, or check `wipe_backups` when destroying.
