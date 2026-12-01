/* Nova avatar renderer — shared by Nova.dc.html and Bratara.dc.html.
   window.EPSNova(h, { kind, state, size, visor, still, flip, uid }) -> <svg> */
(function () {
  function EPSNova(h, p) {
    var kind = p.kind || 'astronaut', st = p.state || 'idle', size = p.size || 28;
    var visor = p.visor || 'var(--lvl-1)', still = !!p.still, acc = 'var(--accent)';
    var A = function (a) { return still ? undefined : a; };
    var parts = [];
    var orbit = function (cx, cy, r, rad, dur) {
      return h('g', { key: 'orbit', style: { transformOrigin: cx + 'px ' + cy + 'px', animation: A('eps-spin ' + dur + 's linear infinite') } },
        [0, 1, 2].map(function (i) { var a = (i * 2 * Math.PI) / 3 - Math.PI / 2; return h('circle', { key: i, cx: cx + rad * Math.cos(a), cy: cy + rad * Math.sin(a), r: r, style: { fill: acc } }); }));
    };
    var sparkles = function (pts, colA, colB) {
      return pts.map(function (pt, i) {
        var x = pt[0], y = pt[1];
        return h('rect', { key: 's' + i, x: x - 2.2, y: y - 2.2, width: 4.4, height: 4.4, transform: 'rotate(45 ' + x + ' ' + y + ')', style: { fill: i % 2 ? colB : colA, transformOrigin: x + 'px ' + y + 'px', animation: A('eps-pop 1.3s ease-out ' + i * 0.18 + 's infinite') } });
      });
    };
    if (kind === 'astronaut') {
      var skin = '#F6F5FA', shade = '#CFCBDD', suit = '#E7E4F0', dark = '#15111F';
      var arm = function (k, d, hx, hy, extra) {
        return h('g', { key: k, style: extra },
          h('path', { d: d, stroke: suit, strokeWidth: 6.5, strokeLinecap: 'round', fill: 'none' }),
          h('circle', { cx: hx, cy: hy, r: 3.8, fill: skin, stroke: shade, strokeWidth: 1.2 }));
      };
      var body = [];
      if (st === 'celebrating') body.push(arm('al', 'M19 53 L10 41', 9.5, 40), arm('ar', 'M45 53 L54 41', 54.5, 40));
      if (st === 'pointing') body.push(arm('ap', 'M45 54 L58 45', 59, 44.5, { transformOrigin: '45px 54px', animation: A('eps-wave 1.4s ease-in-out infinite') }));
      body.push(h('rect', { key: 'b', x: 14, y: 47, width: 36, height: 22, rx: 11, fill: suit }));
      body.push(h('rect', { key: 'bd', x: 28, y: 53, width: 8, height: 6, rx: 2, style: { fill: acc } }));
      body.push(h('circle', { key: 'e1', cx: 11.5, cy: 29, r: 4, fill: shade }), h('circle', { key: 'e2', cx: 52.5, cy: 29, r: 4, fill: shade }));
      body.push(h('line', { key: 'an', x1: 32, y1: 8, x2: 32, y2: 3.6, stroke: shade, strokeWidth: 2, strokeLinecap: 'round' }));
      body.push(h('circle', { key: 'at', cx: 32, cy: 3, r: 2.7, style: { fill: acc } }));
      body.push(h('circle', { key: 'hm', cx: 32, cy: 28, r: 20.5, fill: skin, stroke: shade, strokeWidth: 1.4 }));
      body.push(h('rect', { key: 'v', x: 16, y: 18, width: 32, height: 21, rx: 10.5, fill: dark }));
      body.push(h('rect', { key: 'vt', x: 16, y: 18, width: 32, height: 21, rx: 10.5, style: { fill: visor }, opacity: 0.26 }));
      body.push(h('path', { key: 'rf', d: 'M21.5 25 Q23 20.9 29 20.6', fill: 'none', strokeWidth: 2.4, strokeLinecap: 'round', style: { stroke: visor } }));
      var ey = st === 'thinking' ? 27.5 : 29.5, ex = st === 'thinking' ? 1.5 : 0;
      if (st === 'celebrating') {
        body.push(h('path', { key: 'el', d: 'M25 31 Q27.3 27.6 29.6 31', stroke: '#fff', strokeWidth: 1.8, fill: 'none', strokeLinecap: 'round' }));
        body.push(h('path', { key: 'er', d: 'M34.4 31 Q36.7 27.6 39 31', stroke: '#fff', strokeWidth: 1.8, fill: 'none', strokeLinecap: 'round' }));
      } else {
        body.push(h('circle', { key: 'el', cx: 27.3 + ex, cy: ey, r: 2.2, fill: '#fff' }), h('circle', { key: 'er', cx: 36.7 + ex, cy: ey, r: 2.2, fill: '#fff' }));
      }
      body.push(h('path', { key: 'm', d: st === 'celebrating' ? 'M28.5 33.6 Q32 37.6 35.5 33.6' : 'M29.4 34.2 Q32 36.2 34.6 34.2', stroke: '#fff', strokeWidth: 1.5, fill: 'none', strokeLinecap: 'round' }));
      parts.push(h('g', { key: 'fl', style: { animation: A(st === 'idle' ? 'eps-float 3.2s ease-in-out infinite' : undefined) } }, body));
      if (st === 'listening') {
        [['M57.5 22 Q61.5 29 57.5 36', 0], ['M6.5 22 Q2.5 29 6.5 36', 0.4]].forEach(function (a, i) { parts.push(h('path', { key: 'l' + i, d: a[0], fill: 'none', strokeWidth: 2, strokeLinecap: 'round', style: { stroke: acc, animation: A('eps-shimmer 1s ease-in-out ' + a[1] + 's infinite') } })); });
      }
      if (st === 'thinking') parts.push(orbit(32, 28, 2.8, 27, 2.2));
      if (st === 'celebrating') parts = parts.concat(sparkles([[5, 12], [59, 9], [3, 54], [61, 56]], acc, visor));
    } else {
      var gid = p.uid || 'nvg';
      parts.push(h('defs', { key: 'd' }, h('radialGradient', { id: gid, cx: '40%', cy: '36%', r: '64%' },
        h('stop', { offset: '0%', style: { stopColor: '#fff' } }),
        h('stop', { offset: '42%', style: { stopColor: acc } }),
        h('stop', { offset: '100%', style: { stopColor: acc, stopOpacity: 0.35 } }))));
      parts.push(h('circle', { key: 'halo', cx: 32, cy: 32, r: 23, style: { fill: acc }, opacity: 0.16 }));
      if (st === 'listening') [0, 0.8].forEach(function (dl, i) { parts.push(h('circle', { key: 'p' + i, cx: 32, cy: 32, r: 16, fill: 'none', strokeWidth: 1.6, style: { stroke: acc, transformOrigin: '32px 32px', animation: A('eps-pulse 1.6s ease-out ' + dl + 's infinite') } })); });
      if (st === 'pointing') parts.push(h('path', { key: 'tail', d: 'M45 25 L59 32 L45 39 Z', style: { fill: acc } }));
      parts.push(h('circle', { key: 'core', cx: 32, cy: 32, r: 16, fill: 'url(#' + gid + ')', stroke: acc, strokeOpacity: 0.6, strokeWidth: 1, style: { animation: A(st === 'idle' ? 'eps-float 3s ease-in-out infinite' : undefined) } }));
      if (st === 'thinking') parts.push(orbit(32, 32, 2.8, 25, 1.8));
      if (st === 'celebrating') parts = parts.concat(sparkles([[8, 14], [56, 12], [6, 50], [58, 52]], acc, '#fff'));
    }
    return h('svg', { viewBox: '0 0 64 64', width: size, height: size, 'aria-hidden': true, style: { display: 'block', overflow: 'visible', transform: p.flip ? 'scaleX(-1)' : undefined } }, parts);
  }
  var PAL = {
    nibiru: { '--accent': '#FFA0D1', '--lvl-1': '#FFFFFF', '--lvl-2': '#ADE2FF', '--lvl-3': '#FFA0D1', '--lvl-4': '#F4C85D' },
    beach: { '--accent': '#00FF00', '--lvl-1': '#FFFFFF', '--lvl-2': 'rgba(0,255,0,.45)', '--lvl-3': '#00FF00', '--lvl-4': '#FF6A60' },
    platform: { '--accent': '#5E5E5E', '--lvl-1': '#D4D4D2', '--lvl-2': '#A3A3A1', '--lvl-3': '#6B6B69', '--lvl-4': '#0A0A0A' }
  };
  var kebab = function (k) { return k.replace(/[A-Z]/g, function (m) { return '-' + m.toLowerCase(); }); };
  function ser(el, pal) {
    if (el == null || el === false) return '';
    if (Array.isArray(el)) return el.map(function (c) { return ser(c, pal); }).join('');
    if (typeof el !== 'object') return String(el);
    var p = el.props || {}, out = '<' + el.type;
    if (el.type === 'svg') out += ' xmlns="http://www.w3.org/2000/svg"';
    Object.keys(p).forEach(function (k) {
      if (k === 'children' || k === 'key' || p[k] == null || p[k] === false) return;
      var v = p[k];
      if (k === 'style') { v = Object.keys(v).filter(function (s) { return v[s] != null && s !== 'animation' && s !== 'transformOrigin'; }).map(function (s) { return kebab(s) + ':' + v[s]; }).join(';'); if (!v) return; }
      var name = k === 'className' ? 'class' : (k === 'viewBox' ? 'viewBox' : kebab(k));
      out += ' ' + name + '="' + String(v).replace(/"/g, "'") + '"';
    });
    out += '>' + ser(p.children, pal) + '</' + el.type + '>';
    return out;
  }
  EPSNova.img = function (h, props, theme) {
    var pal = PAL[theme] || PAL.nibiru;
    var str = ser(EPSNova(function (t, pr) { var kids = Array.prototype.slice.call(arguments, 2); return { type: t, props: Object.assign({}, pr, { children: kids.length === 1 ? kids[0] : kids }) }; }, Object.assign({}, props, { still: true })), pal);
    str = str.replace(/var\((--[a-z0-9-]+)\)/g, function (m, n) { return pal[n] || '#fff'; });
    return h('img', { src: 'data:image/svg+xml,' + encodeURIComponent(str), width: props.size || 28, height: props.size || 28, alt: '', style: { display: 'block', overflow: 'visible' } });
  };
  window.EPSNova = EPSNova;
})();
