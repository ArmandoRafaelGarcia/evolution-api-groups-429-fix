# Evolution API 2.3.8 + fix for group messages stopping after a 429 burst.
# See README.md for details.
#
# Don't fetch group metadata when there is no cache to store it. Avoids the
# groupMetadata burst on connect that makes WhatsApp answer rate-overlimit
# (429) and stop delivering group messages for hours. Related: PR #2797.
#
# The "instance goes deaf" bug (#2778) is already fixed in 2.3.8 itself.

FROM evoapicloud/evolution-api:v2.3.8

COPY patch-groupmeta.js /tmp/patch-groupmeta.js

RUN node /tmp/patch-groupmeta.js /evolution/dist/main.js && \
    grep -q "patch-groupmeta" /evolution/dist/main.js
