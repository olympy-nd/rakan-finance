    /* ---------- تقارير الإدارة المطبوعة (PDF): التدفقات النقدية، موقف الزهراء، التقييم الشامل ---------- */
    function evKit() {
      var K = {};
      K.e = function (s) { return esc(String(s == null ? '' : s)); };
      // رابط يفتح تفصيل السطر في المنظومة (يعمل من ملف PDF بعد تسجيل الدخول)
      K.dl = function (html, r, p, key, x) { return '<a class="dl" href="' + esc(dlURL(r, p, key, x)) + '">' + html + '</a>'; };
      K.n0 = function (v) { v = Number(v) || 0; return (v < -0.0005 ? '−' : '') + Math.abs(v).toLocaleString('en-US', { maximumFractionDigits: 3, minimumFractionDigits: Math.abs(v % 1) > 0.0005 ? 3 : 0 }); };
      K.money = function (v) { return '<span class="num" dir="ltr">' + K.n0(v) + '</span> <span class="cur">د.ل</span>'; };
      K.mm = function (v) { return Math.abs(Number(v) || 0) < 0.0005 ? '—' : K.money(v); };
      K.dmy = function (d) { d = String(d || ''); return d.slice(8, 10) + '/' + d.slice(5, 7) + '/' + d.slice(0, 4); };
      K.pc = function (v) { return (Number(v) || 0).toFixed(1) + '%'; };
      K.dev = function (v, good) { var up = v >= 0, ok = good === undefined ? up : (up === good); return '<span class="' + (ok ? 'pos' : 'neg') + '" dir="ltr">' + (up ? '+' : '−') + Math.abs(v).toFixed(1) + '%</span>'; };
      K.mln = function (v) { return (Math.abs(v) >= 1e6 ? (v / 1e6).toFixed(2) + ' مليون' : Math.round(v).toLocaleString('en-US')) + ' د.ل'; };
      K.head = function (title, kicker, sub, from, to) {
        var now = RK.nowStr(), brn = multiBr() ? brName(F.curBr || '*') : '';
        return '<div class="bar"></div><header><div class="logo"><img src="logo.png" alt=""></div><div class="meta"><div>تاريخ الإصدار: <b>' + K.dmy(now.slice(0, 10)) + '</b></div><div>آخر بيانات من سراج: <b>' + K.e((F.meta && F.meta.last) || '') + '</b></div><span class="pr-pill">سري — للاستخدام الداخلي</span></div></header>' +
          '<div class="kicker">' + K.e(kicker) + '</div><h1>' + K.e(title) + '</h1><div class="sub">' + sub + (brn ? ' · ' + K.e(brn) : '') + ' · المصدر: منظومة سراج</div>' +
          '<div class="period">الفترة &nbsp; من <b>' + K.dmy(from) + '</b> إلى <b>' + K.dmy(to) + '</b></div>';
      };
      K.kpi = function (list) { var cols = list.length > 4 ? 3 : list.length, mx = Math.max.apply(null, list.map(function (x) { return String(x[1]).replace(/<[^>]+>/g, '').length; })), fs = function () { return cols >= 4 && mx > 15 ? ' style="font-size:17px"' : ''; }; return '<div class="pr-kpi' + (list.length > cols ? ' wrap' : '') + '" style="grid-template-columns:repeat(' + cols + ',1fr)">' + list.map(function (x, i) { return '<div' + (i ? '' : ' class="hero"') + '><span>' + (/^<a /.test(x[0]) ? x[0] : K.e(x[0])) + '</span><b' + fs(x[1]) + '>' + x[1] + '</b>' + (x[2] ? '<span>' + x[2] + '</span>' : '') + '</div>'; }).join('') + '</div>'; };
      K.h2 = function (i, t, pb) { return '<h2' + (pb ? ' class="pb"' : '') + '><i>' + i + '</i>' + K.e(t) + '</h2>'; };
      K.lead = function (t) { return '<p class="lead">' + t + '</p>'; };
      K.obs = function (list) { return '<ul class="obs">' + list.filter(Boolean).map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul>'; };
      K.table = function (head, rows, foot, cls) {
        return '<table class="t' + (cls ? ' ' + cls : '') + '"><thead><tr>' + head.map(function (h) { return '<th>' + K.e(h) + '</th>'; }).join('') + '</tr></thead><tbody>' + rows.join('') + '</tbody>' + (foot ? '<tfoot>' + foot + '</tfoot>' : '') + '</table>';
      };
      K.sig = function () { return '<div class="sig"><div><b>أعدّه: رئيس قسم التسويات المصرفية</b><span>&nbsp;</span></div><div><b>راجعه: رئيس قسم الحسابات</b><span>&nbsp;</span></div><div><b>اعتمده: المدير المالي</b><span>&nbsp;</span></div></div>'; };
      // أعمدة مزدوجة (مثلاً المشتريات والمدفوعات) بالألف دينار، مع قيم سالبة إن وُجدت
      K.bars = function (data, names, cap) {
        var W = 700, H = 220, pl = 10, pr = 64, pt = 22, pb = 34, n = data.length || 1, ser = names.length;
        var vals = []; data.forEach(function (d) { d.v.forEach(function (x) { vals.push(x); }); });
        var mx = Math.max.apply(null, vals.concat([1])) * 1.12, mn = Math.min.apply(null, vals.concat([0])) * 1.12, rng = mx - mn || 1;
        var y = function (v) { return pt + (mx - v) / rng * (H - pt - pb); }, bw = (W - pl - pr) / n, cols = ['#0C4CA2', '#F15C22', '#0E7A4B'];
        var step = Math.pow(10, Math.floor(Math.log10(rng / 4))), st = Math.ceil(rng / 4 / step) * step, grid = '';
        for (var g = Math.ceil(mn / st) * st; g <= mx; g += st) grid += '<line x1="' + pl + '" x2="' + (W - pr) + '" y1="' + y(g).toFixed(1) + '" y2="' + y(g).toFixed(1) + '" stroke="' + (Math.abs(g) < 1e-9 ? '#9AA6B8' : '#DCE3EE') + '"/><text x="' + (W - pr + 6) + '" y="' + (y(g) + 3).toFixed(1) + '" font-size="9" fill="#5B6678">' + Math.round(g / 1000).toLocaleString('en-US') + '</text>';
        var bars = data.map(function (d, i) {
          var x0 = W - pr - (i + 1) * bw + bw * 0.14, w = bw * 0.72 / ser;
          return d.v.map(function (v, j) { var y1 = y(Math.max(v, 0)), y2 = y(Math.min(v, 0)), bx = x0 + (ser - 1 - j) * w; return '<rect x="' + bx.toFixed(1) + '" y="' + y1.toFixed(1) + '" width="' + (w * 0.9).toFixed(1) + '" height="' + Math.max(0.5, y2 - y1).toFixed(1) + '" rx="2" fill="' + cols[j] + '"/>'; }).join('') +
            '<text x="' + (x0 + bw * 0.36).toFixed(1) + '" y="' + (H - pb + 16) + '" text-anchor="middle" font-size="10" fill="#5B6678">' + K.e(d.l) + '</text>';
        }).join('');
        var leg = names.map(function (nm, j) { return '<span style="display:inline-flex;align-items:center;gap:4px;margin-inline-start:12px"><i style="width:10px;height:10px;border-radius:2px;background:' + cols[j] + ';display:inline-block"></i>' + K.e(nm) + '</span>'; }).join('');
        return '<div class="pr-chart"><svg viewBox="0 0 ' + W + ' ' + H + '" width="100%">' + grid + bars + '</svg><div class="cap">' + leg + ' — ' + K.e(cap) + '</div></div>';
      };
      K.foot = function (t) { return '<p class="pnote">' + K.e(t) + ' · تقارير راكان تقرأ من سراج ولا تعدّل فيه.</p>'; };
      return K;
    }
    function updn(v, up, dn) { return v >= 0 ? up : dn; }

    /* ---------- التدفقات النقدية ---------- */
    function cfDocHTML(p) {
      var K = evKit(), S0 = cfSummary(p.from, p.to), I = cfIndirect(p.from, p.to), ms = evMonths(p.from, p.to);
      var g = function (k) { var r = S0.g[k]; return r ? r.inn - r.out : 0; };
      var secNet = {}; CF_SEC.forEach(function (s) { secNet[s[0]] = sum(CF_ORDER.filter(function (k) { return CF_CLS[k][0] === s[0]; }), g); });
      var M = ms.map(function (m) { var r = evClip(m, p.from, p.to), x = cfSummary(r[0], r[1]); x.m = m; return x; });
      var rc = { coll: rcSum(p.from, p.to, 'coll'), zahra: rcSum(p.from, p.to, 'zahra'), exp: rcSum(p.from, p.to, 'exp'), oin: rcSum(p.from, p.to, 'oin'), oout: rcSum(p.from, p.to, 'oout') };
      var rcNet = rc.coll + rc.oin - rc.zahra - rc.exp - rc.oout;
      // القائمة المباشرة
      var drows = ['<tr class="hl"><td class="pr-lbl">رصيد النقدية أول المدة' + (Math.abs(S0.opn) > 0.0005 ? '<div class="sm muted">' + K.e(CF_OPEN_NOTE) + '</div>' : '') + '</td><td></td><td></td><td class="m b">' + K.money(S0.open) + '</td></tr>'];
      CF_SEC.forEach(function (sec) {
        var ks = CF_ORDER.filter(function (k) { return CF_CLS[k][0] === sec[0] && S0.g[k]; }); if (!ks.length) return;
        drows.push('<tr class="sec"><td colspan="3">' + K.e(sec[1]) + '</td><td class="m">' + K.money(secNet[sec[0]]) + '</td></tr>');
        ks.forEach(function (k) { var r = S0.g[k]; drows.push('<tr><td>' + K.e(CF_CLS[k][1]) + (CF_CLS[k][2] ? '<div class="muted sm">' + K.e(CF_CLS[k][2]) + '</div>' : '') + '</td><td class="m">' + K.mm(r.inn) + '</td><td class="m">' + K.mm(r.out) + '</td><td class="m b">' + K.money(r.inn - r.out) + '</td></tr>'); });
      });
      drows.push('<tr class="sec"><td>صافي التدفق النقدي للفترة</td><td class="m">' + K.money(S0.inn) + '</td><td class="m">' + K.money(S0.out) + '</td><td class="m">' + K.money(S0.net) + '</td></tr>');
      var direct = K.table(['البند', 'داخل', 'خارج', 'الصافي'], drows, '<tr><td colspan="3">رصيد النقدية آخر المدة حسب الدفاتر</td><td class="m">' + K.money(S0.close) + '</td></tr>' +
        (Math.abs(rcNet) > 0.0005 ? '<tr><td colspan="3">أثر بنود التسوية المصرفية غير المقيدة</td><td class="m">' + K.money(rcNet) + '</td></tr><tr><td colspan="3">رصيد النقدية بعد التسوية</td><td class="m">' + K.money(S0.close + rcNet) + '</td></tr>' : ''));
      // غير المباشرة
      var irows = ['<tr class="hl"><td class="pr-lbl">صافي الربح (الخسارة) للفترة</td><td class="m b">' + K.money(I.np) + '</td></tr>'], itot = I.np;
      CF_SEC.forEach(function (sec) {
        var ks = CF_ORDER.filter(function (k) { return CF_CLS[k][0] === sec[0] && Math.abs(I.ch[k] || 0) > 0.0005; }); if (!ks.length) return;
        var st = sum(ks, function (k) { return I.ch[k]; }); itot += st;
        irows.push('<tr class="sec"><td>' + K.e(sec[0] === 'op' ? 'تسويات رأس المال العامل (تشغيلية)' : sec[1]) + '</td><td class="m">' + K.money(st) + '</td></tr>');
        ks.forEach(function (k) { irows.push('<tr><td>' + K.e(IND_LBL[k] || CF_CLS[k][1]) + '</td><td class="m">' + K.money(I.ch[k]) + '</td></tr>'); });
      });
      var indirect = K.table(['البند', 'المبلغ'], irows, '<tr><td>صافي التغير في النقدية</td><td class="m">' + K.money(itot) + '</td></tr><tr><td>رصيد أول المدة + صافي التغير = رصيد آخر المدة</td><td class="m">' + K.money(S0.open + itot) + '</td></tr>');
      // الشهري
      var mrows = M.map(function (x) { return '<tr><td class="pr-lbl">' + K.e(monthLabel(x.m)) + '</td><td class="m">' + K.money(x.open) + '</td><td class="m">' + K.mm(x.inn) + '</td><td class="m">' + K.mm(x.out) + '</td><td class="m b">' + K.money(x.net) + '</td><td class="m">' + K.money(x.close) + '</td></tr>'; });
      var monthly = K.table(['الشهر', 'أول الشهر', 'داخل', 'خارج', 'صافي التدفق', 'آخر الشهر'], mrows, '<tr><td>الإجمالي</td><td class="m">' + K.money(S0.open) + '</td><td class="m">' + K.money(S0.inn) + '</td><td class="m">' + K.money(S0.out) + '</td><td class="m">' + K.money(S0.net) + '</td><td class="m">' + K.money(S0.close) + '</td></tr>');
      var mcls = M.map(function (x) { var o = { m: x.m }; CF_ORDER.forEach(function (k) { var r = x.g[k]; o[k] = r ? r.inn - r.out : 0; }); return o; });
      var ks2 = CF_ORDER.filter(function (k) { return S0.g[k]; });
      var mcat = K.table(['البند'].concat(ms.map(function (m) { return MONTHS[+m.slice(5, 7) - 1]; }), ['الإجمالي']), ks2.map(function (k) { return '<tr><td class="pr-lbl">' + K.e(CF_CLS[k][1]) + '</td>' + mcls.map(function (o) { return '<td class="m">' + (Math.abs(o[k]) > 0.0005 ? '<span class="num" dir="ltr">' + K.n0(Math.round(o[k])) + '</span>' : '—') + '</td>'; }).join('') + '<td class="m b"><span class="num" dir="ltr">' + K.n0(Math.round(g(k))) + '</span></td></tr>'; }), null, 'd');
      // أهم الحسابات المقابلة
      var accAll = {}; S0.L.forEach(function (o) { var da = brDisp(o.a); accAll[da] = (accAll[da] || 0) + o.v; });
      var topIn = Object.keys(accAll).filter(function (a) { return accAll[a] > 0; }).sort(function (a, b) { return accAll[b] - accAll[a]; }).slice(0, 8);
      var topOut = Object.keys(accAll).filter(function (a) { return accAll[a] < 0; }).sort(function (a, b) { return accAll[a] - accAll[b]; }).slice(0, 8);
      var tl = function (list) { return K.table(['الحساب', 'البند', 'المبلغ'], list.map(function (a) { return '<tr><td>' + K.e(accName(a)) + ' <span class="muted">' + K.e((acc(a) || {}).code) + '</span></td><td>' + K.e(CF_CLS[cfClass(F.D.byAcc[a] ? a : (brList().filter(function (b) { return b.did === a; })[0] || { ids: [a] }).ids[0])][1]) + '</td><td class="m b">' + K.money(Math.abs(accAll[a])) + '</td></tr>'; })); };
      // الملخص المكتوب
      var opN = secNet.op, srcs = CF_ORDER.filter(function (k) { return g(k) > 0; }).sort(function (a, b) { return g(b) - g(a); }), uses = CF_ORDER.filter(function (k) { return g(k) < 0; }).sort(function (a, b) { return g(a) - g(b); });
      var MA = M.filter(function (x) { return x.inn + x.out > 0.0005; }), best = MA.slice().sort(function (a, b) { return b.net - a.net; })[0], worst = MA.slice().sort(function (a, b) { return a.net - b.net; })[0];
      var obs = [
        '<b>النتيجة:</b> بدأت الفترة بنقدية ' + K.money(S0.open) + ' وانتهت بـ ' + K.money(S0.close) + '، أي ' + updn(S0.net, 'زادت', 'نقصت') + ' بمقدار ' + K.money(Math.abs(S0.net)) + '.',
        '<b>النشاط التشغيلي</b> ' + updn(opN, 'وفّر', 'استهلك') + ' نقدية صافية ' + K.money(Math.abs(opN)) + (Math.abs(I.np) > 0.0005 ? '، مقابل صافي ربح دفتري ' + K.money(I.np) + '؛ والفرق بينهما سببه التغير في العملاء والمخزون والموردين (انظر الطريقة غير المباشرة).' : '.'),
        srcs.length ? '<b>أكبر مصادر النقدية:</b> ' + srcs.slice(0, 3).map(function (k) { return K.e(CF_CLS[k][1]) + ' ' + K.money(g(k)); }).join('، ') + '.' : '',
        uses.length ? '<b>أكبر استخدامات النقدية:</b> ' + uses.slice(0, 3).map(function (k) { return K.e(CF_CLS[k][1]) + ' ' + K.money(-g(k)); }).join('، ') + '.' : '',
        S0.g.zahra && Object.keys(S0.g).some(isCustK) ? '<b>العلاقة بين التحصيل والزهراء:</b> ذهب ' + K.pc(pct(-g('zahra'), sum(Object.keys(S0.g).filter(isCustK), g))) + ' من صافي المقبوضات من العملاء إلى شركة الزهراء.' : '',
        MA.length > 1 ? '<b>أفضل شهر نقدياً:</b> ' + K.e(monthLabel(best.m)) + ' (' + K.money(best.net) + ')، <b>وأضعفها:</b> ' + K.e(monthLabel(worst.m)) + ' (' + K.money(worst.net) + ').' : '',
        Math.abs(rcNet) > 0.0005 ? '<b>بنود غير مقيدة:</b> في كشوف المصارف تحصيلات غير مسجلة ' + K.money(rc.coll) + ' ومدفوعات للزهراء ' + K.money(rc.zahra) + ' ومصروفات ' + K.money(rc.exp) + '؛ صافي أثرها على النقدية ' + K.money(rcNet) + ' ويجب قيدها لتطابق الدفاتر المصارف.' : ''
      ];
      var chart = K.bars(M.map(function (x) { return { l: MONTHS[+x.m.slice(5, 7) - 1], v: [x.inn, x.out] }; }), ['داخل', 'خارج'], 'النقدية الداخلة والخارجة شهرياً بالألف دينار');
      return '<div class="pro">' + K.head('قائمة التدفقات النقدية', 'تقرير مرفوع إلى الإدارة العامة', 'بالطريقتين المباشرة وغير المباشرة مع التحليل الشهري', p.from, p.to) +
        K.kpi([['صافي التدفق النقدي', K.money(S0.net)], ['النقدية أول المدة', K.money(S0.open)], ['التدفق التشغيلي', K.money(opN)], ['المدفوع للزهراء', K.money(-g('zahra'))], ['النقدية آخر المدة', K.money(S0.close)]]) +
        K.h2(1, 'الملخص للإدارة') + K.obs(obs) + chart +
        K.h2(2, 'القائمة بالطريقة المباشرة', true) + K.lead('من أين جاءت النقدية وأين صُرفت. «داخل» ما دخل الصناديق والمصارف من كل بند، و«خارج» ما خرج منها. التحويل بين الصناديق والمصارف لا يُحسب لأنه لا يغيّر مجموع النقدية.') + direct +
        K.h2(3, 'القائمة بالطريقة غير المباشرة', true) + K.lead('تبدأ بصافي الربح الدفتري ثم تُسوّى بما لم يتحوّل إلى نقد: زيادة مديونية العملاء أو المخزون تحجز نقدية فتُطرح، وزيادة المستحق للموردين توفّر نقدية فتُضاف. النتيجة تساوي صافي التغير في الطريقة المباشرة.') + indirect +
        K.h2(4, 'التدفقات شهرياً', true) + monthly + '<div style="height:10px"></div>' + mcat +
        (abList().length ? K.h2('أ', 'أرصدة المصارف حسب الكشوف') + abHTML(K) : '') +
        K.h2(5, 'أكبر الحسابات المؤثرة') + '<div class="lead">أكبر مصادر النقدية</div>' + tl(topIn) + '<div class="lead" style="margin-top:8px">أكبر استخدامات النقدية</div>' + tl(topOut) +
        K.sig() + K.foot(CF_NOTE) + '</div>';
    }

    /* ---------- موقف الزهراء ---------- */
    /* تفاصيل البطاقات داخل الملف التفاعلي (p.htm): لكل مفتاح تفصيل قسم.
     * القوائم الطويلة تُحفظ مرة واحدة (ap-zb-… وأقسام أشهر التحصيل ap-cm-…) ولكل صف data-z = الشهر|خصائصه؛
     * وقسم المفتاح يجمع منها ما يطابق data-f (الخانة الفارغة = الكل، وj يناير، وr ما بعده)، فلا تتكرر البيانات. */
    function zApReg(K, Z, p) {
      var ids = {}, order = [], sd = {}, SK = { 'سراج': 's' }; SK[ZSRC.miz] = 'm'; SK[ZSRC.odo] = 'o'; var SC = { srj: 's', miz: 'm', odo: 'o' };
      var ex = { 'z:off': 'off', 'z:rc': 'rcb', 'z:rcb': 'rcb', 'z:rcp': 'rcp', 'z:ja': 'm-2026-01', 'z:opn': 'opn', 'z:othC': 'othC', 'z:othD': 'othD', 'z:purch': 'purch', 'z:ret': 'ret', 'z:pay': 'pay' };
      var zj = { 'z:jp': ['purch', 'فواتير الشراء', 'odo'], 'z:jr': ['purch', 'المرتجعات', 'odo'], 'z:jn': ['purch', '', 'odo'], 'z:p2': ['purch', 'فواتير الشراء', 'srj'], 'z:r2': ['purch', 'المرتجعات', 'srj'], 'z:jy': ['pay', '', 'miz'], 'z:y2': ['pay', '', 'srj'], 'z:jc': ['acct', 'إعادة تقييم المخزون', 'miz'], 'z:c2': ['acct', 'قيود دائنة أخرى', 'srj'] };
      var id = function (key) {
        key = String(key); var m = key.match(/^zq:coll:(\d{4}-\d\d)$/);
        if (m) return 'ap-cm-' + m[1]; if (key.indexOf('zm:') === 0) return 'ap-m-' + key.slice(3); if (ex[key]) return 'ap-' + ex[key];
        if (!ids[key]) { ids[key] = 'ap-z' + (order.length + 1); order.push(key); } return ids[key];
      };
      var lk = function (h, key) { var m = String(key || '').match(/^zq:coll:(\d{4}-\d\d)$/); if (m && !coll().some(function (x) { return x.d.slice(0, 7) === m[1]; })) return h; return key ? '<a class="dl" href="#' + id(key) + '">' + h + '</a>' : h; };
      var CTN = { purch: 'المشتريات', pay: 'المدفوعات', sales: 'المبيعات', acct: 'حساب شركة الزهراء', stock: 'المخزون', coll: 'التحصيلات' }, PN = { j: 'يناير 2026', r: 'باقي الفترة' };
      var back = ' <a class="dl ap-back" href="#ap-top">↩ الملخص</a></h2>';
      var B = {}, IT = {}, dests = [];
      var base = function (cat) {
        if (B[cat]) return B[cat];
        var L = zSrcItems(p, Z, cat).filter(function (x) { return x.d; }), o = [], by = {}; IT[cat] = [];
        if (cat === 'acct') L = L.filter(function (x) { return ['فواتير الشراء', 'المرتجعات', 'المدفوعات'].indexOf(x.it) < 0; });
        L.forEach(function (x) {
          var i = IT[cat].indexOf(x.it); if (i < 0) i = IT[cat].push(x.it) - 1;
          if (cat === 'sales') { var g = by[x.inv.id]; if (g) { g.v += x.v; return; } by[x.inv.id] = g = { d: x.d, doc: (x.it === 'المرتجعات' ? 'مرتجع مبيع ' : 'مبيع ') + x.inv.no, cp: acc(x.inv.ck) ? accName(brDisp(x.inv.ck)) : x.inv.name || '', ed: x.inv.note || '', s: x.s, i: i, v: x.v }; o.push(g); return; }
          var cp = x.o.cp ? accName(x.o.cp) : cat === 'stock' ? (F.D.byEntry[x.o.e] || []).filter(function (y) { return y.a !== x.o.a; }).map(function (y) { return accName(y.a); }).filter(function (v, a, A) { return A.indexOf(v) === a; }).slice(0, 2).join(' + ') : '';
          o.push({ d: x.d, doc: (x.o.btn || '') + ' ' + (x.o.no || ''), cp: cp, ed: x.o.ld || x.o.ed || '', s: x.s, i: i, v: x.v });
        });
        o.sort(function (a, b) { return a.d < b.d ? -1 : a.d > b.d ? 1 : 0; }); return (B[cat] = o);
      };
      var hd = function (cat) { return ['التاريخ', 'السند', 'المصدر', cat === 'sales' ? 'العميل' : 'الحساب المقابل', 'البيان', 'المبلغ']; };
      var okM = function (f, d) { var m = d.slice(0, 7); return !f || (f === 'j' ? d <= JAN_END : f === 'r' ? d > JAN_END : m === f); };
      // قسم مجمّع من قاعدة بشرط: per الفترة، it البند، s المصدر
      var virt = function (key, cat, per, it, s, title) {
        var A = base(cat), i = it ? IT[cat].indexOf(it) : -1, M = A.filter(function (x) { return okM(per, x.d) && (!it || x.i === i) && (!s || x.s === s); });
        return '<section class="aps" id="' + ids[key] + '" data-noexp="1" data-join="ap-zb-' + cat + '-" data-f="' + [per || '', s ? SC[s] : '', it ? i : ''].join('|') + '"><h2><i>م</i>' + K.e(title) + back + K.lead(fk(M.length) + ' حركة، مجموعها <b>' + K.money(sum(M, 'v')) + '</b>.') + K.table(hd(cat), [], '<tr><td colspan="5">الإجمالي (' + fk(M.length) + ' حركة)</td><td class="m">' + K.money(sum(M, 'v')) + '</td></tr>', 'ap') + '</section>';
      };
      var CR = null, coll = function () { return CR || (CR = actColl(p).rows || []); }, srcN = [];
      var ZM = new Map(), cz = function (x) { var z0 = ZM.get(x); if (z0) return z0; var e = zcDest(x), i = dests.indexOf(e); if (i < 0) i = dests.push(e) - 1; var b = srcN.indexOf(x.src); if (b < 0) b = srcN.push(x.src) - 1; z0 = [x.d.slice(0, 7), zcKind(x).charAt(0), zcSrc(x).charAt(0), b, i]; ZM.set(x, z0); return z0; }, nP = 0;
      var vcoll = function (key, per, f, title) {
        var M = coll().filter(function (x) { if (!okM(per, x.d)) return false; var z = cz(x); return f.every(function (v, i) { return v === '' || String(z[i + 1]) === String(v); }); });
        return '<section class="aps" id="' + ids[key] + '" data-noexp="1" data-join="ap-cm-" data-f="' + [per || ''].concat(f).join('|') + '"><h2><i>م</i>' + K.e(title) + back + K.lead(fk(M.length) + ' حركة، مجموعها <b>' + K.money(sum(M, 'v')) + '</b>.') + K.table(['التاريخ', 'السند'].concat((nP = nP || collAll(p.from, p.to).parts.length) > 1 ? ['الجهة'] : [], ['الصندوق / البنك', 'العميل', 'البيان', 'المبلغ']), [], '', 'ap') + '</section>';
      };
      var cellH = function (c, v) { if (v === '' || v === null || v === undefined) return ''; return c.t === 'money' ? K.mm(v) : c.t === 'pct' ? K.pc(v) : c.t === 'int' ? fk(v) : c.k === 'd' && /^\d{4}-/.test(v) ? K.dmy(v) : K.e(v); };
      var stat = function (key) {
        var d = R.zahra_position.drill(p, key), cs = d.cols, li = cs.findIndex(function (c) { return c.k === 'name' || c.k === 'm'; }); if (li < 0) li = 0;
        var tr = function (r, foot) { return '<tr>' + cs.map(function (c, i) { var h = cellH(c, r[c.k]); return '<td' + (c.t === 'money' ? ' class="m"' : c.t === 'int' || c.t === 'pct' ? ' class="c"' : '') + '>' + (!foot && r._dr && i === li ? lk(h, r._dr) : h) + '</td>'; }).join('') + '</tr>'; };
        (d.rows || []).forEach(function (r) { if (/:sd:/.test(r._dr || '')) sd[r._dr] = { s: r.src, it: r.name }; });
        return '<section class="aps" id="' + ids[key] + '" data-noexp="1"><h2><i>م</i>' + K.e(d.title) + back + (d.how || []).map(function (x) { return K.lead(x); }).join('') + K.table(cs.map(function (c) { return c.l; }), (d.rows || []).map(function (r) { return tr(r); }), d.total ? tr(d.total, 1) : '', 'ap') + '</section>';
      };
      var one = function (key) {
        var k = key.split(':'), cat = k[1], per = k[2], rest = k.slice(3).join(':'), P1 = per === 'j' || per === 'r' ? per : '', ps = function (x) { return PN[x] ? ' — ' + PN[x] : ''; }, z = zj[key];
        if (z) return virt(key, z[0], '', z[1], z[2], CTN[z[0]] + (z[1] ? ' — ' + z[1] : '') + ' (' + ZSRC[z[2]] + ')');
        if (k[0] !== 'zq') return stat(key);
        if (per === 'li') { var a = rest.split('|'); return virt(key, cat, a[0] === 'a' ? '' : a[0], a[1], a[2], CTN[cat] + ' — ' + a[1] + (a[2] ? ' (' + ZSRC[a[2]] + ')' : '') + ps(a[0])); }
        if (per === 'sd') { var g = sd[key], sk = Object.keys(ZSRC).filter(function (x) { return ZSRC[x] === g.s; })[0], bc = cat === 'acct' && (g.it === 'فواتير الشراء' || g.it === 'المرتجعات') ? 'purch' : cat === 'acct' && g.it === 'المدفوعات' ? 'pay' : cat; return virt(key, bc, '', bc === 'pay' && cat === 'acct' ? '' : g.it, sk, CTN[cat] + ' — ' + g.it + ' (' + g.s + ')'); }
        if ((cat === 'purch' || cat === 'pay') && per !== 'm' && per !== 'src' && per !== 'si') return virt(key, cat, P1 || (/^\d/.test(per) ? per : ''), '', '', CTN[cat] + (P1 ? ps(per) : /^\d/.test(per) ? ' — ' + monthLabel(per) : ''));
        if (cat === 'stock' && /^\d/.test(per)) return virt(key, cat, per, '', '', CTN.stock + ' — ' + monthLabel(per));
        if (cat === 'coll' && per === 'jd') return vcoll(key, 'j', ['', '', '', dests.indexOf(rest)], 'تحصيلات يناير — ' + rest);
        if (cat === 'coll' && per !== 'm' && per !== 'jsrc') { var q = rest.split('+'), kn = { cash: 'نقدي', bank: 'حوالات وبطاقات وصكوك', lump: 'غير مفصّلة' }, sm = q[0].match(/^src(\d)/), so = q[1] || (q[0] === 'srj' || q[0] === 'jan' ? q[0] : ''); return vcoll(key, P1, [kn[q[0]] ? q[0].charAt(0) : '', so ? so.charAt(0) : '', sm ? +sm[1] : '', ''], CTN.coll + (kn[q[0]] ? ' — ' + kn[q[0]] : '') + (sm ? ' — ' + srcN[+sm[1]] : '') + (so ? ' (' + zcSrcN(so) + ')' : '') + ps(per)); }
        return stat(key);
      };
      coll().forEach(cz);
      return { lk: lk, id: id, cz: cz, html: function () {
        var h = '', n; for (n = 0; n < order.length; n++) h += one(order[n]);   // القائمة تكبر أثناء الدوران: جداول فيها روابط لتفاصيل أدق
        Object.keys(B).forEach(function (cat) { h += '<section class="aps" id="ap-zb-' + cat + '-1"' + (cat === 'stock' || cat === 'sales' ? '' : ' data-noexp="1"') + '><h2><i>م</i>' + CTN[cat] + ' — كل الحركات' + back + K.table(hd(cat), B[cat].map(function (x) { return '<tr data-z="' + [x.d.slice(0, 7), SC[x.s], x.i].join('|') + '"><td class="c">' + K.dmy(x.d) + '</td><td class="c">' + K.e(x.doc) + '</td><td>' + K.e(ZSRC[x.s]) + '</td><td>' + K.e(x.cp) + '</td><td class="ap-ed">' + K.e(x.ed) + '</td><td class="m">' + K.money(x.v) + '</td></tr>'; }), '', 'ap') + '</section>'; });
        return h;
      } };
    }
    function zAppendix(K, Z, p, reg) {
      var back = '<a class="dl ap-back" href="#ap-top">↩ الملخص</a>';
      var row = function (o, c) { var cr = c === 'purch' || c === 'othC' || (c === 'opn' && o.v > 0); return '<tr><td class="c">' + K.dmy(o.d) + '</td><td class="c">' + K.e((o.btn || '') + ' ' + (o.no || '')) + '</td><td>' + K.e(accName(o.a)) + '</td><td class="ap-ed">' + K.e((c === 'pay' && o.cp ? 'المقابل: ' + accName(o.cp) + ' · ' : '') + (o.ed || '')) + '</td><td class="m">' + K.mm(Math.abs(o.v)) + '</td></tr>'; };
      var head = ['التاريخ', 'السند', 'الحساب', 'البيان', 'المبلغ'], nSec = 0, pb = function (n) { return nSec++ === 0 || n > 25 ? ' class="pb"' : ''; };
      var byD = function (a, b) { return a.d < b.d ? -1 : a.d > b.d ? 1 : 0; };
      var sec = function (id, title, list, c, intro) { if (!list.length) return ''; var tot = sum(list, function (o) { return Math.abs(o.v); }); return '<section class="aps" id="ap-' + id + '"><h2' + pb(list.length) + '><i>م</i>ملحق: ' + K.e(title) + ' ' + back + '</h2>' + (intro ? K.lead(intro) : '') + K.table(head, list.slice().sort(byD).map(function (o) { return row(o, c); }), '<tr><td colspan="4">الإجمالي (' + fk(list.length) + ' حركة)</td><td class="m">' + K.money(tot) + '</td></tr>', 'ap') + '</section>'; };
      var h = '';
      h += sec('opn', 'الأرصدة الافتتاحية', Z.L.opn, 'opn');
      h += sec('purch', 'فواتير الشراء من الزهراء', Z.L.purch, 'purch');
      h += sec('othC', 'قيود دائنة أخرى', Z.L.othC, 'othC', 'مبالغ زادت المستحق للزهراء بغير فواتير شراء.');
      h += sec('ret', 'مرتجعات الشراء', Z.L.ret, 'ret');
      h += sec('othD', 'قيود مدينة أخرى', Z.L.othD, 'othD', 'رد قيمة في نفس القيد أو تحويل بين حسابي الزهراء.');
      // المدفوعات مجمّعة حسب طريقة الدفع، ولكل طريقة رابط
      var vk = Object.keys(Z.via).sort(function (a, b) { return Z.via[b] - Z.via[a]; }), vIdx = {}; Object.keys(Z.via).forEach(function (k, i) { vIdx[k] = i; });
      if (Z.P.length) {
        h += '<section class="aps" id="ap-pay"><h2' + pb(99) + '><i>م</i>ملحق: كل المدفوعات للزهراء ' + back + '</h2>' + K.lead('مجمّعة حسب طريقة الدفع، ومرتبة بالتاريخ. ' + PAY_NOTE);
        vk.forEach(function (k) { var L0 = Z.P.filter(function (o) { return o.via === k; }).sort(byD); h += '<div class="ap-sub" id="ap-pv' + vIdx[k] + '"><b>' + K.e(k) + '</b> — ' + fk(L0.length) + ' حركة · ' + K.money(Z.via[k]) + '</div>' + K.table(head, L0.map(function (o) { return row(o, 'pay'); }), '<tr><td colspan="4">إجمالي ' + K.e(k) + '</td><td class="m">' + K.money(Z.via[k]) + '</td></tr>', 'ap'); });
        h += '</section>';
      }
      if (Math.abs(Z.off) > 0.0005) { var OL = []; Z.offIds.forEach(function (id) { (F.D.byAcc[id] || []).forEach(function (l) { if (l.d <= p.to) OL.push({ d: l.d, btn: l.btn, no: l.no, a: l.a, ed: l.ld || l.ed || '', v: l.dr - l.cr }); }); }); h += sec('off', 'حسابات تخفّض مديونية الزهراء', OL, 'off', 'رصيدها مبالغ لدى الزهراء، فيُخصم من المستحق لها.'); }
      [['rcp', 'zahra', 'دفعات للزهراء غير مسجلة في الدفاتر (معلقة في التسوية المصرفية)', 'دفعات ظاهرة في كشوف المصارف ولم تُقيَّد في الدفاتر بعد؛ تُطرح من المستحق للزهراء. تُعدَّل من الإعدادات ← تقييم النشاط والتسويات.'], ['rcb', 'zbr', 'حركات معلقة لدى الزهراء لم تُخفَّض بها المديونية بعد', 'تحصيلات فرع طرابلس المودعة في مصارف الزهراء.']].forEach(function (S) {
        var RL = rcIn(p.from, p.to).filter(function (x) { return x.k === S[1]; }).sort(byD); if (!RL.length) return;
        h += '<section class="aps" id="ap-' + S[0] + '"><h2' + pb(RL.length) + '><i>م</i>ملحق: ' + K.e(S[2]) + ' ' + back + '</h2>' + K.lead(S[3]) + K.table(['التاريخ', 'المصرف', 'البيان', 'المبلغ'], RL.map(function (x) { return '<tr><td class="c">' + K.dmy(x.d) + '</td><td>' + K.e(x.bank || '') + '</td><td class="ap-ed">' + K.e(x.note || '') + '</td><td class="m">' + K.money(Number(x.v)) + '</td></tr>'; }), '<tr><td colspan="3">الإجمالي (' + fk(RL.length) + ' حركة)</td><td class="m">' + K.money(sum(RL, function (x) { return Number(x.v); })) + '</td></tr>', 'ap') + '</section>';
      });
      // التحصيل تفصيلياً: ملخص شهري (لكل جهة)، وقسم لكل شهر بكل سنداته
      var CR = actColl(p).rows || [], ZC0 = zColl(p.from, p.to), pn0 = ZC0.CA.parts;
      if (CR.length) {
        var byM = {}; CR.forEach(function (x) { (byM[x.d.slice(0, 7)] = byM[x.d.slice(0, 7)] || []).push(x); });
        var multi = pn0.length > 1;
        var BX = boxRecon(p, CR);
        var collTabs = function (k) { return '<div class="ap-tabs"><a class="dl' + (k === 0 ? ' on' : '') + '" href="#ap-coll">حسب الشهر</a><a class="dl' + (k === 1 ? ' on' : '') + '" href="#ap-call">كل الحركات تفصيلياً (' + fk(CR.length) + ' سند)</a>' + (BX.length ? '<a class="dl' + (k === 2 ? ' on' : '') + '" href="#ap-bx">مطابقة مقبوضات الخزائن</a>' : '') + '</div>'; };
        if (BX.length) {
          var bxHead = ['الخزينة', 'إجمالي المقبوضات في الدفاتر', 'منها تحصيل عملاء', 'مقبوضات غير محتسبة تحصيلاً', 'فرق'];
          h += '<section class="aps" id="ap-bx"><h2><i>م</i>مطابقة مقبوضات الخزائن مع التحصيل <a class="dl ap-back" href="#ap-coll">↩ التحصيل</a></h2>' + collTabs(2) +
            K.lead('كل ما دخل الخزينة في الدفاتر (عدا القيود الافتتاحية) = تحصيل من العملاء بقاعدة لوحة المؤشرات + مقبوضات أخرى ليست تحصيلاً (سلف ترجع، عُهد، مصروفات وأجور مرتدّة، تحويلات من الإدارة، إيرادات أخرى...). اضغط الخزينة لتفاصيل غير المحتسب.') +
            K.table(bxHead, BX.map(function (b, i) { return '<tr><td class="pr-lbl"><a class="dl" href="#ap-bx' + i + '">' + K.e(b.box) + '</a>' + (BX.some(function (x) { return x.src !== b.src; }) ? '<br><small>' + K.e(b.src) + '</small>' : '') + '</td><td class="m">' + K.money(b.rec) + '</td><td class="m"><a class="dl" href="#ap-bxp' + i + '">' + K.money(b.coll) + '</a><br><small>' + fk(b.n) + ' سند</small></td><td class="m b"><a class="dl" href="#ap-bx' + i + '">' + K.mm(b.othT) + '</a></td><td class="m">' + K.mm(b.diff) + '</td></tr>'; }),
              '<tr><td>الإجمالي</td><td class="m">' + K.money(sum(BX, 'rec')) + '</td><td class="m">' + K.money(sum(BX, 'coll')) + '</td><td class="m">' + K.money(sum(BX, 'othT')) + '</td><td class="m">' + K.mm(sum(BX, 'diff')) + '</td></tr>', 'ap');
          BX.forEach(function (b, i) {
            var byG = {}; b.oth.forEach(function (o) { var g = byG[o.grp] = byG[o.grp] || { n: 0, v: 0 }; g.n++; g.v += o.v; });
            var gk = Object.keys(byG).sort(function (a, c) { return byG[c].v - byG[a].v; });
            h += '<div class="ap-sub" id="ap-bx' + i + '"><b>' + K.e(b.box) + '</b> — مقبوضات غير محتسبة تحصيلاً: ' + fk(b.oth.length) + ' حركة · ' + K.money(b.othT) + '</div>' +
              K.table(['التصنيف', 'عدد', 'المبلغ'], gk.map(function (g) { return '<tr><td>' + K.e(g) + '</td><td class="c">' + fk(byG[g].n) + '</td><td class="m">' + K.money(byG[g].v) + '</td></tr>'; }), '<tr><td>الإجمالي</td><td class="c">' + fk(b.oth.length) + '</td><td class="m">' + K.money(b.othT) + '</td></tr>', 'ap') +
              K.table(['التاريخ', 'السند', 'الحساب المقابل', 'التصنيف', 'البيان', 'المبلغ'], b.oth.map(function (o) { return '<tr><td class="c">' + K.dmy(o.d) + '</td><td class="c">' + K.e(o.doc) + '</td><td>' + K.e(o.acc) + '</td><td>' + K.e(o.grp) + '</td><td class="ap-ed">' + K.e(o.ed) + '</td><td class="m">' + K.money(o.v) + '</td></tr>'; }),
                '<tr><td colspan="5">الإجمالي</td><td class="m">' + K.money(b.othT) + '</td></tr>', 'ap');
          });
          h += '</section>';
          // تحصيل العملاء في كل خزينة: قائمة كاملة تُعرض صفحات (data-join) وتُصدَّر كاملة
          BX.forEach(function (b, i) {
            var L0 = CR.filter(function (x) { return x._ba === b.acc && (x._br || '') === b.br; }).sort(function (a, c) { return a.d < c.d ? -1 : a.d > c.d ? 1 : 0; });
            var hd = ['التاريخ', 'السند', 'العميل', 'البيان', 'المبلغ'];
            h += '<section class="aps" id="ap-bxp' + i + '" data-join="ap-bxr' + i + '-"><h2><i>م</i>تحصيل العملاء في ' + K.e(b.box) + ' (' + fk(L0.length) + ' سند) <a class="dl ap-back" href="#ap-bx">↩ المطابقة</a></h2>' +
              K.lead('سندات قبض العملاء التي دخلت هذه الخزينة واحتُسبت تحصيلاً. ما دخل الخزينة من غير العملاء تجده في <a class="dl" href="#ap-bx' + i + '">المقبوضات غير المحتسبة تحصيلاً</a>.') +
              K.table(hd, [], '<tr><td colspan="4">الإجمالي (' + fk(L0.length) + ' سند)</td><td class="m">' + K.money(sum(L0, 'v')) + '</td></tr>', 'ap') + '</section>' +
              '<section class="aps" id="ap-bxr' + i + '-1">' + K.table(hd, L0.map(function (x) { return '<tr><td class="c">' + K.dmy(x.d) + '</td><td class="c">' + K.e(x.doc) + '</td><td>' + K.e(x.cust) + '</td><td class="ap-ed">' + K.e(x.ed || '') + '</td><td class="m">' + K.mm(x.v) + '</td></tr>'; })) + '</section>';
          });
        }
        h += '<section class="aps" id="ap-coll"><h2' + pb(99) + '><i>م</i>ملحق: التحصيل تفصيلياً ' + back + '</h2>' + K.lead('بقاعدة «التحصيل» في لوحة المؤشرات' + (multi ? '، للإدارة العامة وتحصيل كل فرع من عملائه' : '') + '. اضغط أي شهر لسنداته.') + collTabs(0) +
          K.table(['الشهر'].concat(multi ? pn0.map(function (x) { return x.n; }) : [], ['الإجمالي', 'عدد السندات']), ZC0.ms.filter(function (m) { return m.tot; }).map(function (m) { return '<tr><td class="pr-lbl"><a class="dl" href="#ap-cm-' + m.m + '">' + K.e(monthLabel(m.m)) + '</a></td>' + (multi ? m.parts.map(function (x) { return '<td class="m">' + K.mm(x.v) + '</td>'; }).join('') : '') + '<td class="m b">' + K.money(m.tot) + '</td><td class="c">' + fk((byM[m.m] || []).length) + '</td></tr>'; }),
            '<tr><td>الإجمالي</td>' + (multi ? pn0.map(function (x) { return '<td class="m">' + K.money(x.v) + '</td>'; }).join('') : '') + '<td class="m">' + K.money(ZC0.CA.tot) + '</td><td class="c">' + fk(CR.length) + '</td></tr>', 'ap') + '</section>';
        // كل السندات في جدول واحد: يُملأ في الملف التفاعلي من أقسام الأشهر (data-join) فلا تتكرر البيانات داخل الملف
        h += '<section class="aps" id="ap-call" data-join="ap-cm-"><h2><i>م</i>التحصيل — كل السندات (' + fk(CR.length) + ') <a class="dl ap-back" href="#ap-coll">↩ التحصيل</a></h2>' + collTabs(1) +
          K.table(['التاريخ', 'السند'].concat(multi ? ['الجهة'] : [], ['الصندوق / البنك', 'العميل', 'البيان', 'المبلغ']), [], '<tr><td colspan="' + (multi ? 6 : 5) + '">الإجمالي (' + fk(CR.length) + ' سند)</td><td class="m">' + K.money(sum(CR, 'v')) + '</td></tr>', 'ap') + '</section>';
        Object.keys(byM).sort().forEach(function (m) {
          var L0 = byM[m].slice().sort(function (a, b) { return a.d < b.d ? -1 : a.d > b.d ? 1 : 0; });
          h += '<section class="aps" id="ap-cm-' + m + '"><h2><i>م</i>التحصيل — ' + K.e(monthLabel(m)) + ' <a class="dl ap-back" href="#ap-coll">↩ التحصيل</a></h2>' +
            K.table(['التاريخ', 'السند'].concat(multi ? ['الجهة'] : [], ['الصندوق / البنك', 'العميل', 'البيان', 'المبلغ']), L0.map(function (x) { return '<tr' + (reg ? ' data-z="' + reg.cz(x).join('|') + '"' : '') + '><td class="c">' + K.dmy(x.d) + '</td><td class="c">' + K.e(x.doc) + '</td>' + (multi ? '<td>' + K.e(x.src) + '</td>' : '') + '<td>' + K.e(x.box) + '</td><td>' + K.e(x.cust) + '</td><td class="ap-ed">' + K.e(x.ed || '') + '</td><td class="m">' + K.mm(x.v) + '</td></tr>'; }),
              '<tr><td colspan="' + (multi ? 6 : 5) + '">الإجمالي (' + fk(L0.length) + ' سند)</td><td class="m">' + K.money(sum(L0, 'v')) + '</td></tr>', 'ap') + '</section>';
        });
      }
      // كل شهر: ملخص بنوده
      var mm = Z.months.filter(function (m) { return m.purch + m.pay + m.ret + m.othC + m.othD + Math.abs(m.opn) > 0.0005; });
      var CATN = { opn: 'الأرصدة الافتتاحية', purch: 'فواتير الشراء', othC: 'قيود دائنة أخرى', ret: 'مرتجعات الشراء', pay: 'المدفوعات', othD: 'قيود مدينة أخرى' };
      var inM = function (c, m) { return (c === 'pay' ? Z.P : Z.L[c]).filter(function (o) { return o.d.slice(0, 7) === m; }); };
      if (mm.length) h += '<section class="aps" id="ap-months"><h2' + pb(99) + '><i>م</i>ملحق: الأشهر ' + back + '</h2>' + K.lead('لكل شهر: الرصيد أول الشهر، ثم حركته، ثم الرصيد آخر الشهر. اضغط أي بند لحركاته في ذلك الشهر وحده.') + mm.map(function (m) {
        var mv = m.opn + m.purch - m.ret - m.pay + m.othC - m.othD, op = m.close - mv;
        return '<div class="ap-sub" id="ap-m-' + m.m + '"><b>' + K.e(monthLabel(m.m)) + '</b></div>' + K.table(['البند', 'عدد', 'المبلغ'], ['<tr><td>رصيد أول الشهر</td><td></td><td class="m">' + K.money(op) + '</td></tr>'].concat([['opn', m.opn, '+'], ['purch', m.purch, '+'], ['othC', m.othC, '+'], ['ret', m.ret, '−'], ['pay', m.pay, '−'], ['othD', m.othD, '−']].filter(function (r) { return Math.abs(r[1]) > 0.0005; }).map(function (r) {
          var n = inM(r[0], m.m).length;
          return '<tr><td>' + r[2] + ' <a class="dl" href="#ap-mc-' + r[0] + '-' + m.m + '">' + K.e(CATN[r[0]]) + '</a></td><td class="c">' + fk(n) + '</td><td class="m">' + K.money(Math.abs(r[1])) + '</td></tr>'; })), '<tr><td colspan="2">آخر الشهر</td><td class="m">' + K.money(m.close) + '</td></tr>', 'ap');
      }).join('') + '</section>';
      // حركات كل بند في كل شهر (تُفتح من جدول الشهر؛ لا تُكرَّر في «تصدير الكل» لأنها موجودة في ملاحق البنود)
      mm.forEach(function (m) {
        ['opn', 'purch', 'othC', 'ret', 'pay', 'othD'].forEach(function (c) {
          var L0 = inM(c, m.m).sort(byD); if (!L0.length) return;
          h += '<section class="aps" id="ap-mc-' + c + '-' + m.m + '" data-noexp="1"><h2><i>م</i>' + K.e(CATN[c]) + ' — ' + K.e(monthLabel(m.m)) + ' <a class="dl ap-back" href="#ap-m-' + m.m + '">↩ ' + K.e(monthLabel(m.m)) + '</a></h2>' +
            K.table(head, L0.map(function (o) { return row(o, c); }), '<tr><td colspan="4">الإجمالي (' + fk(L0.length) + ' حركة)</td><td class="m">' + K.money(sum(L0, function (o) { return Math.abs(o.v); })) + '</td></tr>', 'ap') + '</section>';
        });
      });
      // بنود كل حساب على حدة (تُفتح من جدول «لكل حساب»)
      Object.keys(Z.acc).forEach(function (id, ix) {
        ['opn', 'purch', 'ret', 'othC', 'pay', 'othD'].forEach(function (c) {
          var L0 = (c === 'pay' ? Z.P : Z.L[c]).filter(function (o) { return o.a === id; }).sort(byD); if (!L0.length) return;
          h += '<section class="aps" id="ap-zc' + ix + '-' + c + '" data-noexp="1"><h2><i>م</i>' + K.e(CATN[c]) + ' — ' + K.e(accName(id)) + ' ' + back + '</h2>' +
            K.table(head, L0.map(function (o) { return row(o, c); }), '<tr><td colspan="4">الإجمالي (' + fk(L0.length) + ' حركة)</td><td class="m">' + K.money(sum(L0, function (o) { return Math.abs(o.v); })) + '</td></tr>', 'ap') + '</section>';
        });
      });
      // كشف حساب كل حساب للزهراء في الفترة، برصيد متحرك (يُعرض صفحات)
      Object.keys(Z.acc).forEach(function (id, i) {
        var A = Z.acc[id], bal = A.open, Ls = (F.D.byAcc[id] || []).filter(function (l) { return l.d >= p.from && l.d <= p.to; }).slice().sort(function (a, b) { return a.d < b.d ? -1 : a.d > b.d ? 1 : 0; });
        var hd = ['التاريخ', 'السند', 'البيان', 'مدين', 'دائن', 'الرصيد'], tdr = 0, tcr = 0;
        var rows = Ls.map(function (l) { bal += l.cr - l.dr; tdr += l.dr; tcr += l.cr; return '<tr><td class="c">' + K.dmy(l.d) + '</td><td class="c">' + K.e((l.btn || '') + ' ' + (l.no || '')) + '</td><td class="ap-ed">' + K.e(l.ld || l.ed || '') + '</td><td class="m">' + K.mm(l.dr) + '</td><td class="m">' + K.mm(l.cr) + '</td><td class="m b">' + K.money(bal) + '</td></tr>'; });
        h += '<section class="aps" id="ap-za' + i + '" data-join="ap-zar' + i + '-"><h2><i>م</i>كشف حساب: ' + K.e(accName(id)) + ' <span class="muted">' + K.e((acc(id) || {}).code || '') + '</span> ' + back + '</h2>' +
          K.lead('رصيد أول المدة ' + K.money(A.open) + ' · الرصيد الدائن = مستحق للزهراء. ' + fk(Ls.length) + ' حركة.') +
          K.table(hd, [], '<tr><td colspan="3">الإجمالي · الرصيد آخر المدة</td><td class="m">' + K.money(tdr) + '</td><td class="m">' + K.money(tcr) + '</td><td class="m">' + K.money(bal) + '</td></tr>', 'ap') + '</section>' +
          '<section class="aps" id="ap-zar' + i + '-1">' + K.table(hd, rows) + '</section>';
      });
      return h;
    }
    function zDocHTML(p) {
      var K = evKit(), Z = zData(p.from, p.to);
      if (!Z.ids.length) return '<div class="pro"><p>لا يوجد حساب لشركة الزهراء في هذا الفرع.</p></div>';
      var t = Z.t, ms = Z.months.filter(function (m) { return m.purch + m.pay + m.ret + m.othC + m.othD + Math.abs(m.opn) > 0.0005; }), net = t.purch - t.ret, cov = pct(t.pay, net), avgP = ms.length ? net / ms.length : 0;
      var start = t.open + t.opn, chg = t.close - start;
      // ملاحق التفاصيل داخل نفس الملف: كل سطر يقفز إلى ملحقه (لا يحتاج المنظومة ولا تسجيل دخول)
      var AP = p.app === 'yes', apIds = { 'z:opn': 'opn', 'z:purch': 'purch', 'z:othC': 'othC', 'z:ret': 'ret', 'z:pay': 'pay', 'z:othD': 'othD', 'z:off': 'off', 'z:rc': 'rcb', 'z:rcb': 'rcb', 'z:rcp': 'rcp', 'z:close': 'pay', 'z:open': 'opn', 'z:jp': 'purch', 'z:jr': 'ret', 'z:jn': 'purch', 'z:jc': 'othC', 'z:c2': 'othC', 'z:jy': 'pay', 'z:y2': 'pay', 'z:ja': 'm-2026-01', 'z:p2': 'purch', 'z:r2': 'ret' };
      var vIdx = {}; Object.keys(Z.via).forEach(function (k, i) { vIdx[k] = i; });
      var REG = AP && p.htm ? zApReg(K, Z, p) : null;
      var L = function (html, key, x) {
        if (REG && key && (apIds[key] || /^z[mq]?:/.test(key))) return REG.lk(html, key);
        if (!AP) return K.dl(html, 'zahra_position', p, key, x);
        var a = apIds[key] || (key.indexOf('zm:') === 0 ? 'm-' + key.slice(3) : key.indexOf('zvia:') === 0 ? 'pv' + vIdx[key.slice(5)] : '');
        return a ? '<a class="dl" href="#ap-' + a + '">' + html + '</a>' : html;
      };
      var mrows = Z.months.map(function (m) { var c = pct(m.pay, m.purch - m.ret); return '<tr><td class="pr-lbl">' + L(K.e(monthLabel(m.m)), 'zm:' + m.m) + '</td><td class="m">' + K.money(m.open + m.opn) + '</td><td class="m">' + K.mm(m.purch) + '</td><td class="m">' + K.mm(m.ret) + '</td><td class="m">' + K.mm(m.othC) + '</td><td class="m b">' + K.mm(m.pay) + '</td><td class="m">' + K.mm(m.othD) + '</td><td class="m b">' + K.money(m.close) + '</td><td class="c">' + (m.purch - m.ret > 0.0005 ? K.pc(c) : '—') + '</td></tr>'; });
      var mt = K.table(['الشهر', 'أول الشهر', '(+) المشتريات', '(−) المرتجعات', '(+) دائن آخر', '(−) المدفوعات', '(−) مدين آخر', '(=) آخر الشهر', 'التغطية'], mrows, '<tr><td>الإجمالي</td><td class="m">' + K.money(start) + '</td><td class="m">' + K.money(t.purch) + '</td><td class="m">' + K.money(t.ret) + '</td><td class="m">' + K.money(t.othC) + '</td><td class="m">' + K.money(t.pay) + '</td><td class="m">' + K.money(t.othD) + '</td><td class="m">' + K.money(t.close) + '</td><td class="c">' + K.pc(cov) + '</td></tr>', 'd');
      var jn = Z.jan, flow = (jn ? [['الرصيد الافتتاحي في 31/12/2025 (' + jn.src + ')', jn.open, 'hl', 'z:open'], ['يُضاف: مشتريات يناير (Odoo / الميزان)', jn.purch, '', 'z:jp'], ['يُطرح: مرتجعات يناير (Odoo / الميزان)', -jn.ret, '', 'z:jr'], ['صافي مشتريات يناير (مجموع السطرين السابقين)', jn.net, '', 'z:jn'], ['يُضاف: تقييم المخزون بالسعر الجديد (الميزان)', jn.rev, '', 'z:jc'], ['يُطرح: مدفوعات يناير (الميزان)', -jn.pay, '', 'z:jy'], ['الرصيد في 31/01/2026 (الافتتاحي في سراج)', jn.close, 'hl', 'z:ja'], ['يُضاف: الرصيد الافتتاحي لحساب السلف', t.opn, '', 'z:opn']] : [['الرصيد المستحق للزهراء أول المدة', start, 'hl', 'z:opn']]).concat([[jn ? 'يُضاف: فواتير الشراء — باقي الفترة' : 'يُضاف: فواتير الشراء', t.purch - (jn ? jn.purch : 0), '', jn ? 'z:p2' : 'z:purch'], ['يُضاف: قيود دائنة أخرى (ما دفعته الزهراء نيابة عن الشركة وغيره)', t.othC - (jn ? jn.rev : 0), '', jn ? 'z:c2' : 'z:othC'], [jn ? 'يُطرح: مرتجعات الشراء — باقي الفترة' : 'يُطرح: مرتجعات الشراء', -(t.ret - (jn ? jn.ret : 0)), '', jn ? 'z:r2' : 'z:ret'], [jn ? 'يُطرح: المدفوعات في سراج من 31/01' : 'يُطرح: المدفوعات', -(t.pay - (jn ? jn.pay : 0)), '', jn ? 'z:y2' : 'z:pay'], ['يُطرح: قيود مدينة أخرى', -t.othD, '', 'z:othD']])
        .filter(function (r) { return r[2] || Math.abs(r[1]) > 0.0005; }).map(function (r) { return '<tr' + (r[2] ? ' class="hl"' : '') + '><td' + (r[2] ? ' class="pr-lbl"' : '') + '>' + L(K.e(r[0]), r[3]) + '</td><td class="m b">' + K.money(r[1]) + '</td></tr>'; });
      var rcRows = (Math.abs(Z.rcP) > 0.0005 ? '<tr><td>' + L('يُطرح: دفعات للزهراء غير مسجلة في الدفاتر (معلقة في التسوية المصرفية)', 'z:rcp') + '</td><td class="m">' + K.money(-Z.rcP) + '</td></tr>' : '') + (Math.abs(Z.rcB) > 0.0005 ? '<tr><td>' + L('يُطرح: حركات معلقة لدى الزهراء لم تُخفَّض بها المديونية بعد', 'z:rcb') + '</td><td class="m">' + K.money(-Z.rcB) + '</td></tr>' : '');
      var ft = '<tr><td>' + L('الرصيد المستحق للزهراء حسب الدفاتر في ' + K.dmy(p.to), 'z:close') + '</td><td class="m">' + K.money(t.close) + '</td></tr>' + (Math.abs(Z.rc) > 0.0005 ? rcRows + '<tr><td>الرصيد بعد التسوية</td><td class="m">' + K.money(Z.adj) + '</td></tr>' : '');
      if (Math.abs(Z.off) > 0.0005) ft = '<tr><td>' + L('الرصيد المستحق للزهراء حسب الدفاتر في ' + K.dmy(p.to), 'z:close') + '</td><td class="m">' + K.money(t.close) + '</td></tr><tr><td>' + L('يُطرح: ' + K.e(Z.offIds.map(accName).join(' + ')), 'z:off') + '</td><td class="m">' + K.money(-Z.off) + '</td></tr>' + (Math.abs(Z.rc) > 0.0005 ? rcRows + '' : '') + '<tr><td>الرصيد المستحق للزهراء بعد التسويات</td><td class="m">' + K.money(Z.adj) + '</td></tr>';
      var ZC = zColl(p.from, p.to), pn = ZC.CA.parts;
      var zcT = K.table(['الشهر'].concat(pn.length > 1 ? pn.map(function (x) { return 'تحصيل ' + x.n; }) : [], ['إجمالي التحصيل', 'المدفوع للزهراء', 'النسبة']), ZC.ms.filter(function (m) { return m.tot || m.pay; }).map(function (m) { return '<tr><td class="pr-lbl">' + (AP ? '<a class="dl" href="#ap-cm-' + m.m + '">' + K.e(monthLabel(m.m)) + '</a>' : K.e(monthLabel(m.m))) + '</td>' + (pn.length > 1 ? m.parts.map(function (x) { return '<td class="m">' + K.mm(x.v) + '</td>'; }).join('') : '') + '<td class="m b">' + K.money(m.tot) + '</td><td class="m">' + K.mm(m.pay) + '</td><td class="c">' + (m.tot ? K.pc(m.pay / m.tot * 100) : '—') + '</td></tr>'; }),
        '<tr><td>الإجمالي</td>' + (pn.length > 1 ? pn.map(function (x) { return '<td class="m">' + K.money(x.v) + '</td>'; }).join('') : '') + '<td class="m">' + K.money(ZC.CA.tot) + '</td><td class="m">' + K.money(ZC.pay) + '</td><td class="c">' + K.pc(pct(ZC.pay, ZC.CA.tot)) + '</td></tr>', 'sm');
      var accK = Object.keys(Z.acc), zc = function (id, c, v) { var ix = accK.indexOf(id); return AP && Math.abs(v) > 0.0005 ? '<a class="dl" href="#ap-zc' + ix + '-' + c + '">' + K.mm(v) + '</a>' : K.mm(v); };
      var acct = K.table(['الحساب', 'أول المدة', '(+) المشتريات', '(−) المرتجعات', '(+) دائن آخر', '(−) المدفوعات', '(−) مدين آخر', '(=) الرصيد'], accK.map(function (id) { var A = Z.acc[id]; return '<tr><td class="pr-lbl">' + (AP ? '<a class="dl" href="#ap-za' + accK.indexOf(id) + '">' + K.e(accName(id)) + '</a>' : L(K.e(accName(id)), 'za:' + id)) + ' <span class="muted">' + K.e((acc(id) || {}).code) + '</span></td><td class="m">' + (AP && Math.abs(A.opn) > 0.0005 ? '<a class="dl" href="#ap-zc' + accK.indexOf(id) + '-opn">' + K.money(A.open + A.opn) + '</a>' : K.money(A.open + A.opn)) + '</td><td class="m">' + zc(id, 'purch', A.purch) + '</td><td class="m">' + zc(id, 'ret', A.ret) + '</td><td class="m">' + zc(id, 'othC', A.othC) + '</td><td class="m">' + zc(id, 'pay', A.pay) + '</td><td class="m">' + zc(id, 'othD', A.othD) + '</td><td class="m b">' + (AP ? '<a class="dl" href="#ap-za' + accK.indexOf(id) + '">' + K.money(A.close) + '</a>' : K.money(A.close)) + '</td></tr>'; }),
        accK.length > 1 ? '<tr><td>الإجمالي</td><td class="m">' + K.money(t.open + t.opn) + '</td><td class="m">' + K.mm(t.purch) + '</td><td class="m">' + K.mm(t.ret) + '</td><td class="m">' + K.mm(t.othC) + '</td><td class="m">' + K.mm(t.pay) + '</td><td class="m">' + K.mm(t.othD) + '</td><td class="m">' + K.money(t.close) + '</td></tr>' : '', 'acc8');
      var vk = Object.keys(Z.via).sort(function (a, b) { return Z.via[b] - Z.via[a]; });
      var viat = K.table(['طريقة الدفع', 'المبلغ', 'النسبة'], vk.map(function (k) { return '<tr><td>' + L(K.e(k), 'zvia:' + k) + '</td><td class="m b">' + K.money(Z.via[k]) + '</td><td class="c">' + K.pc(pct(Z.via[k], t.pay)) + '</td></tr>'; }), '<tr><td>إجمالي المدفوعات</td><td class="m">' + K.money(t.pay) + '</td><td class="c">100%</td></tr>');
      var payBtn = AP ? '<div class="pr-links">' + L('عرض كل المدفوعات تفصيلياً (ملحق في هذا الملف)', 'z:pay') + '</div>' : '<div class="pr-links">' + L('⤓ كشف كل المدفوعات تفصيلياً (Excel)', 'z:pay', 1) + L('عرض كل المدفوعات في المنظومة', 'z:pay') + '</div>';
      var apF = function () { return AP ? (REG ? REG.html() : '') + zAppendix(K, Z, p, REG) : ''; };
      var obs = [
        '<b>الموقف الآن:</b> المستحق لشركة الزهراء حسب الدفاتر ' + K.money(t.close) + (Math.abs(Z.rc) + Math.abs(Z.off) > 0.0005 ? '، وبعد خصم ' + (Math.abs(Z.off) > 0.0005 ? 'رصيد ' + K.e(Z.offIds.map(accName).join(' + ')) + ' (' + K.money(Z.off) + ')' : '') + (Math.abs(Z.off) > 0.0005 && Math.abs(Z.rc) > 0.0005 ? ' و' : '') + (Math.abs(Z.rc) > 0.0005 ? 'حركات معلقة لدى الزهراء لم تُخفَّض بها المديونية (' + K.money(Z.rc) + ')' : '') + ' يصبح <b>' + K.money(Z.adj) + '</b>' : '') + '.',
        '<b>اتجاه الدين:</b> ' + updn(chg, 'ارتفع', 'انخفض') + ' المستحق للزهراء من ' + K.money(start) + ' إلى ' + K.money(t.close) + ' (' + K.dev(start ? chg / Math.abs(start) * 100 : 0, false) + ')، أي ' + updn(chg, 'أن المشتريات كانت أكبر من المدفوعات', 'أن الشركة سدّدت أكثر مما اشترت') + '.',
        '<b>المشتريات والمدفوعات:</b> صافي المشتريات ' + K.money(net) + ' (متوسط شهري ' + K.money(avgP) + ')، والمدفوعات ' + K.money(t.pay) + '؛ تغطية المدفوعات ' + K.pc(cov) + ' من المشتريات.',
        avgP > 0 ? '<b>حجم الدين بالأشهر:</b> الرصيد الحالي يعادل ' + (t.close / avgP).toFixed(1) + ' شهر من متوسط المشتريات الشهرية.' : '',
        vk.length ? '<b>طريقة السداد:</b> ' + vk.slice(0, 3).map(function (k) { return K.e(k) + ' ' + K.pc(pct(Z.via[k], t.pay)); }).join('، ') + '.' : '',
        Math.abs(t.othC) > 0.0005 ? '<b>قيود دائنة أخرى</b> بقيمة ' + K.money(t.othC) + ' زادت المستحق للزهراء بغير فواتير شراء؛ تُراجع مستنداتها.' : ''
      ];
      var chart = K.bars(ms.map(function (m) { return { l: MONTHS[+m.m.slice(5, 7) - 1], v: [m.purch - m.ret, m.pay] }; }), ['صافي المشتريات', 'المدفوعات'], 'بالألف دينار شهرياً');
      var CK0 = collKinds(p), CKs = function (b) { return '<b style="display:block;font-size:12.5px;font-weight:700;color:#1F2A44;margin-top:4px">مصارف ' + K.money(b.bank) + '</b><b style="display:block;font-size:12.5px;font-weight:700;color:#1F2A44">نقدي ' + K.money(b.cash) + '</b>'; };
      return '<div class="pro" id="ap-top">' + K.head('موقف الشركة تجاه شركة الزهراء', 'تقرير مرفوع إلى الإدارة العامة', 'المورد: <b>شركة الزهراء للصناعات الغذائية</b> — حساب الشركة وحساب السلف', p.from, p.to) +
        zPanelsHTML(zPanelData(p, Z), REG ? REG.lk : function (h, k) { var q = String(k).split(':'); if (!k || (AP && q[0] === 'zq' && (q[2] !== 'm' || q[1] === 'sales' || q[1] === 'acct' || q[1] === 'stock'))) return h; if (AP && q[1] === 'coll') return '<a class="dl" href="#ap-coll">' + h + '</a>'; return L(h, AP && q[0] === 'zq' ? 'z:' + q[1] : k); }) +
        K.h2(1, 'الملخص للإدارة') + K.obs(obs) + chart +
        K.h2(2, 'حركة الرصيد من أول المدة إلى آخرها') + K.table(['البند', 'المبلغ'], flow, ft) +
        K.h2(3, 'لكل حساب') + '<p class="lead" style="margin:2px 0 6px;font-size:9pt">(+) يزيد المستحق للزهراء · (−) ينقصه · الرصيد = أول المدة + المشتريات − المرتجعات + دائن آخر − المدفوعات − مدين آخر</p>' + acct +
        K.h2(4, 'الحركة الشهرية', true) + mt +
        K.h2(5, 'طرق السداد') + viat + payBtn +
        K.h2(6, 'التحصيل مقابل المدفوعات للزهراء', true) + (AP ? '<div class="pr-links"><a class="dl" href="#ap-coll">التحصيل حسب الشهر</a> <a class="dl" href="#ap-call">كل حركات التحصيل تفصيلياً</a> <a class="dl" href="#ap-bx">مطابقة مقبوضات الخزائن</a></div>' : '') + K.lead('التحصيل بقاعدة لوحة المؤشرات' + (ZC.CA.parts.length > 1 ? '، للإدارة العامة وتحصيل كل فرع من عملائه' : '') + '، وما ذهب منه للزهراء شهرياً. ذهب للزهراء <b>' + K.pc(pct(ZC.pay, ZC.CA.tot)) + '</b> من التحصيل في الفترة.') + zcT +
        (abList().length ? K.h2(7, 'أرصدة المصارف حسب الكشوف') + abHTML(K) : '') +
        K.sig() + apF() + K.foot('الرصيد موجب = مستحق للزهراء على الشركة · ' + (AP ? 'اضغط أي بند لينتقل إلى ملحق تفاصيله في آخر هذا الملف، و«↩ الملخص» للعودة' : 'الروابط في هذا الملف تفتح تفصيل كل سطر في المنظومة (يلزم تسجيل الدخول)') + ' · ' + PAY_NOTE) + '</div>';
    }

    /* ---------- التقييم الشامل ---------- */
    function evDocHTML(p) {
      var K = evKit(), o = evData(p), ss = o.ss, nc = o.coll - o.collR, tk = o.tk, Z = o.Z, zt = Z.t || { purch: 0, ret: 0, pay: 0, close: 0, open: 0, opn: 0 };
      var stockNow = o.stockBook !== null ? o.stockBook : o.stockClose, ms = o.months.filter(function (m) { return m.sales || m.coll || m.zPurch || m.zPay; });
      var avgS = ms.length ? ss.net / ms.length : 0, dso = ss.net > 0 ? o.custClose / (ss.net / o.days) : 0, cogsD = ss.cost / o.days, cov = pct(zt.pay, zt.purch - zt.ret);
      var rcNet = o.rc.coll + o.rc.oin - o.rc.zahra - o.rc.exp - o.rc.oout;
      var cd = o.custClose - tk.cust, sd = stockNow - tk.stock;
      // المركز
      var pos = evRows(o).map(function (r) {
        var ref = r.tk !== null ? r.tk : (r.bk !== null ? r.bk : r.open), ch = ref === null ? null : r.close - ref;
        var good = r.liab ? false : (r.k === 'cash');
        return '<tr' + (r.sub ? ' style="color:#5B6678"' : '') + '><td' + (r.sub ? ' style="padding-right:18px"' : ' class="pr-lbl"') + '>' + K.e(r.name) + '</td><td class="m">' + (r.tk !== null ? K.money(r.tk) : '—') + '</td><td class="m">' + (r.bk !== null ? K.money(r.bk) : '—') + '</td><td class="m b">' + K.money(r.close) + '</td><td class="m">' + (ch === null ? '—' : K.money(ch)) + '</td><td class="c">' + (ch === null || !ref ? '—' : K.dev(ch / Math.abs(ref) * 100, r.k === 'cash' ? true : r.k === 'stock' ? undefined : false)) + '</td></tr>';
      });
      var posT = K.table(['البند', 'عند الاستلام (مُسلَّم)', 'الدفاتر لحظة الاستلام', 'نهاية الفترة', 'التغير', '%'], pos);
      // النشاط
      var plRows = (o.pl.rows || []).filter(function (r) { return r._lvl <= 1; }).map(function (r) { return '<tr' + (r._b ? ' class="hl"' : '') + '><td' + (r._b ? ' class="pr-lbl"' : ' style="padding-right:18px"') + '>' + K.e(r.name) + ' <span class="muted">' + K.e(r.code) + '</span></td><td class="m' + (r._b ? ' b' : '') + '">' + K.money(r.v) + '</td></tr>'; });
      var plT = K.table(['البند', 'المبلغ'], plRows, '<tr><td>' + (o.pl.net >= 0 ? 'صافي الربح' : 'صافي الخسارة') + '</td><td class="m">' + K.money(o.pl.net) + '</td></tr>');
      var ratT = K.table(['المؤشر', 'القيمة', 'كيف يُقرأ'], evRatios(o).map(function (x) { return '<tr><td class="pr-lbl">' + K.e(x[0]) + '</td><td class="m b" dir="ltr">' + K.e(x[1]) + '</td><td class="muted">' + K.e(x[2]) + '</td></tr>'; }));
      var mrows = o.months.map(function (m) { return '<tr><td class="pr-lbl">' + K.e(monthLabel(m.m)) + '</td><td class="m">' + K.mm(m.sales) + '</td>' + o.brs.map(function (b, i) { return '<td class="m">' + K.mm(m.brS[i]) + '</td>'; }).join('') + '<td class="m">' + K.mm(m.profit) + '</td><td class="c">' + (m.sales ? K.pc(pct(m.profit, m.sales)) : '—') + '</td><td class="m">' + K.mm(m.coll) + '</td><td class="m">' + K.money(m.cust) + '</td><td class="m">' + K.mm(m.zPurch) + '</td><td class="m">' + K.mm(m.zPay) + '</td><td class="m">' + K.money(m.cashNet) + '</td></tr>'; });
      var mT = K.table(['الشهر', 'المبيعات'].concat(o.brs.map(function (b) { return 'منها ' + b.n; }), ['مجمل الربح', 'الهامش', 'التحصيل', 'مديونية العملاء', 'مشتريات الزهراء', 'مدفوعات الزهراء', 'صافي النقدية']), mrows,
        '<tr><td>الإجمالي</td><td class="m">' + K.money(ss.net) + '</td>' + o.brs.map(function (b) { return '<td class="m">' + K.money(b.sales) + '</td>'; }).join('') + '<td class="m">' + K.money(ss.profit) + '</td><td class="c">' + K.pc(pct(ss.profit, ss.net)) + '</td><td class="m">' + K.money(nc) + '</td><td class="m">' + K.money(o.custClose) + '</td><td class="m">' + K.money(zt.purch) + '</td><td class="m">' + K.money(zt.pay) + '</td><td class="m">' + K.money(o.cf.net) + '</td></tr>', 'd');
      var cfRows = CF_SEC.map(function (sec) { var ks = CF_ORDER.filter(function (k) { return CF_CLS[k][0] === sec[0] && o.cf.g[k]; }); if (!ks.length) return ''; return '<tr class="sec"><td>' + K.e(sec[1]) + '</td><td class="m">' + K.money(sum(ks, function (k) { return o.cf.g[k].inn - o.cf.g[k].out; })) + '</td></tr>' + ks.map(function (k) { return '<tr><td style="padding-right:18px">' + K.e(CF_CLS[k][1]) + '</td><td class="m">' + K.money(o.cf.g[k].inn - o.cf.g[k].out) + '</td></tr>'; }).join(''); });
      var cfT = K.table(['البند', 'الصافي'], ['<tr class="hl"><td class="pr-lbl">النقدية أول المدة</td><td class="m b">' + K.money(o.cf.open) + '</td></tr>'].concat(cfRows), '<tr><td>النقدية آخر المدة</td><td class="m">' + K.money(o.cf.close) + '</td></tr>');
      var rcT = K.table(['البند', 'المبلغ', 'أثره'], RC_KINDS.filter(function (k) { return Math.abs(o.rc[k[0]]) > 0.0005; }).map(function (k) { return '<tr><td>' + K.e(k[1]) + '</td><td class="m b">' + K.money(o.rc[k[0]]) + '</td><td class="muted">' + (k[0] === 'coll' ? 'يزيد النقدية ويخفض مديونية العملاء' : k[0] === 'zahra' ? 'يخفض النقدية ويخفض المستحق للزهراء' : k[0] === 'exp' ? 'يخفض النقدية ويخفض الربح' : k[0] === 'zbr' ? 'لا يمس النقدية: يخفض دين الفرع للإدارة ويخفض المستحق للزهراء' : 'يغيّر النقدية') + '</td></tr>'; }), '<tr><td>صافي الأثر على النقدية</td><td class="m">' + K.money(rcNet) + '</td><td></td></tr>');
      var rcL = rcIn(p.from, p.to).slice().sort(function (a, b) { return a.d < b.d ? -1 : (a.d > b.d ? 1 : (a.k < b.k ? -1 : 1)); });
      rcT = K.lead('<b>ملخص حسب البند</b>') + rcT + K.lead('<b>التفصيل</b>') + K.table(['التاريخ', 'البند', 'المصرف', 'المبلغ'], rcL.map(function (x) { return '<tr><td class="c">' + K.dmy(x.d) + '</td><td>' + K.e(rcKind(x.k)[1].replace(/ \(.*\)/, '')) + '</td><td>' + K.e(x.bank || '') + '</td><td class="m">' + K.money(Number(x.v)) + '</td></tr>'; }), '<tr><td colspan="3">الإجمالي</td><td class="m">' + K.money(sum(rcL, function (x) { return Number(x.v); })) + '</td></tr>', 'sm');
      // الملخص المكتوب والملاحظات
      var sum0 = [
        '<b>المبيعات والربح:</b> حققت الشركة من ' + K.dmy(p.from) + ' إلى ' + K.dmy(p.to) + ' صافي مبيعات ' + K.money(ss.net) + ' بمتوسط شهري ' + K.money(avgS) + '، ومجمل ربح ' + K.money(ss.profit) + ' بهامش ' + K.pc(pct(ss.profit, ss.net)) + '، وصافي ' + (o.pl.net >= 0 ? 'ربح' : 'خسارة') + ' دفتري ' + K.money(Math.abs(o.pl.net)) + '.',
        '<b>العملاء:</b> استُلمت مديونية العملاء بـ ' + K.money(tk.cust) + ' وهي الآن ' + K.money(o.custClose) + '، أي ' + updn(cd, 'ارتفعت', 'انخفضت') + ' ' + K.money(Math.abs(cd)) + ' (' + K.dev(tk.cust ? cd / tk.cust * 100 : 0, false) + '). حُصّل ' + K.money(nc) + ' (بقاعدة المنظومة)'+ '' + ' يعادل ' + K.pc(pct(nc, ss.net)) + ' من المبيعات، ومتوسط فترة التحصيل ' + Math.round(dso) + ' يوماً.',
        o.brOn ? o.brs.map(function (b) { return '<b>' + K.e(b.n) + ' كعميل:</b> اشترى من الإدارة بـ ' + K.money(b.sales) + ' (' + K.pc(pct(b.sales, ss.net)) + ' من مبيعات الإدارة)، وسدّد لها أو عنها ' + K.money(b.coll) + '، ورصيده الآن ' + K.money(b.close) + ' (' + K.pc(pct(b.close, o.custClose)) + ' من مديونية العملاء).'; }).join('<br>') + '<br>المبيعات لبقية العملاء ' + K.money(ss.net - o.brSales) + '.' : '',
        '<b>المخزون:</b> استُلم بقيمة ' + K.money(tk.stock) + ' وقيمته الآن ' + K.money(stockNow) + ' (' + updn(sd, 'زيادة', 'نقص') + ' ' + K.money(Math.abs(sd)) + ')' + (cogsD > 0 ? '، ويكفي المبيعات نحو ' + Math.round(stockNow / cogsD) + ' يوماً بمعدل البيع الحالي' : '') + '.',
        '<b>النقدية:</b> بدأت الفترة بـ ' + K.money(o.cf.open) + ' وانتهت بـ ' + K.money(o.cf.close) + '؛ صافي التدفق ' + K.money(o.cf.net) + '.',
        Z.ids && Z.ids.length ? '<b>شركة الزهراء:</b> المستحق لها ' + updn(zt.close - (zt.open + zt.opn), 'ارتفع', 'انخفض') + ' من ' + K.money(zt.open + zt.opn) + ' إلى ' + K.money(zt.close) + '. المشتريات منها ' + K.money(zt.purch - zt.ret) + ' والمدفوع لها ' + K.money(zt.pay) + ' (تغطية ' + K.pc(cov) + ').' + (Math.abs(Z.rc) + Math.abs(Z.off) > 0.0005 ? ' وبعد خصم ' + (Math.abs(Z.off) > 0.0005 ? 'رصيد ' + K.e(Z.offIds.map(accName).join(' + ')) + ' ' + K.money(Z.off) : '') + (Math.abs(Z.off) > 0.0005 && Math.abs(Z.rc) > 0.0005 ? ' و' : '') + (Math.abs(Z.rc) > 0.0005 ? 'الحركات المعلقة لدى الزهراء ' + K.money(Z.rc) : '') + ' يصبح المستحق <b>' + K.money(Z.adj) + '</b>.' : '') : ''
      ];
      var att = [];
      if (cd > 0) att.push('<b>ارتفاع مديونية العملاء</b> عن رقم الاستلام بـ ' + K.money(cd) + ': يُراجع التحصيل من أكبر العملاء وأعمار الديون.');
      if (cd <= 0) att.push('<b>انخفضت مديونية العملاء</b> عن رقم الاستلام بـ ' + K.money(-cd) + '، وهو مؤشر جيد على التحصيل.');
      if (o.rc.zbr > 0.0005) att.push('<b>تحصيلات فرع في مصارف الزهراء ' + K.money(o.rc.zbr) + ':</b> سجّلها الفرع تحصيلاً ولم تُقيَّد في الإدارة؛ بقيدها ينخفض دين الفرع للإدارة والمستحق للزهراء بنفس المبلغ.');
      o.brs.forEach(function (b) { if (b.close > 0 && pct(b.close, o.custClose) > 40) att.push('<b>' + K.pc(pct(b.close, o.custClose)) + ' من مديونية العملاء على ' + K.e(b.n) + '</b> (' + K.money(b.close) + '): تحصيل الإدارة يعتمد بدرجة كبيرة على سداد الفرع.'); });
      if (dso > 60) att.push('<b>فترة التحصيل ' + Math.round(dso) + ' يوماً</b> أطول من شهرين؛ تحتاج متابعة سقوف الائتمان.');
      if (Z.ids && Z.ids.length && cov < 95) att.push('<b>مدفوعات الزهراء أقل من مشترياتها</b> (تغطية ' + K.pc(cov) + ')، فالدين للمورد الرئيسي يتراكم.');
      if (Z.ids && Z.ids.length && cov >= 100) att.push('<b>السداد للزهراء يفوق المشتريات</b> (تغطية ' + K.pc(cov) + ')، فالدين القديم يُسدَّد تدريجياً.');
      if (o.cf.net < 0) att.push('<b>صافي التدفق النقدي سالب</b> (' + K.money(o.cf.net) + '): ما خرج من النقدية أكثر مما دخل.');
      if (Math.abs(o.custTk - tk.cust) > 1) att.push('<b>مديونية العملاء المستلمة ' + K.money(tk.cust) + ' وما أُدخل في سراج كأرصدة افتتاحية ' + K.money(o.custTk) + ':</b> فرق ' + K.money(o.custTk - tk.cust) + '؛ يُراجع هل قُيِّدت كل مديونيات الكشف (ومنها مديونيات 2025 للكريمية وتاجوراء وبنغازي وسبها) في دفاتر الإدارة.');
      if (Math.abs(o.stockTk - tk.stock) > 1) att.push('<b>المخزون المستلم ' + K.money(tk.stock) + ' وبضاعة أول المدة في سراج ' + K.money(o.stockTk) + ':</b> فرق ' + K.money(o.stockTk - tk.stock) + ' بين الكشف الموقّع وما أُدخل في سراج (كميات وأسعار) يحتاج مراجعة؛ أما ما وُزِّع على الفروع والعملاء من هذا المخزون فهو مبيعات الفترة.');
      if (Math.abs(rcNet) > 0.0005) att.push('<b>بنود مصرفية غير مقيدة</b> صافي أثرها ' + K.money(rcNet) + ': يلزم قيدها حتى تعكس الدفاتر الوضع الفعلي.');
      var chart = K.bars(o.months.map(function (m) { return { l: MONTHS[+m.m.slice(5, 7) - 1], v: [m.sales, m.coll, m.zPay] }; }), ['المبيعات', 'التحصيل', 'المدفوع للزهراء'], 'بالألف دينار شهرياً');
      return '<div class="pro">' + K.head('تقييم شامل لنشاط الشركة', 'تقرير مرفوع إلى الإدارة العامة', 'منذ استلام الإدارة الجديدة' + (tk.note ? ' — ' + K.e(tk.note) : ''), p.from, p.to) +
        K.kpi([['صافي المبيعات', K.money(ss.net)], ['مجمل الربح', K.money(ss.profit)], ['التحصيل', K.money(nc)], ['مديونية العملاء الآن', K.money(o.custClose)], ['المستحق للزهراء', K.money(zt.close)]]) +
        K.h2(1, 'الملخص التنفيذي') + K.obs(sum0) + chart +
        K.h2(2, 'نقاط تحتاج انتباه الإدارة') + K.obs(att) +
        K.h2(3, 'المركز عند الاستلام ونهاية الفترة', true) + K.lead('«عند الاستلام» الأرقام التي سُلّمت للإدارة الجديدة (' + K.dmy(tk.d) + ')، و«الدفاتر لحظة الاستلام» ما أُدخل في سراج كأرصدة افتتاحية قبل أي نشاط، للمقارنة. فواتير توزيع المخزون على الفروع والعملاء في يوم الاستلام تُحسب من نشاط الفترة. للأصول (العملاء والمخزون) الزيادة تعني أموالاً محجوزة، وللخصوم (الزهراء والموردين) الزيادة تعني ديناً أكبر.') + posT +
        K.h2(4, 'تفصيل مديونية العملاء عند الاستلام') + K.lead('كما في كشف «ثانياً: المديونية» الموقّع عند الاستلام (الصورة في آخر التقرير).') +
        K.table(['البيان', 'مدين', 'دائن'], TK_DEBT.map(function (r) { return '<tr><td>' + K.e(r[0]) + '</td><td class="m">' + K.mm(r[1]) + '</td><td class="m">' + K.mm(r[2]) + '</td></tr>'; }),
          '<tr><td>الإجمالي</td><td class="m">' + K.money(sum(TK_DEBT, 1)) + '</td><td class="m">' + K.money(sum(TK_DEBT, 2)) + '</td></tr><tr><td>صافي المديونية المستلمة</td><td class="m" colspan="2">' + K.money(sum(TK_DEBT, 1) - sum(TK_DEBT, 2)) + '</td></tr>') +
        K.h2('أ', 'مطابقة مخزون الاستلام مع الدفاتر') + K.lead('كشف المخزون الموقّع (28/01/2026، الصور في آخر التقرير) مقارنةً بما أُدخل في سراج حتى نهاية يوم الاستلام.') +
        K.table(['البند', 'المبلغ'], [['الكشف بالسعر السابق (' + fk(TK_STOCK.q) + ' وحدة)', TK_STOCK.old], ['يُضاف: فرق إعادة التقييم', TK_STOCK.reval], ['قيمة المخزون المستلم بعد التقييم', TK_STOCK.val, 1], ['بضاعة أول المدة في سراج (' + fk(o.sbr.openQ) + ' وحدة)', o.sbr.open], ['فرق الكشف عن سراج (كميات وأسعار)', o.sbr.open - TK_STOCK.val], ['يُطرح: المبيع حتى نهاية يوم الاستلام بالتكلفة', -o.sbr.soldCost]].map(function (r) { return '<tr' + (r[2] ? ' class="hl"' : '') + '><td' + (r[2] ? ' class="pr-lbl"' : '') + '>' + K.e(r[0]) + '</td><td class="m b">' + K.money(r[1]) + '</td></tr>'; }),
          '<tr><td>رصيد المخزون في الدفاتر في ' + K.dmy(tk.d) + '</td><td class="m">' + K.money(o.sbr.open - o.sbr.soldCost) + '</td></tr>') +
        K.h2(5, 'مؤشرات النشاط', true) + ratT +
        K.h2(6, 'قائمة الدخل المختصرة') + plT +
        K.h2(7, 'التدفقات النقدية المختصرة', true) + cfT +
        (abList().length ? '<div class="lead" style="margin-top:8px"><b>أرصدة المصارف حسب الكشوف</b></div>' + abHTML(K) : '') +
        (rcIn(p.from, p.to).length ? K.h2(8, 'بنود التسوية المصرفية غير المقيدة') + rcT : '') +
        K.h2(rcIn(p.from, p.to).length ? 9 : 8, 'الأداء شهراً بشهر', true) + mT +
        K.sig() +
        '<h2 class="pb"><i>م</i>مرفق: كشف استلام المخزون</h2><div style="display:flex;gap:8px;justify-content:center">' + TK_STOCK.imgs.map(function (u) { return '<img src="' + u + '" alt="" style="width:48%;border:1px solid #DCE3EE;border-radius:6px">'; }).join('') + '</div>' +
        '<h2 class="pb"><i>م</i>مرفق: كشف استلام المديونية</h2><div style="text-align:center"><img src="' + TK_IMG + '" alt="" style="max-width:78%;border:1px solid #DCE3EE;border-radius:6px"></div>' + K.foot('المبيعات ومجمل الربح من فواتير سراج · صافي الربح من دليل الحسابات · ' + CF_NOTE) + '</div>';
    }
