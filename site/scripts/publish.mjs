// Копирует собранный сайт из site/dist в корень репозитория (GitHub Pages отдаёт main / root).
// Иммерсивная версия живёт в /immersive/, шрифты и фото старой версии в /fonts/ и /img/ не трогаем.
import { cpSync, rmSync, existsSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
const dist = fileURLToPath(new URL('../dist/', import.meta.url));
const root = fileURLToPath(new URL('../../', import.meta.url));
for (const d of ['_astro', 'photos']) if (existsSync(join(root, d))) rmSync(join(root, d), { recursive: true });
for (const name of readdirSync(dist)) cpSync(join(dist, name), join(root, name), { recursive: true });
console.log('published dist ->', root);
