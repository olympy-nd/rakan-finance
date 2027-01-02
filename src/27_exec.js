    /* ================= نسخة الإدارة: نماذج تفاعلية بلغة بسيطة، أرقامها تُحسب مباشرة من تقارير «تقييم النشاط» =================
     * الصفحات في mgmt/ لا تحوي أي رقم؛ تقرأ كائناً واحداً (window.__rkX) يُبنى هنا عند كل فتح أو تحديث بيانات. كل المبالغ بالمليون دينار. */
    var XMOD = [
      ['brand', 'بمنتجاتنا', 'عبوات بيانكي والندى تشرح الأرقام', '<path d="M10 2h4v4l2 4v11a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1V10l2-4z"/><path d="M8 13h8"/>'],
      ['real', 'مشاهد واقعية', 'نقود وأوعية وميزان وعدادات', '<path d="M12 3v18M7 21h10M4 7h16"/><path d="M4 7l-2.5 6h5zM20 7l-2.5 6h5z"/>'],
      ['live', 'مدينة ونهر وقرار', 'مدينة ثلاثية الأبعاد وغرفة قرار', '<path d="M3 21V9l6-4v16M9 21V11l6 3v7M15 21V8l6 3v10M2 21h20"/>'],
      ['board', 'لوحة المدير', 'شاشة واحدة وعرض للاجتماع', '<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8M12 17v4M7 13v-3M12 13V8M17 13v-5"/>'],
      ['guide', 'دليل النشاط', 'شرح كل التقارير خطوة بخطوة', '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M8 8h7M8 12h7"/>']
    ];
    // تصنيف المصروفات من اسم الحساب؛ ما لا يُعرف يدخل في «باقي المصروفات»
    function execExp(id) {
      var a = acc(id), nm = a ? a.name || '' : '', up = (acc(a && a.parent) || {}).name || '';
      var f = function (s) { return /عمول/.test(s) && !/مصرف|بنك|حوال|بطاق/.test(s) ? 'comm' : /تالف|توالف|مفقود|هالك|عجز/.test(s) ? 'dmg' : /دعاي|اعلان|إعلان|هدايا|عينات|تسويق/.test(s) ? 'adv' : /تخفيض|خصم مسموح|الخصم المسموح|حسم/.test(s) ? 'disc' : ''; };
      return f(nm) || (/عمول/.test(nm) ? '' : f(up));
    }
    // عائلات الأصناف من أسمائها (لمنصة المخزون)
    function execFam(nm) { return /بتر/.test(nm) ? 'bitter' : /شعير/.test(nm) ? 'malt' : /بيانكي/.test(nm) ? 'bienky' : /مياه/.test(nm) ? 'water' : /لوز|طاقة|فونتانا/.test(nm) ? 'other' : /عصير|عنب|برتقال|رمان|ليمون|فراولة|أناناس|اناناس|كوكتيل|مانجو/.test(nm) ? 'juice' : 'other'; }
    function execYears() {
      var t = today(), a = +t.slice(0, 4), lo = a;
      withBr(multiBr() ? '' : '*', function () { T().jl.forEach(function (l) { var y = +l.d.slice(0, 4); if (y > 2000 && y < lo && l.bt !== '11') lo = y; }); });
      if (janData() && lo > 2026) lo = 2026;
      var o = []; for (var y = a; y >= lo; y--) o.push(y); return o;
    }
    // السنة التي تُفتح أولاً: سنة ما قبل 31 يوماً، فلا تُفتح سنة جديدة فارغة في أول يناير
    function execDefY(ys) { var y = +addD(today(), -31).slice(0, 4); return ys.indexOf(y) >= 0 ? y : ys[0]; }
    function execData(y) {
      var t = today(), p = { from: y + '-01-01', to: y + '-12-31', preset: 'custom' }; if (p.to > t) p.to = t;
      return withBr(multiBr() ? '' : '*', function () { return withJan(p, function () {
        var ck = 'execX:' + p.to; if (F.cache[ck]) return F.cache[ck];
        var mm = function (v) { return Math.round((v || 0) * 1000) / 1e9; }, mv = function (a, f) { return a.map(function (x) { return mm(f ? f(x) : x); }); };
        var r = roiData(p), Z = zData(p.from, p.to), cf = cfSummary(p.from, p.to), ind = cfIndirect(p.from, p.to), I = roiItems(p), CU = roiCust(p), d0 = addD(p.from, -1), rr = {}, zt = Z.t || {};
        roiRows(r).forEach(function (x) { rr[x.k] = { v: x.roiA, base: mm(x.base), num: mm(x.num) }; });
        // الأرصدة: أول الفترة ثم آخر كل شهر
        var si = evStockIds(), o0 = { s: si.length ? balance(si, null, d0).close : 0, c: balance(recvIds(), null, d0).close, t: cashBal(d0) };
        if (!F.janOn && Math.abs(o0.s) + Math.abs(o0.c) < 1) o0 = { s: r.pts[0].stock, c: r.pts[0].recv, t: r.pts[0].cash };   // سنة تبدأ بقيد افتتاحي داخلها
        var z0 = (zt.open || 0) + (zt.opn || 0), zm = Z.months || [], opT = zm.reduce(function (s, m) { return s + (m.opn || 0); }, 0);
        // المصروفات حسب النوع شهرياً
        var ec = {}, em = {}, mix = {}; r.ms.forEach(function (m, i) { mix[m] = i; });
        ['comm', 'adv', 'disc', 'dmg'].forEach(function (k) { em[k] = r.ms.map(function () { return 0; }); });
        var plE = {}; T().jl.forEach(function (l) { if (l.bt === '11' && l.d >= p.from && l.d <= p.to && roiCats()[l.a] === 'pl') plE[l.e] = 1; });
        T().jl.forEach(function (l) {
          if (l.d < p.from || l.d > p.to || (l.bt === '11' && !plE[l.e]) || roiCats()[l.a] !== 'pl') return;
          var k = ec[l.a]; if (k === undefined) k = ec[l.a] = execExp(l.a); if (k) em[k][mix[l.d.slice(0, 7)]] += l.dr - l.cr;
        });
        var exp = {}, eT = 0; Object.keys(em).forEach(function (k) { exp[k] = sum(em[k], function (x) { return x; }); eT += exp[k]; }); Object.keys(exp).forEach(function (k) { if (exp[k] < 0) { eT -= exp[k]; exp[k] = 0; } }); exp.oth = r.gp - r.np - eT;   // نوع صافيه دائن يدخل في الباقي
        // النقدية حسب البنود
        var gn = function (f) { return sum(Object.keys(cf.g).filter(f), function (k) { return cf.g[k].inn - cf.g[k].out; }); };
        var isC = function (k) { return isCustK(k) || /^(brcol|brret)/.test(k) || k === 'custx' || k === 'custr' || k === 'janx'; };
        var known = function (k) { return isC(k) || /^(eq|sales|zahra|fixed|supp|stock|br)$/.test(k); }, one = function (q) { return function (k) { return q.indexOf(k) >= 0; }; };
        var CF = { open: cf.open, close: cf.close, cust: gn(isC), eq: gn(one(['eq'])), sal: gn(one(['sales'])), z: gn(one(['zahra'])), fix: gn(one(['fixed'])), sup: gn(one(['supp', 'stock'])), br: gn(one(['br'])), opx: gn(function (k) { return !known(k); }) };
        // من الربح إلى النقد
        var ch = ind.ch, cn = function (f) { return sum(Object.keys(ch).filter(f), function (k) { return ch[k]; }); };
        var IN = { np: r.np, nc: ind.np - r.np, stock: cn(one(['stock'])), cust: cn(isCustK), z: cn(one(['zahra'])), fix: cn(one(['fixed'])), br: cn(one(['br'])), eq: cn(one(['eq'])), net: cf.close - cf.open };
        IN.oth = IN.net - IN.np - IN.nc - IN.stock - IN.cust - IN.z - IN.fix - IN.br - IN.eq;
        // ديون العملاء: أربع مجموعات
        var G = { good: [], ok: [], weak: [], loss: [] };
        CU.rows.forEach(function (x) { if (x.rorc === null || x.avg < 1000) return; G[x.rorc >= 100 ? 'good' : x.rorc >= 50 ? 'ok' : x.rorc >= 0 ? 'weak' : 'loss'].push(x); });
        var cg = {}; Object.keys(G).forEach(function (k) { var L = G[k].sort(function (a, b) { return b.avg - a.avg; }); cg[k] = { n: L.length, avg: mm(sum(L, 'avg')), gp: mm(sum(L, 'gp')), close: mm(sum(L, 'close')), rorc: sum(L, 'avg') > 0 ? sum(L, 'gp') / sum(L, 'avg') * 100 * r.ann : 0, nm: L.slice(0, 6).map(function (x) { return [custName(x.id), mm(x.avg), mm(x.gp)]; }) }; });
        // الأصناف: سريع ورابح، رابح بطيء، راكد
        var it = { fast: [], slow: [], dead: [] };
        I.rows.forEach(function (x) { if (!x.sales && x.close > 1000) it.dead.push(x); else if (x.gmroi !== null && x.gmroi >= 150) it.fast.push(x); else if (x.gmroi !== null && x.gmroi < 80 && x.avgStk > 5000) it.slow.push(x); });
        var ig = {}; Object.keys(it).forEach(function (k) { var L = it[k].sort(function (a, b) { return k === 'fast' ? b.gp - a.gp : b.avgStk - a.avgStk; }); ig[k] = { n: L.length, v: mm(sum(L, k === 'dead' ? 'close' : 'avgStk')), gp: mm(sum(L, 'gp')), nm: L.slice(0, 5).map(function (x) { return [itemName(x.id), mm(k === 'dead' ? x.close : x.avgStk), mm(x.gp)]; }) }; });
        var fam = {}; I.rows.forEach(function (x) { if (x.close > 0.5) { var k = execFam(itemName(x.id)); fam[k] = (fam[k] || 0) + x.close; } });
        // الجهات
        var brs = !multiBr() ? [] : branches().map(function (b) { return [b.code, b.name]; }).concat([['*', 'الشركة كلها']]).map(function (b) { return withBr(b[0], function () { var q = roiData(p), v = roiPct(q.np, q.a_assets); return { c: b[0], n: b[1], roa: v === null ? null : v * q.ann, np: mm(q.np), a: mm(q.a_assets) }; }); });
        var pend = RC_KINDS.map(function (k) { var L = rcIn(p.from, p.to).filter(function (x) { return x.k === k[0]; }); return { k: k[0], n: L.length, v: mm(sum(L, function (x) { return Number(x.v) || 0; })) }; }).filter(function (k) { return k.n; });
        var mR = r.ms.map(function (m) { return evClip(m, p.from, p.to); }), ss = mR.map(function (q) { return salesStats(q[0], q[1]); });
        var X = {
          v: 1, y: y, from: p.from, to: p.to, full: p.to === y + '-12-31' ? 1 : 0, n: r.ms.length, mi: r.ms.map(function (m) { return +m.slice(5); }), jan: F.janOn ? 1 : 0, days: r.days, ann: r.ann,
          asof: (F.meta && F.meta.last ? String(F.meta.last).slice(0, 16) : ''), at: RK.nowStr().slice(0, 16), who: brName(multiBr() ? '' : '*'),
          sales: mv(ss, function (s) { return s.net; }), gross: mv(ss, function (s) { return s.sales; }), ret: mv(ss, function (s) { return s.ret; }), npm: mv(r.months, function (m) { return m.np; }), gpm: mv(r.months, function (m) { return m.gp; }), comm: mv(em.comm), coll: mv(mR, function (q) { return collAll(q[0], q[1]).tot; }),
          T: { sales: mm(r.sales), cost: mm(r.cogs), gp: mm(r.gp), np: mm(r.np), coll: mm(collAll(p.from, p.to).tot) }, exp: { comm: mm(exp.comm), adv: mm(exp.adv), disc: mm(exp.disc), dmg: mm(exp.dmg), oth: mm(exp.oth) },
          s: mv([o0.s].concat(r.pts.slice(1).map(function (q) { return q.stock; }))), c: mv([o0.c].concat(r.pts.slice(1).map(function (q) { return q.recv; }))), t: mv([o0.t].concat(r.pts.slice(1).map(function (q) { return q.cash; }))), z: mv([z0].concat(zm.map(function (m) { return m.close; }))),
          buy: mv(zm, function (m) { return m.purch - m.ret; }), pay: mv(zm, function (m) { return m.pay; }),
          Z: { open: mm(z0), buy: mm((zt.purch || 0) - (zt.ret || 0)), add: mm(zt.othC), pay: mm(zt.pay), less: mm(zt.othD), close: mm(zt.close), off: mm(Z.off) },
          cf: {}, ind: {}, roi: rr, inv0: mm(r.inv0), turn: r.a_stock > 0 ? r.cogs / r.a_stock * r.ann : 0, dos: r.cogs > 0 ? r.a_stock / (r.cogs / r.days) : 0, mgc: r.cogs > 0 ? r.gp / r.cogs * 100 : 0, dso: r.sales > 0 ? r.a_recv / (r.sales / r.days) : 0,
          cg: cg, ig: ig, fam: {}, brs: brs, pend: pend
        };
        Object.keys(CF).forEach(function (k) { X.cf[k] = mm(CF[k]); }); Object.keys(IN).forEach(function (k) { X.ind[k] = mm(IN[k]); }); Object.keys(fam).forEach(function (k) { X.fam[k] = mm(fam[k]); });
        if (Math.abs(opT) > 1 && window.console) console.info('نسخة الإدارة: قيود افتتاحية للزهراء داخل الفترة', opT);
        return (F.cache[ck] = X);
      }); });
    }
