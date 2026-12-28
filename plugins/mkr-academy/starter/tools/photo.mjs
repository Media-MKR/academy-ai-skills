// node tools/photo.mjs <photo> <name> [width]  ->  public/img/<name>.webp, light enough for a phone
import { mkdirSync, statSync } from 'node:fs';
import sharp from 'sharp';

const [input, name, width = '1600'] = process.argv.slice(2);
if (!input || !/^[a-z0-9-]+$/.test(name ?? '')) { console.error('Usage: node tools/photo.mjs <photo> <latin-name> [width]'); process.exit(1); }
mkdirSync('public/img', { recursive: true });
const out = `public/img/${name}.webp`;
const info = await sharp(input).rotate().resize({ width: Number(width), withoutEnlargement: true }).webp({ quality: 80 }).toFile(out);
console.log(`${out} width="${info.width}" height="${info.height}" ${Math.round(statSync(out).size / 1024)} KB`);
