# Evolution API 2.3.7 - two fixes for silent message loss

> **Update (2026-12-12):** Fix 1 is now included upstream in Evolution API
> **v2.3.8** (official release, with a more complete version of the same ack).
> If you can upgrade to 2.3.8, you only need **Fix 2**, which is not in 2.3.8.
> A 2.3.8-based version of this repo (Fix 2 only) is being prepared and will be
> published here once it has run in production.

Two patches for Evolution API **2.3.7** (Baileys 7.0.0-rc.9). Both bugs make an
instance look healthy while it stops receiving messages. Both patches have been
running in production: Fix 1 since November 2026, Fix 2 since 2026-12-12.

If you can't upgrade (2.4.x requires license activation), this gets you a
patched image in about a minute, built on top of the official
`evoapicloud/evolution-api:v2.3.7`.

## Fix 1 - Instance goes "deaf" every night (issue #2778)

**Symptom.** The instance reports `open`, sends fine, but receives nothing for
hours. Restarting the instance or the container doesn't help; re-scanning the
QR does, until the next night.

**Cause.** WhatsApp sends top-level `<status>` stanzas (contacts' status
updates). Baileys never acks them. After ~45 min the server closes the stream,
the session reconnects in seconds, receives the same stanza, never acks it
again - alive but deaf.

**Why only some numbers.** A phone with ~1,900 contacts posting statuses failed
every night (64 stream errors in 48 h). One with ~170 contacts never failed.

**Fix.** Ack `CB:status` in `baileys/lib/Socket/messages-recv.js`. A plain ack,
no error code (a NACK leaves the stanza pending).

**How to tell it works.** Stream errors still appear in the log - WhatsApp keeps
closing the stream. What changes is that messages keep arriving. Measure
reception continuity, not error count.

## Fix 2 - Group messages stop, everything else looks fine (PR #2797)

**Symptom.** Group messages stop for many hours. 1:1 chats keep arriving,
`connectionState` says open, `findMessages` returns 200 (it reads the DB). The
only clear signal: `GET /group/fetchAllGroups` -> 500 "Connection Closed".

**Cause.** On connect, Baileys emits `groups.update` for every group and
Evolution calls `groupMetadata()` for each one. With ~50 groups WhatsApp answers
`rate-overlimit` (429) and stops delivering group traffic for hours.

**The absurd part.** `updateGroupMetadataCache` calls `groupMetadata()` *before*
checking whether cache is enabled. With `CACHE_REDIS_ENABLED=false` and
`CACHE_LOCAL_ENABLED=false`, every query spends rate limit and the result is
thrown away. Enabling cache alone doesn't fix it.

**Fix.** Check the cache config at the top of the method and return early.
With cache enabled, behavior is unchanged.

**Result.** 0 `rate-overlimit` on startup (previously dozens in the first
minute); group messages flowing again.

## Build

Clone this repository, then inside its folder:

    docker build -t evolution-api:2.3.7-patched .

Point your `docker-compose.yml` to `evolution-api:2.3.7-patched` and recreate
the container (`docker compose up -d`). Your instances and data are not touched.

Each patch script aborts if the code isn't exactly what it expects, so a
different base image fails the build instead of producing a broken image.

## Verify

    docker exec <container> grep -c "CB:status" /evolution/node_modules/baileys/lib/Socket/messages-recv.js
    docker exec <container> grep -c "patch-groupmeta" /evolution/dist/main.js

Both must print `1`.

Tested on 2026-12-12: built from `evoapicloud/evolution-api:v2.3.7`, both
patches applied and both checks printed `1`.

## Files

| File | What it does |
|---|---|
| `Dockerfile` | Starts from the official 2.3.7 image and applies both patches |
| `patch-baileys.js` | Fix 1 |
| `patch-groupmeta.js` | Fix 2 |

## License

Evolution API is Apache 2.0 with additional conditions. These patches don't
touch logos or copyright notices.
