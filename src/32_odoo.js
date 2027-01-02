    /* ================= أودو مباشرة =================
     * الخادم يقرأ أودو بمفتاح API المحفوظ عنده (قراءة فقط)، وهذا الملف يحوّل ما قرأه إلى نفس شكل قراءات الدخل (انظر 30_income.js)، ويحدّث يناير.
     * سجل «__odmap» في الخادم: m = رقم العميل في أودو ← رمز حسابه في سراج ('-' = ليس وكيلاً)، وadj = فروق معروفة بين النظامين لكل سنة [بيان، مبلغ، رمز]. لا أسماء ولا أرقام هنا. */
    var OD_MS = 600000, OD_GR = { '150400': 'dmg', '600310': 'dmg', '600312': 'dmg', '600100': 'sal', '600300': 'adv', '600400': 'car', '600500': 'car', '500300': 'car' };
    function odMap() { var d = ((F.sysRec || {}).__odmap || {}).def || {}; return { m: d.m || {}, adj: d.adj || {} }; }
    function odGrp(c, n) { return OD_GR[c] || (/[هت]لاك/.test(n) ? 'dep' : /تلف|عينات/.test(n) ? 'dmg' : incGrp(n)); }
    function odNorm(s) { return String(s || '').replace(/^\[[^\]]*\]\s*/, '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/[\u064B-\u0652ـ]/g, '').replace(/[^\u0621-\u064Aa-z0-9]+/gi, ' ').trim(); }
    // الصنف نفسه يُكتب في النظامين بفروق صغيرة («زجاج» ناقصة، «يبانكي»، مسافة قبل الرقم): يُقارن بالكلمات المميِّزة وحدها
    var OD_SK = { 'الندي': 1, 'مشروب': 1, 'زجاج': 1, 'مل': 1, '275': 1, 'صودا': 1, 'و': 1 };
    function odKey(n) {
      var w = odNorm(String(n).replace(/\s*\*\s*\d+\s*$/, '')).replace(/يبانك/g, 'بيانك').replace(/بينا كولادا/g, 'بيناكولادا').replace(/مخيتو/g, 'موخيتو').split(' ').map(function (t) { return t.length > 4 && t.charAt(0) === 'و' ? t.slice(1) : t; });
      return w.filter(function (t) { return !OD_SK[t]; }).sort().join(' ') || w.join(' ');
    }
    function odItems(o, S) {
      var L = {}, out = {}; S.P.it.forEach(function (x) { var k = odKey(x[0]); if (!L[k]) L[k] = x[0]; });
      Object.keys(o.pr).forEach(function (p) { var n = String(o.pr[p]).replace(/^\[[^\]]*\]\s*/, ''), pk = /\*\s*(\d+)\s*$/.exec(n), h = L[odKey(n)]; out[p] = { n: h || n, u: pk ? +pk[1] : 1, ok: !!h }; });
      return out;
    }
    // العميل الذي لم يُربط: أقرب حساب في سراج بنفس صافي المبيعات منذ بداية سراج، ثم بتطابق الاسم
    function odSuggest(o, S, m) {
      var N0 = {}, used = {}, L = [], out = {}, D = S.P; Object.keys(m).forEach(function (k) { used[m[k]] = 1; });
      o.tr.forEach(function (x) { if (x[0] === 1 && x[1] !== o.code.cost) N0[x[2]] = (N0[x[2]] || 0) - x[4]; });
      D.ag.forEach(function (a) { var n = a[1] - a[2] - a[3]; if (used[a[0]] || n < 1000) return; Object.keys(N0).forEach(function (p) { var d = Math.abs(N0[p] - n); if (!m[p] && d <= Math.max(50, n * 0.003)) L.push([d / n, p, a[0]]); }); });
      L.sort(function (a, b) { return a[0] - b[0]; }).forEach(function (x) { if (out[x[1]] || used[x[2]]) return; out[x[1]] = x[2]; used[x[2]] = 1; });
      var W = function (s) { return odNorm(s).split(' ').filter(function (w) { return w.length > 2 && !/^(شركه|اسواق|وكيل|موزع|فرع|السابق|بن|ابو)$/.test(w); }); };
      Object.keys(o.pn).forEach(function (p) { if (m[p] || out[p]) return; var w = W(o.pn[p]), b = null; Object.keys(D.nm).forEach(function (c) { if (used[c]) return; var n = W(D.nm[c]), k = n.filter(function (x) { return w.indexOf(x) >= 0; }).length, r = k / Math.max(1, Math.min(n.length, w.length)); if (k && r >= 0.5 && (!b || r > b[1])) b = [c, r]; }); if (b) { out[p] = b[0]; used[b[0]] = 1; } });
      return out;
    }
    /* o: ما أعاده الخادم · S: قراءتا سراج لنفس السنة · M: الربط والفروق · sc: مبالغ عمولات المبيعات الداخلية في سراج (أودو يدمجها في مصروفات البيع والتسويق) */
    function odBuild(o, S, M, sc) {
      var C = o.code, r2 = function (v) { return Math.round((v || 0) * 100) / 100; }, m = Object.assign({}, odSuggest(o, S, M.m), M.m), ag = {}, nm = {};
      var kx = function (p) { return p ? m[p] || 'p' + p : 'NOP'; }, get = function (k) { return ag[k] || (ag[k] = { N: 0, N1: 0, R: 0, D: 0, C: 0, CJ: 0, cm: 0, ds: 0, ni: 0, nr: 0, bal: 0, ms: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], fm: {}, fj: {} }); };
      Object.keys(o.pn).forEach(function (p) { var k = kx(p); if (!nm[k]) nm[k] = S.P.nm[k] || o.pn[p]; }); nm.NOP = 'قيد بلا وكيل';
      var IT = odItems(o, S), it = {}, item = function (p) { var n = p ? (IT[p] || {}).n || 'صنف ' + p : 'مردودات بقيود بلا أصناف'; return it[n] || (it[n] = [0, 0, 0, 0, 0, 0]); };   // كمية وصافي وتكلفة، ثم نفسها لما قبل سراج
      var put = function (pd, a, k, p, v, qn, mo) {
        var g = get(k), c = a === C.cost, i = item(p), f = p ? execFam((IT[p] || {}).n || '') : 'other', qn = (qn || 0) / ((IT[p] || {}).u || 1), w = g.fm[f] || (g.fm[f] = [0, 0]), j = g.fj[f] || (g.fj[f] = [0, 0]);
        if (c) { g.C += v; w[1] += v; i[2] += v; if (!pd) { g.CJ += v; j[1] += v; i[5] += v; } }
        else { g.N -= v; w[0] -= v; i[1] -= v; i[0] += a === C.ret ? -Math.abs(qn) : qn; if (a === C.ret) g.R += v; if (pd) g.N1 -= v; else { j[0] -= v; i[4] -= v; i[3] += a === C.ret ? -Math.abs(qn) : qn; } if (mo) g.ms[mo - 1] -= v; }
      };
      o.tr.forEach(function (x) { put(x[0], x[1], kx(x[2]), x[3], x[4], x[5]); });
      o.mo.forEach(function (x) { get(kx(x[0])).ms[+x[1].slice(5, 7) - 1] -= x[2]; });
      // قيود سُجلت بلا عميل على سطر الإيراد أو التكلفة: يُؤخذ العميل من السطر المقابل في القيد نفسه
      var mv = {}; o.mp.forEach(function (x) { (mv[x[0]] = mv[x[0]] || []).push(x); });
      var who = function (e, v) { var L = mv[e] || []; if (!L.length) return 0; return (L.filter(function (x) { return Math.abs(Math.abs(x[2]) - Math.abs(v)) < 0.01; })[0] || L.slice().sort(function (a, b) { return Math.abs(b[2]) - Math.abs(a[2]); })[0])[1]; };
      var rm = {}; o.np.forEach(function (x) { var p = who(x[1], x[3]), k = kx(p); if (x[0] === C.ret && x[3] > 0 && !rm[x[1]]) { rm[x[1]] = 1; get(k).nr++; } if (x[0] === C.disc) get(k).ds += x[3]; else if (x[0] !== C.comm) put(!o.cut || x[2] > o.cut ? 1 : 0, x[0], k, x[5], x[3], x[5] ? x[4] : 0, +x[2].slice(5, 7)); });
      o.ds.forEach(function (x) { get(kx(x[0])).ds += x[1]; }); o.di.forEach(function (x) { get(kx(x[0])).D += x[1]; });
      o.ct.forEach(function (x) { var g = get(kx(x[0])); if (x[1] === 'out_invoice') g.ni += x[2]; else g.nr += x[2]; }); o.bal.forEach(function (x) { get(kx(x[0])).bal += x[1]; });
      var cm = o.cm.map(function (x) { var k = m[x[3] || who(x[5], x[2])] || ''; if (k === '-') k = ''; if (k) get(k).cm += x[2]; var n = /سند قيد\s*\/\s*(\d+)/.exec(x[0]); return [n ? n[1] : x[0].split(' ')[0], x[1], r2(x[2]), k, x[4]]; });
      // بقية الحسابات: المصروفات والخصم المكتسب والإيرادات الأخرى كما هي في أودو
      var ex = {}, ear = 0, oi = 0, jd = 0, com = 0, cost = 0, sale = 0, np = 0, sl = (sc || []).slice(), so = 0;
      o.mk.forEach(function (x) { var i = sl.findIndex(function (v) { return Math.abs(v - x[0]) < 0.006; }); if (i >= 0) { sl.splice(i, 1); so += x[0]; } else if (/عمول/.test(x[1])) so += x[0]; });
      o.pl.forEach(function (x) {
        var c = x[0], v = x[2]; np -= v; if (c === C.sales || c === C.ret) { sale -= v; return; } if (c === C.disc) { jd += v; return; } if (c === C.comm) { com += v; return; } if (c === C.cost) { cost += v; return; }
        if (/مكتسب/.test(x[1])) { ear -= v; return; } if (c.charAt(0) === '7') { oi -= v; return; } if (Math.abs(v) < 0.5) return;
        var g = odGrp(c, x[1]), L = ex[g] = ex[g] || []; if (c === C.mkt && Math.abs(so) > 0.5) { L.push(['دعاية وإعلان', r2(v - so)]); (ex.oth = ex.oth || []).push(['عمولات المبيعات', r2(so)]); } else L.push([x[1], r2(v)]);
      });
      // الدوري: تكلفة ما قبل سراج كما سُجلت، ثم التكلفة المصححة من سراج منذ بدايته، مع الفروق المعروفة وفرق التوقيت (فاتورة في نظام ولم تصل الآخر بعد)
      var SP = S.P, sa = {}, aj = M.adj[o.y] || [], ak = {}, aT = 0, tm = 0, sv = function (i) { return ((SP.co[i] || [])[1]) || 0; }, iss = -sv(3); SP.ag.forEach(function (a) { sa[a[0]] = a; }); aj.forEach(function (x) { aT += x[1]; if (x[2]) ak[x[2]] = (ak[x[2]] || 0) + x[1]; });
      Object.keys(ag).forEach(function (k) { var g = ag[k], a = sa[k], j = ak[k] || 0, n = a ? a[1] - a[2] - a[3] : 0; if (k === 'NOP') { g.P = g.CJ; g.s = 0; return; } if (!a || Math.abs(n) < 1) { g.P = g.C; g.s = 0; tm += a ? g.C - g.CJ - a[4] : g.C - g.CJ; if (a) { g.P = g.CJ + a[4]; tm -= g.C - g.CJ - a[4]; } return; } var d = g.N1 - j - n; g.s = Math.abs(d) < 1500 ? 1 : 1 + d / n; g.P = g.CJ + a[4] * g.s + j; tm += a[4] * (g.s - 1); });
      SP.ag.forEach(function (a) { if (!ag[a[0]] && Math.abs(a[4]) > 0.5) tm -= a[4]; });
      var cj = Object.keys(ag).reduce(function (s, k) { return s + ag[k].CJ; }, 0), cS = sv(0) + sv(1) + sv(2) + sv(3), cP = cj + cS + aT + tm, exP = {}, sum2 = function (e) { var s = 0, k; for (k in e) e[k].forEach(function (x) { s += x[1]; }); return s; }; Object.keys(ex).forEach(function (k) { if (k !== 'dmg') exP[k] = ex[k]; }); if (Math.abs(iss) > 0.5) exP.dmg = [['تالف وعينات بالتكلفة الصحيحة', r2(iss)]];
      var npP = np + cost - cP + (sum2(ex) - sum2(exP));
      // التكلفة المصححة لكل صنف وعائلة: من سراج بنفس الاسم
      var si = {}; SP.it.forEach(function (x) { si[x[0]] = x; });
      var K = Object.keys(ag).filter(function (k) { var g = ag[k]; return Math.abs(g.N) + Math.abs(g.R) + Math.abs(g.C) + Math.abs(g.cm) + Math.abs(g.ds) > 0.5; }).sort(function (a, b) { return ag[b].N - ag[a].N; });
      var ord = function (L) { return L.sort(function (a, b) { var z = /مردودات بقيود|فروق صغيرة|خصم على/; return z.test(a[0]) - z.test(b[0]) || b[2] - a[2]; }); }, R4 = Math.round;
      var mk = function (me) {
        var P = me === 'P', fm = {}, ms = {}, n2 = {}, e = P ? exP : ex, I = [];
        K.forEach(function (k) {
          var g = ag[k], f = {}, t; n2[k] = nm[k] || S.P.nm[k] || k; ms[k] = g.ms.map(R4); fm[k] = f;
          if (!P || !g.s) for (t in g.fm) f[t] = g.fm[t].slice(); else { for (t in g.fj) f[t] = g.fj[t].slice(); var sf = SP.fm[k] || {}; for (t in sf) { f[t] = f[t] || [0, 0]; f[t][0] += sf[t][0] * g.s; f[t][1] += sf[t][1] * g.s; } }
          for (t in f) { f[t] = f[t].map(R4); if (!f[t][0] && !f[t][1]) delete f[t]; }
        });
        if (!P) I = Object.keys(it).map(function (n) { return [n].concat(it[n].slice(0, 3).map(R4)); });
        else {
          var seen = {}, tN = 0, tC = 0, N = 0, c = 0; Object.keys(it).forEach(function (n) { var x = it[n], s = si[n], a = s || [0, 0, 0, 0]; if (s) seen[s[0]] = 1; if (!s && Math.abs(x[3]) + Math.abs(x[4]) + Math.abs(x[5]) < 0.5) return; I.push([n, x[3] + a[1], x[4] + a[2], x[5] + a[3]]); });
          SP.it.forEach(function (x) { if (!seen[x[0]]) I.push(x.slice()); }); I.forEach(function (x) { tN += x[2]; tC += x[3]; }); K.forEach(function (k) { N += ag[k].N; c += ag[k].P; }); var dT = sum(SP.ag, function (x) { return x[2]; }); if (dT > 0.5 && Math.abs(N - tN + dT) < Math.abs(N - tN)) { I.push(['خصم على الفواتير', 0, -dT, 0]); tN -= dT; } if (Math.abs(N - tN) > 1 || Math.abs(c - tC) > 1) I.push(['فروق صغيرة بين النظامين', 0, N - tN, c - tC]); I = I.map(function (x) { return [x[0], R4(x[1]), R4(x[2]), R4(x[3])]; });
        }
        var g2 = {}; o.cs.forEach(function (x) { var k = x[0] === 'out_invoice' ? 'i' : 'r'; g2[k] = (g2[k] || 0) + x[1]; });
        var buy = o.jan ? -o.jan.purch.reduce(function (s, x) { return s + x[4]; }, 0) : 0, op = o.jan ? o.jan.stock : sv(0), pu = buy + sv(1) + sum(aj, function (x) { return x[2] ? x[1] : 0; }), dw = cP - op - pu - sv(2) - sv(3);
        var co = P ? [['بضاعة أول المدة', r2(op)], ['زائد: صافي المشتريات', r2(pu)]].concat(Math.abs(dw) > 0.5 ? [[dw < 0 ? 'ناقص: فرق تبديل المخزون بين النظامين' : 'زائد: فرق تبديل المخزون بين النظامين', r2(dw)]] : [], [['ناقص: بضاعة آخر المدة', r2(sv(2))], ['ناقص: تالف وعينات (تظهر في المصروفات)', r2(sv(3))]])
          : (o.cut ? [['تكلفة ما قبل ' + dmy(addD(o.cut, 1)) + ' كما سُجلت', r2(cost - (g2.i || 0) - (g2.r || 0))]] : []).concat([['تكلفة فواتير البيع كما سُجلت', r2(g2.i)], ['ناقص: تكلفة المردودات كما سُجلت', r2(g2.r)]]);
        return { sy: 'O', me: me, from: S.P.from, to: S.P.to, nm: n2, ag: K.map(function (k) { var g = ag[k]; return [k, r2(g.N + g.R + g.D), r2(g.D), r2(g.R), r2(P ? g.P : g.C), r2(g.cm), r2(g.ds), g.ni, g.nr, r2(g.bal)]; }), ms: ms, fm: fm, it: ord(I), cm: cm, er: [], ear: r2(ear), oi: r2(oi), np: r2(P ? npP : np), jd: r2(jd),
          ex: Object.keys(e).map(function (k) { return [k, e[k].slice().sort(function (a, b) { return b[1] - a[1]; })]; }), co: co };
      };
      return { P: mk('P'), M: mk('M'), map: m };
    }
    // أول يوم مبيعات في سراج: السنة التي بدأ فيها تُقسم عنده (ما قبله من أودو وحده)
    function odCut(y) {
      var c = F.cache.odc; if (c === undefined) { c = ''; withBr(multiBr() ? '' : '*', function () { F.D.invs.forEach(function (v) { if (!v.oj && (!c || v.d < c)) c = v.d; }); }); F.cache.odc = c; }
      return c.slice(0, 4) === String(y) && c > y + '-01-01' ? addD(c, -1) : '';
    }
    // يناير: الفواتير والمشتريات والأرصدة من أودو الآن، والتحصيلات وحساب الزهراء يبقيان من الميزان كما اعتُمد
    function janFromOd(d, o, m) {
      if (!o || !o.jan || !o.jan.sales.length) return null;
      var nb = function (n) { var p = String(n).split('/'); return p[0] + p[p.length - 1]; }, bad = [], code = function (p) { var c = m[p]; if (!c || c === '-') bad.push(o.pn[p] || p); return c; };
      var sales = o.jan.sales.map(function (x) { var s = x[4] < 0 ? -1 : 1; return [nb(x[0]), x[1].slice(8), x[2], code(x[3]), x[4], s * Math.abs(x[6])]; }), purch = o.jan.purch.map(function (x) { return [nb(x[0]), x[1].slice(8), x[2], -x[4]]; });
      var rc = {}; o.jan.rec.forEach(function (x) { if (Math.abs(x[1]) < 0.5) return; var c = code(x[0]); rc[c] = (rc[c] || 0) + x[1]; }); if (bad.length) return { bad: bad };
      var open = d.open.map(function (x) { return x[2] ? x : x[0] === '112005' ? [x[0], o.jan.stock] : rc[x[0]] !== undefined ? [x[0], rc[x[0]]] : null; }).filter(Boolean);
      Object.keys(rc).forEach(function (c) { if (!open.some(function (x) { return x[0] === c; })) open.push([c, rc[c]]); });
      return { d: Object.assign({}, d, { sales: sales, purch: purch, open: open }) };
    }
    /* ---------- القراءة والتحديث: عند الفتح ثم كل 10 دقائق ما دامت الصفحة ظاهرة ---------- */
    function odSt() { return F.od || (F.od = { y: {}, t: {}, busy: 0, err: '', on: null, read: 0 }); }
    function odHas() { var o = odSt(); return o.on !== false && Object.keys(o.y).length > 0; }
    function odYears() { var ys = execYears(), L = [execDefY(ys)]; if (janData() && L.indexOf(2026) < 0) L.push(2026); Object.keys(odSt().t).forEach(function (y) { if (L.indexOf(+y) < 0) L.push(+y); }); return L; }
    function odSig(o) { var c = Object.assign({}, o); delete c.at; delete c.ms; return JSON.stringify(c); }
    function odPaint(first) {
      var t = A.st.tab, a = document.activeElement; resetCache(); F.odSug = null;
      if (t === 'inc' && F.ib || t === 'exec' && (document.fullscreenElement || q('#mgx.big'))) return;
      if (t === 'settings' && (F.setTab !== 'odoo' || a && /INPUT|SELECT/.test(a.tagName))) return;
      if (['inc', 'exec', 'settings'].indexOf(t) < 0) return; if (!first && t !== 'settings') toast('وصلت أرقام أحدث من أودو'); A.render();
    }
    function odPull(y, force) {
      var o = odSt(); o.t[y] = Date.now(); o.busy++;
      return call('fin_odoo', { y: y, cut: odCut(y), force: !!force }, { timeout: 90000 }).then(function (r) {
        o.busy--; if (F.od !== o) return false; o.err = '';
        if (!r.on) { var had = Object.keys(o.y).length; o.on = false; o.y = {}; if (had) { S.set('fin:od', null); odPaint(); } return false; }
        delete r.ok; delete r.server_time; var old = o.y[y], ch = !old || odSig(old) !== odSig(r); o.on = true; o.y[y] = r; S.set('fin:od', o.y); if (ch) odPaint(!old); return ch;
      }, function (e) { o.busy--; if (F.od === o) o.err = e.message || 'تعذّر الاتصال'; throw e; });
    }
    function odTick() {
      if (!F.D || !A.st.user || document.hidden) return; var o = odSt();
      if (!o.read) { o.read = 1; S.get('fin:od').then(function (v) { if (F.od === o && v && typeof v === 'object' && Object.keys(v).length && !Object.keys(o.y).length) { o.y = v; odPaint(true); } }).catch(function () {}).then(odTick); return; }
      if (!navigator.onLine || o.busy) return;
      var y = odYears().filter(function (x) { return !o.t[x] || Date.now() - o.t[x] > OD_MS; })[0]; if (y) odPull(y).then(odTick, function () {});
    }
    setInterval(odTick, 20000); document.addEventListener('visibilitychange', odTick);
    // عمولات المبيعات الداخلية في سراج: أودو يسجلها ضمن «مصروفات البيع والتسويق»، فتُعرف هناك بالمبلغ نفسه
    function odComm(S) {
      var nm = {}, L = []; S.P.ex.forEach(function (e) { e[1].forEach(function (x) { if (/عمول/.test(x[0]) && !/بنك|مصرف|حوال/.test(x[0])) nm[x[0]] = 1; }); });
      T().jl.forEach(function (l) { if (l.k !== 'i' && l.d >= S.P.from && l.d <= S.P.to && l.dr - l.cr && nm[accName(l.a)]) L.push(Math.round((l.dr - l.cr) * 100) / 100); }); return L;
    }
    // قراءتا أودو الآن لسنة، أو null إن لم يُربط أو لم تصل بعد
    function odLive(y, S) {
      var st0 = odSt(), o = st0.y[y], k = 'odl' + y; if (!o) { if (st0.on !== false && !st0.t[y]) { st0.t[y] = 1; setTimeout(odTick, 300); } return null; } if (F.cache[k]) return F.cache[k];
      try { var B = withBr(multiBr() ? '' : '*', function () { return odBuild(o, S, odMap(), odComm(S)); }); B.at = o.at; return (F.cache[k] = B); } catch (e) { if (window.console) console.error(e); st0.err = 'تعذّر حساب أرقام أودو: ' + e.message; return null; }
    }
    function odAt(v) { v = String(v || ''); return N(v.slice(8, 10) + '/' + v.slice(5, 7) + ' ' + v.slice(11, 16)); }

    /* ---------- الإعدادات › ربط أودو ---------- */
    function odJanInfo() {
      var o = odSt().y[2026], d = janData(true); if (!o || !o.jan || !d) return null; var m = Object.assign({}, odMap().m), x = janFromOd(d, o, m), f = function (L, i) { return sum(L, function (r) { return r[i]; }); };
      return { bad: x && x.bad, r: [['فواتير المبيعات والمردودات', d.sales.length, f(d.sales, 4), x && x.d && x.d.sales.length, x && x.d && f(x.d.sales, 4)], ['تكلفة البضاعة المباعة', '', f(d.sales, 5), '', x && x.d && f(x.d.sales, 5)], ['المشتريات', d.purch.length, f(d.purch, 3), x && x.d && x.d.purch.length, x && x.d && f(x.d.purch, 3)], ['أرصدة 31/12 (المخزون والوكلاء)', '', f(d.open.filter(function (r) { return !r[2]; }), 1), '', x && x.d && f(x.d.open.filter(function (r) { return !r[2]; }), 1)]] };
    }
    function odStatus() {
      var o = odSt(), c = F.odCfg, ys = Object.keys(o.y).sort().reverse(); if (!c.on) return '<div class="card od-st off"><h3 class="set-ch">الحالة: غير مرتبط</h3><p class="small muted">أرقام أودو تأتي الآن من آخر ملف محفوظ. اربط حسابك من الأسفل لتصبح مباشرة.</p></div>';
      var h = '<div class="card od-st' + (o.err ? ' bad' : '') + '"><div class="od-h"><h3 class="set-ch">' + (o.err ? 'تعذّرت آخر قراءة' : ys.length ? 'متصل بأودو' : 'مرتبط، بانتظار أول قراءة') + '</h3><button class="btn sm" id="od_now"' + (o.busy ? ' disabled' : '') + '>' + (o.busy ? '<span class="spin"></span> تُقرأ الأرقام…' : 'تحديث الآن') + '</button></div>';
      if (o.err) h += '<div class="msg err">' + esc(o.err) + (ys.length ? '. تبقى آخر أرقام وصلت ظاهرة.' : '') + '</div>';
      h += '<p class="small muted">' + esc(c.cname) + (c.uname ? ' · المستخدم ' + esc(c.uname) : '') + ' · <span dir="ltr">' + esc(c.url.replace('https://', '')) + '</span></p>';
      var kd = c.at ? 90 - Math.floor((Date.now() - d2t(c.at.slice(0, 10))) / 864e5) : 99; if (kd <= 10) h += '<div class="msg warn">' + (kd > 0 ? 'قد تنتهي مدة مفتاح أودو خلال ' + N(kd) + ' أيام' : 'ربما انتهت مدة مفتاح أودو') + ' (حُفظ يوم ' + N(dmy(c.at.slice(0, 10))) + '). أنشئ مفتاحاً جديداً والصقه أدناه.</div>';
      if (ys.length) h += '<div class="ib-tw"><table class="ib-t"><thead><tr><th scope="col">صافي الربح من أودو</th><th scope="col">الجرد المستمر</th><th scope="col">الجرد الدوري</th><th scope="col">آخر قراءة</th></tr></thead><tbody>' + ys.map(function (y) { var B = incAll(+y); return '<tr><th scope="row">' + y + '</th><td>' + (B.live ? fm0(B.O.M.np) : '—') + '</td><td>' + (B.live ? fm0(B.O.P.np) : '—') + '</td><td>' + odAt(o.y[y].at) + '</td></tr>'; }).join('') + '</tbody></table></div><p class="small muted">تُقرأ الأرقام عند فتح المنظومة ثم كل 10 دقائق.</p>';
      return h + '</div>';
    }
    function odFormHTML() {
      var c = F.odCfg, d = F.odDraft || (F.odDraft = { url: c.url, db: c.db, cid: c.cid, key: '' });
      return '<div class="card"><h3 class="set-ch">' + (c.on ? 'تغيير الاتصال' : 'الاتصال بحسابك') + '</h3><div class="od-f"><div class="field"><label class="lbl" for="od_url">عنوان أودو</label><input class="input" id="od_url" dir="ltr" inputmode="url" value="' + esc(d.url) + '"></div>' +
        '<div class="field"><label class="lbl" for="od_key">مفتاح API</label><input class="input" id="od_key" type="password" autocomplete="new-password" spellcheck="false" dir="ltr" value="' + esc(d.key) + '" placeholder="' + (c.on ? 'محفوظ. الصق مفتاحاً جديداً لتغييره' : 'الصق المفتاح هنا') + '"></div></div>' +
        '<details class="od-d"><summary>كيف أنشئ المفتاح في أودو؟</summary><ol><li>افتح أودو واضغط اسمك أعلى الصفحة، ثم «My Preferences» (تفضيلاتي).</li><li>افتح تبويب «Security» (الأمان)، ثم اضغط «Add API Key» (إضافة مفتاح API)، وأدخل كلمة مرورك إن طُلبت.</li><li>اكتب اسماً للمفتاح مثل «التقارير المالية»، واختر المدة 3 أشهر، ثم «Generate Key» (إنشاء المفتاح).</li><li>انسخ المفتاح فوراً لأنه يظهر مرة واحدة، والصقه هنا.</li></ol><p>أطول مدة يسمح بها أودو للمستخدم العادي 3 أشهر. تنبّهك هذه الصفحة قبل انتهائها بعشرة أيام، فتنشئ مفتاحاً جديداً بنفس الخطوات.</p></details>' +
        '<details class="od-d"' + (d.db || Number(d.cid) !== 1 ? ' open' : '') + '><summary>خيارات إضافية</summary><div class="od-f"><div class="field"><label class="lbl" for="od_db">اسم قاعدة البيانات</label><input class="input" id="od_db" dir="ltr" value="' + esc(d.db) + '"><span class="small muted">اتركه فارغاً. يلزم فقط إذا كان العنوان نفسه يضم أكثر من قاعدة.</span></div><div class="field"><label class="lbl" for="od_cid">رقم الشركة في أودو</label><input class="input num" id="od_cid" type="number" min="1" value="' + esc(d.cid) + '"></div></div></details>' +
        '<div id="od_msg"></div><div class="row od-b"><button class="btn primary" id="od_save">اختبار الاتصال وحفظه</button>' + (c.on ? '<button class="btn ghost" id="od_off">إلغاء الربط</button>' : '') + '</div><p class="small muted">يُحفظ المفتاح في خادم المنظومة وحده ولا يعود إلى أي جهاز. المنظومة تقرأ من أودو فقط ولا تضيف فيه أي قيد ولا تعدّله.</p></div>';
    }
    function odMapHTML() {
      var o = odSt(), y = Object.keys(o.y).sort(function (a, b) { return (b === String(execDefY(execYears()))) - (a === String(execDefY(execYears()))) || b - a; })[0]; if (!y) return ''; var R0 = o.y[y], A4 = incAll(+y); if (!A4.live) return '';
      var M = odMap().m, E = F.odEdit || (F.odEdit = {}), SD = A4.S.P, sa = {}, oa = {}, use = {}; SD.ag.forEach(function (a) { sa[a[0]] = a[1] - a[2] - a[3]; }); A4.O.M.ag.forEach(function (a) { oa[a[0]] = a[1] - a[2] - a[3]; });
      var act = {}; [[R0.tr, 2], [R0.ds, 0], [R0.cm, 3]].forEach(function (z) { z[0].forEach(function (x) { if (x[z[1]]) act[x[z[1]]] = 1; }); }); if (R0.jan) R0.jan.sales.forEach(function (x) { act[x[3]] = 1; }); R0.mp.forEach(function (x) { act[x[1]] = 1; });
      var full = A4.O.map, opts = {}; Object.keys(SD.nm).concat(Object.keys(M).map(function (p) { return M[p]; })).forEach(function (c) { if (c && c !== '-') opts[c] = SD.nm[c] || (A4.nm[c] || [])[0] || c; });
      var L = Object.keys(act).map(function (p) { var v = E[p] !== undefined ? E[p] : M[p] !== undefined ? M[p] : full[p] || ''; return { p: p, n: R0.pn[p] || p, v: v, sug: M[p] === undefined && E[p] === undefined && !!full[p], N: oa[full[p] && full[p] !== '-' ? full[p] : 'p' + p] || 0 }; }).sort(function (a, b) { return b.N - a.N; });
      var open = L.filter(function (x) { return !x.v && Math.abs(x.N) > 500; }).length, dirty = Object.keys(E).length || L.some(function (x) { return x.sug; }); L.forEach(function (x) { if (x.v) use[x.v] = 1; });
      F.odML = L;
      return '<div class="card"><h3 class="set-ch">ربط الوكلاء بين أودو وسراج</h3><p class="small muted">الربط يجمع أرقام الوكيل نفسه من النظامين. المقترح محسوب من تطابق صافي المبيعات والاسم.' + (open ? ' <b class="od-w">' + open + ' بلا ربط</b>' : '') + '</p><div class="ib-tw"><table class="ib-t od-m"><thead><tr><th scope="col">الاسم في أودو</th><th scope="col">الحساب في سراج</th><th scope="col">صافي أودو ' + y + '</th><th scope="col">صافي سراج</th></tr></thead><tbody>' + L.map(function (x, i) {
        return '<tr><th scope="row">' + esc(x.n) + '</th><td><select class="input" data-odm="' + i + '" aria-label="حساب ' + esc(x.n) + ' في سراج"><option value="">بلا ربط</option><option value="-"' + (x.v === '-' ? ' selected' : '') + '>ليس وكيلاً</option>' + Object.keys(opts).map(function (c) { return '<option value="' + esc(c) + '"' + (c === x.v ? ' selected' : '') + '>' + esc(opts[c]) + '</option>'; }).join('') + '</select>' + (x.sug ? '<small class="od-s">مقترح</small>' : '') + '</td><td>' + fm0(x.N) + '</td><td>' + (x.v && sa[x.v] !== undefined ? fm0(sa[x.v]) : '—') + '</td></tr>'; }).join('') + '</tbody></table></div>' + (canEdit() ? '<button class="btn' + (dirty ? ' primary' : '') + '" id="od_map"' + (dirty ? '' : ' disabled') + '>حفظ الربط</button>' : '') + (R0.cut ? '<p class="small muted">صافي أودو يشمل ما قبل ' + N(dmy(addD(R0.cut, 1))) + '، وسراج يبدأ من هذا اليوم.</p>' : '') + '</div>';
    }
    function odJanHTML() {
      var J = odJanInfo(); if (!J) return '';
      return '<div class="card"><h3 class="set-ch">يناير 2026 في تقييم النشاط</h3>' + (J.bad ? '<div class="msg warn">لم يُربط: ' + esc(J.bad.filter(function (x, i, a) { return a.indexOf(x) === i; }).join('، ')) + '. تُستعمل أرقام يناير المحفوظة حتى يكتمل الربط.</div>' : '') + '<div class="ib-tw"><table class="ib-t"><thead><tr><th scope="col">البند</th><th scope="col">المحفوظ سابقاً</th><th scope="col">أودو الآن</th><th scope="col">الفرق</th></tr></thead><tbody>' + J.r.map(function (r) { var d = r[4] === undefined || r[4] === null ? null : r[4] - r[2]; return '<tr><th scope="row">' + r[0] + (r[1] ? ' <small>(' + N(r[1]) + (r[3] && r[3] !== r[1] ? ' ← ' + N(r[3]) : '') + ')</small>' : '') + '</th><td>' + fm0(r[2]) + '</td><td>' + (d === null ? '—' : fm0(r[4])) + '</td><td>' + (d === null ? '—' : Math.abs(d) < 0.5 ? 'مطابق' : fm0(d)) + '</td></tr>'; }).join('') + '</tbody></table></div><p class="small muted">تحصيلات يناير وحساب الزهراء يبقيان من الميزان.</p></div>';
    }
    function odooSetHTML() {
      if (F.odCfg === undefined) { F.odCfg = null; call('fin_odoo_cfg').then(function (r) { F.odCfg = r.cfg; if (F.setTab === 'odoo') A.render(); }, function (e) { F.odCfg = { fail: e.message }; if (F.setTab === 'odoo') A.render(); }); }
      var c = F.odCfg; if (!c) return '<div class="card loading"><span class="spin"></span> جارٍ التحميل…</div>'; if (c.fail) return '<div class="card"><div class="msg warn">' + esc(/غير معروف/.test(c.fail) ? 'خادم المنظومة يحتاج تحديثاً قبل ربط أودو.' : c.fail) + '</div><button class="btn sm" id="od_re">إعادة المحاولة</button></div>';
      return odStatus() + (c.on ? odMapHTML() + odJanHTML() : '') + odFormHTML();
    }
    function bindOdoo(m) {
      var b = function (i) { return q('#' + i, m); }, D = F.odDraft, x = b('od_re'); if (x) x.onclick = function () { F.odCfg = undefined; A.render(); };
      [['od_url', 'url'], ['od_db', 'db'], ['od_cid', 'cid'], ['od_key', 'key']].forEach(function (z) { var e = b(z[0]); if (e) e.oninput = function () { D[z[1]] = e.value; }; });
      x = b('od_now'); if (x) x.onclick = function () { busy(x, true); var o = odSt(), ys = odYears(), c = Promise.resolve(); o.err = ''; ys.forEach(function (y) { c = c.then(function () { return odPull(y, true); }); }); c.then(function () { toast('قُرئت أرقام أودو الآن'); A.render(); }, function (e) { toast(e.message, true); A.render(); }); };
      x = b('od_save'); if (x) x.onclick = function () {
        var g = b('od_msg'); g.innerHTML = ''; if (!F.odCfg.on && !D.key.trim()) { g.innerHTML = '<div class="msg err">الصق مفتاح API أولاً</div>'; b('od_key').focus(); return; } busy(x, true);
        call('fin_odoo_save', { url: D.url.trim(), db: D.db.trim(), cid: Number(D.cid) || 1, key: D.key.trim() }, { timeout: 90000 }).then(function (r) { F.odCfg = r.cfg; F.odDraft = null; var o = odSt(); o.on = null; o.err = ''; o.t = {}; toast('اتصلت المنظومة بأودو، وتُقرأ الأرقام الآن'); setTimeout(odTick, 50); A.render(); }, function (e) { busy(x, false); g.innerHTML = '<div class="msg err">' + esc(e.message) + '</div>'; });
      };
      x = b('od_off'); if (x) x.onclick = function () { if (!x.dataset.s) { x.dataset.s = 1; x.textContent = 'تأكيد إلغاء الربط'; x.classList.add('danger'); return; } busy(x, true); call('fin_odoo_save', { off: true }).then(function (r) { F.odCfg = r.cfg; F.odDraft = null; F.od = null; S.set('fin:od', null); odSt().on = false; odSt().read = 1; resetCache(); toast('أُلغي الربط وحُذف المفتاح من الخادم'); A.render(); }, function (e) { busy(x, false); toast(e.message, true); }); };
      qa('[data-odm]', m).forEach(function (s) { s.onchange = function () { F.odEdit[F.odML[s.dataset.odm].p] = s.value; var k = b('od_map'); if (k) { k.disabled = false; k.classList.add('primary'); } }; });
      x = b('od_map'); if (x) x.onclick = function () {
        busy(x, true); var r0 = (F.sysRec || {}).__odmap, M = odMap(), nm = Object.assign({}, M.m); F.odML.forEach(function (l, i) { var v = q('[data-odm="' + i + '"]', m).value; if (v) nm[l.p] = v; else delete nm[l.p]; });
        odMapSave({ v: 1, m: nm, adj: M.adj }).then(function () { F.odEdit = null; toast('حُفظ الربط'); A.render(); }, function (e) { busy(x, false); toast(e.message, true); });
      };
    }
    function odMapSave(def) { var r0 = (F.sysRec || {}).__odmap; return call('fin_report_save', { report: { id: r0 ? r0.id : undefined, name: '__odmap', cat: '__sys', def: def } }).then(function (r) { if (r && r.reports) F.reports = r.reports; S.set('fin:aux', { boxes: F.boxes, reports: allReports(), config: F.config }); resetCache(); }); }
