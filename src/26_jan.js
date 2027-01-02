    /* ================= يناير 2026 من Odoo — لتقارير «تقييم النشاط» في عرض الإدارة العامة فقط =================
     * سراج يبدأ بأرصدة افتتاحية في 31/01/2026 (وفيه قيود بذلك التاريخ). طبقة Odoo تضيف ما ليس في سراج:
     *   1) أرصدة 31/12/2025  2) فواتير يناير ومشترياته ومرتجعاته وتحصيلاته  3) إقفال الطبقة في 31/01 لتحل محلها افتتاحيات سراج.
     * فأرصدة 31/01 وما بعدها تبقى كما في سراج تماماً. البيانات محفوظة في الخادم («__evjan») لا في ملفات الموقع. */
    var JAN_FROM = '2026-01-01', JAN_END = '2026-01-31', JAN_X = '990000000000000001';
    /* تفصيل التحصيلات كبير، فيُحفظ أجزاءً («__evjc1»…) بعدد d.cp ومجموع d.ct: { D: قاموس النصوص، R: [المبلغ، في مصارف سراج؟، نقدي؟، اليوم، نوع السند، رقمه، العميل، الوجهة، المرجع] }.
     * إن نقص جزء أو اختلف المجموع يُستعمل d.coll (مبالغ Odoo المجملة). */
    var JAN_MEMO = null, JAN_LIVE = null;
    function janData(raw) {
      var d = janStored(); if (raw || !d || !odHas()) return d; var o = odSt().y[2026]; if (!o) return d; var M = (F.sysRec || {}).__odmap;
      if (JAN_LIVE && JAN_LIVE.d === d && JAN_LIVE.o === o && JAN_LIVE.M === M) return JAN_LIVE.r;
      var x = null; try { x = janFromOd(d, o, odMap().m); } catch (e) { if (window.console) console.error(e); } JAN_LIVE = { d: d, o: o, M: M, r: x && x.d ? x.d : d }; return JAN_LIVE.r;
    }
    function janStored() {
      var S0 = F.sysRec, r = S0 && S0.__evjan, d = r && r.def; if (!d || d.v !== 1) return null;
      if (!d.cp) return d;
      if (JAN_MEMO && JAN_MEMO.s === S0 && JAN_MEMO.d === d) return JAN_MEMO.o;
      var L = [], ok = true, z = '16010190001', i, x;   // كلها من عملاء فرع طرابلس (الكريمية وتاجوراء)
      for (i = 1; i <= d.cp; i++) { x = (S0['__evjc' + i] || {}).def; if (!x || !x.R) { ok = false; break; } x.R.forEach(function (q) { L.push([q[0], z, q[1], [x.D[q[6]], x.D[q[7]] + (q[1] && x.D[q[7]] && !/ركان/.test(x.D[q[7]]) ? ' ركان' : ''), q[8]].filter(Boolean).join(' · '), q[2] ? 'cash' : 'bank', ('0' + q[3]).slice(-2), x.D[q[4]] + q[5]]); }); }
      if (ok && Math.abs(sum(L, function (q) { return q[0]; }) - d.ct) > 0.005) ok = false;
      if (!ok && window.console) console.warn('تفصيل تحصيلات يناير غير مكتمل، استُعملت المبالغ المجملة');
      JAN_MEMO = { s: S0, d: d, o: ok ? Object.assign({}, d, { coll: L, collO: d.coll }) : d }; return JAN_MEMO.o;
    }
    CF_CLS.janx = ['op', 'تحصيلات يناير بلا تفصيل في Odoo', 'نقدية وبطاقات وتحويلات الزهراء وتاجوراء: سُجّلت في Odoo بمبلغ واحد، فتُحسب تحصيلاً ثم يُخرج منها هنا ما لم تُعرف وجهته (بعد الدفعات النقدية للزهراء)'];
    CF_ORDER.splice(CF_ORDER.indexOf('custr') + 1, 0, 'janx');
    IND_LBL.janx = 'تحصيلات يناير بلا تفصيل في Odoo';
    function janLayer(T) {
      var J = janData(); if (!J) return;
      var by = {}, n = 0, bal = {}, r3 = function (x) { return Math.round(x * 1000) / 1000; };
      Object.keys(T.acc).forEach(function (id) { var a = T.acc[id]; if (!(a.br || '')) by[String(a.code)] = id; });
      var eq = by['2102'], need = function (c) { if (!by[c]) throw new Error('حساب ' + c + ' غير موجود في دليل سراج (بيانات يناير من Odoo)'); return by[c]; };
      need('2102');
      T.acc[JAN_X] = { id: JAN_X, br: '', code: '2199001', name: 'تحصيلات يناير بلا تفصيل في Odoo', parent: T.acc[eq].parent, lvl: T.acc[eq].lvl, fin: T.acc[eq].fin };
      T.it.ojc = { id: 'ojc', name: 'تحصيل (Odoo)' }; T.it.ojd = { id: 'ojd', name: 'قيد (Odoo)' }; T.it.ojp = { id: 'ojp', name: 'دفعة (الميزان)' };
      T.item.oj = { id: 'oj', name: 'مبيعات يناير من Odoo (غير مفصّلة بالأصناف)', unit: '' };
      var id = function () { return '99000000000001' + String(1000 + (++n)); };
      // lines: [حساب، مدين، دائن] — bal يجمع أرصدة الميزانية لتُقفل في 31/01
      var post = function (d, bt, no, ed, lines, src, rv) {
        var e = id();
        lines.forEach(function (x, i) { T.jl.push({ br: '', id: id(), e: e, dt: d + ' 00:00:00', bt: bt, no: no, ed: ed, ld: ed, a: x[0], dr: r3(x[1] || 0), cr: r3(x[2] || 0), so: i, src: src || '', u: '', oj: 1, rv: rv ? 1 : 0 }); bal[x[0]] = (bal[x[0]] || 0) + (x[1] || 0) - (x[2] || 0); });
      };
      var inv = function (c, d, no, a, net, cost, note) {
        var v = id(); T.inv[v] = { br: '', id: v, t: '', c: c, no: no, dt: d + ' 00:00:00', cu: '', acc: a, st: '', net: net, items: net, qty: 0, pt: 2, u: '', note: note, oj: 1 };
        T.invl.push({ br: '', id: id(), inv: v, item: 'oj', q: 0, qb: 0, un: '', p: 0, tot: net, cost: cost, st: '', ts: '' }); return v;
      };
      var st = need('112005'), z = need('2610040001');
      // 1) الأرصدة في 31/12/2025
      J.open.forEach(function (o) { var a = need(o[0]), v = o[1]; post('2025-12-31', '11', '', 'رصيد 31/12/2025 من ' + (o[2] || 'Odoo'), v > 0 ? [[a, v, 0], [eq, 0, v]] : [[a, 0, -v], [eq, -v, 0]]); });
      // 2) المبيعات ومرتجعاتها: [رقم Odoo، التاريخ، المرجع، رمز العميل، المبلغ، التكلفة] (السالب = مرتجع)
      J.sales.forEach(function (x) {
        var d = '2026-01-' + x[1], a = need(x[3]), ret = x[4] < 0, v = Math.abs(x[4]), c = Math.abs(x[5]), ed = x[2] + ' · Odoo ' + x[0], i = inv(ret ? SRET : SALE, d, x[0], a, v, c, ed);
        post(d, ret ? '3' : '2', x[0], ed, ret ? [[need('41102'), v, 0], [a, 0, v], [st, c, 0], [need('41104'), 0, c]] : [[a, v, 0], [need('41101'), 0, v], [need('41104'), c, 0], [st, 0, c]], i);
      });
      // المشتريات من الزهراء ومرتجعاتها: [رقم Odoo، التاريخ، رقم الفاتورة، المبلغ]
      J.purch.forEach(function (x) {
        var d = '2026-01-' + x[1], ret = x[3] < 0, v = Math.abs(x[3]), ed = 'فاتورة ' + x[2] + ' · Odoo ' + x[0], i = inv(ret ? PRET : PUR, d, x[0], z, v, 0, ed);
        post(d, ret ? '4' : '9', x[0], ed, ret ? [[z, v, 0], [st, 0, v]] : [[st, v, 0], [z, 0, v]], i);
      });
      // التحصيلات: [المبلغ، الرمز، مفصّل في المصارف؟، البيان]. الموجودة في المصارف قيّدها سراج مقابل رأس المال، فيُنقل المقابل إلى العميل
      var bk = need('180200010001');
      // المفصّلة تزيد: [4] الطريقة cash أو bank، [5] اليوم، [6] رقم السند
      var cshC = ((J.zpay || []).filter(function (x) { return x[5]; })[0] || [])[2] || '1801001';
      J.coll.forEach(function (x, i) {
        var d = x[5] ? '2026-01-' + x[5] : JAN_END, no = x[6] || 'Odoo ' + (i + 1), ca = x[4] === 'cash' ? need(cshC) : bk;
        post(d, 'ojc', no, x[3], [[ca, x[0], 0], [need(x[1]), 0, x[0]]]);
        post(d, 'ojd', no, x[2] ? 'مقابل ما سجّله سراج في المصارف على رأس المال' : x[3], [[x[2] ? eq : JAN_X, x[0], 0], [ca, 0, x[0]]]);
      });
      // قيود أخرى: [مدين، دائن، المبلغ، البيان]
      (J.other || []).forEach(function (x) { post(JAN_END, 'ojd', 'Odoo', x[3], [[need(x[0]), x[2], 0], [need(x[1]), 0, x[2]]]); });
      // حساب الزهراء من كشف الميزان — zrev: تقييم المخزون [اليوم، المبلغ، رقم القيد، البيان]؛ لا يمس المخزون لأن رصيده في Odoo بالسعر الجديد
      (J.zrev || []).forEach(function (x) { post('2026-01-' + x[0], '11', x[2], x[3], [[eq, x[1], 0], [z, 0, x[1]]], '', 1); });
      // zpay: دفعات يناير [اليوم، المبلغ، رمز الصندوق أو المصرف، رقم القيد، البيان، نقدية؟]. النقدية من تحصيلات بلا تفصيل، والمصارف داخلة في افتتاحيات سراج
      (J.zpay || []).forEach(function (x) { var c = need(x[2]), d = '2026-01-' + x[0]; post(d, 'ojp', x[3], x[4], [[z, x[1], 0], [c, 0, x[1]]]); post(d, 'ojd', x[3], 'مقابل: ' + x[4], [[c, x[1], 0], [x[5] ? JAN_X : eq, 0, x[1]]]); });
      // 3) إقفال الطبقة: كل حساب ميزانية يعود إلى الصفر، فيبقى رصيد 31/01 كما في سراج
      Object.keys(bal).forEach(function (a) {
        var rc = String((T.acc[a] || {}).code || '').charAt(0), v = r3(bal[a]); if (a === eq || rc === '3' || rc === '4' || Math.abs(v) < 0.0005) return;
        post(JAN_END, '11', '', 'إقفال أرصدة Odoo في 31/01/2026، ويحل محلها الرصيد الافتتاحي في سراج', v > 0 ? [[eq, v, 0], [a, 0, v]] : [[a, -v, 0], [eq, 0, -v]]);
      });
    }
    function janFor(p) { return !!(p && p.from && p.from <= JAN_END && (!p.to || p.to >= JAN_FROM) && F.curBr === '' && multiBr() && janData()); }
    function withJan(p, fn) {
      if (F.janOn || !janFor(p)) return fn();
      F.janOn = true; useBr('');
      try { return fn(); } finally { F.janOn = false; useBr(''); }
    }
    var JAN_NOTE = 'يناير 2026 من Odoo / الميزان، ومن 31/01 وما بعده من سراج';
    function janWrap() {
      Object.keys(R).forEach(function (k) {
        var r = R[k]; if (r.cat !== 'eval' || r._jan) return; r._jan = 1;
        var run = r.run, dr = r.drill;
        r.run = function (p) {
          var on = !F.janOn && janFor(p), res = withJan(p, function () { return run.call(r, p); });
          if (on && res && !res.empty) {
            res.note = JAN_NOTE + (k === 'zahra_position' && (janData() || {}).zpay ? ' · رصيد الزهراء في 31/12/2025 ودفعات يناير وتقييم المخزون من كشف حسابها في الميزان' : '') + ((((janData() || {}).coll || [])[0] || [])[4] ? ' · تحصيلات يناير مفصّلة من الميزان' : '') + (res.note ? ' · ' + res.note : '');
            if (res.printDoc) { var pd = res.printDoc; res.printDoc = function () { var h = withJan(p, pd); return h.replace('المصدر: منظومة سراج', 'المصدر: منظومة سراج، ويناير 2026 من Odoo / الميزان'); }; }
          }
          return res;
        };
        if (dr) r.drill = function (p, key) { return withJan(p, function () { return dr.call(r, p, key); }); };
      });
    }
