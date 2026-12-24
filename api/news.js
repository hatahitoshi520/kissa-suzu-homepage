// 東大阪市公式サイトの新着情報を取得してJSONで返す
export default async function handler(req, res) {
  const src = 'https://www.city.higashiosaka.lg.jp/news/0001.html';
  try {
    const r = await fetch(src, { headers: { 'user-agent': 'Mozilla/5.0 (compatible; KissaSuzu/1.0)' } });
    if (!r.ok) throw new Error('fetch failed ' + r.status);
    const html = await r.text();
    const items = [];
    const re = /<div class="new_lst"><a href="([^"]+)"[^>]*>([\s\S]*?)<\/a>\s*<span class="date">[^[]*\[([^\]]+)\]<\/span>/g;
    let m;
    while ((m = re.exec(html)) !== null && items.length < 10) {
      const title = m[2].replace(/<[^>]+>/g, '').replace(/別ウィンドウで開く/g, '').trim();
      if (!title) continue;
      const url = new URL(m[1], src).href;
      items.push({ title, url, date: m[3].trim() });
    }
    res.setHeader('Cache-Control', 's-maxage=3600, stale-while-revalidate=86400');
    res.status(200).json({ items, source: src });
  } catch (e) {
    res.status(200).json({ items: [], source: src, error: String(e) });
  }
}
