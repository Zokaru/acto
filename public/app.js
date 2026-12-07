(() => {
  const $ = s => document.querySelector(s);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const SYM = { error: '✕', warning: '!', feature: '✓', structure: '' };
  const COLOR = { error: 'var(--err)', warning: 'var(--warn)', feature: 'var(--ok)', structure: 'var(--struct)', nav: 'var(--nav)' };
  const TITLES = { error: 'Errors', warning: 'Warnings', feature: 'Features' };
  let doc, data, mode = 'overview', active = null;

  $('#form').addEventListener('submit', e => {
    e.preventDefault();
    $('#error').textContent = '';
    let u = $('#url').value.trim();
    if (!/^[a-z]+:\/\//i.test(u)) u = 'https://' + u;
    location.hash = '#/results?url=' + encodeURIComponent(u);
  });
  addEventListener('hashchange', route);
  addEventListener('resize', () => { if (doc) { layout(); render(); } });
  $('#collapse').addEventListener('click', () => {
    const c = $('#panel').classList.toggle('collapsed');
    $('#collapse').setAttribute('aria-expanded', String(!c));
    $('#collapse').innerHTML = c ? '+' : '&minus;';
  });
  $('#tabs').addEventListener('click', e => {
    const t = e.target.closest('[role=tab]');
    if (t) { mode = t.dataset.mode; render(); }
  });
  route();

  async function route() {
    const m = location.hash.match(/^#\/results\?url=(.+)$/);
    $('#home').hidden = !!m;
    $('#results').hidden = !m;
    doc = null;
    if (!m) return;
    const url = decodeURIComponent(m[1]);
    $('#pageurl').textContent = url;
    $('#overlay').innerHTML = '';
    $('#body').textContent = 'Loading and analyzing the page…';
    try {
      const r = await fetch('/proxy?url=' + encodeURIComponent(url));
      if (!r.ok) throw new Error((await r.json()).error);
      const html = await r.text();
      const f = $('#frame');
      await new Promise(res => { f.onload = res; f.srcdoc = html; });
      doc = f.contentDocument;
      layout();
      data = Acto.analyze(doc);
      data.tree = Acto.buildTree(data.items);
      render();
    } catch (e) {
      location.hash = '';
      $('#error').textContent = 'Could not check that page: ' + e.message;
    }
  }

  function layout() {
    const f = $('#frame');
    f.style.width = $('#stage').clientWidth + 'px';
    f.style.height = '0';
    const h = Math.max(doc.documentElement.scrollHeight, doc.body ? doc.body.scrollHeight : 0);
    f.style.height = h + 'px';
    $('#wrap').style.height = h + 'px';
  }

  function render() {
    document.querySelectorAll('[role=tab]').forEach(t => t.setAttribute('aria-selected', String(t.dataset.mode === mode)));
    active = null;
    ({ overview, contrast, structure, navigation })[mode]();
  }

  // ----- Markers & tooltip -----
  function place(list) {
    const ov = $('#overlay');
    ov.innerHTML = '';
    const seen = {};
    let pageN = 0;
    list.forEach(m => {
      m.marker = null;
      let x, y;
      if (m.page || !m.el) { x = 6 + 24 * pageN++; y = 6; }
      else {
        if (!m.el.getClientRects().length) return;
        const r = m.el.getBoundingClientRect();
        x = Math.max(0, r.left); y = Math.max(0, r.top);
        const k = Math.round(x / 12) + ',' + Math.round(y / 12), n = seen[k] || 0;
        seen[k] = n + 1; x += n * 24;
      }
      const b = document.createElement('button');
      b.className = 'marker m-' + m.cls;
      b.style.left = x + 'px'; b.style.top = y + 'px';
      b.textContent = m.text; b.title = m.tip.title; b.setAttribute('aria-label', m.tip.title);
      b.onclick = () => select(m);
      ov.appendChild(b);
      m.marker = b;
    });
  }

  function select(m) {
    if (active && active.marker) active.marker.classList.remove('active');
    document.querySelectorAll('#body .item.active').forEach(e => e.classList.remove('active'));
    active = m;
    if (m.row) m.row.classList.add('active');
    const stage = $('#stage');
    if (m.marker) {
      m.marker.classList.add('active');
      stage.scrollTo({ top: Math.max(0, parseFloat(m.marker.style.top) - 160), behavior: 'smooth' });
    }
    tip(m);
  }

  function tip(m) {
    $('#overlay .tip') && $('#overlay .tip').remove();
    const t = document.createElement('div');
    t.className = 'tip'; t.setAttribute('role', 'dialog'); t.setAttribute('aria-label', m.tip.title);
    t.innerHTML = '<button class="x" aria-label="Close tooltip">×</button><strong>' + esc(m.tip.title) + '</strong><span class="badge" style="background:' + COLOR[m.cls] + '">' + esc(m.tip.kind) + '</span><p>' + esc(m.tip.desc) + '</p>' + (m.tip.detail ? '<code>' + esc(m.tip.detail) + '</code>' : '');
    const mx = m.marker ? parseFloat(m.marker.style.left) : 12, my = m.marker ? parseFloat(m.marker.style.top) + 28 : $('#stage').scrollTop + 12;
    t.style.left = Math.max(8, Math.min(mx, $('#stage').clientWidth - 330)) + 'px';
    t.style.top = my + 'px';
    t.querySelector('.x').onclick = () => t.remove();
    $('#overlay').appendChild(t);
  }

  function row(m, html, ol) {
    const li = document.createElement('li');
    const b = document.createElement('button');
    b.className = 'item'; b.innerHTML = html;
    b.onclick = () => select(m);
    li.appendChild(b);
    m.row = b;
    return li;
  }

  const fromItem = i => ({ el: i.el, page: i.page, cls: i.type, text: SYM[i.type] || (/^h\d$/.test(i.code) ? i.code.toUpperCase() : i.label.slice(0, 2)), tip: { title: i.label, kind: i.type, desc: i.desc, detail: i.detail } });

  // ----- Modes -----
  function overview() {
    const body = $('#body'); body.innerHTML = '';
    const ms = [];
    ['error', 'warning', 'feature'].forEach(type => {
      const its = data.items.filter(i => i.type === type);
      const h = document.createElement('h3');
      h.innerHTML = '<span class="dot" style="background:' + COLOR[type] + '"></span>' + TITLES[type] + ' (' + its.length + ')';
      body.appendChild(h);
      if (!its.length) { body.insertAdjacentHTML('beforeend', '<p class="empty">None found.</p>'); return; }
      const ul = document.createElement('ul');
      its.forEach(i => {
        const m = fromItem(i); ms.push(m);
        ul.appendChild(row(m, '<span class="dot" style="background:' + COLOR[type] + '"></span><span>' + esc(i.label) + (i.detail ? '<small>' + esc(i.detail.slice(0, 90)) + '</small>' : '') + '</span>'));
      });
      body.appendChild(ul);
    });
    place(ms);
  }

  function contrast() {
    const body = $('#body'); body.innerHTML = '<h3>Contrast issues (' + data.contrast.length + ')</h3>';
    const ms = [];
    if (!data.contrast.length) body.insertAdjacentHTML('beforeend', '<p class="empty">No contrast issues found. Text on images and gradients is not measured.</p>');
    const ul = document.createElement('ul');
    data.contrast.forEach(c => {
      const fails = [!c.aa && 'WCAG AA', !c.aaa && 'WCAG AAA'].filter(Boolean).concat(c.cb.length ? ['color blindness'] : []);
      const detail = c.ratio.toFixed(2) + ':1, text ' + c.fg + ' on ' + c.bg + '. Needs ' + c.aaMin + ':1 for AA and ' + c.aaaMin + ':1 for AAA (' + (c.large ? 'large' : 'normal') + ' text).' + (c.cb.length ? ' Under simulation: ' + c.cb.join(', ') + '.' : '');
      const m = { el: c.el, cls: c.type, text: c.aa ? '!' : '✕', tip: { title: 'Fails ' + fails.join(', '), kind: c.type, desc: '"' + c.sample + '"', detail } };
      ms.push(m);
      ul.appendChild(row(m, '<span class="swatch" style="background:' + c.bg + ';box-shadow:inset 0 0 0 4px ' + c.fg + '"></span><span>' + c.ratio.toFixed(2) + ':1 fails ' + esc(fails.join(', ')) + '<small>' + esc(c.sample) + '</small></span>'));
    });
    body.appendChild(ul);
    place(ms);
  }

  function structure() {
    const body = $('#body'); body.innerHTML = '<h3>Page structure</h3>';
    const ms = [];
    const build = nodes => {
      const ul = document.createElement('ul');
      nodes.forEach(n => {
        const m = fromItem(n.item); ms.push(m);
        const li = row(m, '<span class="dot" style="background:' + COLOR.structure + '"></span><span>' + esc(n.item.label) + (n.item.detail ? '<small>' + esc(n.item.detail.slice(0, 70)) + '</small>' : '') + '</span>');
        if (n.children.length) li.appendChild(build(n.children));
        ul.appendChild(li);
      });
      return ul;
    };
    if (!data.tree.length) body.insertAdjacentHTML('beforeend', '<p class="empty">No structural elements found.</p>');
    else body.appendChild(build(data.tree));
    place(ms);
  }

  function navigation() {
    const body = $('#body'); body.innerHTML = '<h3>Keyboard navigation order (' + data.navigation.length + ')</h3>';
    const ms = [], ol = document.createElement('ol');
    data.navigation.forEach(n => {
      const m = { el: n.el, cls: 'nav', text: String(n.n), tip: { title: n.n + '. ' + (n.name || 'No accessible name'), kind: n.role, desc: n.name ? 'Accessible name: ' + n.name : 'This element has no accessible name.', detail: '' } };
      ms.push(m);
      ol.appendChild(row(m, '<b>' + n.n + '.</b><span>' + esc(n.name || '(no accessible name)') + '<small>' + esc(n.role) + '</small></span>'));
    });
    body.appendChild(ol);
    place(ms);
  }
})();
