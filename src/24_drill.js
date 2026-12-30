    /* ---------- تفصيل أي سطر في تقارير تقييم النشاط: كيف احتُسب، وما الحركات التي كوّنته ---------- */
    function openDrill(def, p, key) {
      var d;
      try { d = def.drill ? def.drill(p, key) : null; } catch (e) { toast('تعذّر فتح التفصيل: ' + e.message, true); return; }
      if (!d) return;
      var res = { cols: d.cols || [], rows: d.rows || [], total: d.total };
      var html = (d.how && d.how.length ? '<ul class="drill-how">' + d.how.filter(Boolean).map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul>' : '') +
        (res.cols.length ? '<div class="scroll-x">' + tableHTML(res) + '</div>' : '') +
        (res.rows.length ? '<div class="row"><span class="grow"></span><button class="btn ghost" data-dxls>Excel</button></div>' : '');
      sheet(d.title, html, function (s) {
        s.el.parentNode.classList.add('wide');
        qa('tr[data-acc]', s.el).forEach(function (tr) { tr.onclick = function () { s.close(); openReport('statement', { account: tr.dataset.acc, preset: 'custom', from: p.from, to: p.to }); }; });
        qa('tr[data-dr]', s.el).forEach(function (tr) { tr.onclick = function () { s.close(); openDrill(def, p, tr.dataset.dr); }; });
        var x = q('[data-dxls]', s.el); if (x) x.onclick = function () { exportXLSX(res, d.title, p); };
      });
    }
    var DRC = {
      mv: function (withCls) {
        return [C('d', 'التاريخ'), C('doc', 'السند')].concat(withCls ? [C('cls', 'التصنيف')] : [], [C('acc', 'الحساب', 'long'), C('ed', 'البيان', 'long'), C('inn', 'داخل / مدين', 'money'), C('out', 'خارج / دائن', 'money')]);
      },
      bal: [C('code', 'الرمز'), C('name', 'الحساب', 'long'), C('open', 'أول المدة', 'money'), C('ch', 'الحركة (صافي)', 'money'), C('close', 'آخر المدة', 'money')]
    };
    function drAcc(a) { var x = acc(a); return x ? x.name + ' (' + x.code + ')' : accName(a); }
    function drDoc(o) { return (o.btn || '') + ' ' + (o.no || ''); }
    function drSort(rows) { return rows.sort(function (a, b) { return a.d < b.d ? -1 : a.d > b.d ? 1 : 0; }); }
    function drTot(rows, cols) { var t = sumRow(rows, cols); t.d = 'الإجمالي'; t.doc = ''; return t; }
    function drBal(ids, from, to, sign) {
      sign = sign || 1;
      var rows = ids.map(function (id) { var b = balance([id], from, to); return { code: (acc(id) || {}).code, name: accName(id), open: sign * b.open, ch: sign * (b.dr - b.cr), close: sign * b.close, _acc: id }; })
        .filter(function (r) { return Math.abs(r.open) + Math.abs(r.ch) + Math.abs(r.close) > 0.0005; });
      rows.sort(function (a, b) { return Math.abs(b.close) - Math.abs(a.close); });
      return { cols: DRC.bal, rows: rows, total: Object.assign(sumRow(rows, DRC.bal), { code: '', name: 'الإجمالي' }) };
    }
    // حركات حساب واحد في الفترة كما هي في الدفاتر
    function drLines(ids, from, to, cls) {
      var set = {}; ids.forEach(function (x) { set[x] = 1; });
      var rows = [];
      ids.forEach(function (id) { (F.D.byAcc[id] || []).forEach(function (l) { if (l.d < from || l.d > to) return; rows.push({ d: l.d, doc: drDoc(l), acc: drAcc(l.a), ed: l.ld || l.ed || '', inn: l.dr || '', out: l.cr || '', _acc: l.a, cls: cls ? cls(l) : '' }); }); });
      return drSort(rows);
    }

    /* --- التدفقات النقدية --- */
    function cfItemRows(L) { return drSort(L.map(function (o) { return { d: o.d, doc: drDoc(o), cls: CF_CLS[o.k][1], acc: drAcc(brDisp(o.a)) + (brDisp(o.a) !== o.a ? ' · ' + accName(o.a) : ''), ed: o.ed, inn: o.v > 0 ? o.v : '', out: o.v < 0 ? -o.v : '', _acc: o.a }; })); }
    var CF_HOW = 'يُحسب من كل قيد فيه حركة على حساب نقدي (صندوق أو مصرف أو حوالات). صافي النقدية في القيد يساوي مجموع (الدائن − المدين) على بقية حساباته، فيُنسب كل مبلغ لحسابه المقابل: الموجب دخل النقدية، والسالب خرج منها.';
    function cfCashDrill(p, when) {
      var d = when === 'open' ? addD(p.from, -1) : p.to, ids = cashIds();
      var opl = {}; if (when === 'open') T().jl.forEach(function (l) { if (l.bt === '11' && l.d >= p.from && l.d <= p.to) opl[l.a] = (opl[l.a] || 0) + l.dr - l.cr; });
      var rows = ids.map(function (id) { return { code: (acc(id) || {}).code, name: accName(id), kind: cashBankKind(id) || 'صندوق', v: balance([id], null, d).close + (opl[id] || 0), _acc: id }; }).filter(function (r) { return Math.abs(r.v) > 0.0005; })
        .sort(function (a, b) { return Math.abs(b.v) - Math.abs(a.v); });
      var cols = [C('code', 'الرمز'), C('name', 'الحساب', 'long'), C('kind', 'النوع'), C('v', 'الرصيد', 'money')], S0 = cfSummary(p.from, p.to);
      var how = ['رصيد النقدية ' + (when === 'open' ? 'أول المدة' : 'آخر المدة') + ' = مجموع أرصدة حسابات النقدية في نهاية يوم ' + d + ' كما في الدفاتر (' + ids.length + ' حساباً، يظهر منها ما له رصيد).'];
      if (when === 'open' && Math.abs(S0.opn) > 0.0005) how.push('يشمل القيود الافتتاحية للنقدية داخل الفترة (' + fm(S0.opn) + '): ' + CF_OPEN_NOTE + '؛ الأرصدة السالبة فيها أرصدة دفترية كانت تنتظر قيد بنود مذكرات التسوية، لا أرصدة كشوف المصارف.');
      if (false) how.push('يُضاف إليه ما قُيِّد كأرصدة افتتاحية للنقدية داخل الفترة (قيد افتتاحي): ' + fm(S0.open - sum(rows, 'v')) + '، فيصبح رصيد أول المدة ' + fm(S0.open) + '.');
      if (when === 'close') how.push('رصيد آخر المدة = أول المدة ' + fm(S0.open) + ' + صافي التدفق ' + fm(S0.net) + ' = ' + fm(S0.open + S0.net) + '.');
      return { title: (when === 'open' ? 'رصيد النقدية أول المدة' : 'رصيد النقدية آخر المدة'), how: how, cols: cols, rows: rows, total: { code: '', name: 'الإجمالي', v: sum(rows, 'v') } };
    }
    R.cf_direct.drill = function (p, key) {
      var S0 = cfSummary(p.from, p.to), k = key.split(':'), L, title, how;
      if (key === 'open' || key === 'close') return cfCashDrill(p, key);
      if (k[0] === 'cash1') {
        var b1 = balance([k[1]], p.from, p.to), rl = drLines([k[1]], p.from, p.to), run = b1.open;
        rl.forEach(function (r) { run += (Number(r.inn) || 0) - (Number(r.out) || 0); r.bal = run; });
        var cl = DRC.mv(false).concat([C('bal', 'الرصيد', 'money')]);
        return { title: drAcc(k[1]), how: ['حركات هذا الحساب النقدي في الفترة كما في الدفاتر.', 'آخر المدة = أول المدة ' + fm(b1.open) + ' + داخل ' + fm(b1.dr) + ' − خارج ' + fm(b1.cr) + ' = ' + fm(b1.close) + '.', 'التحويل بينه وبين حساب نقدي آخر يظهر هنا، لكنه لا يدخل في صافي التدفق لأنه لا يغيّر مجموع النقدية.'], cols: cl, rows: rl, total: Object.assign(drTot(rl, cl), { bal: b1.close }) };
      }
      // تفاصيل حركة نقدية فرع (من دفاتره) داخل قائمة الإدارة العامة
      if (k[0] === 'brcls' || k[0] === 'brall' || k[0] === 'brcash') {
        var bc = k[1], bn = brName(bc), r0 = withBr(bc, function () {
          var x = k[0] === 'brcash' ? cfCashDrill(p, 'close') : R.cf_direct.drill(p, k[0] === 'brall' ? 'net' : 'cls:' + k[2]);
          (x.rows || []).forEach(function (r) { delete r._acc; delete r._dr; });
          return x;
        });
        r0.title = bn + ' — ' + r0.title; r0.how = ['من دفاتر ' + bn + ' نفسها.'].concat(r0.how || []);
        return r0;
      }
      if (k[0] === 'cls' && /^br(col|ret)/.test(k[1])) {
        var V = S0.brv.filter(function (v) { return v.kc === k[1] || v.kr === k[1]; })[0];
        if (!V) return { title: '', how: ['لا بيانات'], cols: [C('name', '')], rows: [] };
        if (/^brcol/.test(k[1])) {
          var cl = withBr(V.code, function () { return collLines(p.from, p.to).map(function (c) { return { d: c.d, doc: drDoc(c), acc: drAcc(c.acc), cust: (c.cust || []).map(accName).join(' + '), ed: c.ed, v: c.amt }; }); });
          var rc = drSort(cl);
          var cc = [C('d', 'التاريخ'), C('doc', 'السند'), C('acc', 'الصندوق / البنك', 'long'), C('cust', 'العميل', 'long'), C('ed', 'البيان', 'long'), C('v', 'المبلغ', 'money')];
          return { title: 'تحصيل ' + V.b.n + ' من عملائه', how: ['من دفاتر ' + V.b.n + ' بقاعدة «التحصيل» نفسها في لوحة المؤشرات. يظهر في قائمة الإدارة العامة لأن الفرع يورّد تحصيله للإدارة.', '<b>المجموع ' + fm(V.tc) + '</b> من ' + fk(rc.length) + ' حركة.'], cols: cc, rows: rc, total: { d: 'الإجمالي', v: sum(rc, 'v') } };
        }
        var TS = withBr(V.code, function () { return cfSummary(p.from, p.to); }), rr = [];
        rr.push({ name: 'تحصيل ' + V.b.n + ' من عملائه', v: V.tc, _b: true, _dr: 'cls:' + V.kc });
        rr.push({ name: 'ناقص: صافي ما وصل الإدارة نقداً من الفرع (في دفاتر الإدارة: داخل ' + fm(V.xin) + ' − خارج ' + fm(V.xout) + ')', v: -V.net, _dr: 'cls:' + V.b.k });
        rr.push({ name: '= ما احتفظ به الفرع أو صرفه من تحصيله', v: V.tc - V.net, _b: true, _hl: true, _dr: 'brall:' + V.code });
        rr.push({ name: 'حركة نقدية ' + V.b.n + ' في دفاتره خلال الفترة (اضغط أي سطر):', _b: true, _dr: 'brall:' + V.code });
        CF_ORDER.forEach(function (kk) { var g = TS.g[kk]; if (!g || kk === 'cust') return; rr.push({ name: '    ' + CF_CLS[kk][1], v: g.inn - g.out, _dr: 'brcls:' + V.code + ':' + kk }); });
        rr.push({ name: '    التغير في رصيد نقدية الفرع (يُطرح ما بقي لديه)', v: -(TS.close - TS.open), _dr: 'brcash:' + V.code });
        return { title: 'ما احتفظ به ' + V.b.n + ' أو صرفه من تحصيله', how: ['هذا السطر يوازن القائمة: تحصيل الفرع الكامل يظهر مقبوضاً، ثم يُطرح منه ما لم يصل الإدارة نقداً، فيبقى صافي النقدية كما هو.', 'ما لم يصل الإدارة يشمل: ما دفعه الفرع عن الإدارة (الزهراء والرواتب وغيرها)، ومصروفات الفرع وسلفه، ورصيد نقديته آخر المدة، والفرق بين قيود الفرع والإدارة على الحساب الجاري.'], cols: [C('name', 'البند', 'long'), C('v', 'المبلغ', 'money')], rows: rr };
      }
      if (k[0] === 'crec') {
        var CR = cfCollRec(p.from, p.to);
        if (k[1] === 'gap') {
          var rg = drSort(CR.rows.map(function (r) { var l = r.l; return { d: l.d, doc: drDoc(l), acc: drAcc(l.acc), cust: (l.cust || []).map(drAcc).join(' + '), ed: l.ed, sys: r.sys, cf: r.cf, gap: r.gap, _acc: l.acc }; }));
          var cg = [C('d', 'التاريخ'), C('doc', 'السند'), C('acc', 'الحساب الذي دخله المبلغ', 'long'), C('cust', 'العميل', 'long'), C('ed', 'البيان', 'long'), C('sys', 'في المنظومة', 'money'), C('cf', 'في القائمة', 'money'), C('gap', 'الفرق', 'money')];
          return { title: 'تحصيل لم يدخل النقدية في القائمة', how: ['سندات تحصيل للإدارة دخلت حساباً معرّفاً في «الصناديق والبنوك» لكنه ليس نقدية في القائمة، مثل حساب «فرع طرابلس» المعرّف بنكاً: العميل سدّد للفرع والفرع استلم المبلغ عن الإدارة. هي تحصيل للإدارة وحدها (لا تدخل في تحصيل الفرع). في العرض الموحّد يُطابق ما استلمه الفرع في بنكه وينتقل للتحصيل، ويبقى هنا غير النقدي فقط.', '<b>المجموع ' + fm(CR.gap) + '</b> من ' + fk(CR.rows.length) + ' سند.'], cols: cg, rows: rg, total: { d: 'الإجمالي', sys: sum(rg, 'sys'), cf: sum(rg, 'cf'), gap: sum(rg, 'gap') } };
        }
        L = S0.L.filter(function (o) { return k[1] === 'via' ? o.viaBr : (o.gaE || (o.sc && o.v > 0 && o.k === 'cust')); }); title = k[1] === 'in' ? 'التحصيل الذي دخل النقدية' : 'مطابقة التحصيل';
        how = ['بند التحصيل في القائمة مبني على قاعدة «التحصيل» نفسها في لوحة المؤشرات: سندات دخل فيها مبلغ «الصناديق والبنوك» مقابل حساب عميل أو حساب من «حسابات التحصيل الإضافية».', 'التحصيل في المنظومة ' + fm(CR.sys) + ' = ما دخل النقدية هنا ' + fm(CR.cf) + (Math.abs(CR.gap) > 0.5 ? ' + ما دخل حساباً ليس نقدية في القائمة ' + fm(CR.gap) : '') + '.', 'بند «المقبوضات من العملاء» قد يختلف قليلاً لأنه يطرح ما رُدّ للعملاء.'];
      } else if (k[0] === 'cls') { L = S0.L.filter(function (o) { return o.k === k[1]; }); title = CF_CLS[k[1]][1]; how = [CF_HOW, 'هذا البند يجمع ما قابل حسابات «' + CF_CLS[k[1]][1] + '»' + (CF_CLS[k[1]][2] ? ' (' + CF_CLS[k[1]][2] + ')' : '') + '.'];
      } else if (k[0] === 'sec') { L = S0.L.filter(function (o) { return CF_CLS[o.k][0] === k[1]; }); title = CF_SEC.filter(function (s) { return s[0] === k[1]; })[0][1]; how = [CF_HOW, 'هذا المجموع يضم البنود: ' + CF_ORDER.filter(function (c) { return CF_CLS[c][0] === k[1] && S0.g[c]; }).map(function (c) { return CF_CLS[c][1]; }).join('، ') + '.'];
      } else if (k[0] === 'cacc') { L = S0.L.filter(function (o) { return brDisp(o.a) === k[1]; }); title = 'حركة النقدية مقابل ' + drAcc(k[1]); how = [CF_HOW, 'هنا كل قيد دخلت أو خرجت فيه نقدية مقابل هذا الحساب. لفتح كشف الحساب كاملاً اضغط على أي سطر.'];
      } else { L = S0.L; title = 'صافي التدفق النقدي'; how = [CF_HOW, 'صافي التدفق = كل ما دخل − كل ما خرج = رصيد آخر المدة − رصيد أول المدة (' + fm(S0.close) + ' − ' + fm(S0.open) + ').']; }
      var inn = sum(L, function (o) { return o.v > 0 ? o.v : 0; }), out = -sum(L, function (o) { return o.v < 0 ? o.v : 0; }), ne = {}; L.forEach(function (o) { ne[o.e] = 1; });
      how.push('<b>داخل ' + fm(inn) + ' · خارج ' + fm(out) + ' · الصافي ' + fm(inn - out) + '</b> من ' + fk(Object.keys(ne).length) + ' قيد.');
      var cols = DRC.mv(k[0] !== 'cls' && k[0] !== 'cacc'), rows = cfItemRows(L);
      return { title: title, how: how, cols: cols, rows: rows, total: drTot(rows, cols) };
    };
    R.cf_indirect.drill = function (p, key) {
      var I = cfIndirect(p.from, p.to), k = key.split(':');
      if (key === 'open') return cfCashDrill(p, 'open');
      if (key === 'net') return R.cf_direct.drill(p, 'net');
      if (key === 'np') {
        var cs = {}, per = {}; cashIds().forEach(function (x) { cs[x] = 1; });
        T().jl.forEach(function (l) { if (l.d < p.from || l.d > p.to || l.bt === '11' || cs[l.a]) return; var a = acc(l.a); if (a && (a.pl || a.rootCode === '3' || a.rootCode === '4')) per[l.a] = (per[l.a] || 0) + l.cr - l.dr; });
        var rows = Object.keys(per).filter(function (a) { return Math.abs(per[a]) > 0.0005; }).map(function (a) { return { code: (acc(a) || {}).code, name: accName(a), grp: (acc(a) || {}).rootCode === '4' ? 'موارد' : 'استخدامات', v: per[a], _acc: a }; }).sort(function (a, b) { return String(a.code).localeCompare(String(b.code)); });
        var cols = [C('code', 'الرمز'), C('name', 'الحساب', 'long'), C('grp', 'النوع'), C('v', 'الأثر على الربح', 'money')];
        return { title: 'صافي الربح (الخسارة) للفترة', how: ['صافي الربح = مجموع (الدائن − المدين) على حسابات الموارد (4) والاستخدامات (3) في الفترة، بلا القيود الافتتاحية.', 'الموجب إيراد، والسالب مصروف أو تكلفة. <b>المجموع ' + fm(I.np) + '</b>.'], cols: cols, rows: rows, total: { code: '', name: 'صافي الربح', v: I.np } };
      }
      var ks = k[0] === 'ich' ? [k[1]] : CF_ORDER.filter(function (c) { return CF_CLS[c][0] === k[1]; });
      var gp = {}; Object.keys(I.per).forEach(function (a) { if (ks.indexOf(cfClass(a)) < 0) return; var dd = brDisp(a); (gp[dd] = gp[dd] || []).push(a); });
      var ids = Object.keys(gp).filter(function (a) { return Math.abs(sum(gp[a], function (x) { return I.per[x]; })) > 0.0005; });
      // أول المدة يشمل الأرصدة الافتتاحية المقيدة داخل الفترة، فيكون: الأثر = −(آخر المدة − أول المدة) بالضبط
      var opnIn = {}; T().jl.forEach(function (l) { if (l.bt === '11' && l.d >= p.from && l.d <= p.to) opnIn[l.a] = (opnIn[l.a] || 0) + l.dr - l.cr; });
      var rows2 = ids.map(function (a) { var g0 = gp[a], b = balance(g0, p.from, p.to), o0 = b.open + sum(g0, function (x) { return opnIn[x] || 0; }); return { code: (acc(a) || {}).code, name: accName(a) + (g0.length > 1 || g0[0] !== a ? ' (' + g0.length + ' حساب مدموج)' : ''), cls: CF_CLS[cfClass(g0[0])][1], open: o0, close: b.close, dlt: b.close - o0, v: sum(g0, function (x) { return I.per[x]; }), _acc: a }; }).sort(function (a, b) { return Math.abs(b.v) - Math.abs(a.v); });
      var cols2 = [C('code', 'الرمز'), C('name', 'الحساب', 'long'), C('cls', 'البند'), C('open', 'أول المدة', 'money'), C('close', 'آخر المدة', 'money'), C('dlt', 'الزيادة (النقص) في الرصيد', 'money'), C('v', 'الأثر على النقدية', 'money')];
      var tv = sum(rows2, 'v'), extra = k[1] === 'op' ? ' + صافي الربح ' + fm(I.np) + ' = ' + fm(I.np + tv) : '';
      return { title: k[0] === 'ich' ? (IND_LBL[k[1]] || CF_CLS[k[1]][1]) : CF_SEC.filter(function (s) { return s[0] === k[1]; })[0][1],
        how: ['الأثر على النقدية = (الدائن − المدين) على هذه الحسابات في الفترة، بلا القيود الافتتاحية = عكس إشارة التغير في الرصيد (آخر المدة − أول المدة). «أول المدة» يشمل الأرصدة الافتتاحية المقيدة داخل الفترة. الأرصدة بإشارة الدفاتر: المدين موجب والدائن سالب.', 'زيادة رصيد مدين (عملاء، مخزون، سلف) تعني نقدية محجوزة فتظهر سالبة، وزيادة رصيد دائن (موردون) تعني نقدية لم تُدفع بعد فتظهر موجبة.', '<b>المجموع ' + fm(tv) + extra + '</b>'],
        cols: cols2, rows: rows2, total: Object.assign(sumRow(rows2, cols2), { code: '', name: 'الإجمالي', cls: '' }) };
    };

    /* --- موقف الزهراء --- */
    var Z_CAT = { opn: 'رصيد افتتاحي', purch: 'فاتورة شراء', othC: 'قيد دائن آخر', ret: 'مرتجع شراء', othD: 'قيد مدين آخر', pay: 'دفعة' };
    function zRows(Z, cats, filt) {
      var rows = [];
      cats.forEach(function (c) {
        var L = c === 'pay' ? Z.P : Z.L[c];
        L.forEach(function (o) { if (filt && !filt(o)) return; var cr = c === 'purch' || c === 'othC' || (c === 'opn' && o.v > 0); rows.push({ d: o.d, doc: drDoc(o), cls: Z_CAT[c] + (c === 'pay' ? ' · ' + o.via : ''), acc: drAcc(o.a), ed: (c === 'pay' && o.cp ? 'المقابل: ' + drAcc(o.cp) + ' · ' : '') + (o.ed || ''), inn: cr ? '' : Math.abs(o.v), out: cr ? Math.abs(o.v) : '', _acc: o.a }); });
      });
      return drSort(rows);
    }
    /* تفصيل بطاقات الزهراء: zq:القسم:الفترة:النوع — الفترة: m كل الأشهر، j يناير، r باقي الفترة، a الكل، أو YYYY-MM */
    function zqCols(cat, src) { return [C('d', 'التاريخ'), C('doc', 'السند')].concat(src ? [C('src', 'المصدر')] : [], [C('cp', cat === 'sales' ? 'العميل' : 'الحساب المقابل', 'long'), C('ed', 'البيان', 'long'), C('v', 'المبلغ', 'money')]); }
    function zqList(L, cat) {
      if (cat !== 'sales') return drSort(L.map(function (x) { return { d: x.d, doc: drDoc(x.o), src: ZSRC[x.s], cp: x.o.cp ? accName(x.o.cp) : '', ed: x.o.ld || x.o.ed || '', v: x.v, _acc: x.o.a }; }));
      var by = {}, o = []; L.forEach(function (x) { var q = by[x.inv.id]; if (!q) { q = by[x.inv.id] = { d: x.d, doc: (x.it === 'المرتجعات' ? 'مرتجع مبيع ' : 'مبيع ') + x.inv.no, src: ZSRC[x.s], cp: acc(x.inv.ck) ? accName(brDisp(x.inv.ck)) : x.inv.name || '', ed: x.inv.note || '', v: 0 }; o.push(q); } q.v += x.v; });
      return drSort(o);
    }
    function zqDrill(p, Z, cat, per, kind) {
      var f = p.from, t = p.to; if (per === 'j') t = JAN_END < t ? JAN_END : t; else if (per === 'r') f = '2026-02-01'; else if (/^\d{4}-/.test(per)) { f = per + '-01' > f ? per + '-01' : f; t = monthEnd(per) < t ? monthEnd(per) : t; }
      var key0 = kind, KN = { srj: 'من سراج', jan: 'من ' + zcSrcN('jan'), cash: 'نقدي', bank: 'مصرفي', oth: 'خصومات وتسويات', lump: 'غير مفصّلة' }, CT = { purch: 'مشتريات الزهراء', pay: 'المدفوعات للزهراء', coll: 'التحصيلات', sales: 'المبيعات', acct: 'حساب شركة الزهراء', stock: 'المخزون' }[cat];
      var pn = per === 'm' || per === 'a' ? '' : per === 'j' ? ' — يناير 2026' : per === 'r' ? ' — باقي الفترة' : ' — ' + monthLabel(per), ind = function (x) { return x.d >= f && x.d <= t; };
      var tap = 'اضغط أي شهر لرؤية كل حركاته.';
      // كل حركات بند من البطاقة في فترة، ومعها عمود المصدر
      if (per === 'li') {
        var lp = kind.split('|'), lj = lp[0] === 'j', lr = lp[0] === 'r', LL = zSrcItems(p, Z, cat).filter(function (x) { return x.d && x.it === lp[1] && (!lp[2] || x.s === lp[2]) && (!lj || x.d <= JAN_END) && (!lr || x.d > JAN_END); }), rL = zqList(LL, cat);
        return { title: CT + ' — ' + lp[1] + (lp[2] ? ' (' + ZSRC[lp[2]] + ')' : '') + (lj ? ' — يناير 2026' : lr ? ' — باقي الفترة' : ''), how: [rL.length + ' حركة، مجموعها <b>' + fm(sum(rL, 'v')) + '</b>.'], cols: zqCols(cat, true), rows: rL, total: { d: 'الإجمالي', doc: '', v: sum(rL, 'v') } };
      }
      if (per === 'src' || per === 'sd' || per === 'si') {
        var LI = zSrcItems(p, Z, cat), G = {}, O = [], sp = p.from <= JAN_FROM && p.to > JAN_END;
        LI.forEach(function (x) { var q = x.s + '|' + x.it; if (!G[q]) { G[q] = { s: x.s, src: ZSRC[x.s], name: x.it, n: 0, j: 0, r: 0, v: 0, L: [] }; O.push(G[q]); } var g = G[q]; g.v += x.v; g[x.d <= JAN_END ? 'j' : 'r'] += x.v; if (x.d) { g.L.push(x); } });
        var so = ['miz', 'odo', 'srj']; O = O.map(function (g, i) { g.i = i; return g; }).sort(function (a, b) { return so.indexOf(a.s) - so.indexOf(b.s) || a.i - b.i; });
        if (per === 'sd') {
          var g1 = O[+kind], rI = zqList(g1.L, cat);
          return { title: CT + ' — ' + g1.name + ' (المصدر: ' + g1.src + ')', how: [rI.length + ' حركة، مجموعها <b>' + fm(sum(rI, 'v')) + '</b>.'], cols: zqCols(cat), rows: rI, total: { d: 'الإجمالي', doc: '', v: sum(rI, 'v') } };
        }
        O.forEach(function (g, i) { g.ix = i; }); var sP = per === 'si' ? kind.split('|') : [], sN = sP[0] ? sP[0].split('+') : null; if (sN) O = O.filter(function (g) { return sN.indexOf(g.name) >= 0 && (!Z.jan || !sP[1] || g.name === 'فرق افتتاحي سراج عن Odoo' || (g.s === 'srj') === (sP[1] === 'srj')); });
        var rG = O.map(function (g) { return { src: g.src, name: g.name, n: g.L.length || '', j: g.j, r: g.r, v: g.v, _dr: g.L.length ? 'zq:' + cat + ':sd:' + g.ix : undefined }; });
        var cG = [C('src', 'المصدر'), C('name', 'البند', 'long'), C('n', 'الحركات', 'int')].concat(sp ? [C('j', 'يناير', 'money'), C('r', 'باقي الفترة', 'money')] : [], [C('v', 'المبلغ', 'money')]), tG = sumRow(rG, cG); tG.src = 'الإجمالي'; tG.name = '';
        var hs = so.map(function (s) { var m = O.filter(function (g) { return g.s === s; }); return m.length ? ZSRC[s] + ' ' + fm(sum(m, 'v')) : ''; }).filter(Boolean), bl = cat === 'acct' || cat === 'stock';
        return { title: sN ? CT + ' — ' + sN.filter(function (x) { return O.some(function (g) { return g.name === x; }); }).join(' + ') : CT + ' حسب المصدر', how: [hs.join(' + ') + ' = <b>' + fm(tG.v) + '</b>.'].concat(bl && !sN ? ['كل مصدر يظهر بصافي أثره على الرصيد: الزيادة موجبة والنقص سالب، فقد يكون صافي أحد المصادر سالباً. المجموع هو رصيد آخر الفترة.'] : [], cat === 'stock' && Z.jan && !sN ? ['مخزون يناير من Odoo، ومن 31/01 يبدأ مخزون سراج، والفرق بينهما في سطر مستقل.'] : [], ['اضغط أي سطر لرؤية حركاته.']), cols: cG, rows: rG, total: tG };
      }
      if (cat === 'sales') {
        if (per === 'm') { var ds = drSalesMonths(p, null, 'المبيعات حسب الشهر', ['من فواتير البيع ومرتجعاته: الصافي = المبيعات − المرتجعات.', tap]); evMonths(p.from, p.to).forEach(function (m, i) { ds.rows[i]._dr = 'zq:sales:' + m; }); return ds; }
        var brs = brList(), bi = {}, bc = []; brs.forEach(function (b) { b.ids.forEach(function (x) { bi[x] = 1; }); bc = bc.concat(b.codes); });
        return drTopCust({ from: f, to: t }, kind === 'br' ? { acc: bc } : null, kind === 'oth' ? bi : null, 'صافي المبيعات' + (kind === 'br' ? ' للفروع' : kind === 'oth' ? ' لعملاء آخرين' : ' حسب العميل') + pn, ['صافي المبيعات لكل عميل = الفواتير − المرتجعات.']);
      }
      if (cat === 'stock') {
        var SK = stkData(p.from, p.to), SN = { purch: 'المشتريات', ret: 'مرتجعات الشراء', cogs: 'تكلفة المبيعات', sret: 'تكلفة مرتجعات المبيعات', iss: 'إخراج: تالف ودعاية وغيره', opn: 'أرصدة افتتاحية', oth: 'قيود أخرى' }, sks = Object.keys(SN);
        if (per === 'm') {
          var used = sks.filter(function (x) { return SK.L.some(function (y) { return y.k === x; }); }), run = SK.open;
          var cs = [C('name', 'الشهر'), C('open', 'أول الشهر', 'money')].concat(used.map(function (x) { return C(x, SN[x], 'money'); }), [C('close', 'آخر الشهر', 'money')]);
          var rs = evMonths(p.from, p.to).map(function (m) { var o = { name: monthLabel(m), open: run, _dr: 'zq:stock:' + m }; used.forEach(function (x) { o[x] = 0; }); SK.L.forEach(function (y) { if (y.d.slice(0, 7) === m) { o[y.k] += y.v; run += y.v; } }); o.close = run; return o; });
          var ts = sumRow(rs, cs); ts.name = 'الإجمالي'; ts.open = SK.open; ts.close = SK.close;
          return { title: 'المخزون حسب الشهر (بالتكلفة)', how: ['من حسابات المخزون في الدفاتر: آخر الشهر = أول الشهر + الحركة. الموجب زيادة والسالب نقص.', tap], cols: cs, rows: rs, total: ts };
        }
        var LS = SK.L.filter(function (x) { return ind(x) && (kind === 'all' || x.k === kind); });
        var r4 = LS.map(function (x) { var cp = (F.D.byEntry[x.l.e] || []).filter(function (y) { return !SK.set[y.a]; }).map(function (y) { return accName(y.a); }).filter(function (v, i, a) { return a.indexOf(v) === i; }).slice(0, 2).join(' + '); return { d: x.d, doc: drDoc(x.l), cls: SN[x.k], cp: cp, ed: x.l.ld || x.l.ed || '', inn: x.v > 0 ? x.v : '', out: x.v < 0 ? -x.v : '', _acc: x.l.a }; });
        r4 = drSort(r4); var c4 = [C('d', 'التاريخ'), C('doc', 'السند'), C('cls', 'النوع'), C('cp', 'الحساب المقابل', 'long'), C('ed', 'البيان', 'long'), C('inn', 'زيادة', 'money'), C('out', 'نقص', 'money')];
        return { title: 'المخزون' + (SN[kind] ? ' — ' + SN[kind] : '') + pn, how: [r4.length + ' حركة على حسابات المخزون بالتكلفة. الصافي <b>' + fm(sum(LS, 'v')) + '</b>.'].concat(kind === 'opn' && F.janOn ? ['رصيد يناير من Odoo يُقفل في 31/01 ويحل محله الرصيد الافتتاحي في سراج: الفرق بينهما هو هذا السطر.'] : []), cols: c4, rows: r4, total: drTot(r4, c4) };
      }
      if (cat === 'acct') {
        if (per === 'm') {
          var ca = [C('name', 'الشهر'), C('open', 'أول الشهر', 'money'), C('purch', 'فواتير الشراء', 'money'), C('ret', 'المرتجعات', 'money'), C('othC', 'تقييم وقيود دائنة أخرى', 'money'), C('pay', 'المدفوعات', 'money'), C('othD', 'قيود مدينة أخرى', 'money'), C('close', 'آخر الشهر', 'money')];
          var ra = Z.months.map(function (m) { return { name: monthLabel(m.m), open: m.open + m.opn, purch: m.purch, ret: -m.ret, othC: m.othC, pay: -m.pay, othD: -m.othD, close: m.close, _dr: 'zm:' + m.m }; });
          var ta = sumRow(ra, ca); ta.name = 'الإجمالي'; ta.open = Z.t.open + Z.t.opn; ta.close = Z.t.close;
          return { title: 'حساب شركة الزهراء حسب الشهر', how: ['آخر الشهر = أول الشهر + المشتريات − المرتجعات + القيود الدائنة − المدفوعات − القيود المدينة.', tap], cols: ca, rows: ra, total: ta };
        }
        var ra2 = zRows(Z, [kind === 'rev' ? 'othC' : kind], function (x) { return ind(x) && (kind === 'othD' || !!(Z.oj && Z.oj[x.e]) === (kind === 'rev')); }), ca2 = DRC.mv(true);
        return { title: { rev: 'إعادة تقييم المخزون', othC: 'قيود دائنة أخرى على حساب الزهراء', othD: 'قيود مدينة أخرى على حساب الزهراء' }[kind] + pn, how: [ra2.length + ' حركة. «مدين» يخفض المستحق للزهراء، و«دائن» يزيده.'], cols: ca2, rows: ra2, total: drTot(ra2, ca2) };
      }
      if (cat === 'coll') {
        var d0 = R.eval_overview.drill(p, 'act:coll'), L = d0.rows, srcs = L.map(function (x) { return x.src; }).filter(function (v, i, a) { return a.indexOf(v) === i; });
        if (per === 'm') {
          var hl = L.some(function (x) { return zcKind(x) === 'lump'; });
          var cm = [C('name', 'الشهر'), C('cash', 'نقدي', 'money'), C('bank', 'حوالات وبطاقات وصكوك', 'money')].concat(hl ? [C('lump', 'غير مفصّلة', 'money')] : [], [C('v', 'إجمالي التحصيل', 'money')], srcs.length > 1 ? srcs.map(function (n, i) { return C('s' + i, 'منه ' + n, 'money'); }) : []);
          var rm = evMonths(p.from, p.to).map(function (m) { var o = { name: monthLabel(m), cash: 0, bank: 0, lump: 0, v: 0, _dr: 'zq:coll:' + m }; srcs.forEach(function (n, i) { o['s' + i] = 0; }); L.forEach(function (x) { if (x.d.slice(0, 7) !== m) return; o[zcKind(x)] += x.v; o.v += x.v; o['s' + srcs.indexOf(x.src)] += x.v; }); return o; });
          var tm = sumRow(rm, cm); tm.name = 'الإجمالي'; return { title: 'التحصيلات حسب الشهر', how: [tap], cols: cm, rows: rm, total: tm };
        }
        if (per === 'jsrc' || per === 'jd') {
          var LJ = L.filter(function (x) { return x.d <= JAN_END; });
          if (per === 'jd') LJ = LJ.filter(function (x) { return zcDest(x) === key0; });
          else {
            var gd = {}, od = []; LJ.forEach(function (x) { var n = zcDest(x); if (!gd[n]) { gd[n] = { src: zcSrcN(zcSrc(x)), name: n, n: 0, cash: 0, bank: 0, v: 0, _dr: 'zq:coll:jd:' + n, _s: zcSrc(x) }; od.push(gd[n]); } gd[n].n++; gd[n].v += x.v; gd[n][zcKind(x) === 'cash' ? 'cash' : 'bank'] += x.v; });
            od.sort(function (a, b) { return a._s !== b._s ? (a._s === 'srj' ? -1 : 1) : b.v - a.v; });
            var cj = [C('src', 'المصدر'), C('name', 'أين دخل المبلغ', 'long'), C('n', 'الحركات', 'int'), C('cash', 'نقدي', 'money'), C('bank', 'حوالات وبطاقات وصكوك', 'money'), C('v', 'المبلغ', 'money')], tj = sumRow(od, cj); tj.src = 'الإجمالي'; tj.name = '';
            var oT = sum((janData() || {}).collO || [], function (q) { return q[0]; }), mT = sum(od.filter(function (x) { return x._s === 'jan'; }), 'v'), sT = tj.v - mT;
            return { title: 'تحصيلات يناير 2026 حسب المصدر', how: ['سراج ' + fm(sT) + ' + ' + zcSrcN('jan') + ' ' + fm(mT) + ' = <b>' + fm(tj.v) + '</b>. سراج بدأ العمل في 31/01، وفيه سندات قليلة مؤرخة في يناير، وبقية تحصيلات الشهر من ' + zcSrcN('jan') + '.'].concat(oT ? ['Odoo لا يُضاف: يحوي نفس تحصيلات الميزان بمبلغين مجملين مجموعهما ' + fm(oT) + '، أي أقل من الميزان بـ ' + fm(mT - oT) + '.'] : []).concat(['اضغط أي سطر لرؤية حركاته.']), cols: cj, rows: od, total: tj };
          }
          return { title: 'تحصيلات يناير — ' + key0, how: [LJ.length + ' حركة، مجموعها <b>' + fm(sum(LJ, 'v')) + '</b>.'], cols: d0.cols, rows: LJ, total: { d: 'الإجمالي', doc: '', v: sum(LJ, 'v') } };
        }
        var kk = kind.split('+'), ks0 = kk[1] || ''; kind = kk[0];
        var sc = /^src\d/.test(kind) ? srcs[+kind.slice(3)] : '', rw = L.filter(function (x) { return ind(x) && (!ks0 || zcSrc(x) === ks0) && (kind === 'all' || (sc ? x.src === sc : kind === 'srj' || kind === 'jan' ? zcSrc(x) === kind : zcKind(x) === kind)); });
        return { title: CT + (sc ? ' — ' + sc : KN[kind] ? ' — ' + KN[kind] : '') + (ks0 ? ' (' + (ks0 === 'srj' ? ZSRC.srj : zcSrcN('jan')) + ')' : '') + pn, how: [rw.length + ' حركة، مجموعها <b>' + fm(sum(rw, 'v')) + '</b>.'], cols: d0.cols, rows: rw, total: { d: 'الإجمالي', doc: '', v: sum(rw, 'v') } };
      }
      var cols = DRC.mv(true);
      if (per === 'm') {
        var isP = cat === 'purch', c2 = [C('name', 'الشهر')].concat(isP ? [C('purch', 'فواتير الشراء', 'money'), C('ret', 'المرتجعات', 'money'), C('v', 'الصافي', 'money')] : [C('cash', 'نقدي', 'money'), C('bank', 'حوالات وصكوك مصرفية', 'money'), C('oth', 'خصومات وتسويات', 'money'), C('v', 'إجمالي المدفوعات', 'money')]);
        var r2 = Z.months.map(function (m) { var o = { name: monthLabel(m.m), _dr: 'zq:' + cat + ':' + m.m }; if (isP) { o.purch = m.purch; o.ret = -m.ret; o.v = m.purch - m.ret; } else { o.cash = o.bank = o.oth = o.v = 0; Z.P.forEach(function (x) { if (x.d.slice(0, 7) === m.m) { o[zvKind(x)] += x.v; o.v += x.v; } }); } return o; });
        var t2 = sumRow(r2, c2); t2.name = 'الإجمالي'; return { title: CT + ' حسب الشهر', how: [tap], cols: c2, rows: r2, total: t2 };
      }
      var rows = cat === 'purch' ? zRows(Z, kind === 'purch' ? ['purch'] : kind === 'ret' ? ['ret'] : ['purch', 'ret'], ind) : zRows(Z, ['pay'], function (x) { return ind(x) && (kind === 'all' || zvKind(x) === kind); });
      return { title: (cat === 'purch' ? { purch: 'فواتير الشراء من الزهراء', ret: 'مرتجعات الشراء' }[kind] || 'مشتريات الزهراء ومرتجعاتها' : CT + (KN[kind] ? ' — ' + KN[kind] : '')) + pn, how: [rows.length + ' حركة. «مدين» يخفض المستحق للزهراء، و«دائن» يزيده.'].concat(cat === 'pay' ? [PAY_NOTE] : []), cols: cols, rows: rows, total: drTot(rows, cols) };
    }
    R.zahra_position.drill = function (p, key) {
      var Z = zData(p.from, p.to), t = Z.t, k = key.split(':'), cols = DRC.mv(true), rows, title, how = ['الأعمدة من جهة حساب الزهراء: «مدين» يخفض المستحق لها (دفعات ومرتجعات)، و«دائن» يزيده (مشتريات وأرصدة).'];
      var cats = { purch: ['purch', 'فواتير الشراء من الزهراء', 'كل سطر دائن على حسابي الزهراء من نوع «شراء».'], othC: ['othC', 'قيود دائنة أخرى', 'كل سطر دائن على حسابي الزهراء من غير فواتير الشراء: مثل ما دفعته الزهراء نيابة عن الشركة أو تسويات.'],
        ret: ['ret', 'مرتجعات الشراء', 'كل سطر مدين على حسابي الزهراء من نوع «مرتجع شراء».'], othD: ['othD', 'قيود مدينة أخرى', 'مبالغ مدينة لم تُعدّ دفعات: رد قيمة في نفس القيد أو تحويل بين حسابي الزهراء.'], opn: ['opn', 'الأرصدة الافتتاحية المقيدة في الفترة', 'القيود الافتتاحية على حسابي الزهراء.'],
        pay: ['pay', 'المدفوعات للزهراء', PAY_NOTE] };
      if (Z.jan && k[0] === 'z' && ['jp', 'jr', 'jn', 'jc', 'jy', 'ja', 'p2', 'r2', 'c2', 'y2'].indexOf(k[1]) >= 0) {
        var inJ = k[1].charAt(0) === 'j', cs2 = { jp: ['purch'], jr: ['ret'], jn: ['purch', 'ret'], jc: ['othC'], jy: ['pay'], ja: ['purch', 'ret', 'othC', 'pay'], p2: ['purch'], r2: ['ret'], c2: ['othC'], y2: ['pay'] }[k[1]];
        rows = zRows(Z, cs2, function (o) { return !!Z.oj[o.e] === inJ; });
        title = { jp: 'مشتريات يناير من الزهراء', jr: 'مرتجعات يناير', jn: 'صافي مشتريات يناير', p2: 'فواتير الشراء — باقي الفترة', r2: 'مرتجعات الشراء — باقي الفترة', jc: 'تقييم المخزون في يناير', jy: 'مدفوعات يناير للزهراء', ja: 'حركة الزهراء في يناير حتى 31/01/2026', c2: 'قيود دائنة أخرى — باقي الفترة', y2: 'المدفوعات للزهراء في سراج من 31/01' }[k[1]];
        how.push(inJ ? 'المشتريات والمرتجعات من Odoo، والرصيد والمدفوعات والتقييم من كشف الميزان: رصيد 31/12/2025 ' + fm(Z.jan.open) + ' + المشتريات ' + fm(Z.jan.purch) + ' − المرتجعات ' + fm(Z.jan.ret) + ' + تقييم المخزون ' + fm(Z.jan.rev) + ' − المدفوعات ' + fm(Z.jan.pay) + ' = ' + fm(Z.jan.close) + '.' : 'من سراج، بعد الرصيد الافتتاحي في 31/01/2026.');
      }
      else if (cats[k[1]] && k[0] === 'z') { var c = cats[k[1]]; rows = zRows(Z, [c[0]]); title = c[1]; how.push(c[2]); }
      else if (k[0] === 'zao') { rows = zRows(Z, ['opn'], function (o) { return o.a === k[1]; }); title = 'الأرصدة الافتتاحية — ' + accName(k[1]); how.push('القيود الافتتاحية المقيدة على هذا الحساب داخل الفترة.'); }
      else if (k[0] === 'zvia') { rows = zRows(Z, ['pay'], function (o) { return o.via === key.slice(5); }); title = 'المدفوعات: ' + key.slice(5); how.push('الدفعات التي كان حسابها المقابل من هذا النوع.', PAY_NOTE); }
      else if (k[0] === 'zm') { var a0 = k[1] + '-01', b0 = monthEnd(k[1]); rows = zRows(Z, ['opn', 'purch', 'othC', 'ret', 'pay', 'othD'], function (o) { return o.d >= a0 && o.d <= b0; }); title = 'حركة الزهراء — ' + monthLabel(k[1]); how.push('آخر الشهر = أول الشهر + المشتريات + الدائن الآخر − المرتجعات − المدفوعات − المدين الآخر.'); }
      else if (k[0] === 'za') { rows = zRows(Z, ['opn', 'purch', 'othC', 'ret', 'pay', 'othD'], function (o) { return o.a === k[1]; }); title = 'حركة ' + drAcc(k[1]); }
      else if (k[0] === 'zq') return zqDrill(p, Z, k[1], k[2], k.slice(3).join(':') || 'all');
      else if (key === 'zs') { var ds = R.eval_overview.drill(p, 'act:sales'); ds.title = 'المبيعات حسب الشهر'; return ds; }
      else if (key === 'zcl') { var dd = R.eval_overview.drill(p, 'act:coll'); dd.title = 'كل سندات التحصيل'; return dd; }
      else if (key === 'zc') {
        var ZC = zColl(p.from, p.to), pn = ZC.CA.parts.map(function (x) { return x.n; });
        var cc = [C('name', 'الشهر')].concat(pn.length > 1 ? pn.map(function (n, i) { return C('p' + i, 'تحصيل ' + n, 'money'); }) : [], [C('tot', 'إجمالي التحصيل', 'money'), C('pay', 'المدفوع للزهراء', 'money'), C('r', 'المدفوع من التحصيل', 'pct')]);
        var rc = ZC.ms.filter(function (m) { return m.tot || m.pay; }).map(function (m) { var o = { name: monthLabel(m.m), tot: m.tot, pay: m.pay, r: m.tot ? m.pay / m.tot * 100 : null, _dr: 'zcl' }; m.parts.forEach(function (x, i) { o['p' + i] = x.v; }); return o; });
        var tc = { name: 'الإجمالي', tot: ZC.CA.tot, pay: ZC.pay, r: ZC.CA.tot ? ZC.pay / ZC.CA.tot * 100 : null }; ZC.CA.parts.forEach(function (x, i) { tc['p' + i] = x.v; });
        return { title: 'التحصيل مقابل المدفوعات للزهراء', how: ['التحصيل بقاعدة «التحصيل» نفسها في لوحة المؤشرات' + (pn.length > 1 ? '، للإدارة العامة وتحصيل كل فرع من عملائه (يورّده للإدارة)' : '') + '.', 'ذهب للزهراء ' + fp(tc.r || 0) + ' من التحصيل في الفترة. اضغط أي شهر لكل سندات التحصيل.'], cols: cc, rows: rc, total: tc };
      }
      else if (key === 'z:off') {
        var OL = []; Z.offIds.forEach(function (id) { (F.D.byAcc[id] || []).forEach(function (l) { if (l.d <= p.to) OL.push(l); }); });
        OL.sort(function (a, b) { return a.d < b.d ? -1 : a.d > b.d ? 1 : 0; });
        var run0 = 0, r3 = OL.map(function (l) { run0 += l.dr - l.cr; var cp = (F.D.byEntry[l.e] || []).filter(function (x) { return x.a !== l.a; }).map(function (x) { return accName(x.a); }).filter(function (v, i, a) { return a.indexOf(v) === i; }).slice(0, 2).join(' + '); return { d: l.d, doc: drDoc(l), acc: accName(l.a), cp: cp, ed: l.ld || l.ed || '', dr: l.dr || '', cr: l.cr || '', bal: run0, _acc: l.a }; });
        return { title: 'حسابات تخفّض مديونية الزهراء', how: ['رصيد هذه الحسابات مبالغ لدى الزهراء (منها الرصيد المرحّل من الميزان، وتحصيلات عملاء أودعت فيها)، فيُخصم من المستحق للزهراء ولا يُعد نقدية للشركة. تُحدَّد من الإعدادات ← تقييم النشاط والتسويات.', 'المستحق حسب الدفاتر ' + fm(t.close) + ' − رصيد هذه الحسابات ' + fm(Z.off) + (Z.rc ? ' − حركات معلقة لدى الزهراء ' + fm(Z.rc) : '') + ' = ' + fm(Z.adj) + '.'], cols: [C('d', 'التاريخ'), C('doc', 'السند'), C('acc', 'الحساب'), C('cp', 'المقابل', 'long'), C('ed', 'البيان', 'long'), C('dr', 'مدين', 'money'), C('cr', 'دائن', 'money'), C('bal', 'الرصيد', 'money')], rows: r3, total: { d: 'الإجمالي', dr: sum(OL, 'dr'), cr: sum(OL, 'cr'), bal: Z.off } };
      }
      else if (key === 'z:rc' || key === 'z:rcp' || key === 'z:rcb') {
        var L = rcIn(p.from, p.to).filter(function (x) { return key === 'z:rcp' ? x.k === 'zahra' : key === 'z:rcb' ? x.k === 'zbr' : (x.k === 'zahra' || x.k === 'zbr'); });
        var c2 = [C('d', 'التاريخ'), C('bank', 'المصرف'), C('note', 'البيان', 'long'), C('v', 'المبلغ', 'money')], r2 = L.map(function (x) { return { d: x.d, bank: x.bank || '', note: (x.k === 'zbr' ? 'تحصيل الفرع في مصرف الزهراء' : 'مدفوعات للزهراء') + (x.note ? ' — ' + x.note : ''), v: Number(x.v) }; });
        return { title: key === 'z:rcp' ? 'دفعات للزهراء غير مسجلة في الدفاتر' : 'حركات معلقة لدى الزهراء لم تُخفَّض بها المديونية بعد', how: ['من الإعدادات ← تقييم النشاط والتسويات: مدفوعات ظاهرة في المصارف، وتحصيلات الفرع المودعة في مصارف الزهراء (تخفّض أيضاً دين الفرع للإدارة).', 'الرصيد بعد التسوية = رصيد الدفاتر ' + fm(t.close) + ' − ' + fm(Z.rc) + ' = ' + fm(Z.adj) + '.'], cols: c2, rows: r2, total: { d: 'الإجمالي', v: sum(r2, 'v') } };
      } else {
        var sign = -1, open = key === 'z:open', b = drBal(Z.ids, p.from, p.to, sign);
        if (open) { b.rows.forEach(function (r) { r.close = r.open; r.ch = ''; }); if (b.total) { b.total.close = b.total.open; b.total.ch = ''; } }
        return { title: open ? 'رصيد الزهراء أول المدة' : 'رصيد الزهراء حسب الدفاتر', how: ['رصيد كل حساب من حسابي الزهراء كما في الدفاتر. الموجب مستحق للزهراء على الشركة.', open ? 'رصيد أول المدة ' + fm(t.open) + (Math.abs(t.opn) > 0.0005 ? '، ثم قُيِّدت أرصدة افتتاحية داخل الفترة بـ ' + fm(t.opn) : '') + '.' : 'الرصيد = ' + fm(t.open + t.opn) + ' + ' + fm(t.purch) + ' + ' + fm(t.othC) + ' − ' + fm(t.ret) + ' − ' + fm(t.pay) + ' − ' + fm(t.othD) + ' = ' + fm(t.close) + '.'], cols: b.cols, rows: b.rows, total: b.total };
      }
      return { title: title, how: how, cols: cols, rows: rows, total: drTot(rows, cols) };
    };

    /* --- التقييم الشامل --- */
    function drSalesMonths(p, f, title, how) {
      var rows = evMonths(p.from, p.to).map(function (m) { var r = evClip(m, p.from, p.to), s = salesStats(r[0], r[1], f); return { m: monthLabel(m), sales: s.sales, ret: s.ret, net: s.net, cost: s.cost, profit: s.profit, mg: pct(s.profit, s.net), n: s.n }; });
      var cols = [C('m', 'الشهر'), C('sales', 'المبيعات', 'money'), C('ret', 'المرتجعات', 'money'), C('net', 'الصافي', 'money'), C('cost', 'التكلفة', 'money'), C('profit', 'مجمل الربح', 'money'), C('mg', 'الهامش', 'pct'), C('n', 'الفواتير', 'int')];
      var t = sumRow(rows, cols); t.m = 'الإجمالي'; t.mg = pct(t.profit, t.net);
      return { title: title, how: how, cols: cols, rows: rows, total: t };
    }
    function drTopCust(p, f, xset, title, how) {
      var g = {};
      facts('s', p.from, p.to, f).forEach(function (x) { var ck = x.v.ck; if (xset && xset[ck]) return; ck = brDisp(ck); var r = g[ck] || (g[ck] = { name: acc(ck) ? accName(ck) : x.v.name, net: 0, profit: 0, inv: {}, _acc: acc(ck) ? ck : '' }); r.net += x.s * x.val; r.profit += x.s * x.profit; r.inv[x.v.id] = 1; });
      var rows = Object.keys(g).map(function (k) { var r = g[k]; return { name: r.name, net: r.net, profit: r.profit, mg: pct(r.profit, r.net), n: Object.keys(r.inv).length, _acc: r._acc }; }).sort(function (a, b) { return b.net - a.net; });
      var cols = [C('name', 'العميل', 'long'), C('net', 'صافي المبيعات', 'money'), C('profit', 'مجمل الربح', 'money'), C('mg', 'الهامش', 'pct'), C('n', 'الفواتير', 'int')];
      var t = sumRow(rows, cols); t.name = 'الإجمالي'; t.mg = pct(t.profit, t.net);
      return { title: title, how: how, cols: cols, rows: rows, total: t };
    }
    R.eval_overview.drill = function (p, key) {
      var o = evData(p), k = key.split(':'), ss = o.ss, tk = o.tk, d0 = addD(p.from, -1), nc = o.coll - o.collR, stockNow = o.stockBook !== null ? o.stockBook : o.stockClose;
      var bi = brIds(), bset = {}; bi.forEach(function (x) { bset[x] = 1; });
      var custTable = function (ids, title, how) {
        var grp = {}; ids.forEach(function (id) { var dd = brDisp(id); (grp[dd] = grp[dd] || []).push(id); });
        var rows = Object.keys(grp).map(function (id) { var g0 = grp[id], a = tkBal(g0, tk.d), b = balance(g0, null, d0).close, c = balance(g0, null, p.to).close; return { code: (acc(id) || {}).code, name: accName(id) + (g0.length > 1 || g0[0] !== id ? ' (' + g0.length + ' حساب مدموج)' : ''), tk: a, open: b, close: c, ch: c - a, _acc: id }; })
          .filter(function (r) { return Math.abs(r.tk) + Math.abs(r.close) + Math.abs(r.open) > 0.0005; }).sort(function (a, b) { return Math.abs(b.close) - Math.abs(a.close); });
        var cols = [C('code', 'الرمز'), C('name', 'الحساب', 'long'), C('tk', 'لحظة الاستلام', 'money'), C('open', 'أول الفترة', 'money'), C('close', 'نهاية الفترة', 'money'), C('ch', 'التغير منذ الاستلام', 'money')];
        return { title: title, how: how, cols: cols, rows: rows, total: Object.assign(sumRow(rows, cols), { code: '', name: 'الإجمالي (' + fk(rows.length) + ' حساب)' }) };
      };
      // تسويات الفرع غير النقدية: كل ما خفّض دين الفرع (دائن على حسابه) دون أن تدخل نقدية للإدارة، ما عدا مرتجعات المبيع
      if (k[0] === 'brx') {
        var BX = o.brs[+k[1]], cs0 = {}; cashIds().forEach(function (x) { cs0[x] = 1; });
        var bset0 = {}; BX.ids.forEach(function (x) { bset0[x] = 1; });
        var rvS = {}; recvIds().forEach(function (x) { rvS[x] = 1; });
        var TYN = { pay: 'أولاً: دفعات عن الإدارة (الفرع دفع من نقديته التزامات أو مصروفات للإدارة)', com: 'ثانياً: عمولات وتخفيضات منحتها الإدارة للفرع (مصروف على الإدارة، ليست سداداً)', cust: 'ثالثاً: تحويل مديونية إلى حسابات عملاء آخرين', pur: 'رابعاً: مقاصة بالمشتريات (الإدارة اشترت من الفرع)' }, TYS = { pay: 'دفع عن الإدارة', com: 'عمولات وتخفيضات', cust: 'تحويل لعميل آخر', pur: 'مقاصة مشتريات' };
        var items = [];
        BX.ids.forEach(function (id) { (F.D.byAcc[id] || []).forEach(function (l) {
          if (!(l.cr > 0.0005) || l.d < p.from || l.d > p.to || l.bt === '11') return;
          var ent = F.D.byEntry[l.e] || [];
          if (ent.some(function (x) { return cs0[x.a] && x.dr > 0.0005; })) return;
          if (/مرتجع/.test(l.btn || '')) return;
          var cp = ent.filter(function (x) { return x.dr > 0.0005 && !bset0[x.a]; });
          var pa = cp.length ? (acc(cp[0].a) || {}).parent : '';
          var big = cp.slice().sort(function (a, b) { return b.dr - a.dr; })[0], bn = big ? accName(big.a) + ' ' + accName((acc(big.a) || {}).parent || '') : '';
          var ty = /شراء|مشتريات/.test((l.btn || '') + ' ' + drDoc(l)) ? 'pur' : /الوكلاء|الموزعين|تخفيض|خصم مسموح|خصومات/.test(bn) ? 'com' : big && rvS[big.a] ? 'cust' : 'pay';
          items.push({ l: l, cp: cp, pid: pa || '-', ty: ty });
        }); });
        if (k.length === 2) {
          var cols = [C('name', 'النوع / الحساب المقابل (المجموعة)', 'long'), C('n', 'عدد الحركات', 'int'), C('v', 'المبلغ', 'money')];
          var rows = [{ name: '◂ كل الحركات في جدول واحد (للتصدير إلى Excel)', n: items.length, v: '', _dr: 'brx:' + k[1] + ':*', _b: true }], tot = 0, sm = [];
          ['pay', 'com', 'cust', 'pur'].forEach(function (t) {
            var its = items.filter(function (it) { return it.ty === t; }); if (!its.length) return;
            var tv = sum(its, function (it) { return it.l.cr; }); tot += tv; sm.push(TYS[t] + ' ' + fm(tv));
            rows.push({ name: TYN[t], n: its.length, v: tv, _dr: 'brx:' + k[1] + ':t' + t, _b: true });
            var gg = {}; its.forEach(function (it) { var g = gg[it.pid] || (gg[it.pid] = { v: 0, n: 0 }); g.v += it.l.cr; g.n++; });
            Object.keys(gg).map(function (pid) { return { name: '    ' + (pid === '-' ? 'بلا حساب مقابل' : accName(pid) + ' (' + (acc(pid) || {}).code + ')'), n: gg[pid].n, v: gg[pid].v, _dr: 'brx:' + k[1] + ':g' + t + ':' + pid }; }).sort(function (a, b) { return b.v - a.v; }).forEach(function (r) { rows.push(r); });
          });
          return { title: 'تسويات ' + BX.n + ' غير النقدية', how: ['كل مبلغ دائن على حساب ' + BX.n + ' خفّض دينه دون أن تدخل نقدية للإدارة. مرتجعات المبيع مستبعدة لأنها ليست سداداً. ولا شيء منها يُحسب تحصيلاً.', 'مقسّمة إلى أنواع: <b>' + esc(sm.join(' · ')) + '</b>.', 'النوع يُحدَّد من الحساب المقابل الأكبر في القيد: حسابات عمولات أو تخفيضات الوكلاء والموزعين ← عمولات؛ حساب عميل ← تحويل مديونية؛ فاتورة شراء ← مقاصة؛ والباقي دفع عن الإدارة. اضغط على أي سطر لرؤية حركاته.', '<b>المجموع ' + fm(tot) + '</b> من ' + fk(items.length) + ' حركة.'], cols: cols, rows: rows, total: { name: 'الإجمالي', n: items.length, v: tot } };
        }
        var k2 = k.slice(2).join(':'), tyF = /^t/.test(k2) ? k2.slice(1) : /^g/.test(k2) ? k2.slice(1, k2.indexOf(':')) : '', pidF = /^g/.test(k2) ? k2.slice(k2.indexOf(':') + 1) : /^t/.test(k2) || k2 === '*' ? null : k2;
        var sel = items.filter(function (it) { return (!tyF || it.ty === tyF) && (pidF === null || it.pid === pidF); });
        var rows2 = drSort(sel.map(function (it) { var l = it.l; return { d: l.d, doc: drDoc(l), grp: it.pid === '-' ? 'بلا حساب مقابل' : accName(it.pid) + ' (' + (acc(it.pid) || {}).code + ')', acc: it.cp.map(function (x) { return drAcc(x.a); }).join(' + '), ed: l.ld || l.ed || '', ty: TYS[it.ty], v: l.cr, user: l.u ? userName(l.u) : '', _acc: it.cp.length ? it.cp[0].a : '' }; }));
        var cols2 = [C('d', 'التاريخ'), C('doc', 'السند')].concat(!tyF ? [C('ty', 'النوع')] : [], pidF === null ? [C('grp', 'المجموعة')] : [], [C('acc', 'الحساب المقابل', 'long'), C('ed', 'البيان', 'long'), C('v', 'المبلغ', 'money'), C('user', 'المستخدم')]);
        return { title: 'تسويات ' + BX.n + ': ' + (k2 === '*' ? 'كل الحركات' : (tyF ? TYS[tyF] : '') + (pidF === null ? '' : (tyF ? ' · ' : '') + (pidF === '-' ? 'بلا حساب مقابل' : accName(pidF)))), how: ['الحركات الدائنة على حساب ' + BX.n + ' مقابل هذه المجموعة. اضغط على أي حركة لفتح كشف حسابها.'], cols: cols2, rows: rows2, total: { d: 'الإجمالي', doc: '', v: sum(rows2, 'v') } };
      }
      if (k[0] === 'pos') {
        if (k[1] === 'cust') return custTable(recvIds(), 'مديونية العملاء: لكل حساب', ['رقم الاستلام ' + fm(tk.cust) + ' ثابت من كشف الاستلام الموقّع (' + fm(sum(TK_DEBT, 1)) + ' مدين − ' + fm(sum(TK_DEBT, 2)) + ' تحصيلات).', 'الدفاتر لحظة الاستلام ' + fm(o.custTk) + ' (القيود الافتتاحية وكل ما قبل ' + tk.d + '، قبل فواتير التوزيع في نفس اليوم؛ وبعدها ' + fm(o.custTkEnd) + ')، ونهاية الفترة ' + fm(o.custClose) + ': مجموع أرصدة كل حسابات العملاء في الدليل' + (bi.length ? '، ومنها حسابات الفروع' : '') + '.']);
        if (k[1] === 'oth') return custTable(recvIds().filter(function (x) { return !bset[x]; }), 'مديونية العملاء الآخرين (بلا الفروع)', ['كل حسابات العملاء ما عدا حسابات الفروع: ' + esc(o.brs.map(function (b) { return b.n + ' (' + b.codes.join('، ') + ')'; }).join(' · ')) + '.']);
        if (/^br\d+$/.test(k[1])) {
          var B = o.brs[+k[1].slice(2)], rows = drLines(B.ids, p.from, p.to), run = B.open;
          var bxIdx = k[1].slice(2);
          rows.forEach(function (r) { run += (Number(r.inn) || 0) - (Number(r.out) || 0); r.bal = run; });
          var cols = DRC.mv(false).concat([C('bal', 'الرصيد', 'money')]);
          rows.unshift({ d: '', doc: '', acc: '◂ تسويات الفرع غير النقدية (اضغط)', ed: 'ما خفّض دين الفرع دون نقدية، مقسّماً: دفع عن الإدارة · عمولات وتخفيضات · تحويل لعميل آخر · مقاصة مشتريات', _dr: 'brx:' + bxIdx, _b: true });
          return { title: B.n + ' كعميل', how: ['حركات ' + (B.ids.length > 1 ? 'حسابات ' + esc(B.ids.map(drAcc).join(' + ')) + ' مدموجة كعميل واحد' : 'حساب ' + esc(drAcc(B.ids[0]))) + ' في دفاتر الإدارة: المدين مبيعات للفرع، والدائن ما سدّده الفرع للإدارة أو عنها.', 'الرصيد أول الفترة ' + fm(B.open) + ' ← نهاية الفترة ' + fm(B.close) + '. المبيعات للفرع من الفواتير ' + fm(B.sales) + '، والتحصيل منه ' + fm(B.coll) + '.'], cols: cols, rows: rows, total: Object.assign(drTot(rows, cols), { bal: B.close }) };
        }
        if (k[1] === 'stockacc') {
          var sid = evStockIds(), rs2 = sid.map(function (id) { return { code: (acc(id) || {}).code, name: accName(id), tk: balance([id], null, tk.d).close, close: balance([id], null, p.to).close, _acc: id }; }).filter(function (r) { return Math.abs(r.tk) + Math.abs(r.close) > 0.0005; });
          var cs2 = [C('code', 'الرمز'), C('name', 'الحساب', 'long'), C('tk', 'في تاريخ الاستلام', 'money'), C('close', 'نهاية الفترة', 'money')];
          return { title: 'حسابات المخزون في الدفاتر', how: ['أرصدة حسابات المخزون في دليل الحسابات (كل حساب نهائي في الأصول اسمه أو اسم أصله فيه «مخزون» أو «المستودعات» أو «بضاعة»).', 'في تاريخ الاستلام ' + fm(o.stockTkBook) + '، ومن حركة الأصناف ' + fm(o.stockTkMv) + '، والفرق ' + fm(o.stockTkBook - o.stockTkMv) + '.'], cols: cs2, rows: rs2, total: Object.assign(sumRow(rs2, cs2), { code: '', name: 'الإجمالي' }) };
        }
        if (k[1] === 'stocktk' || k[1] === 'stocknow') {
          var dd = k[1] === 'stocktk' ? tk.d : p.to, sb = stockAt(dd), per = {}, nz = 0, ng = 0, firstD = '';
          F.D.moves.forEach(function (mv) { if (!firstD || mv.d < firstD) firstD = mv.d; });
          Object.keys(sb).forEach(function (kk) { var it = kk.split('|')[1], q0 = sb[kk]; if (Math.abs(q0) < 1e-9) return; var r = per[it] || (per[it] = { q: 0, qb: 0 }); r.qb += q0; r.q += q0 / ((T().item[it] || {}).f || 1); });
          var rows = Object.keys(per).map(function (it) { var c = costAt(it, dd), f0 = (T().item[it] || {}).f || 1, r = per[it]; if (!c) nz++; if (r.qb < 0) ng++; return { code: (T().item[it] || {}).code || '', name: itemName(it), q: r.q, c: c * f0, v: r.qb * c, flag: !c ? 'بلا تكلفة' : r.qb < 0 ? 'كمية سالبة' : '' }; })
            .sort(function (a, b) { return Math.abs(b.v) - Math.abs(a.v); });
          var cols = [C('code', 'رمز الصنف'), C('name', 'الصنف', 'long'), C('q', 'الكمية', 'qty'), C('c', 'متوسط التكلفة', 'money'), C('v', 'القيمة', 'money'), C('flag', 'ملاحظة')];
          return { title: 'المخزون من حركة الأصناف في ' + dd, how: ['الكمية = كل حركات الصنف في فواتير سراج حتى نهاية ' + dd + ': بضاعة أول المدة والمشتريات ومرتجعات المبيع (+)، والمبيعات ومرتجعات الشراء والصرف (−)، والتحويل بين المخازن. أول حركة مخزون في البيانات بتاريخ ' + firstD + '.', 'القيمة = الكمية × متوسط التكلفة المرجّح للصنف في ذلك التاريخ (من أسعار بضاعة أول المدة والمشتريات).', 'المجموع ' + fm(sum(rows, 'v')) + ' من ' + fk(rows.length) + ' صنف' + (nz ? ' · ' + fk(nz) + ' صنف بلا تكلفة (قيمته صفر)' : '') + (ng ? ' · ' + fk(ng) + ' صنف بكمية سالبة (يخفض المجموع)' : '') + '.'], cols: cols, rows: rows, total: { code: '', name: 'الإجمالي', v: sum(rows, 'v') } };
        }
        if (k[1] === 'stock') {
          var rs = evMonths(p.from, p.to).map(function (m) { var r = evClip(m, p.from, p.to), s = salesStats(r[0], r[1]); return { m: monthLabel(m), purch: s.purch - s.pret, cost: s.cost, end: stockTotals(r[1]).val }; });
          var cs = [C('m', 'الشهر'), C('purch', 'صافي المشتريات (فواتير)', 'money'), C('cost', 'تكلفة المبيعات', 'money'), C('end', 'المخزون آخر الشهر (حركة الأصناف)', 'money')];
          if (o.stockTkBook !== null) rs.unshift({ m: 'في الدفاتر (حسابات المخزون) في ' + tk.d + ' — اضغط للحسابات', end: o.stockTkBook, _dr: 'pos:stockacc', _b: true });
          rs.unshift({ m: 'من حركة الأصناف في ' + tk.d + ' — اضغط للأصناف', end: o.stockTkMv, _dr: 'pos:stocktk', _b: true });
          rs.unshift({ m: 'كشف الاستلام بعد إعادة التقييم (' + fk(TK_STOCK.q) + ' وحدة) — بالسعر السابق ' + fm(TK_STOCK.old) + ' + إعادة تقييم ' + fm(TK_STOCK.reval), end: tk.stock, _b: true }, { m: 'بضاعة أول المدة في سراج لحظة الاستلام (' + fk(o.sbr.openQ) + ' وحدة)', end: o.sbr.open, _b: true }, { m: 'فرق الكشف عن سراج (كميات وأسعار)', end: o.sbr.open - tk.stock }, { m: 'من هذا المخزون وُزِّع للفروع والعملاء في ' + tk.d + ' بالتكلفة (نشاط الفترة)', end: -o.sbr.soldCost }, { m: '= رصيد الدفاتر آخر يوم ' + tk.d, end: o.sbr.open - o.sbr.soldCost });
          rs.push({ m: 'نهاية الفترة (اضغط للأصناف)', end: o.stockClose, _dr: 'pos:stocknow', _b: true });
          var tt = sumRow(rs.filter(function (r) { return r.purch !== undefined; }), cs); tt.m = 'الإجمالي'; tt.end = o.stockClose;
          return { title: 'المخزون: كيف تغيّر', how: ['رقم الاستلام ' + fm(tk.stock) + ' من كشف المخزون الموقّع بعد إعادة التقييم. الفرق عن الدفاتر: الكشف ← بضاعة أول المدة في سراج (فرق كميات وأسعار) ← يُطرح ما بيع للفروع والموزعين حتى نهاية يوم الاستلام. في تاريخ الاستلام: الدفاتر ' + (o.stockTkBook !== null ? fm(o.stockTkBook) : '—') + ' ومن حركة الأصناف ' + fm(o.stockTkMv) + (o.stockTkBook !== null ? ' (الفرق ' + fm(o.stockTkBook - o.stockTkMv) + ': من طريقة التقييم — الدفاتر بقيمة كل قيد، وحركة الأصناف بمتوسط التكلفة المرجّح × الكمية)' : '') + '. عمود «الدفاتر عند الاستلام» في التقرير يأخذ رقم الدفاتر.', 'المخزون الآن = ' + (o.stockBook !== null ? 'رصيد حسابات المخزون في الدليل ' + fm(o.stockBook) + ' (ومن حركة الأصناف بالتكلفة ' + fm(o.stockClose) + ')' : 'قيمة الأصناف بالتكلفة من حركتها ' + fm(o.stockClose)) + '.', 'كل شهر: المخزون يزيد بالمشتريات وينقص بتكلفة البضاعة المباعة (ومنها ما بيع لفرع طرابلس).'], cols: cs, rows: rs, total: tt };
        }
        if (k[1] === 'cash') return cfCashDrill(p, 'close');
        if (k[1] === 'zahra') return R.zahra_position.drill(p, 'z:close');
        if (k[1] === 'supp') { var zz = {}; zahraIds().forEach(function (x) { zz[x] = 1; }); var b = drBal(payIds().filter(function (x) { return !zz[x]; }), p.from, p.to, -1); return { title: 'المستحق للموردين الآخرين', how: ['أرصدة حسابات الموردين في الدليل ما عدا حسابي الزهراء. الموجب مستحق للمورد.'], cols: b.cols, rows: b.rows, total: b.total }; }
      }
      if (k[0] === 'act') {
        var a = k[1];
        if (a === 'sales') return drSalesMonths(p, null, 'صافي المبيعات شهرياً', ['من فواتير المبيع ومرتجعاته في سراج: الصافي = المبيعات − المرتجعات.' + (o.brOn ? ' تشمل المبيعات للفروع ' + fm(o.brSales) + '.' : '')]);
        if (a === 'profit') return drSalesMonths(p, null, 'مجمل الربح وهامشه', ['مجمل الربح = صافي المبيعات − تكلفة البضاعة المباعة (تكلفة كل صنف وقت بيعه من سراج).', 'الهامش = مجمل الربح ÷ صافي المبيعات.']);
        if (a === 'np') return R.cf_indirect.drill(p, 'np');
        if (a === 'collrec') return collReconDrill(p);
        if (a === 'coll') {
          var mk = function (src, brc) { return collLines(p.from, p.to).map(function (x) { return { d: x.d, doc: drDoc(x), src: src, box: drAcc(x.acc), kind: x.kind, cust: x.cmain ? drAcc(brDisp(x.cmain)) + (x.cust.length > 1 ? ' +' + (x.cust.length - 1) : '') : '', ed: x.ed, v: x.amt, _acc: src === o.collParts[0].n ? (x.cmain || '') : '', _br: brc, _ba: x.acc, _cu: x.cust, _e: x.e }; }); };
          var CLr = mk(o.collParts[0].n, F.D.br === undefined ? '' : F.D.br); o.collParts.slice(1).forEach(function (pt) { CLr = CLr.concat(withBr(pt.code, function () { return mk(pt.n, pt.code); })); });
          var rc = drSort(CLr);
          var cc = [C('d', 'التاريخ'), C('doc', 'السند')].concat(o.collParts.length > 1 ? [C('src', 'الجهة')] : [], [C('box', 'الصندوق / البنك', 'long'), C('kind', 'النوع'), C('cust', 'العميل', 'long'), C('ed', 'البيان', 'long'), C('v', 'المبلغ', 'money')]);
          return { title: 'التحصيل (بقاعدة المنظومة)', how: ['نفس قاعدة «التحصيل» في لوحة المؤشرات وتقارير التحصيل: لكل سند الأقل بين المدين على «الصناديق والبنوك» المعرّفة في الإعدادات والدائن على حسابات العملاء وحسابات التحصيل الإضافية، بعد قواعد الاستبعاد.', '<b>المجموع ' + fm(o.coll) + '</b>' + (o.collParts.length > 1 ? ' = ' + o.collParts.map(function (x) { return x.n + ' ' + fm(x.v); }).join(' + ') + ' (على «الإدارة العامة» يُضاف تحصيل الفروع من عملائها لأنها تورّده للإدارة)' : '') + (Math.abs(o.collCash - o.coll) > 1 ? ' · وما دخل كل الحسابات النقدية من العملاء والفروع (كما في قائمة التدفقات النقدية): ' + fm(o.collCash) : '')], cols: cc, rows: rc, total: { d: 'الإجمالي', doc: '', v: sum(rc, 'v') } };
        }
        if (/^br\d+$/.test(a)) return R.eval_overview.drill(p, 'pos:' + a);
        if (a === 'oth') { var x = {}; bi.forEach(function (i) { x[i] = 1; }); return drTopCust(p, null, x, 'المبيعات للعملاء الآخرين', ['صافي المبيعات لكل عميل من الفواتير، بعد استبعاد الفروع.']); }
        var cogsD = ss.cost / o.days, dso = ss.net > 0 ? o.custClose / (ss.net / o.days) : 0;
        var F2 = function (title, how, items) { return { title: title, how: how, cols: [C('n', 'العنصر', 'long'), C('v', 'القيمة')], rows: items.map(function (i) { return { n: i[0], v: i[1] }; }) }; };
        if (a === 'eff') return F2('كفاءة التحصيل', ['كفاءة التحصيل = التحصيل ÷ (صافي التحصيل + مديونية العملاء الآن). تقيس كم حُصّل من كل ما كان على العملاء خلال الفترة.'], [['التحصيل', fm(nc)], ['مديونية العملاء نهاية الفترة', fm(o.custClose)], ['الكفاءة', pct(nc, nc + o.custClose).toFixed(1) + '%']]);
        if (a === 'dso') return F2('متوسط فترة التحصيل', ['متوسط فترة التحصيل = مديونية العملاء الآن ÷ متوسط المبيعات اليومية. كم يوماً من المبيعات ما زال غير محصّل.'], [['مديونية العملاء نهاية الفترة', fm(o.custClose)], ['صافي المبيعات', fm(ss.net)], ['عدد أيام الفترة', fk(o.days)], ['متوسط المبيعات اليومية', fm(ss.net / o.days)], ['متوسط فترة التحصيل', Math.round(dso) + ' يوم']]);
        if (a === 'stock') return F2('تغطية المخزون', ['تغطية المخزون = المخزون الآن ÷ متوسط تكلفة المبيعات اليومية. كم يوماً يكفي المخزون بمعدل البيع الحالي.'], [['المخزون الآن', fm(stockNow)], ['تكلفة المبيعات في الفترة', fm(ss.cost)], ['عدد أيام الفترة', fk(o.days)], ['متوسط التكلفة اليومية', fm(cogsD)], ['التغطية', cogsD > 0 ? Math.round(stockNow / cogsD) + ' يوم' : '—']]);
        if (a === 'z') return R.zahra_position.drill(p, 'z:pay');
        if (a === 'cf') return R.cf_direct.drill(p, 'net');
      }
      if (k[0] === 'em') {
        var m = (o.months.filter(function (x) { return x.m === k[1]; })[0]) || {};
        var r1 = [['صافي المبيعات', m.sales, 'فواتير المبيع − المرتجعات في الشهر'], ['منها للفروع', o.brOn ? m.brSales : null, 'فواتير على حسابات الفروع'], ['مجمل الربح', m.profit, 'صافي المبيعات − تكلفة البضاعة المباعة'], ['صافي الربح', m.np, 'الموارد − الاستخدامات في دليل الحسابات'],
          ['التحصيل', m.coll, 'بقاعدة المنظومة: كما في لوحة المؤشرات لنفس الشهر'], ['مديونية العملاء آخر الشهر', m.cust, 'مجموع أرصدة حسابات العملاء في آخر يوم من الشهر'], ['مشتريات الزهراء', m.zPurch, 'فواتير الشراء على حسابي الزهراء'], ['مدفوعات الزهراء', m.zPay, 'كما في «مدفوعات حساب مورد»'],
          ['صافي التدفق النقدي', m.cashNet, 'داخل − خارج من حسابات النقدية'], ['النقدية آخر الشهر', m.cashClose, 'رصيد حسابات النقدية في آخر يوم من الشهر']].filter(function (x) { return x[1] !== null && x[1] !== undefined; });
        return { title: 'الأداء في ' + monthLabel(k[1]), how: ['لكل رقم في الشهر مصدره وطريقة احتسابه. للتفصيل افتح التقرير المختص (التدفقات النقدية أو موقف الزهراء) على نفس الشهر.'], cols: [C('n', 'المؤشر'), C('v', 'القيمة', 'money'), C('h', 'كيف احتُسب', 'long')], rows: r1.map(function (x) { return { n: x[0], v: x[1], h: x[2] }; }) };
      }
      return null;
    };
    R.recon_items.drill = function (p, key) {
      if (/^r[kb]:/.test(key)) {
        var byK = key.slice(0, 2) === 'rk', val = key.slice(3), L = rcIn(p.from, p.to).filter(function (x) { return byK ? x.k === val : (x.bank || 'بدون مصرف') === val; });
        var rows = L.sort(function (a, b) { return a.d < b.d ? -1 : 1; }).map(function (x) { return { d: x.d, kind: rcKind(x.k)[1].replace(/ \(.*\)/, ''), bank: x.bank || '', note: x.note || '', v: Number(x.v) }; });
        return { title: byK ? rcKind(val)[1] : 'بنود ' + val, how: ['من الإعدادات ← تقييم النشاط والتسويات.', '<b>المجموع ' + fm(sum(rows, 'v')) + '</b> من ' + rows.length + ' بند.'], cols: [C('d', 'التاريخ'), C('kind', 'البند'), C('bank', 'المصرف'), C('note', 'البيان', 'long'), C('v', 'المبلغ', 'money')], rows: rows, total: { d: 'الإجمالي', v: sum(rows, 'v') } };
      }
      var x = key.slice(3).split('|'), k = rcKind(x[1]);
      var eff = { coll: 'يزيد النقدية ويخفض مديونية العملاء عند قيده', zahra: 'يخفض النقدية ويخفض المستحق للزهراء عند قيده', exp: 'يخفض النقدية ويخفض الربح عند قيده', oin: 'يزيد النقدية', oout: 'يخفض النقدية', zbr: 'لا يمس النقدية: يخفض دين الفرع للإدارة والمستحق للزهراء عند قيده' }[x[1]];
      return { title: k[1], how: ['بند من مذكرات التسوية المصرفية أُدخل يدوياً في الإعدادات ← تقييم النشاط والتسويات بتاريخ ' + x[0] + ' وبمبلغ ' + fm(x[2]) + '.', 'أثره: ' + eff + '. لا يغيّر الدفاتر، ويظهر في التقارير كأثر «بعد التسوية».', 'يُحذف أو يُعدَّل من نفس صفحة الإعدادات بعد قيده في سراج.'] };
    };

    /* --- مطابقة صافي التحصيل في تقييم النشاط مع «التحصيل» في لوحة المؤشرات، قيداً قيداً مع السبب --- */
    function collRecon(from, to) {
      var key = 'crec:' + from + to;
      if (F.cache[key]) return F.cache[key];
      var bx = boxIds(), bset = {}, rset = collRset(null), ex = collExcl(), rv = {}, cs = {}, out = [], brs0 = {};
      brIds().forEach(function (x) { brs0[x] = 1; });
      bx.forEach(function (x) { bset[x] = 1; }); recvIds().forEach(function (x) { rv[x] = 1; }); cashIds().forEach(function (x) { cs[x] = 1; });
      var evE = {}, evB = {}; cfItems(from, to).forEach(function (o) { if (!(o.v > 0)) return; if (o.k === 'cust') evE[o.e] = (evE[o.e] || 0) + o.v; else if (isCustK(o.k)) evB[o.e] = (evB[o.e] || 0) + o.v; });
      var seen = {};
      entriesIn(from, to).forEach(function (l0) {
        if (seen[l0.e]) return; seen[l0.e] = 1;
        var ls = F.D.byEntry[l0.e], dB = 0, cR = 0, sk0 = collExSkip(ex, ls, l0.bt), sk = sk0, extra = {}, nonBox = {}, brBox = {}, brCr = 0;
        if (sk && !Object.keys(sk).filter(function (x) { return !brs0[x]; }).length) sk = null;
        ls.forEach(function (l) {
          if (sk0 && sk0[l.a]) return;
          if (bx.length ? bset[l.a] : (l0.k === 'r' && l.dr)) dB += l.dr;
          if (l.cr && rOk(rset[l.a], l0.bt) && !brs0[l.a]) { cR += l.cr; if (!rv[l.a]) extra[l.a] = 1; }
          if (l.dr > 0.0005 && cs[l.a] && !bset[l.a]) nonBox[l.a] = 1;
          if (bset[l.a] && !cs[l.a] && l.dr > 0.0005) brBox[l.a] = 1;
          if (l.cr > 0.0005 && brs0[l.a]) brCr += l.cr;
        });
        var dash = Math.max(0, Math.min(dB, cR)), ev = evE[l0.e] || 0;
        if (evB[l0.e]) out.push({ e: l0.e, d: l0.d, doc: drDoc(l0), ed: l0.ed || l0.ld || '', dash: 0, ev: evB[l0.e], diff: evB[l0.e], why: 'تحصيل من فرع كعميل للإدارة: اللوحة لا تحسبه لأن حساب الفرع معرّف كبنك أو مستبعد في الإعدادات' });
        if (Math.abs(dash - ev) < 0.005) return;
        var why = [];
        if (l0.bt === '11' && dash > ev) why.push('قيد افتتاحي: اللوحة تحسبه تحصيلاً، وتقييم النشاط يعدّه رصيد بداية');
        if (Object.keys(extra).length && dash > ev) why.push('اللوحة تحسب حساب تحصيل إضافي من الإعدادات: ' + Object.keys(extra).map(accName).join('، '));
        if (Object.keys(nonBox).length && ev > dash) why.push('دخل حساباً نقدياً غير معرّف في «الصناديق والبنوك»: ' + Object.keys(nonBox).map(accName).join('، '));
        if (Object.keys(brBox).length) why.push('حساب عميل أو فرع معرّف كبنك في الإعدادات: ' + Object.keys(brBox).map(accName).join('، '));
        if (sk) why.push('مستبعد في اللوحة بقاعدة من الإعدادات');
        if (!why.length) why.push(dash < ev ? 'اللوحة تأخذ الأقل بين المدين على الصناديق والدائن على العملاء' : 'فرق في توزيع القيد');
        out.push({ e: l0.e, d: l0.d, doc: drDoc(l0), ed: l0.ed || l0.ld || '', dash: dash, ev: ev, diff: ev - dash, why: why.join(' · ') });
      });
      return (F.cache[key] = out);
    }
    function collReconDrill(p) {
      var L = collRecon(p.from, p.to), g = {};
      L.forEach(function (x) { var k = x.why.split(':')[0]; g[k] = (g[k] || 0) + x.diff; });
      var rows = drSort(L.map(function (x) { return { d: x.d, doc: x.doc, ed: x.ed, dash: x.dash, ev: x.ev, diff: x.diff, why: x.why }; }));
      var cols = [C('d', 'التاريخ'), C('doc', 'السند'), C('ed', 'البيان', 'long'), C('dash', 'في لوحة المؤشرات', 'money'), C('ev', 'في تقييم النشاط', 'money'), C('diff', 'الفرق', 'money'), C('why', 'السبب', 'long')];
      return { title: 'مطابقة التحصيل مع لوحة المؤشرات', how: ['القيود التي يختلف فيها التحصيل بين اللوحة وتقييم النشاط. اللوحة: الأقل بين المدين على «الصناديق والبنوك» المعرّفة والدائن على العملاء وحسابات التحصيل الإضافية. تقييم النشاط: كل ما دخل أي حساب نقدي (صناديق ومصارف وحوالات) من حسابات العملاء والفروع.'].concat(Object.keys(g).map(function (k) { return '<b>' + esc(k) + '</b>: ' + fm(g[k]); })).concat(['<b>صافي الفرق (تقييم النشاط − اللوحة): ' + fm(sum(L, 'diff')) + '</b> في ' + fk(L.length) + ' قيد.']), cols: cols, rows: rows, total: { d: 'الإجمالي', doc: '', dash: sum(L, 'dash'), ev: sum(L, 'ev'), diff: sum(L, 'diff') } };
    }
