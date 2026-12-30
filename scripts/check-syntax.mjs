// Parses every first-party script in www/ so a typo fails the build before an APK is made.
import { readdirSync, readFileSync } from 'node:fs';
const files = readdirSync('www').filter(f => f.endsWith('.js'));
let bad = 0;
for (const f of files) {
  try { new Function(readFileSync(`www/${f}`, 'utf8')); } catch (e) { bad++; console.error(`✗ www/${f}: ${e.message}`); }
}
console.log(`${files.length - bad}/${files.length} scripts parse`);
process.exit(bad ? 1 : 0);
