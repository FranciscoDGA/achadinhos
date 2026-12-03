// Envia todas as URLs do sitemap para a API IndexNow (Bing, Yandex e parceiros).
// Roda no CI após a publicação; respostas 200/202 = URLs aceitas para indexação.
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');

(async () => {
  const key = fs.readFileSync(path.join(root, 'key.txt'), 'utf8').trim();
  const sm = fs.readFileSync(path.join(root, 'sitemap.xml'), 'utf8');
  const urls = [...sm.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  if (urls.length === 0) throw new Error('sitemap.xml sem URLs');

  const res = await fetch('https://api.indexnow.org/indexnow', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify({
      host: 'achadoreviews.com.br',
      key,
      keyLocation: 'https://achadoreviews.com.br/key.txt',
      urlList: urls
    })
  });

  const text = (await res.text()).slice(0, 300);
  console.log(`IndexNow: ${res.status} — ${urls.length} URLs enviadas`);
  if (text.trim()) console.log(text);
  if (res.status !== 200 && res.status !== 202) process.exit(1);
})().catch((err) => {
  console.error('IndexNow falhou:', err.message);
  process.exit(1);
});
