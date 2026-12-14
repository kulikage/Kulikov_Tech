// Monthly installation records, January 2020 through December 2026.
// A zero means there is no positive entry. December 2026 is a scenario only.
(() => {
  const records = [
    [32, 23, 24, 4, 2, 60, 42, 30, 30, 10, 22, 26], // 2020
    [14, 29, 20, 18, 25, 21, 30, 40, 25, 35, 27, 15], // 2021
    [38, 16, 53, 70, 32, 84, 40, 35, 51, 66, 37, 44], // 2022
    [55, 11, 18, 63, 18, 51, 139, 75, 72, 51, 61, 50], // 2023
    [65, 1, 0, 0, 0, 0, 90, 50, 0, 0, 0, 60], // 2024
    [70, 0, 0, 60, 0, 90, 0, 70, 110, 0, 0, 0], // 2025
    [50, 0, 65, 43, 0, 30, 0, 35, 15, 15, 60, 0], // 2026
  ].flat();

  const tonnesPerVehicleMonth = 144 * 2.68 / 1000 / 12;
  let total = 0;
  let avoided = 0;
  const history = records.map((count, index) => {
    total += count;
    const monthly = total * tonnesPerVehicleMonth;
    avoided += monthly;
    return {
      date: new Date(2020, index, 1).toLocaleDateString('en-US', { month: 'short', year: 'numeric' }),
      count, total, monthly, avoided
    };
  });
  const lastRecord = history.length - 2;
  const lastProjection = history.length - 1;
  const number = n => n.toLocaleString('en-US');
  const tonnes = n => n.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + ' t';

  // Both charts use a linear monthly scale. The SVG uses CSS pixels at any width.
  function plot(svg, isModel, compact) {
    const width = svg.clientWidth;
    const height = svg.clientHeight;
    const low = height - 24;
    const left = compact ? 6 : 46;
    const right = width - 9;
    const end = isModel ? lastProjection : lastRecord;
    const maximum = isModel ? 4000 : 3000;
    const x = i => left + i * (right - left) / end;
    const y = n => low - (low - 10) * n / maximum;
    const at = i => y(isModel ? history[i].avoided : history[i].total);
    const points = history.slice(0, end + 1).map((_, i) => x(i) + ',' + at(i)).join(' ');
    const gradient = svg.id + '-gradient';
    const parts = [
      '<defs><linearGradient id="' + gradient + '" x2="0" y2="1">' +
        '<stop stop-color="currentColor" stop-opacity=".25"/>' +
        '<stop offset="1" stop-color="currentColor" stop-opacity=".015"/></linearGradient></defs>'
    ];
    for (let v = 0; v <= maximum; v += 1000) {
      parts.push('<path d="M' + left + ' ' + y(v) + 'H' + right + '" class="plot-rule"/>');
      if (!compact) parts.push('<text text-anchor="end" x="' + (left - 8) + '" y="' + (y(v) + 4) + '">' + number(v) + '</text>');
    }
    const step = width < 370 || compact ? 24 : 12;
    for (let i = 0; i <= 72; i += step) {
      const pos = Math.max(16, Math.min(width - 17, x(i)));
      parts.push('<text text-anchor="middle" x="' + pos + '" y="' + (height - 4) + '">' + (2020 + i / 12) + '</text>');
    }
    parts.push(
      '<polygon fill="url(#' + gradient + ')" points="' + left + ',' + low + ' ' + points + ' ' + right + ',' + low + '"/>',
      '<polyline class="plot-line" points="' + points + '"/>'
    );
    for (let i = 11; i < lastRecord; i += 12) {
      parts.push('<circle fill="currentColor" cx="' + x(i) + '" cy="' + at(i) + '" r="3"/>');
    }
    parts.push('<line class="plot-guide" y1="8" y2="' + low + '"/>', '<circle class="plot-dot" r="5"/>');
    svg.innerHTML = parts.join('');
    const dot = svg.querySelector('.plot-dot');
    const guide = svg.querySelector('.plot-guide');
    function mark(i) {
      dot.setAttribute('cx', x(i));
      dot.setAttribute('cy', at(i));
      guide.setAttribute('x1', x(i));
      guide.setAttribute('x2', x(i));
    }
    mark(end);
    return { mark, end, left, right };
  }

  const preview = document.getElementById('sales-preview');
  const chart = document.getElementById('sales-plot');
  if (!preview && !chart) return;
  function observe(svg, draw) {
    draw();
    if ('ResizeObserver' in window) new ResizeObserver(draw).observe(svg);
    else window.addEventListener('resize', draw);
  }
  if (preview) observe(preview, () => plot(preview, false, true));
  if (!chart) return;

  const panel = document.getElementById('sales-panel');
  const modes = panel.querySelectorAll('button[data-series]');
  const slider = panel.querySelector('input');
  const date = panel.querySelector('time');
  const value = panel.querySelector('output');
  const delta = panel.querySelector('.sales-change');
  let model = false;
  let graph;
  function select(i) {
    const row = history[i];
    slider.value = i;
    date.textContent = row.date + (i === lastProjection ? ' · projection' : '');
    date.dateTime = String(2020 + Math.floor(i / 12)) + '-' + String(i % 12 + 1).padStart(2, '0');
    value.textContent = model ? tonnes(row.avoided) + ' CO₂' : number(row.total) + ' installations';
    delta.textContent = model ? tonnes(row.monthly) + ' estimated this month' :
      row.count ? '+' + row.count + ' installations this month' : 'No new installations recorded';
    slider.setAttribute('aria-valuetext', [date.textContent, value.textContent, delta.textContent].join(', '));
    graph.mark(i);
  }
  function draw() {
    graph = plot(chart, model, false);
    slider.max = graph.end;
    select(Number(slider.value));
  }
  function changeMode(button) {
    model = button.dataset.series === 'co2';
    panel.dataset.series = button.dataset.series;
    for (const choice of modes) choice.setAttribute('aria-pressed', String(choice === button));
    panel.querySelector('.sales-note').hidden = !model;
    draw();
    select(graph.end);
  }
  for (const button of modes) button.addEventListener('click', () => changeMode(button));
  slider.addEventListener('input', () => select(Number(slider.value)));
  const locate = event => {
    const pos = event.clientX - chart.getBoundingClientRect().left;
    const ratio = (pos - graph.left) / (graph.right - graph.left);
    select(Math.round(Math.max(0, Math.min(1, ratio)) * graph.end));
  };
  chart.addEventListener('pointerdown', locate);
  chart.addEventListener('pointermove', locate);
  chart.addEventListener('pointerleave', event => {
    if (event.pointerType === 'mouse') select(graph.end);
  });
  panel.hidden = false;
  changeMode(modes[0]);
  observe(chart, draw);
  document.getElementById('sales-fallback').hidden = true;
})();
