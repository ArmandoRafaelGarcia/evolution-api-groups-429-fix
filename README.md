# Evolution API - fix for group messages stopping after a 429 burst

One patch for Evolution API **v2.3.8** (Baileys 7.0.0-rc.9). It stops a burst of
`groupMetadata` calls that makes WhatsApp answer `rate-overlimit` (429) and stop
delivering **group** messages for hours, while the instance still looks healthy.

Running in production on v2.3.8 since 2026-12-12 (one account in ~50 groups):
0 `rate-overlimit` since then, group messages arriving normally, and it came
back on its own after a server reboot.

## Which version do I need?

| Your Evolution API | Use | What it includes |
|---|---|---|
| **v2.3.8** | Tag [`for-2.3.8`](https://github.com/ArmandoRafaelGarcia/evolution-api-groups-429-fix/tree/for-2.3.8) (this page) | The groups fix (2.3.8 already fixes the "deaf every night" bug, #2778) |
| **v2.3.7**, if you can't upgrade | Tag [`for-2.3.7`](https://github.com/ArmandoRafaelGarcia/evolution-api-groups-429-fix/tree/for-2.3.7) | Both fixes for 2.3.7: the groups fix + the "deaf every night" fix (#2778) |

Both versions run (or ran) in production: 2.3.7 from November to 2026-12-12,
2.3.8 since 2026-12-12.

To get a specific version:

    git clone --branch for-2.3.7 https://github.com/ArmandoRafaelGarcia/evolution-api-groups-429-fix.git

## Upstream status

- **Accepted upstream:** the same fix was merged into Evolution's `develop`
  branch on 2026-12-13, in PR #2867 (together with PR #2797).
- **Not in a release yet:** v2.3.8 (the latest release) does not include it.
  Until a release does, this patch is needed.
- When a release includes it, you can drop this patch and use the official image.

## Symptom

Group messages stop for many hours. Everything else looks fine:

- `connectionState` says open
- 1:1 chats keep arriving
- `findMessages` returns 200 (it reads the database, not WhatsApp)

The only clear signal: `GET /group/fetchAllGroups` -> 500 "Connection Closed".

## Cause

On connect, Baileys emits `groups.update` for every group, and Evolution calls
`groupMetadata()` for each one. With ~50 groups, WhatsApp answers
`rate-overlimit` (429) and stops delivering group traffic for hours. It
happens again on every reconnect.

**The key detail:** `updateGroupMetadataCache` calls `groupMetadata()`
*before* checking whether a cache is enabled. With `CACHE_REDIS_ENABLED=false`
and `CACHE_LOCAL_ENABLED=false`, every call spends rate limit and the result is
thrown away. Enabling the cache alone doesn't fix it.

## Fix

Check the cache config at the top of the method and return early when there is
no cache. With a cache enabled, behavior is unchanged.

## Build

Clone this repository, then inside its folder:

    docker build -t evolution-api:2.3.8-groups-fix .

Point your `docker-compose.yml` to `evolution-api:2.3.8-groups-fix` and recreate
the container (`docker compose up -d`). Your instances and data are not touched.

The patch script aborts if the code isn't exactly what it expects, so a
different base image fails the build instead of producing a broken image.

## Verify

    docker exec <container> grep -c "patch-groupmeta" /evolution/dist/main.js

It must print `1`.

## Still on 2.3.7?

If you can, upgrade to v2.3.8: it fixes the other "silent" bug (instance goes
deaf every night, issue #2778) officially. If you can't, use the tag
[`for-2.3.7`](https://github.com/ArmandoRafaelGarcia/evolution-api-groups-429-fix/tree/for-2.3.7),
which patches both bugs on 2.3.7.

## Files

| File | What it does |
|---|---|
| `Dockerfile` | Starts from the official `evoapicloud/evolution-api:v2.3.8` and applies the patch |
| `patch-groupmeta.js` | The fix |

## License

Evolution API is Apache 2.0 with additional conditions. This patch doesn't
touch logos or copyright notices.
