// Fix 1 - Baileys 7.0.0-rc.9 never acks top-level <status> stanzas.
// WhatsApp closes the stream after ~45 min, the session reconnects, gets the
// same stanza, never acks it again: "open" but deaf. Plain ack, no error code
// (a NACK would leave the stanza pending).
const fs = require('fs');
const f = 'node_modules/baileys/lib/Socket/messages-recv.js';
const anchor = "    ws.on('CB:ack,class:message', (node) => {";
const patch = "    ws.on('CB:status', (node) => {\n        sendMessageAck(node).catch(error => onUnexpectedError(error, 'acking status stanza'));\n    });\n";

const v = JSON.parse(fs.readFileSync('node_modules/baileys/package.json', 'utf8')).version;
if (v !== '7.0.0-rc.9') {
    console.error('ABORT: Baileys ' + v + ' is not 7.0.0-rc.9');
    process.exit(1);
}

let s = fs.readFileSync(f, 'utf8');

if (s.includes("'CB:status'")) {
    console.log('ALREADY PATCHED - nothing changed');
    process.exit(0);
}
if (!s.includes(anchor)) {
    console.error('ABORT: insertion point not found');
    process.exit(1);
}

fs.writeFileSync(f, s.replace(anchor, patch + anchor));
console.log('OK - patch applied');
