    // فك ضغط LZMA (الصيغة القديمة .lzma): يكفي لملف التقارير، وأصغر من gzip بالنصف
    function unlzma(u, pos, size) {
      var d = u[pos], lc = d % 9, r0 = (d / 9) | 0, lp = r0 % 5, pb = (r0 / 5) | 0, p = pos + 13, out = new Uint8Array(size), o = 0;
      var P = function (n) { var a = new Uint16Array(n); a.fill(1024); return a; }, rng = -1 >>> 0, code = 0, i; p++; for (i = 0; i < 4; i++) code = (code * 256 + u[p++]) >>> 0;
      var bit = function (a, x) { var v = a[x], b = (rng >>> 11) * v; if (code < b) { rng = b; a[x] = v + ((2048 - v) >> 5); v = 0; } else { rng -= b; code -= b; a[x] = v - (v >> 5); v = 1; } if (rng < 16777216) { rng = (rng << 8) >>> 0; code = ((code << 8) | u[p++]) >>> 0; } return v; };
      var tree = function (a, off, n) { var m = 1; for (var j = 0; j < n; j++) m = (m << 1) | bit(a, off + m); return m - (1 << n); }, rtree = function (a, off, n) { var m = 1, s = 0; for (var j = 0; j < n; j++) { var b = bit(a, off + m); m = (m << 1) | b; s |= b << j; } return s; };
      var direct = function (n) { var v = 0; while (n--) { rng >>>= 1; var b = code >= rng ? 1 : 0; if (b) code -= rng; v = (v * 2 + b); if (rng < 16777216) { rng = (rng << 8) >>> 0; code = ((code << 8) | u[p++]) >>> 0; } } return v; };
      var lenc = function () { return { c: P(2), l: P(128), m: P(128), h: P(256) }; }, lend = function (L, ps) { return !bit(L.c, 0) ? tree(L.l, ps << 3, 3) : !bit(L.c, 1) ? 8 + tree(L.m, ps << 3, 3) : 16 + tree(L.h, 0, 8); };
      var M = P(192), R = P(12), R0 = P(12), R1 = P(12), R2 = P(12), RL = P(192), LIT = P(768 << (lc + lp)), SL = P(256), SP = P(128), AL = P(16), L1 = lenc(), L2 = lenc(), st = 0, a = 0, b1 = 0, c1 = 0, e = 0, len, t, pm = (1 << pb) - 1, lm = (1 << lp) - 1;
      while (o < size) {
        var ps = o & pm;
        if (!bit(M, (st << 4) + ps)) {
          var pv = o ? out[o - 1] : 0, base = 768 * (((o & lm) << lc) + (pv >> (8 - lc))), m = 1;
          if (st >= 7) { var mb = out[o - a - 1]; do { var x = (mb >> 7) & 1; mb = (mb << 1) & 255; var y = bit(LIT, base + ((1 + x) << 8) + m); m = (m << 1) | y; if (x !== y) break; } while (m < 256); }
          while (m < 256) m = (m << 1) | bit(LIT, base + m);
          out[o++] = m & 255; st = st < 4 ? 0 : st < 10 ? st - 3 : st - 6; continue;
        }
        if (bit(R, st)) {
          if (!bit(R0, st)) { if (!bit(RL, (st << 4) + ps)) { st = st < 7 ? 9 : 11; out[o] = out[o - a - 1]; o++; continue; } }
          else { if (!bit(R1, st)) t = b1; else { if (!bit(R2, st)) t = c1; else { t = e; e = c1; } c1 = b1; } b1 = a; a = t; }
          len = lend(L2, ps); st = st < 7 ? 8 : 11;
        } else {
          e = c1; c1 = b1; b1 = a; len = lend(L1, ps); st = st < 7 ? 7 : 10;
          var sl = tree(SL, Math.min(len, 3) << 6, 6); if (sl < 4) a = sl; else { var nb = (sl >> 1) - 1; a = (2 | (sl & 1)) * Math.pow(2, nb); if (sl < 14) a += rtree(SP, a - sl, nb); else { a += direct(nb - 4) * 16; a += rtree(AL, 0, 4); } }
          if (a === 4294967295) break;
        }
        for (len += 2; len && o < size; len--) { out[o] = out[o - a - 1]; o++; }
      }
      return out;
    }
    /* ================= قسم «تقارير الدخل»: يفتح ملفات Excel كاملة داخل المنظومة =================
     * الملفات وأرقام أودو مضغوطة في سجلات نظام بالخادم («__inc1»…)، لا في ملفات الموقع. الشكل: RKI1 · الطول · crc32 · LZMA.
     * النص بعد الفك: ترويسة JSON ثم أجزاء ملفات xlsx كما هي، فيُعاد بناء الملف الأصلي عند التنزيل، ويُرسم نفسه عند الفتح. */
    var INC_MEMO = null, INC_CRC = null;
    function incCrc(u) { if (!INC_CRC) { INC_CRC = []; for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 3988292384 ^ (c >>> 1) : c >>> 1; INC_CRC[n] = c >>> 0; } } var r = -1; for (var i = 0; i < u.length; i++) r = INC_CRC[(r ^ u[i]) & 255] ^ (r >>> 8); return (r ^ -1) >>> 0; }
    function incDecode(u) {
      if (String.fromCharCode(u[0], u[1], u[2], u[3]) !== 'RKI1') throw new Error('هذا ليس ملف تقارير المنظومة');
      var v = new DataView(u.buffer, u.byteOffset), o = unlzma(u, 12, v.getUint32(4, true)); if (incCrc(o) !== v.getUint32(8, true)) throw new Error('ملف التقارير ناقص أو تالف');
      var t = new TextDecoder().decode(o), i = t.indexOf('\u0002'), h = JSON.parse(t.slice(0, i)), L = t.slice(i + 1).split('\u0001'), n = 0; h.parts = {};
      h.t.forEach(function (x) { x[1].forEach(function (f) { (h.parts[f] = h.parts[f] || {})[x[0]] = L[n++]; }); }); return h;
    }
    // ملف التقارير من سجلات الخادم، أو null إن لم يُرفع أو نقص جزء منه
    function incPack() {
      var S0 = F.sysRec || {}, r = (S0.__inc1 || {}).def; if (!r || !r.d) return null; if (INC_MEMO && INC_MEMO.s === S0) return INC_MEMO.o;
      var s = '', o = null, i, x; for (i = 1; i <= r.n; i++) { x = (S0['__inc' + i] || {}).def; if (!x || !x.d || x.k !== r.k) { s = ''; break; } s += x.d; }
      if (INC_MEMO && INC_MEMO.t === s) { INC_MEMO.s = S0; return INC_MEMO.o; }
      if (s) try { o = incDecode(b64u8(s)); } catch (e) { if (window.console) console.error(e); }
      INC_MEMO = { s: S0, t: s, o: o }; return o;
    }
    function incImport(file, step) {
      return file.arrayBuffer().then(function (b) {
        var u = new Uint8Array(b), h = incDecode(u), s = '', i; for (i = 0; i < u.length; i += 3072) s += btoa(String.fromCharCode.apply(null, u.subarray(i, i + 3072)));
        var n = Math.ceil(s.length / 39000), k = incCrc(u).toString(36), c = Promise.resolve(); step(0, n);
        Array.from({ length: n }).forEach(function (_, j) { c = c.then(function () { var q0 = (F.sysRec || {})['__inc' + (j + 1)]; return call('fin_report_save', { report: { id: q0 ? q0.id : undefined, name: '__inc' + (j + 1), cat: '__sys', def: { v: 1, n: n, k: k, d: s.slice(j * 39000, (j + 1) * 39000) } } }); }).then(function (r) { if (r && r.reports) F.reports = r.reports; step(j + 1, n); }); });
        return c.then(function () { S.set('fin:aux', { boxes: F.boxes, reports: allReports(), config: F.config }); resetCache(); if (!incPack()) throw new Error('حُفظ الملف لكن تعذّرت قراءته من الخادم'); return h; });
      });
    }
    // القراءات الأربع لسنة: سراج محسوب الآن، وأودو مقروء من حسابه مباشرة (أو من ملف التقارير إن لم يُربط)
    function incAll(y) {
      var t = today(), to = y + '-12-31', H = incPack(), o = withBr(multiBr() ? '' : '*', function () { return incSiraj(y + '-01-01', to > t ? t : to); }), on = H && H.y === y && H.O ? H.O : null, L = odLive(y, o);
      return { S: o, O: L || on, nm: (H && H.nm) || {}, at: L ? L.at : H ? H.at : '', live: !!L };
    }
    function incSum(D) {
      var s = function (i) { return sum(D.ag, function (x) { return x[i]; }); }, N0 = s(1) - s(2) - s(3), G = N0 - s(4), cm = sum(D.cm, function (c) { return c[2]; }), e = sum(D.ex, function (x) { return sum(x[1], function (z) { return z[1]; }); });
      return { N: N0, G: G, cm: cm, rem: G - cm - s(6), ex: e, np: D.np };
    }
    var INC_TX = { SP: ['سراج · الجرد الدوري', 'بعد تصحيح تكلفة البضاعة. المرجع لقياس ربح كل وكيل.'], SM: ['سراج · الجرد المستمر', 'يطابق قائمة الدخل في سراج كما هي.'], OP: ['أودو · الجرد الدوري', 'بعد تصحيح تكلفة البضاعة، ومعه يناير.'], OM: ['أودو · الجرد المستمر', 'يطابق قائمة الدخل في أودو كما هي.'], AUD: ['فحص قوائم الدخل', 'شرح كل بند، والمردودات والخصومات والإهلاك، ومقارنة سراج وأودو بنداً بنداً.'] };

    /* ---------- قراءة ملف xlsx ---------- */
    function xbDoc(t) { return new DOMParser().parseFromString(t, 'application/xml'); }
    function xbAll(n, t) { return [].slice.call(n.getElementsByTagNameNS('*', t)); }
    function xbKid(n, t) { for (var c = n && n.firstElementChild; c; c = c.nextElementSibling) if (c.localName === t) return c; return null; }
    function xbRef(r) { var m = /^\$?([A-Z]+)\$?(\d+)/.exec(r), c = 0; for (var i = 0; i < m[1].length; i++) c = c * 26 + m[1].charCodeAt(i) - 64; return [+m[2], c]; }
    function xbRel(B, p) { var q0 = p.replace(/([^/]+)$/, '_rels/$1.rels'), o = {}, t = B.p[q0]; if (t) xbAll(xbDoc(t), 'Relationship').forEach(function (r) { var g = r.getAttribute('Target'), d = p.replace(/[^/]+$/, ''); if (g.charAt(0) === '/') g = g.slice(1); else { g = d + g; while (/[^/]+\/\.\.\//.test(g)) g = g.replace(/[^/]+\/\.\.\//, ''); } o[r.getAttribute('Id')] = g; }); return o; }
    function xbColor(n) { var v = n && n.getAttribute('rgb'); return v ? '#' + v.slice(-6) : ''; }
    function xbBook(H, f) {
      H.bk = H.bk || {}; if (H.bk[f]) return H.bk[f];
      var B = { id: f, p: H.parts[f], sh: {} }, d = xbDoc(B.p['xl/workbook.xml']), rl = xbRel(B, 'xl/workbook.xml'), st = xbDoc(B.p['xl/styles.xml']), R0 = st.documentElement, kids = function (t) { var n = xbKid(R0, t); return n ? [].slice.call(n.children) : []; };
      B.list = xbAll(d, 'sheet').map(function (s) { return { n: s.getAttribute('name'), p: rl[s.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id')] }; });
      B.list.forEach(function (s) { var m = /<tabColor rgb="(\w+)"/.exec(B.p[s.p].slice(0, 900)); s.c = m ? '#' + m[1].slice(-6) : ''; });
      var nf = {}, fo = kids('fonts').map(function (x) { var g = function (t) { var k = xbKid(x, t); return k ? k.getAttribute('val') || '1' : ''; }, c = xbColor(xbKid(x, 'color')), o = ''; if (xbKid(x, 'b') && g('b') !== '0') o += 'font-weight:700;'; if (xbKid(x, 'i') && g('i') !== '0') o += 'font-style:italic;'; if (xbKid(x, 'u')) o += 'text-decoration:underline;'; if (g('sz')) o += 'font-size:' + Math.round(g('sz') * 13.33) / 10 + 'px;'; if (c) o += 'color:' + c + ';'; return o; });
      kids('numFmts').forEach(function (x) { nf[x.getAttribute('numFmtId')] = x.getAttribute('formatCode'); }); nf[1] = '0'; nf[2] = '0.00'; nf[3] = '#,##0'; nf[4] = '#,##0.00'; nf[9] = '0%'; nf[10] = '0.00%';
      var fi = kids('fills').map(function (x) { var p = xbKid(x, 'patternFill'), c = p && p.getAttribute('patternType') === 'solid' ? xbColor(xbKid(p, 'fgColor')) : ''; return c ? 'background:' + c + ';' : ''; });
      var bo = kids('borders').map(function (x) { return ['left', 'right', 'top', 'bottom'].map(function (s) { var b = xbKid(x, s), t = b && b.getAttribute('style'); return t ? 'border-' + s + ':' + ({ medium: 2, thick: 3, double: 3 }[t] || 1) + 'px ' + (t === 'double' ? 'double ' : /dash|dot/i.test(t) ? 'dotted ' : 'solid ') + (xbColor(xbKid(b, 'color')) || '#c9d3e3') + ';' : ''; }).join(''); });
      B.fm = []; B.vis = []; B.css = kids('cellXfs').map(function (x, i) {
        var a = xbKid(x, 'alignment'), g = function (k) { return a ? a.getAttribute(k) : ''; }, h = g('horizontal'), v = g('vertical'), o = (fo[x.getAttribute('fontId')] || '') + (fi[x.getAttribute('fillId')] || '') + (bo[x.getAttribute('borderId')] || '');
        if (h && h !== 'general') o += 'text-align:' + (/center/i.test(h) ? 'center' : h === 'left' ? 'left' : h === 'right' ? 'right' : 'start') + ';'; o += 'vertical-align:' + (v === 'center' ? 'middle' : v === 'top' ? 'top' : 'bottom') + ';'; if (g('wrapText') === '1') o += 'white-space:pre-wrap;'; if (+g('indent')) o += 'padding-inline-start:' + (5 + 9 * g('indent')) + 'px;';
        B.fm[i] = nf[x.getAttribute('numFmtId')] || ''; B.vis[i] = /background|border/.test(o); return '.xb .s' + i + '{' + o + '}';
      }).join(''); return (H.bk[f] = B);
    }
    function xbNum(v, f) {
      if (!f || f === 'General') return String(Math.abs(v) >= 1000 ? Math.round(v * 100) / 100 : +v.toPrecision(10));
      var s = f.split(';'), q0 = s[0]; if (v < 0 && s[1] !== undefined) { q0 = s[1]; v = -v; } if (!v && s[2] !== undefined) q0 = s[2]; if (!/[0#]/.test(q0)) return q0.replace(/"/g, '');
      var m = /[#0,]*[#0](?:\.(0+))?/.exec(q0), pc = /%/.test(q0), d = m[1] ? m[1].length : 0, t = Math.abs(pc ? v * 100 : v).toFixed(d); if (/,/.test(m[0])) t = t.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
      return (v < 0 && +t.replace(/,/g, '') ? '−' : '') + q0.slice(0, m.index).replace(/["\\]/g, '') + t + q0.slice(m.index + m[0].length).replace(/["\\]/g, '');
    }
    // ورقة واحدة: خلاياها وأعمدتها ودمجها
    function xbSheet(B, i) {
      if (B.sh[i]) return B.sh[i]; var I = B.list[i], d = xbDoc(B.p[I.p]), W = d.documentElement, X = { c: {}, w: [], h: {}, mg: {}, sk: {}, hl: {}, R: 0, C: 0, br: [] }, sv = xbAll(W, 'sheetView')[0], pn = xbAll(W, 'pane')[0]; X.rtl = sv && sv.getAttribute('rightToLeft') === '1'; X.fz = pn ? +pn.getAttribute('ySplit') || 0 : 0;
      var ps = xbKid(W, 'pageSetup'); X.ls = ps && ps.getAttribute('orientation') === 'landscape';
      xbAll(W, 'col').forEach(function (c) { for (var k = +c.getAttribute('min'); k <= Math.min(60, +c.getAttribute('max')); k++) X.w[k] = c.getAttribute('hidden') === '1' ? 0 : Math.round(+c.getAttribute('width') * 7.2 + 3); });
      xbAll(W, 'row').forEach(function (r) {
        var n = +r.getAttribute('r'), h = +r.getAttribute('ht'); if (h) X.h[n] = Math.round(h * 1.333); if (r.getAttribute('hidden') === '1') X.h[n] = -1;
        for (var c = r.firstElementChild; c; c = c.nextElementSibling) {
          var p = xbRef(c.getAttribute('r')), t = c.getAttribute('t'), v = xbKid(c, 'v'), o = { s: +c.getAttribute('s') || 0 }; if (t === 'inlineStr') o.v = xbAll(c, 't').map(function (x) { return x.textContent; }).join(''); else if (v) o.v = t === 'str' || t === 'e' ? v.textContent : +v.textContent;
          X.c[p[0] + ',' + p[1]] = o; if (o.v !== undefined || B.vis[o.s]) { if (p[0] > X.R) X.R = p[0]; if (p[1] > X.C) X.C = p[1]; }
        }
      });
      xbAll(W, 'mergeCell').forEach(function (m) { var q0 = m.getAttribute('ref').split(':'), a = xbRef(q0[0]), b = xbRef(q0[1]); X.mg[a[0] + ',' + a[1]] = [b[0] - a[0] + 1, b[1] - a[1] + 1]; for (var r = a[0]; r <= b[0]; r++) for (var c = a[1]; c <= b[1]; c++) if (r !== a[0] || c !== a[1]) X.sk[r + ',' + c] = 1; var z = X.c[a[0] + ',' + a[1]]; if (z && (z.v !== undefined || B.vis[z.s]) && b[1] > X.C) X.C = b[1]; });
      if (X.w.length > 1) X.C = Math.min(X.C, X.w.length - 1);   // ما بعد الأعمدة المعرّفة بيانات مساعدة للرسوم
      xbAll(W, 'hyperlink').forEach(function (h) { var l = h.getAttribute('location'); if (l) X.hl[h.getAttribute('ref').split(':')[0]] = l.replace(/^#/, '').split('!')[0].replace(/^'|'$/g, ''); });
      X.bar = xbAll(W, 'conditionalFormatting').map(function (c) { var db = xbAll(c, 'dataBar')[0]; return db ? { r: c.getAttribute('sqref').split(':').map(xbRef), c: xbColor(xbAll(db, 'color')[0]) } : null; }).filter(Boolean);
      var dr = xbKid(W, 'drawing'); X.dw = []; if (dr) { var rl = xbRel(B, I.p), dp = rl[dr.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id')], r2 = xbRel(B, dp); xbAll(xbDoc(B.p[dp]), 'oneCellAnchor').forEach(function (a) { var f = xbKid(a, 'from'), e = xbKid(a, 'ext'), g = function (k) { return +xbKid(f, k).textContent; }, ch = xbAll(a, 'chart')[0]; X.dw.push({ c: g('col') + 1, r: g('row') + 1, dx: g('colOff') / 9525, dy: g('rowOff') / 9525, w: e.getAttribute('cx') / 9525, h: e.getAttribute('cy') / 9525, p: ch ? r2[ch.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id')] : '' }); }); }
      return (B.sh[i] = X);
    }
    function xbRange(B, ref) { var m = /^(?:'((?:[^']|'')+)'|([^!]+))!(.+)$/.exec(ref); if (!m) return []; var nm = (m[1] || m[2]).replace(/''/g, "'"), i = B.list.findIndex(function (s) { return s.n === nm; }); if (i < 0) return []; var X = xbSheet(B, i), q0 = m[3].split(':'), a = xbRef(q0[0]), b = xbRef(q0[1] || q0[0]), o = []; for (var r = a[0]; r <= b[0]; r++) for (var c = a[1]; c <= b[1]; c++) o.push((X.c[r + ',' + c] || {}).v); return o; }
    // الرسوم أعمدة فقط: متجاورة أو متراكمة، أفقية أو عمودية
    function xbChart(B, D) {
      var d = xbDoc(B.p[D.p]), W = D.w, Hh = D.h, bc = xbAll(d, 'barChart')[0]; if (!bc) return '';
      var hz = xbKid(bc, 'barDir').getAttribute('val') === 'bar', gp = xbKid(bc, 'grouping').getAttribute('val'), stk = gp !== 'clustered', te = xbKid(xbKid(d.documentElement, 'chart'), 'title'), tt = te ? xbAll(te, 't').map(function (x) { return x.textContent; }).join('') : '', f = function (n, t) { var k = xbKid(n, t); return k ? xbAll(k, 'f')[0].textContent : ''; }, fill = function (n) { var s = xbKid(n, 'spPr'), c = s && xbAll(s, 'srgbClr')[0]; return c ? '#' + c.getAttribute('val') : '#0C4CA2'; };
      var ser = xbAll(bc, 'ser').map(function (s) { var pt = {}; xbAll(s, 'dPt').forEach(function (p) { pt[xbKid(p, 'idx').getAttribute('val')] = fill(p); }); var fm = xbAll(s, 'numFmt')[0]; return { n: String(xbRange(B, f(s, 'tx'))[0] || ''), c: fill(s), pt: pt, v: xbRange(B, f(s, 'val')).map(Number), fm: fm ? fm.getAttribute('formatCode') : '#,##0', lb: !!xbAll(s, 'dLbls')[0] }; }), cat = ser.length ? xbRange(B, f(xbAll(bc, 'ser')[0], 'cat')) : [], n = cat.length; if (!n) return '';
      var tot = cat.map(function (_, i) { return ser.reduce(function (a, s) { return a + Math.max(0, s.v[i] || 0); }, 0); }), all = stk ? tot : [].concat.apply([], ser.map(function (s) { return s.v; })), mx = Math.max.apply(0, all.concat(0)), mn = stk ? 0 : Math.min.apply(0, all.concat(0)); if (gp === 'percentStacked') mx = 1;
      var top = (tt ? 34 : 10) + (ser.length > 1 ? 24 : 0), sp = (mx - mn) || 1, o = [], tx = function (x, y, t, a, z, c, w) { return '<text x="' + x + '" y="' + y + '" text-anchor="' + a + '" font-size="' + z + '" fill="' + c + '"' + (w ? ' font-weight="700"' : '') + '>' + esc(t) + '</text>'; };
      if (tt) o.push(tx(W / 2, 22, tt, 'middle', 16, '#08386F', 1)); if (ser.length > 1) { var lx = W / 2 + ser.reduce(function (a, s) { return a + s.n.length * 7 + 30; }, 0) / 2; ser.forEach(function (s) { o.push('<rect x="' + (lx - 12) + '" y="' + (top - 20) + '" width="11" height="11" rx="2" fill="' + s.c + '"/>' + tx(lx - 17, top - 10, s.n, 'start', 12, '#3A4557')); lx -= s.n.length * 7 + 30; }); }
      if (hz) {
        var lw = Math.min(W * 0.36, Math.max.apply(0, cat.map(function (c) { return String(c).length * 6.4 + 12; }))), x0 = W - lw - 8, pw = x0 - 62, bh = (Hh - top - 10) / n, zx = x0 - (-mn) / sp * pw;
        cat.forEach(function (c, i) { var y = top + i * bh, ac = 0; o.push(tx(W - 6, y + bh / 2 + 4, String(c), 'start', 12, '#1B2433')); ser.forEach(function (s, j) { var v = s.v[i] || 0, k = gp === 'percentStacked' && tot[i] ? v / tot[i] : v, w = Math.abs(k) / sp * pw, h = stk ? bh * 0.66 : bh * 0.72 / ser.length, yy = y + (stk ? bh * 0.17 : bh * 0.14 + j * h), xx = stk ? zx - ac - w : v < 0 ? zx : zx - w; ac += w; o.push('<rect x="' + xx + '" y="' + yy + '" width="' + Math.max(1, w) + '" height="' + Math.max(2, h - 1) + '" rx="2" fill="' + (s.pt[i] || s.c) + '"/>'); if (s.lb && (!stk || w > 34)) o.push(stk ? tx(xx + w / 2, yy + h / 2 + 4, xbNum(v, s.fm), 'middle', 11, '#fff', 1) : tx(v < 0 ? xx + w + 5 : xx - 5, yy + h / 2 + 4, xbNum(v, s.fm), v < 0 ? 'end' : 'start', 11.5, '#3A4557')); }); });
      } else {
        var bw = (W - 24) / n, ph = Hh - top - 34, zy = top + 8 + mx / sp * (ph - 8);
        cat.forEach(function (c, i) { var x = W - 12 - (i + 1) * bw, ac = 0; o.push(tx(x + bw / 2, Hh - 8, String(c).slice(0, Math.max(5, Math.floor(bw / 6.2))), 'middle', 11.5, '#1B2433')); ser.forEach(function (s, j) { var v = s.v[i] || 0, k = gp === 'percentStacked' && tot[i] ? v / tot[i] : v, h = Math.abs(k) / sp * (ph - 8), w = stk ? bw * 0.62 : bw * 0.74 / ser.length, xx = stk ? x + bw * 0.19 : x + bw * 0.87 - (j + 1) * w, yy = stk ? zy - ac - h : v < 0 ? zy : zy - h; ac += h; o.push('<rect x="' + xx + '" y="' + yy + '" width="' + Math.max(1, w - 1) + '" height="' + Math.max(1, h) + '" rx="2" fill="' + (s.pt[i] || s.c) + '"/>'); if (s.lb && (!stk || h > 16)) o.push(tx(xx + w / 2, stk ? yy + h / 2 + 4 : v < 0 ? yy + h + 12 : yy - 4, xbNum(v, s.fm), 'middle', 10.5, stk ? '#fff' : '#3A4557')); }); });
      }
      return '<svg viewBox="0 0 ' + W + ' ' + Hh + '" role="img" aria-label="' + esc(tt) + '" style="direction:rtl">' + o.join('') + '</svg>';
    }
    function xbHTML(B, i) {
      var X = xbSheet(B, i), h = [], top = [0], r, c, W = 0, off = []; for (c = 1; c <= X.C; c++) { off[c] = W; W += X.w[c] === undefined ? 67 : X.w[c]; }
      for (r = 1; r <= X.R; r++) {
        var ht = X.h[r] || 20; if (ht < 0) { top[r] = top[r - 1]; continue; } var fz = r <= X.fz ? ' style="position:sticky;top:' + top[r - 1] + 'px;z-index:2"' : ''; h.push('<tr style="height:' + ht + 'px">');
        for (c = 1; c <= X.C; c++) {
          var k = r + ',' + c; if (X.sk[k]) continue; var o = X.c[k] || { s: -1 }, m = X.mg[k], v = o.v, num = typeof v === 'number', t = v === undefined ? '' : num ? '<bdi dir="ltr">' + esc(xbNum(v, B.fm[o.s])) + '</bdi>' : esc(v).replace(/\d{4}-\d\d-\d\d/g, '<span class="nw">$&</span>'), al = String.fromCharCode(64 + c) + r, bg = '';
          X.bar.forEach(function (b) { if (num && c >= b.r[0][1] && c <= (b.r[1] || b.r[0])[1] && r >= b.r[0][0] && r <= (b.r[1] || b.r[0])[0]) { if (!b.mx) { b.mx = 1e-9; for (var z = b.r[0][0]; z <= (b.r[1] || b.r[0])[0]; z++) b.mx = Math.max(b.mx, +(X.c[z + ',' + c] || {}).v || 0); } var p = Math.max(0, v / b.mx * 100); bg = ' style="background:linear-gradient(to left,' + b.c + '66 ' + p + '%,transparent ' + p + '%)"'; } });
          if (X.hl[al]) t = '<button class="xb-l" data-xs="' + esc(X.hl[al]) + '">' + t + '</button>'; h.push('<td class="s' + o.s + (num ? ' n' : '') + (!num && v && !m ? ' sp' : '') + '"' + (m ? (m[0] > 1 ? ' rowspan="' + m[0] + '"' : '') + (m[1] > 1 ? ' colspan="' + m[1] + '"' : '') : '') + (fz || bg) + '>' + t + '</td>');
        }
        h.push('</tr>'); top[r] = top[r - 1] + ht;
      }
      var cols = ''; for (c = 1; c <= X.C; c++) cols += '<col style="width:' + (X.w[c] === undefined ? 67 : X.w[c]) + 'px">';
      var dw = X.dw.map(function (d, j) { var s = (X.rtl ? 'right:' : 'left:') + ((off[d.c] || 0) + d.dx) + 'px;top:' + ((top[d.r - 1] || 0) + d.dy) + 'px;width:' + d.w + 'px;height:' + d.h + 'px'; return d.p ? '<div class="xb-ch" data-xr="' + d.r + '" style="' + s + '">' + xbChart(B, d) + '</div>' : '<img class="xb-im" src="logo.png" alt="راكان" style="' + s + '">'; }).join('');
      return { w: W, ls: X.ls, h: '<div class="xb" dir="' + (X.rtl ? 'rtl' : 'ltr') + '" style="width:' + W + 'px"><table style="width:' + W + 'px"><colgroup>' + cols + '</colgroup><tbody>' + h.join('') + '</tbody></table>' + dw + '</div>' };
    }
    /* ---------- إعادة بناء ملف Excel الأصلي ---------- */
    function incXlsx(H, f) {
      var P = H.parts[f], en = new TextEncoder(), defl = typeof CompressionStream !== 'undefined', logo = null;
      var zip = function (u) { if (!defl) return Promise.resolve(u); return new Response(new Blob([u]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer().then(function (b) { return new Uint8Array(b); }); };
      return fetch('logo.png').then(function (r) { return r.arrayBuffer(); }).then(function (b) { logo = new Uint8Array(b); return Promise.all(Object.keys(P).sort(function (a, b2) { return (a === '[Content_Types].xml' ? 0 : 1) - (b2 === '[Content_Types].xml' ? 0 : 1); }).map(function (n) { var u = P[n] === '\u0003logo' ? logo : en.encode(P[n]); return zip(u).then(function (z) { return { n: en.encode(n), u: u, z: z, c: incCrc(u) }; }); })); }).then(function (L) {
        var out = [], cd = [], o = 0, hd = function (x, cen) { var b = new Uint8Array((cen ? 46 : 30) + x.n.length), v = new DataView(b.buffer), k = cen ? 2 : 0; v.setUint32(0, cen ? 0x02014b50 : 0x04034b50, true); if (cen) v.setUint16(4, 20, true); v.setUint16(4 + k, 20, true); v.setUint16(6 + k, 2048, true); v.setUint16(8 + k, defl ? 8 : 0, true); v.setUint16(12 + k, 0x5c21, true); v.setUint32(14 + k, x.c, true); v.setUint32(18 + k, x.z.length, true); v.setUint32(22 + k, x.u.length, true); v.setUint16(26 + k, x.n.length, true); if (cen) v.setUint32(42, x.o, true); b.set(x.n, cen ? 46 : 30); return b; };
        L.forEach(function (x) { x.o = o; var h = hd(x); out.push(h, x.z); o += h.length + x.z.length; }); var s = 0; L.forEach(function (x) { var h = hd(x, 1); cd.push(h); s += h.length; });
        var e = new Uint8Array(22), v = new DataView(e.buffer); v.setUint32(0, 0x06054b50, true); v.setUint16(8, L.length, true); v.setUint16(10, L.length, true); v.setUint32(12, s, true); v.setUint32(16, o, true); return new Blob(out.concat(cd, [e]), { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      });
    }
    function incName(H, f) { return (H.fl.filter(function (x) { return x[0] === f; })[0] || [f, f])[1]; }
    function incDown(H, f, b) { busy(b, true); return incXlsx(H, f).then(function (bl) { var a = document.createElement('a'); a.href = URL.createObjectURL(bl); a.download = incName(H, f) + '.xlsx'; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 2000); busy(b, false); toast('نُزّل الملف'); }, function (e) { busy(b, false); toast('تعذّر تنزيل الملف: ' + e.message, true); }); }

    function fm0(v) { v = Math.round(v || 0); return (v < 0 ? '−' : '') + Math.abs(v).toLocaleString('en-US'); }
    function dmy(d) { return String(d || '').split('-').reverse().join('/'); }

    /* ---------- الشاشات ---------- */
    var IC_X = '<path d="M6 2h9l5 5v15H6z"/><path d="M14 2v6h6M9.5 12l5 6M14.5 12l-5 6"/>', IC_OPEN = '<path d="M4 5h16v14H4zM4 10h16M10 10v9"/>', IC_PR = '<path d="M7 9V3h10v6M7 17H4v-7h16v7h-3M7 14h10v7H7z"/>', IC_BK = '<path d="M9 5l7 7-7 7"/>';
    function incHome() {
      var H = incPack(), y = H ? H.y : execDefY(execYears()), A4 = incAll(y), m = F.meta || {}, V = [['SP', A4.S.P], ['SM', A4.S.M], ['OP', A4.O && A4.O.P], ['OM', A4.O && A4.O.M]].filter(function (x) { return x[1]; }).map(function (x) { return [x[0], incSum(x[1])]; });
      var ROW = [['N', 'صافي المبيعات'], ['G', 'ربح البضاعة'], ['cm', 'عمولات الوكلاء والموزعين'], ['rem', 'الباقي من بيع الوكلاء'], ['ex', 'المصروفات والتالف'], ['np', 'صافي الربح', 1]], fl = H ? H.fl : [], hs = function (f) { return fl.some(function (x) { return x[0] === f; }); };
      var h = syncLine() + '<button class="mg-ban" data-mgopen data-mgt="inc">' + mgIc(XMOD[0][3]) + '<span><b>قوائم الدخل في نسخة الإدارة</b><small>نفس الأرقام بلغة بسيطة ومشاهد تفاعلية: القائمة، والعمولات، وأين ذهب الربح</small></span><i>افتح</i></button>';
      h += '<section class="card ib-sum"><h2>نتيجة ' + y + ' في ' + (V.length === 4 ? 'أربع قراءات' : 'قراءتين') + '</h2><div class="ib-tw"><table class="ib-t"><thead><tr><th scope="col">دينار</th>' + V.map(function (v) { return '<th scope="col">' + (hs(v[0]) ? '<button data-ib="' + v[0] + '">' + INC_TX[v[0]][0].replace(' · الجرد ', '<br>') + '</button>' : INC_TX[v[0]][0].replace(' · الجرد ', '<br>')) + '</th>'; }).join('') + '</tr></thead><tbody>' + ROW.map(function (r) { return '<tr' + (r[2] ? ' class="t"' : '') + '><th scope="row">' + r[1] + '</th>' + V.map(function (v) { return '<td>' + fm0(v[1][r[0]]) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>' +
        '<p class="small muted">الجرد المستمر يطابق قائمة الدخل في النظام كما هي. الجرد الدوري بعد تصحيح تكلفة البضاعة. أرقام سراج محسوبة الآن ببيانات ' + (m.last ? odAt(m.last) : '—') + (A4.O ? A4.live ? '، وأرقام أودو مقروءة منه مباشرة ' + odAt(A4.at) : '، وأرقام أودو من ملف ' + N(dmy(H.at)) : '') + '.' + (odSt().err && A4.live ? ' <b class="od-w">تعذّرت آخر قراءة من أودو: ' + esc(odSt().err) + '</b>' : '') + '</p></section>';
      if (!H) h += '<div class="card empty"><p>ملفات التقارير لم تُرفع إلى المنظومة بعد.</p>' + (canEdit() ? '<p class="small muted">ارفع ملف التقارير من الزر أدناه، فيظهر لكل المستخدمين.</p>' : '') + '</div>';
      else h += '<div class="sec-title"><h2>التقارير كاملة <span class="badge">' + fl.length + '</span></h2></div><div class="ib-g">' + fl.map(function (x) { var t = INC_TX[x[0]] || [x[1], ''], B = xbBook(H, x[0]); return '<article class="card ib-c' + (x[0] === 'AUD' ? ' wide' : '') + '"><h3>' + esc(t[0]) + '</h3><p>' + esc(t[1]) + '</p><div class="ib-sh">' + B.list.map(function (s, i) { return '<button data-ib="' + x[0] + '" data-is="' + i + '">' + esc(s.n) + '</button>'; }).join('') + '</div><div class="ib-a"><button class="btn primary" data-ib="' + x[0] + '">' + mgIc(IC_OPEN) + ' افتح التقرير</button><button class="btn" data-ix="' + x[0] + '">' + mgIc(IC_X) + ' Excel</button></div></article>'; }).join('') + '</div><p class="small muted ib-n">الملفات بأرقام ' + N(dmy(H.at)) + '. إن تغيّر قيد في سراج أو أودو بعد هذا التاريخ ظهر في الجدول أعلاه فقط.</p>';
      h += '<div class="sec-title"><h2>تقارير حية مرتبطة</h2></div><div class="ib-lv">' + [['income_per', 'قائمة الدخل: الدوري مقابل المستمر'], ['income', 'قائمة الدخل'], ['roi_overview', 'العائد على الاستثمار']].filter(function (x) { return R[x[0]]; }).map(function (x) { return '<button class="btn" data-open="' + x[0] + '">' + esc(R[x[0]].name || x[1]) + '</button>'; }).join('') + '</div>';
      if (canEdit()) h += '<div class="ib-up"><label class="btn ghost" for="ibf">' + (H ? 'تحديث ملف التقارير' : 'رفع ملف التقارير') + '</label><input type="file" id="ibf" accept=".rki" aria-label="ملف التقارير"><span class="small muted" id="ibs">ملف بامتداد rki يضم التقارير كلها وأرقام أودو.</span></div>'; return h;
    }
    function incBookHTML(H) {
      var b = F.ib, B = xbBook(H, b.f), v4 = ['SP', 'SM', 'OP', 'OM'].filter(function (x) { return H.parts[x]; }); if (!(b.s < B.list.length)) b.s = 0;
      return '<div class="ibk" id="ibk"><div class="ibk-h"><button class="btn sm ghost" data-ibk>' + mgIc(IC_BK) + ' كل التقارير</button>' + (b.f === 'AUD' ? '<b class="ibk-t">' + INC_TX.AUD[0] + '</b>' : '<div class="seg" role="group" aria-label="القراءة">' + v4.map(function (x) { return '<button class="seg-b' + (x === b.f ? ' on' : '') + '" data-if="' + x + '">' + INC_TX[x][0].replace(' · الجرد', '') + '</button>'; }).join('') + '</div>') +
        '<span class="ibk-z"><button class="iconbtn" data-iz="-1" aria-label="تصغير">−</button><button class="btn sm ghost" data-iz="0">ملاءمة</button><button class="iconbtn" data-iz="1" aria-label="تكبير">+</button></span><button class="btn sm" data-ip>' + mgIc(IC_PR) + ' طباعة</button><button class="btn sm primary" data-ix="' + b.f + '">' + mgIc(IC_X) + ' Excel</button></div>' +
        '<div class="ibk-s" role="tablist" aria-label="الأوراق">' + B.list.map(function (s, i) { return '<button role="tab" data-is="' + i + '" aria-selected="' + (i === b.s) + '" style="--c:' + (s.c || '#0C4CA2') + '">' + esc(s.n) + '</button>'; }).join('') + '</div><style>' + B.css + '</style><div class="ibk-b" id="ibb" tabindex="0"></div></div>';
    }
    function incBookBind(m, H) {
      var b = F.ib, B = xbBook(H, b.f), box = q('#ibb', m), P = null, z = function () {
        var fit = Math.max(isPh() ? 0.62 : 0.5, Math.min(1.35, (box.clientWidth - 2) / P.w)), k = Math.max(0.35, Math.min(2.2, fit * (b.z || 1))); box.firstChild.style.zoom = k; };
      function isPh() { return window.innerWidth < 900; }
      var show = function () {
        P = xbHTML(B, b.s); box.innerHTML = P.h; box.scrollTop = 0; z(); if (getComputedStyle(box.firstChild).direction === 'rtl') box.scrollLeft = 0;
        // نص طويل دون دمج يمتد فوق الخلايا الفارغة بعده كما في Excel، والرسوم تأخذ مكانها بعد استقرار ارتفاع الصفوف
        var tr = q('tbody', box).children; qa('.xb-ch', box).forEach(function (c) { var t = tr[c.dataset.xr - 1]; if (t) c.style.top = t.offsetTop + 'px'; });
        qa('[data-is]', m).forEach(function (x) { var on = +x.dataset.is === b.s; x.setAttribute('aria-selected', on); if (on) { var p = x.parentNode; p.scrollLeft += x.getBoundingClientRect().left - p.getBoundingClientRect().left - (p.clientWidth - x.offsetWidth) / 2; } });
        qa('[data-xs]', box).forEach(function (l) { l.onclick = function () { var i = B.list.findIndex(function (s) { return s.n === l.dataset.xs; }); if (i >= 0) { b.s = i; show(); } }; });
      };
      var fit = function () { if (!box.isConnected) { window.removeEventListener('resize', fit); return; } var t = box.getBoundingClientRect().top + window.scrollY, bn = q('.bnav'); box.style.height = Math.max(380, window.innerHeight - t - (bn ? bn.offsetHeight + 10 : 14)) + 'px'; if (P) z(); };
      qa('.ibk-s [data-is]', m).forEach(function (x) { x.onclick = function () { b.s = +x.dataset.is; show(); }; });
      qa('[data-if]', m).forEach(function (x) { x.onclick = function () { b.f = x.dataset.if; A.render(); }; });
      qa('[data-iz]', m).forEach(function (x) { x.onclick = function () { var d = +x.dataset.iz; b.z = d ? Math.max(0.5, Math.min(2.5, (b.z || 1) * (d > 0 ? 1.15 : 1 / 1.15))) : 1; z(); }; });
      q('[data-ibk]', m).onclick = function () { if (window.RKNav && RKNav.back()) return; F.ib = null; A.render(); };
      q('[data-ip]', m).onclick = function () { var w = P.ls ? 1060 : 735; q('#print').innerHTML = '<style>@page{size:A4 ' + (P.ls ? 'landscape' : 'portrait') + ';margin:8mm}' + B.css + '</style><div style="zoom:' + Math.min(1, w / P.w) + '">' + box.innerHTML.replace(/zoom:[^;"]*;?/, '').replace(/position:sticky/g, 'position:static') + '</div>'; setTimeout(function () { window.print(); }, 250); };
      window.addEventListener('resize', fit); fit(); show();
    }
    A.VIEWS.inc = {
      load: function (quiet) { return A.VIEWS.reports.load(quiet).then(function (ch) { return F.sub === 'inc' && F.ib && quiet ? false : ch; }); },
      html: function () {
        F.sub = 'inc'; F.cur = null; if (!F.D || !hasData()) { var h = A.VIEWS.reports.html(); F.sub = 'inc'; return h; }
        var H = incPack(); if (F.ib && (!H || !H.parts[F.ib.f])) F.ib = null; return F.ib ? incBookHTML(H) : incHome();
      },
      bind: function (m) {
        var H = incPack(); if (q('#ibk', m)) incBookBind(m, H);
        qa('[data-frefresh]', m).forEach(function (r) { r.onclick = function () { busy(r, true); load(true).then(function () { A.render(); }, function (e) { busy(r, false); toast(e.message, true); }); }; });
        qa('[data-ib]', m).forEach(function (b) { b.onclick = function () { if (window.RKNav) RKNav.push(); F.ib = { f: b.dataset.ib, s: +(b.dataset.is || 0), z: 1 }; A.render(); window.scrollTo(0, 0); }; });
        qa('[data-ix]', m).forEach(function (b) { b.onclick = function () { incDown(H, b.dataset.ix, b); }; });
        qa('[data-open]', m).forEach(function (b) { b.onclick = function () { openReport(b.dataset.open); }; });
        qa('[data-mgopen]', m).forEach(function (b) { b.onclick = function () { if (window.RKNav) RKNav.push(); mgSet(b.dataset.mgt || 'inc'); A.go('exec'); }; });
        var f = q('#ibf', m), s = q('#ibs', m); if (f) f.onchange = function () { if (!f.files[0]) return; f.disabled = true; incImport(f.files[0], function (i, n) { s.textContent = 'يُحفظ في الخادم: ' + i + ' من ' + n + '…'; }).then(function () { toast('حُفظت التقارير، وتظهر لكل المستخدمين'); A.render(); }, function (e) { f.disabled = false; f.value = ''; s.textContent = e.message; toast(e.message, true); }); };
      }
    };
