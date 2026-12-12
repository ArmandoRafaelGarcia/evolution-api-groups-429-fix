# Evolution API 2.3.7 + two fixes for silent message loss.
# See README.md for details.
#
# Fix 1 - ack top-level <status> stanzas (Baileys). Without it the
#   instance stays "open" but stops receiving messages. Issue #2778.
#
# Fix 2 - don't fetch group metadata when there is no cache to store it.
#   Avoids the groupMetadata burst that triggers WhatsApp 429 and stops
#   group messages for hours. Related: PR #2797.

FROM evoapicloud/evolution-api:v2.3.7

COPY patch-baileys.js /tmp/patch-baileys.js
COPY patch-groupmeta.js /tmp/patch-groupmeta.js

RUN node /tmp/patch-baileys.js && \
    grep -q "CB:status" node_modules/baileys/lib/Socket/messages-recv.js

RUN node /tmp/patch-groupmeta.js /evolution/dist/main.js && \
    grep -q "patch-groupmeta" /evolution/dist/main.js
