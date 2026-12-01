(() => {
  const info = document.querySelector('#routeInfo');
  const type = document.querySelector('#typeLabel');
  const mapBox = document.querySelector('.route-map');
  const plot = document.querySelector('#routePlot');
  const state = document.querySelector('#mapState');
  if (!info || !type || !mapBox || !plot || !state) return;

  const mapImage = document.createElement('img');
  mapImage.className = 'static-route-image';
  mapImage.hidden = true;
  mapBox.append(mapImage);
  plot.hidden = true;

  mapImage.addEventListener('error', () => {
    mapImage.hidden = true;
    state.hidden = false;
    state.textContent = '路線地図を表示できませんでした。';
  });

  function render() {
    if (info.hidden) return;
    const expressway = /^EXPRESSWAY (E\d+)$/.exec(type.textContent)?.[1];
    const national = /^国道(\d+)号$/.exec(document.querySelector('#routeName').textContent)?.[1];
    if (!expressway && !national) return;
    const filename = expressway ? `expressway-model/${expressway}` : `national-final/${national}`;
    const src = `route-assets/${filename}.png${expressway ? '?v=opaque-tiles' : ''}`;
    if (mapImage.getAttribute('src') === src) return;
    mapImage.alt = expressway ? `${expressway}の路線地図` : `国道${national}号の路線地図`;
    state.hidden = true;
    mapImage.hidden = false;
    mapImage.src = src;
  }

  new MutationObserver(render).observe(info, { attributes: true, attributeFilter: ['hidden'] });
  new MutationObserver(render).observe(type, { childList: true, characterData: true, subtree: true });
})();
