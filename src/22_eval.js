    /* ================= تقييم النشاط: التدفقات النقدية، التقييم الشامل منذ الاستلام، موقف شركة الزهراء ================= */
    (function () { CATS.unshift(['eval', 'تقييم النشاط']); })();
    CAT_INFO.eval = ['التدفقات النقدية والتقييم الشامل وموقف الموردين', 'M3 3v18h18M7 15l4-4 3 3 5-6'];

    /* ---------- بيانات الاستلام وبنود التسوية غير المقيدة: تُحفظ مع إعدادات المناديب (ext) لأن الخادم يحفظها كما هي ---------- */
    var EV_DEF = { tk: { d: '2026-01-31', cust: 10252271.64, stock: 33562838, zoff: '18020004', brs: 'فرع طرابلس: 16010190001\nفرع بنغازي: 1601020', note: 'استلمت الإدارة الجديدة الشركة في يناير 2026' }, rc: [] };
    // حساب فرع طرابلس كعميل في دفاتر الإدارة: مبيعات الإدارة له مبيعات فعلية، ويُفصل في التقارير كـ«منها فرع طرابلس»
    // الفروع كعملاء في دفاتر الإدارة: كل سطر «الاسم: رموز الحسابات» يُعامل كعميل واحد (تُدمج حساباته)
    function brList() {
      if (F.cache.evBrL) return F.cache.evBrL;
      // تخص دفاتر الإدارة العامة (والموحّد)؛ في عرض فرع بمفرده لا توجد فروع كعملاء
      if (F.D.br && F.D.br !== '*') return (F.cache.evBrL = []);
      var tk = evExt().tk, txt = tk.brs !== undefined ? tk.brs : (tk.bracc ? 'فرع طرابلس: ' + tk.bracc : ''), out = [];
      String(txt || '').split(/\n+/).forEach(function (line) {
        var j = line.indexOf(':'), n = j >= 0 ? line.slice(0, j).trim() : '', cs = (j >= 0 ? line.slice(j + 1) : line).split(/[,،\s]+/).filter(Boolean);
        if (!cs.length) return;
        // حسابات الفروع كعملاء موجودة في دفاتر الإدارة العامة فقط؛ نفس الرمز في دفاتر فرع آخر حساب مختلف
        var ids = Object.keys(accIdSet(cs)).filter(function (x) { return !(acc(x) || {}).br; }); if (!ids.length) return;
        var did = cs.length === 1 && F.D.byCode[cs[0]] ? F.D.byCode[cs[0]].id : '', par = ids.map(function (x) { return (acc(x) || {}).parent; });
        if ((!did || ids.length > 1 && did === ids[0]) && par.every(function (x) { return x && x === par[0]; }) && ids.length > 1) did = par[0];
        out.push({ i: out.length, n: n || accName(did || ids[0]), codes: cs, ids: ids, k: 'brc' + out.length, did: did || ids[0] });
      });
      // في العرض الموحّد: الفرع الذي له دفاتر في المنظومة (مثل فرع طرابلس) ليس عميلاً بل جهة داخلية، فلا يُكرَّر تحصيله
      if (F.D.br === '*') { var sysN = {}; branches().forEach(function (b) { sysN[nrmName(b.name)] = 1; }); out = out.filter(function (b) { return !sysN[nrmName(b.n)]; }); out.forEach(function (b, i) { b.i = i; }); }
      // مفتاح البند ثابت حسب ترتيب الفرع في الإعدادات (لا يتغير بين العروض) حتى لا يأخذ فرع اسم فرع آخر
      out.forEach(function (b) {
        CF_CLS[b.k] = ['op', 'المقبوضات من ' + b.n, b.n + ' عميل للإدارة: ما سدّده لها أو دفعه عنها'];
        IND_LBL[b.k] = 'النقص (الزيادة) في رصيد ' + b.n;
        if (CF_ORDER.indexOf(b.k) < 0) CF_ORDER.splice(CF_ORDER.indexOf('cust') + 1 + Number(b.k.slice(3)), 0, b.k);
      });
      return (F.cache.evBrL = out);
    }
    // حساب العرض لكل حساب من حسابات الفروع: يُجمع تحت الحساب التجميعي للفرع (مثل 1601020 فرع بنغازي)
    function brDisp(id) { if (!F.cache.evBrD) { var m = {}; brList().forEach(function (b) { b.ids.forEach(function (x) { m[x] = b.did; }); }); F.cache.evBrD = m; } return F.cache.evBrD[id] || id; }
    // الحسابات الجارية الداخلية في العرض الموحّد: حساب الفرع في دفاتر الإدارة، وحساب الإدارة في دفاتر الفرع
    function interIds() {
      if (F.cache.evInter) return F.cache.evInter;
      var o = {};
      if (F.D.br === '*') {
        var sysN = {}; branches().forEach(function (b) { if (b.code) sysN[nrmName(b.name)] = 1; });
        var tk = evExt().tk, txt = tk.brs !== undefined ? tk.brs : '';
        String(txt || '').split(/\n+/).forEach(function (line) { var j = line.indexOf(':'); if (j < 0 || !sysN[nrmName(line.slice(0, j))]) return; Object.keys(accIdSet(line.slice(j + 1).split(/[,،\s]+/).filter(Boolean))).forEach(function (x) { o[x] = 1; }); });
        Object.keys(T().acc).forEach(function (id) { var a = T().acc[id]; if (a.leaf && a.br && /الادارة العامة|الإدارة العامة/.test(a.name || '')) o[id] = 1; });
      }
      return (F.cache.evInter = o);
    }
    // التحصيل بقاعدة المنظومة؛ وعلى «الإدارة العامة» يُضاف تحصيل كل فرع له دفاتر في المنظومة من عملائه (الفرع يورّد تحصيله للإدارة)
    function collAll(from, to) {
      var own = collections(from, to), parts = [{ n: F.D.br === '*' ? 'كل الجهات' : brName(F.D.br || ''), v: own }];
      if (F.D.br === '') branches().forEach(function (b) { if (!b.code) return; var v = withBr(b.code, function () { return collections(from, to); }); parts.push({ n: b.name, v: v, code: b.code }); });
      return { tot: sum(parts, 'v'), parts: parts };
    }
    function brIds() { var o = []; brList().forEach(function (b) { o = o.concat(b.ids); }); return o; }
    function isCustK(k) { return k === 'cust' || /^brc\d/.test(k); }
    // تفصيل مديونية العملاء عند الاستلام كما في كشف الاستلام الموقّع (assets/takeover-debt.jpg)
    var TK_DEBT = [['مديونية الكريمية 2025', 3740603.919, 0], ['مديونية تاجوراء 2025', 3742391.971, 0], ['مديونية بنغازي 2025', 1845333.25, 0], ['مديونية سبها 2025', 606693, 0],
      ['مديونية الكريمية وتاجوراء 2026', 2697016.5, 0], ['مديونية بنغازي 2026', 130654, 0], ['تحصيلات الكريمية 2026', 0, 1817555], ['تحصيلات تاجوراء 2026', 0, 520038], ['تحصيلات بنغازي 2026', 0, 172828]];
    var TK_IMG = 'assets/takeover-debt.jpg';
    // كشف استلام المخزون الموقّع (28/01/2026): 894,394 وحدة؛ بالسعر السابق 31,225,221، وبعد إعادة التقييم 33,562,838
    var TK_STOCK = { q: 894394, old: 31225221, reval: 2337617, val: 33562838, d: '2026-01-28', imgs: ['assets/takeover-stock-1.jpg', 'assets/takeover-stock-2.jpg'] };
    // من كشف الاستلام إلى رصيد المخزون في الدفاتر: بضاعة أول المدة في سراج، ثم ما بيع حتى نهاية يوم الاستلام بالتكلفة
    // الرصيد «لحظة الاستلام»: كل ما قبل يوم الاستلام + القيود الافتتاحية في يومه، وقبل حركات النشاط في نفس اليوم (مثل فواتير التوزيع على الفروع)
    function tkBal(ids, d) {
      var set = {}, v = 0; ids.forEach(function (x) { set[x] = 1; });
      ids.forEach(function (id) { (F.D.byAcc[id] || []).forEach(function (l) { if (!l.oj && (l.d < d || (l.d === d && l.bt === '11'))) v += l.dr - l.cr; }); });
      return v;
    }
    function stockBridge(d) {
      var op = 0, oq = 0, sc = 0;
      F.D.invs.forEach(function (v) {
        if (v.d > d || v.oj) return;
        if (v.c === OPEN_STOCK) v.lines.forEach(function (l) { op += l.tot; oq += l.qb / ((T().item[l.item] || {}).f || 1); });
        if (v.c === SALE || v.c === SRET) v.lines.forEach(function (l) { sc += (v.c === SALE ? 1 : -1) * (l.cost || 0); });
      });
      return { open: op, openQ: oq, soldCost: sc };
    }
    // إعدادات تقييم النشاط: تُحفظ في الخادم بمفتاح «evext» (إعدادات المنظومة)؛ وإن لم يدعمه الخادم بعد فعلى هذا الجهاز
    // إعدادات تقييم النشاط: تُحفظ في الخادم كسجل نظام في جدول التقارير («__evext»)، فتظهر على كل الأجهزة؛ وإن تعذّر فعلى هذا الجهاز
    function evExtLocal() { try { return JSON.parse(localStorage.getItem('rk.evExt') || 'null'); } catch (e) { return null; } }
    function evExtSrv() { var r = F.sysRec && F.sysRec.__evext; return r && r.def && (r.def.tk || r.def.rc || r.def.ab) ? r.def : null; }
    function evExt() {
      var x = evExtSrv() || (F.config && F.config.evext) || evExtLocal() || repSet().ext || {}, tk = Object.assign({}, EV_DEF.tk, x.tk || {});
      return { tk: tk, rc: (x.rc || []).slice(), ab: Object.assign({}, x.ab || {}) };
    }
    function evExtSave(ext) {
      var keep = function () { try { localStorage.setItem('rk.evExt', JSON.stringify(ext)); } catch (e) {} };
      var cur = F.sysRec && F.sysRec.__evext;
      return call('fin_report_save', { report: { id: cur ? cur.id : undefined, name: '__evext', cat: '__sys', def: ext } }).then(function (r) {
        if (r && r.reports) { F.reports = r.reports; S.set('fin:aux', { boxes: F.boxes, reports: allReports(), config: F.config }); }
        if (!evExtSrv()) { keep(); resetCache(); return true; }
        try { localStorage.removeItem('rk.evExt'); } catch (e) {}
        resetCache(); return false;
      }, function () { keep(); resetCache(); return true; });
    }
    var CF_OPEN_NOTE = 'رصيد دفتري قبل التسوية، مرحّل من النظام السابق في القيود الافتتاحية';
    var RC_KINDS = [['coll', 'تحصيلات غير مقيدة (تُضاف لمدين الدفاتر)', 1], ['zahra', 'مدفوعات للزهراء غير مقيدة (تُضاف لدائن الدفاتر)', -1], ['exp', 'مصروفات غير مقيدة (تُضاف لدائن الدفاتر)', -1], ['oin', 'إيداعات أخرى غير مقيدة', 1], ['oout', 'مسحوبات أخرى غير مقيدة', -1], ['zbr', 'تحصيلات الفرع في مصارف الزهراء (تخفّض دين الفرع ودين الإدارة للزهراء)', 0]];
    function rcKind(k) { return RC_KINDS.filter(function (x) { return x[0] === k; })[0] || RC_KINDS[0]; }
    function rcIn(from, to) { return evExt().rc.filter(function (x) { return (!from || x.d >= from) && (!to || x.d <= to); }); }
    // الأرصدة الفعلية للخزائن والمصارف (من كشوف المصارف): مرجع إضافي فقط، لا يغيّر أرقام الدفاتر في أي تقرير
    function abList() {
      var ab = evExt().ab, out = [];
      Object.keys(ab).forEach(function (id) { var x = ab[id]; if (!acc(id) || x === null || x.v === '' || x.v === undefined || !x.d) return; var ids = [id].concat((x.with || []).filter(function (w) { return acc(w); })), bk = balance(ids, null, x.d).close; out.push({ a: id, ids: ids, d: x.d, v: Number(x.v) || 0, bk: bk, diff: (Number(x.v) || 0) - bk }); });
      return out;
    }
    // الرصيد الفعلي: الفرق عن الدفاتر تفسّره مذكرة التسوية المصرفية، فيُعرض «تسويات المذكرة» لا «فرقاً»
    // أرصدة المصارف حسب كشوف المصارف فقط (الرصيد الحقيقي)
    function abHTML(K) {
      var L = abList(); if (!L.length) return '';
      return K.lead('الرصيد الحقيقي لكل مصرف كما في كشف المصرف.') +
        K.table(['المصرف', 'تاريخ الكشف', 'الرصيد حسب كشف المصرف'], L.map(function (x) { return '<tr><td class="pr-lbl">' + K.e(accName(x.a)) + '</td><td class="c">' + K.dmy(x.d) + '</td><td class="m b">' + K.money(x.v) + '</td></tr>'; }),
          '<tr><td colspan="2">الإجمالي</td><td class="m">' + K.money(sum(L, 'v')) + '</td></tr>');
    }
    function rcSum(from, to, k) { return sum(rcIn(from, to).filter(function (x) { return !k || x.k === k; }), function (x) { return Number(x.v) || 0; }); }

    /* ---------- النقدية وما في حكمها، وتصنيف الحساب المقابل ---------- */
    function evAnc(id) { var a = acc(id), s = '', g = 0; while (a && g++ < 8) { s += ' ' + a.name; a = acc(a.parent); } return s; }
    function cashIds() {
      if (F.cache.evCash) return F.cache.evCash;
      var set = {}, rv = {};
      recvIds().forEach(function (x) { rv[x] = 1; });
      // حساب عميل أو فرع (مثل فرع طرابلس) لا يُعد نقدية حتى لو أُضيف إلى «الصناديق والبنوك» في الإعدادات
      var brx = {}; brIds().forEach(function (x) { brx[x] = 1; });
      boxIds().forEach(function (x) { if (!rv[x] && !brx[x]) set[x] = 1; });
      Object.keys(T().acc).forEach(function (id) { var a = T().acc[id]; if (a.leaf && a.rootCode === '1' && !a.pl && !rv[id] && cashBankKind(id) && !/سلف|عهد|عُهد/.test(evAnc(id))) set[id] = 1; });
      zOffIds().forEach(function (x) { delete set[x]; });
      return (F.cache.evCash = Object.keys(set));
    }
    // حسابات تخفّض مديونية الزهراء (مثل «معاملات مصرفية معلقة - الحساب الشخصي للحاج رشيد»): رصيدها لدى الزهراء لا نقدية للشركة
    function zOffIds() { if (F.cache.evZo) return F.cache.evZo; var codes = String(evExt().tk.zoff || '').split(/[\s,،;]+/).filter(Boolean), out = []; codes.forEach(function (c) { var a = F.D.byCode[c]; if (a) leavesOf(descend(a.id)).forEach(function (x) { out.push(x); }); }); return (F.cache.evZo = out); }
    // التحصيل مقابل المدفوعات للزهراء شهرياً (لتقرير الزهراء)
    // تقسيم التحصيل (بقاعدة لوحة المؤشرات) إلى مصارف ونقدي، من سندات التحصيل نفسها
    function collKinds(p) {
      var rows = (actColl(p).rows || []), o = { bank: 0, cash: 0, n: rows.length };
      o.by = {};
      rows.forEach(function (x) { var b = o.by[x.src] = o.by[x.src] || { bank: 0, cash: 0, n: 0 }; b.n++; if (x.kind === 'نقدي') { o.cash += x.v; b.cash += x.v; } else { o.bank += x.v; b.bank += x.v; } });
      return o;
    }
    // مطابقة مقبوضات الخزائن (النقدية) مع التحصيل: ما قُبض في الخزينة ولم يُحتسب تحصيلاً من العملاء (سلف، عهد، مصروفات مرتدة، تحويلات...)
    function boxRecon(p, CR) {
      CR = CR || actColl(p).rows || [];
      var groups = {};
      CR.forEach(function (x) {
        if (x.kind !== 'نقدي' || x._ba == null) return; var k = (x._br || '') + '|' + x._ba;
        var g = groups[k] = groups[k] || { src: x.src, box: x.box, br: x._br || '', acc: x._ba, coll: 0, n: 0, byE: {}, cu: {} };
        g.coll += x.v; g.n++; g.byE[x._e] = (g.byE[x._e] || 0) + x.v; (x._cu || []).forEach(function (c) { g.cu[x._e + '|' + c] = 1; });
      });
      return Object.keys(groups).map(function (k) {
        var g = groups[k];
        return withBr(g.br === '' && F.curBr === '*' ? '*' : g.br, function () {
          var D = F.D, A = {}; (D.accList || []).forEach(function (a) { A[a.id] = a; });
          var L = (D.byAcc[g.acc] || []).filter(function (l) { return l.d >= p.from && l.d <= p.to && l.dr > 0 && !/(^|-)11$/.test(String(l.bt)); });
          var rec = 0, ents = {}; L.forEach(function (l) { rec += l.dr; ents[l.e] = ents[l.e] || { dr: 0, l: l }; ents[l.e].dr += l.dr; });
          var oth = [];
          Object.keys(ents).forEach(function (e) {
            var l0 = ents[e].l, doc = (l0.btn || '') + ' ' + (l0.no || ''), rest = ents[e].dr - (g.byE[e] || 0);
            if (rest < 0.005) return;
            var cand = (D.byEntry[e] || []).filter(function (c) { return c.a !== g.acc && c.cr > 0 && !g.cu[e + '|' + c.a]; });
            var cs = sum(cand, 'cr'), f = cs > rest ? rest / cs : 1, got = 0;
            cand.forEach(function (c) { var a = A[c.a] || {}, pa = A[a.parent] || {}, v = c.cr * f; got += v; oth.push({ d: l0.d, doc: doc, acc: (a.code || '') + ' ' + (a.name || c.a), grp: pa.name && String(pa.code).length > 3 ? (pa.code + ' ' + pa.name) : ((a.code || '') + ' ' + (a.name || '')), ed: c.ld || c.ed || l0.ld || l0.ed || '', v: v }); });
            if (rest - got > 0.005) oth.push({ d: l0.d, doc: doc, acc: '—', grp: 'قبض من عملاء مستبعد بقواعد الاستبعاد أو مقاصة', ed: l0.ld || l0.ed || '', v: rest - got });
          });
          var ot = sum(oth, 'v');
          return { src: g.src, box: g.box, br: g.br, acc: g.acc, rec: rec, coll: g.coll, n: g.n, oth: oth.sort(function (a, b) { return a.d < b.d ? -1 : a.d > b.d ? 1 : 0; }), othT: ot, diff: rec - g.coll - ot };
        });
      });
    }
    function zColl(from, to) {
      var key = 'zcoll:' + from + to; if (F.cache[key]) return F.cache[key];
      var Z = zData(from, to), CA = collAll(from, to), ms = evMonths(from, to).map(function (m) { var r = evClip(m, from, to), c = collAll(r[0], r[1]), zm = Z.months.filter(function (x) { return x.m === m; })[0] || { pay: 0 }; return { m: m, parts: c.parts, tot: c.tot, pay: zm.pay }; });
      return (F.cache[key] = { CA: CA, ms: ms, pay: Z.t.pay });
    }
    function zahraIds() { if (F.cache.evZ) return F.cache.evZ; var r = payDefAcc(); return (F.cache.evZ = r ? leavesOf(descend(r)) : []); }
    var CF_CLS = {
      cust: ['op', 'المقبوضات من العملاء (التحصيل)', 'التحصيل بإجماليه بقاعدة المنظومة نفسها (مثل لوحة المؤشرات)'],
      custr: ['op', 'مبالغ رُدّت للعملاء', 'نقدية خرجت لحسابات العملاء (ردّ مبالغ أو تسويات)، منفصلة حتى يبقى بند التحصيل بإجماليه مطابقاً للوحة المؤشرات'],
      custx: ['op', 'مقبوضات أخرى على حسابات العملاء', 'نقدية دخلت مقابل حسابات العملاء لكنها خارج قاعدة التحصيل في المنظومة (مثل خزينة غير معرّفة في «الصناديق والبنوك»)'],
      sales: ['op', 'المبيعات النقدية والإيرادات الأخرى', 'ما دخل مباشرةً على حسابات الإيرادات'],
      zahra: ['op', 'المدفوع لشركة الزهراء', 'المورد الرئيسي: حساب الشركة وحساب سلفها'],
      supp: ['op', 'المدفوع للموردين الآخرين', ''],
      stock: ['op', 'مشتريات نقدية للمخزون', ''],
      exp: ['op', 'المصروفات التشغيلية', 'رواتب وإيجارات ونقل وعمولات مصرفية وغيرها'],
      adv: ['op', 'السلف والعُهد', 'سلف الموظفين والعهد: ما صُرف مطروحاً منه ما استُرد'],
      oca: ['op', 'أرصدة مدينة أخرى', ''],
      ocl: ['op', 'أرصدة دائنة أخرى', ''],
      fixed: ['inv', 'شراء وبيع الأصول الثابتة', ''],
      br: ['fin', 'الحسابات الجارية مع الفروع والإدارة', 'تحويلات بين الإدارة العامة والفروع'],
      eq: ['fin', 'رأس المال والشركاء والقروض', '']
    };
    var CF_ORDER = ['cust', 'custx', 'custr', 'sales', 'zahra', 'supp', 'stock', 'exp', 'adv', 'oca', 'ocl', 'fixed', 'br', 'eq'];
    var CF_SEC = [['op', 'التدفقات من الأنشطة التشغيلية'], ['inv', 'التدفقات من الأنشطة الاستثمارية'], ['fin', 'التدفقات من الأنشطة التمويلية']];
    function cfClass(id) {
      var c = F.cache.evCls || (F.cache.evCls = {});
      if (c[id]) return c[id];
      var a = acc(id), k;
      if (!F.cache.evSets) { var s = { rv: {}, z: {}, py: {}, br: {} }; brList().forEach(function (b) { b.ids.forEach(function (x) { s.br[x] = b.k; }); }); recvIds().forEach(function (x) { s.rv[x] = 1; }); zahraIds().forEach(function (x) { s.z[x] = 1; }); payIds().forEach(function (x) { s.py[x] = 1; }); F.cache.evSets = s; }
      var S0 = F.cache.evSets, nm = evAnc(id), rc = a ? String(a.rootCode) : '';
      if (id === JAN_X) k = 'janx';
      else if (interIds()[id] || (F.D.br && F.D.br !== '*' && a && /الادارة العامة|الإدارة العامة/.test(a.name || ''))) k = 'br';
      else if (S0.z[id]) k = 'zahra';
      else if (S0.br[id]) k = S0.br[id];
      else if (S0.rv[id]) k = 'cust';
      else if (S0.py[id]) k = 'supp';
      else if (rc === '4') k = 'sales';
      else if (rc === '3') k = 'exp';
      else if (rc === '1') k = /أصول ثابتة|الأصول الثابتة|اثاث|أثاث|سيارات|معدات|آلات|الات|مباني|أجهزة|اجهزة|عقار|أراضي|اراضي|ديكور/.test(nm) ? 'fixed' : /مخزون|بضاعة|المستودعات/.test(nm) ? 'stock' : /سلف|عهد|عُهد/.test(nm) ? 'adv' : /جاري|فرع|الفروع|الإدارة|المركز الرئيسي/.test(nm) ? 'br' : 'oca';
      else if (rc === '2') k = /رأس المال|راس المال|رأسمال|الشركاء|شريك|قرض|قروض|تمويل|حقوق الملكية|احتياطي|أرباح مرحلة|ارباح مرحلة/.test(nm) ? 'eq' : /جاري|فرع|الفروع|الإدارة|المركز الرئيسي/.test(nm) ? 'br' : /مورد|الموردين|دائن/.test(nm) ? 'supp' : 'ocl';
      else k = a && a.pl ? 'exp' : 'ocl';
      return (c[id] = k);
    }
    // كل حركة نقدية مقسومة على حساباتها المقابلة بدقة: في القيد المتوازن صافي النقدية = مجموع (دائن − مدين) للأسطر غير النقدية
    function cfItems(from, to) {
      var key = 'cf:' + from + to;
      if (F.cache[key]) return F.cache[key];
      var cs = {}, out = [];
      cashIds().forEach(function (x) { cs[x] = 1; });
      entriesIn(from, to).forEach(function (l0) {
        if (l0.bt === '11') return;
        var ls = F.D.byEntry[l0.e] || [], cash = 0;
        ls.forEach(function (l) { if (cs[l.a]) cash += l.dr - l.cr; });
        if (Math.abs(cash) < 0.0005) return;
        var agg = {}, pr = {};
        // سطران متجاوران غير نقديين بنفس المبلغ (مدين/دائن) داخل قيد نقدي = قيد غير نقدي مدمج (مثل تخفيض لعميل)، لا يُنسب للنقدية
        for (var i = 0; i + 1 < ls.length; i++) { var x = ls[i], y = ls[i + 1]; if (pr[i] || cs[x.a] || cs[y.a] || x.a === y.a) continue; if ((x.dr > 0.0005 && Math.abs(x.dr - y.cr) < 0.0005 && !(y.dr > 0.0005)) || (x.cr > 0.0005 && Math.abs(x.cr - y.dr) < 0.0005 && !(y.cr > 0.0005))) { pr[i] = pr[i + 1] = 1; i++; } }
        ls.forEach(function (l, i) { if (!cs[l.a] && !pr[i]) agg[l.a] = (agg[l.a] || 0) + (l.cr - l.dr); });
        Object.keys(agg).forEach(function (a) { if (Math.abs(agg[a]) > 0.0005) out.push({ e: l0.e, d: l0.d, no: l0.no, bt: l0.bt, btn: l0.btn || '', ed: l0.ed || '', a: a, v: agg[a], k: cfClass(a) }); });
      });
      // مطابقة مع قاعدة التحصيل في المنظومة: ما تحسبه المنظومة تحصيلاً يُنسب لبند التحصيل (ومنه حسابات التحصيل الإضافية)، وما عداه من حسابات العملاء بند مستقل
      var sysE = cfSysColl(from, to).e;
      out.forEach(function (o) { var s = sysE[o.e]; if (s) { o.sc = 1; if (o.v > 0 && s.cus[o.a] && !isCustK(o.k)) { o.k0 = o.k; o.k = 'cust'; } } else if (o.k === 'cust' && o.v > 0) o.k = 'custx'; });
      if (F.D.br === '*') out = out.concat(cfBrColl(from, to, out, sysE));
      // بند تحصيل واحد بالصافي = رقم لوحة المؤشرات:
      // 1) تحصيل الفروع المعاملة كعملاء (مثل بنغازي) يُضم لبند التحصيل
      out.forEach(function (o) { if (o.sc && o.v > 0 && /^brc\d/.test(o.k) && sysE[o.e] && sysE[o.e].cus[o.a]) { o.k0 = o.k; o.k = 'cust'; } });
      // 2) ما زاد في القيد على مبلغ التحصيل بالقاعدة يُنقل لـ«مقبوضات أخرى على حسابات العملاء»
      var inE = {}; out.forEach(function (o) { if (o.sc && !o.gaE && o.k === 'cust' && o.v > 0) (inE[o.e] = inE[o.e] || []).push(o); });
      Object.keys(inE).forEach(function (e) { var t = sum(inE[e], 'v'), a = sysE[e].amt; if (t - a > 0.0005) { var f = (t - a) / t; inE[e].forEach(function (o) { var x = o.v * f; o.v -= x; out.push({ e: o.e, d: o.d, no: o.no, bt: o.bt, btn: o.btn, ed: o.ed, a: o.a, v: x, k: 'custx' }); }); } });
      // 3) تحصيل للإدارة سُجّل على حساب فرع (مثل «فرع طرابلس» المعرّف بنكاً): الفرع استلمه وحوّله ضمن تحويلاته، فيُنقل من بند الفرع إلى التحصيل (صافي النقدية لا يتغير)
      var got = {}; out.forEach(function (o) { if (o.gaE) got[o.gaE] = (got[o.gaE] || 0) + o.v; else if (o.sc && o.k === 'cust' && o.v > 0) got[o.e] = (got[o.e] || 0) + o.v; });
      var brAll = {}; brIds().forEach(function (x) { brAll[x] = 1; }); var itr = interIds();
      Object.keys(sysE).forEach(function (e) {
        var x = sysE[e], r = x.amt - (got[e] || 0), ba = x.l.acc; if (r <= 0.0005 || !(brAll[ba] || itr[ba])) return;
        var bk = cfClass(ba), nt = ' · تحصيل للإدارة استلمه ' + accName(ba);
        out.push({ e: e, d: x.l.d, no: x.l.no, bt: x.l.bt, btn: x.l.btn, ed: (x.l.ed || '') + nt, a: x.l.cmain, v: r, k: 'cust', gaE: e, viaBr: 1 });
        out.push({ e: e, d: x.l.d, no: x.l.no, bt: x.l.bt, btn: x.l.btn, ed: (x.l.ed || '') + nt + ' (يُطرح من بند الفرع)', a: ba, v: -r, k: bk, viaBr: 1 });
      });
      out.forEach(function (o) { if (o.k === 'cust' && o.v < 0) { o.k0 = 'cust'; o.k = 'custr'; } });
      return (F.cache[key] = out);
    }
    // العرض الموحّد: تحصيل للإدارة سُجّل في دفاترها على حساب الفرع، واستلمه الفرع في بنكه مقابل حساب الإدارة
    // يُطابق بالرقم المرجعي في البيان، أو بنفس المبلغ خلال 3 أيام، ويُنقل من «الحسابات الجارية» إلى التحصيل (تحصيل الإدارة)
    function cfBrColl(from, to, out, sysE) {
      var cs = {}, inter = interIds(), G = [], add = [], mk = {};
      cashIds().forEach(function (x) { cs[x] = 1; });
      var cfE = {}; out.forEach(function (o) { if (o.sc && o.v > 0 && isCustK(o.k) && sysE[o.e].cus[o.a]) cfE[o.e] = (cfE[o.e] || 0) + o.v; });
      Object.keys(sysE).forEach(function (e) { var x = sysE[e], r = x.amt - (cfE[e] || 0); if (r > 0.0005) G.push({ e: e, r: r, d: x.l.d, c: x.l.cmain, refs: String(x.l.ed || '').match(/\d{9,}/g) || [] }); });
      if (!G.length) return add;
      var dd = function (a, b) { return Math.abs(new Date(a) - new Date(b)) / 864e5; };
      out.forEach(function (o) {
        if (o.k !== 'br' || o.v <= 0 || !inter[o.a]) return;
        var key = o.e + '|' + o.a; if (mk[key]) return; mk[key] = 1;
        var m = 0;
        (F.D.byEntry[o.e] || []).forEach(function (l) {
          if (l.a !== o.a || !(l.cr > 0.0005)) return;
          var t = String(l.ld || '') + ' ' + String(l.ld ? '' : l.ed || ''), g = null;
          G.forEach(function (x) { if (!g && x.r > 0.0005 && Math.abs(x.r - l.cr) < 0.01 && x.refs.some(function (rf) { return t.indexOf(rf) >= 0; })) g = x; });
          if (!g) G.forEach(function (x) { if (!g && x.r > 0.0005 && Math.abs(x.r - l.cr) < 0.01 && !x.refs.length && dd(x.d, l.d) <= 3) g = x; });
          if (!g) return;
          g.r = 0; m += l.cr;
          add.push({ e: o.e, d: o.d, no: o.no, bt: o.bt, btn: o.btn, ed: (l.ld || o.ed) + ' · تحصيل للإدارة (سند الإدارة ' + ((sysE[g.e].l.btn || '') + ' ' + (sysE[g.e].l.no || '')) + ')', a: g.c, v: l.cr, k: 'cust', sc: 1, gaE: g.e });
        });
        if (m > 0.0005) o.v -= m;
      });
      return add;
    }
    function cfSysColl(from, to) {
      var key = 'cfsc:' + from + to; if (F.cache[key]) return F.cache[key];
      var e = {}, tot = 0; collLines(from, to).forEach(function (c) { var x = e[c.e] || (e[c.e] = { amt: 0, cus: c.cus, l: c }); x.amt += c.amt; tot += c.amt; });
      return (F.cache[key] = { e: e, tot: tot });
    }
    // مطابقة بند التحصيل في القائمة مع التحصيل في لوحة المؤشرات، لكل قيد
    function cfCollRec(from, to) {
      var SC = cfSysColl(from, to), L = cfItems(from, to), cfE = {}, rows = [], inCf = 0;
      L.forEach(function (o) { if (o.gaE) { cfE[o.gaE] = (cfE[o.gaE] || 0) + o.v; return; } if (o.sc && o.v > 0 && isCustK(o.k) && SC.e[o.e] && SC.e[o.e].cus[o.a]) cfE[o.e] = (cfE[o.e] || 0) + o.v; });
      Object.keys(SC.e).forEach(function (e) { var s = SC.e[e], c = Math.min(cfE[e] || 0, s.amt); inCf += c; if (s.amt - c > 0.0005) rows.push({ e: e, l: s.l, sys: s.amt, cf: c, gap: s.amt - c }); });
      return { sys: SC.tot, cf: inCf, gap: SC.tot - inCf, rows: rows };
    }
    function cashBal(d) { return d ? balance(cashIds(), null, d).close : 0; }
    // الطريقة غير المباشرة: صافي الربح + التغير في كل حساب غير نقدي (من نفس القيود، بلا القيود الافتتاحية)
    function cfIndirect(from, to) {
      var cs = {}, np = 0, ch = {}, per = {};
      cashIds().forEach(function (x) { cs[x] = 1; });
      T().jl.forEach(function (l) {
        if (l.d < from || l.d > to || l.bt === '11' || cs[l.a]) return;
        var a = acc(l.a), v = l.cr - l.dr;
        if (a && (a.pl || a.rootCode === '3' || a.rootCode === '4')) { np += v; return; }
        var k = cfClass(l.a); ch[k] = (ch[k] || 0) + v; per[l.a] = (per[l.a] || 0) + v;
      });
      return { np: np, ch: ch, per: per };
    }
    function cfSummary(from, to) {
      var L = cfItems(from, to), g = {}, inn = 0, out = 0;
      L.forEach(function (o) { var r = g[o.k] || (g[o.k] = { k: o.k, inn: 0, out: 0, n: {}, acc: {} }), da = brDisp(o.a); if (o.v > 0) { r.inn += o.v; inn += o.v; } else { r.out -= o.v; out -= o.v; } r.n[o.e] = 1; r.acc[da] = (r.acc[da] || 0) + o.v; });
      var open = cashBal(addD(from, -1)), close = cashBal(to);
      var cs = {}; cashIds().forEach(function (x) { cs[x] = 1; });
      var opn = sum(T().jl.filter(function (l) { return l.bt === '11' && l.d >= from && l.d <= to && cs[l.a]; }), function (l) { return l.dr - l.cr; });
      var R0 = { g: g, inn: inn, out: out, net: inn - out, open: open + opn, opn: opn, close: close, L: L };
      cfBrCollView(R0, from, to);
      return R0;
    }
    // عرض «الإدارة العامة»: تحصيل كل فرع له دفاتر في المنظومة (مثل فرع طرابلس) يظهر تحصيلاً بإجماليه كما في تقييم النشاط،
    // ويقابله سطر «ما احتفظ به الفرع أو صرفه من تحصيله» = تحصيله − صافي ما حوّله للإدارة؛ فصافي النقدية لا يتغير
    function cfBrCollView(R0, from, to) {
      R0.brv = [];
      if (F.D.br !== '') return;
      var sysB = {}; branches().forEach(function (b) { if (b.code) sysB[nrmName(b.name)] = b; });
      brList().forEach(function (b) {
        var sb = sysB[nrmName(b.n)], x = R0.g[b.k]; if (!sb) return;
        var tc = withBr(sb.code, function () { return collections(from, to); }), net = x ? x.inn - x.out : 0;
        if (!(tc > 0.0005) && !x) return;
        var kc = 'brcol' + b.k.slice(3), kr = 'brret' + b.k.slice(3);
        CF_CLS[kc] = ['op', 'تحصيل ' + b.n + ' من عملائه', 'بقاعدة التحصيل نفسها في دفاتر ' + b.n + ' (مثل لوحة المؤشرات)؛ الفرع يورّد تحصيله للإدارة'];
        CF_CLS[kr] = ['op', 'ناقص: ما احتفظ به ' + b.n + ' أو صرفه من تحصيله', 'تحصيل الفرع − صافي ما حوّله للإدارة نقداً (' + fm(net) + '): صرفه الفرع عن الإدارة أو على نشاطه أو بقي رصيداً لديه'];
        [kc, kr].forEach(function (k, j) { if (CF_ORDER.indexOf(k) < 0) CF_ORDER.splice(CF_ORDER.indexOf('cust') + 1 + j, 0, k); });
        if (x) { R0.inn -= x.inn; R0.out -= x.out; delete R0.g[b.k]; }
        R0.g[kc] = { k: kc, inn: tc, out: 0, n: {}, acc: {}, syn: 1 };
        R0.g[kr] = { k: kr, inn: 0, out: tc - net, n: {}, acc: {}, syn: 1 };
        if (tc - net < 0) { R0.g[kr].out = 0; R0.g[kr].inn = net - tc; }
        R0.inn += tc + R0.g[kr].inn; R0.out += R0.g[kr].out;
        R0.brv.push({ b: b, code: sb.code, tc: tc, net: net, xin: x ? x.inn : 0, xout: x ? x.out : 0, kc: kc, kr: kr });
      });
    }

    /* ---------- أدوات العرض ---------- */
    function evMonths(from, to) { var ms = [], m = from.slice(0, 7); while (m <= to.slice(0, 7)) { ms.push(m); m = addD(monthEnd(m), 1).slice(0, 7); } return ms; }
    function evClip(m, from, to) { var a = m + '-01', b = monthEnd(m); return [a < from ? from : a, b > to ? to : b]; }
    var CF_NOTE = 'النقدية = الصناديق والبنوك المعرّفة وكل حسابات المصارف والحوالات والمعاملات المعلقة في الدليل · كل مبلغ دخل أو خرج منها يُنسب بدقة للحساب المقابل في نفس القيد · التحويل بين حسابين نقديين لا يُحسب · القيود الافتتاحية ضمن رصيد أول المدة';

    R.cf_direct = { cat: 'eval', year: true, name: 'قائمة التدفقات النقدية — الطريقة المباشرة', desc: 'من أين جاءت النقدية وأين صُرفت: تشغيلية واستثمارية وتمويلية، بالبنود أو بالحسابات أو شهرياً، مع رصيد أول وآخر المدة',
      params: ['period'],
      sel: [['view', 'العرض', [['sum', 'القائمة (ملخص)'], ['acc', 'تفصيلي: كل بند وحساباته'], ['month', 'شهرياً: بند × شهر'], ['cash', 'حسابات النقدية المحسوبة']]]],
      run: function (p) {
        var view = p.view || 'sum', S0 = cfSummary(p.from, p.to);
        var rcAdj = rcSum(p.from, p.to, 'coll') - rcSum(p.from, p.to, 'zahra') - rcSum(p.from, p.to, 'exp') + rcSum(p.from, p.to, 'oin') - rcSum(p.from, p.to, 'oout');
        var kpis = [{ l: 'رصيد النقدية أول المدة', v: S0.open, t: 'money', s: Math.abs(S0.opn) > 0.0005 ? 'دفتري قبل التسوية' : '' }, { l: 'صافي التدفق النقدي', v: S0.net, t: 'money', bad: S0.net < 0, s: 'داخل ' + fk(S0.inn) + ' · خارج ' + fk(S0.out) }, { l: 'رصيد النقدية آخر المدة', v: S0.close, t: 'money' }];
        var opNet = 0; CF_ORDER.forEach(function (k) { var r = S0.g[k]; if (r && CF_CLS[k][0] === 'op') opNet += r.inn - r.out; });
        kpis.splice(2, 0, { l: 'صافي التدفق التشغيلي', v: opNet, t: 'money', bad: opNet < 0 });
        var base = { kpis: kpis, note: CF_NOTE + (Math.abs(rcAdj) > 0.0005 ? ' · بنود التسوية المصرفية غير المقيدة في الفترة: ' + fm(rcAdj) + ' (تظهر في التقرير المطبوع وفي «بنود التسوية غير المقيدة»)' : ''), printDoc: function () { return cfDocHTML(p); } };
        if (view === 'cash') {
          var rows0 = cashIds().map(function (id) { var b = balance([id], p.from, p.to); return { code: (acc(id) || {}).code, name: accName(id), kind: cashBankKind(id) || 'صندوق', open: b.open, dr: b.dr, cr: b.cr, close: b.close, _acc: id, _dr: 'cash1:' + id }; })
            .filter(function (r) { return Math.abs(r.open) + r.dr + r.cr > 0.0005; }).sort(function (a, b) { return String(a.code).localeCompare(String(b.code)); });
          var c0 = [C('code', 'الرمز'), C('name', 'الحساب'), C('kind', 'النوع'), C('open', 'أول المدة', 'money'), C('dr', 'داخل', 'money'), C('cr', 'خارج', 'money'), C('close', 'آخر المدة', 'money')];
          var abm = {}; abList().forEach(function (x) { abm[x.a] = x; });
          if (Object.keys(abm).length) { rows0.forEach(function (r) { var x = abm[r._acc]; if (x) { r.ad = x.d; r.av = x.v; r.abk = x.bk; r.adf = x.diff; } }); c0 = c0.concat([C('ad', 'تاريخ كشف المصرف'), C('av', 'الرصيد حسب كشف المصرف', 'money')]); }
          var t0 = sumRow(rows0, c0); t0.ad = ''; return withNote(Object.assign(base, { title: 'حسابات النقدية المحسوبة في التدفقات', cols: c0, rows: rows0, total: t0 }), p);
        }
        if (view === 'month') {
          var ms = evMonths(p.from, p.to), M = {};
          ms.forEach(function (m) { var r = evClip(m, p.from, p.to); M[m] = cfSummary(r[0], r[1]); });
          var rows = [], line = function (o) { rows.push(o); };
          line({ name: 'رصيد النقدية أول الشهر', _b: true, _dr: 'open' }); ms.forEach(function (m) { rows[0]['m' + m] = M[m].open; }); rows[0].tot = S0.open;
          CF_SEC.forEach(function (sec) {
            var ks = CF_ORDER.filter(function (k) { return CF_CLS[k][0] === sec[0] && S0.g[k]; }); if (!ks.length) return;
            var h = { name: sec[1], _b: true, _hl: true, _dr: 'sec:' + sec[0] }; rows.push(h);
            ks.forEach(function (k) { var r = { name: CF_CLS[k][1], _lvl: 1, _dr: 'cls:' + k }; ms.forEach(function (m) { var g = M[m].g[k]; r['m' + m] = g ? g.inn - g.out : 0; }); r.tot = S0.g[k].inn - S0.g[k].out; rows.push(r); });
            ms.forEach(function (m) { h['m' + m] = sum(ks, function (k) { var g = M[m].g[k]; return g ? g.inn - g.out : 0; }); }); h.tot = sum(ks, function (k) { return S0.g[k].inn - S0.g[k].out; });
          });
          var nt = { name: 'صافي التدفق النقدي', _b: true, _dr: 'net' }, cl = { name: 'رصيد النقدية آخر الشهر', _b: true, _hl: true, _dr: 'close' };
          ms.forEach(function (m) { nt['m' + m] = M[m].net; cl['m' + m] = M[m].close; }); nt.tot = S0.net; cl.tot = S0.close; rows.push(nt, cl);
          return withNote(Object.assign(base, { title: 'التدفقات النقدية شهرياً', cols: [C('name', 'البند')].concat(ms.map(function (m) { return C('m' + m, monthLabel(m), 'money'); }), [C('tot', 'الإجمالي', 'money')]), rows: rows }), p);
        }
        var rows2 = [{ name: 'رصيد النقدية أول المدة', net: S0.open, _b: true, _dr: 'open' }]; if (Math.abs(S0.opn) > 0.0005) rows2.push({ name: '    ' + CF_OPEN_NOTE, _lvl: 1, _dr: 'open' });
        CF_SEC.forEach(function (sec) {
          var ks = CF_ORDER.filter(function (k) { return CF_CLS[k][0] === sec[0] && S0.g[k]; });
          if (!ks.length) return;
          var si = 0, so = 0; ks.forEach(function (k) { si += S0.g[k].inn; so += S0.g[k].out; });
          rows2.push({ name: sec[1], inn: si, out: so, net: si - so, _b: true, _hl: true, _dr: 'sec:' + sec[0] });
          ks.forEach(function (k) {
            var g = S0.g[k];
            if (k === 'cust' && S0.brv.length) rows2.push({ name: 'إجمالي التحصيل (الإدارة العامة + الفروع)', inn: g.inn + sum(S0.brv, 'tc'), out: g.out, net: g.inn - g.out + sum(S0.brv, 'tc'), _lvl: 1, _b: true, _dr: 'crec:all' });
            rows2.push({ name: k === 'cust' && S0.brv.length ? 'تحصيل الإدارة العامة' : CF_CLS[k][1], inn: g.inn, out: g.out, net: g.inn - g.out, n: Object.keys(g.n).length, _lvl: 1, _b: view === 'acc', _dr: 'cls:' + k });
            if (view === 'acc') Object.keys(g.acc).sort(function (a, b) { return Math.abs(g.acc[b]) - Math.abs(g.acc[a]); }).forEach(function (a) {
              var v = g.acc[a]; rows2.push({ name: accName(a) + ' (' + (acc(a) || {}).code + ')', net: v, inn: v > 0 ? v : '', out: v < 0 ? -v : '', _lvl: 2, _acc: a, _dr: 'cacc:' + a });
            });
          });
        });
        rows2.push({ name: 'صافي التدفق النقدي للفترة', inn: S0.inn, out: S0.out, net: S0.net, _b: true, _dr: 'net' }, { name: 'رصيد النقدية آخر المدة', net: S0.close, _b: true, _dr: 'close' });
        var CR = cfCollRec(p.from, p.to);
        var viaBr = sum(S0.L.filter(function (o) { return o.viaBr && o.k === 'cust'; }), 'v');
        rows2.push({ name: 'مطابقة التحصيل مع لوحة المؤشرات', _b: true, _hl: true, _dr: 'crec:all' }, { name: 'التحصيل في المنظومة (نفس رقم لوحة المؤشرات)', net: CR.sys, _lvl: 1, _dr: 'crec:all' }, { name: 'بند التحصيل في هذه القائمة' + (Math.abs(CR.gap) < 0.5 ? ' ✓ مطابق' : ''), net: CR.cf, _lvl: 1, _dr: 'crec:in' });
        S0.brv.forEach(function (v) { rows2.push({ name: 'تحصيل ' + v.b.n + ' (من دفاتره)', net: v.tc, _lvl: 1, _dr: 'cls:' + v.kc }); });
        if (S0.brv.length) rows2.push({ name: 'إجمالي التحصيل (مثل تقييم النشاط)', net: CR.sys + sum(S0.brv, 'tc'), _lvl: 1, _b: true });
        if (viaBr > 0.5) rows2.push({ name: 'منه تحصيل للإدارة استلمه فرع ثم حوّله ضمن تحويلاته (طُرح من بند الفرع)', net: viaBr, _lvl: 2, _dr: 'crec:via' });
        if (Math.abs(CR.gap) > 0.5) rows2.push({ name: F.D.br === '' ? 'تحصيل للإدارة دخل حساب الفرع (استلمه الفرع) أو حساباً غير نقدي' : 'تحصيل للإدارة غير نقدي (لم يدخل بنكاً ولا صندوقاً)', net: CR.gap, _lvl: 1, _dr: 'crec:gap' });
        var cols2 = [C('name', 'البند'), C('inn', 'داخل', 'money'), C('out', 'خارج', 'money'), C('net', 'الصافي', 'money'), C('n', 'عدد القيود', 'int')];
        return withNote(Object.assign(base, { title: 'قائمة التدفقات النقدية — الطريقة المباشرة', cols: cols2, rows: rows2 }), p);
      } };

    var IND_LBL = { cust: 'النقص (الزيادة) في مديونية العملاء', zahra: 'الزيادة (النقص) في المستحق لشركة الزهراء', supp: 'الزيادة (النقص) في المستحق للموردين الآخرين', stock: 'النقص (الزيادة) في المخزون',
      adv: 'النقص (الزيادة) في السلف والعُهد', oca: 'النقص (الزيادة) في الأرصدة المدينة الأخرى', ocl: 'الزيادة (النقص) في الأرصدة الدائنة الأخرى', fixed: 'شراء الأصول الثابتة (صافي)',
      br: 'صافي الحسابات الجارية مع الفروع والإدارة', eq: 'رأس المال والشركاء والقروض', exp: 'تسويات أخرى', sales: 'تسويات أخرى' };
    R.cf_indirect = { cat: 'eval', year: true, name: 'قائمة التدفقات النقدية — الطريقة غير المباشرة', desc: 'تبدأ بصافي الربح وتسوّيه بالتغير في العملاء والمخزون والموردين والسلف حتى تصل لصافي التغير في النقدية',
      params: ['period'],
      run: function (p) {
        var I = cfIndirect(p.from, p.to), S0 = cfSummary(p.from, p.to), rows = [];
        rows.push({ name: 'صافي الربح (الخسارة) للفترة', v: I.np, _b: true, _hl: true, _dr: 'np' });
        var tot = I.np;
        CF_SEC.forEach(function (sec) {
          var ks = CF_ORDER.filter(function (k) { return CF_CLS[k][0] === sec[0] && Math.abs(I.ch[k] || 0) > 0.0005; });
          if (sec[0] === 'op') { rows.push({ name: 'تسويات رأس المال العامل:', _b: true, _dr: 'isec:op' }); }
          else if (ks.length) rows.push({ name: sec[1], _b: true, _hl: true, v: sum(ks, function (k) { return I.ch[k]; }), _dr: 'isec:' + sec[0] });
          ks.forEach(function (k) { rows.push({ name: IND_LBL[k] || CF_CLS[k][1], v: I.ch[k], _lvl: 1, _dr: 'ich:' + k }); tot += I.ch[k]; });
          if (sec[0] === 'op') rows.push({ name: 'صافي التدفق من الأنشطة التشغيلية', v: I.np + sum(ks, function (k) { return I.ch[k]; }), _b: true, _hl: true, _dr: 'isec:op' });
        });
        rows.push({ name: 'صافي التغير في النقدية', v: tot, _b: true, _dr: 'net' });
        rows.push({ name: 'رصيد النقدية أول المدة', v: S0.open, _dr: 'open' }); if (Math.abs(S0.opn) > 0.0005) rows.push({ name: '    ' + CF_OPEN_NOTE, _lvl: 1, _dr: 'open' });
        var diff = S0.open + tot - S0.close;
        return withNote({ title: 'قائمة التدفقات النقدية — الطريقة غير المباشرة', cols: [C('name', 'البند'), C('v', 'المبلغ', 'money')], rows: rows, total: { name: 'رصيد النقدية آخر المدة', v: S0.open + tot, _b: true },
          kpis: [{ l: 'صافي الربح', v: I.np, t: 'money', bad: I.np < 0 }, { l: 'صافي التغير في النقدية', v: tot, t: 'money', bad: tot < 0 }, { l: 'رصيد آخر المدة', v: S0.close, t: 'money' }],
          note: 'العلامة الموجبة = نقدية داخلة، والسالبة = خارجة. زيادة مديونية العملاء أو المخزون تحجز نقدية (سالب)، وزيادة المستحق للموردين توفر نقدية (موجب) · ' + (Math.abs(diff) < 1 ? 'تتطابق مع الطريقة المباشرة ✓' : 'فرق عن الطريقة المباشرة: ' + fm(diff)),
          printDoc: function () { return cfDocHTML(p); } }, p);
      } };

    /* ---------- موقف الشركة تجاه شركة الزهراء ---------- */
    // يناير 2026 من Odoo: رصيد 31/12/2025 + مشتريات يناير − مرتجعاته = الرصيد الافتتاحي في سراج (31/01/2026)، فيُقفل أحدهما الآخر
    function zData(from, to) {
      var ids = zahraIds(), root = payDefAcc(), D = { ids: ids, root: root, acc: {}, m: {}, L: { opn: [], purch: [], othC: [], ret: [], othD: [] } };
      var it = function (k, l, v) { D.L[k].push({ e: l.e, d: l.d, no: l.no, btn: l.btn || '', a: l.a, v: v, ed: l.ld || l.ed || '' }); };
      if (!ids.length) return D;
      var openB = -balance(ids, null, addD(from, -1)).close, P = payItems(root, from, to);
      var t = { open: openB, purch: 0, ret: 0, pay: 0, othC: 0, othD: 0, opn: 0 }, M = {}, mo = function (d) { var k = d.slice(0, 7); return M[k] || (M[k] = { m: k, purch: 0, ret: 0, pay: 0, othC: 0, othD: 0, opn: 0 }); };
      var pk = {}; P.forEach(function (o) { var k = o.e + '|' + o.a; pk[k] = (pk[k] || 0) + o.v; });
      ids.forEach(function (id) {
        var A = D.acc[id] = { open: -balance([id], null, addD(from, -1)).close, purch: 0, ret: 0, pay: 0, othC: 0, othD: 0, opn: 0 };
        var dE = {};
        (F.D.byAcc[id] || []).forEach(function (l) {
          if (l.d < from || l.d > to) return;
          var m = mo(l.d);
          if (l.bt === '11' && !l.rv) { var v0 = l.cr - l.dr; A.opn += v0; t.opn += v0; m.opn += v0; it('opn', l, v0); return; }
          if (l.cr > 0.0005) { if (l.bt === '9') { A.purch += l.cr; t.purch += l.cr; m.purch += l.cr; it('purch', l, l.cr); } else { A.othC += l.cr; t.othC += l.cr; m.othC += l.cr; it('othC', l, l.cr); } }
          if (l.dr > 0.0005) { if (l.bt === '4') { A.ret += l.dr; t.ret += l.dr; m.ret += l.dr; it('ret', l, l.dr); } else { dE[l.e] = (dE[l.e] || 0) + l.dr; (dE._l = dE._l || {})[l.e] = l; } }
        });
        // المدين غير المرتجع: ما اعتبره تقرير المدفوعات دفعة يُحسب مدفوعات، والباقي (رد قيمة وتحويل داخلي) قيود مدينة أخرى
        Object.keys(dE).filter(function (e) { return e !== '_l'; }).forEach(function (e) {
          var pv = Math.min(pk[e + '|' + id] || 0, dE[e]), ov = dE[e] - pv, d0 = (F.D.byEntry[e] || [{}])[0].d || from, m = mo(d0);
          A.pay += pv; t.pay += pv; m.pay += pv; A.othD += ov; t.othD += ov; m.othD += ov; if (ov > 0.0005) it('othD', dE._l[e], ov);
        });
      });
      if (F.janOn) {
        // قيد إقفال طبقة Odoo والقيد الافتتاحي في سراج متعاكسان: لا يظهران في التفاصيل. وتُفصل حركة يناير لعرضها خطوة خطوة
        ids.forEach(function (id) { if (Math.abs(D.acc[id].opn) < 0.005) { D.L.opn = D.L.opn.filter(function (o) { return o.a !== id; }); } });
        var oj = {}; ids.forEach(function (id) { (F.D.byAcc[id] || []).forEach(function (l) { if (l.oj) oj[l.e] = 1; }); });
        var jf = function (o) { return oj[o.e]; }, jp = D.L.purch.filter(jf), jr = D.L.ret.filter(jf);
        if (from <= JAN_FROM && to >= JAN_END && jp.length) { D.oj = oj; D.jan = { open: t.open, purch: sum(jp, 'v'), ret: sum(jr, 'v'), rev: sum(D.L.othC.filter(jf), 'v'), pay: sum(P.filter(jf), 'v'), n: jp.length, nr: jr.length, src: (((janData() || {}).open || []).filter(function (o) { return o[2]; })[0] || [])[2] || 'Odoo' }; D.jan.net = D.jan.purch - D.jan.ret; D.jan.close = D.jan.open + D.jan.net + D.jan.rev - D.jan.pay; }
      }
      t.close = t.open + t.opn + t.purch - t.ret - t.pay + t.othC - t.othD;
      Object.keys(D.acc).forEach(function (id) { var A = D.acc[id]; A.close = A.open + A.opn + A.purch - A.ret - A.pay + A.othC - A.othD; });
      var run = t.open; D.months = evMonths(from, to).map(function (k) { var m = M[k] || { m: k, purch: 0, ret: 0, pay: 0, othC: 0, othD: 0, opn: 0 }; m.open = run; run += m.opn + m.purch - m.ret - m.pay + m.othC - m.othD; m.close = run; return m; });
      D.t = t; D.P = P;
      D.via = {}; P.forEach(function (o) { D.via[o.via] = (D.via[o.via] || 0) + o.v; });
      D.rcP = rcSum(from, to, 'zahra'); D.rcB = rcSum(from, to, 'zbr'); D.rc = D.rcP + D.rcB; D.offIds = zOffIds(); D.off = D.offIds.length ? balance(D.offIds, null, to).close : 0; D.adj = t.close - D.rc - D.off;
      return D;
    }
    /* بطاقات موقف الزهراء: مسار الرصيد، ثم المشتريات والمدفوعات (مع الزهراء) والمبيعات والتحصيلات (مصدر السداد) */
    // نوع حركة التحصيل: نقدي أو مصرفي، و«غير مفصّل» لمبلغ يناير المسجل في Odoo جملةً واحدة
    function zcKind(x) { return x.kind === 'نقدي' ? 'cash' : /بلا تفصيل/.test(x.ed || '') ? 'lump' : 'bank'; }
    // مصدر حركة التحصيل: طبقة يناير (الميزان إن كانت مفصّلة، وإلا Odoo) أو سراج
    function zcSrc(x) { return String(x._e).indexOf('990000') === 0 ? 'jan' : 'srj'; }
    function zcSrcN(s) { return s === 'srj' ? 'سراج' : (((janData() || {}).coll || [])[0] || [])[4] ? 'الميزان' : ZSRC.odo; }
    // أين دخل المبلغ في يناير
    function zcDest(x) { var e = String(x.ed || ''), w = e.split(' · ')[1] || ''; return zcSrc(x) === 'srj' ? 'سندات قبض سراج بتاريخ يناير' : /· نقدي$/.test(e) ? 'نقدية الخزينة' : /الحاج رشيد/.test(e) ? 'حساب الحاج رشيد' : /ركان|راكان/.test(w) ? (/^بطاقة/.test(w) ? 'بطاقة راكان (المتحد)' : 'مصارف راكان (حوالات)') : /بلا تفصيل|الموجودة في المصارف/.test(e) ? e : 'مصارف الزهراء (حوالات وبطاقات)'; }
    function zvKind(o) { return String(o.via).indexOf('مصرفي') === 0 ? 'bank' : o.via === 'نقدي' ? 'cash' : 'oth'; }
    /* مصدر كل رقم في البطاقات: سراج، أو كشف الميزان، أو Odoo (طبقة يناير). كل عنصر: { s المصدر، d التاريخ، v القيمة بإشارتها، it البند، o السطر } */
    var ZSRC = { srj: 'سراج', miz: 'الميزان', odo: 'Odoo / الميزان' };
    function zSrcItems(p, Z, cat) {
      var t = Z.t, jn = Z.jan, oj = Z.oj || {}, L = [], add = function (A, it, sg, js) { A.forEach(function (o) { L.push({ s: oj[o.e] ? js : 'srj', d: o.d, v: sg * o.v, it: it, o: o }); }); };
      if (cat === 'purch' || cat === 'acct') { add(Z.L.purch, 'فواتير الشراء', 1, 'odo'); add(Z.L.ret, 'المرتجعات', -1, 'odo'); }
      if (cat === 'pay') ['cash', 'bank', 'oth'].forEach(function (k, i) { add(Z.P.filter(function (o) { return zvKind(o) === k; }), ['نقدي', 'حوالات وصكوك مصرفية', 'خصومات وتسويات'][i], 1, 'miz'); });
      if (cat === 'acct') {
        if (Math.abs(t.open) > 0.0005) L.unshift({ s: jn ? (jn.src === 'الميزان' ? 'miz' : 'odo') : 'srj', d: '', v: t.open, it: 'الرصيد أول الفترة' });
        add(Z.L.opn.filter(function (o) { return !jn || Math.abs(Z.acc[o.a].opn) > 0.005; }), jn ? 'رصيد حساب السلف الافتتاحي' : 'أرصدة افتتاحية', 1, 'miz');
        add(Z.L.othC.filter(function (o) { return oj[o.e]; }), 'إعادة تقييم المخزون', 1, 'miz'); add(Z.L.othC.filter(function (o) { return !oj[o.e]; }), 'قيود دائنة أخرى', 1, 'miz');
        add(Z.P, 'المدفوعات', -1, 'miz'); add(Z.L.othD, 'قيود مدينة أخرى', -1, 'miz');
      }
      if (cat === 'sales') facts('s', p.from, p.to, null).forEach(function (x) { L.push({ s: x.v.oj ? 'odo' : 'srj', d: x.v.d, v: x.s * x.val, it: x.s > 0 ? 'فواتير البيع' : 'المرتجعات', inv: x.v }); });
      if (cat === 'stock') {
        var SK = stkData(p.from, p.to), N = { purch: 'المشتريات', ret: 'مرتجعات الشراء', cogs: 'تكلفة المبيعات', sret: 'تكلفة مرتجعات المبيعات', iss: 'إخراج: تالف ودعاية وغيره', opn: jn ? 'فرق افتتاحي سراج عن Odoo' : 'بضاعة أول المدة', oth: 'قيود أخرى' };
        if (Math.abs(SK.open) > 0.0005) L.push({ s: jn ? 'odo' : 'srj', d: '', v: SK.open, it: 'المخزون أول الفترة' });
        SK.L.forEach(function (x) { L.push({ s: x.l.oj && x.k !== 'opn' ? 'odo' : 'srj', d: x.d, v: x.v, it: N[x.k], o: x.l }); });
      }
      return L;
    }
    /* بطاقات موقف الزهراء بنمط واحد: مجموعة لكل مصدر، ثم مجموعها، ثم النتيجة في آخر سطر.
     * سطر البطاقة: { st المجموعة (المصدر أو المرحلة)، tn النوع (up سراج، sub مجموع، fin النتيجة)، l البند، v المبلغ، nt العمود الأخير (الفترة أو المصدر)، ks المصدر في Excel، dr التفصيل } */
    function zPanelData(p, Z) {
      var t = Z.t, jn = Z.jan, m0 = Z.months[0] || { close: t.close }, split = p.from <= JAN_FROM && p.to > JAN_END, dm = function (d) { return d.slice(8, 10) + '/' + d.slice(5, 7) + '/' + d.slice(0, 4); };
      var CR = actColl(p).rows || [], brs = brList(), sA = salesStats(p.from, p.to), SKc = evStockBook(p.to) || 0, net = t.purch - t.ret, start = t.open + t.opn, who = F.D.br === '' ? 'الإدارة العامة' : F.D.br === '*' ? 'كل الجهات' : brName(F.D.br || '');
      var srcs = CR.map(function (x) { return x.src; }).filter(function (v, i, a) { return a.indexOf(v) === i; }), collT = sum(CR, 'v'), isJ = function (x) { return x.d <= JAN_END; };
      var st = jn ? [{ l: 'الرصيد في 31/12/2025', v: jn.open, dr: 'z:open' }, { l: 'الرصيد في 31/01/2026', v: split ? m0.close : jn.close, dr: split ? 'zm:2026-01' : 'z:ja', s: split && Math.abs(m0.close - jn.close) > 0.0005 ? 'مع سندات سراج في 31/01 · الميزان ' + fm(jn.close) : '' }] : [{ l: 'الرصيد أول المدة', v: start, dr: 'z:open' }];
      st.push({ l: 'المستحق الآن حسب الدفاتر', v: t.close, dr: 'z:close', hero: 1, s: dm(p.to) });
      var hasAdj = Math.abs(Z.rc) + Math.abs(Z.off) > 0.0005, adjK = Math.abs(Z.off) > 0.0005 ? 'z:off' : 'z:rc';
      if (hasAdj) st.push({ l: 'المستحق بعد التسويات', v: Z.adj, dr: adjK, s: 'بعد خصم ' + fk(Z.rc + Z.off) });
      var op0 = jn ? jn.open : start, adv = jn ? start - jn.open : 0, oth = t.close - start - net + t.pay;
      var eq = [['الرصيد الافتتاحي', op0], ['رصيد حساب السلف', adv], ['صافي المشتريات', net], ['المدفوعات', -t.pay], [jn ? 'إعادة التقييم والقيود الأخرى' : 'قيود أخرى', oth]].filter(function (x, i) { return !i || Math.abs(x[1]) > 0.0005; });
      var names = function (M) { return ['miz', 'odo', 'srj'].filter(function (k) { return M.some(function (x) { return x.s === k; }); }).map(function (k) { return ZSRC[k]; }); }, big = function (v) { return Math.abs(v) > 0.0005; };
      // بطاقات الحركة: مجموعة لكل مصدر، وفي كل مجموعة سطر لكل بند وفترة ثم مجموعها
      var flow = function (cat, L, defs, word, fin) {
        var o = [], gs = ['miz', 'odo', 'srj'].filter(function (k) { return L.some(function (x) { return x.s === k; }); });
        gs.forEach(function (k) {
          var G = L.filter(function (x) { return x.s === k; }), n0 = o.length, cs = k === 'srj' ? 'srj' : 'jan';
          defs.forEach(function (d) {
            var M = G.filter(function (x) { return x.it === d[1]; });
            (split ? [['j', 'يناير', M.filter(isJ)], ['r', 'باقي الفترة', M.filter(function (x) { return !isJ(x); })]] : [['a', '', M]]).forEach(function (q) {
              var v = sum(q[2], 'v'); if (big(v)) o.push({ st: ZSRC[k], tn: k === 'srj' ? 'up' : '', l: d[0], v: v, nt: q[1], ks: ZSRC[k] + (q[1] ? ' · ' + q[1] : ''), dr: cat === 'coll' ? 'zq:coll:' + q[0] + ':' + d[2] + '+' + cs : 'zq:' + cat + ':li:' + q[0] + '|' + d[1] + '|' + k, jan: q[0] === 'j' });
            });
          });
          if (gs.length > 1 && o.length > n0) o.push({ st: ZSRC[k], tn: 'sub', l: word + ' ' + ZSRC[k], v: sum(G, 'v'), nt: '', ks: '', dr: cat === 'coll' ? (k === 'srj' ? 'zq:coll:a:srj' : 'zq:coll:jsrc') : 'zq:' + cat + ':src' });
        });
        o.push(Object.assign({ st: word === 'صافي' ? 'الصافي' : 'المجموع', tn: 'fin', nt: '', ks: '', dr: 'zq:' + cat + ':m' }, fin)); return o;
      };
      var perX = function (L, j, q) { return split ? [['منها يناير', sum(L.filter(isJ), 'v'), j], ['باقي الفترة', sum(L.filter(function (x) { return !isJ(x); }), 'v'), q]] : []; };
      // بطاقات الأرصدة: ما قبل سراج، ثم الرصيد الذي بدأ به، ثم حركته. بلا يناير: رصيد أول الفترة ثم حركة سراج
      var DIF = 'فرق افتتاحي سراج عن Odoo';
      var bal = function (cat, L, st0, open, pre, mid, defs, fin) {
        var o = [], add = function (st, tn, ds, F, tag) { ds.forEach(function (d) { var M = F.filter(function (x) { return d[1].indexOf(x.it) >= 0; }), v = sum(M, 'v'); if (big(v) || d[2]) o.push({ st: st, tn: tn, l: d[0], v: v, nt: names(M).join(' و'), ks: names(M).join(' و'), dr: d[2] || 'zq:' + cat + ':si:' + d[1].join('+') + '|' + tag }); }); };
        if (jn) {
          var P0 = L.filter(function (x) { return x.s !== 'srj' || x.it === DIF; });
          add('قبل سراج', '', [open].concat(pre), P0, 'pre');
          o.push({ st: 'قبل سراج', tn: 'sub', l: mid, v: sum(P0, 'v'), nt: '', ks: '', dr: 'zq:' + cat + ':src' });
          add('في سراج', 'up', defs, L.filter(function (x) { return x.s === 'srj' && x.it !== DIF; }), 'srj');
        } else { add(st0, '', [open], L, 'srj'); add('في سراج', 'up', defs, L, 'srj'); }
        o.push(Object.assign({ tn: 'fin', nt: '', ks: '', dr: 'zq:' + cat + ':m' }, fin)); return o;
      };
      var LA = zSrcItems(p, Z, 'acct'), LS = zSrcItems(p, Z, 'stock'), d0 = dm(addD(p.from, -1)), opL = function (v, w) { return jn || big(v) ? w + ' في ' + d0 : w + ' الافتتاحي في سراج'; }, sO = sum(LS.filter(function (x) { return x.it === 'المخزون أول الفترة'; }), 'v');
      var acct = bal('acct', LA, 'كان علينا', [opL(t.open, 'الرصيد'), jn ? ['الرصيد أول الفترة'] : ['الرصيد أول الفترة', 'أرصدة افتتاحية'], 'z:open'],
        [['صافي مشتريات يناير', ['فواتير الشراء', 'المرتجعات']], ['إعادة تقييم المخزون', ['إعادة تقييم المخزون']], ['مدفوعات يناير', ['المدفوعات']]], 'الرصيد الذي بدأ به سراج',
        [[jn && LA.some(function (x) { return x.it === 'رصيد حساب السلف الافتتاحي'; }) ? 'السلف وقيود أخرى' : 'قيود دائنة أخرى', ['رصيد حساب السلف الافتتاحي', 'قيود دائنة أخرى']], ['صافي المشتريات', ['فواتير الشراء', 'المرتجعات']], ['المدفوعات', ['المدفوعات']], ['قيود مدينة أخرى', ['قيود مدينة أخرى']]], { st: 'أصبح علينا', l: 'المستحق للزهراء', v: t.close });
      var stock = bal('stock', LS, 'كان لدينا', [opL(sO, 'المخزون'), jn ? ['المخزون أول الفترة'] : ['المخزون أول الفترة', 'بضاعة أول المدة'], 'zq:stock:m'],
        [['صافي مشتريات يناير', ['المشتريات', 'مرتجعات الشراء']], ['تكلفة ما بيع بعد المرتجع', ['تكلفة المبيعات', 'تكلفة مرتجعات المبيعات']], ['فرق الافتتاحي بين النظامين', [DIF]]], 'المخزون الذي بدأ به سراج',
        [['صافي المشتريات', ['المشتريات', 'مرتجعات الشراء']], ['تكلفة ما بيع بعد المرتجع', ['تكلفة المبيعات', 'تكلفة مرتجعات المبيعات']], ['تالف ودعاية وغيره', ['إخراج: تالف ودعاية وغيره']], ['قيود أخرى', ['قيود أخرى']]], { st: 'بقي لدينا', l: 'المخزون الآن', v: SKc });
      var KC = { cash: 'نقدية', bank: 'حوالات وبطاقات وصكوك', lump: 'نقدية وحوالات غير مفصّلة' }, js = zcSrcN('jan') === ZSRC.odo ? 'odo' : 'miz', LP = zSrcItems(p, Z, 'purch'), LY = zSrcItems(p, Z, 'pay'), LV = zSrcItems(p, Z, 'sales');
      var LC = CR.map(function (x) { return { s: zcSrc(x) === 'srj' ? 'srj' : js, d: x.d, v: x.v, it: KC[zcKind(x)] }; });
      var brN = brs.length ? sum(brs, function (b) { return salesStats(p.from, p.to, { acc: b.codes }).net; }) : 0;
      return { st: st, eq: eq, close: t.close, pr: dm(p.from) + ' – ' + dm(p.to), g: [
        { h: 'الأرصدة: حساب الزهراء والمخزون', c: [
          { t: 'حساب شركة الزهراء', q: 'acct', s: 'كيف وصل المستحق للزهراء إلى رصيده', v: t.close, S: acct, x: hasAdj ? [['بعد التسويات', Z.adj, adjK]] : [] },
          { t: 'المخزون', q: 'stock', o: 1, s: 'مخزون ' + who + ' بالتكلفة حسب الدفاتر', v: SKc, S: stock }] },
        { h: 'مع شركة الزهراء', c: [
          { t: 'المشتريات', q: 'purch', s: 'فواتير الشراء من الزهراء بعد المرتجعات', v: net, S: flow('purch', LP, [['فواتير', 'فواتير الشراء'], ['مرتجعات', 'المرتجعات']], 'صافي', { l: 'صافي المشتريات', v: net }), x: perX(LP, 'zq:purch:j:net', 'zq:purch:r:net') },
          { t: 'المدفوعات', q: 'pay', o: 1, s: 'كل ما خُصم من المستحق كدفعات', v: t.pay, S: flow('pay', LY, [['نقدي', 'نقدي'], ['حوالات وصكوك', 'حوالات وصكوك مصرفية'], ['خصومات وتسويات', 'خصومات وتسويات']], 'مجموع', { l: 'إجمالي المدفوعات', v: t.pay }), x: perX(LY, 'zq:pay:j:all', 'zq:pay:r:all'), f: ['تغطية صافي المشتريات', pct(t.pay, net)] }] },
        { h: 'مصدر السداد: نشاط الشركة', c: [
          { t: 'المبيعات', q: 'sales', s: 'مبيعات ' + who + ' بعد المرتجعات', v: sA.net, S: flow('sales', LV, [['فواتير', 'فواتير البيع'], ['مرتجعات', 'المرتجعات']], 'صافي', { l: 'صافي المبيعات', v: sA.net }), x: perX(LV, 'zq:sales:j:all', 'zq:sales:r:all'), x2: Math.abs(brN) > 0.0005 ? [['منها للفروع', brN, 'zq:sales:a:br'], ['لعملاء آخرين', sA.net - brN, 'zq:sales:a:oth']] : [], f: ['هامش مجمل الربح', pct(sA.profit, sA.net)] },
          { t: 'التحصيلات', q: 'coll', o: 1, s: srcs.length > 1 ? 'الإدارة العامة والفروع من عملائها' : 'من العملاء', v: collT, S: flow('coll', LC, [['نقدي', KC.cash, 'cash'], ['حوالات وبطاقات وصكوك', KC.bank, 'bank'], [KC.lump, KC.lump, 'lump']], 'مجموع', { l: 'إجمالي التحصيلات', v: collT }), x: perX(LC, 'zq:coll:j:all', 'zq:coll:r:all'), x2: srcs.length > 1 ? srcs.map(function (n, i) { return [(i ? '' : 'منها ') + n, sum(CR.filter(function (x) { return x.src === n; }), 'v'), 'zq:coll:a:src' + i]; }) : [], f: ['المدفوع للزهراء نسبةً إليها', pct(t.pay, collT)] }] }
      ] };
    }
    function zPanelKpis(X) {
      var o = X.st.map(function (x) { return { l: x.l, v: x.v, t: 'money', s: x.s || '', dr: x.dr }; });
      X.g.forEach(function (g) { g.c.forEach(function (c) {
        c.S.forEach(function (r) { o.push({ l: c.t + ' — ' + r.st + ': ' + r.l, v: r.v, t: 'money', s: r.ks ? 'المصدر: ' + r.ks : r.tn === 'fin' && c.f ? c.f[0] + ' ' + c.f[1].toFixed(1) + '%' : '', dr: r.jan || r.tn === 'fin' || /:si:/.test(r.dr) ? r.dr : '' }); });
        (c.x || []).concat(c.x2 || []).forEach(function (x) { o.push({ l: c.t + ' — ' + x[0], v: x[1], t: 'money' }); });
      }); });
      return o;
    }
    function zPanelsHTML(X, lk) {
      var n = function (v) { return '<span class="zk-n" dir="ltr">' + (v < -0.0005 ? '(' + fm(-v) + ')' : fm(v)) + '</span>'; };
      var h = '<div class="zk"><div class="zk-path">' + X.st.map(function (x, i) {
        var d = i ? x.v - X.st[i - 1].v : 0;
        return '<div class="zk-st' + (x.hero ? ' hero' : '') + '" data-kdr="' + esc(x.dr) + '">' + (i ? '<i class="zk-d ' + (d > 0 ? 'up' : 'dn') + '" dir="ltr">' + (d > 0 ? '+' : '−') + fk(Math.abs(d)) + '</i>' : '') + '<span class="zk-l">' + lk(esc(x.l), x.dr) + '</span><b dir="ltr">' + fm(x.v) + '</b><small>' + esc(x.s || 'د.ل') + '</small></div>';
      }).join('') + '</div>';
      h += '<div class="zk-eq">' + X.eq.map(function (r, i) { return (i ? '<i>' + (r[1] < 0 ? '−' : '+') + '</i>' : '') + '<div><span>' + esc(r[0]) + '</span>' + n(i ? Math.abs(r[1]) : r[1]) + '</div>'; }).join('') + '<i>=</i><div class="t"><span>المستحق الآن</span>' + n(X.close) + '</div></div>';
      h += '<div class="zk-gs">' + X.g.map(function (g) {
        return '<section class="zk-g"><h3>' + esc(g.h) + '</h3><div class="zk-cs">' + g.c.map(function (c) {
          return '<div class="zk-c' + (c.o ? ' o' : '') + '" data-kdr="zq:' + c.q + ':m"><div class="zk-h"><div><span class="zk-t">' + lk(esc(c.t), 'zq:' + c.q + ':m') + '</span><span class="zk-s">' + esc(c.s) + ' · <span dir="ltr">' + esc(X.pr) + '</span></span></div><b class="zk-v" dir="ltr">' + fm(c.v) + '</b></div>' +
            '<div class="zk-ws">' + c.S.map(function (r, i) {
              var same = i && c.S[i - 1].st === r.st;
              return '<div class="zk-w ' + r.tn + (same ? ' same' : '') + '" data-kdr="' + esc(r.dr) + '"><span class="zk-k">' + (same ? '' : esc(r.st)) + '</span><span class="zk-i">' + esc(r.l) + '</span><span class="zk-a">' + lk(n(r.v), r.dr) + '</span><span class="zk-o">' + esc(r.nt) + '</span></div>';
            }).join('') + '</div>' +
            [c.x, c.x2].map(function (X1) { return (X1 || []).length ? '<div class="zk-x">' + X1.map(function (x) { return '<span>' + esc(x[0]) + ' ' + lk(n(x[1]), x[2]) + '</span>'; }).join('') + '</div>' : ''; }).join('') +
            (c.f ? '<div class="zk-f"><div><span>' + esc(c.f[0]) + '</span><b dir="ltr">' + c.f[1].toFixed(1) + '%</b></div><i><u style="width:' + Math.max(0, Math.min(100, c.f[1])).toFixed(1) + '%"></u></i></div>' : '') + '</div>';
        }).join('') + '</div></section>';
      }).join('') + '</div></div>';
      return h;
    }
    R.zahra_position = { cat: 'eval', year: true, name: 'موقف الشركة تجاه شركة الزهراء', desc: 'رصيد الزهراء (الشركة والسلف) أول المدة، والمشتريات والمرتجعات والمدفوعات، والرصيد الآن قبل وبعد المدفوعات غير المقيدة — ملخص وشهري',
      params: ['period'],
      sel: [['view', 'العرض', [['sum', 'ملخص: حركة الرصيد'], ['month', 'شهرياً'], ['acc', 'لكل حساب']]], ['app', 'التفاصيل في ملف PDF', [['no', 'الملخص فقط (روابط إلى المنظومة)'], ['yes', 'مع ملاحق التفاصيل داخل الملف']]]],
      run: function (p) {
        var Z = zData(p.from, p.to);
        if (!Z.ids.length) return emptyR('لا يوجد حساب «شركة الزهراء» في دليل هذا الفرع. اختر «الإدارة العامة».');
        var t = Z.t, view = p.view || 'sum', ms = Z.months.filter(function (m) { return m.purch + m.pay + m.ret + m.othC + m.othD + Math.abs(m.opn) > 0.0005; });
        var avgP = ms.length ? t.purch / ms.length : 0;
        var X = zPanelData(p, Z), kpis = zPanelKpis(X);
        var base = { kpis: kpis, kpiHTML: zPanelsHTML(X, function (h, k) { return k ? '<button type="button" class="zk-lk" data-kdr="' + esc(k) + '" title="اضغط لرؤية التفاصيل">' + h + '</button>' : h; }), printDoc: function () { return zDocHTML(p); }, note: 'الرصيد موجب = مستحق للزهراء على الشركة · المدفوعات كما في «مدفوعات حساب مورد» · «قيود دائنة أخرى» = مبالغ أُضيفت لحساب الزهراء بغير فواتير الشراء (مثل ما دفعته الزهراء نيابة عن الشركة) · «قيود مدينة أخرى» = رد قيمة أو تحويل بين حسابي الزهراء' };
        if (view === 'month') {
          var rows = Z.months.map(function (m) { return { _dr: 'zm:' + m.m, name: monthLabel(m.m), open: m.open + m.opn, purch: m.purch, ret: m.ret, othC: m.othC, pay: m.pay, othD: m.othD, close: m.close, cov: pct(m.pay, m.purch - m.ret) }; });
          var cols = [C('name', 'الشهر'), C('open', 'أول الشهر', 'money'), C('purch', 'المشتريات', 'money'), C('ret', 'المرتجعات', 'money'), C('othC', 'قيود دائنة أخرى', 'money'), C('pay', 'المدفوعات', 'money'), C('othD', 'قيود مدينة أخرى', 'money'), C('close', 'آخر الشهر', 'money'), C('cov', 'تغطية المدفوعات', 'pct')];
          var tt = sumRow(rows, cols); tt.open = t.open + t.opn; tt.close = t.close; tt.cov = pct(t.pay, t.purch - t.ret);
          return withNote(Object.assign(base, { title: 'موقف الشركة تجاه الزهراء — شهرياً', cols: cols, rows: rows, total: tt, chart: { type: 'bar', x: 'name', y: ['purch', 'pay'], yl: ['المشتريات', 'المدفوعات'] } }), p);
        }
        if (view === 'acc') {
          var r2 = Object.keys(Z.acc).map(function (id) { var A = Z.acc[id]; return { _dr: 'za:' + id, name: accName(id), code: (acc(id) || {}).code, open: A.open + A.opn, purch: A.purch, ret: A.ret, othC: A.othC, pay: A.pay, othD: A.othD, close: A.close, _acc: id }; });
          var c2 = [C('name', 'الحساب'), C('code', 'الرمز'), C('open', 'الرصيد الافتتاحي', 'money'), C('purch', 'المشتريات', 'money'), C('ret', 'المرتجعات', 'money'), C('othC', 'قيود دائنة أخرى', 'money'), C('pay', 'المدفوعات', 'money'), C('othD', 'قيود مدينة أخرى', 'money'), C('close', 'الرصيد', 'money')];
          var t2 = sumRow(r2, c2); t2.code = '';
          return withNote(Object.assign(base, { title: 'موقف الشركة تجاه الزهراء — لكل حساب', cols: c2, rows: r2, total: t2 }), p);
        }
        var rows3 = [
          { name: 'الرصيد أول المدة', v: t.open, _b: true, _dr: 'z:open' },
          { name: 'الأرصدة الافتتاحية لحسابي شركة الزهراء والسلف', v: t.opn, _lvl: 1, _dr: 'z:opn' },
          { name: 'يُضاف: فواتير الشراء من الزهراء', v: t.purch, _lvl: 1, _dr: 'z:purch' },
          { name: 'يُضاف: قيود دائنة أخرى', v: t.othC, _lvl: 1, _dr: 'z:othC' },
          { name: 'يُطرح: مرتجعات الشراء', v: -t.ret, _lvl: 1, _dr: 'z:ret' },
          { name: 'يُطرح: المدفوعات (سند دفع وسند قيد والصندوق)', v: -t.pay, _lvl: 1, _dr: 'z:pay' },
          { name: 'يُطرح: قيود مدينة أخرى (رد قيمة وتحويل داخلي)', v: -t.othD, _lvl: 1, _dr: 'z:othD' },
          { name: 'الرصيد المستحق للزهراء حسب الدفاتر', v: t.close, _b: true, _hl: true, _dr: 'z:close' }
        ].filter(function (r) { return r._b || Math.abs(r.v) > 0.0005; });
        if (Z.jan) rows3 = [
          { name: 'الرصيد الافتتاحي في 31/12/2025 (' + Z.jan.src + ')', v: Z.jan.open, _b: true, _dr: 'z:open' },
          { name: 'يُضاف: مشتريات يناير (Odoo / الميزان)', v: Z.jan.purch, _lvl: 1, _dr: 'z:jp' },
          { name: 'يُطرح: مرتجعات يناير (Odoo / الميزان)', v: -Z.jan.ret, _lvl: 1, _dr: 'z:jr' },
          { name: 'صافي مشتريات يناير', v: Z.jan.net, _lvl: 2, _sub: true, _dr: 'z:jn' },
          { name: 'يُضاف: تقييم المخزون بالسعر الجديد (الميزان)', v: Z.jan.rev, _lvl: 1, _dr: 'z:jc' },
          { name: 'يُطرح: مدفوعات يناير (الميزان)', v: -Z.jan.pay, _lvl: 1, _dr: 'z:jy' },
          { name: 'الرصيد في 31/01/2026 (الافتتاحي في سراج)', v: Z.jan.close, _b: true, _hl: true, _dr: 'z:ja' }
        ].filter(function (r) { return r._b || Math.abs(r.v) > 0.0005; }).concat(rows3.slice(1).map(function (r) {
          if (r._dr === 'z:opn') return Object.assign({}, r, { name: 'يُضاف: الرصيد الافتتاحي لحساب السلف' });
          if (r._dr === 'z:purch') return Object.assign({}, r, { name: 'يُضاف: فواتير الشراء — باقي الفترة', v: t.purch - Z.jan.purch, _dr: 'z:p2' });
          if (r._dr === 'z:ret') return Object.assign({}, r, { name: 'يُطرح: مرتجعات الشراء — باقي الفترة', v: -(t.ret - Z.jan.ret), _dr: 'z:r2' });
          if (r._dr === 'z:othC') return Object.assign({}, r, { v: t.othC - Z.jan.rev, _dr: 'z:c2' });
          if (r._dr === 'z:pay') return Object.assign({}, r, { name: 'يُطرح: المدفوعات في سراج من 31/01 (سند دفع وسند قيد والصندوق)', v: -(t.pay - Z.jan.pay), _dr: 'z:y2' });
          return r;
        }).filter(function (r) { return r._b || Math.abs(r.v) > 0.0005; }));
        var oi = rows3.map(function (r) { return r._dr; }).indexOf('z:opn');
        if (oi >= 0) { var subO = Object.keys(Z.acc).filter(function (id) { return Math.abs(Z.acc[id].opn) > 0.0005; }).map(function (id) { return { name: accName(id) + ' (' + ((acc(id) || {}).code || '') + ')', v: Z.acc[id].opn, _lvl: 2, _sub: true, _dr: 'zao:' + id }; }); rows3.splice.apply(rows3, [oi + 1, 0].concat(subO)); }
        if (Math.abs(Z.off) > 0.0005) rows3.push({ name: 'يُطرح: ' + Z.offIds.map(accName).join(' + ') + ' (يخفّض مديونية الزهراء)', v: -Z.off, _lvl: 1, _dr: 'z:off' });
        if (Math.abs(Z.rcP) > 0.0005) rows3.push({ name: 'يُطرح: دفعات للزهراء غير مسجلة في الدفاتر (معلقة في التسوية المصرفية)', v: -Z.rcP, _lvl: 1, _dr: 'z:rcp' });
        if (Math.abs(Z.rcB) > 0.0005) rows3.push({ name: 'يُطرح: حركات معلقة لدى الزهراء لم تُخفَّض بها المديونية بعد (تحصيلات الفرع في مصارف الزهراء)', v: -Z.rcB, _lvl: 1, _dr: 'z:rcb' });
        if (Math.abs(Z.rc) + Math.abs(Z.off) > 0.0005) rows3.push({ name: 'الرصيد المستحق للزهراء بعد التسويات', v: Z.adj, _b: true, _hl: true, _dr: Math.abs(Z.off) > 0.0005 ? 'z:off' : 'z:rc' });
        Object.keys(Z.via).sort(function (a, b) { return Z.via[b] - Z.via[a]; }).forEach(function (k, i) { rows3.push({ name: (i ? '' : 'المدفوعات حسب الطريقة: ') + k, v: Z.via[k], _lvl: 2, _dr: 'zvia:' + k }); });
        return withNote(Object.assign(base, { title: 'موقف الشركة تجاه شركة الزهراء', cols: [C('name', 'البند'), C('v', 'المبلغ', 'money')], rows: rows3 }), p);
      } };

    /* ---------- التقييم الشامل للنشاط ---------- */
    // كل حركات التحصيل للفترة: حسابها ثقيل ويُطلب مرات في التقرير الواحد، فيُحفظ في ذاكرة النموذج (تُمسح مع أي تحديث للبيانات أو الإعدادات)
    function actColl(p) { var c = F.cache, k = 'actcoll:' + p.from + ':' + p.to, d = c[k] || (c[k] = R.eval_overview.drill(p, 'act:coll')); return Object.assign({}, d, { rows: (d.rows || []).slice() }); }
    function evStockIds() { return Object.keys(T().acc).filter(function (id) { var a = T().acc[id]; return a.leaf && a.rootCode === '1' && /مخزون|المستودعات|بضاعة/.test(evAnc(id)); }); }
    /* حركة حسابات المخزون بالتكلفة حسب نوع القيد: opn أرصدة افتتاحية، purch شراء، ret مرتجع شراء، cogs تكلفة المبيعات، sret مرتجع مبيعات، iss إخراج (تالف ودعاية وغيره)، oth قيود أخرى */
    function stkKind(l) {
      var b = String(l.bt).replace(/^B\d+-/, ''), k = { 9: 'purch', 4: 'ret', 2: 'cogs', 3: 'sret' }[b];
      return k || (b === '11' ? (l.oj || l.dr > 0.0005 ? 'opn' : 'iss') : 'oth');
    }
    function stkData(from, to) {
      var ids = evStockIds(), L = [], set = {}; ids.forEach(function (i) { set[i] = 1; });
      ids.forEach(function (id) { (F.D.byAcc[id] || []).forEach(function (l) { if (l.d >= from && l.d <= to && Math.abs(l.dr - l.cr) > 0.0005) L.push({ d: l.d, v: l.dr - l.cr, k: stkKind(l), l: l }); }); });
      return { ids: ids, set: set, L: L, open: ids.length ? balance(ids, null, addD(from, -1)).close : 0, close: ids.length ? balance(ids, null, to).close : 0 };
    }
    function evStockBook(d) { var ids = evStockIds(); return ids.length ? balance(ids, null, d).close : null; }
    function evData(p) {
      var X = evExt(), tk = X.tk, from = p.from, to = p.to, o = { tk: tk, from: from, to: to };
      var rv = recvIds(), d0 = addD(from, -1);
      o.custOpen = balance(rv, null, d0).close; o.custClose = balance(rv, null, to).close;
      o.custTk = tkBal(rv, tk.d); o.custTkEnd = balance(rv, null, tk.d).close;
      o.stockClose = stockTotals(to).val; o.stockBook = evStockBook(to); o.stockTkMv = stockTotals(tk.d).val; o.stockTkBook = evStockBook(tk.d); o.sbr = stockBridge(tk.d); o.stockTk = o.sbr.open || (o.stockTkBook !== null ? o.stockTkBook : o.stockTkMv);
      o.stockOpen = F.janOn ? evStockBook(d0) : null; // رصيد المخزون في 31/12/2025 من Odoo
      o.cashOpen = cashBal(d0); o.cashClose = cashBal(to);
      var zi = zahraIds(); o.zOpen = zi.length ? -balance(zi, null, d0).close : 0; o.zClose = zi.length ? -balance(zi, null, to).close : 0; o.zTk = zi.length ? -tkBal(zi, tk.d) : 0;
      var py = payIds().filter(function (x) { return zi.indexOf(x) < 0; }); o.sOpen = -balance(py, null, d0).close; o.sClose = -balance(py, null, to).close;
      o.ss = salesStats(from, to);
      o.pl = plTree(p, 2, from, to);
      o.cf = cfSummary(from, to); o.ind = cfIndirect(from, to);
      // التحصيل: كل ما دخل النقدية (الصناديق والمصارف وحسابات الحوالات) من حسابات العملاء، والمردود ما خرج لهم
      // التحصيل بنفس قاعدة المنظومة (لوحة المؤشرات): الصناديق والبنوك المعرّفة + حسابات التحصيل الإضافية + قواعد الاستبعاد
      var CA = collAll(from, to); o.coll = CA.tot; o.collParts = CA.parts; o.collR = 0;
      var cin = 0, cout = 0; Object.keys(o.cf.g).forEach(function (k) { if (isCustK(k)) { cin += o.cf.g[k].inn; cout += o.cf.g[k].out; } }); o.collCash = cin - cout;
      // الفروع كعملاء: نصيب كل فرع من المبيعات والتحصيل والمديونية
      o.brs = brList().map(function (b) { var bs = salesStats(from, to, { acc: b.codes }), bi0 = {}; b.ids.forEach(function (x) { bi0[x] = 1; }); var g = { inn: sum(o.cf.L.filter(function (q) { return bi0[q.a]; }), 'v'), out: 0 }; return { n: b.n, k: b.k, ids: b.ids, codes: b.codes, sales: bs.net, profit: bs.profit, coll: g.inn - g.out, open: balance(b.ids, null, d0).close, close: balance(b.ids, null, to).close, tk: tkBal(b.ids, tk.d) }; });
      o.brOn = o.brs.length > 0; o.brSales = sum(o.brs, 'sales'); o.brClose = sum(o.brs, 'close'); o.brOpen = sum(o.brs, 'open'); o.brTk = sum(o.brs, 'tk');
      o.Z = zData(from, to); if (F.janOn && o.Z.t) o.zOpen = o.Z.t.open + o.Z.t.opn;
      o.rc = { coll: rcSum(from, to, 'coll'), zahra: rcSum(from, to, 'zahra'), exp: rcSum(from, to, 'exp'), oin: rcSum(from, to, 'oin'), oout: rcSum(from, to, 'oout'), zbr: rcSum(from, to, 'zbr') };
      o.days = Math.max(1, Math.round((d2t(to) - d2t(from)) / 864e5) + 1);
      o.months = evMonths(from, to).map(function (m) {
        var r = evClip(m, from, to), s = salesStats(r[0], r[1]), cf = cfSummary(r[0], r[1]), pl = plTree(p, 1, r[0], r[1]), cg = { inn: 0, out: 0 }; Object.keys(cf.g).forEach(function (k) { if (isCustK(k)) { cg.inn += cf.g[k].inn; cg.out += cf.g[k].out; } });
        var bS = o.brs.map(function (b) { return salesStats(r[0], r[1], { acc: b.codes }).net; });
        var zm = (o.Z.months || []).filter(function (x) { return x.m === m; })[0] || {};
        return { m: m, sales: s.net, profit: s.profit, coll: collAll(r[0], r[1]).tot, brS: bS, brSales: sum(bS, function (x) { return x; }), np: pl.net, cashNet: cf.net, cashClose: cf.close, zPurch: zm.purch || 0, zPay: zm.pay || 0, cust: balance(rv, null, r[1]).close };
      });
      return o;
    }
    function evRows(o) {
      var stockNow = o.stockBook !== null ? o.stockBook : o.stockClose;
      return [
        { k: 'cust', name: 'مديونية العملاء', tk: o.tk.cust, bk: o.custTk, open: o.custOpen, close: o.custClose },
      ].concat(o.brs.map(function (b, i) { return { k: 'br' + i, name: '— منها ' + b.n, tk: null, bk: b.tk, open: b.open, close: b.close, sub: true }; }),
        o.brOn ? [{ k: 'oth', name: '— منها العملاء الآخرون', tk: null, bk: o.custTk - o.brTk, open: o.custOpen - o.brOpen, close: o.custClose - o.brClose, sub: true }] : [], [
        { k: 'stock', name: 'المخزون (بالتكلفة)', tk: o.tk.stock, bk: o.stockTk, open: o.stockOpen, close: stockNow },
        { k: 'cash', name: 'النقدية والمصارف', tk: null, bk: null, open: o.cashOpen, close: o.cashClose },
        { k: 'zahra', name: 'المستحق لشركة الزهراء', tk: null, bk: o.zTk, open: o.zOpen, close: o.zClose, liab: true },
        { k: 'supp', name: 'المستحق للموردين الآخرين', tk: null, bk: null, open: o.sOpen, close: o.sClose, liab: true }
      ]);
    }
    R.eval_overview = { cat: 'eval', year: true, name: 'التقييم الشامل للنشاط منذ الاستلام', desc: 'وضع الشركة عند استلام الإدارة الجديدة مقارنةً بنهاية الفترة: العملاء والمخزون والنقدية والزهراء، والمبيعات والربح والتحصيل والتدفقات، مع ملخص مكتوب للإدارة',
      params: ['period'],
      sel: [['view', 'العرض', [['sum', 'المركز: عند الاستلام ← الآن'], ['act', 'مؤشرات النشاط'], ['month', 'الأداء شهرياً']]]],
      run: function (p) {
        var o = evData(p), view = p.view || 'sum', ss = o.ss;
        var kpis = [{ l: 'صافي المبيعات', v: ss.net, t: 'money', s: o.brOn ? 'منها للفروع ' + fk(o.brSales) + ' (' + pct(o.brSales, ss.net).toFixed(0) + '%)' : ss.n + ' فاتورة' }, { l: 'مجمل الربح', v: ss.profit, t: 'money', s: pct(ss.profit, ss.net).toFixed(1) + '% هامش' }, { l: 'صافي الربح (الدفاتر)', v: o.pl.net, t: 'money', bad: o.pl.net < 0 },
          { l: 'التحصيل', v: o.coll, t: 'money', s: o.collParts.length > 1 ? o.collParts.map(function (x) { return x.n + ' ' + fk(x.v); }).join(' + ') : 'بقاعدة المنظومة' }, { l: 'المستحق للزهراء', v: o.zClose, t: 'money' }];
        var base = { kpis: kpis, printDoc: function () { return evDocHTML(p); }, note: 'أرقام «عند الاستلام» من الإعدادات ← تقييم النشاط (أرقام ثابتة كما سلّمتها الإدارة السابقة)، وعمود «الدفاتر لحظة الاستلام» من سراج: القيود الافتتاحية وما قبل يوم الاستلام، قبل فواتير التوزيع على الفروع في نفس اليوم (فهي نشاط بعد الاستلام) · للتقرير الكامل المكتوب للإدارة اضغط «طباعة»' };
        if (view === 'month') {
          var rows = o.months.map(function (m) { var r0 = { _dr: 'em:' + m.m, name: monthLabel(m.m), sales: m.sales, profit: m.profit, mg: pct(m.profit, m.sales), np: m.np, coll: m.coll, cust: m.cust, zPurch: m.zPurch, zPay: m.zPay, cashNet: m.cashNet, cashClose: m.cashClose }; o.brs.forEach(function (b, i) { r0['brS' + i] = m.brS[i]; }); return r0; });
          var cols = [C('name', 'الشهر'), C('sales', 'صافي المبيعات', 'money')].concat(o.brs.map(function (b, i) { return C('brS' + i, 'منها ' + b.n, 'money'); }), [C('profit', 'مجمل الربح', 'money'), C('mg', 'الهامش', 'pct'), C('np', 'صافي الربح', 'money'), C('coll', 'التحصيل', 'money'), C('cust', 'مديونية العملاء آخر الشهر', 'money'), C('zPurch', 'مشتريات الزهراء', 'money'), C('zPay', 'مدفوعات الزهراء', 'money'), C('cashNet', 'صافي التدفق النقدي', 'money'), C('cashClose', 'النقدية آخر الشهر', 'money')]);
          var t = sumRow(rows, cols); t.mg = pct(t.profit, t.sales); t.cust = o.custClose; t.cashClose = o.cashClose;
          return withNote(Object.assign(base, { title: 'الأداء الشهري منذ الاستلام', cols: cols, rows: rows, total: t, chart: { type: 'bar', x: 'name', y: ['sales', 'coll'], yl: ['المبيعات', 'التحصيل'] } }), p);
        }
        if (view === 'act') {
          var A = evRatios(o), r2 = A.map(function (x) { return { name: x[0], v: x[1], s: x[2], _dr: 'act:' + x[3] }; });
          return withNote(Object.assign(base, { title: 'مؤشرات النشاط للفترة', cols: [C('name', 'المؤشر'), C('v', 'القيمة'), C('s', 'التفسير', 'long')], rows: r2 }), p);
        }
        var rows3 = evRows(o).map(function (r) { var ref = r.tk !== null ? r.tk : r.bk !== null ? r.bk : r.open; return { _dr: 'pos:' + r.k, _lvl: r.sub ? 1 : 0, name: r.name, tk: r.tk === null ? '' : r.tk, bk: r.bk === null ? '' : r.bk, open: r.open === null ? '' : r.open, close: r.close, ch: ref === null || ref === '' ? '' : r.close - ref, chp: ref ? (r.close - ref) / Math.abs(ref) * 100 : '' }; });
        return withNote(Object.assign(base, { title: 'التقييم الشامل: المركز عند الاستلام ونهاية الفترة', cols: [C('name', 'البند'), C('tk', 'عند الاستلام (مُسلَّم)', 'money'), C('bk', 'الدفاتر لحظة الاستلام', 'money'), C('open', 'أول الفترة', 'money'), C('close', 'نهاية الفترة', 'money'), C('ch', 'التغير', 'money'), C('chp', 'التغير %', 'pct')], rows: rows3 }), p);
      } };
    function evRatios(o) {
      var ss = o.ss, nc = o.coll - o.collR, dso = ss.net > 0 ? o.custClose / (ss.net / o.days) : 0, base = nc + o.custClose;
      var stockNow = o.stockBook !== null ? o.stockBook : o.stockClose, cogsD = ss.cost / o.days;
      return [
        ['صافي المبيعات', fm(ss.net), ss.n + ' فاتورة لـ ' + ss.cust + ' عميل · متوسط يومي ' + fm(ss.net / o.days), 'sales'],
        ['مجمل الربح وهامشه', fm(ss.profit) + ' · ' + pct(ss.profit, ss.net).toFixed(1) + '%', 'المبيعات ناقص تكلفة البضاعة المباعة من فواتير سراج', 'profit'],
        ['صافي الربح (الدفاتر)', fm(o.pl.net), 'الموارد (4) ناقص الاستخدامات (3) في دليل الحسابات', 'np'],
        ['التحصيل (بقاعدة المنظومة)', fm(nc), (o.collParts.length > 1 ? o.collParts.map(function (x) { return x.n + ' ' + fm(x.v); }).join(' + ') + ' · ' : '') + pct(nc, ss.net).toFixed(1) + '% من صافي المبيعات · كما في «التحصيل» في لوحة المؤشرات', 'coll'],
      ].concat(o.brs.map(function (b, i) { return [b.n + ' كعميل', fm(b.sales) + ' مبيعات · ' + fm(b.coll) + ' تحصيل نقدي', pct(b.sales, ss.net).toFixed(1) + '% من المبيعات · رصيده الآن ' + fm(b.close) + ' (' + pct(b.close, o.custClose).toFixed(1) + '% من مديونية العملاء)', 'br' + i]; }),
        o.brOn ? [['المبيعات للعملاء الآخرين', fm(ss.net - o.brSales), 'بعد استبعاد المبيعات للفروع', 'oth']] : [], [
        ['كفاءة التحصيل', pct(nc, base).toFixed(1) + '%', 'التحصيل ÷ (التحصيل + مديونية العملاء الآن): كم حُصّل من كل ما كان على العملاء', 'eff'],
        ['متوسط فترة التحصيل', Math.round(dso) + ' يوم', 'مديونية العملاء الآن ÷ متوسط المبيعات اليومية', 'dso'],
        ['تغطية المخزون', cogsD > 0 ? Math.round(stockNow / cogsD) + ' يوم' : '—', 'المخزون الآن ÷ متوسط تكلفة المبيعات اليومية', 'stock'],
        ['مشتريات الزهراء ومدفوعاتها', fm(o.Z.t ? o.Z.t.purch : 0) + ' / ' + fm(o.Z.t ? o.Z.t.pay : 0), 'تغطية المدفوعات ' + (o.Z.t ? pct(o.Z.t.pay, o.Z.t.purch - o.Z.t.ret).toFixed(1) : 0) + '% من صافي المشتريات', 'z'],
        ['صافي التدفق النقدي', fm(o.cf.net), 'داخل ' + fm(o.cf.inn) + ' · خارج ' + fm(o.cf.out), 'cf']
      ]);
    }

    /* ---------- بنود التسوية غير المقيدة: تقرير ---------- */
    R.recon_items = { cat: 'eval', year: true, name: 'بنود التسوية المصرفية غير المقيدة', desc: 'ما ظهر في كشوف المصارف ولم يُقيَّد في الدفاتر بعد: تحصيلات تُضاف لمدين الدفاتر، ومدفوعات للزهراء ومصروفات تُضاف لدائنها — تُدخل من الإعدادات ← تقييم النشاط',
      params: ['period'],
      sel: [['view', 'العرض', [['detail', 'تفصيلي'], ['sum', 'ملخص حسب البند'], ['bank', 'ملخص حسب المصرف']]]],
      run: function (p) {
        var L = rcIn(p.from, p.to);
        if (!L.length) return emptyR('لا توجد بنود تسوية في هذه الفترة. أضفها من الإعدادات ← تقييم النشاط والتسويات.');
        var view = p.view || 'detail', K0 = RC_KINDS.map(function (k) { return { k: k[0], n: k[1], sg: k[2], v: rcSum(p.from, p.to, k[0]), c: L.filter(function (x) { return x.k === k[0]; }).length }; }).filter(function (k) { return k.c; });
        var effect = function (k) { return k === 'coll' ? 'يزيد النقدية ويخفض مديونية العملاء' : k === 'zahra' ? 'يخفض النقدية ويخفض المستحق للزهراء' : k === 'exp' ? 'يخفض النقدية ويخفض الربح' : k === 'zbr' ? 'لا يمس النقدية: يخفض دين الفرع للإدارة والمستحق للزهراء' : 'يغيّر النقدية'; };
        var kp = K0.map(function (k) { return { l: k.n.replace(/ \(.*\)/, ''), v: k.v, t: 'money', s: k.c + ' بند' }; });
        if (view === 'sum') {
          var rs = K0.map(function (k) { return { name: k.n, n: k.c, v: k.v, eff: effect(k.k), _dr: 'rk:' + k.k }; });
          var net = sum(K0.filter(function (k) { return k.sg; }), function (k) { return k.sg * k.v; });
          rs.push({ name: 'صافي الأثر على النقدية', v: net, _b: true, _hl: true });
          return withNote({ title: 'بنود التسوية غير المقيدة — ملخص حسب البند', cols: [C('name', 'البند'), C('n', 'عدد البنود', 'int'), C('v', 'المبلغ', 'money'), C('eff', 'أثره عند القيد')], rows: rs, kpis: kp, note: 'اضغط أي بند لتفاصيله · تُدخل من الإعدادات ← تقييم النشاط والتسويات' }, p);
        }
        if (view === 'bank') {
          var gb = {}; L.forEach(function (x) { var bk = x.bank || 'بدون مصرف', g = gb[bk] || (gb[bk] = { name: bk, n: 0 }); g[x.k] = (g[x.k] || 0) + Number(x.v); g.n++; });
          var rb = Object.keys(gb).map(function (k) { var g = gb[k]; g._dr = 'rb:' + k; return g; }).sort(function (a, b) { return a.name.localeCompare(b.name); });
          var cb = [C('name', 'المصرف'), C('n', 'عدد البنود', 'int')].concat(K0.map(function (k) { return C(k.k, k.n.replace(/ \(.*\)/, ''), 'money'); }));
          var tb = sumRow(rb, cb); tb.name = 'الإجمالي';
          return withNote({ title: 'بنود التسوية غير المقيدة — ملخص حسب المصرف', cols: cb, rows: rb, total: tb, kpis: kp, note: 'اضغط أي مصرف لتفاصيله' }, p);
        }
        var rows = L.slice().sort(function (a, b) { return a.d < b.d ? -1 : 1; }).map(function (x) { var k = rcKind(x.k); return { _dr: 'rc:' + x.d + '|' + x.k + '|' + x.v, d: x.d, kind: k[1], bank: x.bank || '', note: x.note || '', inn: k[2] > 0 ? Number(x.v) : '', out: k[2] < 0 ? Number(x.v) : '', xf: k[2] === 0 ? Number(x.v) : '' }; });
        var cols = [C('d', 'التاريخ'), C('kind', 'البند'), C('bank', 'المصرف'), C('inn', 'يُضاف لمدين الدفاتر', 'money'), C('out', 'يُضاف لدائن الدفاتر', 'money'), C('xf', 'تسوية فرع ↔ الزهراء (لا تمس النقدية)', 'money'), C('note', 'البيان', 'long')];
        var t = sumRow(rows, cols); t.d = 'الإجمالي';
        return withNote({ title: 'بنود التسوية المصرفية غير المقيدة', cols: cols, rows: rows, total: t,
          kpis: kp,
          note: 'تُدخل يدوياً من منظومة التسويات المصرفية · تؤثر في تقارير التدفقات والتقييم وموقف الزهراء كبند «بعد التسوية» ولا تغيّر الدفاتر · «تحصيلات الفرع في مصارف الزهراء»: سجّلها الفرع تحصيلاً، ويلزم في الإدارة قيد يخفّض دين الفرع ويخفّض المستحق للزهراء بنفس المبلغ' }, p);
      } };

    /* ---------- صفحة الإعدادات ---------- */
    function evalSettingsHTML() {
      var X = F.evDraft || (F.evDraft = evExt()), tk = X.tk;
      var h = '<div class="card"><h2>أرقام الاستلام</h2><p class="small muted" style="margin:0 0 10px">ما استلمته الإدارة الجديدة عند تسلّم الشركة. تظهر في «التقييم الشامل للنشاط» كخط أساس، ويُقارن بها ما في الدفاتر.</p>' +
        '<div class="form"><div class="field"><label class="lbl" for="evd">تاريخ الاستلام</label><input class="input" type="date" id="evd" value="' + esc(tk.d) + '"></div>' +
        '<div class="field"><label class="lbl" for="evc">مديونية العملاء عند الاستلام</label><input class="input num" id="evc" inputmode="decimal" value="' + esc(tk.cust) + '"></div>' +
        '<div class="field"><label class="lbl" for="evs">قيمة المخزون عند الاستلام</label><input class="input num" id="evs" inputmode="decimal" value="' + esc(tk.stock) + '"></div>' +
        '<div class="field"><label class="lbl" for="evz">حسابات تخفّض مديونية الزهراء</label><input class="input" id="evz" value="' + esc(tk.zoff !== undefined ? tk.zoff : '') + '"><div class="small muted">رموز حسابات رصيدها لدى الزهراء (مثل 18020004 الحساب الشخصي للحاج رشيد)، مفصولة بفاصلة. تُخصم من المستحق للزهراء ولا تُعد نقدية.</div></div>' + '<div class="field"><label class="lbl" for="evb">الفروع كعملاء في دفاتر الإدارة</label><textarea class="input" id="evb" rows="3" style="min-height:70px">' + esc(tk.brs !== undefined ? tk.brs : '') + '</textarea><div class="small muted">كل فرع في سطر: «الاسم: رموز حساباته» (عدة حسابات بفاصلة تُدمج كعميل واحد). ' + esc(brList().map(function (b) { return b.n + ' ← ' + b.ids.map(accName).join(' + '); }).join(' · ') || 'لا توجد حسابات مطابقة في دليل هذا الفرع') + '</div></div>' +
        '<div class="field"><label class="lbl" for="evn">ملاحظة</label><input class="input" id="evn" value="' + esc(tk.note || '') + '"></div></div></div>';
      h += '<div class="card"><h2>مرجع استلام المديونية</h2><p class="small muted" style="margin:0 0 10px">كشف «ثانياً: المديونية» الموقّع عند الاستلام. صافي المديونية = إجمالي المدين − التحصيلات.</p>' +
        '<div class="scroll-x"><table class="tbl"><thead><tr><th>البيان</th><th>مدين</th><th>دائن</th></tr></thead><tbody>' + TK_DEBT.map(function (r) { return '<tr><td>' + esc(r[0]) + '</td><td class="num">' + (r[1] ? fm(r[1]) : '') + '</td><td class="num">' + (r[2] ? fm(r[2]) : '') + '</td></tr>'; }).join('') +
        '</tbody><tfoot><tr><td><b>الإجمالي</b></td><td class="num"><b>' + fm(sum(TK_DEBT, 1)) + '</b></td><td class="num"><b>' + fm(sum(TK_DEBT, 2)) + '</b></td></tr><tr><td><b>صافي المديونية</b></td><td class="num" colspan="2"><b>' + fm(sum(TK_DEBT, 1) - sum(TK_DEBT, 2)) + '</b></td></tr></tfoot></table></div>' +
        '<a href="' + TK_IMG + '" target="_blank" rel="noopener"><img src="' + TK_IMG + '" alt="كشف استلام المديونية" style="max-width:100%;width:420px;margin-top:10px;border:1px solid var(--line);border-radius:8px"></a></div>';
      var sb0 = stockBridge(tk.d);
      h += '<div class="card"><h2>مرجع استلام المخزون</h2><p class="small muted" style="margin:0 0 10px">كشف المخزون الموقّع بتاريخ 28/01/2026، ومطابقته مع سراج حتى نهاية يوم الاستلام.</p>' +
        '<div class="scroll-x"><table class="tbl"><tbody>' + [['الكشف بالسعر السابق (' + fk(TK_STOCK.q) + ' وحدة)', TK_STOCK.old], ['يُضاف: فرق إعادة التقييم في الكشف', TK_STOCK.reval], ['<b>قيمة المخزون المستلم بعد التقييم</b>', TK_STOCK.val], ['بضاعة أول المدة في سراج (' + fk(sb0.openQ) + ' وحدة)', sb0.open], ['يُطرح: المبيع حتى نهاية ' + tk.d + ' بالتكلفة', -sb0.soldCost], ['<b>رصيد المخزون في الدفاتر في ' + tk.d + '</b>', sb0.open - sb0.soldCost]].map(function (r) { return '<tr><td>' + r[0] + '</td><td class="num">' + fm(r[1]) + '</td></tr>'; }).join('') + '</tbody></table></div>' +
        '<div class="row" style="gap:8px;flex-wrap:wrap;margin-top:10px">' + TK_STOCK.imgs.map(function (u) { return '<a href="' + u + '" target="_blank" rel="noopener"><img src="' + u + '" alt="كشف استلام المخزون" style="width:200px;border:1px solid var(--line);border-radius:8px"></a>'; }).join('') + '</div></div>';
      h += '<div class="card"><h2>بنود التسوية المصرفية غير المقيدة</h2><p class="small muted" style="margin:0 0 10px">من مذكرات التسوية: تحصيلات ظهرت في المصارف ولم تُسجَّل (تُضاف لمدين الدفاتر)، ومدفوعات للزهراء ومصروفات لم تُسجَّل (تُضاف لدائن الدفاتر). لا تغيّر الدفاتر، وتظهر في التقارير كأثر «بعد التسوية».</p>' +
        (X.rc.length ? '<div class="scroll-x"><table class="tbl rc-tb"><colgroup><col style="width:146px"><col style="width:17%"><col style="width:21%"><col style="width:136px"><col><col style="width:72px"></colgroup><thead><tr><th>التاريخ</th><th>البند</th><th>المصرف</th><th>المبلغ</th><th>البيان</th><th></th></tr></thead><tbody>' + X.rc.map(function (x, i) {
          return '<tr><td><input class="input" type="date" data-rce="' + i + '" data-f="d" value="' + esc(x.d) + '"></td><td class="rc-k">' + esc(rcKind(x.k)[1].replace(/ \(.*\)$/, '')) + '<small>' + esc((rcKind(x.k)[1].match(/\((.*)\)$/) || ['', ''])[1]) + '</small></td><td><textarea class="input rc-t" rows="1" data-rce="' + i + '" data-f="bank" aria-label="المصرف">' + esc(x.bank || '') + '</textarea></td><td><input class="input num" inputmode="decimal" data-rce="' + i + '" data-f="v" value="' + esc(fm(x.v)) + '"></td><td><textarea class="input rc-t" rows="1" data-rce="' + i + '" data-f="note" aria-label="البيان">' + esc(x.note || '') + '</textarea></td><td><button class="btn ghost sm" data-rcx="' + i + '">حذف</button></td></tr>';
        }).join('') + '</tbody></table></div>' : '<div class="empty">لا توجد بنود بعد</div>') +
        '<div class="form" style="margin-top:10px"><div class="row" style="flex-wrap:wrap;gap:8px"><input class="input" type="date" id="rcd" value="' + esc(F.D.maxDate || today()) + '" style="max-width:170px">' +
        '<select class="input" id="rck" style="max-width:330px">' + RC_KINDS.map(function (k) { return '<option value="' + k[0] + '">' + esc(k[1]) + '</option>'; }).join('') + '</select>' +
        '<input class="input num" id="rcv" inputmode="decimal" placeholder="المبلغ" style="max-width:160px"><input class="input" id="rcb" placeholder="المصرف" style="max-width:280px"><input class="input grow" id="rcn" placeholder="البيان"><button class="btn" data-rcadd2>+ إضافة</button></div></div></div>';
      h += '<div class="card"><h2>الأرصدة الفعلية للخزائن والمصارف</h2><p class="small muted" style="margin:0 0 10px">اختياري: الرصيد الحقيقي من كشف المصرف أو جرد الخزينة وتاريخه. يظهر كعمود مقارنة إضافي (الدفاتر · الفعلي · الفرق) ولا يغيّر أي رقم من الدفاتر. اترك الخانة فارغة إن لم يتوفر.</p>' +
        '<div class="scroll-x"><table class="tbl"><thead><tr><th>الحساب</th><th>رصيد الدفاتر اليوم</th><th>الرصيد الفعلي</th><th>تاريخه</th></tr></thead><tbody>' + cashIds().slice().sort(function (a, b) { return String((acc(a) || {}).code).localeCompare(String((acc(b) || {}).code)); }).map(function (id) {
          var x = X.ab[id] || {};
          return '<tr><td>' + esc(accName(id)) + ' <span class="muted small num">' + esc((acc(id) || {}).code) + '</span></td><td class="num">' + fm(balance([id], null, F.D.maxDate || today()).close) + '</td><td><input class="input num" data-abv="' + esc(id) + '" inputmode="decimal" value="' + esc(x.v === undefined ? '' : x.v) + '" style="max-width:160px"></td><td><input class="input" type="date" data-abd="' + esc(id) + '" value="' + esc(x.d || '') + '" style="max-width:160px"></td></tr>';
        }).join('') + '</tbody></table></div></div>';
      h += '<div class="row"><span class="grow small muted">' + (F.evDirty ? 'لديك تعديلات غير محفوظة' : '') + '</span>' + (F.evDirty ? '<button class="btn ghost" data-evundo>تراجع</button>' : '') + '<button class="btn primary" data-evsave' + (canEdit() ? '' : ' disabled') + '>حفظ</button></div>';
      return h;
    }
    function bindEvalSettings(m) {
      var X = F.evDraft || (F.evDraft = evExt()), dirty = function () { F.evDirty = true; };
      var num = function (v) { return Number(String(v).replace(/[,\s]/g, '')) || 0; };
      [['#evd', 'd'], ['#evn', 'note'], ['#evb', 'brs'], ['#evz', 'zoff']].forEach(function (f) { var el = q(f[0], m); if (el) el.onchange = function () { X.tk[f[1]] = el.value; dirty(); A.render(); }; });
      [['#evc', 'cust'], ['#evs', 'stock']].forEach(function (f) { var el = q(f[0], m); if (el) el.onchange = function () { X.tk[f[1]] = num(el.value); dirty(); A.render(); }; });
      var fitT = function (el) { el.style.height = 'auto'; el.style.height = (el.scrollHeight + 3) + 'px'; };
      var fitA = function () { qa('.rc-t', m).forEach(fitT); }; setTimeout(fitA, 300); if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitA);
      qa('.rc-t', m).forEach(function (el) { fitT(el); el.oninput = function () { fitT(el); }; el.onkeydown = function (ev) { if (ev.key === 'Enter') { ev.preventDefault(); el.blur(); } }; });
      qa('[data-rce]', m).forEach(function (el) { el.onchange = function () { var x = X.rc[Number(el.dataset.rce)], f = el.dataset.f; if (!x) return; x[f] = f === 'v' ? Math.abs(num(el.value)) : el.value.replace(/\s*\n\s*/g, ' ').trim(); dirty(); A.render(); }; });
      qa('[data-rcx]', m).forEach(function (b) { b.onclick = function () { X.rc.splice(Number(b.dataset.rcx), 1); dirty(); A.render(); }; });
      var ad = q('[data-rcadd2]', m); if (ad) ad.onclick = function () {
        var v = num(q('#rcv', m).value), d = q('#rcd', m).value;
        if (!v || !d) { toast('أدخل التاريخ والمبلغ', true); return; }
        X.rc.push({ d: d, k: q('#rck', m).value, v: Math.abs(v), bank: q('#rcb', m).value.trim(), note: q('#rcn', m).value.trim() }); dirty(); A.render();
      };
      qa('[data-abv]', m).forEach(function (el) { el.onchange = function () { var id = el.dataset.abv, v = el.value.trim(), x = X.ab[id] || {}; if (v === '') { delete X.ab[id]; } else { x.v = num(v); if (!x.d) x.d = F.D.maxDate || today(); X.ab[id] = x; } dirty(); A.render(); }; });
      qa('[data-abd]', m).forEach(function (el) { el.onchange = function () { var id = el.dataset.abd; if (!X.ab[id]) return; X.ab[id].d = el.value; dirty(); }; });
      var un = q('[data-evundo]', m); if (un) un.onclick = function () { F.evDraft = null; F.evDirty = false; A.render(); };
      q('[data-evsave]', m).onclick = function () {
        var b = this; busy(b, true);
        evExtSave({ tk: X.tk, rc: X.rc, ab: X.ab }).then(function (local) { F.evDraft = null; F.evDirty = false; toast(local ? 'حُفظت على هذا الجهاز فقط حتى يُحدَّث الخادم' : 'حُفظت إعدادات تقييم النشاط'); A.render(); })
          .catch(function (e) { busy(b, false); toast(e.message, true); });
      };
    }
