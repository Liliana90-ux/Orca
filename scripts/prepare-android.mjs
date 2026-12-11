import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const source = path.join(root, 'dist');
const destination = path.join(root, 'android', 'app', 'src', 'main', 'assets', 'www');

if (!fs.existsSync(path.join(source, 'index.html'))) {
  throw new Error('Missing dist/index.html. Run npm run build first.');
}
fs.rmSync(destination, { recursive: true, force: true });
fs.mkdirSync(destination, { recursive: true });
fs.cpSync(source, destination, { recursive: true });
console.log(`Copied browser UI to ${path.relative(root, destination)}`);
