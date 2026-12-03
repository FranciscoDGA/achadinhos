// Gera /feed.xml (RSS 2.0) a partir dos posts do blog.
// Roda no CI após a publicação para manter o feed fresco.
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const SITE = 'https://achadoreviews.com.br';

const decode = (s = '') =>
  s
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&rarr;/g, '→')
    .replace(/&amp;/g, '&')
    .replace(/<[^>]+>/g, '')
    .replace(/\s+/g, ' ')
    .trim();

const esc = (s = '') =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const posts = [];

for (const dir of fs.readdirSync(path.join(root, 'blog'))) {
  const file = path.join(root, 'blog', dir, 'index.html');
  if (dir === 'index.html' || !fs.existsSync(file)) continue;
  const html = fs.readFileSync(file, 'utf8');

  const title = decode(
    (html.match(/<meta property="og:title" content="([^"]+)"/) || [])[1] ||
      (html.match(/<h1 class="(?:article-title|post-title)">([\s\S]*?)<\/h1>/) || [])[1]
  );
  const desc = decode((html.match(/<meta name="description" content="([^"]+)"/) || [])[1]);
  const date = (html.match(/property="article:published_time" content="([^"]+)"/) || [])[1];

  if (!title) continue;
  posts.push({ slug: dir, title, desc, date: date || '2026-01-01' });
}

posts.sort((a, b) => (a.date < b.date ? 1 : -1));

const lastBuild = posts[0]?.date || '2026-01-01';
const fmtDate = (d) => new Date(d + 'T09:00:00-03:00').toUTCString();

const items = posts
  .map(
    (p) => `    <item>
      <title>${esc(p.title)}</title>
      <link>${SITE}/blog/${p.slug}/</link>
      <guid isPermaLink="true">${SITE}/blog/${p.slug}/</guid>
      <pubDate>${fmtDate(p.date)}</pubDate>
      <description>${esc(p.desc)}</description>
    </item>`
  )
  .join('\n');

const feed = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>Achado Reviews — Blog</title>
    <link>${SITE}/blog/</link>
    <atom:link href="${SITE}/feed.xml" rel="self" type="application/rss+xml" />
    <description>Reviews, comparativos e guias de compra dos produtos mais vendidos do Mercado Livre, com preços conferidos diariamente.</description>
    <language>pt-BR</language>
    <lastBuildDate>${fmtDate(lastBuild)}</lastBuildDate>
${items}
  </channel>
</rss>
`;

fs.writeFileSync(path.join(root, 'feed.xml'), feed, 'utf8');
console.log(`feed.xml gerado: ${posts.length} itens, último ${lastBuild}`);
