    /* ===================== المندوبون وفئاتهم (جملة، تجزئة، أسواق…) =====================
       المندوب لكل فاتورة يُحدَّد حسب الإعداد (الفاتورة، ثم عميلها، ثم المخزن، ثم المستخدم).
       الفئة من «مجموعات المندوبين» في سراج، أو مما تحدده في الإعدادات ← المندوبون وفئاتهم. */
    (function () {
      var ai = CATS.map(function (c) { return c[0]; }).indexOf('sales');
      CATS.splice(ai + 1, 0, ['reps', 'المندوبون وفئاتهم']);
    })();
    if (R.sales_rep) R.sales_rep.cat = 'reps';
    if (R.sales_reps_card) R.sales_reps_card.cat = 'reps';
    var REP_F = ['ag', 'cat', 'cust', 'item', 'st', 'xcust', 'xitem', 'xcat'];
    if (R.sales_reps_card) R.sales_reps_card.fdims = REP_F;
    function ok0(x) { return x && x !== '0' && T().ag[x] ? x : ''; }
    // التحصيل لكل مندوب — من محرّك التحصيل الموحّد (collNetItems): نفس أرقام تقارير التحصيل العامة وقواعد الإعدادات.
    // المندوب: مندوب السند، وإلا مندوب العميل، وإلا مندوب المستخدم (repOfColl). rv = recvFor(تصفية التقرير)
    // { مندوب: { v: التحصيل، r: المردود للعملاء، net: صافي التحصيل، n: {سندات التحصيل} } }
    function repCollections(from, to, rv) {
      var by = {};
      collNetItems(from, to, rv).forEach(function (o) {
        var r = by[o.rep] || (by[o.rep] = { v: 0, r: 0, net: 0, n: {} });
        r.v += o.c; r.r += o.r; r.net += o.net; if (o.c > 0.0005) r.n[o.e] = 1;
      });
      return by;
    }
    function custDebtByRep(asof, rv) {
      var by = {};
      (rv || recvIds()).forEach(function (a) { var b = balance([a], null, asof).close; if (Math.abs(b) < 0.005) return; var r = F.D.repOfCust[a] || '0'; var o = by[r] || (by[r] = { v: 0, n: 0, list: [] }); o.v += b; o.n++; o.list.push({ a: a, v: b }); });
      return by;
    }
    // تجميع المبيعات حسب مفتاح، مع مؤشرات المندوب الكاملة
    function repAgg(p, keyFn, nameFn) {
      var g = {};
      facts('s', p.from, p.to, p.flt).forEach(function (x) {
        var k = keyFn(x), r = g[k] || (g[k] = { k: k, name: nameFn(x), sales: 0, ret: 0, profit: 0, cost: 0, qty: 0, inv: {}, cust: {}, items: {}, reps: {}, days: {}, rinv: {} });
        if (x.s > 0) { r.sales += x.val; r.inv[x.v.id] = 1; r.cust[x.v.ck] = 1; r.items[x.l.item] = 1; r.days[x.d] = 1; } else { r.ret += x.val; r.rinv[x.v.id] = 1; }
        r.profit += x.s * x.profit; r.cost += x.s * x.cost; r.qty += x.s * x.qty; r.reps[x.v.ag] = 1;
      });
      return Object.keys(g).map(function (k) {
        var r = g[k], n = Object.keys(r.inv).length;
        return { k: k, name: r.name, net: r.sales - r.ret, sales: r.sales, ret: r.ret, rp: pct(r.ret, r.sales), profit: r.profit, margin: pct(r.profit, r.sales - r.ret), qty: r.qty,
          n: n, rn: Object.keys(r.rinv).length, cust: Object.keys(r.cust).length, items: Object.keys(r.items).length, reps: Object.keys(r.reps).filter(function (x) { return x !== '0'; }).length,
          days: Object.keys(r.days).length, avg: n ? r.sales / n : 0 };
      });
    }
    function shareOf(rows, k, out) { var t = sum(rows, k); rows.forEach(function (r) { r[out || 'share'] = pct(r[k], t); }); return rows; }
    function repRows(p) { return repAgg(p, function (x) { return x.v.ag || '0'; }, function (x) { return repName(x.v.ag); }); }
    function catRows(p) { return repAgg(p, function (x) { return repCat(x.v.ag); }, function (x) { return repCat(x.v.ag); }); }
    var MEAS = { net: ['صافي المبيعات', 'money'], profit: ['مجمل الربح', 'money'], qty: ['الكمية', 'qty'], n: ['عدد الفواتير', 'int'] };
    function repPivot(p, rowK, rowN, colK, colN, meas, colSort) {
      var g = {}, cs = {}, m = MEAS[meas] ? meas : 'net', seenInv = {};
      facts('s', p.from, p.to, p.flt).forEach(function (x) {
        var rk = rowK(x), ck = colK(x), r = g[rk] || (g[rk] = { name: rowN(x), tot: 0 }), v;
        if (m === 'n') { var key = rk + '|' + ck + '|' + x.v.id; if (x.s < 0 || seenInv[key]) return; seenInv[key] = 1; v = 1; }
        else v = m === 'net' ? x.s * x.val : m === 'profit' ? x.s * x.profit : x.s * x.qty;
        r['c_' + ck] = (r['c_' + ck] || 0) + v; r.tot += v;
        if (!cs[ck]) cs[ck] = { k: ck, name: colN(x), v: 0 }; cs[ck].v += Math.abs(v);
      });
      var cols0 = Object.keys(cs).map(function (k) { return cs[k]; });
      cols0.sort(colSort || function (a, b) { return b.v - a.v; });
      cols0 = cols0.slice(0, 30);
      var rows = Object.keys(g).map(function (k) { return g[k]; }).sort(function (a, b) { return b.tot - a.tot; });
      var t = MEAS[m][1], cols = [C('name', '')].concat(cols0.map(function (c) { return C('c_' + c.k, c.name, t); })).concat([C('tot', 'الإجمالي', t)]);
      return { cols: cols, rows: rows, total: sumRow(rows, cols) };
    }
    var monthSort = function (a, b) { return a.k < b.k ? -1 : 1; };

    /* ---------- حسب المندوب ---------- */
    R.reps_summary = { cat: 'reps', name: 'ملخص أداء المناديب الشامل', desc: 'لكل مندوب: الفئة والمبيعات والمرتجعات والربح والهامش والفواتير والعملاء والأصناف وأيام العمل والتحصيل ونسبته', params: ['period', 'flt'], fdims: REP_F,
      run: function (p) {
        var rows = shareOf(repRows(p), 'net'), coll = repCollections(p.from, p.to, recvFor(p.flt));
        rows.forEach(function (r) { r.cat = repCat(r.k); r.coll = (coll[r.k] || {}).v || 0; r.cr = pct(r.coll, r.net); });
        rows.sort(function (a, b) { return b.net - a.net; });
        var cols = [C('name', 'المندوب'), C('cat', 'الفئة'), C('net', 'صافي المبيعات', 'money'), C('share', 'الحصة', 'pct'), C('ret', 'المرتجعات', 'money'), C('rp', 'المرتجعات %', 'pct'), C('profit', 'مجمل الربح', 'money'), C('margin', 'الهامش', 'pct'),
          C('n', 'الفواتير', 'int'), C('avg', 'متوسط الفاتورة', 'money'), C('cust', 'العملاء', 'int'), C('items', 'الأصناف', 'int'), C('days', 'أيام البيع', 'int'), C('coll', 'التحصيل', 'money'), C('cr', 'التحصيل/المبيعات', 'pct')];
        var t = sumRow(rows, cols); t.share = 100; t.margin = pct(t.profit, t.net); t.rp = pct(t.ret, sum(rows, 'sales')); t.cr = pct(t.coll, t.net); t.cat = '';
        return withNote({ cols: cols, rows: rows, total: t, chart: { type: 'hbar', x: 'name', y: ['net'], yl: ['صافي المبيعات'], limit: 15 } }, p);
      } };
    R.reps_profile = { cat: 'reps', name: 'بطاقة مندوب تفصيلية', desc: 'كل شيء عن مندوب واحد: مؤشراته، ومبيعاته الشهرية، وأعلى عملائه وأصنافه، وتحصيله ومديونية عملائه', params: ['period', 'rep'],
      run: function (p) {
        var id = p.rep || Object.keys(T().ag)[0];
        if (!id) return emptyR('لا يوجد مناديب في سراج');
        var pf = Object.assign({}, p, { flt: { ag: ['@' + id] } }), s = repRows(pf).filter(function (r) { return r.k === id; })[0] || { net: 0, profit: 0, n: 0, cust: 0, items: 0, ret: 0, sales: 0, days: 0, avg: 0, margin: 0, rp: 0 };
        var coll = (repCollections(p.from, p.to)[id] || {}).v || 0, debt = custDebtByRep(p.to)[id] || { v: 0, n: 0 };
        var all = sum(repRows(p), 'net');
        var rows = [{ name: 'المؤشرات', _b: true, _hl: true }];
        [['صافي المبيعات', s.net, 'm'], ['حصته من مبيعات الشركة', pct(s.net, all), 'p'], ['المرتجعات', s.ret, 'm'], ['نسبة المرتجعات', s.rp, 'p'], ['مجمل الربح', s.profit, 'm'], ['هامش الربح', s.margin, 'p'],
          ['عدد الفواتير', s.n, 'n'], ['متوسط الفاتورة', s.avg, 'm'], ['العملاء', s.cust, 'n'], ['الأصناف المباعة', s.items, 'n'], ['أيام البيع', s.days, 'n'], ['التحصيل', coll, 'm'], ['التحصيل/المبيعات', pct(coll, s.net), 'p'],
          ['مديونية عملائه الآن', debt.v, 'm'], ['عدد عملائه المدينين', debt.n, 'n']].forEach(function (k) { rows.push({ name: k[0], v: k[1], _fmt: k[2] === 'p' ? 'pct' : k[2] === 'n' ? 'int' : undefined }); });
        rows.push({ name: 'المبيعات الشهرية', _b: true, _hl: true });
        monthsOf(p).forEach(function (x) { var st = salesStats(x.a, x.b, pf.flt); rows.push({ name: x.label, v: st.net, b: st.profit, c: st.n }); });
        rows.push({ name: 'أعلى 10 عملاء', _b: true, _hl: true });
        salesBy(pf, function (x) { return x.v.ck; }, function (x) { return x.v.name; }).sort(function (a, b) { return b.net - a.net; }).slice(0, 10).forEach(function (r) { rows.push({ name: r.name, v: r.net, b: r.profit, c: r.n }); });
        rows.push({ name: 'أعلى 10 أصناف', _b: true, _hl: true });
        salesBy(pf, function (x) { return x.l.item; }, function (x) { return itemName(x.l.item); }).sort(function (a, b) { return b.net - a.net; }).slice(0, 10).forEach(function (r) { rows.push({ name: r.name, v: r.net, b: r.profit, c: r.qty }); });
        var res = { cols: [C('name', ''), C('v', 'القيمة', 'money'), C('b', 'مجمل الربح', 'money'), C('c', 'العدد/الكمية', 'qty')], rows: rows, subtitle: repName(id) + ' · ' + repCat(id) };
        return withNote(res, p);
      } };
    R.reps_month = { cat: 'reps', name: 'المناديب شهرياً', desc: 'جدول: صف لكل مندوب وعمود لكل شهر، بالقيمة أو الربح أو الكمية أو عدد الفواتير أو التحصيل أو صافي التحصيل', params: ['period', 'rmeas', 'flt'], fdims: REP_F,
      rmeasX: [['coll', 'التحصيل'], ['ncoll', 'صافي التحصيل']],
      run: function (p) {
        if (p.rmeas === 'coll' || p.rmeas === 'ncoll') return collMonthPivot(p, p.rmeas === 'coll' ? 'c' : 'net');
        var r = repPivot(p, function (x) { return x.v.ag || '0'; }, function (x) { return repName(x.v.ag); }, function (x) { return x.d.slice(0, 7); }, function (x) { return monthLabel(x.d.slice(0, 7)); }, p.rmeas, monthSort); r.cols[0].l = 'المندوب'; r.chart = r.rows.length > 1 ? { type: 'hbar', x: 'name', y: ['tot'], yl: ['الإجمالي'] } : null; return withNote(r, p); } };
    var NETCOLL_NOTE = 'التحصيل = ما دخل صندوقاً أو مصرفاً مقابل حساب عميل · المردود للعملاء = ما خرج من صندوق أو مصرف إلى حساب عميل (من مجموعة العملاء فقط) · صافي التحصيل = التحصيل − المردود · بقواعد التحصيل في الإعدادات (الحسابات الإضافية والمستبعدة) · المندوب: مندوب السند، وإلا مندوب العميل (تعريفه أو آخر فاتورة له)';
    // صف لكل مندوب وعمود لكل شهر: التحصيل (c) أو صافي التحصيل (net)
    function collMonthPivot(p, k) {
      var g = {}, ms = {};
      collNetItems(p.from, p.to, recvFor(p.flt)).forEach(function (o) {
        var m = o.d.slice(0, 7), r = g[o.rep] || (g[o.rep] = { name: repName(o.rep === '0' ? '' : o.rep), cat: repCat(o.rep), tot: 0 });
        r['c_' + m] = (r['c_' + m] || 0) + o[k]; r.tot += o[k]; ms[m] = 1;
      });
      var rows = Object.keys(g).map(function (x) { return g[x]; }).filter(function (r) { return Math.abs(r.tot) > 0.0005 || Object.keys(r).some(function (c) { return c.indexOf('c_') === 0 && Math.abs(r[c]) > 0.0005; }); }).sort(function (a, b) { return b.tot - a.tot; });
      var cols = [C('name', 'المندوب'), C('cat', 'الفئة')].concat(Object.keys(ms).sort().map(function (m) { return C('c_' + m, monthLabel(m), 'money'); })).concat([C('tot', 'الإجمالي', 'money')]);
      var t = sumRow(rows, cols); t.cat = '';
      var res = { cols: cols, rows: rows, total: t, note: NETCOLL_NOTE, chart: rows.length > 1 ? { type: 'hbar', x: 'name', y: ['tot'], yl: [k === 'c' ? 'التحصيل' : 'صافي التحصيل'] } : null };
      if (!rows.length) res.empty = 'لا يوجد تحصيل في هذه الفترة';
      return withNote(res, p);
    }


    /* ---------- تقرير صافي تحصيلات المندوب — بالتنسيق الاحترافي للطباعة وPDF ----------
       الشاشة: ملخص شهري أو تفصيل بكل سند. الطباعة/PDF: تقرير كامل بهوية راكان (مؤشرات، رسم شهري، جدول شهري،
       ملاحظات، أعلى 10 عملاء، توقيعات، ثم كل شهر في صفحة مع مجموع كل يوم وإجمالي الشهر). */
    function proData(p, id) {
      var L = collNetItems(p.from, p.to, recvFor({ ag: ['@' + id] })).filter(function (o) { return Math.abs(o.c) > 0.0005 || Math.abs(o.r) > 0.0005; });
      L.sort(function (a, b) { return a.dt < b.dt ? -1 : a.dt > b.dt ? 1 : (Number(a.no) || 0) - (Number(b.no) || 0); });
      var M = {}, C = {}, E = {}, T = { c: 0, r: 0, bank: 0, cash: 0 };
      L.forEach(function (o) {
        var m = o.d.slice(0, 7), x = M[m] || (M[m] = { m: m, c: 0, r: 0, bank: 0, cash: 0, e: {}, cu: {}, days: {}, l: [] });
        var bank = o.bk === 'بنك' ? o.net : 0, cash = o.net - bank;
        x.c += o.c; x.r += o.r; x.bank += bank; x.cash += cash; x.cu[o.a] = 1; x.days[o.d] = 1; x.l.push(o); if (o.c > 0.0005) { x.e[o.e] = 1; E[o.e] = 1; }
        T.c += o.c; T.r += o.r; T.bank += bank; T.cash += cash;
        var cc = C[o.a] || (C[o.a] = { a: o.a, v: 0, n: 0, m: {} }); cc.v += o.net; cc.n++; cc.m[m] = 1;
      });
      var months = Object.keys(M).sort().map(function (k) { var x = M[k]; x.net = x.c - x.r; x.nv = Object.keys(x.e).length; x.nc = Object.keys(x.cu).length; x.nd = Object.keys(x.days).length; return x; });
      T.net = T.c - T.r; T.nv = Object.keys(E).length; T.nc = Object.keys(C).length; T.avg = months.length ? T.net / months.length : 0;
      var cust = Object.keys(C).map(function (k) { return C[k]; }).sort(function (a, b) { return b.v - a.v; });
      return { L: L, months: months, T: T, cust: cust };
    }
    var cuName = function (a) { var x = acc(a); return x ? x.name : accName(a); }, cuCode = function (a) { var x = acc(a); return x ? x.code : ''; };
    var PAY_KIND = function (o) { return o.r > 0.0005 && !(o.c > 0.0005) ? 'مردود' : o.bk === 'بنك' ? 'مصرفي' : o.bk === 'صندوق' ? 'صندوق' : 'أخرى'; };
    R.reps_netcoll_pro = { cat: 'reps', name: 'تقرير صافي تحصيلات المندوب (للطباعة)', desc: 'تقرير مندوب واحد بتنسيق احترافي بهوية راكان: مؤشرات ورسم وجدول شهري وأعلى العملاء، ثم التفصيل الشهري بكل سند مع مجموع كل يوم. اضغط «طباعة» لحفظه PDF بنفس التنسيق',
      params: ['period', 'rcat', 'rep'],
      sel: [['view', 'العرض على الشاشة', [['sum', 'الملخص الشهري'], ['det', 'التفصيل الشهري (كل سند)'], ['cust', 'العملاء']]]],
      run: function (p) {
        var pool = Object.keys(T().ag).filter(function (k) { return !p.rcat || repCat(k) === p.rcat; }).sort(function (a, b) { return repName(a).localeCompare(repName(b), 'ar'); });
        var id = p.rep && pool.indexOf(p.rep) >= 0 ? p.rep : pool[0];
        if (!id) return emptyR(p.rcat ? 'لا يوجد مناديب في فئة «' + p.rcat + '»' : 'لا يوجد مناديب في سراج');
        p.rep = id;
        var D = proData(p, id), view = p.view || 'sum', T0 = D.T;
        if (!D.L.length) return emptyR('لا يوجد تحصيل لـ ' + repName(id) + ' في هذه الفترة');
        var kpis = [
          { l: 'صافي التحصيل', v: T0.net, t: 'money', s: D.months.length + ' شهر' },
          { l: 'سندات القبض', v: T0.nv, t: 'int' },
          { l: 'العملاء', v: T0.nc, t: 'int' },
          { l: 'المتوسط الشهري', v: T0.avg, t: 'money' },
          { l: 'المردود للعملاء', v: T0.r, t: 'money', bad: T0.r > 0.005 }
        ];
        var res;
        if (view === 'det') {
          var rows = [], gi = 0;
          D.months.forEach(function (x) {
            rows.push({ _g: gi, _gh: 1, _b: true, _hl: true, d: monthLabel(x.m), cu: x.nv + ' سند قبض · ' + x.nc + ' عميل', amt: x.net });
            var byDay = {}; x.l.forEach(function (o) { (byDay[o.d] = byDay[o.d] || []).push(o); });
            Object.keys(byDay).sort().forEach(function (dd) {
              byDay[dd].forEach(function (o) { rows.push({ _g: gi, _lvl: 1, d: o.d, no: o.no, k: PAY_KIND(o), cu: cuName(o.a), code: cuCode(o.a), _acc: o.a, ed: o.ed, amt: o.net }); });
              if (byDay[dd].length > 1) rows.push({ _g: gi, _lvl: 1, _b: true, d: 'مجموع يوم ' + dd, cu: byDay[dd].length + ' حركات', amt: sum(byDay[dd], 'net') });
            });
            gi++;
          });
          res = { cols: [C('d', 'الشهر / التاريخ'), C('no', 'رقم السند'), C('k', 'النوع'), C('cu', 'العميل', 'long'), C('code', 'رمز العميل'), C('ed', 'البيان', 'long'), C('amt', 'المبلغ', 'money')], rows: rows, total: { d: 'الإجمالي', amt: T0.net, _b: true }, _grouped: true, _noCust: true };
        } else if (view === 'cust') {
          var cr = D.cust.map(function (c, i) { return { i: i + 1, name: cuName(c.a), code: cuCode(c.a), n: c.n, m: Object.keys(c.m).length, v: c.v, sh: pct(c.v, T0.net), _acc: c.a }; });
          res = { cols: [C('i', '#', 'int'), C('name', 'العميل'), C('code', 'الرمز'), C('n', 'عدد الحركات', 'int'), C('m', 'أشهر التحصيل', 'int'), C('v', 'صافي التحصيل', 'money'), C('sh', 'النسبة', 'pct')], rows: cr, total: { name: 'الإجمالي', n: D.L.length, v: T0.net, sh: 100 } };
        } else {
          var mr = D.months.map(function (x) { var dev = T0.avg ? (x.net - T0.avg) / Math.abs(T0.avg) * 100 : 0; return { name: monthLabel(x.m), bank: x.bank, cash: x.cash, r: x.r, net: x.net, nv: x.nv, nc: x.nc, avg: x.nv ? x.net / x.nv : 0, sh: pct(x.net, T0.net), dev: dev }; });
          var cols = [C('name', 'الشهر'), C('bank', 'تحصيل مصرفي', 'money'), C('cash', 'تحصيل نقدي (الصندوق)', 'money')].concat(T0.r > 0.005 ? [C('r', 'المردود', 'money')] : []).concat([C('net', 'صافي التحصيل', 'money'), C('nv', 'عدد السندات', 'int'), C('nc', 'العملاء', 'int'), C('avg', 'متوسط السند', 'money'), C('sh', 'النسبة من الإجمالي', 'pct'), C('dev', 'الانحراف عن المتوسط', 'pct')]);
          res = { cols: cols, rows: mr, total: { name: 'الإجمالي', bank: T0.bank, cash: T0.cash, r: T0.r, net: T0.net, nv: T0.nv, nc: T0.nc, avg: T0.nv ? T0.net / T0.nv : 0, sh: 100, dev: '' }, chart: { type: 'bar', x: 'name', y: ['net'], yl: ['صافي التحصيل'] } };
        }
        res.title = 'صافي تحصيلات المندوب — ' + repName(id);
        res.subtitle = repName(id) + ' · ' + repCat(id);
        res.kpis = kpis;
        res.note = 'للطباعة أو حفظ PDF بالتنسيق الاحترافي (ملخص + تفصيلي شهري) اضغط «طباعة». · ' + NETCOLL_NOTE;
        res.printDoc = function () { return proPrintHTML(p, id, D); };
        return withNote(res, p);
      } };
    function proPrintHTML(p, id, D) {
      var T0 = D.T, ms = D.months, e = function (s) { return esc(String(s == null ? '' : s)); };
      var n0 = function (v) { v = Number(v) || 0; return (v < 0 ? '−' : '') + Math.abs(v).toLocaleString('en-US', { maximumFractionDigits: 3, minimumFractionDigits: Math.abs(v % 1) > 0.0005 ? 3 : 0 }); };
      var money = function (v) { return '<span class="num" dir="ltr">' + n0(v) + '</span> <span class="cur">د.ل</span>'; };
      var dmy = function (d) { d = String(d || ''); return d.slice(8, 10) + '/' + d.slice(5, 7) + '/' + d.slice(0, 4); };
      var pc = function (v) { return (Number(v) || 0).toFixed(1) + '%'; };
      var devH = function (v) { return '<span class="' + (v >= 0 ? 'pos' : 'neg') + '" dir="ltr">' + (v >= 0 ? '+' : '−') + Math.abs(v).toFixed(1) + '%</span>'; };
      var best = ms.slice().sort(function (a, b) { return b.net - a.net; })[0], worst = ms.slice().sort(function (a, b) { return a.net - b.net; })[0];
      var avg = T0.avg, hasR = T0.r > 0.005, brn = multiBr() ? brName(F.curBr || '*') : '';
      // الرسم الشهري
      var W = 700, H = 210, pl = 10, pr = 64, pt = 20, pb = 34, mx = Math.max.apply(null, ms.map(function (x) { return x.net; }).concat([1])) * 1.12, bw = (W - pl - pr) / Math.max(ms.length, 1);
      var step = Math.pow(10, Math.floor(Math.log10(mx / 3))), st = Math.ceil(mx / 3 / step) * step, grid = '';
      for (var g = 0; g <= mx; g += st) { var gy = H - pb - g / mx * (H - pt - pb); grid += '<line x1="' + pl + '" x2="' + (W - pr) + '" y1="' + gy.toFixed(1) + '" y2="' + gy.toFixed(1) + '" stroke="#DCE3EE"/><text x="' + (W - pr + 6) + '" y="' + (gy + 3).toFixed(1) + '" font-size="9" fill="#5B6678">' + Math.round(g / 1000).toLocaleString('en-US') + '</text>'; }
      var bars = ms.map(function (x, i) {
        var h = Math.max(0, x.net) / mx * (H - pt - pb), bx = W - pr - (i + 1) * bw + bw * 0.2, by = H - pb - h;
        return '<rect x="' + bx.toFixed(1) + '" y="' + by.toFixed(1) + '" width="' + (bw * 0.6).toFixed(1) + '" height="' + h.toFixed(1) + '" rx="3" fill="' + (x === best ? '#F15C22' : '#0C4CA2') + '"/>' +
          '<text x="' + (bx + bw * 0.3).toFixed(1) + '" y="' + (by - 5).toFixed(1) + '" text-anchor="middle" font-size="9.5" font-weight="700" fill="#1B2433">' + Math.round(x.net / 1000).toLocaleString('en-US') + '</text>' +
          '<text x="' + (bx + bw * 0.3).toFixed(1) + '" y="' + (H - pb + 16) + '" text-anchor="middle" font-size="10" fill="#5B6678">' + MONTHS[+x.m.slice(5, 7) - 1] + '</text>';
      }).join('');
      var ya = H - pb - Math.max(0, avg) / mx * (H - pt - pb);
      var chart = '<svg viewBox="0 0 ' + W + ' ' + H + '" width="100%">' + grid + bars + '<line x1="' + pl + '" x2="' + (W - pr) + '" y1="' + ya.toFixed(1) + '" y2="' + ya.toFixed(1) + '" stroke="#F15C22" stroke-width="1.4" stroke-dasharray="5 4"/></svg>';
      // الجدول الشهري
      var srows = ms.map(function (x) {
        var dev = avg ? (x.net - avg) / Math.abs(avg) * 100 : 0;
        return '<tr><td class="pr-lbl">' + e(monthLabel(x.m)) + '</td><td class="m">' + money(x.bank) + '</td><td class="m">' + (Math.abs(x.cash) > 0.0005 ? money(x.cash) : '—') + '</td>' + (hasR ? '<td class="m">' + (x.r > 0.0005 ? money(x.r) : '—') + '</td>' : '') +
          '<td class="m b">' + money(x.net) + '</td><td class="c">' + x.nv + '</td><td class="c">' + x.nc + '</td><td class="m">' + money(x.nv ? x.net / x.nv : 0) + '</td><td class="c">' + pc(pct(x.net, T0.net)) + '</td><td class="c">' + devH(dev) + '</td></tr>';
      }).join('');
      var sumtable = '<table class="t"><thead><tr><th>الشهر</th><th>تحصيل مصرفي</th><th>تحصيل نقدي (الصندوق)</th>' + (hasR ? '<th>المردود</th>' : '') + '<th>صافي التحصيل</th><th>عدد السندات</th><th>العملاء</th><th>متوسط السند</th><th>النسبة من الإجمالي</th><th>الانحراف عن المتوسط</th></tr></thead><tbody>' + srows +
        '</tbody><tfoot><tr><td>الإجمالي</td><td class="m">' + money(T0.bank) + '</td><td class="m">' + money(T0.cash) + '</td>' + (hasR ? '<td class="m">' + money(T0.r) + '</td>' : '') + '<td class="m">' + money(T0.net) + '</td><td class="c">' + T0.nv + '</td><td class="c">' + T0.nc + '</td><td class="m">' + money(T0.nv ? T0.net / T0.nv : 0) + '</td><td class="c">100%</td><td class="c">—</td></tr></tfoot></table>';
      // أعلى 10 عملاء
      var top = D.cust.slice(0, 10), top10 = sum(top, 'v');
      var toptable = '<table class="t"><thead><tr><th style="width:26px">#</th><th>العميل</th><th>الرمز</th><th>عدد الحركات</th><th>أشهر التحصيل</th><th>صافي التحصيل</th><th>النسبة</th></tr></thead><tbody>' +
        top.map(function (c, i) { return '<tr><td class="c">' + (i + 1) + '</td><td class="pr-lbl">' + e(cuName(c.a)) + '</td><td class="c muted">' + e(cuCode(c.a)) + '</td><td class="c">' + c.n + '</td><td class="c">' + Object.keys(c.m).length + '</td><td class="m b">' + money(c.v) + '</td><td class="c">' + pc(pct(c.v, T0.net)) + '</td></tr>'; }).join('') +
        '</tbody><tfoot><tr><td colspan="5">إجمالي أعلى ' + top.length + ' عملاء</td><td class="m">' + money(top10) + '</td><td class="c">' + pc(pct(top10, T0.net)) + '</td></tr></tfoot></table>';
      // الملاحظات
      var second = ms.slice().sort(function (a, b) { return b.net - a.net; })[1];
      var obs = '<li><b>أعلى شهر تحصيلاً:</b> ' + e(monthLabel(best.m)) + ' بمبلغ ' + money(best.net) + (second ? '، يليه ' + e(monthLabel(second.m)) + ' بمبلغ ' + money(second.net) : '') + (ms.length > 1 ? '؛ <b>وأدناها:</b> ' + e(monthLabel(worst.m)) + ' بمبلغ ' + money(worst.net) : '') + '.</li>' +
        '<li><b>طبيعة التحصيل:</b> ' + pc(pct(T0.bank, T0.net)) + ' عبر المصارف، و' + pc(pct(T0.cash, T0.net)) + ' نقداً عبر الصندوق' + (hasR ? '، وبلغ المردود للعملاء ' + money(T0.r) + '.' : '، ولم يُسجَّل أي مردود للعملاء خلال الفترة.') + '</li>' +
        '<li><b>تركّز العملاء:</b> أعلى ' + top.length + ' عملاء يمثلون ' + pc(pct(top10, T0.net)) + ' من صافي التحصيل من أصل ' + T0.nc + ' عميلاً.</li>' +
        '<li><b>نطاق البيانات:</b> من ' + dmy(p.from) + ' إلى ' + dmy(p.to) + '، وأول حركة في ' + dmy(D.L[0].d) + ' وآخرها في ' + dmy(D.L[D.L.length - 1].d) + '. آخر بيانات من سراج: ' + e((F.meta && F.meta.last) || '') + '.</li>';
      // التفصيلي الشهري
      var det = ms.map(function (x, idx) {
        var dc = {}, dt = {}, seen = {}, tc = {}, shade = false, prev = null, i = 0, body = '';
        x.l.forEach(function (o) { dc[o.d] = (dc[o.d] || 0) + 1; dt[o.d] = (dt[o.d] || 0) + o.net; tc[o.a] = (tc[o.a] || 0) + o.net; });
        x.l.forEach(function (o) {
          if (o.d !== prev) { shade = !shade; prev = o.d; } i++; seen[o.d] = (seen[o.d] || 0) + 1;
          var k = PAY_KIND(o), badge = '<span class="bd ' + (k === 'مصرفي' ? 'bk' : k === 'مردود' ? 'rf' : 'cs') + '">' + k + '</span>';
          body += '<tr class="' + (shade ? 'sh' : '') + '"><td class="c muted">' + i + '</td><td class="c">' + dmy(o.d) + '</td><td class="c">' + e(o.no) + '</td><td class="c">' + badge + '</td><td class="cu">' + e(cuName(o.a)) + '</td><td class="c muted cd">' + e(cuCode(o.a)) + '</td><td class="nt">' + (e(String(o.ed || '').replace(/\s+/g, ' ')) || '—') + '</td><td class="m b">' + money(o.net) + '</td></tr>';
          if (seen[o.d] === dc[o.d] && dc[o.d] > 1) body += '<tr class="day"><td colspan="7">مجموع يوم ' + dmy(o.d) + ' — ' + dc[o.d] + ' حركات</td><td class="m">' + money(dt[o.d]) + '</td></tr>';
        });
        var dev = avg ? (x.net - avg) / Math.abs(avg) * 100 : 0;
        var t3 = Object.keys(tc).sort(function (a, b) { return tc[b] - tc[a]; }).slice(0, 3).map(function (a) { var nm = cuName(a).replace(/\s+/g, ' '); return '<span class="pr-chip"><b>' + e(nm.length > 34 ? nm.slice(0, 33) + '…' : nm) + '</b> ' + money(tc[a]) + '</span>'; }).join('');
        return '<section class="month"><div class="mhead"><div class="mt"><span class="mi">' + String(idx + 1).padStart(2, '0') + '</span><div><div class="mk">التفصيل الشهري</div><h3>' + e(monthLabel(x.m)) + '</h3></div></div>' +
          '<div class="mk4"><div class="hero"><span>صافي التحصيل</span><b>' + money(x.net) + '</b></div><div><span>سندات القبض</span><b>' + x.nv + '</b></div><div><span>العملاء</span><b>' + x.nc + '</b></div><div><span>من إجمالي الفترة</span><b>' + pc(pct(x.net, T0.net)) + '</b></div><div><span>عن المتوسط</span><b>' + devH(dev) + '</b></div></div></div>' +
          '<div class="split"><span>مصرفي: ' + money(x.bank) + '</span><span>نقدي (الصندوق): ' + (Math.abs(x.cash) > 0.0005 ? money(x.cash) : '—') + '</span>' + (x.r > 0.0005 ? '<span>المردود: ' + money(x.r) + '</span>' : '') + '<span>أيام التحصيل: ' + x.nd + '</span></div>' +
          '<div class="top3"><span class="tl">أعلى العملاء:</span> ' + t3 + '</div>' +
          '<table class="t d"><thead><tr><th style="width:24px">#</th><th style="width:60px">التاريخ</th><th style="width:44px">رقم السند</th><th style="width:46px">النوع</th><th>العميل</th><th style="width:56px">رمز العميل</th><th style="width:24%">البيان</th><th style="width:86px">المبلغ</th></tr></thead><tbody>' + body +
          '<tr class="tot"><td colspan="7">إجمالي ' + e(monthLabel(x.m)) + ' — ' + x.l.length + ' حركة · ' + x.nv + ' سند قبض</td><td class="m">' + money(x.net) + '</td></tr></tbody></table></section>';
      }).join('');
      var now = RK.nowStr();
      return '<div class="pro">' +
        '<div class="bar"></div><header><div class="logo"><img src="logo.png" alt=""></div><div class="meta"><div>تاريخ الإصدار: <b>' + dmy(now.slice(0, 10)) + '</b></div><div>آخر بيانات من سراج: <b>' + e((F.meta && F.meta.last) || '') + '</b></div><span class="pr-pill">سري — للاستخدام الداخلي</span></div></header>' +
        '<div class="kicker">تقرير مرفوع إلى الإدارة المالية</div><h1>صافي تحصيلات المندوب</h1>' +
        '<div class="sub">المندوب: <b>' + e(repName(id)) + '</b> · الفئة: ' + e(repCat(id)) + (brn ? ' · ' + e(brn) : '') + ' · المصدر: منظومة سراج</div>' +
        '<div class="period">الفترة &nbsp; من <b>' + dmy(p.from) + '</b> إلى <b>' + dmy(p.to) + '</b></div>' +
        '<div class="pr-kpi"><div class="hero"><span>صافي التحصيل</span><b>' + money(T0.net) + '</b></div><div><span>سندات القبض</span><b>' + T0.nv + '</b></div><div><span>العملاء</span><b>' + T0.nc + '</b></div><div><span>المتوسط الشهري</span><b>' + money(avg) + '</b></div><div><span>المردود للعملاء</span><b>' + money(T0.r) + '</b></div></div>' +
        '<h2><i>1</i>ملخص التحصيل الشهري</h2><div class="pr-chart">' + chart + '<div class="cap">صافي التحصيل الشهري بالألف دينار — العمود البرتقالي أعلى شهر، والخط المتقطع المتوسط الشهري (' + Math.round(avg / 1000).toLocaleString('en-US') + ' ألف)</div></div>' + sumtable +
        '<h2><i>2</i>أهم الملاحظات</h2><ul class="obs">' + obs + '</ul>' +
        '<h2><i>3</i>أعلى العملاء تحصيلاً</h2>' + toptable +
        '<div class="sig"><div><b>أعدّه</b><span>&nbsp;</span></div><div><b>راجعه: رئيس قسم الحسابات</b><span>&nbsp;</span></div><div><b>اعتمده: المدير المالي</b><span>&nbsp;</span></div></div>' +
        '<h2 class="pb"><i>4</i>التقرير التفصيلي حسب الشهر</h2><p class="lead">كل حركات التحصيل شهراً بشهر، مرتبةً حسب التاريخ، مع مجموع لكل يوم فيه أكثر من حركة وإجمالي في نهاية كل شهر. «الحركة» سطر تحصيل لعميل واحد؛ فقد يشمل سند الصندوق الواحد أكثر من عميل.</p>' + det +
        '<table class="t grand"><tfoot><tr><td>الإجمالي العام للفترة — ' + ms.length + ' شهر · ' + D.L.length + ' حركة · ' + T0.nv + ' سند قبض</td><td class="m">' + money(T0.net) + '</td></tr></tfoot></table>' +
        '<p class="pnote">' + e(NETCOLL_NOTE) + ' · تقارير راكان تقرأ من سراج ولا تعدّل فيه.</p></div>';
    }

    /* ---------- صافي تحصيلات المناديب الشهرية: ملخص وتفصيلي ---------- */
    R.reps_netcoll = { cat: 'reps', name: 'صافي تحصيلات المناديب الشهرية', desc: 'لكل مندوب ولكل شهر: التحصيل والمردود للعملاء وصافي التحصيل وعدد السندات — ملخص، أو تفصيلي بكل سند تحت مندوبه وشهره',
      params: ['period', 'flt', 'search'], fdims: REP_F.concat(['cacc', 'cgrp']),
      sel: [['view', 'العرض', [['sum', 'ملخص: مندوب × شهر'], ['det', 'تفصيلي: كل سند تحت مندوبه وشهره']]]],
      run: function (p) {
        var view = p.view || 'sum', s = String(p.search || '').trim();
        var L = collNetItems(p.from, p.to, recvFor(p.flt)).filter(function (o) { return Math.abs(o.c) > 0.0005 || Math.abs(o.r) > 0.0005; });
        var cname = function (a) { var x = acc(a); return x ? x.name + ' (' + x.code + ')' : accName(a); };
        if (s) L = L.filter(function (o) { return (o.no + ' ' + cname(o.a) + ' ' + o.ed + ' ' + repName(o.rep) + ' ' + o.btn).indexOf(s) >= 0; });
        if (!L.length) return emptyR('لا يوجد تحصيل ولا مردود للعملاء في هذه الفترة');
        var tc = 0, tr = 0, E = {}, cu = {}, reps = {};
        L.forEach(function (o) { tc += o.c; tr += o.r; if (o.c > 0.0005) E[o.e] = 1; cu[o.a] = 1; reps[o.rep] = 1; });
        var kpis = [
          { l: 'صافي التحصيل', v: tc - tr, t: 'money', s: Object.keys(reps).length + ' مندوب · ' + Object.keys(cu).length + ' عميل' },
          { l: 'التحصيل', v: tc, t: 'money', s: Object.keys(E).length + ' سند قبض' },
          { l: 'المردود للعملاء', v: tr, t: 'money', s: pct(tr, tc).toFixed(1) + '% من التحصيل', bad: tr > 0.005 }
        ];
        var G = {};   // مندوب ← شهر
        L.forEach(function (o) {
          var g = G[o.rep] || (G[o.rep] = { k: o.rep, name: repName(o.rep === '0' ? '' : o.rep), cat: repCat(o.rep), c: 0, r: 0, e: {}, m: {} });
          var m = o.d.slice(0, 7), mm = g.m[m] || (g.m[m] = { c: 0, r: 0, e: {}, l: [] });
          g.c += o.c; g.r += o.r; mm.c += o.c; mm.r += o.r; if (o.c > 0.0005) { g.e[o.e] = 1; mm.e[o.e] = 1; } mm.l.push(o);
        });
        var reps0 = Object.keys(G).map(function (k) { return G[k]; }).sort(function (a, b) { return (b.c - b.r) - (a.c - a.r); });
        var months = {}; L.forEach(function (o) { months[o.d.slice(0, 7)] = 1; }); months = Object.keys(months).sort();
        if (view !== 'det') {
          var rows = reps0.map(function (g) {
            var r = { name: g.name, cat: g.cat, c: g.c, r: g.r, net: g.c - g.r, n: Object.keys(g.e).length, avg: 0 };
            months.forEach(function (m) { var mm = g.m[m]; r['m_' + m] = mm ? mm.c - mm.r : 0; });
            r.avg = r.net / months.length; r.share = pct(r.net, tc - tr);
            return r;
          });
          var cols = [C('name', 'المندوب'), C('cat', 'الفئة')].concat(months.map(function (m) { return C('m_' + m, monthLabel(m), 'money'); }))
            .concat([C('c', 'التحصيل', 'money'), C('r', 'المردود', 'money'), C('net', 'صافي التحصيل', 'money'), C('share', 'الحصة', 'pct'), C('avg', 'متوسط الشهر', 'money'), C('n', 'سندات القبض', 'int')]);
          var t = sumRow(rows, cols); t.cat = ''; t.share = 100; t.avg = t.net / months.length; t.n = Object.keys(E).length;
          return withNote({ title: 'صافي تحصيلات المناديب الشهرية — ملخص', kpis: kpis, cols: cols, rows: rows, total: t, note: NETCOLL_NOTE, _noCust: true,
            chart: months.length > 1 ? { type: 'bar', x: 'name', y: ['net'], yl: ['صافي التحصيل'], limit: 15 } : { type: 'hbar', x: 'name', y: ['net'], yl: ['صافي التحصيل'], limit: 15 } }, p);
        }
        var rows2 = [], gi = 0;
        reps0.forEach(function (g) {
          rows2.push({ _g: gi, _gh: 1, _b: true, _hl: true, d: g.name + ' · ' + g.cat, c: g.c, r: g.r, net: g.c - g.r, cust: Object.keys(g.e).length + ' سند قبض' });
          Object.keys(g.m).sort().forEach(function (m) {
            var mm = g.m[m];
            rows2.push({ _g: gi, _lvl: 1, _b: true, d: monthLabel(m), cust: Object.keys(mm.e).length + ' سند قبض', c: mm.c, r: mm.r, net: mm.c - mm.r });
            mm.l.sort(function (a, b) { return a.dt < b.dt ? -1 : a.dt > b.dt ? 1 : 0; }).forEach(function (o) {
              rows2.push({ _g: gi, _lvl: 2, d: o.d, no: o.no, btn: o.btn, cust: cname(o.a), _acc: o.a, c: o.c || '', r: o.r || '', net: o.net, user: o.u ? userName(o.u) : '', ed: o.ed });
            });
          });
          gi++;
        });
        var cols2 = [C('d', 'المندوب / الشهر / التاريخ'), C('no', 'رقم السند'), C('btn', 'نوع السند'), C('cust', 'العميل', 'long'), C('c', 'التحصيل', 'money'), C('r', 'المردود', 'money'), C('net', 'الصافي', 'money'), C('user', 'المستخدم'), C('ed', 'البيان', 'long')];
        return withNote({ title: 'صافي تحصيلات المناديب الشهرية — تفصيلي', kpis: kpis, cols: cols2, rows: rows2, total: { _b: true, d: 'الإجمالي', c: tc, r: tr, net: tc - tr }, note: NETCOLL_NOTE, _grouped: true, _noCust: true }, p);
      } };
    R.reps_compare = { cat: 'reps', name: 'المناديب مقابل الفترة السابقة', desc: 'مبيعات وربح كل مندوب في الفترة والفترة السابقة بنفس الطول، والتغير ونسبته', params: ['period', 'flt'], fdims: REP_F,
      run: function (p) {
        var pr = prevRange(p.from, p.to, p.preset), cur = repRows(p), old = {}; repRows(Object.assign({}, p, { from: pr[0], to: pr[1] })).forEach(function (r) { old[r.k] = r; });
        var keys = {}; cur.forEach(function (r) { keys[r.k] = 1; }); Object.keys(old).forEach(function (k) { keys[k] = 1; });
        var c0 = {}; cur.forEach(function (r) { c0[r.k] = r; });
        var rows = Object.keys(keys).map(function (k) { var a = c0[k] || { net: 0, profit: 0, cust: 0 }, b = old[k] || { net: 0, profit: 0, cust: 0 }; return { name: repName(k === '0' ? '' : k), cat: repCat(k), net: a.net, pnet: b.net, ch: a.net - b.net, chp: b.net ? (a.net - b.net) / Math.abs(b.net) * 100 : '', profit: a.profit, pprofit: b.profit, cust: a.cust, pcust: b.cust }; })
          .sort(function (a, b) { return b.ch - a.ch; });
        var cols = [C('name', 'المندوب'), C('cat', 'الفئة'), C('net', 'المبيعات الآن', 'money'), C('pnet', 'الفترة السابقة', 'money'), C('ch', 'التغير', 'money'), C('chp', 'التغير %', 'pct'), C('profit', 'الربح الآن', 'money'), C('pprofit', 'الربح سابقاً', 'money'), C('cust', 'عملاء الآن', 'int'), C('pcust', 'عملاء سابقاً', 'int')];
        var t = sumRow(rows, cols); t.chp = t.pnet ? (t.net - t.pnet) / Math.abs(t.pnet) * 100 : ''; t.cat = '';
        return withNote({ cols: cols, rows: rows, total: t, note: 'الفترة السابقة: ' + pr[0] + ' إلى ' + pr[1], chart: { type: 'hbar', x: 'name', y: ['ch'], yl: ['التغير'] } }, p);
      } };
    R.reps_rank = { cat: 'reps', name: 'ترتيب المناديب على عدة مؤشرات', desc: 'ترتيب كل مندوب في المبيعات والربح والهامش والعملاء والتحصيل والمرتجعات، ومجموع نقاط عام', params: ['period', 'flt'], fdims: REP_F,
      run: function (p) {
        var rows = repRows(p).filter(function (r) { return r.k !== '0'; }), coll = repCollections(p.from, p.to, recvFor(p.flt));
        rows.forEach(function (r) { r.coll = (coll[r.k] || {}).v || 0; r.cat = repCat(r.k); });
        var M = [['net', 1], ['profit', 1], ['margin', 1], ['cust', 1], ['coll', 1], ['rp', -1]], n = rows.length;
        M.forEach(function (m) { rows.slice().sort(function (a, b) { return m[1] * ((b[m[0]] || 0) - (a[m[0]] || 0)); }).forEach(function (r, i) { r['r_' + m[0]] = i + 1; }); });
        rows.forEach(function (r) { r.score = sum(M, function (m) { return n - r['r_' + m[0]] + 1; }) / (M.length * n) * 100; });
        rows.sort(function (a, b) { return b.score - a.score; }); rows.forEach(function (r, i) { r.rank = i + 1; r._hl = i < 3; });
        var cols = [C('rank', 'الترتيب العام', 'int'), C('name', 'المندوب'), C('cat', 'الفئة'), C('score', 'النقاط من 100', 'qty'), C('r_net', 'المبيعات', 'int'), C('r_profit', 'الربح', 'int'), C('r_margin', 'الهامش', 'int'), C('r_cust', 'العملاء', 'int'), C('r_coll', 'التحصيل', 'int'), C('r_rp', 'أقل مرتجعات', 'int')];
        var res = withNote({ cols: cols, rows: rows, note: 'الأرقام في الأعمدة هي ترتيب المندوب (1 = الأفضل). النقاط تجمع الترتيبات الستة بأوزان متساوية.' }, p);
        if (!rows.length) res.empty = 'لا توجد مبيعات بمناديب في هذه الفترة';
        return res;
      } };
    R.reps_customers = { cat: 'reps', name: 'عملاء كل مندوب', desc: 'لكل مندوب عملاؤه: مشترياتهم وربحهم وفواتيرهم وآخر شراء ورصيد كل عميل الآن', params: ['period', 'flt'], fdims: REP_F,
      run: function (p) {
        var g = {};
        facts('s', p.from, p.to, p.flt).forEach(function (x) {
          var rk = x.v.ag || '0', ck = x.v.ck, R0 = g[rk] || (g[rk] = {}), r = R0[ck] || (R0[ck] = { name: x.v.name, net: 0, profit: 0, inv: {}, last: '' });
          r.net += x.s * x.val; r.profit += x.s * x.profit; if (x.s > 0) { r.inv[x.v.id] = 1; if (x.d > r.last) r.last = x.d; }
        });
        var rows = [];
        Object.keys(g).sort(function (a, b) { return sum(Object.keys(g[b]).map(function (k) { return g[b][k]; }), 'net') - sum(Object.keys(g[a]).map(function (k) { return g[a][k]; }), 'net'); }).forEach(function (rk) {
          var list = Object.keys(g[rk]).map(function (ck) { var r = g[rk][ck]; return { name: r.name, net: r.net, profit: r.profit, n: Object.keys(r.inv).length, last: r.last, bal: acc(ck) ? balance([ck], null, p.to).close : '', _acc: acc(ck) ? ck : null }; }).sort(function (a, b) { return b.net - a.net; });
          rows.push({ name: repName(rk === '0' ? '' : rk) + ' · ' + repCat(rk) + ' (' + list.length + ' عميل)', net: sum(list, 'net'), profit: sum(list, 'profit'), n: sum(list, 'n'), bal: sum(list, function (r) { return Number(r.bal) || 0; }), _b: true, _hl: true });
          list.forEach(function (r) { rows.push(r); });
        });
        var cols = [C('name', 'المندوب / العميل'), C('net', 'صافي المشتريات', 'money'), C('profit', 'مجمل الربح', 'money'), C('n', 'الفواتير', 'int'), C('last', 'آخر شراء'), C('bal', 'الرصيد الآن', 'money')];
        return withNote({ cols: cols, rows: rows }, p);
      } };
    R.reps_items = { cat: 'reps', name: 'أصناف كل مندوب', desc: 'لكل مندوب الأصناف التي باعها: الكمية والقيمة والربح والهامش', params: ['period', 'flt'], fdims: REP_F,
      run: function (p) {
        var g = {};
        facts('s', p.from, p.to, p.flt).forEach(function (x) {
          var rk = x.v.ag || '0', R0 = g[rk] || (g[rk] = {}), r = R0[x.l.item] || (R0[x.l.item] = { name: itemName(x.l.item), unit: (T().item[x.l.item] || {}).mu || '', qty: 0, net: 0, profit: 0 });
          r.qty += x.s * x.qty; r.net += x.s * x.val; r.profit += x.s * x.profit;
        });
        var rows = [];
        Object.keys(g).forEach(function (rk) {
          var list = Object.keys(g[rk]).map(function (k) { var r = g[rk][k]; r.margin = pct(r.profit, r.net); return r; }).sort(function (a, b) { return b.net - a.net; });
          var t = sum(list, 'net'); list.forEach(function (r) { r.share = pct(r.net, t); });
          rows.push({ name: repName(rk === '0' ? '' : rk) + ' · ' + repCat(rk) + ' (' + list.length + ' صنف)', net: t, profit: sum(list, 'profit'), _b: true, _hl: true, _s: t });
          list.forEach(function (r) { rows.push(r); });
        });
        var cols = [C('name', 'المندوب / الصنف'), C('qty', 'الكمية', 'qty'), C('unit', 'الوحدة'), C('net', 'صافي المبيعات', 'money'), C('share', 'من مبيعات المندوب', 'pct'), C('profit', 'مجمل الربح', 'money'), C('margin', 'الهامش', 'pct')];
        return withNote({ cols: cols, rows: rows }, p);
      } };
    R.reps_item_matrix = { cat: 'reps', name: 'الأصناف × المناديب', desc: 'جدول: صف لكل صنف وعمود لكل مندوب، بالقيمة أو الكمية أو الربح', params: ['period', 'rmeas', 'top', 'flt'], fdims: REP_F,
      run: function (p) { var r = repPivot(p, function (x) { return x.l.item; }, function (x) { return itemName(x.l.item); }, function (x) { return x.v.ag || '0'; }, function (x) { return repName(x.v.ag); }, p.rmeas); r.cols[0].l = 'الصنف'; return withNote(topN(r, p), p); } };
    R.reps_collect = { cat: 'reps', name: 'تحصيل المناديب ومديونية عملائهم', desc: 'لكل مندوب: المبيعات والتحصيل وعدد السندات ونسبة التحصيل ومديونية عملائه الآن', params: ['period', 'flt'], fdims: ['ag', 'cat'],
      run: function (p) {
        var f = parseFilter(p.flt), sales = {}; repRows(p).forEach(function (r) { sales[r.k] = r; });
        var rv = recvFor(p.flt), coll = repCollections(p.from, p.to, rv), debt = custDebtByRep(p.to, rv), keys = {};
        [sales, coll, debt].forEach(function (o) { Object.keys(o).forEach(function (k) { keys[k] = 1; }); });
        var rows = Object.keys(keys).filter(function (k) { return !f || ((!f.ag || !f.ag.length || matchAny(f.ag, k, repName(k))) && (!f.cat || !f.cat.length || f.cat.map(function (x) { return String(x).replace(/^@/, ''); }).indexOf(repCat(k)) >= 0)); })
          .map(function (k) { var s = sales[k] || { net: 0 }, c = coll[k] || { v: 0, r: 0, net: 0, n: {} }, d = debt[k] || { v: 0, n: 0 }; return { name: repName(k === '0' ? '' : k), cat: repCat(k), net: s.net, coll: c.v, ref: c.r, ncoll: c.net, nr: Object.keys(c.n).length, cr: pct(c.net, s.net), debt: d.v, dn: d.n, avgd: d.n ? d.v / d.n : 0 }; })
          .sort(function (a, b) { return b.ncoll - a.ncoll; });
        var cols = [C('name', 'المندوب'), C('cat', 'الفئة'), C('net', 'صافي المبيعات', 'money'), C('coll', 'التحصيل', 'money'), C('ref', 'مردود للعملاء', 'money'), C('ncoll', 'صافي التحصيل', 'money'), C('nr', 'سندات القبض', 'int'), C('cr', 'صافي التحصيل/المبيعات', 'pct'), C('debt', 'مديونية عملائه الآن', 'money'), C('dn', 'عملاء مدينون', 'int'), C('avgd', 'متوسط دين العميل', 'money')];
        var t = sumRow(rows, cols); t.cr = pct(t.ncoll, t.net); t.cat = ''; t.avgd = t.dn ? t.debt / t.dn : 0;
        return withNote({ cols: cols, rows: rows, total: t, note: NETCOLL_NOTE + ' · المديونية حسب مندوب العميل.', chart: { type: 'bar', x: 'name', y: ['net', 'ncoll'], yl: ['المبيعات', 'صافي التحصيل'] } }, p);
      } };
    R.reps_aging = { cat: 'reps', name: 'أعمار ديون عملاء كل مندوب', desc: 'مديونية عملاء كل مندوب موزعة حسب عمر الدين (0-30، 31-60، 61-90، 91-120، أكثر)', params: ['asof', 'flt'], fdims: ['ag', 'cat'],
      run: function (p) {
        var base = aging(recvIds(), p.asof, 1), f = parseFilter(p.flt), g = {};
        base.rows.forEach(function (r) {
          var rk = F.D.repOfCust[r._acc] || '0';
          if (f && f.ag && f.ag.length && !matchAny(f.ag, rk, repName(rk))) return;
          if (f && f.cat && f.cat.length && f.cat.map(function (x) { return String(x).replace(/^@/, ''); }).indexOf(repCat(rk)) < 0) return;
          var o = g[rk] || (g[rk] = { name: repName(rk === '0' ? '' : rk), cat: repCat(rk), n: 0, tot: 0, b1: 0, b2: 0, b3: 0, b4: 0, b5: 0 });
          o.n++; ['tot', 'b1', 'b2', 'b3', 'b4', 'b5'].forEach(function (k) { o[k] += r[k] || 0; });
        });
        var rows = Object.keys(g).map(function (k) { var o = g[k]; o.old = pct(o.b4 + o.b5, o.tot); return o; }).sort(function (a, b) { return b.tot - a.tot; });
        var cols = [C('name', 'المندوب'), C('cat', 'الفئة'), C('n', 'عملاء مدينون', 'int'), C('tot', 'الإجمالي', 'money'), C('b1', '0-30 يوماً', 'money'), C('b2', '31-60', 'money'), C('b3', '61-90', 'money'), C('b4', '91-120', 'money'), C('b5', 'أكثر من 120', 'money'), C('old', 'نسبة ما فوق 90 يوماً', 'pct')];
        var t = sumRow(rows, cols); t.old = pct(t.b4 + t.b5, t.tot); t.cat = '';
        return { cols: cols, rows: rows, total: t, chart: { type: 'hbar', x: 'name', y: ['tot'], yl: ['المديونية'] } };
      } };
    R.reps_returns = { cat: 'reps', name: 'مرتجعات المناديب', desc: 'لكل مندوب: المبيعات والمرتجعات ونسبتها وعدد فواتير المرتجع وأكثر صنف مرتجع', params: ['period', 'flt'], fdims: REP_F,
      run: function (p) {
        var top = {};
        facts('s', p.from, p.to, p.flt).forEach(function (x) { if (x.s > 0) return; var rk = x.v.ag || '0', o = top[rk] || (top[rk] = {}); o[x.l.item] = (o[x.l.item] || 0) + x.val; });
        var rows = repRows(p).map(function (r) { var o = top[r.k] || {}, ti = Object.keys(o).sort(function (a, b) { return o[b] - o[a]; })[0]; return { name: r.name, cat: repCat(r.k), sales: r.sales, ret: r.ret, rp: r.rp, rn: r.rn, ti: ti ? itemName(ti) : '', tv: ti ? o[ti] : '' }; })
          .sort(function (a, b) { return b.rp - a.rp; });
        var cols = [C('name', 'المندوب'), C('cat', 'الفئة'), C('sales', 'المبيعات', 'money'), C('ret', 'المرتجعات', 'money'), C('rp', 'نسبة المرتجعات', 'pct'), C('rn', 'فواتير المرتجع', 'int'), C('ti', 'أكثر صنف مرتجع'), C('tv', 'قيمته', 'money')];
        var t = sumRow(rows, cols); t.rp = pct(t.ret, t.sales); t.cat = ''; t.ti = ''; t.tv = '';
        return withNote({ cols: cols, rows: rows, total: t, chart: { type: 'hbar', x: 'name', y: ['rp'], yl: ['نسبة المرتجعات %'] } }, p);
      } };
    R.reps_custbase = { cat: 'reps', name: 'العملاء الجدد والمتوقفون لكل مندوب', desc: 'لكل مندوب: العملاء النشطون في الفترة، والجدد (أول شراء لهم)، والذين اشتروا في الفترة السابقة وتوقفوا', params: ['period', 'flt'], fdims: REP_F,
      run: function (p) {
        var pr = prevRange(p.from, p.to, p.preset), first = {}, f = parseFilter(p.flt);
        F.D.invs.forEach(function (v) { if (v.c === SALE && (!first[v.ck] || v.d < first[v.ck])) first[v.ck] = v.d; });
        var setOf = function (a, b) { var o = {}; facts('s', a, b, p.flt).forEach(function (x) { if (x.s > 0) (o[x.v.ag || '0'] = o[x.v.ag || '0'] || {})[x.v.ck] = 1; }); return o; };
        var cur = setOf(p.from, p.to), old = setOf(pr[0], pr[1]), keys = {};
        Object.keys(cur).forEach(function (k) { keys[k] = 1; }); Object.keys(old).forEach(function (k) { keys[k] = 1; });
        var rows = Object.keys(keys).map(function (k) {
          var c = cur[k] || {}, o = old[k] || {}, ck = Object.keys(c), ok = Object.keys(o);
          return { name: repName(k === '0' ? '' : k), cat: repCat(k), act: ck.length, nw: ck.filter(function (x) { return first[x] >= p.from; }).length, kept: ck.filter(function (x) { return o[x]; }).length, lost: ok.filter(function (x) { return !c[x]; }).length, prev: ok.length };
        }).map(function (r) { r.keep = pct(r.kept, r.prev); return r; }).sort(function (a, b) { return b.act - a.act; });
        var cols = [C('name', 'المندوب'), C('cat', 'الفئة'), C('act', 'نشطون الآن', 'int'), C('nw', 'جدد', 'int'), C('prev', 'نشطون سابقاً', 'int'), C('kept', 'استمروا', 'int'), C('lost', 'توقفوا', 'int'), C('keep', 'نسبة الاستمرار', 'pct')];
        return withNote({ cols: cols, rows: rows, note: 'الفترة السابقة: ' + pr[0] + ' إلى ' + pr[1] }, p);
      } };
    R.reps_daily = { cat: 'reps', name: 'النشاط اليومي للمناديب', desc: 'جدول: صف لكل مندوب وعمود لكل يوم، بقيمة المبيعات أو عدد الفواتير (حتى 31 يوماً)', params: ['period', 'rmeas', 'flt'], fdims: REP_F,
      run: function (p) {
        var from = days(p.from, p.to) > 30 ? addD(p.to, -30) : p.from;
        var r = repPivot(Object.assign({}, p, { from: from }), function (x) { return x.v.ag || '0'; }, function (x) { return repName(x.v.ag); }, function (x) { return x.d; }, function (x) { return x.d.slice(8, 10) + '/' + x.d.slice(5, 7); }, p.rmeas, monthSort);
        r.cols[0].l = 'المندوب';
        if (from !== p.from) r.note = 'آخر 31 يوماً من الفترة: ' + from + ' إلى ' + p.to;
        return withNote(r, p);
      } };
    R.reps_weekday = { cat: 'reps', name: 'أيام عمل المناديب في الأسبوع', desc: 'لكل مندوب: المبيعات في كل يوم من أيام الأسبوع، لمعرفة خطوط السير والأيام الضعيفة', params: ['period', 'rmeas', 'flt'], fdims: REP_F,
      run: function (p) {
        var ord = [6, 0, 1, 2, 3, 4, 5];
        var r = repPivot(p, function (x) { return x.v.ag || '0'; }, function (x) { return repName(x.v.ag); }, function (x) { return new Date(d2t(x.d)).getUTCDay(); }, function (x) { return DOW[new Date(d2t(x.d)).getUTCDay()]; }, p.rmeas, function (a, b) { return ord.indexOf(Number(a.k)) - ord.indexOf(Number(b.k)); });
        r.cols[0].l = 'المندوب'; return withNote(r, p);
      } };
    R.reps_invoices = { cat: 'reps', name: 'فواتير المناديب بالتفصيل', desc: 'كل فاتورة مبيع ومرتجع مجمّعة حسب المندوب: التاريخ والرقم والعميل والقيمة والربح', params: ['period', 'flt'], fdims: REP_F,
      run: function (p) {
        var g = {};
        invAgg(p.from, p.to, p.flt).forEach(function (r) { (g[r.v.ag || '0'] = g[r.v.ag || '0'] || []).push(r); });
        var rows = [];
        Object.keys(g).forEach(function (rk) {
          var list = g[rk].sort(function (a, b) { return a.v.d < b.v.d ? -1 : a.v.d > b.v.d ? 1 : 0; });
          rows.push({ d: repName(rk === '0' ? '' : rk) + ' · ' + repCat(rk) + ' (' + list.length + ' فاتورة)', val: sum(list, function (r) { return r.s * r.val; }), profit: sum(list, function (r) { return r.s * r.profit; }), qty: sum(list, function (r) { return r.s * r.qty; }), _b: true, _hl: true });
          list.forEach(function (r) { rows.push({ d: r.v.d, no: r.v.no, kind: r.s > 0 ? 'مبيع' : 'مرتجع', cust: r.v.name, lines: r.lines, qty: r.s * r.qty, val: r.s * r.val, profit: r.s * r.profit }); });
        });
        var cols = [C('d', 'التاريخ'), C('no', 'الفاتورة'), C('kind', 'النوع'), C('cust', 'العميل'), C('lines', 'الأصناف', 'int'), C('qty', 'الكمية', 'qty'), C('val', 'الصافي', 'money'), C('profit', 'الربح', 'money')];
        return withNote({ cols: cols, rows: rows }, p);
      } };

    /* ---------- حسب فئة المندوب ---------- */
    R.cat_summary = { cat: 'reps', name: 'ملخص فئات المناديب', desc: 'لكل فئة (جملة، تجزئة، أسواق…): عدد المناديب والمبيعات والحصة والربح والهامش والعملاء ومتوسط المندوب والتحصيل', params: ['period', 'flt'], fdims: REP_F,
      run: function (p) {
        var rows = shareOf(catRows(p), 'net'), coll = repCollections(p.from, p.to, recvFor(p.flt)), cc = {};
        Object.keys(coll).forEach(function (k) { var c = repCat(k); cc[c] = (cc[c] || 0) + coll[k].v; });
        rows.forEach(function (r) { r.coll = cc[r.k] || 0; r.cr = pct(r.coll, r.net); r.per = r.reps ? r.net / r.reps : ''; });
        rows.sort(function (a, b) { return b.net - a.net; });
        var cols = [C('name', 'الفئة'), C('reps', 'المناديب', 'int'), C('net', 'صافي المبيعات', 'money'), C('share', 'الحصة', 'pct'), C('profit', 'مجمل الربح', 'money'), C('margin', 'الهامش', 'pct'), C('rp', 'المرتجعات %', 'pct'),
          C('n', 'الفواتير', 'int'), C('avg', 'متوسط الفاتورة', 'money'), C('cust', 'العملاء', 'int'), C('items', 'الأصناف', 'int'), C('per', 'متوسط مبيعات المندوب', 'money'), C('coll', 'التحصيل', 'money'), C('cr', 'التحصيل/المبيعات', 'pct')];
        var t = sumRow(rows, cols); t.share = 100; t.margin = pct(t.profit, t.net); t.rp = pct(sum(rows, 'ret'), sum(rows, 'sales')); t.cr = pct(t.coll, t.net); t.per = '';
        return withNote({ cols: cols, rows: rows, total: t, chart: { type: 'bar', x: 'name', y: ['net', 'profit'], yl: ['صافي المبيعات', 'مجمل الربح'] } }, p);
      } };
    R.cat_reps = { cat: 'reps', name: 'المناديب داخل كل فئة', desc: 'كل فئة ومناديبها مع مجموع الفئة، وحصة كل مندوب داخل فئته ومن الإجمالي', params: ['period', 'flt'], fdims: REP_F,
      run: function (p) {
        var reps = repRows(p), all = sum(reps, 'net'), g = {};
        reps.forEach(function (r) { (g[repCat(r.k)] = g[repCat(r.k)] || []).push(r); });
        var rows = [];
        Object.keys(g).sort(function (a, b) { return sum(g[b], 'net') - sum(g[a], 'net'); }).forEach(function (c) {
          var list = g[c].sort(function (a, b) { return b.net - a.net; }), t = sum(list, 'net');
          rows.push({ name: c + ' (' + list.length + ' مندوب)', net: t, profit: sum(list, 'profit'), cust: sum(list, 'cust'), n: sum(list, 'n'), inCat: 100, ofAll: pct(t, all), margin: pct(sum(list, 'profit'), t), _b: true, _hl: true });
          list.forEach(function (r) { rows.push({ name: r.name, net: r.net, profit: r.profit, margin: r.margin, cust: r.cust, n: r.n, inCat: pct(r.net, t), ofAll: pct(r.net, all) }); });
        });
        var cols = [C('name', 'الفئة / المندوب'), C('net', 'صافي المبيعات', 'money'), C('inCat', 'من الفئة', 'pct'), C('ofAll', 'من الإجمالي', 'pct'), C('profit', 'مجمل الربح', 'money'), C('margin', 'الهامش', 'pct'), C('cust', 'العملاء', 'int'), C('n', 'الفواتير', 'int')];
        return withNote({ cols: cols, rows: rows, total: { name: 'الإجمالي', net: all, profit: sum(reps, 'profit'), ofAll: 100 } }, p);
      } };
    R.cat_month = { cat: 'reps', name: 'فئات المناديب شهرياً', desc: 'جدول: صف لكل فئة وعمود لكل شهر، بالقيمة أو الربح أو الكمية أو عدد الفواتير', params: ['period', 'rmeas', 'flt'], fdims: REP_F,
      run: function (p) {
        var r = repPivot(p, function (x) { return repCat(x.v.ag); }, function (x) { return repCat(x.v.ag); }, function (x) { return x.d.slice(0, 7); }, function (x) { return monthLabel(x.d.slice(0, 7)); }, p.rmeas, monthSort);
        r.cols[0].l = 'الفئة';
        var mk = r.cols.slice(1, -1).map(function (c) { return c.k; });
        if (mk.length > 1) { r.chart = { type: 'line', x: 'name', y: r.rows.slice(0, 6).map(function (x, i) { return 'y' + i; }), yl: r.rows.slice(0, 6).map(function (x) { return x.name; }), rowsOverride: mk.map(function (k, j) { var o = { name: r.cols[j + 1].l }; r.rows.slice(0, 6).forEach(function (x, i) { o['y' + i] = x[k] || 0; }); return o; }) }; }
        return withNote(r, p);
      } };
    R.cat_items = { cat: 'reps', name: 'الأصناف حسب فئة المندوب', desc: 'جدول: صف لكل صنف وعمود لكل فئة، لمعرفة ما تبيعه الجملة والتجزئة والأسواق', params: ['period', 'rmeas', 'top', 'flt'], fdims: REP_F,
      run: function (p) { var r = repPivot(p, function (x) { return x.l.item; }, function (x) { return itemName(x.l.item); }, function (x) { return repCat(x.v.ag); }, function (x) { return repCat(x.v.ag); }, p.rmeas); r.cols[0].l = 'الصنف'; return withNote(topN(r, p), p); } };
    R.cat_item_share = { cat: 'reps', name: 'حصة كل فئة من كل صنف', desc: 'لكل صنف: كم نسبة مبيعاته تأتي من كل فئة (الجملة مقابل التجزئة مثلاً)', params: ['period', 'top', 'flt'], fdims: REP_F,
      run: function (p) {
        var r = repPivot(p, function (x) { return x.l.item; }, function (x) { return itemName(x.l.item); }, function (x) { return repCat(x.v.ag); }, function (x) { return repCat(x.v.ag); }, 'net');
        var ks = r.cols.slice(1, -1);
        r.rows.forEach(function (row) { ks.forEach(function (c) { row['p' + c.k] = pct(row[c.k] || 0, row.tot); }); });
        r.cols = [C('name', 'الصنف'), C('tot', 'صافي المبيعات', 'money')].concat(ks.map(function (c) { return C('p' + c.k, c.l, 'pct'); }));
        r.total = null;
        return withNote(topN(r, p), p);
      } };
    R.cat_customers = { cat: 'reps', name: 'العملاء حسب فئة المندوب', desc: 'العملاء مجمّعون حسب فئة المندوب الذي باعهم، بمشترياتهم وربحهم ورصيدهم', params: ['period', 'flt'], fdims: REP_F,
      run: function (p) {
        var g = {};
        facts('s', p.from, p.to, p.flt).forEach(function (x) {
          var c = repCat(x.v.ag), G = g[c] || (g[c] = {}), r = G[x.v.ck] || (G[x.v.ck] = { name: x.v.name, net: 0, profit: 0, inv: {}, reps: {} });
          r.net += x.s * x.val; r.profit += x.s * x.profit; if (x.s > 0) r.inv[x.v.id] = 1; r.reps[repName(x.v.ag)] = 1;
        });
        var rows = [];
        Object.keys(g).forEach(function (c) {
          var list = Object.keys(g[c]).map(function (ck) { var r = g[c][ck]; return { name: r.name, net: r.net, profit: r.profit, n: Object.keys(r.inv).length, reps: Object.keys(r.reps).join('، '), bal: acc(ck) ? balance([ck], null, p.to).close : '', _acc: acc(ck) ? ck : null }; }).sort(function (a, b) { return b.net - a.net; });
          rows.push({ name: c + ' (' + list.length + ' عميل)', net: sum(list, 'net'), profit: sum(list, 'profit'), n: sum(list, 'n'), bal: sum(list, function (r) { return Number(r.bal) || 0; }), _b: true, _hl: true });
          list.forEach(function (r) { rows.push(r); });
        });
        return withNote({ cols: [C('name', 'الفئة / العميل'), C('net', 'صافي المشتريات', 'money'), C('profit', 'مجمل الربح', 'money'), C('n', 'الفواتير', 'int'), C('reps', 'المناديب'), C('bal', 'الرصيد الآن', 'money')], rows: rows }, p);
      } };
    R.cat_compare = { cat: 'reps', name: 'الفئات مقابل الفترة السابقة', desc: 'مبيعات وربح وعملاء كل فئة الآن وفي الفترة السابقة بنفس الطول، والتغير', params: ['period', 'flt'], fdims: REP_F,
      run: function (p) {
        var pr = prevRange(p.from, p.to, p.preset), old = {}; catRows(Object.assign({}, p, { from: pr[0], to: pr[1] })).forEach(function (r) { old[r.k] = r; });
        var cur = catRows(p), keys = {}; cur.forEach(function (r) { keys[r.k] = r; }); Object.keys(old).forEach(function (k) { if (!keys[k]) keys[k] = null; });
        var rows = Object.keys(keys).map(function (k) { var a = keys[k] || { net: 0, profit: 0, cust: 0, margin: 0 }, b = old[k] || { net: 0, profit: 0, cust: 0, margin: 0 }; return { name: k, net: a.net, pnet: b.net, ch: a.net - b.net, chp: b.net ? (a.net - b.net) / Math.abs(b.net) * 100 : '', margin: a.margin, pmargin: b.margin, cust: a.cust, pcust: b.cust }; }).sort(function (a, b) { return b.net - a.net; });
        var cols = [C('name', 'الفئة'), C('net', 'المبيعات الآن', 'money'), C('pnet', 'الفترة السابقة', 'money'), C('ch', 'التغير', 'money'), C('chp', 'التغير %', 'pct'), C('margin', 'الهامش الآن', 'pct'), C('pmargin', 'الهامش سابقاً', 'pct'), C('cust', 'عملاء الآن', 'int'), C('pcust', 'عملاء سابقاً', 'int')];
        var t = sumRow(rows, cols); t.chp = t.pnet ? (t.net - t.pnet) / Math.abs(t.pnet) * 100 : ''; t.margin = ''; t.pmargin = '';
        return withNote({ cols: cols, rows: rows, total: t, note: 'الفترة السابقة: ' + pr[0] + ' إلى ' + pr[1], chart: { type: 'bar', x: 'name', y: ['net', 'pnet'], yl: ['الآن', 'الفترة السابقة'] } }, p);
      } };
    R.cat_collect = { cat: 'reps', name: 'تحصيل ومديونية كل فئة', desc: 'لكل فئة: المبيعات والتحصيل ونسبته ومديونية العملاء الآن وأعمارها', params: ['period', 'flt'], fdims: ['cat'],
      run: function (p) {
        var f = parseFilter(p.flt), cats = {}, add = function (c) { return cats[c] || (cats[c] = { name: c, net: 0, coll: 0, debt: 0, dn: 0, old: 0 }); };
        catRows(p).forEach(function (r) { add(r.k).net = r.net; });
        var coll = repCollections(p.from, p.to, recvFor(p.flt)); Object.keys(coll).forEach(function (k) { add(repCat(k)).coll += coll[k].v; });
        aging(recvIds(), p.to, 1).rows.forEach(function (r) { var o = add(repCat(F.D.repOfCust[r._acc] || '0')); o.debt += r.tot; o.dn++; o.old += (r.b4 || 0) + (r.b5 || 0); });
        var rows = Object.keys(cats).filter(function (c) { return !f || !f.cat || !f.cat.length || f.cat.map(function (x) { return String(x).replace(/^@/, ''); }).indexOf(c) >= 0; })
          .map(function (c) { var o = cats[c]; o.cr = pct(o.coll, o.net); o.oldp = pct(o.old, o.debt); return o; }).sort(function (a, b) { return b.debt - a.debt; });
        var cols = [C('name', 'الفئة'), C('net', 'صافي المبيعات', 'money'), C('coll', 'التحصيل', 'money'), C('cr', 'التحصيل/المبيعات', 'pct'), C('debt', 'المديونية الآن', 'money'), C('dn', 'عملاء مدينون', 'int'), C('old', 'منها فوق 90 يوماً', 'money'), C('oldp', 'نسبتها', 'pct')];
        var t = sumRow(rows, cols); t.cr = pct(t.coll, t.net); t.oldp = pct(t.old, t.debt);
        return withNote({ cols: cols, rows: rows, total: t, chart: { type: 'bar', x: 'name', y: ['coll', 'debt'], yl: ['التحصيل', 'المديونية'] } }, p);
      } };

    /* ---------- الإعدادات: المندوبون وفئاتهم ---------- */
    var REP_MODES = [['auto', 'تلقائي: مندوب الفاتورة، وإلا مندوب العميل، وإلا مندوب المخزن، وإلا مندوب المستخدم'], ['inv', 'مندوب الفاتورة فقط (كما في سراج)'], ['cust', 'مندوب العميل المسجّل في بطاقة العميل'], ['store', 'مندوب المخزن (سيارة المندوب)'], ['user', 'مندوب المستخدم الذي أدخل الفاتورة']];
    function repDraft() {
      if (F.repDraft) return F.repDraft;
      var RS = repSet(), d = { mode: RS.mode || 'auto', cats: (RS.cats || []).slice(), map: JSON.parse(JSON.stringify(RS.map || {})), st: Object.assign({}, RS.st || {}), us: Object.assign({}, RS.us || {}) };
      if (!d.cats.length) { d.cats = ['جملة', 'تجزئة', 'أسواق']; Object.keys(T().ag).forEach(function (id) { var g = (T().ag[id] || {}).grp; if (g && d.cats.indexOf(g) < 0) d.cats.push(g); }); }
      return (F.repDraft = d);
    }
    /* ---------- تعبئة الفئات دفعة واحدة من نص: «الفئة: اسم، اسم» في كل سطر ---------- */
    var TREE_PRESETS = {
      'فرع طرابلس': 'الأسواق: رضا ابو كتير، عبدالرؤوف بريم، علي غزيل، محمد الواعر\n' +
        'التجزئة: احمد ابو ضوة، احمد عبدالحميد، احمد عصام، احمد نوري، الياس الواعر، ايوب مصطفى، جلال رحال، حسن الكردي، رضوان اسماعيل، رضى الجعدوني، سراج العرضاوي، سيف يونس، طلال المشبك، عادل الشاوش، عبد الباري فرج، عبد الرؤوف نصر، عبد الرحمن الحسناوي، عبد العزيز الشعلالي، عبد الله الذيب، عبد الله ابو فيس، عبد الله بن حارث، عبد المجيد الطير، عبد الهادي هويسة، عبدالرؤوف جبران، عصام التميمي، علاء الصكوح، علاء الكور، فاروق بن خالد، فراس المشبك، مبروك رجب، محمد الدوادي، محمد الصادق، محمد العربي، محمد العزابي، محمد عبد القادر، محمد كانون، مروان ابو سورية، معاد الشوشان، مهند الكور\n' +
        'الجملة: زياد الحنش، عمر النمروش، محمد العباني، مصطفي بلقاسم، مندر الخويلدي، هيتم الصادق، هيتم الصغير\n' +
        'المقاهي والمطاعم: اسامة المحمودي، سند الدوادي، علي سليمان، فؤاد مسعود، محمود العزري، مروان البوعيشي\n' +
        'سلف: سلف عصام فريوان'
    };
    function nrmName(x) { return String(x || '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي').replace(/[\u064B-\u0652ـ]/g, '').replace(/\s+/g, ''); }
    function parseCatText(txt, ids) {
      var Tt = T(), res = { set: {}, cats: [], miss: [], amb: [] }, byN = {};
      ids.forEach(function (id) { var n = nrmName((Tt.ag[id] || {}).name); (byN[n] = byN[n] || []).push(id); });
      String(txt || '').split(/\n+/).forEach(function (line) {
        var k = line.indexOf(':'); if (k < 0) k = line.indexOf('：'); if (k < 0) return;
        var cat = line.slice(0, k).trim(); if (!cat) return; if (res.cats.indexOf(cat) < 0) res.cats.push(cat);
        line.slice(k + 1).split(/[،,؛;]+/).forEach(function (nm) {
          nm = nm.trim(); if (!nm) return; var n = nrmName(nm), hit = byN[n];
          if (!hit) { var pre = Object.keys(byN).filter(function (x) { return x.indexOf(n) === 0; }); hit = pre.length === 1 ? byN[pre[0]] : null; if (pre.length > 1) { res.amb.push(nm); return; } }
          if (!hit) { res.miss.push(nm); return; }
          hit.forEach(function (id) { res.set[id] = cat; });
        });
      });
      return res;
    }
    function repsSettingsHTML() {
      var d = repDraft(), Tt = T(), ids = Object.keys(Tt.ag), stats = {};
      F.D.invs.forEach(function (v) { if (v.c === SALE) { var o = stats[v.ag] || (stats[v.ag] = { n: 0, v: 0 }); o.n++; o.v += v.net; } });
      var none = stats['0'] || { n: 0, v: 0 }, totN = sum(Object.keys(stats).map(function (k) { return stats[k]; }), 'n');
      var stOpts = function (rid) { var cur = Object.keys(d.st).filter(function (k) { return d.st[k] === rid; })[0] || ((Tt.ag[rid] || {}).st && !d.st[(Tt.ag[rid] || {}).st] ? Tt.ag[rid].st : ''); return '<option value="">—</option>' + Object.keys(Tt.st).map(function (k) { return '<option value="' + esc(k) + '"' + (k === cur ? ' selected' : '') + '>' + esc(storeName(k)) + '</option>'; }).join(''); };
      var usOpts = function (rid) { var cur = Object.keys(d.us).filter(function (k) { return d.us[k] === rid; })[0] || ((Tt.ag[rid] || {}).us && !d.us[(Tt.ag[rid] || {}).us] ? Tt.ag[rid].us : ''); return '<option value="">—</option>' + Object.keys(Tt.us).map(function (k) { return '<option value="' + esc(k) + '"' + (k === cur ? ' selected' : '') + '>' + esc(userName(k)) + '</option>'; }).join(''); };
      var h = '<div class="card"><h2>كيف يُحدَّد مندوب كل فاتورة؟</h2><p class="small muted" style="margin:0 0 10px">إذا كانت فواتير سراج لا تحمل اسم المندوب دائماً، اختر «تلقائي» لتُنسب الفاتورة لمندوب العميل أو المخزن أو المستخدم.</p>' +
        '<div class="list">' + REP_MODES.map(function (m) { return '<label class="item tap"><input type="radio" name="rmode" value="' + m[0] + '"' + (d.mode === m[0] ? ' checked' : '') + '><div class="main"><b>' + esc(m[1]) + '</b></div></label>'; }).join('') + '</div>' +
        '<p class="small" style="margin:10px 0 0">في البيانات الحالية: ' + fk(totN - none.n) + ' فاتورة مبيع لها مندوب، و' + fk(none.n) + ' بدون مندوب' + (none.n ? ' (' + fm(none.v) + ' د.ل)' : '') + '.</p></div>';
      h += '<div class="card"><h2>الفئات</h2><p class="small muted" style="margin:0 0 10px">أسماء فئات المناديب، مثل: جملة، تجزئة، أسواق، نصف جملة، مؤسسات. فئات «مجموعات المندوبين» في سراج تُضاف تلقائياً.</p>' +
        '<div class="st-pills">' + d.cats.map(function (c, i) { return '<span class="col-pill"><b>' + esc(c) + '</b><button type="button" data-rcdel="' + i + '" aria-label="حذف">×</button></span>'; }).join('') + '</div>' +
        '<div class="row" style="margin-top:10px"><input class="input grow" id="rcnew" placeholder="اسم فئة جديدة"><button class="btn" data-rcadd>+ إضافة</button></div></div>';
      h += '<div class="card"><h2>تعبئة الفئات دفعة واحدة</h2><p class="small muted" style="margin:0 0 10px">اكتب كل فئة في سطر ثم أسماء مناديبها: «الجملة: زياد الحنش، عمر النمروش». يكفي أول الاسم إن لم يتكرر. بعد التطبيق راجع الجدول ثم اضغط «حفظ».</p>' +
        '<textarea class="input" id="rcbulk" rows="6" style="width:100%;min-height:120px">' + esc(F.repBulk || '') + '</textarea>' +
        '<div class="row" style="margin-top:8px;flex-wrap:wrap;gap:6px">' + Object.keys(TREE_PRESETS).map(function (k) { return '<button class="btn ghost" data-rcpre="' + esc(k) + '">شجرة سراج · ' + esc(k) + '</button>'; }).join('') + '<span class="grow"></span><button class="btn accent" data-rcbulk>تطبيق على الجدول</button></div>' +
        (F.repBulkMsg ? '<div class="small" style="margin-top:8px">' + F.repBulkMsg + '</div>' : '') + '</div>';
      h += '<div class="card"><h2>المناديب</h2><p class="small muted" style="margin:0 0 10px">اختر فئة كل مندوب، واربطه بمخزنه (سيارته) وبالمستخدم الذي يدخل فواتيره إن أردت. ما يأتي من سراج يظهر تلقائياً.</p>' +
        (ids.length ? '<div class="scroll-x"><table class="tbl rep-set"><thead><tr><th>المندوب</th><th>فاتورة مبيع</th><th>الفئة</th><th>المخزن</th><th>المستخدم</th></tr></thead><tbody>' + ids.sort(function (a, b) { return repName(a).localeCompare(repName(b), 'ar'); }).map(function (id) {
          var g = Tt.ag[id], cur = (d.map[id] || {}).cat || '', st0 = stats[id] || { n: 0 };
          return '<tr><td><b>' + esc(g.name) + '</b>' + (g.code ? ' <span class="num muted small">' + esc(g.code) + '</span>' : '') + (g.grp ? '<div class="small muted">في سراج: ' + esc(g.grp) + '</div>' : '') + '</td><td class="num">' + fk(st0.n) + '</td>' +
            '<td><select class="input" data-rcat="' + esc(id) + '"><option value="">' + esc(g.grp ? 'كما في سراج (' + g.grp + ')' : 'بدون فئة') + '</option>' + d.cats.map(function (c) { return '<option' + (c === cur ? ' selected' : '') + '>' + esc(c) + '</option>'; }).join('') + '</select></td>' +
            '<td><select class="input" data-rst="' + esc(id) + '">' + stOpts(id) + '</select></td><td><select class="input" data-rus="' + esc(id) + '">' + usOpts(id) + '</select></td></tr>';
        }).join('') + '</tbody></table></div>' : '<div class="empty">لا يوجد مناديب في سراج بعد</div>') +
        '<div class="row" style="margin-top:12px"><span class="grow small muted">' + (F.repDirty ? 'لديك تعديلات غير محفوظة' : '') + '</span>' + (F.repDirty ? '<button class="btn ghost" data-rundo>تراجع</button>' : '') + '<button class="btn primary" data-rsave' + (canEdit() ? '' : ' disabled') + '>حفظ</button></div></div>';
      return h;
    }
    function bindRepsSettings(m) {
      var d = repDraft(), dirty = function () { F.repDirty = true; };
      qa('[name="rmode"]', m).forEach(function (r) { r.onchange = function () { d.mode = r.value; dirty(); A.render(); }; });
      qa('[data-rcdel]', m).forEach(function (b) { b.onclick = function () { var c = d.cats.splice(Number(b.dataset.rcdel), 1)[0]; Object.keys(d.map).forEach(function (k) { if (d.map[k].cat === c) delete d.map[k]; }); dirty(); A.render(); }; });
      var add = function () { var v = q('#rcnew', m).value.trim(); if (!v || d.cats.indexOf(v) >= 0) return; d.cats.push(v); dirty(); A.render(); };
      q('[data-rcadd]', m).onclick = add; q('#rcnew', m).onkeydown = function (e) { if (e.key === 'Enter') add(); };
      qa('[data-rcat]', m).forEach(function (el) { el.onchange = function () { if (el.value) d.map[el.dataset.rcat] = { cat: el.value }; else delete d.map[el.dataset.rcat]; dirty(); }; });
      qa('[data-rst]', m).forEach(function (el) { el.onchange = function () { var rid = el.dataset.rst; Object.keys(d.st).forEach(function (k) { if (d.st[k] === rid) delete d.st[k]; }); if (el.value) d.st[el.value] = rid; dirty(); }; });
      qa('[data-rus]', m).forEach(function (el) { el.onchange = function () { var rid = el.dataset.rus; Object.keys(d.us).forEach(function (k) { if (d.us[k] === rid) delete d.us[k]; }); if (el.value) d.us[el.value] = rid; dirty(); }; });
      var bt = q('#rcbulk', m); if (bt) bt.oninput = function () { F.repBulk = bt.value; };
      qa('[data-rcpre]', m).forEach(function (el) { el.onclick = function () { F.repBulk = TREE_PRESETS[el.dataset.rcpre]; F.repBulkMsg = ''; A.render(); }; });
      var ba = q('[data-rcbulk]', m); if (ba) ba.onclick = function () {
        var ids = Object.keys(T().ag), r = parseCatText(F.repBulk, ids), n = Object.keys(r.set).length;
        if (!n) { toast('لم يُطابَق أي مندوب', true); return; }
        var DEF = ['جملة', 'تجزئة', 'أسواق'];
        r.cats.forEach(function (c) { if (d.cats.indexOf(c) < 0) d.cats.push(c); });
        Object.keys(r.set).forEach(function (id) { d.map[id] = { cat: r.set[id] }; });
        d.cats = d.cats.filter(function (c) { return DEF.indexOf(c) < 0 || r.cats.indexOf(c) >= 0 || Object.keys(d.map).some(function (k) { return d.map[k].cat === c; }); });
        var rest = ids.filter(function (id) { return !d.map[id]; }).map(function (id) { return T().ag[id].name; });
        F.repBulkMsg = '✓ صُنِّف ' + fk(n) + ' مندوب' + (r.miss.length ? '<br>⚠ أسماء لم تُطابَق: ' + esc(r.miss.join('، ')) : '') + (r.amb.length ? '<br>⚠ أسماء تطابق أكثر من مندوب (اكتب الاسم كاملاً): ' + esc(r.amb.join('، ')) : '') + (rest.length ? '<br><span class="muted">بقيت بدون فئة: ' + esc(rest.join('، ')) + '</span>' : '');
        dirty(); A.render();
      };
      var un = q('[data-rundo]', m); if (un) un.onclick = function () { F.repDraft = null; F.repDirty = false; A.render(); };
      q('[data-rsave]', m).onclick = function () {
        var b = this; busy(b, true);
        call('fin_settings_save', { settings: { reps: d } }).then(function (r) {
          var local = !('reps' in (r.settings || {}));
          if (local) { try { localStorage.setItem('rk.finReps', JSON.stringify(d)); } catch (e) {} } else { try { localStorage.removeItem('rk.finReps'); } catch (e) {} }
          F.meta.settings = r.settings; S.set('fin:meta', F.meta); F.repDraft = null; F.repDirty = false; rebuild();
          toast(local ? 'حُفظت على هذا الجهاز فقط حتى يُحدَّث الخادم' : 'حُفظت إعدادات المناديب'); A.render();
        }).catch(function (e) { busy(b, false); toast(e.message, true); });
      };
    }
