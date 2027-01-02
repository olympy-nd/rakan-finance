    /* ================= قوائم الدخل والعمولات: أرقام واحدة بأربع قراءات =================
     * سراج (دوري ومستمر) يُحسب هنا مباشرة من البيانات. أودو يُقرأ من ملف محفوظ في الخادم مع التقارير («__inc1»…)، فلا توجد أي أرقام أو أسماء في ملفات الموقع.
     * كل قراءة كائن واحد بنفس الشكل، فتعمل عليها الصفحات نفسها:
     *   ag: [رمز، مبيعات، خصم فواتير، مردودات، تكلفة، عمولة، تخفيضات، عدد الفواتير، عدد المردودات، الرصيد]  ·  ms: صافي كل شهر  ·  fm: العائلات [صافي، تكلفة]
     *   it: الأصناف [اسم، كمية، صافي، تكلفة]  ·  cm: سندات العمولة [رقم، تاريخ، مبلغ، رمز، بيان]  ·  ex: المصروفات [نوع، بنود]  ·  co: تكوين التكلفة */
    var INC_GR = [['adv', 'الدعاية والإعلان', /دعاي|اعلان|إعلان|هدايا|تسويق/], ['dep', 'الإهلاك', /[إا]هلاك|استهلاك/], ['bad', 'ديون مشكوك في تحصيلها', /مشكوك|مخصص (ال)?ديون/], ['rent', 'الإيجارات', /[إا]يجار/], ['mnt', 'الصيانة والمستلزمات', /صيان|مستلزم|قرطاس|تغليف|هاتف|[إا]نترنت/],
      ['oth', '', /عمول|سفر|تذاكر|أودو|odoo/i], ['sal', 'الرواتب والمكافآت', /مرتب|راتب|رواتب|[أا]جور|مكاف|حوافز|عمل [إا]ضافي|بدل سكن|[إا]جاز|[إا]عاش|استقدام|موظف/], ['car', 'النقل والوقود والسيارات', /نقل|وقود|محروق|سيار/]];
    var INC_GN = { dmg: 'بضاعة تالفة وعينات', oth: 'مصروفات مالية وإدارية أخرى' }; INC_GR.forEach(function (g) { if (g[1]) INC_GN[g[0]] = g[1]; });
    function incGrp(n) { n = String(n || ''); for (var i = 0; i < INC_GR.length; i++) if (INC_GR[i][2].test(n)) return INC_GR[i][0]; return /تالف|توالف|مفقود|هالك|عجز|عينات/.test(n) ? 'dmg' : 'oth'; }
    function incSiraj(from, to) {
      var ck = 'inc:' + from + to; if (F.cache[ck]) return F.cache[ck];
      var X = perPL(from, to), A = T().acc, cus = {}, r2 = function (v) { return Math.round((v || 0) * 100) / 100; };
      recvIds().forEach(function (x) { cus[x] = 1; });
      var ag = {}, get = function (id) { var c = String((A[id] || {}).code || '-'); return ag[c] || (ag[c] = { k: c, id: id, S: 0, D: 0, R: 0, M: 0, P: 0, cm: 0, ds: 0, ni: 0, nr: 0, ms: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], fm: {} }); };
      var its = {}, sc = 0, rc = 0;
      F.D.invs.forEach(function (v) {
        if (v.d < from || v.d > to || (v.c !== SALE && v.c !== SRET)) return;
        var g = get(v.acc), s = v.c === SALE ? 1 : -1, L = 0;
        v.lines.forEach(function (l) {
          var m = l.cost * s, p = (l._tu || 0) * l.qb * s, t = l.tot * s, nm = itemName(l.item), fk = execFam(nm), f = g.fm[fk] || (g.fm[fk] = [0, 0, 0]), i = its[l.item] || (its[l.item] = { n: nm, q: 0, v: 0, M: 0, P: 0 });
          L += l.tot; g.M += m; g.P += p; f[0] += t; f[1] += m; f[2] += p; i.q += l.qb / ((T().item[l.item] || {}).f || 1) * s; i.v += t; i.M += m; i.P += p; if (s > 0) sc += l.cost; else rc += l.cost;
        });
        if (s > 0) { g.S += L; g.D += L - v.net; g.ni++; } else { g.R += v.net; g.nr++; }
        g.ms[+v.d.slice(5, 7) - 1] += v.net * s;
      });
      // القيود: العمولة والتخفيضات على حساب الوكيل المقابل، وما خُصم لنا من المورد يظهر وحده
      var cm = {}, ear = 0, erl = [], Q = [], ca = {};
      T().jl.forEach(function (l) {
        if (l.d < from || l.d > to || l.k === 'i') return; var k = execExp(l.a); if (k !== 'comm' && k !== 'disc') return;
        var w = l.dr - l.cr; if (!w) return; var B = (F.D.byEntry[l.e] || []).filter(function (x) { return x !== l && (w > 0 ? x.cr : x.dr) > 0; }), c = B.filter(function (x) { return cus[x.a]; }).sort(function (a, b) { return (w > 0 ? b.cr - a.cr : b.dr - a.dr); });
        Q.push([l, k, w, B, c.filter(function (x) { return Math.abs((w > 0 ? x.cr : x.dr) - Math.abs(w)) < 0.01; })[0] || c[0]]); if (k === 'comm' && c.length) ca[l.a] = 1;
      });
      // حساب عمولة لا يقابله أي وكيل (عمولات مبيعات داخلية) يُعد مصروفاً عادياً
      Q.forEach(function (z) {
        var l = z[0], k = z[1], w = z[2], B = z[3], hit = z[4]; if (k === 'comm' && !ca[l.a]) return;
        if (k === 'comm') { var e = cm[l.e] || (cm[l.e] = [String(l.no || ''), l.d, 0, hit ? String(A[hit.a].code) : '', l.ld || l.ed || '']); e[2] += w; if (hit) get(hit.a).cm += w; }
        else if (hit) get(hit.a).ds += w; else { ear -= w; erl.push([String(l.no || ''), l.d, r2(-w), l.ld || l.ed || '', B[0] ? accName(B[0].a) : '']); }
      });
      var ex = {}, oi = 0, C1 = []; Object.keys(X.ic).forEach(function (id) { oi += X.ic[id]; });
      Object.keys(X.ex).forEach(function (id) { if (ca[id] || execExp(id) === 'disc') return; var n = accName(id), k = incGrp(n); (ex[k] = ex[k] || []).push([n, r2(X.ex[id])]); });
      // حساب بلا فواتير وله شقيق واحد فقط بفواتير تحت الحساب الأب نفسه (مثل حساب معاملات الفرع): تُضم أرقامه إليه
      Object.keys(ag).forEach(function (c) {
        var g = ag[c], a = A[g.id]; if (g.ni + g.nr || !a) return; var sb = Object.keys(ag).filter(function (x) { return x !== c && ag[x].ni && (A[ag[x].id] || {}).parent === a.parent; }); if (sb.length !== 1) return;
        var t = ag[sb[0]]; t.cm += g.cm; t.ds += g.ds; (t.al = t.al || []).push(g.id); C1.push([c, sb[0]]); delete ag[c];
      });
      C1.forEach(function (q) { Object.keys(cm).forEach(function (e) { if (cm[e][3] === q[0]) cm[e][3] = q[1]; }); });
      var L0 = Object.keys(ag).map(function (k) { return ag[k]; }).filter(function (g) { return Math.abs(g.S) + Math.abs(g.R) + Math.abs(g.cm) + Math.abs(g.ds) > 0.5; }).sort(function (a, b) { return (b.S - b.D - b.R) - (a.S - a.D - a.R); });
      var C0 = Object.keys(cm).map(function (k) { var c = cm[k]; c[2] = r2(c[2]); return c; }).filter(function (c) { return Math.abs(c[2]) > 0.5; }).sort(function (a, b) { return a[1] < b[1] ? -1 : a[1] > b[1] ? 1 : a[0] - b[0]; });
      var mk = function (me) {
        var P = me === 'P', B = P ? X.b : X.a, e2 = {}, k; for (k in ex) e2[k] = ex[k].slice(); if (Math.abs(B.iss) > 0.5) e2.dmg = [['تالف وعينات من المخزن', r2(B.iss)]].concat(e2.dmg || []);
        var nm = {}, ms = {}, fm = {}; L0.forEach(function (g) { nm[g.k] = accName(g.id); ms[g.k] = g.ms.map(Math.round); fm[g.k] = {}; Object.keys(g.fm).forEach(function (f) { var q = g.fm[f]; if (Math.abs(q[0]) + Math.abs(q[1]) > 0.5) fm[g.k][f] = [Math.round(q[0]), Math.round(q[P ? 2 : 1])]; }); });
        return { sy: 'S', me: me, from: from, to: to, nm: nm, ag: L0.map(function (g) { return [g.k, r2(g.S), r2(g.D), r2(g.R), r2(g[me]), r2(g.cm), r2(g.ds), g.ni, g.nr, r2(balance([g.id].concat(g.al || []), null, to).close)]; }), ms: ms, fm: fm,
          it: Object.keys(its).map(function (i) { var t = its[i]; return [t.n, Math.round(t.q), Math.round(t.v), Math.round(t[me])]; }).sort(function (a, b) { return b[2] - a[2]; }), cm: C0, er: erl, ear: r2(ear), oi: r2(oi), np: r2(B.np),
          ex: Object.keys(e2).map(function (k) { return [k, e2[k].filter(function (x) { return Math.abs(x[1]) > 0.5; }).sort(function (a, b) { return b[1] - a[1]; })]; }).filter(function (x) { return x[1].length; }),
          co: P ? [['بضاعة أول المدة', r2(B.open)], ['زائد: صافي المشتريات', r2(B.pur)], ['ناقص: بضاعة آخر المدة', r2(-B.close)], ['ناقص: تالف وعينات (تظهر في المصروفات)', r2(-B.iss)]] : [['تكلفة فواتير البيع كما سُجلت', r2(sc)], ['ناقص: تكلفة المردودات كما سُجلت', r2(-rc)]] };
      };
      return (F.cache[ck] = { P: mk('P'), M: mk('M') });
    }
