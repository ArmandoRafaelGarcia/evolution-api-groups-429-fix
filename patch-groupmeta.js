// Fix 2 - Evolution API 2.3.7: avoid the groupMetadata burst that triggers
// WhatsApp 429. The method ALWAYS queried WhatsApp and only then checked
// whether there was a cache to store the result; with cache disabled the
// result was thrown away. Now: no cache, no query. With cache enabled,
// behavior is identical.
const fs = require('fs');
const path = process.argv[2];
if (!path) { console.error('Missing path to main.js'); process.exit(1); }
let src = fs.readFileSync(path, 'utf8');
const MARK = 'patch-groupmeta';
if (src.includes(MARK)) { console.log('NO CHANGES: already patched.'); process.exit(0); }
const OLD = 'async updateGroupMetadataCache(e){try{let t=await this.client.groupMetadata(e),o=this.configService.get("CACHE");return(o?.REDIS?.ENABLED&&o?.REDIS?.URI!==""||o?.LOCAL?.ENABLED)&&(this.logger.verbose(`Updating cache for group: ${e}`),await zn.set(e,{timestamp:Date.now(),data:t})),t}catch(t){return this.logger.error(t),null}}';
const NEW = 'async updateGroupMetadataCache(e){try{let o=this.configService.get("CACHE");if(!(o?.REDIS?.ENABLED&&o?.REDIS?.URI!==""||o?.LOCAL?.ENABLED))return null;/*patch-groupmeta*/let t=await this.client.groupMetadata(e);return this.logger.verbose(`Updating cache for group: ${e}`),await zn.set(e,{timestamp:Date.now(),data:t}),t}catch(t){return this.logger.error(t),null}}';
const n = src.split(OLD).length - 1;
if (n !== 1) { console.error('ABORT: method found ' + n + ' times, expected 1. Nothing changed.'); process.exit(1); }
fs.writeFileSync(path, src.replace(OLD, NEW), 'utf8');
if (!fs.readFileSync(path, 'utf8').includes(MARK)) { console.error('ABORT: mark not found after patching.'); process.exit(1); }
console.log('DONE: updateGroupMetadataCache patched.');
