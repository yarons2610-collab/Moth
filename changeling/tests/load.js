/* Loads the plain browser scripts into Node, in page order. */
const fs = require('fs'), path = require('path'), vm = require('vm');
const at = p => path.join(__dirname, '..', p);
globalThis.crypto ??= require('crypto').webcrypto;
for (const f of ['js/data/traits.js', 'js/data/contracts.js', 'js/data/reference.js', 'js/rules.js', ...(process.env.STORE ? ['js/store.js'] : [])]) {
  if (fs.existsSync(at(f))) vm.runInThisContext(fs.readFileSync(at(f), 'utf8'), { filename: f });
}
module.exports = globalThis.CTL;
