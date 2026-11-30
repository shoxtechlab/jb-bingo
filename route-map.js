(() => {
  const info = document.querySelector('#routeInfo');
  const plot = document.querySelector('#routePlot');
  const state = document.querySelector('#mapState');
  const type = document.querySelector('#typeLabel');
  const mapBox = document.querySelector('.route-map');
  if (!info || !plot || !state || !type) return;
  let requestId = 0;
  const cache = new Map();
  const svg = (tag, attrs = {}) => {
    const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [key, value] of Object.entries(attrs)) el.setAttribute(key, value);
    return el;
  };

  async function fetchRoute(ref) {
    if (cache.has(ref)) return cache.get(ref);
    const query = `[out:json][timeout:20];relation["type"="route"]["route"="road"]["ref"="${ref}"];out geom;`;
    for (const endpoint of ['https://overpass.kumi.systems/api/interpreter', 'https://overpass-api.de/api/interpreter']) {
      try {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 22000);
        const response = await fetch(`${endpoint}?data=${encodeURIComponent(query)}`, { signal: controller.signal });
        clearTimeout(timeout);
        if (!response.ok) continue;
        const data = await response.json();
        const relation = data.elements.find(el => (el.members || []).some(m => m.geometry?.length > 1));
        if (!relation) continue;
        const ways = relation.members.filter(m => m.type === 'way' && m.geometry?.length > 1).map(m => m.geometry.map(p => [p.lon, p.lat]));
        if (!ways.length) continue;
        const result = { ways, from: relation.tags?.from || '起点', to: relation.tags?.to || '終点' };
        cache.set(ref, result);
        return result;
      } catch {}
    }
    throw new Error('route unavailable');
  }

  async function render() {
    if (info.hidden) return;
    const match = type.textContent.match(/(?:EXPRESSWAY E|NATIONAL ROUTE).*?(\d+)/);
    const number = match?.[1] || document.querySelector('#routeName')?.textContent.match(/\d+/)?.[0];
    const ref = type.textContent.includes('EXPRESSWAY') ? `E${number}` : number;
    if (!ref) return;
    let staticImage = mapBox.querySelector('.static-route-image');
    if (!type.textContent.includes('EXPRESSWAY')) {
      requestId++;
      if (!staticImage) { staticImage = document.createElement('img'); staticImage.className = 'static-route-image'; mapBox.append(staticImage); }
      staticImage.src = `route-assets/national-final/${number}.png`;
      staticImage.alt = `国道${number}号の路線地図`;
      plot.hidden = true; state.hidden = true;
      return;
    }
    staticImage?.remove(); plot.hidden = false;
    const current = ++requestId;
    plot.replaceChildren();
    state.hidden = false;
    state.textContent = 'OpenStreetMapから実際の路線形状を取得中…';
    try {
      const route = await fetchRoute(ref);
      if (current !== requestId) return;
      const points = route.ways.flat();
      const xs = points.map(p => p[0]), ys = points.map(p => p[1]);
      const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
      const w = 420, h = 150, pad = 18, spanX = maxX - minX || 1, spanY = maxY - minY || 1;
      const scale = Math.min((w - pad * 2) / spanX, (h - pad * 2) / spanY);
      const ox = (w - spanX * scale) / 2, oy = (h - spanY * scale) / 2;
      const project = p => [ox + (p[0] - minX) * scale, h - oy - (p[1] - minY) * scale];
      const paths = route.ways.map(coords => {
        const step = Math.max(1, Math.ceil(coords.length / 300));
        const sampled = coords.filter((_, i) => i % step === 0 || i === coords.length - 1);
        const d = sampled.map((p, i) => { const [x, y] = project(p); return `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`; }).join(' ');
        return svg('path', { d, class: 'actual-route-line' });
      });
      const ends = route.ways.flatMap(way => [way[0], way.at(-1)]);
      const horizontal = spanX >= spanY;
      const start = ends.reduce((a, b) => (horizontal ? b[0] < a[0] : b[1] < a[1]) ? b : a);
      const finish = ends.reduce((a, b) => (horizontal ? b[0] > a[0] : b[1] > a[1]) ? b : a);
      const pin = (point, label, kind) => {
        const [x, y] = project(point);
        const group = svg('g', { class: `endpoint-pin ${kind}` });
        group.append(svg('circle', { cx: x, cy: y, r: 6 }));
        const text = svg('text', { x: x + (x > w / 2 ? -9 : 9), y: y < 25 ? y + 20 : y - 10, 'text-anchor': x > w / 2 ? 'end' : 'start' });
        text.textContent = label;
        group.append(text);
        return group;
      };
      plot.replaceChildren(...paths, pin(start, route.from, 'start'), pin(finish, route.to, 'end'));
      state.hidden = true;
    } catch {
      if (current !== requestId) return;
      plot.replaceChildren();
      state.hidden = false;
      state.textContent = 'この路線の形状を取得できませんでした。';
    }
  }

  new MutationObserver(render).observe(info, { attributes: true, attributeFilter: ['hidden'] });
  new MutationObserver(render).observe(type, { childList: true, characterData: true, subtree: true });
})();
