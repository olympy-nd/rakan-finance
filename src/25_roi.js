    /* ---------- العائد على الاستثمار (ROI) — قسم تقييم النشاط ---------- */
    // محرك واحد: مرور واحد على القيود يعطي أرصدة الفئات في بداية الفترة وآخر كل شهر، وأرباح كل شهر
    // البداية = كل ما قبل الفترة + القيود الافتتاحية داخل الفترة (تمثل وضع البداية)
    var ROI_CAT = { stock: 'المخزون', recv: 'مديونية العملاء', cash: 'النقدية (صناديق ومصارف)', fixed: 'الأصول الثابتة (بالتكلفة)', oA: 'أصول متداولة أخرى', pay: 'الموردون (ومنهم الزهراء)', dep: 'مجمع الإهلاك', eq: 'حقوق الملكية (رأس المال والأرباح المرحلة)', loan: 'القروض والتمويل', oL: 'خصوم أخرى', pl: 'الأرباح والخسائر' };
    function roiCats() {
      if (F.cache.roiCat) return F.cache.roiCat;
      var m = {}, st = {}, rv = {}, cs = {}, py = {};
      evStockIds().forEach(function (x) { st[x] = 1; }); recvIds().forEach(function (x) { rv[x] = 1; }); cashIds().forEach(function (x) { cs[x] = 1; }); payIds().forEach(function (x) { py[x] = 1; });
      Object.keys(T().acc).forEach(function (id) {
        var a = T().acc[id]; if (!a.leaf) return;
        var rc = String(a.rootCode), nm = evAnc(id), k;
        if (a.pl || rc === '3' || rc === '4') k = 'pl';
        else if (rc === '1') k = st[id] ? 'stock' : rv[id] ? 'recv' : cs[id] ? 'cash' : cfClass(id) === 'fixed' ? 'fixed' : 'oA';
        else if (rc === '2') k = py[id] ? 'pay' : /اهلاك|إهلاك|استهلاك/.test(nm) ? 'dep' : /حقوق الملكية|رأس المال|راس المال|رأسمال|الشركاء|أرباح|ارباح|احتياطي/.test(nm) ? 'eq' : /قرض|قروض|تمويل/.test(nm) ? 'loan' : 'oL';
        if (k) m[id] = k;
      });
      return (F.cache.roiCat = m);
    }
    function roiData(p) {
      var key = 'roi:' + p.from + p.to;
      if (F.cache[key]) return F.cache[key];
      var from = p.from, to = p.to, ms = evMonths(from, to), cat = roiCats(), n = ms.length;
      var B = []; for (var i = 0; i <= n; i++) B.push({});   // B[0] = البداية، B[i] = حركة الشهر i
      var mIdx = {}; ms.forEach(function (m, i) { mIdx[m] = i + 1; });
      var plAcc = {};
      // قيد افتتاحي فيه حسابات أرباح وخسائر (مصروفات أو إيرادات للسنة قُيِّدت بنوع «قيد افتتاحي») يُعامل كقيد عادي في شهره، مثل قائمة الدخل
      var plE = {}; T().jl.forEach(function (l) { if (l.bt === '11' && cat[l.a] === 'pl' && l.d >= from && l.d <= to) plE[l.e] = 1; });
      T().jl.forEach(function (l) {
        var k = cat[l.a]; if (!k || l.d > to) return;
        var b = l.d < from || (l.bt === '11' && !plE[l.e]) ? 0 : mIdx[l.d.slice(0, 7)]; if (b === undefined) return;
        var v = l.dr - l.cr; B[b][k] = (B[b][k] || 0) + v;
        if (k === 'pl' && b > 0) plAcc[l.a] = (plAcc[l.a] || 0) - v;
      });
      // الأرصدة التراكمية في كل نقطة (بطبيعتها: الأصول مدينة، والخصوم وحقوق الملكية دائنة)
      var cum = {}, pts = [];
      for (var j = 0; j <= n; j++) {
        Object.keys(B[j]).forEach(function (k) { cum[k] = (cum[k] || 0) + B[j][k]; });
        var c = function (k) { return cum[k] || 0; };
        var pt = { d: j ? (monthEnd(ms[j - 1]) > to ? to : monthEnd(ms[j - 1])) : from, m: j ? ms[j - 1] : '', stock: c('stock'), recv: c('recv'), cash: c('cash'), fixed: c('fixed'), oA: c('oA'), pay: -c('pay'), dep: -c('dep'), eq: -c('eq') - c('pl'), loan: -c('loan'), oL: -c('oL') };
        pt.fixedNet = pt.fixed - pt.dep; pt.assets = pt.stock + pt.recv + pt.cash + pt.fixedNet + pt.oA; pt.liab = pt.pay + pt.oL + pt.loan;
        pt.wc = pt.stock + pt.recv - pt.pay; pt.ic = pt.eq + pt.loan;
        pts.push(pt);
      }
      var avg = function (k, a, b) { a = a || 0; b = b === undefined ? n : b; var s = 0; for (var q = a; q <= b; q++) s += pts[q][k]; return s / (b - a + 1); };
      var days = Math.max(1, Math.round((d2t(to) - d2t(from)) / 864e5) + 1), ann = 365 / days;
      var months = ms.map(function (m, i) { var r = evClip(m, from, to), s = salesStats(r[0], r[1]); return { m: m, sales: s.net, gp: s.profit, cost: s.cost, np: -(B[i + 1].pl || 0), capex: B[i + 1].fixed || 0, pt: pts[i + 1], d: Math.round((d2t(r[1]) - d2t(r[0])) / 864e5) + 1 }; });
      var ss = salesStats(from, to), np = sum(months, 'np'), capex = sum(months, 'capex'), tk = evExt().tk, inv0 = (Number(tk.stock) || 0) + (Number(tk.cust) || 0);
      var S = cfSummary(from, to), opCash = 0; Object.keys(S.g).forEach(function (k) { if (CF_CLS[k] && CF_CLS[k][0] === 'op') opCash += S.g[k].inn - S.g[k].out; });
      var o = { p: p, from: from, to: to, ms: ms, pts: pts, months: months, days: days, ann: ann, ss: ss, np: np, gp: ss.profit, sales: ss.net, cogs: ss.cost, capex: capex, tk: tk, inv0: inv0, invT: inv0 + capex, opCash: opCash, plAcc: plAcc, avg: avg, open: pts[0], close: pts[n] };
      ['assets', 'eq', 'ic', 'wc', 'stock', 'recv', 'pay', 'cash', 'fixedNet'].forEach(function (k) { o['a_' + k] = avg(k); });
      return (F.cache[key] = o);
    }
    function roiPct(a, b) { return b > 0.0005 ? a / b * 100 : null; }
    function roiGrade(v, good, ok) { return v === null ? 'لا ينطبق (الأساس صفر أو سالب)' : v >= good ? 'ممتاز' : v >= ok ? 'مقبول' : v >= 0 ? 'ضعيف' : 'سالب (خسارة)'; }
    function roiYears(base, npAnn) { return npAnn > 0.0005 && base > 0 ? (base / npAnn).toFixed(1) + ' سنة' : '—'; }
    // صفوف المؤشرات الرئيسية: [المفتاح، الاسم، البسط، اسم البسط، الأساس، اسم الأساس، حد ممتاز، حد مقبول، شرح]
    function roiRows(o) {
      var L = [
        ['tk', 'العائد على الاستثمار المستلم (ROI)', o.np, 'صافي الربح', o.inv0, 'المخزون + المديونية عند الاستلام', 20, 10, 'كم ربحت الشركة على ما استلمته الإدارة الجديدة من مخزون وديون عملاء'],
        ['tkx', 'العائد على إجمالي المستثمر', o.np, 'صافي الربح', o.invT, 'المستلم + الأصول الثابتة المضافة في الفترة', 20, 10, 'يضيف للمستلم ما اشترته الإدارة من أصول ثابتة (سيارات ومبانٍ ومعدات) خلال الفترة'],
        ['roe', 'العائد على حقوق الملكية (ROE)', o.np, 'صافي الربح', o.a_eq, 'متوسط حقوق الملكية', 20, 10, 'عائد الملّاك: صافي الربح ÷ متوسط رأس المال والأرباح المحتجزة'],
        ['roa', 'العائد على الأصول (ROA)', o.np, 'صافي الربح', o.a_assets, 'متوسط إجمالي الأصول', 10, 5, 'كفاءة استخدام كل أصول الشركة (المخزون والديون والنقدية والأصول الثابتة)'],
        ['roic', 'العائد على رأس المال المستثمر (ROIC)', o.np, 'صافي الربح', o.a_ic, 'متوسط حقوق الملكية + القروض', 20, 10, 'عائد كل الأموال طويلة الأجل الممولة للنشاط'],
        ['rowc', 'العائد على رأس المال العامل', o.np, 'صافي الربح', o.a_wc, 'متوسط (المخزون + العملاء − الموردين)', 25, 12, 'كم يدرّ كل دينار محجوز في دورة التشغيل'],
        ['gmroi', 'العائد على المخزون (GMROI)', o.gp, 'مجمل الربح', o.a_stock, 'متوسط المخزون بالتكلفة', 150, 80, 'مجمل الربح المحقق مقابل كل دينار مخزون (معيار التوزيع: فوق 150% سنوياً جيد)'],
        ['rorc', 'العائد على ائتمان العملاء', o.gp, 'مجمل الربح', o.a_recv, 'متوسط مديونية العملاء', 100, 50, 'مجمل الربح المحقق مقابل كل دينار مُقرض للعملاء آجلاً'],
        ['cash', 'العائد النقدي التشغيلي', o.opCash, 'صافي التدفق التشغيلي', o.inv0, 'المخزون + المديونية عند الاستلام', 15, 5, 'النقدية الفعلية التي ولّدها النشاط (لا الربح الدفتري) مقابل المستلم']
      ];
      return L.map(function (x) {
        var r = roiPct(x[2], x[4]), ra = r === null ? null : r * o.ann;
        return { k: x[0], name: x[1], numL: x[3], num: x[2], baseL: x[5], base: x[4], roi: r, roiA: ra, pay: x[0] === 'gmroi' || x[0] === 'rorc' ? '—' : roiYears(x[4], x[2] * o.ann), grade: roiGrade(ra, x[6], x[7]), why: x[8], _dr: 'r:' + x[0] };
      });
    }
    var ROI_NOTE = 'سنوي = نسبة الفترة × 365 ÷ عدد أيامها · المتوسطات من رصيد البداية (بعد القيود الافتتاحية) وأرصدة آخر كل شهر · حقوق الملكية تشمل ربح الفترة غير المرحّل · الأرقام من دفاتر سراج وفواتيره';

    R.roi_overview = { cat: 'eval', year: true, name: 'العائد على الاستثمار (ROI) — الملخص الشامل', desc: 'تسعة مقاييس للعائد: على المستلم وحقوق الملكية والأصول ورأس المال العامل والمخزون والائتمان والنقدية، مع تحليل دوبونت والاتجاه الشهري وأسس الاستثمار',
      params: ['period'],
      sel: [['view', 'العرض', [['sum', 'مؤشرات العائد'], ['dupont', 'تحليل دوبونت (مصادر العائد)'], ['month', 'العائد شهراً بشهر'], ['base', 'أسس الاستثمار (الأرصدة والمتوسطات)']]]],
      run: function (p) {
        var o = roiData(p), view = p.view || 'sum', rr = roiRows(o), g = function (k) { return rr.filter(function (r) { return r.k === k; })[0]; };
        var kpis = [{ l: 'صافي الربح', v: o.np, t: 'money', bad: o.np < 0, s: fk(o.days) + ' يوماً' }, { l: 'العائد على المستلم (سنوي)', v: g('tk').roiA || 0, t: 'pct', bad: (g('tk').roiA || 0) < 0, s: 'على ' + fk(o.inv0) }, { l: 'العائد على حقوق الملكية (سنوي)', v: g('roe').roiA || 0, t: 'pct', bad: (g('roe').roiA || 0) < 0 }, { l: 'العائد على الأصول (سنوي)', v: g('roa').roiA || 0, t: 'pct', bad: (g('roa').roiA || 0) < 0 }, { l: 'العائد على المخزون GMROI (سنوي)', v: g('gmroi').roiA || 0, t: 'pct' }];
        var base = { kpis: kpis, note: ROI_NOTE, printDoc: function () { return roiDocHTML(p); } };
        if (view === 'dupont') {
          var nm = pct(o.np, o.sales), at = o.a_assets > 0 ? o.sales / o.a_assets : 0, em = o.a_eq > 0 ? o.a_assets / o.a_eq : 0, gm = pct(o.gp, o.sales), ex = pct(o.gp - o.np, o.sales);
          var rows = [
            { name: 'هامش مجمل الربح', f: 'مجمل الربح ÷ صافي المبيعات', v: roiFp(gm), x: fm(o.gp) + ' ÷ ' + fm(o.sales), _dr: 'r:gmroi' },
            { name: 'ناقص: المصروفات وبنود أخرى إلى المبيعات', f: '(مجمل الربح − صافي الربح) ÷ المبيعات', v: roiFp(ex), x: fm(o.gp - o.np), _dr: 'np' },
            { name: '① هامش صافي الربح', f: 'صافي الربح ÷ صافي المبيعات', v: roiFp(nm), x: fm(o.np) + ' ÷ ' + fm(o.sales), _b: true, _dr: 'np' },
            { name: '② معدل دوران الأصول (سنوي)', f: 'صافي المبيعات ÷ متوسط الأصول × 365/الأيام', v: (at * o.ann).toFixed(2) + ' مرة', x: fm(o.sales) + ' ÷ ' + fm(o.a_assets), _b: true, _dr: 'pos:assets' },
            { name: '③ مضاعف حقوق الملكية (الرافعة)', f: 'متوسط الأصول ÷ متوسط حقوق الملكية', v: em ? em.toFixed(2) + ' ×' : '—', x: fm(o.a_assets) + ' ÷ ' + fm(o.a_eq), _b: true, _dr: 'pos:eq' },
            { name: 'العائد على الأصول ROA = ① × ②', f: 'هامش صافي الربح × دوران الأصول', v: roiFp(nm * at * o.ann), x: '', _b: true, _hl: true, _dr: 'r:roa' },
            { name: 'العائد على حقوق الملكية ROE = ① × ② × ③', f: 'هامش صافي الربح × دوران الأصول × الرافعة', v: em ? roiFp(nm * at * em * o.ann) : '—', x: '', _b: true, _hl: true, _dr: 'r:roe' }
          ];
          var weak = [nm < 3 ? 'الهامش ضعيف: الربح يتآكل بين المبيعات والمصروفات' : '', at * o.ann < 2 ? 'دوران الأصول بطيء: أصول كثيرة مقابل المبيعات (مخزون أو ديون أو أصول ثابتة)' : '', em > 3 ? 'الرافعة مرتفعة: النشاط ممول أكثر بالموردين والخصوم لا بحقوق الملكية' : ''].filter(Boolean);
          return withNote(Object.assign(base, { title: 'تحليل دوبونت: من أين يأتي العائد؟', cols: [C('name', 'المكوّن'), C('f', 'الصيغة'), C('x', 'الأرقام'), C('v', 'القيمة')], rows: rows, note: (weak.length ? 'قراءة: ' + weak.join(' · ') + ' · ' : '') + 'العائد على حقوق الملكية يتحسن برفع الهامش، أو تسريع دوران الأصول (مخزون وتحصيل أسرع)، أو بالرافعة (وهي تزيد المخاطرة) · ' + ROI_NOTE }), p);
        }
        if (view === 'month') {
          var cumNp = 0, rows2 = o.months.map(function (m, i) {
            cumNp += m.np; var a0 = o.pts[i], a1 = m.pt, fa = 365 / m.d, ae = (a0.eq + a1.eq) / 2, aa = (a0.assets + a1.assets) / 2, as = (a0.stock + a1.stock) / 2;
            return { _dr: 'm:' + m.m, name: monthLabel(m.m), sales: m.sales, gp: m.gp, np: m.np, cum: cumNp, roe: ae > 0 ? m.np / ae * 100 * fa : null, roa: aa > 0 ? m.np / aa * 100 * fa : null, gmroi: as > 0 ? m.gp / as * 100 * fa : null, cumRoi: o.inv0 ? cumNp / o.inv0 * 100 : null, eq: a1.eq, assets: a1.assets };
          });
          var cols2 = [C('name', 'الشهر'), C('sales', 'صافي المبيعات', 'money'), C('gp', 'مجمل الربح', 'money'), C('np', 'صافي الربح', 'money'), C('cum', 'صافي الربح التراكمي', 'money'), C('cumRoi', 'العائد التراكمي على المستلم', 'pct'), C('roe', 'ROE سنوي', 'pct'), C('roa', 'ROA سنوي', 'pct'), C('gmroi', 'GMROI سنوي', 'pct'), C('eq', 'حقوق الملكية آخر الشهر', 'money'), C('assets', 'الأصول آخر الشهر', 'money')];
          var t2 = { name: 'الفترة', sales: o.sales, gp: o.gp, np: o.np, cum: o.np, cumRoi: o.inv0 ? o.np / o.inv0 * 100 : null, roe: g('roe').roiA, roa: g('roa').roiA, gmroi: g('gmroi').roiA, eq: o.close.eq, assets: o.close.assets, _b: true };
          return withNote(Object.assign(base, { title: 'العائد على الاستثمار شهراً بشهر', cols: cols2, rows: rows2, total: t2, chart: { type: 'bar', x: 'name', y: ['np', 'gp'], yl: ['صافي الربح', 'مجمل الربح'] }, note: 'النسب الشهرية مُحوّلة لسنوية (× 365 ÷ أيام الشهر) للمقارنة بين الأشهر · العائد التراكمي = صافي الربح من بداية الفترة حتى آخر الشهر ÷ المستلم · ' + ROI_NOTE }), p);
        }
        if (view === 'base') {
          var K3 = [['stock', 'المخزون'], ['recv', 'مديونية العملاء'], ['cash', 'النقدية'], ['fixedNet', 'الأصول الثابتة (صافي بعد الإهلاك)'], ['oA', 'أصول أخرى'], ['assets', 'إجمالي الأصول', 1], ['pay', 'الموردون (ومنهم الزهراء)'], ['oL', 'خصوم أخرى'], ['loan', 'القروض'], ['eq', 'حقوق الملكية (مع ربح الفترة)', 1], ['wc', 'رأس المال العامل (مخزون + عملاء − موردون)', 1], ['ic', 'رأس المال المستثمر (حقوق ملكية + قروض)', 1]];
          var rows3 = [{ name: 'المستلم عند الاستلام (من الإعدادات): مخزون ' + fk(o.tk.stock) + ' + مديونية ' + fk(o.tk.cust), open: o.inv0, close: o.inv0, avg: o.inv0, _b: true, _dr: 'r:tk' }, { name: 'الأصول الثابتة المضافة خلال الفترة', open: 0, close: o.capex, avg: '', _dr: 'pos:fixed' }]
            .concat(K3.map(function (x) { return { name: x[1], open: o.open[x[0]], close: o.close[x[0]], avg: o.avg(x[0]), ch: o.close[x[0]] - o.open[x[0]], _b: !!x[2], _hl: !!x[2], _dr: 'pos:' + x[0] }; }));
          var bal = o.close.assets - o.close.liab - o.close.eq;
          return withNote(Object.assign(base, { title: 'أسس الاستثمار: الأرصدة في البداية والنهاية والمتوسط', cols: [C('name', 'البند'), C('open', 'البداية', 'money'), C('close', 'النهاية', 'money'), C('ch', 'التغير', 'money'), C('avg', 'المتوسط (أساس النسب)', 'money')], rows: rows3, note: (Math.abs(bal) > 1 ? 'فرق توازن الدفاتر في النهاية: ' + fm(bal) + ' · ' : 'الأصول = الخصوم + حقوق الملكية ✓ · ') + ROI_NOTE }), p);
        }
        var cols = [C('name', 'المقياس'), C('num', 'البسط', 'money'), C('base', 'الأساس', 'money'), C('roi', 'عائد الفترة', 'pct'), C('roiA', 'العائد السنوي', 'pct'), C('pay', 'فترة الاسترداد'), C('grade', 'التقييم'), C('why', 'ماذا يقيس')];
        return withNote(Object.assign(base, { title: 'مؤشرات العائد على الاستثمار', cols: cols, rows: rr.map(function (r) { return Object.assign({}, r, { name: r.name + ' — ' + r.numL + ' ÷ ' + r.baseL }); }) }), p);
      } };
    function roiFp(v) { return v === null || v === undefined || !isFinite(v) ? '—' : (v < 0 ? '−' : '') + Math.abs(v).toFixed(1) + '%'; }

    /* العائد على المخزون لكل صنف (GMROI) */
    function roiItems(p) {
      var key = 'roiI:' + p.from + p.to; if (F.cache[key]) return F.cache[key];
      var o = roiData(p), it = {};
      var get = function (id) { return it[id] || (it[id] = { id: id, sales: 0, gp: 0, cogs: 0, qty: 0, stk: [] }); };
      facts('s', p.from, p.to).forEach(function (x) { var r = get(x.l.item); r.sales += x.s * x.val; r.gp += x.s * x.profit; r.cogs += x.s * x.cost; r.qty += x.s * x.qty; });
      o.pts.forEach(function (pt, i) {
        var sb = stockAt(pt.d), per = {};
        Object.keys(sb).forEach(function (kk) { var id = kk.split('|')[1], q = sb[kk]; if (Math.abs(q) > 1e-9) per[id] = (per[id] || 0) + q; });
        Object.keys(per).forEach(function (id) { get(id).stk[i] = per[id] * costAt(id, pt.d); });
      });
      var n = o.pts.length, out = Object.keys(it).map(function (id) {
        var r = it[id], s = 0; for (var i = 0; i < n; i++) s += r.stk[i] || 0;
        r.avgStk = s / n; r.close = r.stk[n - 1] || 0; r.cl = (T().item[id] || {}).cl || '';
        r.mg = pct(r.gp, r.sales); r.thin = r.avgStk > 0.0005 && r.avgStk < Math.max(1000, r.cogs * 0.005); r.gmroi = r.avgStk > 0.0005 && !r.thin ? r.gp / r.avgStk * 100 * o.ann : null; r.turn = r.avgStk > 0.0005 ? r.cogs / r.avgStk * o.ann : null; r.dos = r.cogs > 0.0005 ? r.avgStk / (r.cogs / o.days) : null;
        r.grade = !r.sales && r.avgStk > 0.0005 ? 'راكد: مخزون بلا مبيعات' : r.thin ? 'يُباع فور وصوله (مخزونه المتوسط ضئيل، فالنسبة لا تُحسب)' : r.gmroi === null ? 'بلا مخزون متوسط' : r.gmroi >= 300 ? 'ممتاز' : r.gmroi >= 150 ? 'جيد' : r.gmroi >= 80 ? 'مقبول' : r.gmroi >= 0 ? 'ضعيف' : 'خسارة';
        return r;
      }).filter(function (r) { return Math.abs(r.sales) + Math.abs(r.avgStk) > 0.0005; });
      return (F.cache[key] = { o: o, rows: out });
    }
    R.roi_items = { cat: 'eval', year: true, name: 'العائد على المخزون (GMROI) لكل صنف وتصنيف', desc: 'مجمل الربح مقابل كل دينار مخزون لكل صنف: الأصناف الرابحة والراكدة، ودوران المخزون وأيام البقاء',
      params: ['period'],
      sel: [['view', 'العرض', [['item', 'حسب الصنف'], ['cl', 'حسب تصنيف الصنف']]]],
      run: function (p) {
        var X = roiItems(p), o = X.o, view = p.view || 'item', rows;
        if (view === 'cl') {
          var g = {}; X.rows.forEach(function (r) { var c = g[r.cl] || (g[r.cl] = { cl: r.cl, sales: 0, gp: 0, cogs: 0, avgStk: 0, close: 0, n: 0 }); ['sales', 'gp', 'cogs', 'avgStk', 'close'].forEach(function (k) { c[k] += r[k]; }); c.n++; });
          rows = Object.keys(g).map(function (k) { var c = g[k]; return { name: iclName(c.cl), n: c.n, sales: c.sales, gp: c.gp, mg: pct(c.gp, c.sales), avgStk: c.avgStk, close: c.close, gmroi: c.avgStk > 0.0005 ? c.gp / c.avgStk * 100 * o.ann : null, turn: c.avgStk > 0.0005 ? c.cogs / c.avgStk * o.ann : null, dos: c.cogs > 0.0005 ? c.avgStk / (c.cogs / o.days) : null, _dr: 'icl:' + c.cl }; });
        } else rows = X.rows.map(function (r) { return { code: (T().item[r.id] || {}).code, name: itemName(r.id), cl: iclName(r.cl), qty: r.qty, sales: r.sales, gp: r.gp, mg: r.mg, avgStk: r.avgStk, close: r.close, gmroi: r.gmroi, turn: r.turn, dos: r.dos, grade: r.grade, _dr: 'it:' + r.id }; });
        rows.sort(function (a, b) { return (b.gmroi === null ? -1e18 : b.gmroi) - (a.gmroi === null ? -1e18 : a.gmroi); });
        var tg = sum(X.rows, 'gp'), ts = sum(X.rows, 'avgStk'), tc = sum(X.rows, 'cogs');
        var total = { name: 'الإجمالي', sales: sum(X.rows, 'sales'), gp: tg, mg: pct(tg, sum(X.rows, 'sales')), avgStk: ts, close: sum(X.rows, 'close'), gmroi: ts > 0 ? tg / ts * 100 * o.ann : null, turn: ts > 0 ? tc / ts * o.ann : null, dos: tc > 0 ? ts / (tc / o.days) : null, _b: true };
        var idle = X.rows.filter(function (r) { return !r.sales && r.avgStk > 0.0005; });
        var cols = (view === 'cl' ? [C('name', 'التصنيف'), C('n', 'أصناف', 'int')] : [C('code', 'الرمز'), C('name', 'الصنف'), C('cl', 'التصنيف'), C('qty', 'الكمية المباعة', 'qty')])
          .concat([C('sales', 'صافي المبيعات', 'money'), C('gp', 'مجمل الربح', 'money'), C('mg', 'الهامش', 'pct'), C('avgStk', 'متوسط المخزون بالتكلفة', 'money'), C('close', 'المخزون آخر الفترة', 'money'), C('gmroi', 'GMROI سنوي', 'pct'), C('turn', 'دوران سنوي (مرة)', 'dec2'), C('dos', 'أيام البقاء', 'int')], view === 'cl' ? [] : [C('grade', 'التقييم')]);
        cols.forEach(function (c) { if (c.t === 'dec2') c.t = 'qty'; });
        return withNote({ title: 'العائد على المخزون (GMROI) ' + (view === 'cl' ? 'حسب التصنيف' : 'لكل صنف'), cols: cols, rows: rows, total: total, printDoc: function () { return roiDocHTML(p); },
          kpis: [{ l: 'GMROI الكلي (سنوي)', v: total.gmroi || 0, t: 'pct' }, { l: 'متوسط المخزون', v: ts, t: 'money' }, { l: 'دوران المخزون', v: (total.turn || 0).toFixed(2) + ' مرة/سنة' }, { l: 'أيام بقاء المخزون', v: fk(total.dos || 0) + ' يوم' }, { l: 'أصناف راكدة', v: idle.length, t: 'int', bad: idle.length > 0, s: idle.length ? 'مخزونها ' + fk(sum(idle, 'avgStk')) : '' }],
          note: 'GMROI = مجمل الربح ÷ متوسط المخزون بالتكلفة × 365/الأيام: كم دينار ربح يولّده كل دينار مخزون في السنة · الدوران = تكلفة المبيعات ÷ متوسط المخزون · أيام البقاء = متوسط المخزون ÷ تكلفة المبيعات اليومية · المخزون من حركة الأصناف بتكلفة كل تاريخ · ' + ROI_NOTE }, p);
      } };

    /* العائد على ائتمان العملاء */
    function roiCust(p) {
      var key = 'roiC:' + p.from + p.to; if (F.cache[key]) return F.cache[key];
      var o = roiData(p), c = {}, rv = recvIds(), rvs = {}; rv.forEach(function (x) { rvs[x] = 1; });
      var get = function (id) { var d = brDisp(id); return c[d] || (c[d] = { id: d, ids: {}, sales: 0, gp: 0, coll: 0 }); };
      facts('s', p.from, p.to).forEach(function (x) { var r = get(x.v.ck); r.ids[x.v.ck] = 1; r.sales += x.s * x.val; r.gp += x.s * x.profit; });
      collLines(p.from, p.to).forEach(function (l) { if (l.cmain) { var r = get(l.cmain); r.ids[l.cmain] = 1; r.coll += l.amt; } });
      rv.forEach(function (id) { if ((F.D.byAcc[id] || []).length) get(id).ids[id] = 1; });
      var n = o.pts.length, out = Object.keys(c).map(function (k) {
        var r = c[k], ids = Object.keys(r.ids).filter(function (x) { return rvs[x]; }), s = 0;
        r.bal = o.pts.map(function (pt, i) { return ids.length ? balance(ids, null, i ? pt.d : addD(p.from, -1)).close : 0; });
        if (ids.length) { var opn = 0; ids.forEach(function (x) { (F.D.byAcc[x] || []).forEach(function (l) { if (l.bt === '11' && l.d >= p.from && l.d <= p.to) opn += l.dr - l.cr; }); }); r.bal[0] += opn; }
        r.bal.forEach(function (v) { s += v; }); r.avg = s / n; r.close = r.bal[n - 1]; r.accs = ids;
        r.mg = pct(r.gp, r.sales); r.rorc = r.avg > 0.0005 ? r.gp / r.avg * 100 * o.ann : null; r.dso = r.sales > 0.0005 ? r.avg / (r.sales / o.days) : null;
        r.rep = F.D.repOfCust[k] || F.D.repOfCust[ids[0]] || '0';
        r.grade = r.rorc === null ? (r.gp > 0 ? 'نقدي (بلا ائتمان)' : '—') : r.rorc >= 200 ? 'ممتاز' : r.rorc >= 100 ? 'جيد' : r.rorc >= 50 ? 'مقبول' : r.rorc >= 0 ? 'ضعيف: ديون كبيرة مقابل ربح قليل' : 'خسارة';
        return r;
      }).filter(function (r) { return Math.abs(r.sales) + Math.abs(r.avg) + Math.abs(r.coll) > 0.5; });
      return (F.cache[key] = { o: o, rows: out });
    }
    R.roi_cust = { cat: 'eval', year: true, name: 'العائد على ائتمان العملاء', desc: 'مجمل الربح من كل عميل مقابل متوسط دينه: من يستحق الائتمان ومن يحجز أموال الشركة بلا عائد، مع أيام التحصيل',
      params: ['period'],
      sel: [['view', 'العرض', [['cust', 'حسب العميل'], ['rep', 'حسب المندوب']]]],
      run: function (p) {
        var X = roiCust(p), o = X.o, view = p.view || 'cust', rows;
        if (view === 'rep') {
          var g = {}; X.rows.forEach(function (r) { var q = g[r.rep] || (g[r.rep] = { rep: r.rep, n: 0, sales: 0, gp: 0, coll: 0, avg: 0, close: 0 }); ['sales', 'gp', 'coll', 'avg', 'close'].forEach(function (k) { q[k] += r[k]; }); q.n++; });
          rows = Object.keys(g).map(function (k) { var q = g[k]; return { name: repName(q.rep), n: q.n, sales: q.sales, gp: q.gp, mg: pct(q.gp, q.sales), coll: q.coll, avg: q.avg, close: q.close, rorc: q.avg > 0.5 ? q.gp / q.avg * 100 * o.ann : null, dso: q.sales > 0.5 ? q.avg / (q.sales / o.days) : null, _dr: 'rep:' + q.rep }; });
        } else rows = X.rows.map(function (r) { return { name: custName(r.id), rep: repName(r.rep), sales: r.sales, gp: r.gp, mg: r.mg, coll: r.coll, avg: r.avg, close: r.close, rorc: r.rorc, dso: r.dso, grade: r.grade, _dr: 'c:' + r.id }; });
        rows.sort(function (a, b) { return b.gp - a.gp; });
        var tg = sum(X.rows, 'gp'), ta = sum(X.rows, 'avg'), ts = sum(X.rows, 'sales');
        var total = { name: 'الإجمالي', sales: ts, gp: tg, mg: pct(tg, ts), coll: sum(X.rows, 'coll'), avg: ta, close: sum(X.rows, 'close'), rorc: ta > 0 ? tg / ta * 100 * o.ann : null, dso: ts > 0 ? ta / (ts / o.days) : null, _b: true };
        var weak = X.rows.filter(function (r) { return r.avg > 50000 && r.rorc !== null && r.rorc < 50; });
        var cols = (view === 'rep' ? [C('name', 'المندوب'), C('n', 'عملاء', 'int')] : [C('name', 'العميل'), C('rep', 'المندوب')])
          .concat([C('sales', 'صافي المبيعات', 'money'), C('gp', 'مجمل الربح', 'money'), C('mg', 'الهامش', 'pct'), C('coll', 'التحصيل', 'money'), C('avg', 'متوسط الدين', 'money'), C('close', 'الدين آخر الفترة', 'money'), C('rorc', 'العائد على الائتمان سنوي', 'pct'), C('dso', 'أيام التحصيل', 'int')], view === 'rep' ? [] : [C('grade', 'التقييم')]);
        return withNote({ title: 'العائد على ائتمان العملاء ' + (view === 'rep' ? 'حسب المندوب' : 'لكل عميل'), cols: cols, rows: rows, total: total, printDoc: function () { return roiDocHTML(p); },
          kpis: [{ l: 'العائد على الائتمان (سنوي)', v: total.rorc || 0, t: 'pct' }, { l: 'متوسط ديون العملاء', v: ta, t: 'money' }, { l: 'أيام التحصيل', v: fk(total.dso || 0) + ' يوم' }, { l: 'عملاء ضعيفو العائد', v: weak.length, t: 'int', bad: weak.length > 0, s: weak.length ? 'دينهم ' + fk(sum(weak, 'avg')) : 'دين فوق 50 ألف وعائد دون 50%' }],
          note: 'العائد على الائتمان = مجمل ربح العميل ÷ متوسط دينه × 365/الأيام: كل دينار دين يولّد كم دينار ربح في السنة · أيام التحصيل = متوسط الدين ÷ المبيعات اليومية · التحصيل بقاعدة المنظومة · الفروع المعاملة كعملاء مدموجة · ' + ROI_NOTE }, p);
      } };

    /* مقارنة العائد بين الفروع */
    R.roi_branches = { cat: 'eval', year: true, name: 'العائد على الاستثمار: مقارنة الإدارة والفروع', desc: 'صافي الربح والعائد على الأصول وحقوق الملكية ودوران الأصول لكل جهة بدفاترها، والموحّد',
      params: ['period'],
      run: function (p) {
        var L = branches().map(function (b) { return { code: b.code, n: b.name }; }).concat(multiBr() ? [{ code: '*', n: 'الموحّد' }] : []);
        var rows = L.map(function (b) {
          var o = withBr(b.code, function () { return roiData(p); });
          return { name: b.n, sales: o.sales, gp: o.gp, np: o.np, mg: pct(o.np, o.sales), assets: o.a_assets, eq: o.a_eq, roa: roiPct(o.np, o.a_assets) === null ? null : roiPct(o.np, o.a_assets) * o.ann, roe: roiPct(o.np, o.a_eq) === null ? null : roiPct(o.np, o.a_eq) * o.ann, turn: o.a_assets > 0 ? o.sales / o.a_assets * o.ann : null, gmroi: o.a_stock > 0 ? o.gp / o.a_stock * 100 * o.ann : null, _b: b.code === '*', _hl: b.code === '*', _dr: 'b:' + (b.code || 'GA') };
        });
        return withNote({ title: 'مقارنة العائد بين الإدارة العامة والفروع', printDoc: function () { return roiDocHTML(p); },
          cols: [C('name', 'الجهة'), C('sales', 'صافي المبيعات', 'money'), C('gp', 'مجمل الربح', 'money'), C('np', 'صافي الربح', 'money'), C('mg', 'هامش الصافي', 'pct'), C('assets', 'متوسط الأصول', 'money'), C('eq', 'متوسط حقوق الملكية', 'money'), C('roa', 'ROA سنوي', 'pct'), C('roe', 'ROE سنوي', 'pct'), C('turn', 'دوران الأصول', 'qty'), C('gmroi', 'GMROI سنوي', 'pct')], rows: rows,
          note: 'كل جهة بدفاترها كما هي: مبيعات الإدارة لفرع طرابلس مبيعات في دفاتر الإدارة ومشتريات في دفاتر الفرع، لذا الموحّد ليس مجموع الجهات · حقوق ملكية الفرع قد تكون صفراً أو سالبة لأن تمويله عبر حسابه الجاري مع الإدارة، فيُعرض «—» · ' + ROI_NOTE }, p);
      } };

    /* التفاصيل عند الضغط */
    function roiMonthRows(o) { return o.months.map(function (m) { return { name: monthLabel(m.m), sales: m.sales, gp: m.gp, np: m.np, eq: m.pt.eq, assets: m.pt.assets, stock: m.pt.stock, recv: m.pt.recv, _dr: 'm:' + m.m }; }); }
    function roiPlDrill(p, from, to, title) {
      var per = {}; T().jl.forEach(function (l) { if (l.d < from || l.d > to) return; var a = acc(l.a); if (!a || !(a.pl || a.rootCode === '3' || a.rootCode === '4')) return; per[l.a] = (per[l.a] || 0) + l.cr - l.dr; });
      var rows = Object.keys(per).filter(function (a) { return Math.abs(per[a]) > 0.0005; }).map(function (a) { var x = acc(a); return { code: x.code, name: x.name, grp: x.rootCode === '4' ? 'موارد' : 'استخدامات', v: per[a], _acc: a }; }).sort(function (a, b) { return String(a.code).localeCompare(String(b.code)); });
      return { title: title, how: ['كل حسابات الموارد (موجب) والاستخدامات (سالب) في الفترة من ' + from + ' إلى ' + to + '، مثل قائمة الدخل. اضغط أي حساب لكشفه.', '<b>صافي الربح ' + fm(sum(rows, 'v')) + '</b>'], cols: [C('code', 'الرمز'), C('name', 'الحساب'), C('grp', 'النوع'), C('v', 'الأثر على الربح', 'money')], rows: rows, total: { code: '', name: 'صافي الربح', v: sum(rows, 'v') } };
    }
    R.roi_overview.drill = function (p, key) {
      var o = roiData(p), k = key.split(':');
      if (key === 'np') return roiPlDrill(p, p.from, p.to, 'صافي الربح: الحسابات');
      if (k[0] === 'm') { var r = [k[1] + '-01' < p.from ? p.from : k[1] + '-01', monthEnd(k[1]) > p.to ? p.to : monthEnd(k[1])]; return roiPlDrill(p, r[0], r[1], 'صافي ربح ' + monthLabel(k[1])); }
      if (k[0] === 'pos') {
        var f = k[1], lbl = { assets: 'إجمالي الأصول', eq: 'حقوق الملكية', fixedNet: 'الأصول الثابتة (صافي)', wc: 'رأس المال العامل', ic: 'رأس المال المستثمر' }[f] || ROI_CAT[f] || f;
        var rows = o.pts.map(function (pt, i) { return { name: i ? 'آخر ' + monthLabel(pt.m) : 'البداية (بعد القيود الافتتاحية)', d: pt.d, v: pt[f] }; });
        var ids = Object.keys(roiCats()).filter(function (id) { return roiCats()[id] === f; });
        if (ids.length) rows.push({ name: 'الحسابات المكوِّنة (اضغط لكشف أي حساب):', _b: true }), ids.map(function (id) { var b = balance([id], null, p.to).close; return { name: '    ' + drAcc(id), v: /pay|dep|eq|loan|oL/.test(f) ? -b : b, _acc: id }; }).filter(function (r) { return Math.abs(r.v) > 0.0005; }).sort(function (a, b) { return Math.abs(b.v) - Math.abs(a.v); }).forEach(function (r) { rows.push(r); });
        return { title: lbl + ': الرصيد في كل نقطة', how: ['الأساس في النسب = متوسط هذه النقاط: ' + fm(o.avg(f)) + '.', f === 'eq' ? 'حقوق الملكية = حسابات رأس المال والأرباح المرحلة + ربح الفترة غير المرحّل حتى كل نقطة.' : 'الرصيد بطبيعته (الأصول مدينة، والخصوم دائنة).'], cols: [C('name', 'النقطة / الحساب'), C('d', 'التاريخ'), C('v', 'الرصيد', 'money')], rows: rows };
      }
      if (k[0] === 'r') {
        var x = roiRows(o).filter(function (q) { return q.k === k[1]; })[0];
        var bk = { tk: null, tkx: 'fixed', roe: 'eq', roa: 'assets', roic: 'ic', rowc: 'wc', gmroi: 'stock', rorc: 'recv', cash: null }[k[1]];
        var rr = [{ name: 'البسط: ' + x.numL, v: x.num, _b: true, _dr: k[1] === 'cash' ? '' : k[1] === 'gmroi' || k[1] === 'rorc' ? '' : 'np' }, { name: 'الأساس: ' + x.baseL, v: x.base, _b: true, _dr: bk ? 'pos:' + bk : '' }, { name: 'عائد الفترة = البسط ÷ الأساس', v: x.roi, _fmt: 'pct' }, { name: 'العائد السنوي = عائد الفترة × 365 ÷ ' + o.days, v: x.roiA, _fmt: 'pct', _hl: true }, { name: 'التقييم: ' + x.grade }];
        if (k[1] === 'tk' || k[1] === 'tkx') rr.splice(2, 0, { name: '    منه المخزون المستلم', v: o.tk.stock }, { name: '    منه مديونية العملاء المستلمة', v: o.tk.cust }, k[1] === 'tkx' ? { name: '    منه الأصول الثابتة المضافة', v: o.capex, _dr: 'pos:fixed' } : null);
        rr = rr.filter(Boolean).concat([{ name: 'الاتجاه شهرياً:', _b: true }], roiMonthRows(o).map(function (m) { return { name: '    ' + m.name + ' — صافي الربح', v: m.np, _dr: m._dr }; }));
        return { title: x.name, how: [x.why + '.', ROI_NOTE], cols: [C('name', 'البند'), C('v', 'القيمة', 'money')], rows: rr };
      }
      return { title: '', how: ['لا تفاصيل'], cols: [C('name', '')], rows: [] };
    };
    R.roi_items.drill = function (p, key) {
      var X = roiItems(p), o = X.o, k = key.split(':');
      if (k[0] === 'icl') { var r0 = X.rows.filter(function (r) { return r.cl === k[1]; }).map(function (r) { return { name: itemName(r.id), sales: r.sales, gp: r.gp, avgStk: r.avgStk, gmroi: r.gmroi, _dr: 'it:' + r.id }; }).sort(function (a, b) { return (b.gmroi || -1e9) - (a.gmroi || -1e9); }); return { title: 'أصناف التصنيف: ' + iclName(k[1]), how: ['اضغط أي صنف لتفاصيله الشهرية.'], cols: [C('name', 'الصنف'), C('sales', 'صافي المبيعات', 'money'), C('gp', 'مجمل الربح', 'money'), C('avgStk', 'متوسط المخزون', 'money'), C('gmroi', 'GMROI سنوي', 'pct')], rows: r0 }; }
      var it = X.rows.filter(function (r) { return r.id === k[1]; })[0] || { stk: [] }, rows = o.months.map(function (m, i) { var r = evClip(m.m, p.from, p.to), s = salesStats(r[0], r[1], { item: ['@' + k[1]] }); return { name: monthLabel(m.m), qty: s.nqty, sales: s.net, gp: s.profit, stk: it.stk[i + 1] || 0 }; });
      return { title: itemName(k[1]) + ': العائد شهرياً', how: ['المبيعات ومجمل الربح من الفواتير، والمخزون آخر كل شهر من حركة الأصناف بتكلفة ذلك التاريخ. مخزون البداية ' + fm(it.stk[0] || 0) + '، والمتوسط ' + fm(it.avgStk || 0) + '.', 'GMROI السنوي ' + roiFp(it.gmroi) + ' · أيام البقاء ' + (it.dos === null || it.dos === undefined ? '—' : fk(it.dos)) + '.'], cols: [C('name', 'الشهر'), C('qty', 'الكمية', 'qty'), C('sales', 'صافي المبيعات', 'money'), C('gp', 'مجمل الربح', 'money'), C('stk', 'المخزون آخر الشهر', 'money')], rows: rows, total: { name: 'الإجمالي', qty: sum(rows, 'qty'), sales: sum(rows, 'sales'), gp: sum(rows, 'gp') } };
    };
    R.roi_cust.drill = function (p, key) {
      var X = roiCust(p), o = X.o, k = key.split(':');
      if (k[0] === 'rep') { var r0 = X.rows.filter(function (r) { return r.rep === k[1]; }).map(function (r) { return { name: custName(r.id), sales: r.sales, gp: r.gp, avg: r.avg, rorc: r.rorc, dso: r.dso, _dr: 'c:' + r.id }; }).sort(function (a, b) { return b.gp - a.gp; }); return { title: 'عملاء المندوب: ' + repName(k[1]), how: ['اضغط أي عميل لتفاصيله الشهرية.'], cols: [C('name', 'العميل'), C('sales', 'صافي المبيعات', 'money'), C('gp', 'مجمل الربح', 'money'), C('avg', 'متوسط الدين', 'money'), C('rorc', 'العائد السنوي', 'pct'), C('dso', 'أيام التحصيل', 'int')], rows: r0 }; }
      var c = X.rows.filter(function (r) { return r.id === k[1]; })[0]; if (!c) return { title: '', how: ['لا بيانات'], cols: [C('name', '')], rows: [] };
      var codes = c.accs.map(function (x) { return (acc(x) || {}).code; }).filter(Boolean);
      var rows = o.months.map(function (m, i) { var r = evClip(m.m, p.from, p.to), s = codes.length ? salesStats(r[0], r[1], { acc: codes }) : { net: 0, profit: 0 }; return { name: monthLabel(m.m), sales: s.net, gp: s.profit, bal: c.bal[i + 1] }; });
      rows.push({ name: 'كشف الحساب (اضغط):', _b: true, _acc: c.accs[0] });
      return { title: custName(k[1]) + ': العائد على الائتمان شهرياً', how: ['الدين في البداية ' + fm(c.bal[0]) + '، والمتوسط ' + fm(c.avg) + '، وآخر الفترة ' + fm(c.close) + '.', 'العائد السنوي ' + roiFp(c.rorc) + ' = مجمل الربح ' + fm(c.gp) + ' ÷ متوسط الدين × 365/' + o.days + ' · أيام التحصيل ' + (c.dso === null ? '—' : fk(c.dso)) + ' · التحصيل في الفترة ' + fm(c.coll) + '.'], cols: [C('name', 'الشهر'), C('sales', 'صافي المبيعات', 'money'), C('gp', 'مجمل الربح', 'money'), C('bal', 'الدين آخر الشهر', 'money')], rows: rows };
    };
    R.roi_branches.drill = function (p, key) {
      var code = key.split(':')[1]; code = code === 'GA' ? '' : code;
      return withBr(code, function () {
        var o = roiData(p), rows = roiMonthRows(o); rows.forEach(function (r) { delete r._dr; });
        return { title: brName(code) + ': العائد شهراً بشهر', how: ['من دفاتر ' + brName(code) + '. صافي الربح ' + fm(o.np) + '، ومتوسط الأصول ' + fm(o.a_assets) + '، ومتوسط حقوق الملكية ' + fm(o.a_eq) + '.'], cols: [C('name', 'الشهر'), C('sales', 'صافي المبيعات', 'money'), C('gp', 'مجمل الربح', 'money'), C('np', 'صافي الربح', 'money'), C('assets', 'الأصول آخر الشهر', 'money'), C('eq', 'حقوق الملكية آخر الشهر', 'money'), C('stock', 'المخزون', 'money'), C('recv', 'ديون العملاء', 'money')], rows: rows, total: { name: 'الإجمالي', sales: o.sales, gp: o.gp, np: o.np } };
      });
    };

    /* التقرير المطبوع */
    function roiDocHTML(p) {
      var K = evKit(), o = roiData(p), rr = roiRows(o), g = function (k) { return rr.filter(function (r) { return r.k === k; })[0]; };
      var P = function (v) { return v === null || v === undefined ? '—' : '<span dir="ltr">' + (v < 0 ? '−' : '') + Math.abs(v).toFixed(1) + '%</span>'; };
      var nm = pct(o.np, o.sales), at = o.a_assets > 0 ? o.sales / o.a_assets * o.ann : 0, em = o.a_eq > 0 ? o.a_assets / o.a_eq : 0;
      var I = roiItems(p), Cs = roiCust(p);
      var best = I.rows.filter(function (r) { return r.gmroi !== null && r.sales > 0; }).sort(function (a, b) { return b.gmroi - a.gmroi; });
      var idle = I.rows.filter(function (r) { return !r.sales && r.avgStk > 0.0005; }).sort(function (a, b) { return b.avgStk - a.avgStk; });
      var cust = Cs.rows.slice().sort(function (a, b) { return b.gp - a.gp; }), weakC = Cs.rows.filter(function (r) { return r.avg > 50000 && r.rorc !== null && r.rorc < 50; }).sort(function (a, b) { return b.avg - a.avg; });
      var sum0 = [
        '<b>صافي الربح ' + K.money(o.np) + '</b> في ' + fk(o.days) + ' يوماً، أي عائد ' + P(g('tk').roi) + ' على ما استُلم (' + K.money(o.inv0) + ')، و<b>' + P(g('tk').roiA) + ' سنوياً</b>؛ ' + (g('tk').pay !== '—' ? 'بهذا المعدل يُسترد المستلم في ' + g('tk').pay + '.' : 'لا استرداد بهذا المعدل.'),
        'العائد على حقوق الملكية ' + P(g('roe').roiA) + ' سنوياً، وعلى الأصول ' + P(g('roa').roiA) + ' سنوياً (' + g('roa').grade + ').',
        'كل دينار مخزون ولّد ' + (o.a_stock > 0 ? (o.gp / o.a_stock * o.ann).toFixed(2) : '—') + ' دينار مجمل ربح في السنة (GMROI ' + P(g('gmroi').roiA) + ')، وكل دينار دين عملاء ولّد ' + (o.a_recv > 0 ? (o.gp / o.a_recv * o.ann).toFixed(2) : '—') + ' دينار.',
        '<b>العائد النقدي</b>: النشاط التشغيلي ولّد ' + K.money(o.opCash) + ' نقداً (' + P(g('cash').roiA) + ' سنوياً على المستلم)' + (o.opCash < o.np ? '، أقل من الربح الدفتري: جزء من الربح محجوز في مخزون أو ديون أو دُفع للموردين.' : '.')
      ];
      var att = [];
      if (nm < 3) att.push('<b>هامش صافي الربح ' + P(nm) + '</b> منخفض: كل 100 دينار مبيعات تترك ' + nm.toFixed(1) + ' دينار ربحاً صافياً بعد المصروفات.');
      if (at < 2) att.push('<b>دوران الأصول ' + at.toFixed(2) + ' مرة سنوياً</b>: الأصول كبيرة مقابل المبيعات؛ تسريع بيع المخزون وتحصيل الديون يرفع العائد دون زيادة رأس المال.');
      if (idle.length) att.push('<b>' + idle.length + ' صنف راكد</b> بلا مبيعات ومتوسط مخزونها ' + K.money(sum(idle, 'avgStk')) + ': أموال محجوزة بلا عائد.');
      if (weakC.length) att.push('<b>' + weakC.length + ' عميل</b> متوسط دينهم ' + K.money(sum(weakC, 'avg')) + ' وعائدهم على الائتمان دون 50% سنوياً: يحتاجون مراجعة حدود الائتمان أو الأسعار.');
      if (o.close.eq <= 0) att.push('<b>حقوق الملكية سالبة أو صفر</b> في نهاية الفترة: النشاط ممول بالكامل من الموردين والخصوم.');
      var t1 = K.table(['المقياس', 'البسط', 'الأساس', 'الفترة', 'سنوي', 'الاسترداد', 'التقييم'], rr.map(function (r) { return '<tr><td><b>' + K.e(r.name) + '</b><div class="muted sm">' + K.e(r.numL + ' ÷ ' + r.baseL) + '</div></td><td class="m">' + K.money(r.num) + '</td><td class="m">' + K.money(r.base) + '</td><td class="m">' + P(r.roi) + '</td><td class="m b">' + P(r.roiA) + '</td><td>' + K.e(r.pay) + '</td><td>' + K.e(r.grade) + '</td></tr>'; }), '', 'sm');
      var t2 = K.table(['المكوّن', 'الصيغة', 'القيمة'], [['① هامش صافي الربح', 'صافي الربح ÷ المبيعات', P(nm)], ['② دوران الأصول (سنوي)', 'المبيعات ÷ متوسط الأصول', at.toFixed(2) + ' مرة'], ['③ مضاعف حقوق الملكية', 'متوسط الأصول ÷ متوسط حقوق الملكية', em ? em.toFixed(2) + ' ×' : '—'], ['ROA = ① × ②', '', P(nm * at)], ['ROE = ① × ② × ③', '', em ? P(nm * at * em) : '—']].map(function (r, i) { return '<tr' + (i > 2 ? ' class="hl"' : '') + '><td>' + K.e(r[0]) + '</td><td class="muted">' + K.e(r[1]) + '</td><td class="m b">' + r[2] + '</td></tr>'; }));
      var cumNp = 0, t3 = K.table(['الشهر', 'المبيعات', 'مجمل الربح', 'صافي الربح', 'التراكمي', 'العائد التراكمي على المستلم'], o.months.map(function (m) { cumNp += m.np; return '<tr><td>' + K.e(monthLabel(m.m)) + '</td><td class="m">' + K.mm(m.sales) + '</td><td class="m">' + K.mm(m.gp) + '</td><td class="m">' + K.money(m.np) + '</td><td class="m">' + K.money(cumNp) + '</td><td class="m">' + P(o.inv0 ? cumNp / o.inv0 * 100 : null) + '</td></tr>'; }), '', 'sm');
      var chart = K.bars(o.months.map(function (m) { return { l: MONTHS[+m.m.slice(5, 7) - 1], v: [m.gp, m.np] }; }), ['مجمل الربح', 'صافي الربح'], 'بالألف دينار شهرياً');
      var BK = [['stock', 'المخزون'], ['recv', 'مديونية العملاء'], ['cash', 'النقدية'], ['fixedNet', 'الأصول الثابتة (صافي)'], ['assets', 'إجمالي الأصول'], ['pay', 'الموردون'], ['eq', 'حقوق الملكية'], ['wc', 'رأس المال العامل']];
      var t4 = K.table(['البند', 'البداية', 'النهاية', 'المتوسط'], BK.map(function (x) { return '<tr' + (x[0] === 'assets' || x[0] === 'eq' ? ' class="hl"' : '') + '><td>' + K.e(x[1]) + '</td><td class="m">' + K.money(o.open[x[0]]) + '</td><td class="m">' + K.money(o.close[x[0]]) + '</td><td class="m b">' + K.money(o.avg(x[0])) + '</td></tr>'; }), '', 'sm');
      var itT = function (list) { return K.table(['الصنف', 'المبيعات', 'مجمل الربح', 'متوسط المخزون', 'GMROI', 'أيام البقاء'], list.map(function (r) { return '<tr><td>' + K.e(itemName(r.id)) + '</td><td class="m">' + K.mm(r.sales) + '</td><td class="m">' + K.mm(r.gp) + '</td><td class="m">' + K.mm(r.avgStk) + '</td><td class="m b">' + P(r.gmroi) + '</td><td class="m">' + (r.dos === null ? '—' : fk(r.dos)) + '</td></tr>'; }), '', 'sm'); };
      var cT = function (list) { return K.table(['العميل', 'المبيعات', 'مجمل الربح', 'متوسط الدين', 'العائد السنوي', 'أيام التحصيل'], list.map(function (r) { return '<tr><td>' + K.e(custName(r.id)) + '</td><td class="m">' + K.mm(r.sales) + '</td><td class="m">' + K.mm(r.gp) + '</td><td class="m">' + K.mm(r.avg) + '</td><td class="m b">' + P(r.rorc) + '</td><td class="m">' + (r.dso === null ? '—' : fk(r.dso)) + '</td></tr>'; }), '', 'sm'); };
      var brT = '';
      if (multiBr() && F.D.br !== '*') {
        var br = R.roi_branches.run(p);
        brT = K.h2(9, 'مقارنة الجهات', true) + K.lead('كل جهة بدفاترها؛ «—» حين يكون الأساس صفراً أو سالباً.') + K.table(['الجهة', 'المبيعات', 'صافي الربح', 'هامش الصافي', 'ROA سنوي', 'ROE سنوي', 'GMROI'], br.rows.map(function (r) { return '<tr' + (r._hl ? ' class="hl"' : '') + '><td>' + K.e(r.name) + '</td><td class="m">' + K.mm(r.sales) + '</td><td class="m">' + K.money(r.np) + '</td><td class="m">' + P(r.mg) + '</td><td class="m">' + P(r.roa) + '</td><td class="m">' + P(r.roe) + '</td><td class="m">' + P(r.gmroi) + '</td></tr>'; }), '', 'sm');
      }
      return '<div class="pro">' + K.head('العائد على الاستثمار (ROI)', 'تقرير مرفوع إلى الإدارة العامة', 'منذ استلام الإدارة الجديدة', p.from, p.to) +
        K.kpi([['صافي الربح', K.money(o.np)], ['العائد على المستلم (سنوي)', P(g('tk').roiA)], ['ROE سنوي', P(g('roe').roiA)], ['ROA سنوي', P(g('roa').roiA)], ['GMROI سنوي', P(g('gmroi').roiA)]]) +
        K.h2(1, 'الملخص التنفيذي') + K.obs(sum0) + chart +
        (att.length ? K.h2(2, 'نقاط تحتاج انتباه الإدارة') + K.obs(att) : '') +
        K.h2(3, 'مؤشرات العائد على الاستثمار', true) + K.lead('«الفترة» = البسط ÷ الأساس، و«سنوي» = الفترة × 365 ÷ ' + o.days + ' للمقارنة بعوائد سنوية بديلة. الاسترداد = الأساس ÷ صافي الربح السنوي.') + t1 +
        K.h2(4, 'تحليل دوبونت: من أين يأتي العائد؟') + K.lead('العائد على حقوق الملكية يتحسن بثلاث روافع: هامش ربح أعلى، أو أصول تدور أسرع (مخزون يُباع وديون تُحصّل)، أو تمويل أكثر من الغير (وهو يرفع المخاطرة).') + t2 +
        K.h2(5, 'أسس الاستثمار') + K.lead('المتوسط من رصيد البداية (بعد القيود الافتتاحية) وأرصدة آخر كل شهر، وهو أساس النسب.') + t4 +
        K.h2(6, 'العائد شهراً بشهر') + t3 +
        K.h2(7, 'العائد على المخزون (GMROI)', true) + K.lead('<b>أعلى 10 أصناف عائداً</b>') + itT(best.slice(0, 10)) + (best.length > 10 ? K.lead('<b>أضعف 10 أصناف عائداً</b>') + itT(best.slice(-10).reverse()) : '') + (idle.length ? K.lead('<b>الأصناف الراكدة (مخزون بلا مبيعات)</b>') + itT(idle.slice(0, 10)) : '') +
        K.h2(8, 'العائد على ائتمان العملاء', true) + K.lead('<b>أعلى 10 عملاء ربحاً</b>') + cT(cust.slice(0, 10)) + (weakC.length ? K.lead('<b>عملاء بديون كبيرة وعائد ضعيف</b>') + cT(weakC.slice(0, 10)) : '') +
        brT + K.sig() + K.foot(ROI_NOTE) + '</div>';
    }
