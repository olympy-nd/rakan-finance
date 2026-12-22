    /* ---------- مدفوعات حساب (مورد ومجموعته): كل ما دُفع له بسند دفع أو سند قيد أو مدفوعات الصندوق ---------- */
    // الدفعة = سطر مدين على حسابات المجموعة، ومقابلها السطر الدائن في نفس القيد (بنفس المبلغ والبيان إن وُجد)
    // لا تُحسب: مرتجعات الشراء، والأرصدة الافتتاحية، والتحويل بين حسابات المجموعة نفسها
    function payDefAcc() {
      var A = T().acc, hit = '';
      Object.keys(A).some(function (id) { var a = A[id]; if (!a.leaf && /شركة\s*الزهراء/.test(a.name || '') && String(a.code).indexOf('26') === 0) { hit = id; return true; } return false; });
      return hit;
    }
    function payMethod(a) {
      var k = cashBankKind(a);
      if (k === 'بنك') return 'مصرفي';
      if (k === 'صندوق') return 'نقدي';
      var x = acc(a), p = x ? acc(x.parent) : null;
      if (x && /خصم\s*(ال)?مكتسب|الخصم المكتسب/.test(x.name || '')) return 'خصم مكتسب';
      if (x && (x.pl || x.rootCode === '3' || x.rootCode === '4')) return 'تسوية مع ' + x.name;
      return 'تسوية: ' + (p ? p.name : x ? x.name : '—');
    }
    // دفعة قابلها أكثر من حساب: الطريقة من أنواع الحسابات المقابلة + خلاصة قصيرة من بيان الحركة
    function payMany(cand, ed) {
      var kinds = {}, n = {}; cand.forEach(function (x) { var k = payMethod(x.a); kinds[k] = 1; n[x.a] = 1; });
      var ks = Object.keys(kinds), cnt = Object.keys(n).length;
      var head = ks.length === 1 ? ks[0] + (ks[0] === 'مصرفي' ? (cnt === 2 ? ' من مصرفين' : ' من ' + cnt + ' مصارف') : ' (' + cnt + ' حسابات)') : ks.join(' + ');
      var gist = String(ed || '').split(/\s[-–]\s|،|\//)[0].replace(/\bسعر\b.*$/, '').replace(/\d{5,}/g, '').replace(/\s+/g, ' ').trim().split(' ').slice(0, 6).join(' ');
      return head + (gist ? ' — ' + gist : '');
    }
    function payItems(root, from, to) {
      var ids = descend(root), inG = {}, D = F.D, out = [], skip = [];
      ids.forEach(function (id) { inG[id] = 1; });
      leavesOf(ids).forEach(function (id) {
        (D.byAcc[id] || []).forEach(function (l) {
          if (!(l.dr > 0.0005) || l.d < from || l.d > to || l.bt === '11' || l.bt === '4') return;
          var ent = D.byEntry[l.e] || [], used = l._pu || null;
          // سطر دائن بنفس المبلغ على حسابات المجموعة في نفس القيد = تحويل داخلي أو رد قيمة: ليس دفعة
          var self = ent.filter(function (x) { return x.cr > 0.0005 && inG[x.a] && Math.abs(x.cr - l.dr) < 0.005 && !x._pm; })[0];
          if (self) { self._pm = 1; skip.push(l.e); return; }
          var cand = ent.filter(function (x) { return x.cr > 0.0005 && !inG[x.a]; });
          var hit = cand.filter(function (x) { return Math.abs(x.cr - l.dr) < 0.005 && (x.ld || '') === (l.ld || '') && !x._pm; })[0] ||
            cand.filter(function (x) { return Math.abs(x.cr - l.dr) < 0.005 && !x._pm; })[0];
          var cp = '', many = false;
          if (hit) { hit._pm = 1; cp = hit.a; }
          else {
            var acs = {}; cand.forEach(function (x) { acs[x.a] = 1; }); acs = Object.keys(acs);
            if (acs.length === 1) cp = acs[0];
            else if (!acs.length) {
              // المقابل داخل المجموعة نفسها (تحويل بين حساب الشركة وحساب سلفها): ليس دفعة
              if (ent.some(function (x) { return x.cr > 0.0005 && inG[x.a]; })) return;
            } else many = true;
          }
          out.push({ a: id, d: l.d, dt: l.dt || l.d, e: l.e, no: l.no, bt: l.bt, btn: l.btn || '', v: l.dr, cp: cp, many: many,
            via: cp ? payMethod(cp) : many ? payMany(cand, l.ld || l.ed || '') : '—', ed: l.ld || l.ed || '', u: l.u });
        });
      });
      out.map(function (o) { return o.e; }).concat(skip).forEach(function (e) { (D.byEntry[e] || []).forEach(function (x) { delete x._pm; }); });
      return out;
    }
    var PAY_NOTE = 'الدفعة = كل مبلغ مدين على الحساب (سند دفع، سند قيد، مدفوعات الصندوق…) · لا تُحسب مرتجعات الشراء ولا الأرصدة الافتتاحية ولا التحويل بين حسابات المجموعة ولا رد القيمة في نفس القيد (مدين ودائن بنفس المبلغ على حسابات المجموعة) · المقابل = الحساب الدائن في نفس القيد بنفس المبلغ · «خصم مكتسب» = خصم منحته الزهراء قُيِّد على حساب الخصم المكتسب · «تسوية» = المقابل ليس صندوقاً ولا مصرفاً (عملاء، مصروفات…)';
    R.acc_payments = { cat: 'purch', name: 'مدفوعات حساب مورد (سند دفع وسند قيد)', desc: 'كل ما دُفع لحساب مورد وحساباته الفرعية (مثل شركة الزهراء وسلف الزهراء): ملخص لكل حساب، وشهري، وحسب طريقة الدفع، وتفصيلي بكل دفعة',
      params: ['period', 'account', 'search'],
      sel: [['view', 'العرض', [['sum', 'ملخص لكل حساب'], ['month', 'ملخص: حساب × شهر'], ['via', 'ملخص: حساب × طريقة الدفع'], ['det', 'تفصيلي: كل دفعة تحت حسابها']]]],
      run: function (p) {
        var root = p.account || payDefAcc();
        if (!root) return emptyR('اختر حساب المورد من الأعلى');
        if (!p.account) p.account = root;
        var view = p.view || 'sum', s = String(p.search || '').trim(), A = acc(root);
        var L = payItems(root, p.from, p.to);
        var an = function (a) { var x = acc(a); return x ? x.name : accName(a); };
        var cpn = function (o) { return o.cp ? an(o.cp) + ' (' + (acc(o.cp) || {}).code + ')' : o.many ? 'عدة حسابات' : '—'; };
        if (s) L = L.filter(function (o) { return (o.no + ' ' + an(o.a) + ' ' + o.ed + ' ' + o.btn + ' ' + cpn(o) + ' ' + o.via).indexOf(s) >= 0; });
        var title = 'مدفوعات ' + (A ? A.name : '');
        if (!L.length) return emptyR('لا توجد مدفوعات على ' + (A ? A.name : 'الحساب') + ' في هذه الفترة');
        var tot = 0, E = {}, G = {}, months = {}, vias = {}, types = {};
        L.forEach(function (o) {
          tot += o.v; E[o.e] = 1; months[o.d.slice(0, 7)] = 1; vias[o.via] = (vias[o.via] || 0) + o.v; types[o.btn] = (types[o.btn] || 0) + o.v;
          var g = G[o.a] || (G[o.a] = { a: o.a, v: 0, n: 0, e: {}, t: {}, m: {}, via: {}, l: [] });
          g.v += o.v; g.n++; g.e[o.e] = 1; g.t[o.btn] = (g.t[o.btn] || 0) + o.v; g.m[o.d.slice(0, 7)] = (g.m[o.d.slice(0, 7)] || 0) + o.v; g.via[o.via] = (g.via[o.via] || 0) + o.v; g.l.push(o);
        });
        months = Object.keys(months).sort();
        var tyK = Object.keys(types).sort(function (a, b) { return types[b] - types[a]; }), viaK = Object.keys(vias).sort(function (a, b) { return vias[b] - vias[a]; });
        var gs = Object.keys(G).map(function (k) { return G[k]; }).sort(function (a, b) { return b.v - a.v; });
        var kpis = [{ l: 'إجمالي المدفوعات', v: tot, t: 'money', s: Object.keys(E).length + ' سند · ' + gs.length + ' حساب' }]
          .concat(tyK.slice(0, 3).map(function (k) { return { l: k, v: types[k], t: 'money', s: pct(types[k], tot).toFixed(1) + '%' }; }));
        var base = { kpis: kpis, note: PAY_NOTE, _noCust: true };
        if (view === 'det') {
          var rows = [], gi = 0;
          gs.forEach(function (g) {
            rows.push({ _g: gi, _gh: 1, _b: true, _hl: true, d: an(g.a) + ' (' + (acc(g.a) || {}).code + ')', v: g.v, cp: Object.keys(g.e).length + ' سند' });
            g.l.sort(function (a, b) { return a.dt < b.dt ? -1 : a.dt > b.dt ? 1 : 0; }).forEach(function (o) {
              rows.push({ _g: gi, _lvl: 1, d: o.d, no: o.no, btn: o.btn, v: o.v, via: o.via, cp: cpn(o), _acc: o.cp || '', ed: o.ed, user: o.u ? userName(o.u) : '' });
            });
            gi++;
          });
          return withNote(Object.assign(base, { title: title + ' — تفصيلي', _grouped: true, rows: rows, total: { _b: true, d: 'الإجمالي', v: tot },
            cols: [C('d', 'الحساب / التاريخ'), C('no', 'رقم السند'), C('btn', 'نوع السند'), C('v', 'المبلغ', 'money'), C('via', 'طريقة الدفع'), C('cp', 'الحساب المقابل', 'long'), C('ed', 'البيان', 'long'), C('user', 'المستخدم')] }), p);
        }
        var cols = [C('name', 'الحساب'), C('code', 'الكود')], rows2;
        if (view === 'month') {
          cols = cols.concat(months.map(function (m) { return C('m_' + m, monthLabel(m), 'money'); }));
          rows2 = gs.map(function (g) { var r = { name: an(g.a), code: (acc(g.a) || {}).code, _acc: g.a }; months.forEach(function (m) { r['m_' + m] = g.m[m] || 0; }); r.v = g.v; return r; });
        } else if (view === 'via') {
          cols = cols.concat(viaK.map(function (k, i) { return C('w' + i, k, 'money'); }));
          rows2 = gs.map(function (g) { var r = { name: an(g.a), code: (acc(g.a) || {}).code, _acc: g.a }; viaK.forEach(function (k, i) { r['w' + i] = g.via[k] || 0; }); r.v = g.v; return r; });
        } else {
          cols = cols.concat(tyK.map(function (k, i) { return C('t' + i, k, 'money'); }));
          rows2 = gs.map(function (g) { var r = { name: an(g.a), code: (acc(g.a) || {}).code, _acc: g.a, n: Object.keys(g.e).length }; tyK.forEach(function (k, i) { r['t' + i] = g.t[k] || 0; }); r.v = g.v; r.share = pct(g.v, tot); return r; });
        }
        cols.push(C('v', 'الإجمالي', 'money'));
        if (view === 'sum') cols.push(C('share', 'الحصة', 'pct'), C('n', 'عدد السندات', 'int'));
        var t = sumRow(rows2, cols); t.code = ''; if (view === 'sum') t.n = Object.keys(E).length;
        var sub = view === 'month' ? 'حساب × شهر' : view === 'via' ? 'حسب طريقة الدفع' : 'ملخص لكل حساب';
        return withNote(Object.assign(base, { title: title + ' — ' + sub, cols: cols, rows: rows2, total: t,
          chart: view === 'month' && months.length > 1 ? { type: 'bar', x: 'name', y: ['v'], yl: ['المدفوعات'] } : undefined }), p);
      } };
