// Gera páginas estáticas de categoria em /categorias/<slug>/ a partir do products.json.
// Idempotente: também adiciona as URLs ao sitemap.xml e as entradas ao llms.txt.
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const SITE = 'https://achadoreviews.com.br';
const DATE_ISO = '2026-12-02';
const DATE_BR = '02/12/2026';
const VALID_UNTIL = '2026-12-09';

const CATS = {
  'Games': { slug: 'games', icon: '\u{1F3AE}', tip: 'Confira a regiao da conta antes de comprar gift card ou jogo digital.',
    intro: 'Gift cards, controles e acessorios de console entre os mais vendidos do Mercado Livre. Os precos abaixo foram conferidos em ' + DATE_BR + ' e os links levam direto ao anuncio oficial — da PlayStation Store ao Xbox Gift Card com entrega imediata.' },
  'Eletrodomésticos': { slug: 'eletrodomesticos', icon: '\u{1F373}', tip: 'Confira a voltagem (110V/220V ou bivolt) e as dimensoes do aparelho.',
    intro: 'Air fryer, liquidificador, ventilador e aspirador entre os eletrodomesticos mais vendidos do Mercado Livre, com preco conferido em ' + DATE_BR + '. Antes de finalizar, confira a voltagem e as dimensoes do aparelho — e o que evita a devolucao mais comum dessa categoria.' },
  'Ferramentas': { slug: 'ferramentas', icon: '\u{1F6E0}️', tip: 'Confira a voltagem, a bateria e os itens inclusos na maleta.',
    intro: 'Parafusadeira, furadeira, lava-jato e soprador entre as ferramentas mais vendidas do Mercado Livre, com preco conferido em ' + DATE_BR + '. Confira a voltagem, a bateria e a lista exata de acessorios inclusos antes de fechar o pedido.' },
  'Beleza e Cuidado Pessoal': { slug: 'beleza-e-cuidado-pessoal', icon: '\u{1F9F4}', tip: 'Confira a volumetria (ml/g) e a validade; em aparelhos, a voltagem.',
    intro: 'Skincare, perfumaria, hidratantes e aparelhos de cuidado entre os mais vendidos de Beleza e Cuidado Pessoal no Mercado Livre, com preco conferido em ' + DATE_BR + '. Para cosméticos, confira a volumetria e a validade; para aparelhos elétricos, a voltagem.' },
  'Celulares e Telefones': { slug: 'celulares-e-telefones', icon: '\u{1F4F1}', tip: 'Confira memoria (GB), RAM e a reputacao do vendedor.',
    intro: 'Smartphones, capinhas e acessorios entre os mais vendidos de Celulares e Telefones no Mercado Livre, com preco conferido em ' + DATE_BR + '. Confira memoria, RAM e a reputacao do vendedor — termometro verde e Loja Oficial sao sinais de compra segura.' },
  'Informática': { slug: 'informatica', icon: '\u{1F4BB}', tip: 'Confira conexoes (USB, HDMI, Wi-Fi) e requisitos de compatibilidade.',
    intro: 'Notebook, teclado, mouse, monitor e cadeira entre os mais vendidos de Informatica no Mercado Livre, com preco conferido em ' + DATE_BR + '. Confira conexoes e requisitos de compatibilidade na ficha tecnica antes de comprar.' },
  'Eletrônicos, Áudio e Vídeo': { slug: 'eletronicos-audio-e-video', icon: '\u{1F3A7}', tip: 'Em suportes, confira VESA e polegadas; em audio, o tipo de entrada.',
    intro: 'Fone bluetooth, caixa de som, suporte de TV e projetor entre os mais vendidos de Eletronicos, Audio e Video no Mercado Livre, com preco conferido em ' + DATE_BR + '. Em suportes, confira o padrao VESA e as polegadas; em audio, o tipo de entrada.' },
  'Esportes e Fitness': { slug: 'esportes-e-fitness', icon: '\u{26BD}', tip: 'Em suplementos, confira peso liquido e sabor; em equipamentos, o tamanho.',
    intro: 'Creatina, whey, tenis de caminhada e equipamentos de treino entre os mais vendidos de Esportes e Fitness no Mercado Livre, com preco conferido em ' + DATE_BR + '. Em suplementos, confira o peso liquido e o sabor; em equipamentos, o tamanho ou a carga suportada.' },
  'Calçados, Roupas e Bolsas': { slug: 'calcados-roupas-e-bolsas', icon: '\u{1F455}', tip: 'Confira a tabela de medidas (cm) e os comentarios sobre o caimento.',
    intro: 'Tenis, roupas e bolsas entre os mais vendidos de Calcados, Roupas e Bolsas no Mercado Livre, com preco conferido em ' + DATE_BR + '. Confira a tabela de medidas dentro do anuncio e os comentarios sobre o caimento antes de escolher o numero.' },
  'Acessórios para Veículos': { slug: 'acessorios-para-veiculos', icon: '\u{1F6DE}', tip: 'Confirme o ano/modelo do seu carro ou moto antes de finalizar.',
    intro: 'Acessorios para carro e moto — do carregador de bateria ao scanner OBD — entre os mais vendidos do Mercado Livre, com preco conferido em ' + DATE_BR + '. Use o verificador de compatibilidade de veiculos e confirme o ano/modelo no anuncio.' },
  'Black Friday': { slug: 'black-friday', icon: '\u{1F5A4}', tip: 'Compare o preco de antes e depois do desconto e o frete para o seu CEP.',
    intro: 'As ofertas de Black Friday mais vendidas do Mercado Livre num so lugar, com preco conferido em ' + DATE_BR + '. Compare o preco de antes e depois do desconto no anuncio, confira o frete para o seu CEP e valide se a oferta e do vendedor oficial.' }
};

const POSTS = {
  'gta-vi-ps5': ['Games', 'GTA VI e PS5: Guia do Gamer', 'Tudo sobre o lancamento: preco, pre-venda e o que esperar do PS5.'],
  'presentes-gamer-ate-150': ['Natal', 'Presentes Gamer ate R$ 150', 'Gift card, fone e acessorios que agradecem sem estourar o orcamento.'],
  'melhor-liquidificador': ['Eletrodomesticos', 'Melhor Liquidificador', 'Turbo vs Multi vs Fit: qual liquidificador rende mais na bancada?'],
  'air-fryer-vale-a-pena': ['Eletrodomesticos', 'Air Fryer Vale a Pena?', 'Consumo, espaco e honestidade: vale mesmo comprar air fryer?'],
  'melhor-aspirador-po-e-agua-custo-beneficio': ['Eletrodomesticos', 'Melhor Aspirador de Po e Agua', 'Os modelos com melhor relacao preco/potencia.'],
  'melhor-parafusadeira-sem-fio': ['Ferramentas', 'Melhor Parafusadeira Sem Fio', 'Forca, bateria e preco: as parafusadeiras que valem o investimento.'],
  'carregador-bateria-12v-6a': ['Veiculos', 'Carregador de Bateria 12V', 'Como escolher o carregador certo para carro e moto.'],
  'melhor-perfume-ate-90': ['Beleza', 'Melhor Perfume ate R$ 90', 'Quasar Blue vs Liz Flora vs Floratta — o melhor perfume barato.'],
  'produtos-pele-sensivel': ['Beleza', 'Pele Sensivel', 'O que usar quando a pele reage a tudo — marcas de farmacia seguras.'],
  'melhor-celular-ate-1400': ['Celulares', 'Melhor Celular ate R$ 1.400', 'Galaxy A17 vs Moto g06: o melhor celular barato de verdade.'],
  'melhor-tablet-ate-1000': ['Informatica', 'Melhor Tablet ate R$ 1.000', 'Positivo Vision vs Lenovo Tab: o melhor tablet para estudar.'],
  'melhor-cadeira-ergonomica-ate-600': ['Escritorio', 'Melhor Cadeira Ergonomica ate R$ 600', 'Genebra B500 vs Olinda Plus vs Valencia para home office.'],
  'melhor-fone-bluetooth': ['Eletronicos', 'Melhor Fone Bluetooth', 'Conforto, bateria e som: os fones que valem o preco.'],
  'melhor-caixa-de-som-bluetooth-ate-300': ['Audio', 'Melhor Caixa de Som Bluetooth', 'Zealot M2 vs AIWA vs Anker Soundcore 2 lado a lado.'],
  'melhor-fone-cancelamento-ruido-ate-200': ['Eletronicos', 'Melhor Fone com Cancelamento de Ruido', '4 fones ate R$ 200 comparados: Redmi, Soundcore e Galaxy Buds.'],
  'melhor-whey-ate-150': ['Fitness', 'Melhor Whey ate R$ 150', 'Proteina boa e barata: os wheys com melhor custo-beneficio.'],
  'melhor-creatina': ['Fitness', 'Melhor Creatina', 'Creatina monohidratada: marcas testadas e comparadas.'],
  'kit-treino-em-casa-ate-100': ['Fitness', 'Kit de Treino em Casa', 'Halteres, elasticos e esteira: monte sua academia por R$ 100.'],
  'melhor-tenis-caminhada-ate-100': ['Calcados', 'Melhor Tenis de Caminhada', 'Conforto para caminhar todos os dias ate R$ 100.'],
  'black-friday-2026': ['Ofertas', 'Black Friday 2026', 'Calendario, historico de precos e como nao cair em promocao fake.'],
  'melhor-air-fryer-custo-beneficio': ['Eletrodomesticos', 'Melhor Air Fryer Custo-Beneficio', 'As fryers que mais fritam por menos dinheiro.'],
  'presentes-de-natal-ate-200': ['Natal', 'Presentes de Natal ate R$ 200', 'Fone JBL, headset Redragon e power bank com preco conferido.']
};

const REL = {
  'games': ['gta-vi-ps5', 'presentes-gamer-ate-150'],
  'eletrodomesticos': ['melhor-liquidificador', 'air-fryer-vale-a-pena', 'melhor-aspirador-po-e-agua-custo-beneficio'],
  'ferramentas': ['melhor-parafusadeira-sem-fio', 'carregador-bateria-12v-6a'],
  'beleza-e-cuidado-pessoal': ['melhor-perfume-ate-90', 'produtos-pele-sensivel'],
  'celulares-e-telefones': ['melhor-celular-ate-1400', 'melhor-tablet-ate-1000'],
  'informatica': ['melhor-tablet-ate-1000', 'melhor-cadeira-ergonomica-ate-600'],
  'eletronicos-audio-e-video': ['melhor-fone-bluetooth', 'melhor-caixa-de-som-bluetooth-ate-300', 'melhor-fone-cancelamento-ruido-ate-200'],
  'esportes-e-fitness': ['melhor-whey-ate-150', 'melhor-creatina', 'kit-treino-em-casa-ate-100'],
  'calcados-roupas-e-bolsas': ['melhor-tenis-caminhada-ate-100', 'black-friday-2026'],
  'acessorios-para-veiculos': ['carregador-bateria-12v-6a', 'black-friday-2026'],
  'black-friday': ['black-friday-2026', 'melhor-air-fryer-custo-beneficio', 'presentes-de-natal-ate-200']
};

function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function brl(n) {
  return 'R$ ' + n.toLocaleString('pt-BR', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
}

// template parts do post de referencia
const tplPath = path.join(root, 'blog', 'melhor-cadeira-ergonomica-ate-600', 'index.html');
const tpl = fs.readFileSync(tplPath, 'utf8').replace(/\r\n/g, '\n');
const header = tpl.match(/<header class="site-header">[\s\S]*?<\/header>/)[0]
  .replace(' <a href="/blog/" aria-current="page">Blog</a>', ' <a href="/blog/">Blog</a>');
const footer = tpl.match(/<footer class="site-footer">[\s\S]*?<\/footer>/)[0];

const raw = require(path.join(root, 'products.json'));
const products = Array.isArray(raw) ? raw : raw.products;
const byCat = {};
for (const p of products) (byCat[p.category] = byCat[p.category] || []).push(p);

const AFF = 'matt_word=trgatyva20230819121948&matt_tool=21540510';
const outDirs = [];

for (const [catName, meta] of Object.entries(CATS)) {
  const list = (byCat[catName] || []).slice().sort((a, b) => a.rank - b.rank);
  if (!list.length) { console.log('SEM PRODUTOS, pulando:', catName); continue; }
  const n = list.length;
  const cheap = list.slice().sort((a, b) => a.price - b.price)[0];
  const top1 = list[0];
  const isBF = catName === 'Black Friday';
  const h1 = isBF
    ? 'Black Friday: Ofertas Mais Vendidas no Mercado Livre com Preco Conferido'
    : `Os Mais Vendidos de ${catName} no Mercado Livre: Top ${n} com Preco Conferido`;
  const title = `${h1} | Achado Reviews`;
  const desc = `${n} produtos de ${catName} mais vendidos no Mercado Livre com preco conferido em ${DATE_BR}. Compare os top e compre com link direto e seguro.`;
  const canonical = `${SITE}/categorias/${meta.slug}/`;
  const readMin = Math.max(4, Math.ceil(n / 3));

  // --- JSON-LD ---
  const itemList = list.map((p, i) => ({
    '@type': 'ListItem',
    position: i + 1,
    item: {
      '@type': 'Product',
      name: p.name,
      image: p.image,
      url: p.affiliateUrl,
      offers: {
        '@type': 'Offer',
        price: Number(p.price).toFixed(2),
        priceCurrency: 'BRL',
        availability: 'https://schema.org/InStock',
        url: p.affiliateUrl,
        priceValidUntil: VALID_UNTIL,
        seller: { '@type': 'Organization', name: 'Mercado Livre' }
      }
    }
  }));
  const jsonld = {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'CollectionPage', name: h1, url: canonical, inLanguage: 'pt-BR', dateModified: DATE_ISO,
        isPartOf: { '@type': 'WebSite', name: 'Achado Reviews', url: SITE + '/' } },
      { '@type': 'BreadcrumbList', itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Inicio', item: SITE + '/' },
        { '@type': 'ListItem', position: 2, name: catName, item: canonical }
      ] },
      { '@type': 'ItemList', name: h1, numberOfItems: n, itemListElement: itemList }
    ]
  };

  // --- cards ---
  const cards = list.map((p) => `
        <article class="product-card">
          <div>
            <div class="card-top-badges">
              <span class="rank-badge ${p.rank === 1 ? 'rank-top1' : ''}" title="Posicao no ranking de mais vendidos da categoria ${esc(catName)}">${p.rank}&ordm; Mais Vendido</span>
            </div>
            <a href="${esc(p.affiliateUrl)}" target="_blank" rel="sponsored nofollow noopener" class="card-image-link" aria-label="Ver ${esc(p.name)} no Mercado Livre">
              <img src="${esc(p.image)}" alt="${esc(p.name)}" class="card-image" width="480" height="480" loading="lazy" decoding="async" />
            </a>
            <span class="card-category-tag">${esc(catName)}</span>
            <a href="${esc(p.affiliateUrl)}" target="_blank" rel="sponsored nofollow noopener" class="card-title-link">
              <h3 class="card-title">${esc(p.name)}</h3>
            </a>
            <div class="card-smart-tip">${esc(meta.tip)}</div>
          </div>
          <div class="card-price-box">
            <div class="card-price-value">${brl(p.price)}</div>
            <span class="card-consulted-date">Preco consultado em ${DATE_BR}</span>
            <a href="${esc(p.affiliateUrl)}" target="_blank" rel="sponsored nofollow noopener" class="card-cta-btn">Ver no Mercado Livre</a>
            <a href="${esc(p.affiliateUrl)}" target="_blank" rel="sponsored nofollow noopener" class="card-Sub-cta">Conferir avaliacoes e ficha tecnica &rarr;</a>
          </div>
        </article>`).join('');

  // --- navegação entre categorias ---
  const catNav = Object.entries(CATS).map(([name, m]) => {
    const cnt = (byCat[name] || []).length;
    return `            <li><a href="/categorias/${m.slug}/">${m.icon} ${esc(name)}</a> (${cnt})</li>`;
  }).join('\n');

  // --- leia tambem ---
  const rel = (REL[meta.slug] || []).map((s) => {
    const [tag, t, d] = POSTS[s];
    return `          <article class="blog-card">
            <span class="blog-card-tag">${esc(tag)}</span>
            <h3><a href="/blog/${s}/">${esc(t)}</a></h3>
            <p>${esc(d)}</p>
          </article>`;
  }).join('\n');

  const html = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(desc)}" />
  <meta name="robots" content="index, follow" />
  <meta name="theme-color" content="#FFE600" />
  <link rel="canonical" href="${canonical}" />

  <meta property="og:type" content="website" />
  <meta property="og:locale" content="pt_BR" />
  <meta property="og:site_name" content="Achado Reviews" />
  <meta property="og:title" content="${esc(h1)}" />
  <meta property="og:description" content="${esc(desc)}" />
  <meta property="og:url" content="${canonical}" />
  <meta property="og:image" content="${SITE}/assets/og/blog-index.jpg" />

  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${esc(h1)}" />
  <meta name="twitter:description" content="${esc(desc)}" />
  <meta name="twitter:image" content="${SITE}/assets/og/blog-index.jpg" />

  <link rel="icon" type="image/svg+xml" href="/assets/favicon.svg" />
  <link rel="icon" href="/favicon.ico" sizes="32x32" />
  <link rel="apple-touch-icon" href="/assets/apple-touch-icon.png" />

  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link rel="preload" as="style" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap" />
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap" media="print" onload="this.media='all'" />
  <noscript><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap" /></noscript>

  <link rel="stylesheet" href="/assets/style.css?v=2.6" />

  <script type="application/ld+json">
${JSON.stringify(jsonld, null, 2)}
  </script>
</head>
<body>

${header}

  <main>
    <div class="container article-shell">

      <nav class="breadcrumb" aria-label="Trilha de navegacao">
        <ol>
          <li><a href="/">Inicio</a></li>
          <li><span aria-current="page">${esc(catName)}</span></li>
        </ol>
      </nav>

      <header class="article-header">
        <a href="/?categoria=${encodeURIComponent(catName)}" class="category-chip">${meta.icon} ${esc(catName)}</a>
        <h1 class="article-title">${esc(h1)}</h1>
        <div class="article-meta">
          <span>Por <span class="meta-strong">Equipe Achado Reviews</span></span>
          <span>Atualizado em <time datetime="${DATE_ISO}" class="meta-strong">${DATE_BR}</time></span>
          <span>&#9201; ${readMin} min de leitura</span>
        </div>
        <p class="article-dek">
          Os <strong>${n} itens mais vendidos de ${esc(catName)} no Mercado Livre</strong>, do ${top1.rank}&ordm; ao &uacute;ltimo,
          com <strong>pre&ccedil;o conferido em ${DATE_BR}</strong> e link direto pro an&uacute;ncio. O mais barato est&aacute; por
          <strong>${brl(cheap.price)}</strong> (${esc(cheap.name.slice(0, 48))}&hellip;) e o mais vendido por <strong>${brl(top1.price)}</strong>.
        </p>
      </header>

      <article class="article-body">

        <div class="key-takeaways">
          <span class="key-takeaways-title">Resumo r&aacute;pido</span>
          <ul>
            <li><strong>Mais vendido:</strong> ${esc(top1.name)} (${brl(top1.price)}).</li>
            <li><strong>Mais barato:</strong> ${esc(cheap.name)} (${brl(cheap.price)}).</li>
            <li><strong>Antes de comprar:</strong> ${esc(meta.tip)}</li>
          </ul>
        </div>

        <p>${esc(meta.intro)}</p>

        <h2>Os ${n} mais vendidos de ${esc(catName)} lado a lado</h2>
        <div class="products-grid">
${cards}
        </div>
        <p class="price-note">*Pre&ccedil;os consultados no Mercado Livre em ${DATE_BR}. O valor muda conforme a vers&atilde;o, a promo&ccedil;&atilde;o do momento e o vendedor &mdash; confira o pre&ccedil;o final e a data estimada de entrega no an&uacute;ncio antes de finalizar.</p>

        <h2>Categorias da vitrine</h2>
        <ul>
${catNav}
        </ul>

      </article>

      <section class="related-section" aria-labelledby="relatedHeading">
        <div class="section-header">
          <h2 id="relatedHeading" class="section-title">
            <span aria-hidden="true">&#128218;</span>
            <span>Leia tamb&eacute;m</span>
          </h2>
        </div>
        <div class="related-grid">
${rel}
        </div>
      </section>

    </div>
  </main>

${footer}

</body>
</html>
`;

  const dir = path.join(root, 'categorias', meta.slug);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), html, 'utf8');
  outDirs.push(meta.slug);
  console.log('gerado:', meta.slug, `(${n} produtos)`);
}

// --- sitemap (idempotente) ---
const smPath = path.join(root, 'sitemap.xml');
let sm = fs.readFileSync(smPath, 'utf8');
const missing = outDirs.filter((s) => !sm.includes(`/categorias/${s}/`));
if (missing.length) {
  const block = missing.map((s) => `  <url>
    <loc>${SITE}/categorias/${s}/</loc>
    <changefreq>daily</changefreq>
    <priority>0.8</priority>
  </url>`).join('\n');
  sm = sm.replace('</urlset>', block + '\n</urlset>');
  fs.writeFileSync(smPath, sm, 'utf8');
  console.log(`sitemap: +${missing.length} URLs`);
} else console.log('sitemap: ja atualizado');

// --- llms.txt (idempotente) ---
const llPath = path.join(root, 'llms.txt');
let ll = fs.readFileSync(llPath, 'utf8');
if (!ll.includes('/categorias/')) {
  const entries = Object.entries(CATS).map(([name, meta]) => {
    const list = (byCat[name] || []).sort((a, b) => a.rank - b.rank);
    const tops = list.slice(0, 3).map((p) => p.name).join(', ');
    return `- [${name} — Mais Vendidos](${SITE}/categorias/${meta.slug}/): ${list.length} produtos mais vendidos no Mercado Livre: ${tops}.`;
  }).join('\n');
  ll = ll.trimEnd() + '\n\n## Categorias da Vitrine\n\n' + entries + '\n';
  fs.writeFileSync(llPath, ll, 'utf8');
  console.log('llms.txt: +11 categorias');
} else console.log('llms.txt: ja atualizado');

console.log('OK');
