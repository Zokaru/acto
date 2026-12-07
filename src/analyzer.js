/* Acto core analyzer. Runs in a browser DOM (web app) and in jsdom (CLI). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Acto = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // ---------- Catalog: code -> [type, label, description] ----------
  const CAT = {};
  const def = (type, rows) => rows.forEach(r => (CAT[r[0]] = [type, r[1], r[2]]));

  def('error', [
    ['alt_missing', 'Missing alternative text', 'Image has no alt attribute. Screen readers may read the file name. Add descriptive alt text, or alt="" if decorative.'],
    ['linked_alt_missing', 'Linked image missing alternative text', 'An image inside a link has no alt text, so the link has no accessible name.'],
    ['spacer_alt_missing', 'Spacer image missing alternative text', 'A tiny image has no alt attribute. Use alt="" for spacers.'],
    ['button_img_alt_missing', 'Image button missing alternative text', 'An <input type="image"> has no alt text, so the button has no name.'],
    ['area_alt_missing', 'Image map area missing alternative text', 'A clickable <area> has no alt text.'],
    ['map_alt_missing', 'Image map missing alternative text', 'An image used with a map has no alt text.'],
    ['longdesc_invalid', 'Invalid longdesc', 'The longdesc attribute is empty or points to a target that does not exist.'],
    ['label_missing', 'Missing form label', 'A form control has no label, so its purpose is not announced. Add a <label for>, aria-label or aria-labelledby.'],
    ['label_empty', 'Empty form label', 'A label is associated with a control but contains no text.'],
    ['label_multiple', 'Multiple form labels', 'A control has more than one label, which is inconsistently supported.'],
    ['aria_broken', 'Broken ARIA reference', 'An ARIA attribute references an id that does not exist on the page.'],
    ['aria_menu_broken', 'Broken ARIA menu', 'An element with role="menu" has no menuitem descendants.'],
    ['title_bad', 'Missing or uninformative page title', 'The <title> is missing, empty or generic. A good title identifies the page.'],
    ['lang_bad', 'Language missing or invalid', 'The <html> element has no valid lang attribute, so screen readers may use the wrong pronunciation.'],
    ['refresh', 'Page refreshes or redirects', 'A meta refresh tag reloads or redirects the page automatically, which disorients users.'],
    ['heading_empty', 'Empty heading', 'A heading has no text, which creates confusing navigation.'],
    ['button_empty', 'Empty button', 'A button has no text or accessible name.'],
    ['link_empty', 'Empty link', 'A link has no text or accessible name.'],
    ['skip_broken', 'Broken skip link', 'A link near the top of the page points to an id that does not exist.'],
    ['th_empty', 'Empty table header', 'A table header cell has no text.'],
    ['blink', 'Blinking content', 'The <blink> element creates content that flashes and cannot be stopped.'],
    ['marquee', 'Marquee', 'The <marquee> element creates moving text that is hard to read and cannot be paused.'],
    ['contrast_low', 'Very low contrast', 'Text contrast is below WCAG AA (4.5:1 normal, 3:1 large text).'],
    ['no_headings', 'No heading structure', 'The page has no headings, so users cannot navigate by section.'],
    ['heading_skipped', 'Skipped heading level', 'A heading level was skipped (for example h2 to h4).'],
    ['no_h1', 'Missing first level heading', 'The first heading on the page is not a level 1 heading.']
  ]);

  def('warning', [
    ['alt_suspicious', 'Suspicious alternative text', 'Alt text looks like a file name or a placeholder such as "image" or "photo".'],
    ['alt_redundant', 'Redundant alternative text', 'Alt text repeats adjacent link text or caption, so it is read twice.'],
    ['alt_nearby', 'A nearby image has the same alternative text', 'Adjacent images share the same alt text. One of them may be redundant.'],
    ['alt_long', 'Long alternative text', 'Alt text is over 100 characters. Consider a shorter alt plus a longer description.'],
    ['longdesc', 'Long description', 'The image has a longdesc attribute. Check that the target is useful. longdesc has weak support.'],
    ['img_title', 'Image with title', 'A title attribute on an image is not a reliable alternative text.'],
    ['label_orphan', 'Orphaned form label', 'A label is not associated with any form control.'],
    ['title_label', 'Unlabeled form control with title', 'The control is labeled only by a title attribute. Use a visible label.'],
    ['select_nolabel', 'Select missing label', 'A select menu has no label.'],
    ['fieldset_missing', 'Missing fieldset', 'A group of radio buttons or checkboxes is not wrapped in a fieldset.'],
    ['legend_missing', 'Fieldset missing legend', 'A fieldset has no legend describing the group.'],
    ['no_regions', 'No page regions', 'No landmarks (header, nav, main, footer, etc.) were found.'],
    ['heading_possible', 'Possible heading', 'Short bold text may be a heading that is not marked up as one.'],
    ['table_layout', 'Layout table', 'This table has no header cells and appears to be used for layout. Prefer CSS.'],
    ['caption_possible', 'Possible table caption', 'Text above this table may be a caption. Use <caption>.'],
    ['list_possible', 'Possible list', 'Text lines starting with bullets or numbers may be a list. Use ul/ol.'],
    ['link_same_broken', 'Broken same-page link', 'A link to an in-page anchor has no matching target.'],
    ['link_suspicious', 'Suspicious link text', 'Link text such as "click here" or "more" is meaningless out of context.'],
    ['link_redundant', 'Redundant link', 'Adjacent links go to the same URL, so it is announced twice.'],
    ['link_word', 'Link to Word document', 'Document links should say so and the file should be accessible.'],
    ['link_excel', 'Link to Excel spreadsheet', 'Spreadsheet links should say so and the file should be accessible.'],
    ['link_ppt', 'Link to PowerPoint document', 'Presentation links should say so and the file should be accessible.'],
    ['link_pdf', 'Link to PDF document', 'PDFs must be accessible (tagged, with reading order and alt text).'],
    ['link_doc', 'Link to document', 'Linked document. Check that it is accessible.'],
    ['media', 'Audio/Video', 'Link to audio or video. Provide captions or a transcript.'],
    ['html5_media', 'HTML5 video or audio', 'Ensure captions, transcripts, controls and no auto-play.'],
    ['youtube', 'YouTube video', 'Embedded video. Ensure accurate captions and an accessible player.'],
    ['flash', 'Flash', 'Flash content is obsolete and generally inaccessible.'],
    ['applet', 'Java applet', 'Java applets are obsolete and generally inaccessible.'],
    ['plugin', 'Plugin', 'Plugin content needs an accessible alternative.'],
    ['noscript', 'Noscript element', 'Check that the content for users without JavaScript is equivalent.'],
    ['event_device', 'Device dependent event handler', 'A mouse-only event handler has no keyboard equivalent.'],
    ['jump_menu', 'JavaScript jump menu', 'A select that navigates on change is hard to use with a keyboard.'],
    ['accesskey', 'Accesskey', 'Accesskeys can conflict with browser and assistive technology shortcuts.'],
    ['tabindex', 'Tabindex', 'A positive tabindex overrides the natural tab order and is error-prone.'],
    ['text_small', 'Very small text', 'Text smaller than 10px is difficult to read.'],
    ['text_justified', 'Justified text', 'Justified text creates uneven spacing that harms readability.'],
    ['text_underline', 'Underlined text', 'Underlined text that is not a link can be mistaken for one.'],
    ['title_redundant', 'Redundant title text', 'The title attribute repeats the element text and may be read twice.']
  ]);

  def('feature', [
    ['alt', 'Alternative text', 'Image has alternative text. Verify that it conveys the image purpose.'],
    ['alt_null', 'Null or empty alternative text', 'alt="" marks the image as decorative. Verify that it is.'],
    ['alt_null_spacer', 'Null or empty alternative text on spacer', 'Spacer image correctly has empty alt text.'],
    ['linked_alt', 'Linked image with alternative text', 'The alt text provides the link name. Verify that it describes the destination.'],
    ['button_img_alt', 'Image button with alternative text', 'Image button has alt text.'],
    ['map_alt', 'Image map with alternative text', 'Image map has alt text.'],
    ['area_alt', 'Image map area with alternative text', 'Map area has alt text.'],
    ['figure', 'Figure', 'A <figure> groups content with an optional caption.'],
    ['label', 'Form label', 'Form control has a label.'],
    ['fieldset', 'Fieldset', 'Fieldset groups related controls.'],
    ['skip_link', 'Skip link', 'A skip link lets keyboard users bypass repeated content.'],
    ['skip_target', 'Skip link target', 'Target of a skip link.'],
    ['lang', 'Language', 'Document language is declared.'],
    ['aria', 'ARIA', 'ARIA role or attributes are present. Verify they are used correctly.'],
    ['aria_label', 'ARIA label', 'aria-label provides an accessible name.'],
    ['aria_desc', 'ARIA description', 'aria-describedby provides additional description.'],
    ['aria_live', 'ARIA alert or live region', 'Dynamic content changes are announced.'],
    ['aria_menu', 'ARIA menu', 'ARIA menu widget. Check keyboard behavior.'],
    ['aria_button', 'ARIA button', 'role="button" used. Ensure it is focusable and keyboard operable.'],
    ['aria_expanded', 'ARIA expanded', 'aria-expanded exposes open/closed state.'],
    ['aria_popup', 'ARIA popup', 'aria-haspopup indicates a popup.'],
    ['aria_tabindex', 'ARIA tabindex', 'tabindex on an ARIA widget. Check focus management.'],
    ['aria_hidden', 'ARIA hidden', 'Content is hidden from assistive technology. Ensure it is not important.']
  ]);

  def('structure', [
    ['h1', 'Heading level 1', 'Heading level 1'], ['h2', 'Heading level 2', 'Heading level 2'],
    ['h3', 'Heading level 3', 'Heading level 3'], ['h4', 'Heading level 4', 'Heading level 4'],
    ['h5', 'Heading level 5', 'Heading level 5'], ['h6', 'Heading level 6', 'Heading level 6'],
    ['ol', 'Ordered list', 'Ordered list'], ['ul', 'Unordered list', 'Unordered list'],
    ['dl', 'Definition/description list', 'Definition list'],
    ['header', 'Header', 'Header landmark'], ['nav', 'Navigation', 'Navigation landmark'],
    ['search', 'Search', 'Search landmark'], ['main', 'Main content', 'Main landmark'],
    ['aside', 'Aside', 'Complementary landmark'], ['footer', 'Footer', 'Footer landmark'],
    ['region', 'Generic region', 'Labeled region'], ['table_data', 'Data table', 'Data table'],
    ['caption', 'Table caption', 'Table caption'], ['th', 'Table header cell', 'Table header cell'],
    ['th_col', 'Column header cell', 'Column header cell'], ['th_row', 'Row header cell', 'Row header cell'],
    ['iframe', 'Inline frame', 'Inline frame']
  ]);

  // ---------- Color helpers ----------
  const NAMED = { black: '#000', white: '#fff', red: '#f00', green: '#008000', blue: '#00f', gray: '#808080', grey: '#808080', silver: '#c0c0c0', yellow: '#ff0', orange: '#ffa500', purple: '#800080', navy: '#000080', teal: '#008080', maroon: '#800000', lime: '#0f0', aqua: '#0ff', fuchsia: '#f0f', olive: '#808000', lightgray: '#d3d3d3', lightgrey: '#d3d3d3', darkgray: '#a9a9a9', darkgrey: '#a9a9a9' };
  function oneColor(t) {
    t = t.toLowerCase();
    if (t === 'transparent') return { r: 0, g: 0, b: 0, a: 0 };
    if (NAMED[t]) t = NAMED[t];
    if (t[0] === '#') {
      let h = t.slice(1);
      if (h.length <= 4) h = h.split('').map(c => c + c).join('');
      if (h.length !== 6 && h.length !== 8) return null;
      return { r: parseInt(h.slice(0, 2), 16), g: parseInt(h.slice(2, 4), 16), b: parseInt(h.slice(4, 6), 16), a: h.length === 8 ? parseInt(h.slice(6), 16) / 255 : 1 };
    }
    const m = t.match(/^rgba?\(([^)]*)\)/);
    if (m) {
      const p = m[1].split(/[\s,\/]+/).filter(Boolean).map(parseFloat);
      let a = p.length > 3 ? p[3] : 1; if (a > 1) a /= 100;
      return { r: p[0], g: p[1], b: p[2], a };
    }
    return null;
  }
  function parseColor(s) {
    const m = s && String(s).match(/#[0-9a-f]{3,8}\b|rgba?\([^)]*\)|\b[a-z]+\b/gi);
    if (!m) return null;
    for (const t of m) { const c = oneColor(t); if (c) return c; }
    return null;
  }
  const blend = (f, b) => ({ r: f.r * f.a + b.r * (1 - f.a), g: f.g * f.a + b.g * (1 - f.a), b: f.b * f.a + b.b * (1 - f.a), a: 1 });
  const lin = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
  const lum = c => 0.2126 * lin(c.r) + 0.7152 * lin(c.g) + 0.0722 * lin(c.b);
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const CVD = {
    Protanopia: [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]],
    Deuteranopia: [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.01182, 0.04294, 0.968881]],
    Tritanopia: [[1.255528, -0.076749, -0.178779], [-0.078411, 0.930809, 0.147602], [0.004733, 0.691367, 0.3039]]
  };
  function sim(c, m) {
    const l = [lin(c.r), lin(c.g), lin(c.b)];
    const o = m.map(r => Math.min(1, Math.max(0, r[0] * l[0] + r[1] * l[1] + r[2] * l[2])));
    const g = v => 255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055);
    return { r: g(o[0]), g: g(o[1]), b: g(o[2]) };
  }
  const hex = c => '#' + [c.r, c.g, c.b].map(v => Math.round(v).toString(16).padStart(2, '0')).join('');

  // ---------- Misc helpers ----------
  function selector(el) {
    const parts = [];
    for (let e = el; e && e.nodeType === 1 && e.localName !== 'html'; e = e.parentElement) {
      let s = e.localName;
      if (e.id) { parts.unshift(s + '#' + e.id); break; }
      const sib = e.parentElement ? Array.from(e.parentElement.children).filter(x => x.localName === e.localName) : [];
      if (sib.length > 1) s += ':nth-of-type(' + (sib.indexOf(e) + 1) + ')';
      parts.unshift(s);
    }
    return parts.join(' > ') || 'html';
  }

  // ---------- Analyzer ----------
  function analyze(doc) {
    const win = doc.defaultView, root = doc.documentElement;
    const items = [], contrast = [];
    const add = (code, el, detail) => {
      const c = CAT[code];
      items.push({ id: items.length, code, type: c[0], label: c[1], desc: c[2], detail: detail || '', el: el || root, page: !el || el === root });
    };
    const q = (s, r) => Array.from((r || doc).querySelectorAll(s));
    const txt = el => (el.textContent || '').replace(/\s+/g, ' ').trim();
    const byId = id => doc.getElementById(id);
    const cs = el => win.getComputedStyle(el);
    const inh = (el, prop) => {
      for (let e = el; e && e.nodeType === 1; e = e.parentElement) {
        const v = cs(e).getPropertyValue(prop);
        if (v && v !== 'inherit' && v !== 'initial') return v;
      }
      return '';
    };
    const shownCache = new Map();
    const shown = el => {
      if (!el || el.nodeType !== 1) return true;
      if (shownCache.has(el)) return shownCache.get(el);
      const v = !el.hasAttribute('hidden') && cs(el).getPropertyValue('display') !== 'none' && shown(el.parentElement);
      shownCache.set(el, v);
      return v;
    };
    const labelsFor = el => {
      const out = el.id ? q('label').filter(l => l.getAttribute('for') === el.id) : [];
      const w = el.closest('label');
      if (w && !out.includes(w)) out.push(w);
      return out;
    };
    function contentName(el) {
      let s = '';
      el.childNodes.forEach(n => {
        if (n.nodeType === 3) s += n.nodeValue;
        else if (n.nodeType === 1) {
          const t = n.localName;
          if (/^(script|style)$/.test(t) || n.getAttribute('aria-hidden') === 'true') return;
          if (t === 'img') s += ' ' + (n.getAttribute('alt') || '');
          else if (t === 'svg') s += ' ' + (n.getAttribute('aria-label') || ((n.querySelector('title') || {}).textContent || ''));
          else s += ' ' + (n.getAttribute('aria-label') || contentName(n));
        }
      });
      return s.replace(/\s+/g, ' ').trim();
    }
    function name(el) {
      const lb = el.getAttribute('aria-labelledby');
      if (lb) {
        const t = lb.split(/\s+/).map(byId).filter(Boolean).map(txt).join(' ').trim();
        if (t) return t;
      }
      const al = (el.getAttribute('aria-label') || '').trim();
      if (al) return al;
      const tag = el.localName, type = (el.getAttribute('type') || '').toLowerCase();
      if (tag === 'img' || tag === 'area' || (tag === 'input' && type === 'image')) {
        const a = (el.getAttribute('alt') || '').trim(); if (a) return a;
      }
      if (tag === 'input' && /^(button|submit|reset)$/.test(type)) return el.getAttribute('value') || (type === 'submit' ? 'Submit' : type === 'reset' ? 'Reset' : '');
      if (/^(input|select|textarea)$/.test(tag)) {
        const l = labelsFor(el).map(txt).join(' ').trim(); if (l) return l;
      }
      return contentName(el) || (el.getAttribute('title') || el.getAttribute('placeholder') || '').trim();
    }

    // Images
    q('img').forEach(img => {
      const alt = img.getAttribute('alt'), a = img.closest('a[href]');
      const spacer = (img.hasAttribute('width') && +img.getAttribute('width') <= 3) || (img.hasAttribute('height') && +img.getAttribute('height') <= 3);
      const otherText = a ? contentName(a).replace(alt || '', '').trim() : '';
      if (/^(presentation|none)$/.test(img.getAttribute('role') || '')) return;
      if (img.hasAttribute('usemap') && alt === null) add('map_alt_missing', img);
      if (alt === null) {
        add(spacer ? 'spacer_alt_missing' : a && !otherText ? 'linked_alt_missing' : 'alt_missing', img, img.getAttribute('src') || '');
      } else if (!alt.trim()) {
        add(spacer ? 'alt_null_spacer' : 'alt_null', img);
      } else {
        add(img.hasAttribute('usemap') ? 'map_alt' : a && !otherText ? 'linked_alt' : 'alt', img, 'alt="' + alt + '"');
        if (/^(image|img|photo|picture|graphic|spacer|icon|logo)$|\.(jpe?g|png|gif|svg|webp)$|^(image|img|dsc|photo)[-_ ]?\d+/i.test(alt.trim())) add('alt_suspicious', img, 'alt="' + alt + '"');
        if (alt.length > 100) add('alt_long', img, alt.length + ' characters');
        const cap = img.closest('figure') && img.closest('figure').querySelector('figcaption');
        if ((a && otherText && otherText.toLowerCase() === alt.trim().toLowerCase()) || (cap && txt(cap).toLowerCase() === alt.trim().toLowerCase())) add('alt_redundant', img, 'alt="' + alt + '"');
        const nb = e => { const s = e && (e.localName === 'img' ? e : e.querySelector && e.children.length === 1 && e.firstElementChild.localName === 'img' ? e.firstElementChild : null); return s; };
        const host = a || img;
        [host.previousElementSibling, host.nextElementSibling].forEach(s => { const o = nb(s); if (o && o !== img && o.getAttribute('alt') === alt) add('alt_nearby', img, 'alt="' + alt + '"'); });
      }
      if (img.hasAttribute('title') && img.getAttribute('title').trim()) {
        add('img_title', img, 'title="' + img.getAttribute('title') + '"');
        if (alt && img.getAttribute('title').trim() === alt.trim()) add('title_redundant', img);
      }
      if (img.hasAttribute('longdesc')) {
        const l = img.getAttribute('longdesc').trim();
        if (!l || (l[0] === '#' && !byId(l.slice(1)))) add('longdesc_invalid', img, l); else add('longdesc', img, l);
      }
    });
    q('figure').forEach(f => add('figure', f));
    q('area').forEach(a => (a.getAttribute('alt') || '').trim() ? add('area_alt', a) : add('area_alt_missing', a));
    q('input[type="image"]').forEach(i => (i.getAttribute('alt') || '').trim() ? add('button_img_alt', i) : add('button_img_alt_missing', i));

    // Forms
    q('input,select,textarea').forEach(el => {
      const t = (el.getAttribute('type') || 'text').toLowerCase();
      if (el.localName === 'input' && /^(hidden|submit|reset|button|image)$/.test(t)) return;
      const labels = labelsFor(el), aria = el.getAttribute('aria-label') || el.getAttribute('aria-labelledby');
      if (labels.length > 1) add('label_multiple', el);
      if (labels.length && labels.every(l => !txt(l)) && !aria) add('label_empty', el);
      else if (!labels.length && !aria) {
        if ((el.getAttribute('title') || '').trim()) add('title_label', el);
        else add(el.localName === 'select' ? 'select_nolabel' : 'label_missing', el);
      } else add('label', el);
      if (el.localName === 'select' && el.hasAttribute('onchange')) add('jump_menu', el);
    });
    q('label').forEach(l => {
      const f = l.getAttribute('for');
      const ok = f ? byId(f) && /^(input|select|textarea|button|meter|output|progress)$/.test(byId(f).localName) : l.querySelector('input,select,textarea,button');
      if (!ok) add('label_orphan', l, f ? 'for="' + f + '"' : '');
    });
    const groups = {};
    q('input[type="radio"],input[type="checkbox"]').forEach(i => {
      const k = (i.form ? q('form').indexOf(i.form) : -1) + ':' + i.type + ':' + i.name;
      (groups[k] = groups[k] || []).push(i);
    });
    Object.values(groups).forEach(g => { if (g.length > 1 && g[0].name && !g[0].closest('fieldset,[role="group"],[role="radiogroup"]')) add('fieldset_missing', g[0], g.length + ' related controls'); });
    q('fieldset').forEach(f => f.querySelector('legend') ? add('fieldset', f) : add('legend_missing', f));

    // Page level
    const title = (doc.title || '').trim();
    if (!title || /^(untitled( document)?|home|index|page|document|new page|welcome)$/i.test(title)) add('title_bad', root, title ? '"' + title + '"' : 'no title');
    const lang = (root.getAttribute('lang') || root.getAttribute('xml:lang') || '').trim();
    if (!/^[a-z]{2,3}(-[a-z0-9]{2,8})*$/i.test(lang)) add('lang_bad', root, lang ? 'lang="' + lang + '"' : 'no lang attribute'); else add('lang', root, 'lang="' + lang + '"');
    q('meta[http-equiv]').filter(m => /refresh/i.test(m.getAttribute('http-equiv'))).forEach(m => add('refresh', root, m.getAttribute('content')));

    // Headings
    const heads = q('h1,h2,h3,h4,h5,h6,[role="heading"]');
    let prev = 0, first = true;
    heads.forEach(h => {
      const lvl = /^h[1-6]$/.test(h.localName) ? +h.localName[1] : +h.getAttribute('aria-level') || 2;
      if (!name(h)) add('heading_empty', h);
      else {
        add('h' + lvl, h, txt(h).slice(0, 80));
        if (first && lvl !== 1) add('no_h1', h, 'first heading is h' + lvl);
        if (prev && lvl > prev + 1) add('heading_skipped', h, 'h' + prev + ' to h' + lvl);
        prev = lvl; first = false;
      }
    });
    if (!heads.length) add('no_headings', root);
    q('p,div').forEach(p => {
      const c = p.children[0], t = txt(p);
      if (p.children.length === 1 && /^(strong|b)$/.test(c.localName) && txt(c) === t && t.length > 0 && t.length < 80 && !/[.!?]$/.test(t)) add('heading_possible', p, t);
    });

    // Buttons & links
    q('button,[role="button"],input[type="button"],input[type="submit"],input[type="reset"]').forEach(b => { if (!name(b)) add('button_empty', b); });
    const links = q('a[href]');
    links.forEach((a, i) => {
      const href = a.getAttribute('href').trim(), t = txt(a), n = name(a);
      if (!n) add('link_empty', a, href);
      if (href.length > 1 && href[0] === '#' && !/^#[!\/]/.test(href)) {
        let id = href.slice(1); try { id = decodeURIComponent(id); } catch (e) { /* keep */ }
        const tgt = byId(id) || doc.getElementsByName(id)[0];
        if (!tgt) add(i < 5 ? 'skip_broken' : 'link_same_broken', a, href);
        else if (i < 5) { add('skip_link', a, href); add('skip_target', tgt, '#' + id); }
      }
      if (/^(click here|here|more|read more|learn more|link|click|this|more info|details|continue)\.?$/i.test(t)) add('link_suspicious', a, '"' + t + '"');
      const p = links[i - 1];
      if (p && p.getAttribute('href') === a.getAttribute('href') && p.parentElement === a.parentElement) add('link_redundant', a, href);
      const ext = (href.split(/[?#]/)[0].match(/\.([a-z0-9]+)$/i) || [])[1];
      const map = { doc: 'link_word', docx: 'link_word', xls: 'link_excel', xlsx: 'link_excel', csv: 'link_excel', ppt: 'link_ppt', pptx: 'link_ppt', pdf: 'link_pdf', rtf: 'link_doc', odt: 'link_doc', ods: 'link_doc', odp: 'link_doc', txt: 'link_doc', mp3: 'media', mp4: 'media', wav: 'media', avi: 'media', mov: 'media', wmv: 'media', mpg: 'media', mpeg: 'media', ogg: 'media', m4a: 'media', webm: 'media' };
      if (ext && map[ext.toLowerCase()]) add(map[ext.toLowerCase()], a, href);
      if ((a.getAttribute('title') || '').trim() && a.getAttribute('title').trim() === t) add('title_redundant', a);
    });

    // Tables
    q('table').forEach(t => {
      const ths = q('th', t), cap = t.querySelector('caption'), role = t.getAttribute('role');
      if (/^(presentation|none)$/.test(role || '') || (!ths.length && !cap && !t.querySelector('[headers],[scope]'))) { add('table_layout', t); return; }
      add('table_data', t);
      if (cap) add('caption', cap, txt(cap));
      else {
        const p = t.previousElementSibling;
        if (p && /^(p|strong|b|h[1-6]|div|span)$/.test(p.localName) && txt(p) && txt(p).length < 100) add('caption_possible', t, txt(p));
      }
      const firstRow = t.rows && t.rows[0];
      ths.forEach(th => {
        if (!txt(th) && !th.querySelector('img[alt]:not([alt=""])')) { add('th_empty', th); return; }
        const sc = th.getAttribute('scope');
        const code = sc === 'row' || sc === 'rowgroup' ? 'th_row' : sc === 'col' || sc === 'colgroup' ? 'th_col' : th.closest('thead') || th.parentElement === firstRow ? 'th_col' : th.parentElement && th === th.parentElement.cells[0] ? 'th_row' : 'th';
        add(code, th, txt(th).slice(0, 60));
      });
    });

    // Lists
    q('ol,ul,dl').forEach(l => { if (!/^(presentation|none)$/.test(l.getAttribute('role') || '')) add(l.localName, l, q(':scope > li, :scope > dt', l).length + ' items'); });
    q('p,div').forEach(p => {
      if (p.querySelector('p,div,ul,ol,li')) return;
      const lines = (p.innerHTML || '').split(/<br\s*\/?>/i).map(s => s.replace(/<[^>]*>/g, '').trim());
      if (lines.length > 1 && lines.filter(l => /^([-•*–·]|\d+[.)])\s*\S/.test(l)).length >= 2) add('list_possible', p);
    });

    // Landmarks
    const LM = [['header', 'header,[role="banner"]'], ['nav', 'nav,[role="navigation"]'], ['search', 'search,[role="search"]'], ['main', 'main,[role="main"]'], ['aside', 'aside,[role="complementary"]'], ['footer', 'footer,[role="contentinfo"]'], ['region', 'section[aria-label],section[aria-labelledby],[role="region"]']];
    let lmCount = 0;
    LM.forEach(([code, sel]) => q(sel).forEach(el => { lmCount++; add(code, el, el.getAttribute('aria-label') || ''); }));
    if (!lmCount) add('no_regions', root);
    q('iframe').forEach(f => {
      add('iframe', f, f.getAttribute('title') || f.getAttribute('src') || '');
      if (/youtube(-nocookie)?\.com|youtu\.be/i.test(f.getAttribute('src') || '')) add('youtube', f, f.getAttribute('src'));
    });

    // Obsolete & media
    q('blink').forEach(e => add('blink', e));
    q('marquee').forEach(e => add('marquee', e));
    q('audio,video').forEach(e => add('html5_media', e, e.localName));
    q('object,embed').forEach(e => add(/flash|\.swf/i.test((e.getAttribute('type') || '') + (e.getAttribute('data') || '') + (e.getAttribute('src') || '')) ? 'flash' : 'plugin', e));
    q('applet').forEach(e => add('applet', e));
    q('noscript').forEach(e => add('noscript', e));

    // Global attribute pass
    const LMROLE = /^(banner|navigation|main|complementary|contentinfo|search|region|heading|presentation|none|link|img|list|listitem|form|table)$/;
    const pairs = { onmouseover: 'onfocus', onmouseout: 'onblur', onmousedown: 'onkeydown', onmouseup: 'onkeyup' };
    q('*').forEach(el => {
      const role = el.getAttribute('role'), aria = Array.from(el.attributes).map(a => a.name).filter(n => /^aria-/.test(n));
      let spec = false;
      const sp = (c, d) => { spec = true; add(c, el, d); };
      if (el.hasAttribute('aria-label')) sp('aria_label', el.getAttribute('aria-label'));
      if (el.hasAttribute('aria-describedby')) sp('aria_desc', '#' + el.getAttribute('aria-describedby'));
      if (el.hasAttribute('aria-live') || /^(alert|status|log)$/.test(role || '')) sp('aria_live', role || 'aria-live=' + el.getAttribute('aria-live'));
      if (/^(menu|menubar)$/.test(role || '')) { sp('aria_menu', 'role=' + role); if (!q('[role^="menuitem"]', el).length) add('aria_menu_broken', el); }
      if (role === 'button') sp('aria_button');
      if (el.hasAttribute('aria-expanded')) sp('aria_expanded', 'aria-expanded=' + el.getAttribute('aria-expanded'));
      if (el.hasAttribute('aria-haspopup')) sp('aria_popup', 'aria-haspopup=' + el.getAttribute('aria-haspopup'));
      if (el.getAttribute('aria-hidden') === 'true') sp('aria_hidden');
      if (role && el.hasAttribute('tabindex')) sp('aria_tabindex', 'tabindex=' + el.getAttribute('tabindex'));
      if (!spec && (aria.length || (role && !LMROLE.test(role)))) add('aria', el, [role && 'role=' + role].concat(aria).filter(Boolean).join(', '));
      ['aria-labelledby', 'aria-describedby', 'aria-controls', 'aria-owns', 'aria-activedescendant'].forEach(a => {
        if (!el.hasAttribute(a)) return;
        const missing = el.getAttribute(a).split(/\s+/).filter(Boolean).filter(id => !byId(id));
        if (missing.length) add('aria_broken', el, a + ' -> #' + missing.join(', #'));
      });
      if (el.hasAttribute('tabindex') && +el.getAttribute('tabindex') > 0) add('tabindex', el, 'tabindex=' + el.getAttribute('tabindex'));
      if (el.hasAttribute('accesskey')) add('accesskey', el, 'accesskey="' + el.getAttribute('accesskey') + '"');
      Object.keys(pairs).forEach(h => { if (el.hasAttribute(h) && !el.hasAttribute(pairs[h])) add('event_device', el, h + ' without ' + pairs[h]); });
      if (el.hasAttribute('ondblclick')) add('event_device', el, 'ondblclick');
      if (el.hasAttribute('onclick') && !/^(a|button|input|select|textarea|summary|label|area)$/.test(el.localName) && !role && !el.hasAttribute('tabindex')) add('event_device', el, 'onclick on a non-interactive <' + el.localName + '>');
    });

    // Text: small, justified, underlined, contrast
    const textEls = [];
    q('body *').forEach(el => {
      if (/^(script|style|noscript|template|option|svg|title)$/.test(el.localName)) return;
      if (Array.from(el.childNodes).some(n => n.nodeType === 3 && n.nodeValue.trim()) && shown(el)) textEls.push(el);
    });
    const fontPx = el => {
      const v = inh(el, 'font-size'), n = parseFloat(v);
      if (!n) return 16;
      return /pt/.test(v) ? n * 4 / 3 : /r?em$/.test(v) ? n * 16 : /%$/.test(v) ? n * 0.16 : n;
    };
    const bold = el => { const w = inh(el, 'font-weight'); return w === 'bold' || w === 'bolder' || parseInt(w) >= 700; };
    function bgOf(el) {
      const layers = [];
      for (let e = el; e && e.nodeType === 1; e = e.parentElement) {
        const s = cs(e);
        if (/url\(|gradient/.test(s.getPropertyValue('background-image') || '')) return null;
        const c = parseColor(s.getPropertyValue('background-color') || s.getPropertyValue('background'));
        if (c && c.a > 0) { layers.push(c); if (c.a >= 1) break; }
      }
      let base = { r: 255, g: 255, b: 255, a: 1 };
      for (let i = layers.length - 1; i >= 0; i--) base = blend(layers[i], base);
      return base;
    }
    textEls.forEach(el => {
      const size = fontPx(el);
      if (size < 10) add('text_small', el, size.toFixed(1) + 'px');
      if (/^(p|div|li|td|blockquote|section|article)$/.test(el.localName) && inh(el, 'text-align') === 'justify') add('text_justified', el);
      const deco = inh(el, 'text-decoration') + ' ' + inh(el, 'text-decoration-line');
      if ((el.localName === 'u' || /underline/.test(deco)) && !el.closest('a')) add('text_underline', el, txt(el).slice(0, 40));
      if ((el.getAttribute('title') || '').trim() && el.getAttribute('title').trim() === txt(el) && !/^(a|img)$/.test(el.localName)) add('title_redundant', el);

      const bg = bgOf(el); if (!bg) return;
      const fg0 = parseColor(inh(el, 'color')) || { r: 0, g: 0, b: 0, a: 1 };
      const fg = blend(fg0, bg), r = ratio(fg, bg);
      const large = size >= 24 || (size >= 18.66 && bold(el));
      const aaMin = large ? 3 : 4.5, aaaMin = large ? 4.5 : 7;
      const aa = r >= aaMin, aaa = r >= aaaMin, cb = [];
      if (aa) Object.keys(CVD).forEach(k => { const r2 = ratio(sim(fg, CVD[k]), sim(bg, CVD[k])); if (r2 < aaMin) cb.push(k + ' ' + r2.toFixed(2) + ':1'); });
      if (!aa) add('contrast_low', el, r.toFixed(2) + ':1 (needs ' + aaMin + ':1)');
      if (!aa || !aaa || cb.length) {
        if (contrast.length < 500) contrast.push({ id: contrast.length, el, fg: hex(fg), bg: hex(bg), ratio: r, large, aa, aaa, cb, aaMin, aaaMin, type: !aa ? 'error' : 'warning', sample: txt(el).slice(0, 60) });
      }
    });

    // Navigation order
    const sel = 'a[href],button,input:not([type="hidden"]),select,textarea,summary,[tabindex],[contenteditable="true"],[role="button"],[role="link"],[role="tab"],[role="menuitem"],[role="checkbox"],[role="switch"]';
    const nav = q(sel).map((el, i) => ({ el, i })).filter(({ el }) => !el.disabled && !(el.hasAttribute('tabindex') && +el.getAttribute('tabindex') < 0) && shown(el));
    nav.sort((a, b) => { const ta = +a.el.getAttribute('tabindex') || 0, tb = +b.el.getAttribute('tabindex') || 0; return (ta > 0 ? ta : 1e9) - (tb > 0 ? tb : 1e9) || a.i - b.i; });
    const navigation = nav.map(({ el }, n) => ({ n: n + 1, el, role: el.getAttribute('role') || (el.localName === 'input' ? 'input ' + (el.getAttribute('type') || 'text') : el.localName), name: name(el) }));

    return { items, contrast, navigation };
  }

  // ---------- Structure tree ----------
  const hLevel = n => (n.item && /^h[1-6]$/.test(n.item.code) ? +n.item.code[1] : 0);
  const LMCODES = /^(header|nav|search|main|aside|footer|region)$/;
  function buildTree(items) {
    const st = items.filter(i => i.type === 'structure' && !i.page).sort((a, b) => (a.el === b.el ? 0 : a.el.compareDocumentPosition(b.el) & 4 ? -1 : 1));
    const rootN = { children: [] }, stack = [rootN];
    st.forEach(it => {
      const n = { item: it, children: [] };
      while (stack.length > 1 && !(stack[stack.length - 1].item.el !== it.el && stack[stack.length - 1].item.el.contains(it.el))) stack.pop();
      stack[stack.length - 1].children.push(n);
      stack.push(n);
    });
    (function outline(n) {
      n.children.forEach(outline);
      const out = [], hs = [];
      n.children.forEach(c => {
        const lvl = hLevel(c);
        if (lvl) { while (hs.length && hs[hs.length - 1].lvl >= lvl) hs.pop(); (hs.length ? hs[hs.length - 1].n.children : out).push(c); hs.push({ lvl, n: c }); }
        else if (LMCODES.test(c.item.code)) { out.push(c); hs.length = 0; }
        else (hs.length ? hs[hs.length - 1].n.children : out).push(c);
      });
      n.children = out;
    })(rootN);
    return rootN.children;
  }

  return { analyze, buildTree, selector, CAT };
});
