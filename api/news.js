// 東大阪市の情報を複数ソースから取得してJSONで返す
const UA = { 'user-agent': 'Mozilla/5.0 (compatible; KissaSuzu/1.0)' };

function decode(s) {
  return s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n))
    .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"').replace(/&#8211;/g, '–').trim();
}
function fmtDate(s) {
  const d = new Date(s);
  if (isNaN(d)) return s;
  return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日`;
}
async function fetchText(url) {
  const r = await fetch(url, { headers: UA });
  if (!r.ok) throw new Error(url + ' ' + r.status);
  return r.text();
}
async function cityItems() {
  const src = 'https://www.city.higashiosaka.lg.jp/news/0001.html';
  const html = await fetchText(src);
  const items = [];
  const re = /<div class="new_lst"><a href="([^"]+)"[^>]*>([\s\S]*?)<\/a>\s*<span class="date">[^[]*\[([^\]]+)\]<\/span>/g;
  let m;
  while ((m = re.exec(html)) !== null && items.length < 8) {
    const title = m[2].replace(/<[^>]+>/g, '').replace(/別ウィンドウで開く/g, '').trim();
    if (title) items.push({ title, url: new URL(m[1], src).href, date: m[3].trim() });
  }
  return items;
}
async function rssItems(url, limit = 6) {
  const xml = await fetchText(url);
  const items = [];
  const re = /<item>([\s\S]*?)<\/item>/g;
  let m;
  while ((m = re.exec(xml)) !== null && items.length < limit) {
    const b = m[1];
    const title = decode((b.match(/<title>([\s\S]*?)<\/title>/) || [])[1] || '');
    const link = decode((b.match(/<link>([\s\S]*?)<\/link>/) || [])[1] || '');
    const date = (b.match(/<pubDate>([\s\S]*?)<\/pubDate>/) || b.match(/<dc:date>([\s\S]*?)<\/dc:date>/) || [])[1] || '';
    if (title && link) items.push({ title, url: link, date: fmtDate(date.trim()) });
  }
  return items;
}

export default async function handler(req, res) {
  const defs = [
    { name: '東大阪市公式サイト', source: 'https://www.city.higashiosaka.lg.jp/news/0001.html', load: cityItems },
    { name: '東大阪経済新聞', source: 'https://higashiosaka.keizai.biz/', load: () => rssItems('https://higashiosaka.keizai.biz/rss.xml') },
    { name: '号外NET 東大阪市', source: 'https://higashiosaka.goguynet.jp/', load: () => rssItems('https://higashiosaka.goguynet.jp/feed/') },
    { name: 'かわちさんぽ', source: 'https://kawachi-sanpo.com/category/area/higashiosaka/', load: () => rssItems('https://kawachi-sanpo.com/category/area/higashiosaka/feed/') },
  ];
  const sections = await Promise.all(defs.map(async d => {
    try { return { name: d.name, source: d.source, items: await d.load() }; }
    catch (e) { return { name: d.name, source: d.source, items: [] }; }
  }));
  res.setHeader('Cache-Control', 's-maxage=3600, stale-while-revalidate=86400');
  res.status(200).json({ sections, items: sections[0].items });
}
