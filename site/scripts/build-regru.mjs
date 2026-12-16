// Сборка для боевого домена: dist-regru/ (его содержимое заливается в корень сайта на хостинге).
import { execSync } from 'node:child_process';
import { cpSync, writeFileSync, readdirSync } from 'node:fs';
const env = { ...process.env, DEPLOY_TARGET: 'regru', PUBLIC_FORM_ENDPOINT: '/send.php' };
execSync('npx astro build', { stdio: 'inherit', env });
for (const f of readdirSync('regru')) cpSync(`regru/${f}`, `dist-regru/${f}`);
cpSync('../fonts', 'dist-regru/fonts', { recursive: true }); // шрифты лежат в корне репозитория
const host = 'https://xn--80aae0ai2bfa3d.xn--p1ai';
writeFileSync('dist-regru/robots.txt', `User-agent: *\nAllow: /\nDisallow: /send.php\nDisallow: /_leads/\nSitemap: ${host}/sitemap-index.xml\n`);
console.log('dist-regru готов');
