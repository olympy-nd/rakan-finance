    /* ================= قائمة الدخل بالجرد الدوري مقابل المستمر، وفحص القيود المولدة من الفواتير =================
     * المستمر: تكلفة كل فاتورة كما قيّدها سراج. الدوري: أول المدة + صافي المشتريات − آخر المدة.
     * آخر المدة = كمية كل صنف × متوسط تكلفته المرجح، معاداً احتسابه من بضاعة أول المدة وفواتير الشراء وحدها (مشتريات اليوم قبل مبيعاته). */
    var RECEIPT = 109, PER_ORD = {}, PER_SGN = {};
    [[OPEN_STOCK, 0, 1], [PUR, 1, 1], [RECEIPT, 1, 1], [SRET, 2, 1], [PRET, 3, -1], [SALE, 4, -1], [ISSUE, 5, -1]].forEach(function (x) { PER_ORD[x[0]] = x[1]; PER_SGN[x[0]] = x[2]; });
    var PER_TN = {}; PER_TN[OPEN_STOCK] = 'بضاعة أول المدة'; PER_TN[PUR] = 'مشتريات'; PER_TN[RECEIPT] = 'إدخال'; PER_TN[SRET] = 'مرتجع مبيع'; PER_TN[PRET] = 'مرتجع شراء'; PER_TN[SALE] = 'مبيع'; PER_TN[ISSUE] = 'إخراج';
    function perTime() {
      if (F.cache.perT) return F.cache.perT;
      var by = {}, out = {};
      T().invl.forEach(function (l) { if (!l.v || PER_ORD[l.v.c] === undefined || !l.qb) return; var k = (l.v.br || '') + '|' + l.item; (by[k] = by[k] || []).push(l); });
      Object.keys(by).forEach(function (k) {
        var L = by[k].sort(function (a, b) { return a.d < b.d ? -1 : a.d > b.d ? 1 : PER_ORD[a.v.c] - PER_ORD[b.v.c]; }), q0 = 0, u = 0, pts = [];
        var f = L.filter(function (l) { return (l.v.c === OPEN_STOCK || l.v.c === PUR) && l.tot > 0; })[0]; if (f) u = f.tot / f.qb;
        L.forEach(function (l) {
          var c = l.v.c;
          if ((c === OPEN_STOCK || c === PUR) && l.tot > 0) u = q0 > 0 ? (q0 * u + l.tot) / (q0 + l.qb) : l.tot / l.qb;
          q0 += PER_SGN[c] * l.qb; l._tu = u;
          var n = pts.length - 1; if (n >= 0 && pts[n][0] === l.d) pts[n] = [l.d, q0, u]; else pts.push([l.d, q0, u]);
        });
        out[k] = { k: k, item: k.split('|')[1], L: L, pts: pts };
      });
      return (F.cache.perT = out);
    }
    function perAt(x, d) { var r = [0, 0]; for (var i = 0; i < x.pts.length && x.pts[i][0] <= d; i++) r = [x.pts[i][1], x.pts[i][2]]; return { q: r[0], u: r[1], v: r[0] * r[1] }; }
    // مجاميع كل صنف في الفترة: كميات وقيم، والتكلفة المسجلة والصحيحة
    function perItems(from, to) {
      var key = 'perI:' + from + to; if (F.cache[key]) return F.cache[key];
      var X = perTime(), d0 = addD(from, -1);
      return (F.cache[key] = Object.keys(X).map(function (k) {
        var x = X[k], a = perAt(x, d0), z = perAt(x, to), r = { k: k, item: x.item, oq: a.q, ov: a.v, pq: 0, pv: 0, sq: 0, sv: 0, sc: 0, st: 0, iq: 0, ip: 0, it: 0, cq: z.q, cv: z.v, u: z.u };
        x.L.forEach(function (l) {
          if (l.d < from || l.d > to) return; var c = l.v.c, t = l._tu * l.qb;
          if (c === OPEN_STOCK) { r.oq += l.qb; r.ov += l.tot; } else if (c === PUR) { r.pq += l.qb; r.pv += l.tot; } else if (c === PRET) { r.pq -= l.qb; r.pv -= l.tot; }
          else if (c === SALE) { r.sq += l.qb; r.sv += l.tot; r.sc += l.cost; r.st += t; } else if (c === SRET) { r.sq -= l.qb; r.sv -= l.tot; r.sc -= l.cost; r.st -= t; }
          else if (c === ISSUE) { r.iq += l.qb; r.ip += l.tot; r.it += t; } else { r.iq -= l.qb; r.ip -= l.tot; r.it -= t; }
        });
        return r;
      }).filter(function (r) { return Math.abs(r.oq) + Math.abs(r.pq) + Math.abs(r.sq) + Math.abs(r.iq) + Math.abs(r.cq) > 0.0005; }));
    }
    function perKind(a, l) {
      var n = String(a.name || ''), v = l.src && T().inv[l.src];
      if (String(a.rootCode) === '3') return v && (v.c === ISSUE || v.c === RECEIPT) ? 'iss' : /تكلفة (ال)?(بضاع|مبيع)/.test(n) ? 'cogs' : 'exp';
      return /^(ال)?[إا]يراد/.test(n) ? 'inc' : /تكلف/.test(n) ? 'cogs' : /مردود|مرتجع/.test(n) ? 'ret' : /خصم|حسم|تخفيض/.test(n) ? 'disc' : 'sales';
    }
    // القائمة بالطريقتين. المشتريات في الدوري من قيود الشراء، فلا تدخل «فواتير الشراء» التي طرفها حساب المخزون نفسه (فائض جرد).
    // كل القيم موجبة بطبيعتها
    function perPL(from, to) {
      var key = 'perP:' + from + to; if (F.cache[key]) return F.cache[key];
      var s = { sales: 0, ret: 0, disc: 0, cogs: 0, inc: 0, iss: 0, exp: 0 }, ex = {}, ic = {}, A = T().acc;
      T().jl.forEach(function (l) {
        if (l.d < from || l.d > to) return; var a = A[l.a]; if (!a) return; var rc = String(a.rootCode); if (rc !== '3' && rc !== '4') return;
        var k = perKind(a, l), v = k === 'sales' || k === 'inc' ? l.cr - l.dr : l.dr - l.cr; s[k] += v;
        if (k === 'exp') ex[l.a] = (ex[l.a] || 0) + v; if (k === 'inc') ic[l.a] = (ic[l.a] || 0) + v;
      });
      var sid = {}; evStockIds().forEach(function (x) { sid[x] = 1; });
      var g = { open: 0, pur: 0, man: 0, close: 0 };
      T().jl.forEach(function (l) {
        if (!sid[l.a] || l.d > to) return; var v = l.dr - l.cr, i = l.src && T().inv[l.src]; g.close += v;
        if (l.d < from || !i && (l.k === 'o' || String(l.bt).replace(/^B\d+-/, '') === '11')) g.open += v; else if (i && (i.c === PUR || i.c === PRET)) g.pur += v; else if (!i) g.man += v;
      });
      var I = perItems(from, to), b = { open: sum(I, 'ov'), pur: g.pur, close: sum(I, 'cv'), iss: sum(I, 'it') };
      var net = s.sales - s.ret - s.disc, a = { used: g.open + g.pur + g.man - g.close, cogs: s.cogs, iss: s.iss };
      b.used = b.open + b.pur - b.close; b.cogs = b.used - b.iss;
      a.gp = net - a.cogs; b.gp = net - b.cogs; a.np = a.gp + s.inc - s.exp - a.iss; b.np = b.gp + s.inc - s.exp - b.iss;
      return (F.cache[key] = { s: s, net: net, g: g, a: a, b: b, ex: ex, ic: ic, I: I });
    }
    // أسطر تكلفتها المسجلة تبعد عن المتوسط الصحيح أكثر من 2% ودينار
    function perLines(from, to, item) {
      var X = perTime(), out = [];
      Object.keys(X).forEach(function (k) {
        if (item && k !== item) return;
        X[k].L.forEach(function (l) {
          if (l.d < from || l.d > to || [SALE, SRET, ISSUE].indexOf(l.v.c) < 0) return;
          var f = (T().item[l.item] || {}).f || 1, t = l._tu * l.qb, p = l.v.c === ISSUE ? l.tot : l.cost, d = (t - p) * (l.v.c === SRET ? -1 : 1);
          out.push({ d: l.d, typ: PER_TN[l.v.c], no: l.v.no, cu: l.v.c === ISSUE ? l.v.note || '—' : l.v.name, item: itemName(l.item), q: l.qb / f, pu: p / l.qb * f, tu: l._tu * f, p: p, t: t, df: d, bad: Math.abs(t - p) > 1 && Math.abs(t - p) > Math.abs(t) * 0.02 });
        });
      });
      return out.sort(function (a, b) { return Math.abs(b.df) - Math.abs(a.df); });
    }
    var PER_LC = function () { return [C('d', 'التاريخ'), C('typ', 'النوع'), C('no', 'الرقم'), C('cu', 'العميل / البيان', 'long'), C('item', 'الصنف', 'long'), C('q', 'الكمية', 'qty'), C('pu', 'تكلفة الوحدة في القيد', 'money'), C('tu', 'التكلفة الصحيحة', 'money'), C('p', 'قيمة القيد', 'money'), C('t', 'القيمة الصحيحة', 'money'), C('df', 'تكلفة ناقصة (زائدة −)', 'money')]; };
    // فحص كل فاتورة مع قيدها
    function perTests(from, to) {
      var key = 'perC:' + from + to; if (F.cache[key]) return F.cache[key];
      var by = {}, A = T().acc, sid = {}, cust = {}; evStockIds().forEach(function (x) { sid[x] = 1; }); recvIds().forEach(function (x) { cust[x] = 1; });
      T().jl.forEach(function (l) { if (l.src && T().inv[l.src]) (by[l.src] = by[l.src] || []).push(l); });
      var R0 = F.D.invs.filter(function (v) { return v.d >= from && v.d <= to && PER_ORD[v.c] !== undefined; }).map(function (v) {
        var L = by[v.id] || [], x = { v: v, c: v.c, n: L.length, net: v.net, cost: v.cost, sal: 0, disc: 0, cogs: 0, stk: 0, exp: 0, bal: 0, cus: 0, jd: L[0] ? L[0].d : '' };
        L.forEach(function (l) {
          var a = A[l.a] || {}, w = l.dr - l.cr, rc = String(a.rootCode); x.bal += w;
          if (sid[l.a]) x.stk += w; else if (cust[l.a]) x.cus += w;
          if (rc === '4') { var k = perKind(a, l); if (k === 'cogs') x.cogs += w; else if (k === 'disc') x.disc += w; else x.sal -= w; } else if (rc === '3') x.exp += w;
        });
        return x;
      });
      var is = function () { var c = [].slice.call(arguments); return function (x) { return c.indexOf(x.c) >= 0; }; }, sg = function (x) { return x.c === SRET ? -1 : 1; }, far = function (a, b) { return Math.abs(a - b) > 0.05; };
      var defs = [
        ['فواتير بلا قيد محاسبي (لها قيمة أو تكلفة)', is(SALE, SRET, PUR, PRET, ISSUE), function (x) { return !x.n && Math.abs(x.net) + Math.abs(x.cost) > 0.01 && Math.abs(x.net); }, 'كل فاتورة بقيمة يجب أن يتولد منها قيد'],
        ['قيمة المبيعات في القيد تساوي قيمة الفاتورة', is(SALE, SRET), function (x) { return x.n && far(x.sal * sg(x) - x.disc * sg(x), x.net) && x.sal * sg(x) - x.disc * sg(x) - x.net; }, 'المبيعات (ناقص الخصم) في القيد = صافي الفاتورة'],
        ['تكلفة المبيعات في القيد تساوي تكلفة أسطر الفاتورة', is(SALE, SRET), function (x) { return x.n && far(x.cogs * sg(x), x.cost) && x.cogs * sg(x) - x.cost; }, 'من حساب تكلفة البضاعة المباعة'],
        ['التكلفة المدينة تساوي المخزون الدائن', is(SALE, SRET), function (x) { return x.n && far(x.cogs, -x.stk) && x.cogs + x.stk; }, 'من حـ/ تكلفة البضاعة إلى حـ/ المخزون بالمبلغ نفسه'],
        ['القيد متوازن', is(SALE, SRET, PUR, PRET, ISSUE, RECEIPT), function (x) { return far(x.bal, 0) && x.bal; }, 'مجموع المدين = مجموع الدائن'],
        ['تاريخ القيد هو تاريخ الفاتورة', is(SALE, SRET, PUR, PRET, ISSUE), function (x) { return x.n && x.jd !== x.v.d && (x.net || x.cost); }, 'اختلافه ينقل الربح من شهر إلى شهر'],
        ['تكلفة الوحدة في القيد هي المتوسط الصحيح', is(SALE, SRET), function (x) { var t = 0, b = 0; x.v.lines.forEach(function (l) { if (!l.qb || l._tu === undefined) return; var d = l._tu * l.qb - l.cost; if (Math.abs(d) > 1 && Math.abs(d) > Math.abs(l._tu * l.qb) * 0.02) { b = 1; t += d; } }); return b && t * sg(x); }, 'الفرق = تكلفة ناقصة في القيد (بالسالب: زائدة)'],
        ['البيع بأقل من التكلفة المسجلة', is(SALE), function (x) { return x.net > 0.01 && x.cost > x.net + 1 && x.net - x.cost; }, 'خسارة في الفاتورة نفسها: راجع السعر أو التكلفة'],
        ['فاتورة الشراء طرفها مورد', is(PUR, PRET), function (x) { return Math.abs(x.cus) > 0.05 ? Math.abs(x.cus) : x.n && Math.abs(x.net) > 1 && Math.abs(x.stk) < 0.05 && Math.abs(x.net); }, 'شراء قُيّد على حساب عميل (غالباً مرتجع مبيع)، أو على حساب المخزون نفسه (فائض جرد سُجّل شراءً)'],
        ['الإخراج (تالف وعينات) مقيّد بالتكلفة', is(ISSUE), function (x) { var t = 0; x.v.lines.forEach(function (l) { t += (l._tu || 0) * l.qb; }); return Math.abs(x.exp - t) > 1 && Math.abs(x.exp - t) > t * 0.02 && x.exp - t; }, 'الفرق = مصروف زائد عن تكلفة البضاعة، لأن القيد بسعر آخر غير التكلفة']
      ];
      perTime();
      var out = defs.map(function (D, i) {
        var S0 = R0.filter(D[1]), bad = S0.map(function (x) { var w = D[2](x); return w ? { x: x, w: Number(w) || 0 } : null; }).filter(Boolean);
        return { i: i, name: D[0], why: D[3], n: S0.length, bad: bad, w: sum(bad, 'w') };
      });
      // رصيد المخزون في الدفاتر آخر المدة مقابل كميات الأصناف بتكلفتها الصحيحة
      var P0 = perPL(from, to), gap = P0.g.close - P0.b.close;
      out.push({ i: defs.length, name: 'رصيد المخزون في الدفاتر يساوي كميات الأصناف × تكلفتها', why: 'الفرق = ربح أو خسارة لم تظهر في قائمة الدخل، باقية في حساب المخزون', n: P0.I.length, stock: 1, bad: Math.abs(gap) > 1 ? P0.I.filter(function (r) { return Math.abs(r.st - r.sc) > 1; }) : [], w: gap });
      // بضاعة أول المدة: القيد مقابل الفواتير
      var op = F.D.invs.filter(function (v) { return v.c === OPEN_STOCK && v.d >= from && v.d <= to; });
      if (op.length) {
        var oe = T().jl.filter(function (l) { return sid[l.a] && l.d >= from && l.d <= to && (l.k === 'o' || String(l.bt).replace(/^B\d+-/, '') === '11') && !(l.src && T().inv[l.src]); }), used = {}, bd = [];
        oe.forEach(function (l) { var m = op.filter(function (v) { return !used[v.id] && !far(v.net, l.dr - l.cr); })[0]; if (m) used[m.id] = 1; else bd.push(l); });
        var left = op.filter(function (v) { return !used[v.id]; });
        out.push({ i: defs.length + 1, name: 'بضاعة أول المدة: القيد الافتتاحي يساوي الفواتير', why: 'الفرق = مخزون في الدفاتر بلا بضاعة مقابلة', n: op.length, open: { bd: bd, left: left }, bad: left.length || bd.length ? [1] : [], w: oe.reduce(function (s, l) { return s + l.dr - l.cr; }, 0) - sum(op, 'net') });
      }
      return (F.cache[key] = out);
    }
    R.income_per = { cat: 'stmt', name: 'قائمة الدخل بالجرد الدوري (مقابل المستمر)', desc: 'الربح بطريقة أول المدة + المشتريات − آخر المدة، بجانب الربح كما قيّدته الفواتير، مع فحص القيود المولدة منها وتكلفة كل صنف',
      params: ['period'],
      sel: [['view', 'العرض', [['stmt', 'قائمة الدخل بالطريقتين'], ['month', 'شهراً بشهر'], ['item', 'تكلفة كل صنف'], ['lines', 'فواتير تكلفتها غير صحيحة'], ['check', 'فحص قيود الفواتير']]]],
      run: function (p) {
        var view = p.view || 'stmt', X = perPL(p.from, p.to), s = X.s, g = X.g, a = X.a, b = X.b;
        var kpis = [{ l: 'صافي الربح بالجرد المستمر', v: a.np, t: 'money', bad: a.np < 0, s: 'كما في الدفاتر' }, { l: 'صافي الربح بالجرد الدوري', v: b.np, t: 'money', bad: b.np < 0, s: 'أول المدة + المشتريات − آخر المدة' }, { l: 'الفرق', v: b.np - a.np, t: 'money', bad: b.np < a.np, s: 'أثر تصحيح التكلفة' }];
        var nt = 'الجرد المستمر كما قيّده سراج مع كل فاتورة. الدوري: آخر المدة = كمية كل صنف × متوسط تكلفته المرجح من بضاعة أول المدة وفواتير الشراء.';
        if (view === 'month') {
          var rows = evMonths(p.from, p.to).map(function (m) { var c = evClip(m, p.from, p.to), y = perPL(c[0], c[1]); return { name: monthLabel(m), net: y.net, ca: y.a.cogs, cb: y.b.cogs, ga: y.a.gp, gb: y.b.gp, na: y.a.np, nb: y.b.np, df: y.b.np - y.a.np }; });
          var cols = [C('name', 'الشهر'), C('net', 'صافي المبيعات', 'money'), C('ca', 'تكلفة المبيعات: مستمر', 'money'), C('cb', 'تكلفة المبيعات: دوري', 'money'), C('ga', 'مجمل الربح: مستمر', 'money'), C('gb', 'مجمل الربح: دوري', 'money'), C('na', 'صافي الربح: مستمر', 'money'), C('nb', 'صافي الربح: دوري', 'money'), C('df', 'الفرق', 'money')];
          return withNote({ title: 'قائمة الدخل شهراً بشهر: المستمر مقابل الدوري', kpis: kpis, cols: cols, rows: rows, total: sumRow(rows, cols), chart: { type: 'bar', x: 'name', y: ['na', 'nb'], yl: ['مستمر', 'دوري'] }, note: nt }, p);
        }
        if (view === 'item') {
          var ri = X.I.map(function (r) { var f = (T().item[r.item] || {}).f || 1; return { name: itemName(r.item), oq: r.oq / f, ov: r.ov, pq: r.pq / f, pv: r.pv, sq: r.sq / f, iq: r.iq / f, cq: r.cq / f, u: r.u * f, cv: r.cv, sc: r.sc, st: r.st, df: r.st - r.sc, _dr: 'it:' + r.k }; }).sort(function (x, y) { return Math.abs(y.df) - Math.abs(x.df); });
          var ci = [C('name', 'الصنف', 'long'), C('oq', 'أول المدة: كمية', 'qty'), C('ov', 'أول المدة: قيمة', 'money'), C('pq', 'صافي المشتريات: كمية', 'qty'), C('pv', 'صافي المشتريات: قيمة', 'money'), C('sq', 'صافي المبيع: كمية', 'qty'), C('iq', 'تالف وعينات: كمية', 'qty'), C('cq', 'آخر المدة: كمية', 'qty'), C('u', 'متوسط تكلفة الوحدة', 'money'), C('cv', 'آخر المدة: قيمة', 'money'), C('sc', 'تكلفة المبيعات في القيود', 'money'), C('st', 'التكلفة الصحيحة', 'money'), C('df', 'تكلفة ناقصة (زائدة −)', 'money')];
          return withNote({ title: 'تكلفة المبيعات لكل صنف: المسجلة والصحيحة', kpis: kpis, cols: ci, rows: ri, total: sumRow(ri, ci.filter(function (c) { return c.k !== 'u'; })), note: 'اضغط أي صنف لعرض فواتيره وتكلفة الوحدة في كل قيد. ' + nt }, p);
        }
        if (view === 'lines') {
          var al = perLines(p.from, p.to), bl = al.filter(function (r) { return r.bad; }), cl = PER_LC(), tl = sumRow(bl, cl.filter(function (c) { return ['p', 't', 'df'].indexOf(c.k) >= 0; })); tl.d = 'الإجمالي'; tl.name = undefined;
          return withNote({ title: 'أسطر تكلفتها في القيد تختلف عن المتوسط الصحيح', kpis: [{ l: 'أسطر مفحوصة', v: al.length, t: 'int' }, { l: 'تكلفتها غير صحيحة', v: bl.length, t: 'int', bad: bl.length > 0 }, { l: 'صافي التكلفة الناقصة', v: sum(bl, 'df'), t: 'money' }], cols: cl, rows: bl, total: tl, note: 'تظهر الأسطر التي يبعد سعرها عن المتوسط الصحيح أكثر من 2%. الإخراج يُقارن فيه مبلغ القيد بالتكلفة.' }, p);
        }
        if (view === 'check') {
          var tt = perTests(p.from, p.to);
          return withNote({ title: 'فحص القيود المولدة من الفواتير', cols: [C('name', 'الفحص', 'long'), C('n', 'عدد المفحوص', 'int'), C('ok', 'سليم', 'int'), C('bad', 'فيه فرق', 'int'), C('w', 'قيمة الفرق', 'money'), C('why', 'ماذا يعني', 'long')],
            rows: tt.map(function (t) { var n = t.open ? t.open.left.length : t.bad.length; return { name: t.name, n: t.n, ok: t.n - n, bad: n, w: t.w, why: t.why, _b: n > 0, _hl: n > 0, _dr: n ? 't:' + t.i : undefined }; }), note: 'اضغط أي فحص فيه فرق لعرض فواتيره.' }, p);
        }
        var rw = [], add = function (n, va, vb, o) { rw.push(Object.assign({ name: n, a: va, b: vb, df: va === '' || vb === '' ? '' : vb - va }, o || {})); }, B = { _b: true }, H = { _b: true, _hl: true }, L1 = { _lvl: 1 };
        add('المبيعات', s.sales, s.sales); add('ناقص: مردودات المبيعات', s.ret, s.ret, L1); if (Math.abs(s.disc) > 0.0005) add('ناقص: الخصم المسموح به', s.disc, s.disc, L1);
        add('صافي المبيعات', X.net, X.net, B);
        add('بضاعة أول المدة', g.open, b.open, L1); add('زائد: صافي المشتريات', g.pur, b.pur, L1); if (Math.abs(g.man) > 0.0005) add('زائد: قيود يدوية على المخزون', g.man, 0, L1);
        add('ناقص: بضاعة آخر المدة', g.close, b.close, L1); add('تكلفة البضاعة التي خرجت من المخزن', a.used, b.used, B);
        add('ناقص: تالف وعينات ودعاية (ضمن المصروفات)', a.iss, b.iss, L1); add('تكلفة المبيعات', a.cogs, b.cogs, B);
        add('مجمل الربح', a.gp, b.gp, H);
        Object.keys(X.ic).forEach(function (id) { if (Math.abs(X.ic[id]) > 0.0005) add('إيراد آخر: ' + accName(id), X.ic[id], X.ic[id], { _lvl: 1, _acc: id }); });
        add('تالف وعينات ودعاية من المخزن', a.iss, b.iss, L1);
        Object.keys(X.ex).filter(function (id) { return Math.abs(X.ex[id]) > 0.0005; }).sort(function (x, y) { return X.ex[y] - X.ex[x]; }).forEach(function (id) { add(accName(id), X.ex[id], X.ex[id], { _lvl: 1, _acc: id }); });
        add('مجموع المصروفات', s.exp + a.iss, s.exp + b.iss, B); add(b.np >= 0 ? 'صافي الربح' : 'صافي الخسارة', a.np, b.np, H);
        return withNote({ title: 'قائمة الدخل: الجرد المستمر والجرد الدوري', kpis: kpis, cols: [C('name', 'البند', 'long'), C('a', 'الجرد المستمر (كما في الدفاتر)', 'money'), C('b', 'الجرد الدوري', 'money'), C('df', 'الفرق', 'money')], rows: rw, note: nt }, p);
      },
      drill: function (p, key) {
        var k = key.split(':');
        if (k[0] === 'it') { var id = key.slice(3), rr = perLines(p.from, p.to, id).sort(function (a, b) { return a.d < b.d ? -1 : 1; }), c = PER_LC(), t = sumRow(rr, c.filter(function (x) { return ['p', 't', 'df'].indexOf(x.k) >= 0; })); t.d = 'الإجمالي'; return { title: itemName(id.split('|')[1]) + ': تكلفة الوحدة في كل فاتورة', how: ['التكلفة الصحيحة هي المتوسط المرجح من بضاعة أول المدة وفواتير الشراء حتى يوم الفاتورة.'], cols: c, rows: rr, total: t }; }
        var x = perTests(p.from, p.to)[+k[1]]; if (!x) return null;
        if (x.stock) { var iv = R.income_per.run({ from: p.from, to: p.to, view: 'item' }); return { title: 'المخزون في الدفاتر مقابل الأصناف', how: ['الفرق ' + fm(x.w) + ': رصيد الدفاتر ناقص (كمية آخر المدة × متوسط التكلفة). التفصيل أدناه: أثر تكلفة المبيعات المسجلة لكل صنف.'], cols: iv.cols, rows: iv.rows, total: iv.total }; }
        if (x.open) return { title: x.name, how: ['<b>الفرق ' + fm(x.w) + '</b>: ' + x.why], cols: [C('src', 'المصدر'), C('name', 'البيان', 'long'), C('v', 'المبلغ', 'money')], rows: x.open.bd.map(function (l) { return { src: 'القيد الافتتاحي ' + (l.no || ''), name: l.ld || l.ed, v: l.dr - l.cr }; }).concat(x.open.left.map(function (v) { return { src: 'فاتورة أول المدة ' + v.no, name: v.note || '—', v: v.net }; })) };
        var rs = x.bad.map(function (y) { return { d: y.x.v.d, typ: PER_TN[y.x.c], no: y.x.v.no, cu: y.x.c === ISSUE ? y.x.v.note || '—' : y.x.v.name, net: y.x.net, cost: y.x.cost, w: y.w }; }).sort(function (a, b) { return Math.abs(b.w) - Math.abs(a.w); });
        var cs = [C('d', 'التاريخ'), C('typ', 'النوع'), C('no', 'الرقم'), C('cu', 'الطرف / البيان', 'long'), C('net', 'قيمة الفاتورة', 'money'), C('cost', 'تكلفتها المسجلة', 'money'), C('w', 'الفرق', 'money')], tt2 = sumRow(rs, cs); tt2.d = 'الإجمالي';
        return { title: x.name, how: [x.why], cols: cs, rows: rs, total: tt2 };
      } };
