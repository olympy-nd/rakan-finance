
    /* ===================== منشئ التقارير المخصصة ===================== */
    var DIMS = {
      day: ['اليوم', function (r) { return r.d; }], week: ['الأسبوع', function (r) { return weekStart(r.d); }], month: ['الشهر', function (r) { return r.d.slice(0, 7); }],
      year: ['السنة', function (r) { return r.d.slice(0, 4); }],
      cust: ['العميل/المورد', function (r) { return r.v ? r.v.name : r.name; }], rep: ['المندوب', function (r) { var v = r.v || r; return (T().ag[v.ag] || {}).name || 'بدون'; }],
      store: ['المخزن', function (r) { return storeName(r.st); }],
      type: ['نوع الفاتورة', function (r) { var v = r.v || r; return (T().it[v.t] || {}).name || String(v.c); }],
      user: ['المستخدم', function (r) { var v = r.v || r; return (T().us[v.u] || {}).name || 'غير معروف'; }],
      item: ['الصنف', function (r) { return itemName(r.item); }],
      acc: ['الحساب', function (r) { return accName(r.a); }],
      acc2: ['الحساب (مستوى 2)', function (r) { return ancestorAt(r.a, 2); }], acc3: ['الحساب (مستوى 3)', function (r) { return ancestorAt(r.a, 3); }],
      acc4: ['الحساب (مستوى 4)', function (r) { return ancestorAt(r.a, 4); }],
      etype: ['نوع القيد', function (r) { return r.btn; }],
      dow: ['يوم الأسبوع', function (r) { return DOW[new Date(d2t(r.d)).getUTCDay()]; }]
    };
    var DS = {
      sinv: { name: 'فواتير المبيع والمرتجع', dims: ['day', 'week', 'month', 'year', 'dow', 'cust', 'rep', 'store', 'type', 'user'],
        rows: function () { return F.D.invs.filter(function (v) { return v.c === SALE || v.c === SRET; }); },
        meas: { count: ['عدد الفواتير', function (r) { return 1; }], sales: ['المبيعات', function (r) { return r.c === SALE ? r.net : 0; }], ret: ['المرتجعات', function (r) { return r.c === SRET ? r.net : 0; }],
          net: ['صافي المبيعات', function (r) { return r.sign * r.net; }], profit: ['مجمل الربح', function (r) { return r.sign * r.profit; }], qty: ['الكمية', function (r) { return r.sign * r.qty; }] } },
      slines: { name: 'أصناف المبيع والمرتجع (أسطر)', dims: ['day', 'week', 'month', 'year', 'dow', 'item', 'cust', 'rep', 'store', 'user'],
        rows: function () { var out = []; F.D.invs.forEach(function (v) { if (v.c === SALE || v.c === SRET) v.lines.forEach(function (l) { out.push(l); }); }); return out; },
        meas: { q: ['الكمية (الوحدة الشائعة)', function (l) { var it = T().item[l.item] || { f: 1 }; return l.v.sign * l.qb / (it.f || 1); }], value: ['القيمة الصافية', function (l) { return l.v.sign * l.tot; }],
          cost: ['التكلفة', function (l) { return l.v.sign * l.cost; }], profit: ['الربح', function (l) { return l.v.sign * l.win; }], gift: ['الهدايا', function (l) { return l.v.sign * l.g; }], lines: ['عدد الأسطر', function () { return 1; }] } },
      pinv: { name: 'فواتير المشتريات ومرتجعاتها', dims: ['day', 'week', 'month', 'year', 'cust', 'store', 'type', 'user'],
        rows: function () { return F.D.invs.filter(function (v) { return v.c === PUR || v.c === PRET; }); },
        meas: { count: ['عدد الفواتير', function () { return 1; }], net: ['صافي المشتريات', function (r) { return r.sign * r.net; }], qty: ['الكمية', function (r) { return r.sign * r.qty; }] } },
      plines: { name: 'أصناف المشتريات (أسطر)', dims: ['day', 'week', 'month', 'year', 'item', 'cust', 'store'],
        rows: function () { var out = []; F.D.invs.forEach(function (v) { if (v.c === PUR || v.c === PRET) v.lines.forEach(function (l) { out.push(l); }); }); return out; },
        meas: { q: ['الكمية (الوحدة الشائعة)', function (l) { var it = T().item[l.item] || { f: 1 }; return l.v.sign * l.qb / (it.f || 1); }], value: ['القيمة', function (l) { return l.v.sign * l.tot; }] } },
      jl: { name: 'القيود المحاسبية (أسطر)', dims: ['day', 'week', 'month', 'year', 'acc', 'acc2', 'acc3', 'acc4', 'etype', 'user'],
        rows: function () { return T().jl; },
        meas: { dr: ['مدين', function (l) { return l.dr; }], cr: ['دائن', function (l) { return l.cr; }], net: ['الصافي (مدين - دائن)', function (l) { return l.dr - l.cr; }], count: ['عدد الأسطر', function () { return 1; }] } }
    };
    function runCustom(def, p) {
      if (def.kind === 'formula') return runFormulaReport(def, p);
      if (def.kind === 'ready') { var rb = R[def.base]; if (!rb) return { cols: [C('m', '')], rows: [], empty: 'التقرير الأساسي غير موجود' }; return rb.run(Object.assign({}, def.p || {}, p)); }
      if (def.kind === 'pair') return runPair(def, p);
      if (def.kind === 'free') return runFree(def, p);
      var ds = DS[def.ds];
      if (!ds) return { cols: [C('m', '')], rows: [], empty: 'مصدر البيانات غير معروف' };
      var dimR = DIMS[def.row] || DIMS.month, dimC = def.col ? DIMS[def.col] : null;
      var meas = (def.meas && def.meas.length ? def.meas : Object.keys(ds.meas).slice(0, 2)).filter(function (m) { return ds.meas[m]; });
      var flt = String(def.filter || '').trim(), fdim = def.fdim ? DIMS[def.fdim] : null;
      var g = {}, colKeys = {};
      ds.rows().forEach(function (r) {
        if (r.d < p.from || r.d > p.to) return;
        if (flt && fdim && String(fdim[1](r)).indexOf(flt) < 0) return;
        var rk = dimR[1](r), x = g[rk] || (g[rk] = { name: rk });
        meas.forEach(function (m) { x[m] = (x[m] || 0) + ds.meas[m][1](r); });
        if (dimC) { var ck = dimC[1](r); colKeys[ck] = 1; x['c_' + ck] = (x['c_' + ck] || 0) + ds.meas[meas[0]][1](r); }
      });
      var list = Object.keys(g).map(function (k) { return g[k]; });
      var timeDim = ['day', 'week', 'month', 'year'].indexOf(def.row) >= 0;
      var sortK = def.sort || (timeDim ? '_name' : meas[0]);
      list.sort(function (a, b) { return sortK === '_name' ? (a.name < b.name ? -1 : 1) : (b[sortK] || 0) - (a[sortK] || 0); });
      if (def.row === 'month') list.forEach(function (r) { r.name = monthLabel(r.name); });
      var cols = [C('name', dimR[0])];
      if (dimC) {
        var ck = Object.keys(colKeys).sort().slice(0, 24);
        ck.forEach(function (k) { cols.push(C('c_' + k, def.col === 'month' ? monthLabel(k) : k, 'money')); });
        cols.push(C(meas[0], 'الإجمالي: ' + ds.meas[meas[0]][0], 'money'));
      } else meas.forEach(function (m) { cols.push(C(m, ds.meas[m][0], /count|lines/.test(m) ? 'int' : /^q|gift/.test(m) ? 'qty' : 'money')); });
      var total = sumRow(list, cols.slice(1));
      var res = { cols: cols, rows: list, total: total };
      if (def.top) topN(res, { top: def.top });
      if (def.chart && !dimC) res.chart = { type: def.chart, x: 'name', y: [meas[0]], yl: [ds.meas[meas[0]][0]], limit: def.chart === 'hbar' ? 15 : 0 };
      return res;
    }
    // تقرير بالمعادلات: كل سطر معادلة، والأعمدة فترات زمنية
    function periodCols(from, to, g) {
      if (!g || g === 'single') return [{ k: 'all', l: perLabelTxt(from, to), from: from, to: to }];
      var out = [], keys = {}, d = from;
      while (d <= to && out.length < 400) { var k = bucket(d, g); if (!keys[k]) { keys[k] = 1; out.push(k); } d = addD(d, 1); }
      return out.slice(-62).map(function (k) {
        var a = g === 'month' ? k + '-01' : k, b = g === 'month' ? monthEnd(k) : g === 'week' ? addD(k, 6) : k;
        if (a < from) a = from; if (b > to) b = to;
        return { k: k, l: g === 'month' ? MONTHS[+k.slice(5, 7) - 1] + (k.slice(0, 4) !== to.slice(0, 4) ? ' ' + k.slice(0, 4) : '') : g === 'day' ? dayShort(k) : 'أسبوع ' + dayShort(k), from: a, to: b };
      });
    }
    function perLabelTxt(from, to) { return from === to ? from : from + ' ← ' + to; }
    function runFormulaReport(def, p) {
      var rows = (def.rows || []).filter(function (r) { return r.name || r.f; });
      if (!rows.length) return { cols: [C('m', '')], rows: [], empty: 'أضف سطراً واحداً على الأقل' };
      var pc = periodCols(p.from, p.to, def.cols), multi = pc.length > 1;
      var vals = pc.map(function (c) { return evalList(rows, c.from, c.to, p.flt); });
      var tot = multi && def.total !== false ? evalList(rows, p.from, p.to, p.flt) : null;
      var errs = [];
      var out = rows.map(function (r, i) {
        if (!itemF(r)) return { name: r.name, _b: true, _hl: true };
        var o = { name: r.name, _fmt: r.fmt || 'money', _b: !!r.bold };
        pc.forEach(function (c, j) { var x = vals[j][i]; o['c' + j] = x.err ? null : x.v; if (x.err && errs.indexOf(r.name) < 0) errs.push(r.name + ': ' + x.err); });
        if (tot) o.tot = tot[i].err ? null : tot[i].v;
        return o;
      });
      var cols = [C('name', def.first || 'البند')].concat(pc.map(function (c, j) { return C('c' + j, c.l, 'money'); }));
      if (tot) cols.push(C('tot', 'الفترة كاملة', 'money'));
      var res = { cols: cols, rows: out, note: errs.length ? 'أخطاء: ' + errs.slice(0, 3).join(' · ') : '' };
      if (def.chart && multi) { var first = out.filter(function (r) { return r.c0 !== undefined; })[0]; if (first) res.chart = { type: def.chart, x: 'name', y: ['v'], yl: [first.name], rowsOverride: pc.map(function (c, j) { return { name: c.l, v: first['c' + j] || 0 }; }) }; }
      return res;
    }

    /* ===================== الواجهة ===================== */
    function go(sub) { F.sub = sub; if (sub !== 'reports') F.cur = null; A.go(sub); }
    function canEdit() { return !!(A.st.user && A.st.user.can_edit); }
    var SUBS = ['dash', 'daily', 'reports', 'builder', 'settings'];

    // لقطة من لوحة المؤشرات تُحفظ مشفّرة لتظهر فوراً عند الفتح التالي (للعرض فقط حتى تكتمل البيانات)
    function snapSave(m) {
      clearTimeout(snapSave.t);
      snapSave.t = setTimeout(function () {
        if (!F.D || F.sub !== 'dash' || !m.isConnected) return;
        var c = m.cloneNode(true); qa('.fin-sync, .br-bar, .brbar, #newdata', c).forEach(function (x) { x.remove(); });
        S.set('fin:snap', { html: c.innerHTML, at: (F.meta && F.meta.last ? String(F.meta.last).slice(5, 16) : '') });
      }, 1500);
    }
    function newDataBar() {
      var m = q('#main'); if (!m || q('#newdata', m)) return;
      var d = document.createElement('div'); d.id = 'newdata'; d.className = 'newdata';
      d.innerHTML = '<span>' + ICON.refresh + ' وصلت بيانات أحدث من سراج</span><button class="btn sm primary" type="button">تحديث التقرير</button>';
      m.insertBefore(d, m.firstChild);
      d.querySelector('button').onclick = function () { var y = window.scrollY; d.remove(); A.render(); setTimeout(function () { window.scrollTo(0, y); }, 0); };
    }
    function view(sub) {
      return {
        load: function (quiet) {
          var had = !!F.D, rev = F.rev + '|' + ((F.pks && F.pks.gen) || ''), nb = JSON.stringify([F.boxes, F.reports, F.config]);
          // التحديث التلقائي لا يعيد رسم الشاشة إلا إذا وصل جديد، حتى لا يقطع ما يكتبه المستخدم
          if (quiet && had && F.lastPull && Date.now() - F.lastPull < 180000) return Promise.resolve(false);
          if (quiet && F.dirty) return Promise.resolve(false);
          F.quiet = quiet;
          return load(false).then(function () {
            var ch = !had || F.rev + '|' + ((F.pks && F.pks.gen) || '') !== rev || nb !== JSON.stringify([F.boxes, F.reports, F.config]);
            // تقرير مفتوح: لا نغيّر أرقامه تحت يد المستخدم، نعرض شريط «بيانات أحدث» ويحدّث متى شاء
            if (ch && had && quiet && F.sub === 'reports' && F.cur) { if (autoRep()) autoRepRefresh(0); else newDataBar(); return false; }
            // صفحة الإعدادات أو خانة قيد الكتابة: لا نعيد الرسم حتى لا يُمسح ما كتبه المستخدم قبل الحفظ (مثل كلمة مرور التسويات)
            if (ch && had && quiet && (F.sub === 'settings' || userBusy() || formDirty())) return false;
            return ch;
          });
        },
        html: function () {
          if (F.sub !== sub) { F.sub = sub; if (sub !== 'reports') F.cur = null; }
          var h = '';
          if (!F.D && F.error && !F.loading) return '<div class="card empty"><p>تعذّر تحميل البيانات المالية: ' + esc(F.error) + '</p><button class="btn primary" data-frefresh>' + ICON.refresh + ' إعادة المحاولة</button></div>';
          if (!F.D && F.rows && !hasData() && !F.loading && F.meta) return '<div class="card empty"><p>لم تصل بيانات مالية من الوكيل بعد.</p><p class="small muted">بعد إعداد الوكيل على جهاز سراج بمفتاح المنظومة المالية سيرسل القيود والفواتير تلقائياً خلال دقائق.</p><button class="btn primary" data-frefresh>' + ICON.refresh + ' تحقق الآن</button></div>';
          if (!F.D && F.snap && sub === 'dash') return '<div class="snap-bar"><span class="spin"></span> تُعرض آخر لوحة محفوظة (' + esc(F.snap.at || '') + ') · جارٍ فتح البيانات على الجهاز…</div><div class="snap-view" aria-busy="true">' + F.snap.html + '</div>';
          if (!F.D) return '<div class="card loading"><span class="spin"></span> <span id="finprog">' + esc(F.progress || (F.pks && Object.keys(F.pks.list || {}).length ? 'جارٍ فتح البيانات المحفوظة على الجهاز…' : 'جارٍ تحميل البيانات المالية… أول مرة قد تستغرق دقيقة')) + '</span></div>';
          h += syncLine();
          if (sub === 'dash' || sub === 'daily' || sub === 'reports') h += brBarHTML();
          else if (multiBr()) useBr('*');   // الإعدادات والمنشئ تعمل على كل البيانات
          try {
            if (sub === 'dash') h += dashHTML();
            else if (sub === 'daily') h += dailyHTML();
            else if (sub === 'reports') h += F.cur ? reportHTML() : catalogHTML();
            else if (sub === 'builder') h += builderHTML();
            else h += settingsHTML();
          } catch (e) { if (window.console) console.error(e); h += '<div class="card empty">حدث خطأ أثناء إعداد الشاشة: ' + esc(e.message) + '</div>'; }
          return h;
        },
        bind: function (m) {
          var rf = q('[data-frefresh]', m);
          if (rf) rf.onclick = function () { busy(rf, true); load(true).then(function () { toast('حُدّثت البيانات المالية'); A.render(); }).catch(function (e) { busy(rf, false); toast(e.message, true); A.render(); }); };
          if (!F.D) return;
          if (F.dl) { setTimeout(dlRun, 0); }
          qa('[data-brv]', m).forEach(function (b) { b.onclick = function () { setBr(b.dataset.brv); A.render(); }; });
          qa('[data-open]', m).forEach(function (b) { b.addEventListener('click', function () { openReport(b.dataset.open, b.dataset.per ? { preset: b.dataset.per, from: F.lastRange && F.lastRange[0], to: F.lastRange && F.lastRange[1] } : null); }); });
          if (sub === 'dash') { bindDash(m); snapSave(m); }
          else if (sub === 'daily') bindDaily(m);
          else if (sub === 'reports') (F.cur ? bindReport : bindCatalog)(m);
          else if (sub === 'builder') bindBuilder(m);
          else bindSettings(m);
        }
      };
    }
    SUBS.forEach(function (k) { A.VIEWS[k] = view(k); });

    /* ---------- اختيار الفرع (يظهر فقط إذا كان الوكيل يقرأ أكثر من قاعدة) ---------- */
    function brBarHTML() {
      if (!multiBr()) return '';
      var v = viewBr();
      useBr(v === 'cmp' ? '*' : v);
      var opts = [{ code: '*', name: 'موحّد' }].concat(branches()).concat([{ code: 'cmp', name: 'مقارنة الفروع' }]);
      return '<div class="br-bar" role="group" aria-label="الفرع"><span class="br-l">الفرع</span><div class="seg">' + opts.map(function (o) {
        return '<button class="seg-b' + (v === o.code ? ' on' : '') + '" data-brv="' + esc(o.code) + '">' + esc(o.name) + '</button>';
      }).join('') + '</div></div>';
    }
    function brNote() { return multiBr() ? brName(viewBr()) : ''; }

    function syncLine() {
      var m = F.meta || {}, ck = m.check || {};
      var lb = m.agent && m.agent.last_beat;
      return '<div class="fin-sync"><span class="fs-dot' + (ck.balanced === false ? ' bad' : '') + '"></span><span class="fs-t">آخر بيانات من سراج ' + (m.last ? N(String(m.last).slice(5, 16).replace('-', '/')) : '—') + '</span>' +
        (ck.balanced === false ? '<span class="badge b-flag">القيود غير متوازنة في سراج</span>' : ck.balanced ? '<span class="fs-ok">القيود متوازنة ✓</span>' : '') +
        (lb ? '<span class="fs-ag">الوكيل ' + N(String(lb).slice(11, 16)) + '</span>' : '') + '<button class="btn sm ghost fs-btn" data-frefresh aria-label="تحديث البيانات">' + ICON.refresh + '<span class="bt-txt">تحديث</span></button></div>';
    }

    /* ---------- اختيار الفترة (موحّد للوحة والتقارير) ---------- */
    var QUICK = [['today', 'اليوم'], ['week', 'الأسبوع'], ['month', 'الشهر'], ['@q', 'الربع'], ['year', 'السنة']];
    var ICON_CAL = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true" style="vertical-align:-3px"><rect x="3" y="4" width="18" height="17" rx="2"/><path d="M3 9h18M8 2v4M16 2v4"/></svg>';
    var ICON_XLS = '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M6 2h9l5 5v15H6z"/><path d="M9 11l5 6M14 11l-5 6"/></svg>';
    var ICON_EDIT = '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg>';
    function rangeText(a, b) {
      var d1 = +a.slice(8, 10), m1 = +a.slice(5, 7), y1 = a.slice(0, 4), d2 = +b.slice(8, 10), m2 = +b.slice(5, 7), y2 = b.slice(0, 4);
      if (a === b) return d1 + ' ' + MONTHS[m1 - 1] + ' ' + y1;
      if (y1 === y2 && m1 === m2) return d1 + ' – ' + d2 + ' ' + MONTHS[m1 - 1] + ' ' + y1;
      if (y1 === y2) return d1 + ' ' + MONTHS[m1 - 1] + ' – ' + d2 + ' ' + MONTHS[m2 - 1] + ' ' + y1;
      return d1 + ' ' + MONTHS[m1 - 1] + ' ' + y1 + ' – ' + d2 + ' ' + MONTHS[m2 - 1] + ' ' + y2;
    }
    function perRange(ps) { return presetRange(ps.preset, ps.from, ps.to, ps.year, ps.month); }
    function isCmp(p) { return p === 'cmpq' || p === 'cmpm'; }
    function isQ(p) { return /^q[1-4]$/.test(p) || p === 'quarter' || p === 'cmpq'; }
    function yearsAvail() {
      if (!F.cache.years) { var mn = T().jl.reduce(function (x, l) { return l.d && l.d < x ? l.d : x; }, today()); var out = []; for (var y = +today().slice(0, 4); y >= +mn.slice(0, 4); y--) out.push(String(y)); F.cache.years = out; }
      return F.cache.years;
    }
    function periodHTML(ps, key, o) {
      o = o || {};
      var r = perRange(ps), cmp = isCmp(ps.preset), pr = o.prev && !cmp ? prevRange(r[0], r[1], ps.preset) : null;
      var on = function (k) { return k === '@q' ? isQ(ps.preset) : ps.preset === k; };
      var moreOn = !QUICK.some(function (k) { return on(k[0]); });
      var qLbl = ps.preset === 'cmpq' ? 'مقارنة الأرباع' : /^q[1-4]$/.test(ps.preset) ? QNAMES[+ps.preset[1] - 1] : ps.preset === 'quarter' ? 'هذا الربع' : 'الربع';
      return '<div class="per"><div class="per-strip" role="group" aria-label="الفترة">' + QUICK.map(function (k) {
        return '<button class="per-b' + (on(k[0]) ? ' on' : '') + '" ' + (k[0] === '@q' ? 'data-pq="' + key + '"' : 'data-pset="' + key + '|' + k[0] + '"') + '>' + (k[0] === '@q' ? esc(qLbl) + ' <i class="car">▾</i>' : k[1]) + '</button>';
      }).join('') + '<button class="per-b per-more' + (moreOn ? ' on' : '') + '" data-per="' + key + '">' + (moreOn ? esc(presetName(ps.preset, ps.year, ps.month)) : 'فترة أخرى') + ' <i class="car">▾</i></button></div>' +
        '<div class="per-info">' + ICON_CAL + ' <b>' + esc(cmp ? presetName(ps.preset, ps.year) + ' (' + rangeText(r[0], r[1]) + ')' : rangeText(r[0], r[1])) + '</b>' +
        (ps.year && ps.year !== today().slice(0, 4) && !cmp && /^q|mon/.test(ps.preset) ? '' : '') + (pr ? '<span class="per-prev">مقارنة بـ ' + esc(rangeText(pr[0], pr[1])) + '</span>' : '') + '</div></div>';
    }
    function yearChips(y) { var ys = yearsAvail(); return ys.length > 1 ? '<div class="ps-years">' + ys.map(function (x) { return '<button class="chip' + (x === y ? ' on' : '') + '" data-yr="' + x + '">' + x + '</button>'; }).join('') + '</div>' : ''; }
    function quarterSheet(ps, allowCmp) {
      return new Promise(function (res) {
        var y = ps.year || today().slice(0, 4);
        sheet('اختر الربع', '<div id="qsb"></div>', function (s) {
          var draw = function () {
            var t = today();
            q('#qsb', s.el).innerHTML = yearChips(y) + '<div class="ps-q">' + [0, 1, 2, 3].map(function (i) {
              var rr = presetRange('q' + (i + 1), null, null, y), fut = rr[0] > t, sel = ps.preset === 'q' + (i + 1) && (ps.year || t.slice(0, 4)) === y;
              return '<button class="ps-qb' + (sel ? ' on' : '') + '" data-setp="q' + (i + 1) + '"' + (fut ? ' disabled' : '') + '><b>' + QNAMES[i] + '</b><span>' + MONTHS[i * 3] + ' – ' + MONTHS[i * 3 + 2] + '</span>' + (fut ? '<em>لم يبدأ</em>' : rr[1] < monthEnd(rr[1].slice(0, 7)) || (rr[1] === t) ? '<em>حتى اليوم</em>' : '') + '</button>';
            }).join('') + '</div>' + (allowCmp ? '<button class="ps-cmp' + (ps.preset === 'cmpq' ? ' on' : '') + '" data-setp="cmpq"><b>كل الأرباع: مقارنة بينها</b><span>عمود لكل ربع في ' + y + ' مع الإجمالي</span></button>' : '');
            qa('[data-yr]', s.el).forEach(function (b) { b.onclick = function () { y = b.dataset.yr; draw(); }; });
            qa('[data-setp]', s.el).forEach(function (b) { b.onclick = function () { s.done = true; s.close(); res({ preset: b.dataset.setp, year: y }); }; });
          };
          draw();
          s.onclose = function () { if (!s.done) res(null); };
        });
      });
    }
    function periodSheet(ps, allowCmp) {
      return new Promise(function (res) {
        var y = ps.year || today().slice(0, 4), r0 = perRange(ps);
        sheet('اختر الفترة', '<div id="psb"></div>', function (s) {
          var draw = function () {
            var t = today(), cy = y === t.slice(0, 4);
            var b = function (k, l, extra, dis) { return '<button class="ps-b' + (ps.preset === k && (!extra || extra === ps.month) ? ' on' : '') + '" data-setp="' + k + '"' + (extra ? ' data-mon="' + extra + '"' : '') + (dis ? ' disabled' : '') + '>' + l + '</button>'; };
            q('#psb', s.el).innerHTML =
              '<div class="ps-sec"><div class="ps-h">سريع</div><div class="ps-grid">' + b('today', 'اليوم') + b('yesterday', 'أمس') + b('week', 'هذا الأسبوع') + b('last7', 'آخر 7 أيام') + b('month', 'هذا الشهر') + b('lastmonth', 'الشهر الماضي') + '</div></div>' +
              (yearsAvail().length > 1 ? '<div class="ps-sec"><div class="ps-h">السنة</div>' + yearChips(y) + '</div>' : '') +
              '<div class="ps-sec"><div class="ps-h">شهر من ' + y + '</div><div class="ps-grid ps-m">' + MONTHS.map(function (mn, i) { var mm = y + '-' + ('0' + (i + 1)).slice(-2); return b('mon', mn, mm, mm + '-01' > t); }).join('') + '</div></div>' +
              '<div class="ps-sec"><div class="ps-h">ربع من ' + y + '</div><div class="ps-grid">' + [1, 2, 3, 4].map(function (i) { var rr = presetRange('q' + i, null, null, y); return '<button class="ps-b' + (ps.preset === 'q' + i && (ps.year || t.slice(0, 4)) === y ? ' on' : '') + '" data-setp="q' + i + '"' + (rr[0] > t ? ' disabled' : '') + '>' + QNAMES[i - 1] + '</button>'; }).join('') + '</div></div>' +
              '<div class="ps-sec"><div class="ps-h">السنة كاملة</div><div class="ps-grid">' + '<button class="ps-b" data-yfull>سنة ' + y + (cy ? ' حتى اليوم' : '') + '</button>' +
              (allowCmp ? '<button class="ps-b ps-c' + (ps.preset === 'cmpq' ? ' on' : '') + '" data-setp="cmpq">مقارنة الأرباع ' + y + '</button><button class="ps-b ps-c' + (ps.preset === 'cmpm' ? ' on' : '') + '" data-setp="cmpm">مقارنة الأشهر ' + y + '</button>' : '') + '</div></div>' +
              '<div class="ps-sec"><div class="ps-h">فترة محددة</div><div class="ps-cust"><label>من<input type="date" class="input num" id="psf" value="' + r0[0] + '"></label><label>إلى<input type="date" class="input num" id="pst" value="' + r0[1] + '"></label><button class="btn primary" data-pscust>تطبيق</button></div></div>';
            qa('[data-yr]', s.el).forEach(function (bb) { bb.onclick = function () { y = bb.dataset.yr; draw(); }; });
            qa('[data-setp]', s.el).forEach(function (bb) { bb.onclick = function () { s.done = true; s.close(); res({ preset: bb.dataset.setp, year: y, month: bb.dataset.mon || null }); }; });
            q('[data-yfull]', s.el).onclick = function () { s.done = true; s.close(); res({ preset: 'custom', from: y + '-01-01', to: (y + '-12-31') > t ? t : y + '-12-31', year: y }); };
            q('[data-pscust]', s.el).onclick = function () { var f = q('#psf', s.el).value, tt = q('#pst', s.el).value; if (!f || !tt || f > tt) { toast('اختر تاريخين صحيحين', true); return; } s.done = true; s.close(); res({ preset: 'custom', from: f, to: tt }); };
          };
          draw();
          s.onclose = function () { if (!s.done) res(null); };
        });
      });
    }
    function bindPeriod(m, key, getPs, setPs, allowCmp) {
      var apply = function (patch) { if (!patch) return; var ps = Object.assign({}, getPs(), patch); if (patch.preset !== 'custom') { var r = presetRange(ps.preset, null, null, ps.year, ps.month); ps.from = r[0]; ps.to = r[1]; } setPs(ps); };
      qa('[data-pset^="' + key + '|"]', m).forEach(function (b) { b.onclick = function () { apply({ preset: b.dataset.pset.split('|')[1], year: null, month: null }); }; });
      var bq = q('[data-pq="' + key + '"]', m); if (bq) bq.onclick = function () { quarterSheet(getPs(), allowCmp).then(apply); };
      var bm = q('[data-per="' + key + '"]', m); if (bm) bm.onclick = function () { periodSheet(getPs(), allowCmp).then(apply); };
    }

    /* ---------- لوحة المؤشرات (بطاقات) ---------- */
    var DASH_DIMS = ['cust', 'item', 'st', 'ag', 'xcust', 'xitem'];
    // ماذا يفتح الضغط على البطاقة: التقرير المختار، وإلا تلقائياً: حركات حساباتها، أو التقرير المناسب لما تحسبه
    var CARD_AUTO = { 'مبيعات': 'sales_trend', 'كمية_مبيعات': 'sales_trend', 'مبيعات_إجمالي': 'sales_trend', 'فواتير_مبيع': 'sales_trend', 'عملاء_مشترون': 'sales_cust', 'هدايا': 'sales_trend',
      'مرتجعات': 'sales_returns', 'كمية_مرتجعات': 'sales_returns', 'ربح': 'gross_profit', 'تكلفة_مبيعات': 'gross_profit', 'مشتريات': 'purch', 'كمية_مشتريات': 'purch_item',
      'مديونية': 'recv_balances', 'تحصيل': 'collections_cust', 'الموردون': 'pay_balances', 'رصيد_صناديق': 'boxes', 'مقبوضات': 'receipts', 'مدفوعات': 'payments', 'مخزون_كمية': 'stock_store', 'مخزون_قيمة': 'stock_store' };
    function cardTerms(c) { return c.terms && c.terms.length ? c.terms : (c.f ? fToTerms(c.f) || [] : []); }
    function cardAction(c) {
      if (c.rep === '-') return null;
      if (c.rep && R[c.rep]) return { rep: c.rep };
      var tt = cardTerms(c), codes = [];
      tt.forEach(function (t) { if (TKMAP[t.k] && TKMAP[t.k].type === 'acc') (t.acc || []).forEach(function (x) { if (codes.indexOf(x) < 0) codes.push(x); }); });
      if (!codes.length && c.f) { var m, re = /\[([^\]]+)\]/g; while ((m = re.exec(c.f))) splitList(m[1]).forEach(function (x) { if (codes.indexOf(x) < 0) codes.push(x); }); }
      if (codes.length) return { rep: 'ledger', accs: codes };
      for (var i = 0; i < tt.length; i++) { var k = CARD_AUTO[tt[i].k]; if (k && R[k]) return { rep: k }; }
      return null;
    }
    // شريط مؤشرات أعلى التقرير (مثل تقييم المخزون)
    function kpiVal(k) { return k.t === 'money' ? fm(k.v) : k.t === 'int' ? fk(k.v) : k.t === 'pct' ? (Number(k.v) || 0).toFixed(1) + '%' : String(k.v); }
    function repKpisHTML(ks) { return '<div class="rep-kpis">' + ks.map(function (k) { return '<div class="rk-t' + (k.bad ? ' bad' : '') + (k.dr ? ' tap' : '') + '"' + (k.dr ? ' data-kdr="' + esc(k.dr) + '" title="اضغط لرؤية التفاصيل"' : '') + '><span class="rk-l">' + esc(k.l) + '</span><b' + (String(kpiVal(k)).length > 13 ? ' style="font-size:.82em"' : '') + ' title="' + esc(kpiVal(k)) + '">' + esc(kpiVal(k)) + '</b>' + (k.s ? '<span class="rk-s">' + esc(k.s) + '</span>' : '') + '</div>'; }).join('') + '</div>'; }
    function cardHTML(c, r, pr, i) {
      var v = r.err ? null : r.v, pv = pr && !pr.err ? pr.v : null;
      var ch = c.cmp && pv ? (v - pv) / Math.abs(pv) * 100 : null, good = c.good === 'down' ? ch < 0 : ch > 0;
      var act = cardAction(c), tag = act ? 'button' : 'div';
      return '<' + tag + (tag === 'button' ? ' data-crep="' + esc(act.rep) + '" data-ci="' + i + '"' : '') + ' class="kpi fin-kpi' + (tag === 'button' ? ' tap' : '') + '" title="' + esc(itemText(c)) + '"><span class="k-n">' + esc(c.name) + '</span>' +
        (r.err ? '<b class="num">—</b><small class="down">خطأ: ' + esc(r.err) + '</small>' : '<b class="num">' + fmtVal(v, c.fmt || 'money0') + '</b>') +
        (ch !== null && isFinite(ch) ? '<small class="k-ch ' + (Math.abs(ch) < 0.05 ? '' : good ? 'up' : 'down') + '">' + (ch > 0 ? '▲ ' : ch < 0 ? '▼ ' : '') + fp(Math.abs(ch)) + ' <span class="muted">عن السابقة</span></small>' : '') +
        collSplitHTML(c, r) +
        (c.sub && r.sub !== null && r.sub !== undefined ? '<small class="muted">' + fmtVal(r.sub, c.subfmt || 'int') + ' ' + esc(c.subl || '') + '</small>' : '') + '</' + tag + '>';
    }
    // بطاقة التحصيل (كل التحصيل): سطر صغير «نقدي · بنوك» تحت الرقم
    function collSplitHTML(c, r) {
      if (r.err || !F.lastRange) return '';
      var tt = cardTerms(c);
      if (tt.length !== 1 || tt[0].k !== 'تحصيل' || tt[0].box || (tt[0].flt && Object.keys(tt[0].flt).length)) return '';
      var gf = F.gflt, x = collSplit(F.lastRange[0], F.lastRange[1], gf ? recvFor(gf) : null);
      if (!x.tot) return '';
      var seg = function (cls, l, v) { return '<span class="cs-' + cls + '"><i></i>' + l + ' <b>' + fmtVal(v, c.fmt || 'money0') + '</b></span>'; };
      return '<span class="k-split">' + seg('cash', 'نقدي', x.cash) + seg('bank', 'بنوك', x.bank) + (x.other > 0.5 ? seg('oth', 'مقاصة', x.other) : '') + '</span>' +
        '<span class="k-bar" aria-hidden="true"><i class="cs-cash" style="width:' + (x.cash / x.tot * 100).toFixed(1) + '%"></i><i class="cs-bank" style="width:' + (x.bank / x.tot * 100).toFixed(1) + '%"></i></span>';
    }
    function dashPs() { return F.dash || (F.dash = { preset: 'month' }); }
    function dashRange() { return perRange(dashPs()); }
    function dashHTML() {
      var ps = dashPs(), r = dashRange(), list = cards(), gf = F.gflt, rv = recvFor(gf), cmp = isCmp(ps.preset);
      F.lastRange = r;
      var h = '<div class="card head-card"><div class="hc-top"><h2 class="hc-sub">الفترة</h2>' + (canEdit() ? '<button class="btn sm ghost" data-custom>' + ICON_EDIT + '<span class="bt-txt">تخصيص البطاقات</span></button>' : '') + '</div>' +
        periodHTML(ps, 'dash') + fltPanelHTML(DASH_DIMS, gf, 'dash') + '</div>';
      if (viewBr() === 'cmp') {
        var bs = branches(), bv = bs.map(function (b) { return withBr(b.code, function () { return evalList(list, r[0], r[1], gf); }); }), tv = evalList(list, r[0], r[1], gf);
        h += '<div class="card scroll-x fin-table"><h3>مقارنة الفروع · ' + esc(rangeText(r[0], r[1])) + '</h3><table class="tbl fin"><thead><tr><th>المؤشر</th>' + bs.map(function (b) { return '<th class="n">' + esc(b.name) + '</th>'; }).join('') + '<th class="n">الموحّد</th></tr></thead><tbody>' +
          list.map(function (c, i) { var cell = function (v) { return '<td class="n">' + (v[i].err ? '—' : fmtVal(v[i].v, c.fmt || 'money0')) + '</td>'; }; return '<tr><td>' + esc(c.name) + '</td>' + bv.map(cell).join('') + cell(tv).replace('<td class="n">', '<td class="n"><b>').replace('</td>', '</b></td>') + '</tr>'; }).join('') + '</tbody></table>' +
          '<p class="small muted" style="margin:8px 0 0">كل فرع من قاعدة بياناته في سراج. الموحّد يجمع الفروع كلها.</p></div>';
        if (list.length) h += '<div class="card"><h3>' + esc(list[0].name) + '</h3>' + chartSVG({ type: 'bar', x: 'name', y: ['v'], yl: [list[0].name] }, bs.map(function (b, j) { return { name: b.name, v: bv[j][0].err ? 0 : bv[j][0].v }; })) + '</div>';
        return h;
      }
      if (cmp) {
        var pcs = comparePeriods(ps.preset, ps.year), vals = pcs.map(function (c) { return evalList(list, c.from, c.to, gf); });
        h += '<div class="card scroll-x fin-table"><h3>' + esc(presetName(ps.preset, ps.year)) + '</h3><table class="tbl fin"><thead><tr><th>المؤشر</th>' + pcs.map(function (c) { return '<th class="n">' + esc(c.l) + '</th>'; }).join('') + '</tr></thead><tbody>' +
          list.map(function (c, i) { return '<tr><td>' + esc(c.name) + '</td>' + vals.map(function (v) { return '<td class="n">' + (v[i].err ? '—' : fmtVal(v[i].v, c.fmt || 'money0')) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>';
        if (list.length) h += '<div class="card"><h3>' + esc(list[0].name) + '</h3>' + chartSVG({ type: 'bar', x: 'name', y: ['v'], yl: [list[0].name] }, pcs.map(function (c, j) { return { name: c.l, v: vals[j][0].err ? 0 : vals[j][0].v }; })) + '</div>';
        return h;
      }
      var pr = prevRange(r[0], r[1], ps.preset), ds = dataStart(), hasCmp = list.some(function (c) { return c.cmp; }), canCmp = pr[0] >= ds;
      var cur = evalList(list, r[0], r[1], gf), prev = hasCmp && canCmp ? evalList(list, pr[0], pr[1], gf) : [];
      h += '<div class="kpis fin-kpis">' + list.map(function (c, i) { return cardHTML(c, cur[i], prev[i], i); }).join('') + '</div>';
      if (hasCmp) h += '<p class="kpi-cmp">' + (canCmp
        ? '<span class="kc-ar"><b class="up">▲</b><b class="down">▼</b></span><span>النسب في البطاقات مقارنة بالفترة</span><b class="kc-d">' + esc(rangeText(pr[0], pr[1])) + '</b>'
        : '<span class="kc-i">i</span><span>لا تظهر نسب المقارنة: الفترة السابقة (' + esc(rangeText(pr[0], pr[1])) + ') تبدأ قبل بداية بيانات المنظومة في</span><b class="kc-d">' + esc(rangeText(ds, ds)) + '</b>') + '</p>';
      var months = [], m0 = r[1].slice(0, 7);
      for (var i = 5; i >= 0; i--) { var mm = m0, k = i; while (k-- > 0) mm = addD(mm + '-01', -1).slice(0, 7); months.push(mm); }
      var series = months.map(function (mm) { var e = monthEnd(mm) > r[1] ? r[1] : monthEnd(mm); return { name: MONTHS[+mm.slice(5, 7) - 1], net: salesStats(mm + '-01', e, gf).net, coll: collections(mm + '-01', e, '', false, rv) }; });
      h += '<div class="grid2"><div class="card"><h3>المبيعات والتحصيل · آخر 6 أشهر</h3>' + chartSVG({ type: 'bar', x: 'name', y: ['net', 'coll'], yl: ['صافي المبيعات', 'التحصيل'] }, series) + '</div>';
      var top = R.sales_cust.run({ from: r[0], to: r[1], top: 7, flt: gf }).rows;
      h += '<div class="card"><h3>أعلى العملاء مبيعاً</h3>' + (top.length ? chartSVG({ type: 'hbar', x: 'name', y: ['net'], yl: ['صافي المبيعات'] }, top) : '<p class="muted">لا مبيعات في الفترة</p>') + '</div></div>';
      h += '<div class="card"><h3>تقارير سريعة</h3><div class="quick-reps">' + [['exec_summary', 'الملخص التنفيذي'], ['sales_item', 'المبيعات حسب الصنف'], ['sales_cust', 'المبيعات حسب العميل'], ['collections_daily', 'التحصيل اليومي'],
        ['recv_aging', 'أعمار الديون'], ['stock_balance', 'أرصدة المخزون'], ['boxes', 'الصناديق والبنوك'], ['income', 'قائمة الدخل']].map(function (x) { return '<button class="qr" data-qopen="' + x[0] + '">' + x[1] + '</button>'; }).join('') +
        '<button class="qr" data-gosub="daily">التقرير اليومي للإدارة</button></div></div>';
      return h;
    }
    function dashReportParams(id) {
      var ps = dashPs(), r = dashRange(), def = R[id], o = {};
      if (def.params.indexOf('period') >= 0) Object.assign(o, { preset: isCmp(ps.preset) && false ? 'custom' : ps.preset, year: ps.year || null, month: ps.month || null, from: r[0], to: r[1] }); else o.asof = r[1];
      if (def.params.indexOf('flt') >= 0) o.flt = F.gflt || null;
      return o;
    }
    function bindDash(m) {
      bindPeriod(m, 'dash', dashPs, function (ps) { F.dash = ps; A.render(); }, true);
      qa('[data-crep]', m).forEach(function (b) { b.onclick = function () { var c = cards()[Number(b.dataset.ci)], act = c && cardAction(c), rep = b.dataset.crep, o = dashReportParams(rep); if (act && act.accs) { o.accs = act.accs; o.account = ''; } openReport(rep, o); }; });
      qa('[data-qopen]', m).forEach(function (b) { b.onclick = function () { openReport(b.dataset.qopen, dashReportParams(b.dataset.qopen)); }; });
      qa('[data-gosub]', m).forEach(function (b) { b.onclick = function () { go(b.dataset.gosub); }; });
      var cu = q('[data-custom]', m);
      if (cu) cu.onclick = function () { F.setTab = 'cards'; go('settings'); };
      bindFltPanel(m, 'dash', DASH_DIMS, function () { return F.gflt; }, function (f) { F.gflt = f; A.render(); });
    }

    /* ---------- التقرير اليومي للإدارة ---------- */
    function dailyCols() {
      var d = F.dailyDate || F.D.maxDate || today(), cols = [];
      if (F.dailyMode === 'days7') for (var i = 6; i >= 0; i--) { var x = addD(d, -i); cols.push({ l: dayShort(x), from: x, to: x }); }
      else cols.push({ l: dayShort(d), from: d, to: d });
      if (F.dailyMtd) cols.push({ l: 'MTD ' + MON_EN[+d.slice(5, 7) - 1], from: d.slice(0, 7) + '-01', to: d });
      return cols;
    }
    function dailyData() {
      var def = dailyDef(), cols = dailyCols();
      var vals = cols.map(function (c) { return evalList(def.rows, c.from, c.to, F.dflt); });
      return { def: def, cols: cols, vals: vals, date: F.dailyDate || F.D.maxDate || today() };
    }
    function dailyTable(D, cls) {
      return '<table class="' + cls + '"><thead><tr><th class="dh-s">Subject</th>' + D.cols.map(function (c) { return '<th class="dh-d">' + esc(c.l) + '</th>'; }).join('') + '</tr></thead><tbody>' +
        D.def.rows.map(function (r, i) {
          if (!itemF(r)) return '<tr class="dsep"><th colspan="' + (D.cols.length + 1) + '">' + esc(r.name) + '</th></tr>';
          return '<tr><th class="dl">' + esc(r.name) + '</th>' + D.vals.map(function (v) { var x = v[i]; return '<td class="dv"' + (x.err ? ' title="' + esc(x.err) + '"' : '') + '>' + (x.err ? '<span class="derr">خطأ</span>' : fmtVal(x.v, r.fmt || 'dec2')) + '</td>'; }).join('') + '</tr>';
        }).join('') + '</tbody></table>';
    }
    // علامة «قيد التطوير» للتقرير اليومي: إعداد عام (مع الإعدادات المالية) ونسخة محلية تقرأها القائمة الجانبية
    function devDaily() {
      var u = F.config && F.config.ui, on;
      if (u && u.devd !== undefined) on = u.devd !== false; else { try { on = localStorage.getItem('rk.devDaily') !== 'off'; } catch (e) { on = true; } }
      try { localStorage.setItem('rk.devDaily', on ? 'on' : 'off'); } catch (e) {}
      return on;
    }
    function setDevDaily(on) {
      try { localStorage.setItem('rk.devDaily', on ? 'on' : 'off'); } catch (e) {}
      var ui = Object.assign({}, (F.config && F.config.ui) || {}, { devd: !!on });
      if (!F.config) F.config = {}; F.config.ui = ui;
      if (window.RKShell) RKShell.navBadges();
      return saveConfigKey('ui', ui, 'rk.finUi').then(function () { F.config.ui = Object.assign({}, F.config.ui || {}, { devd: !!on }); });
    }
    // تحديث التقرير المفتوح تلقائياً عند وصول بيانات جديدة (إعداد عام؛ الافتراضي: شريط «وصلت بيانات أحدث»)
    function autoRep() { var u = F.config && F.config.ui; return !!(u && u.arep === true); }
    function setAutoRep(on) {
      var ui = Object.assign({}, (F.config && F.config.ui) || {}, { arep: !!on });
      if (!F.config) F.config = {}; F.config.ui = ui;
      return saveConfigKey('ui', ui, 'rk.finUi').then(function () { F.config.ui = Object.assign({}, F.config.ui || {}, { arep: !!on }); });
    }
    // المستخدم مشغول: يكتب في خانة، أو نافذة مفتوحة، أو يحدد نصاً
    function formDirty() { return qa('#main input, #main textarea').some(function (x) { return (x.type === 'password' || x.type === 'text' || x.tagName === 'TEXTAREA') && x.value !== x.defaultValue; }); }
    function userBusy() {
      var a = document.activeElement, sel = window.getSelection ? String(window.getSelection()) : '';
      return !!((a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) || document.querySelector('.sheet, .modal, #print:not(:empty)') || sel.trim());
    }
    function autoRepRefresh(tries) {
      clearTimeout(autoRepRefresh.t);
      if (F.sub !== 'reports' || !F.cur) return;
      if (userBusy() && (tries || 0) < 150) { autoRepRefresh.t = setTimeout(function () { autoRepRefresh((tries || 0) + 1); }, 2000); return; }
      var y = window.scrollY; A.render(); setTimeout(function () { window.scrollTo(0, y); }, 0);
      toast('حُدّث التقرير بأحدث بيانات سراج');
    }
    function dailyHTML() {
      var D = dailyData(), errs = [];
      D.def.rows.forEach(function (r, i) { D.vals.forEach(function (v) { if (v[i].err && errs.indexOf(r.name) < 0) errs.push(r.name); }); });
      var h = (devDaily() ? '<div class="dev-note" role="note"><span class="dev-ic">!</span><div class="grow"><b>التقرير اليومي قيد التطوير</b><span>قد تتغير بنوده وطريقة حسابها خلال التطوير. راجع الأرقام قبل اعتمادها.</span></div></div>' : '') +
        '<div class="card head-card"><div class="hc-top"><div class="grow"><h2>' + esc(D.def.title || 'التقرير اليومي للإدارة') + '</h2></div><div class="rh-act">' +
        '<button class="btn sm" data-dxls aria-label="Excel">' + ICON_XLS + '<span class="bt-txt">Excel</span></button><button class="btn sm" data-dprt aria-label="طباعة">' + ICON.print + '<span class="bt-txt">طباعة / PDF</span></button>' + (canEdit() ? '<button class="btn sm ghost" data-dcustom aria-label="تخصيص الأسطر">' + ICON_EDIT + '<span class="bt-txt">تخصيص</span></button>' : '') + '</div></div>' +
        '<div class="day-nav"><button class="iconbtn" data-dprev aria-label="اليوم السابق" title="اليوم السابق"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg></button><label class="day-date">' + ICON_CAL + '<input type="date" class="input num" id="ddate" value="' + D.date + '"></label><button class="iconbtn" data-dnext aria-label="اليوم التالي" title="اليوم التالي"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M15 6l-6 6 6 6"/></svg></button>' +
        '<span class="day-lbl">' + esc(DOW[new Date(d2t(D.date)).getUTCDay()] + ' ' + rangeText(D.date, D.date)) + '</span></div>' +
        '<div class="seg" role="group" aria-label="الأعمدة"><button class="seg-b' + (F.dailyMode !== 'days7' ? ' on' : '') + '" data-dmode="day">يوم واحد</button><button class="seg-b' + (F.dailyMode === 'days7' ? ' on' : '') + '" data-dmode="days7">آخر 7 أيام</button>' +
        '<button class="seg-b' + (F.dailyMtd ? ' on' : '') + '" data-dmtd>+ من بداية الشهر</button></div>' +
        fltPanelHTML(DASH_DIMS, F.dflt, 'daily') +
        (errs.length ? '<div class="msg err" style="margin-top:8px">أسطر فيها خطأ: ' + esc(errs.join('، ')) + (canEdit() ? '. صحّحها من «تخصيص الأسطر».' : '') + '</div>' : '') + '</div>';
      if (viewBr() === 'cmp') {
        branches().forEach(function (b) {
          h += '<div class="card scroll-x"><h3>' + esc(b.name) + '</h3><div class="daily-wrap">' + withBr(b.code, function () { return dailyTable(dailyData(), 'daily'); }) + '</div></div>';
        });
        h += '<div class="card scroll-x"><h3>الموحّد (كل الفروع)</h3><div class="daily-wrap">' + dailyTable(D, 'daily') + '</div>' +
          '<p class="small muted" style="margin:10px 0 0">الأرصدة والمخزون في نهاية اليوم، والمبيعات والتحصيل لليوم نفسه.</p></div>';
        return h;
      }
      h += '<div class="card scroll-x"><div class="daily-wrap">' + dailyTable(D, 'daily') + '</div>' +
        '<p class="small muted" style="margin:10px 0 0">الأرصدة والمخزون في نهاية اليوم، والمبيعات والتحصيل لليوم نفسه.</p></div>';
      return h;
    }
    function bindDaily(m) {
      var setD = function (d) { F.dailyDate = d; A.render(); };
      q('#ddate', m).onchange = function () { if (this.value) setD(this.value); };
      qa('[data-dmode]', m).forEach(function (b) { b.onclick = function () { F.dailyMode = b.dataset.dmode; A.render(); }; });
      q('[data-dmtd]', m).onclick = function () { F.dailyMtd = !F.dailyMtd; A.render(); };
      q('[data-dprev]', m).onclick = function () { setD(addD(F.dailyDate || F.D.maxDate || today(), -1)); };
      q('[data-dnext]', m).onclick = function () { setD(addD(F.dailyDate || F.D.maxDate || today(), 1)); };
      bindFltPanel(m, 'daily', DASH_DIMS, function () { return F.dflt; }, function (f) { F.dflt = f; A.render(); });
      var cu = q('[data-dcustom]', m);
      if (cu) cu.onclick = function () { F.setTab = 'daily'; go('settings'); };
      q('[data-dxls]', m).onclick = function () { exportDaily(); };
      q('[data-dprt]', m).onclick = function () {
        var D = dailyData(), P = document.getElementById('print');
        P.innerHTML = '<div class="p-rep p-daily"><div class="p-head"><img src="logo.png" alt=""><div class="t"><b>' + esc(D.def.title || 'التقرير اليومي للإدارة') + '</b><span>شركة راكان لاستيراد المواد الغذائية والتوزيع · ' + esc(D.date) + '</span></div><span class="p-copy">' + esc('طُبع ' + RK.nowStr().slice(0, 16)) + '</span></div>' +
          (noteF({ flt: F.dflt }) ? '<p class="p-note">' + esc(noteF({ flt: F.dflt })) + '</p>' : '') + dailyTable(D, 'daily pd') + '<p class="p-note">من بيانات سراج حتى ' + esc((F.meta && F.meta.last) || '') + '</p></div>';
        setTimeout(function () { window.print(); }, 150);
      };
    }
    // Excel منسّق (برتقالي وكحلي مثل نموذج الإدارة)
    var XS = {
      border: { top: { style: 'thin', color: { rgb: 'A6A6A6' } }, bottom: { style: 'thin', color: { rgb: 'A6A6A6' } }, left: { style: 'thin', color: { rgb: 'A6A6A6' } }, right: { style: 'thin', color: { rgb: 'A6A6A6' } } },
      font: function (o) { return Object.assign({ name: 'Calibri', sz: 11 }, o || {}); }
    };
    function xcell(v, s, z) { var c = { v: v === null || v === undefined ? '' : v, t: typeof v === 'number' ? 'n' : 's', s: s }; if (z && c.t === 'n') { c.z = z; s.numFmt = z; } return c; }
    function exportDaily() {
      A.withXLSX().then(function (X) {
        var D = dailyData(), ws = {}, R0 = 0, nc = D.cols.length + 1;
        var put = function (r, c, cell) { ws[X.utils.encode_cell({ r: r, c: c })] = cell; };
        put(0, 0, xcell(D.def.title || 'التقرير اليومي للإدارة', { font: XS.font({ bold: true, sz: 14, color: { rgb: '1F3864' } }) }));
        put(1, 0, xcell('شركة راكان لاستيراد المواد الغذائية والتوزيع · ' + D.date + (noteF({ flt: F.dflt }) ? ' · ' + noteF({ flt: F.dflt }) : ''), { font: XS.font({ color: { rgb: '595959' } }) }));
        R0 = 3;
        var hs = { font: XS.font({ bold: true, color: { rgb: 'FFFFFF' }, sz: 12 }), fill: { fgColor: { rgb: 'ED7D31' } }, alignment: { horizontal: 'center', vertical: 'center' }, border: XS.border };
        put(R0, 0, xcell('Subject', hs)); D.cols.forEach(function (c, j) { put(R0, j + 1, xcell(c.l, Object.assign({}, hs))); });
        D.def.rows.forEach(function (r, i) {
          var rr = R0 + 1 + i;
          if (!itemF(r)) { put(rr, 0, xcell(r.name, { font: XS.font({ bold: true, color: { rgb: 'FFFFFF' } }), fill: { fgColor: { rgb: '0C4CA2' } }, border: XS.border })); for (var j = 1; j < nc; j++) put(rr, j, xcell('', { fill: { fgColor: { rgb: '0C4CA2' } }, border: XS.border })); return; }
          put(rr, 0, xcell(r.name, { font: XS.font({ bold: true, color: { rgb: 'FFFFFF' } }), fill: { fgColor: { rgb: '1F3864' } }, alignment: { vertical: 'center' }, border: XS.border }));
          D.vals.forEach(function (v, j) {
            var x = v[i], z = r.fmt === 'int' || r.fmt === 'money0' ? '#,##0' : r.fmt === 'money' ? '#,##0.000' : r.fmt === 'pct' ? '0.0"%"' : '#,##0.00';
            put(rr, j + 1, xcell(x.err ? 'خطأ' : Math.round(x.v * 1000) / 1000, { font: XS.font({ sz: 12 }), alignment: { horizontal: 'center' }, border: XS.border }, z));
          });
        });
        ws['!ref'] = X.utils.encode_range({ s: { r: 0, c: 0 }, e: { r: R0 + D.def.rows.length, c: nc - 1 } });
        ws['!cols'] = [{ wch: 30 }].concat(D.cols.map(function () { return { wch: 18 }; }));
        ws['!rows'] = []; ws['!rows'][R0] = { hpt: 22 };
        var wb = X.utils.book_new(); X.utils.book_append_sheet(wb, ws, 'Daily');
        download(X, wb, 'rakan-daily-' + D.date + '.xlsx');
      }).catch(function (e) { toast(e.message, true); });
    }
    function download(X, wb, fname) {
      var blob = new Blob([X.write(wb, { bookType: 'xlsx', type: 'array' })], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = fname;
      document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
    }

    /* ---------- الرسوم ---------- */
    var COLORS = ['#0C4CA2', '#F15C22', '#2E9E6A', '#7A5AF8', '#C2410C'];
    /* ---------- الرسوم البيانية: تُرسم بالعرض الفعلي للبطاقة حتى لا تتداخل النصوص ---------- */
    var CHARTS = {}, chartSeq = 0, measCtx = null;
    function chartSVG(ch, rows) {
      if (ch.rowsOverride) rows = ch.rowsOverride;
      rows = rows.filter(function (r) { return !r._b || ch.type !== 'hbar'; }).slice(0, ch.limit || rows.length);
      if (!rows.length) return '';
      var id = 'ch' + (++chartSeq); CHARTS[id] = { ch: ch, rows: rows };
      var legend = ch.y.length > 1 ? '<div class="legend">' + ch.y.map(function (k, i) { return '<span><i style="background:' + COLORS[i % COLORS.length] + '"></i>' + esc(ch.yl[i]) + '</span>'; }).join('') + '</div>' : '';
      return legend + '<div class="chart-box" data-cid="' + id + '">' + drawChart(ch, rows, 640) + '</div>';
    }
    function textW(t, px, bold) {
      try { if (typeof document !== 'undefined') { measCtx = measCtx || document.createElement('canvas').getContext('2d'); measCtx.font = (bold ? '700 ' : '400 ') + px + 'px RkNum, Tajawal, sans-serif'; return measCtx.measureText(String(t)).width; } } catch (e) {}
      return String(t).length * px * 0.56;
    }
    function fitText(t, px, maxW) { t = String(t); if (textW(t, px) <= maxW) return t; while (t.length > 2 && textW(t + '…', px) > maxW) t = t.slice(0, -1); return t + '…'; }
    function niceTicks(min, max, n) {
      if (min === max) { if (max === 0) max = 1; else if (max > 0) min = 0; else max = 0; }
      var raw = (max - min) / n, mag = Math.pow(10, Math.floor(Math.log(raw) / Math.LN10)), e = raw / mag;
      var step = (e >= 7.5 ? 10 : e >= 3.5 ? 5 : e >= 1.5 ? 2 : 1) * mag, lo = Math.floor(min / step + 1e-9) * step, hi = Math.ceil(max / step - 1e-9) * step, out = [];
      for (var v = lo; v <= hi + step / 2; v += step) out.push(Math.abs(v) < step / 1e6 ? 0 : v);
      return out;
    }
    function axisUnit(maxAbs) { return maxAbs >= 1e6 ? [1e6, 'بالمليون'] : maxAbs >= 1e4 ? [1e3, 'بالألف'] : [1, '']; }
    function unitNum(v, u) { var x = v / u; return (Math.abs(x) >= 100 || u === 1 ? Math.round(x) : Math.round(x * 10) / 10).toLocaleString('en-US'); }
    function svgEsc(t) { return esc(String(t)); }
    function drawChart(ch, rows, W) {
      W = Math.max(260, Math.round(W)); var small = W < 480, fs = small ? 11.5 : 12.5, C0 = COLORS;
      var vals = []; rows.forEach(function (r) { ch.y.forEach(function (k) { vals.push(Number(r[k]) || 0); }); });
      var max = Math.max.apply(null, vals.concat([0])), min = Math.min.apply(null, vals.concat([0])), maxAbs = Math.max(Math.abs(max), Math.abs(min));
      var tipOf = function (r, k, v) { return svgEsc(r[ch.x]) + (ch.y.length > 1 ? ' · ' + svgEsc(ch.yl[ch.y.indexOf(k)] || '') : '') + ': ' + fk(v); };
      if (ch.type === 'hbar') {
        var rh = small ? 30 : 32, vw = textW(fk(maxAbs), fs) + 10, lw = Math.min(Math.max.apply(null, rows.map(function (r) { return textW(r[ch.x], fs); })) + 8, W * (small ? 0.42 : 0.36)), bx = W - lw - 8, area = Math.max(40, bx - vw - 4);
        var out = rows.map(function (r, i) {
          var v = Number(r[ch.y[0]]) || 0, w = Math.max(2, Math.abs(v) / (maxAbs || 1) * area), yy = i * rh;
          return '<g><title>' + tipOf(r, ch.y[0], v) + '</title><text x="' + (W - 2) + '" y="' + (yy + rh / 2 + 4) + '" text-anchor="start" class="cl" style="direction:rtl;unicode-bidi:plaintext">' + svgEsc(fitText(r[ch.x], fs, lw - 6)) + '</text>' +
            '<rect x="' + (bx - w) + '" y="' + (yy + 7) + '" width="' + w + '" height="' + (rh - 14) + '" rx="4" fill="' + (v < 0 ? C0[1] : C0[0]) + '"></rect>' +
            '<text x="' + (bx - w - 6) + '" y="' + (yy + rh / 2 + 4) + '" text-anchor="end" class="cv">' + fk(v) + '</text></g>';
        }).join('');
        var hh = rows.length * rh;
        return '<svg class="chart hb" width="100%" viewBox="0 0 ' + W + ' ' + hh + '" role="img" direction="ltr" style="direction:ltr;font-size:' + fs + 'px">' + out + '</svg>';
      }
      var ticks = niceTicks(min, max, small ? 4 : 5), tmin = ticks[0], tmax = ticks[ticks.length - 1], u = axisUnit(Math.max(Math.abs(tmin), Math.abs(tmax)));
      var tl = ticks.map(function (v) { return unitNum(v, u[0]); }), pl = Math.max.apply(null, tl.map(function (t) { return textW(t, fs - 0.5); })) + 12, pr = 10, pt = u[1] ? 22 : 12;
      // تسميات المحور الأفقي: نحذف السنة إن كانت واحدة لكل الأعمدة، ونميل التسميات أو نتخطى بعضها إذا ضاق المكان
      var labels = rows.map(function (r) { return String(r[ch.x] == null ? '' : r[ch.x]).replace(/^أسبوع /, ''); }), yearCap = '';
      // تواريخ: أسبوع «من – إلى» أو يوم ← يوم/شهر، والسنة في العنوان
      var dm = labels.map(function (l) { return l.match(/^(\d{4})-(\d\d)-(\d\d)(?:\s*[–-]\s*\d{4}-\d\d-\d\d)?$/); });
      if (labels.length > 1 && dm.every(Boolean)) { labels = dm.map(function (m) { return +m[3] + '/' + +m[2]; }); if (dm.every(function (m) { return m[1] === dm[0][1]; })) yearCap = dm[0][1]; }
      var ym = labels.map(function (l) { var m = l.match(/^(.+?)\s+(\d{4})$/); return m ? m : null; });
      if (ym.every(Boolean) && ym.every(function (m) { return m[2] === ym[0][2]; }) && labels.length > 1) { labels = ym.map(function (m) { return m[1]; }); yearCap = ym[0][2]; }
      var n = rows.length, iw = W - pl - pr, bw = iw / n, lwMax = Math.max.apply(null, labels.map(function (l) { return textW(l, fs); }));
      var rot = lwMax + 10 > bw, step = rot ? Math.max(1, Math.ceil((fs + 4) / (bw * 0.574))) : 1, cut = small ? 86 : 120;
      var lab = labels.map(function (l) { return rot ? fitText(l, fs, cut) : l; }), lw2 = Math.max.apply(null, lab.map(function (l) { return textW(l, fs); }));
      var pb = rot ? Math.ceil(lw2 * 0.574 + fs * 0.82 + 14) : fs + 16, H = (small ? 190 : 230) + pb + pt, ih = H - pt - pb;
      var y = function (v) { return pt + ih - (v - tmin) / ((tmax - tmin) || 1) * ih; };
      var g = ticks.map(function (v, i) { var yy = y(v); return '<line x1="' + pl + '" x2="' + (W - pr) + '" y1="' + yy + '" y2="' + yy + '" class="' + (v === 0 ? 'gl0' : 'gl') + '"></line><text x="' + (pl - 7) + '" y="' + (yy + 4) + '" text-anchor="end" class="cv">' + tl[i] + '</text>'; }).join('');
      var cap = (u[1] || yearCap) ? '<text x="' + (W - pr) + '" y="13" text-anchor="start" class="cap" style="direction:rtl;unicode-bidi:plaintext">' + svgEsc([u[1] ? 'القيم ' + u[1] : '', yearCap ? 'سنة ' + yearCap : ''].filter(Boolean).join(' · ')) + '</text>' : '';
      var cx = function (i) { return pl + bw * i + bw / 2; }, base = H - pb + fs + 6;
      var xl = lab.map(function (l, i) {
        if (i % step && i !== n - 1) return ''; if (i === n - 1 && i % step && (n - 1) % step < step / 2 && n > step) return '';
        return rot ? '<text x="' + cx(i) + '" y="' + (H - pb + 12) + '" text-anchor="start" class="cl" transform="rotate(-35 ' + cx(i) + ' ' + (H - pb + 12) + ')" style="direction:rtl;unicode-bidi:plaintext">' + svgEsc(l) + '</text>'
          : '<text x="' + cx(i) + '" y="' + base + '" text-anchor="middle" class="cl" style="direction:rtl;unicode-bidi:plaintext">' + svgEsc(l) + '</text>';
      }).join('');
      var body = '', ns = ch.y.length;
      if (ch.type === 'line') {
        ch.y.forEach(function (k, j) {
          var pts = rows.map(function (r, i) { return cx(i).toFixed(1) + ',' + y(Number(r[k]) || 0).toFixed(1); }).join(' ');
          body += '<polyline points="' + pts + '" fill="none" stroke="' + C0[j % C0.length] + '" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"></polyline>';
          if (n <= 60) rows.forEach(function (r, i) { var v = Number(r[k]) || 0; body += '<circle cx="' + cx(i) + '" cy="' + y(v) + '" r="' + (n <= 24 ? 3.5 : 2.5) + '" fill="#fff" stroke="' + C0[j % C0.length] + '" stroke-width="2"><title>' + tipOf(r, k, v) + '</title></circle>'; });
        });
      } else {
        var gw = Math.min(bw * 0.74, 46 * ns), sw = gw / ns, showV = ns === 1 && sw >= 26 && n <= 16, y0 = y(0 < tmin ? tmin : 0 > tmax ? tmax : 0);
        rows.forEach(function (r, i) {
          ch.y.forEach(function (k, j) {
            var v = Number(r[k]) || 0, y1 = y(v), x0 = pl + bw * i + (bw - gw) / 2 + sw * j;
            body += '<rect x="' + x0.toFixed(1) + '" y="' + Math.min(y0, y1).toFixed(1) + '" width="' + Math.max(1, sw - (ns > 1 ? 2 : 0)).toFixed(1) + '" height="' + Math.max(1, Math.abs(y1 - y0)).toFixed(1) + '" rx="3" fill="' + (ns === 1 && v < 0 ? C0[1] : C0[j % C0.length]) + '"><title>' + tipOf(r, k, v) + '</title></rect>';
            if (showV && v) { var tv = unitNum(v, u[0]); if (textW(tv, fs - 1) < sw + 6) body += '<text x="' + (x0 + sw / 2) + '" y="' + (v >= 0 ? y1 - 5 : y1 + fs + 2) + '" text-anchor="middle" class="cvb">' + tv + '</text>'; }
          });
        });
      }
      return '<svg class="chart" width="100%" viewBox="0 0 ' + W + ' ' + H + '" role="img" direction="ltr" style="direction:ltr;font-size:' + fs + 'px">' + cap + g + body + xl + '</svg>';
    }
    function fitCharts() {
      if (typeof document === 'undefined') return;
      var live = {};
      qa('.chart-box[data-cid]', document).forEach(function (el) {
        var id = el.dataset.cid, sp = CHARTS[id]; live[id] = 1; if (!sp) return;
        var w = el.clientWidth; if (!w || Math.abs(w - (el._w || 0)) < 3) return;
        el._w = w; el.innerHTML = drawChart(sp.ch, sp.rows, w);
      });
      Object.keys(CHARTS).forEach(function (k) { if (!live[k] && +k.slice(2) < chartSeq - 40) delete CHARTS[k]; });
    }
    if (typeof document !== 'undefined' && typeof MutationObserver !== 'undefined' && !window.__rkChartObs) {
      var fitQ = 0, queueFit = function () { if (fitQ) return; fitQ = 1; requestAnimationFrame(function () { fitQ = 0; fitCharts(); }); };
      window.__rkChartObs = new MutationObserver(function (ms) { for (var i = 0; i < ms.length; i++) if (ms[i].addedNodes.length) { queueFit(); return; } });
      window.__rkChartObs.observe(document.body || document.documentElement, { childList: true, subtree: true });
      window.addEventListener('resize', queueFit);
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { qa('.chart-box', document).forEach(function (el) { el._w = 0; }); fitCharts(); });
    }
    function short(v) { var a = Math.abs(v); return (a >= 1e6 ? (v / 1e6).toFixed(1) + 'م' : a >= 1e3 ? (v / 1e3).toFixed(0) + 'أ' : fk(v)); }

    function backBtnHTML() {
      var pk = window.RKNav && RKNav.peek(), to = 'التقارير';
      if (pk) to = pk.fin && pk.fin.cur ? (pk.fin.cur.custom ? pk.fin.cur.custom.name : (R[pk.fin.cur.id] || {}).name || 'التقرير السابق') : pk.tab === 'reports' ? 'التقارير' : RKNav.tabName(pk.tab) || 'السابق';
      return '<button class="hc-back2" data-back aria-label="رجوع إلى ' + esc(to) + '" title="رجوع إلى ' + esc(to) + '"><span class="hb-ar">→</span><span class="hb-t">' + esc(to) + '</span></button>';
    }
    // لقطة من حالة التقارير لسجل التنقل، واستعادتها عند الرجوع
    function navSnap() { return { cur: F.cur ? { id: F.cur.id, custom: F.cur.custom, p: JSON.parse(JSON.stringify(F.cur.p || {})), sort: F.cur.sort } : null, rcat: F.rcat, rq: F.rq, setTab: F.setTab, ib: F.ib ? Object.assign({}, F.ib) : null, mgt: F.mgt }; }
    function navApply(s) { if (!s) { F.cur = null; return; } F.cur = s.cur ? { id: s.cur.id, custom: s.cur.custom, p: s.cur.p, sort: s.cur.sort } : null; F.rcat = s.rcat; F.rq = s.rq || ''; F.ib = s.ib || null; if (s.mgt) F.mgt = s.mgt; if (s.setTab) F.setTab = s.setTab; }
    // روابط من التقارير المطبوعة (PDF): ?dl={r,f,t,v,b,d,x} تفتح التقرير ثم تفصيل السطر، و x=1 تنزّل Excel التفصيل
    function dlURL(r, p, key, x) { var o = { r: r, f: p.from, t: p.to, d: key }; if (p.view) o.v = p.view; if (F.br !== undefined && F.br !== null) o.b = F.br; if (x) o.x = 1; return location.origin + location.pathname + '?dl=' + encodeURIComponent(JSON.stringify(o)); }
    try { var dlq = new URLSearchParams(location.search).get('dl'); if (dlq) F.dl = JSON.parse(dlq); } catch (e) {}
    function dlRun() {
      var d = F.dl; if (!d) return; F.dl = null;
      try { history.replaceState(history.state, '', location.pathname + '#reports'); } catch (e) {}
      if (!R[d.r]) return;
      if (d.b !== undefined && multiBr()) setBr(d.b);
      var p0 = { preset: 'custom', from: d.f, to: d.t }; if (d.v) p0.view = d.v;
      A.st.tab = 'reports'; F.sub = 'reports'; openReport(d.r, p0, { noPush: true });
      setTimeout(function () {
        var p = (F.cur && F.cur.p) || p0, def = R[d.r];
        if (!d.d || !def.drill) return;
        if (d.x) { try { var r = def.drill(p, d.d); exportXLSX({ cols: r.cols || [], rows: r.rows || [], total: r.total }, r.title, p); } catch (e) { toast('تعذّر تنزيل الملف: ' + e.message, true); } }
        openDrill(def, p, d.d);
      }, 500);
    }
    function openReport(id, params, opt) {
      // نحفظ المكان الحالي (لوحة المؤشرات، قائمة التقارير، أو تقرير آخر) لنرجع إليه بنفس موضع التمرير
      if (!F.cur) F.catY = A.st.tab === 'reports' ? (window.scrollY || 0) : 0;
      if (window.RKNav && !(opt && opt.noPush)) RKNav.push();
      var def = id.indexOf('c:') === 0 ? F.reports.filter(function (r) { return 'c:' + r.id === id; })[0] : null;
      if (!def && !R[id]) { toast('التقرير غير موجود', true); return; }
      var t = today();
      var base = { preset: 'month', from: t.slice(0, 7) + '-01', to: t, asof: t, gran: 'day', level: 3, top: 0, rby: 'cust', vby: 'none', box: 'all', nonzero: 'nz', measure: 'value', idle: 30, boxkind: 'all', etype: 'all', flt: null };
      var saved = (st.finParams || {})[id] || {};
      if (def) (def.def.kind === 'ready' && R[def.def.base] ? R[def.def.base].sel || [] : []).forEach(function (x) { base[x[0]] = x[2][0][0]; });
      else (R[id].sel || []).forEach(function (x) { base[x[0]] = x[2][0][0]; });
      var dd0 = def ? (def.def.kind === 'ready' && R[def.def.base] ? R[def.def.base] : { params: ['period'] }) : R[id];
      if (dd0 && ((dd0.params.indexOf('asof') >= 0 && dd0.params.indexOf('period') < 0) || dd0.year) && !saved.preset) { base.preset = 'year'; base.from = t.slice(0, 4) + '-01-01'; }
      var p = Object.assign(base, def && def.def.p ? def.def.p : {}, saved, params || {});
      if (!(params && params.accs)) delete p.accs;   // حسابات البطاقة تُستعمل فقط عند الفتح من البطاقة
      var pin = pinnedFilter(), ddef = def ? (def.def.kind === 'ready' && R[def.def.base] ? R[def.def.base] : null) : R[id];
      if (!pin && p._pin) { p.flt = null; delete p._pin; }
      if (pin && ddef && ddef.params.indexOf('flt') >= 0 && !(params && params.flt)) { var pf = fltFor(pin.flt, fdimsFor(ddef)); if (pf) { p.flt = pf; p._pin = pin.name; } }
      if (def && !saved.view && def.def.view) p.view = JSON.parse(JSON.stringify(def.def.view));
      if (params && params.preset) { p.year = params.year || null; p.month = params.month || null; }
      var dd = def ? (def.def.kind === 'ready' && R[def.def.base] ? R[def.def.base] : { params: ['period'] }) : R[id];
      if (isCmp(p.preset) && dd.params.indexOf('period') < 0) p.preset = 'month';
      F.cur = { id: id, custom: def, p: p };
      go('reports');
      window.scrollTo(0, 0);
    }

    function curDef() { var c = F.cur; if (c.custom && c.custom.def.kind === 'ready' && R[c.custom.def.base]) return Object.assign({}, R[c.custom.def.base], { name: c.custom.name, desc: customDesc(c.custom.def) }); return c.custom ? { name: c.custom.name, desc: customDesc(c.custom.def), params: c.custom.def.kind === 'formula' ? ['period', 'flt'] : ['period'], fdims: DASH_DIMS } : R[c.id]; }
    function usesPrev(id) { var r = R[id]; if (r._up === undefined) r._up = /prevRange\(|custMetrics\(/.test(String(r.run)) && r.params.indexOf('period') >= 0; return r._up; }
    function runCur() {
      var c = F.cur, p = c.p;
      if (p.preset && p.preset !== 'custom') { var r = presetRange(p.preset, p.from, p.to, p.year, p.month); p.from = r[0]; p.to = r[1]; }
      var fn = function (pp) { return c.custom ? runCustom(c.custom.def, pp) : R[c.id].run(pp); };
      var dp0 = curDef().params; if (dp0.indexOf('asof') >= 0 && dp0.indexOf('period') < 0 && p.to) p.asof = p.to;
      if (multiBr() && viewBr() === 'cmp') {
        var bs = branches(), pcsB = bs.map(function (b) { return { l: b.name, code: b.code }; });
        var oc = runCompare(function (pp, pc) { return withBr(pc.code, function () { return isCmp(pp.preset) && curDef().params.indexOf('period') >= 0 ? runCompare(fn, pp) : fn(pp); }); }, p, pcsB);
        c.rawCols = oc && oc.cols; return applyView(oc, p.view);
      }
      var dp = curDef().params; if (dp.indexOf('asof') >= 0 && dp.indexOf('period') < 0 && p.to) p.asof = p.to;
      var sp = splitInfo(p.flt), out;
      if (sp && p.gsplit === 'cols' && !isCmp(p.preset)) {
        out = runCompare(function (pp, pc) { var f2 = Object.assign({}, parseFilter(pp.flt)); f2[sp.key] = ['@' + pc.code]; return fn(Object.assign({}, pp, { flt: f2 })); }, p, sp.vals.map(function (v) { return { l: sp.name(v), code: v }; }));
        if (out && out.note) out.note = out.note.replace('مقارنة الفروع حسب', 'مقارنة ' + sp.title + ' المحددة حسب');
        if (out) out._split = sp.key;
      } else out = isCmp(p.preset) && curDef().params.indexOf('period') >= 0 ? runCompare(fn, p) : fn(p);
      if (multiBr() && out && !out.empty) out.note = brNote() + (out.note ? ' · ' + plain(out.note) : '');
      // تقارير تقارن بالفترة السابقة: تنبيه إذا كانت الفترة السابقة قبل بداية البيانات
      if (out && !out.empty && !c.custom && R[c.id] && usesPrev(c.id) && p.from) { var pr0 = prevRange(p.from, p.to, p.preset); if (pr0[0] < dataStart()) out.note = 'لا توجد بيانات للفترة السابقة (' + rangeText(pr0[0], pr0[1]) + ') لأن بيانات المنظومة تبدأ من ' + rangeText(dataStart(), dataStart()) + '، فأعمدة المقارنة صفر' + (out.note ? ' · ' + out.note : ''); }
      c.rawCols = out && out.cols; var vw = applyView(out, p.view); if (out && out._split) return vw; var g1 = groupBySel(vw, p.flt, c.id && R[c.id] && R[c.id].cat === 'cgrp' ? 'none' : grpMode(p)); return g1 && g1._grouped ? g1 : itemGroupBy(g1, p.flt, p.igx);
    }
    // مقارنة الأرباع أو الأشهر: يُشغَّل التقرير لكل فترة، ويُعرض رقم واحد يختاره المستخدم في عمود لكل فترة
    var CMP_PREF = ['net', 'tot', 'v', 'a', 'sales', 'val', 'inn', 'pur', 'qty', 'q', 'dr', 'n'];
    var CMP_NOSUM = /^(close|bal|open|avg|avgp|margin|share|rp|cr|ch|cover|lim|cost|p|min|max|spread|daily|age)$/;
    // pcsIn: أعمدة جاهزة (الفروع)؛ بدونها تكون الأعمدة فترات (أرباع أو أشهر)
    function runCompare(fn, p, pcsIn) {
      var pcs = pcsIn || comparePeriods(p.preset, p.year);
      if (!pcs.length) return { cols: [C('m', '')], rows: [], empty: 'لا توجد فترات للمقارنة في هذه السنة' };
      var res = pcs.map(function (c) { return pcsIn ? fn(p, c) : fn(Object.assign({}, p, { preset: 'custom', from: c.from, to: c.to })); });
      var base = res.filter(function (r) { return r && r.cols && r.cols.length > 1 && !r.empty; })[0];
      if (!base) return res[0];
      var nums = base.cols.filter(function (c) { return isNum(c); });
      if (!nums.length) return { cols: [C('m', '')], rows: [], empty: 'هذا التقرير لا يحتوي أرقاماً للمقارنة' };
      var mk = nums.filter(function (c) { return c.k === p.cmpcol; })[0] || CMP_PREF.map(function (k) { return nums.filter(function (c) { return c.k === k; })[0]; }).filter(Boolean)[0] || nums[0];
      var firstNum = base.cols.indexOf(nums[0]), keyCols = base.cols.slice(0, Math.max(1, Math.min(2, firstNum))).filter(function (c) { return !isNum(c); });
      var rows = [], idx = {};
      res.forEach(function (r, j) {
        (r.rows || []).forEach(function (row) {
          var key = keyCols.map(function (c) { return plain(row[c.k]); }).join('|');
          var o = idx[key];
          if (!o) { o = idx[key] = { _lvl: row._lvl, _b: row._b, _hl: row._hl, _acc: row._acc, _dr: row._dr, _fmt: row._fmt }; keyCols.forEach(function (c) { o[c.k] = row[c.k]; }); rows.push(o); }
          var v = row[mk.k]; if (typeof v === 'number') o['p' + j] = (o['p' + j] || 0) + v;
        });
      });
      var sumOk = mk.t !== 'pct' && !CMP_NOSUM.test(mk.k);
      rows.forEach(function (o) {
        if (sumOk) o.tot = pcs.reduce(function (sm, c, j) { return sm + (o['p' + j] || 0); }, 0);
        var n = pcs.length; if (n > 1 && typeof o['p' + (n - 1)] === 'number' && o['p' + (n - 2)]) o.chg = (o['p' + (n - 1)] - o['p' + (n - 2)]) / Math.abs(o['p' + (n - 2)]) * 100;
      });
      var cols = keyCols.concat(pcs.map(function (c, j) { return C('p' + j, c.l, mk.t); }));
      if (sumOk) cols.push(C('tot', 'الإجمالي', mk.t));
      if (pcs.length > 1 && !pcsIn) cols.push(C('chg', 'تغيّر آخر فترة', 'pct'));
      var total = null;
      if (res.some(function (r) { return r.total && typeof r.total[mk.k] === 'number'; })) {
        total = { name: 'الإجمالي' };
        pcs.forEach(function (c, j) { var t = res[j].total; total['p' + j] = t && typeof t[mk.k] === 'number' ? t[mk.k] : null; });
        if (sumOk) total.tot = pcs.reduce(function (sm, c, j) { return sm + (total['p' + j] || 0); }, 0);
        var n2 = pcs.length; if (n2 > 1 && total['p' + (n2 - 2)]) total.chg = (total['p' + (n2 - 1)] - total['p' + (n2 - 2)]) / Math.abs(total['p' + (n2 - 2)]) * 100;
      }
      var chartRows = pcs.map(function (c, j) { return { name: c.l, v: total ? total['p' + j] || 0 : rows.reduce(function (sm, o) { return sm + (o._b ? 0 : o['p' + j] || 0); }, 0) }; });
      return { cols: cols, rows: rows, total: total, cmp: { cols: nums.map(function (c) { return [c.k, c.l]; }), mk: mk.k },
        chart: { type: 'bar', x: 'name', y: ['v'], yl: [mk.l], rowsOverride: chartRows }, note: (pcsIn ? 'مقارنة الفروع حسب: ' : 'المقارنة حسب: ') + mk.l + (base.note ? ' · ' + plain(base.note) : '') };
    }

    /* ---------- التصفية (عملاء، أصناف، مخازن…) ---------- */
    // البُعد ← مفتاح التصفية، والعنوان، ونص زر الإضافة
    var DIM = { cust: ['cust', 'العملاء', 'عميل', 'عملاء محددون بالاسم'], supp: ['cust', 'الموردون', 'مورد', 'موردون محددون بالاسم'], item: ['item', 'الأصناف', 'صنف', 'أصناف محددة'], st: ['st', 'المخازن', 'مخزن', 'مخزن أو سيارة'], ag: ['ag', 'المناديب', 'مندوب', 'مناديب محددون'],
      cacc: ['cacc', 'حسابات العملاء', 'حساب عملاء', 'كل العملاء تحت حساب رئيسي أو فرعي من الدليل'], cgrp: ['cgrp', 'مجموعات العملاء', 'مجموعة عملاء', 'المجموعات المعرّفة في الإعدادات'],
      cat: ['cat', 'فئات المناديب', 'فئة مندوب', 'جملة، تجزئة، أسواق…'], u: ['u', 'المستخدمون', 'مستخدم', 'من أدخل الفاتورة'],
      xcust: ['xcust', 'استثناء العملاء', 'استثناء عميل', 'إخفاء عملاء محددين'], xcacc: ['xcacc', 'استثناء حسابات العملاء', 'استثناء حساب عملاء', 'إخفاء كل العملاء تحت حساب'], xcgrp: ['xcgrp', 'استثناء مجموعات العملاء', 'استثناء مجموعة', 'إخفاء مجموعة عملاء'],
      xcat: ['xcat', 'استثناء فئات المناديب', 'استثناء فئة', 'إخفاء فئة مناديب'], xitem: ['xitem', 'استثناء الأصناف', 'استثناء صنف', 'إخفاء أصناف محددة'],
      icl: ['icl', 'تصنيفات الأصناف', 'تصنيف أصناف', 'الشركة أو الفئة من شجرة تصنيفات سراج'], igrp: ['igrp', 'مجموعات الأصناف', 'مجموعة أصناف', 'المجموعات المعرّفة في الإعدادات وفي سراج'],
      xicl: ['xicl', 'استثناء تصنيفات الأصناف', 'استثناء تصنيف', 'إخفاء تصنيف أصناف'], xigrp: ['xigrp', 'استثناء مجموعات الأصناف', 'استثناء مجموعة أصناف', 'إخفاء مجموعة أصناف'] };
    var FDIMS = {}; Object.keys(DIM).forEach(function (k) { FDIMS[k] = DIM[k][1]; });
    function fdimsFor(def) { return normDims(def.fdims || (def.cat === 'stock' ? ['item', 'st', 'xitem'] : def.cat === 'purch' ? ['supp', 'item', 'st', 'u'] : ['cust', 'item', 'st', 'ag', 'cat', 'u', 'xcust', 'xitem'])); }
    // كل تقرير فيه تصفية العميل يأخذ معها حسابات العملاء ومجموعاتهم، وكل تقرير فيه المندوب يأخذ فئات المناديب
    function normDims(d) {
      var o = d.slice(), add = function (after, k) { if (o.indexOf(k) >= 0) return; var i = o.indexOf(after); o.splice(i < 0 ? o.length : i + 1, 0, k); };
      if (o.indexOf('cust') >= 0) { add('cust', 'cacc'); add('cacc', 'cgrp'); }
      if (o.indexOf('xcust') >= 0) { add('xcust', 'xcacc'); add('xcacc', 'xcgrp'); }
      if (o.indexOf('item') >= 0) { add('item', 'icl'); add('icl', 'igrp'); }
      if (o.indexOf('xitem') >= 0) { add('xitem', 'xicl'); add('xicl', 'xigrp'); }
      if (o.indexOf('ag') >= 0) { add('ag', 'cat'); if (o.indexOf('xcust') >= 0 || o.indexOf('xitem') >= 0) add(o.indexOf('xitem') >= 0 ? 'xitem' : 'xcgrp', 'xcat'); }
      return o;
    }
    function fltOptions(dim) {
      var Tt = T(), out = [], seen = {};
      var addAcc = function (id, name) { if (seen[id] || !id) return; seen[id] = 1; var a = acc(id); out.push({ id: '@' + id, name: name || (a ? a.name : id), sub: a ? a.code : '' }); };
      if (dim === 'cust' || dim === 'xcust') { F.D.invs.forEach(function (v) { if (v.c === SALE || v.c === SRET) addAcc(v.ck, v.name); }); recvIds().forEach(function (id) { addAcc(id); }); }
      else if (dim === 'supp') { F.D.invs.forEach(function (v) { if (v.c === PUR || v.c === PRET) addAcc(v.ck, v.name); }); payIds().forEach(function (id) { addAcc(id); }); }
      else if (dim === 'item' || dim === 'xitem') {
        var used = {}; Tt.invl.forEach(function (l) { used[l.item] = 1; });
        Object.keys(Tt.item).forEach(function (id) { if (used[id]) out.push({ id: '@' + id, name: itemName(id), sub: String(Tt.item[id].code || '') }); });
      } else if (dim === 'st' || dim === 'xst') {
        var mix = stMixed(), bro = {}; branches().forEach(function (b, i) { bro[b.code] = i; });
        return Object.keys(Tt.st).map(function (id) { var b = stBr(id); return { id: '@' + id, name: storeName(id), grp: mix ? brName(b) : '', go: mix ? (bro[b] !== undefined ? bro[b] : 99) : 0 }; })
          .sort(function (a, b) { return (a.go - b.go) || String(a.name).localeCompare(String(b.name), 'ar'); });
      }
      else if (dim === 'ag') Object.keys(Tt.ag).forEach(function (id) { out.push({ id: '@' + id, name: repName(id) }); });
      else if (dim === 'cat' || dim === 'xcat') repCats().forEach(function (c) { out.push({ id: '@' + c, name: c }); });
      else if (dim === 'cgrp' || dim === 'xcgrp') { cgList().forEach(function (g, i) { out.push({ id: '@' + g.id, name: g.name, sub: (g.codes || []).join('، '), ord: i }); }); out.push({ id: '@' + CG_NONE, name: 'بدون مجموعة', ord: 999 }); return out; }
      else if (dim === 'icl' || dim === 'xicl') { return iclTree().map(function (c) { return { id: '@' + c.id, name: c.name, sub: (c.code || '') + ' · ' + c.n + ' صنف', lvl: c.lvl }; }); }
      else if (dim === 'igrp' || dim === 'xigrp') { return igrpList().map(function (g) { return { id: '@' + g.id, name: g.name, sub: g.sub }; }); }
      else if (dim === 'cacc' || dim === 'xcacc') { var tr = custTreeAccs(), base = tr.length ? Math.min.apply(null, tr.map(function (a) { return a.lvl; })) : 1; return tr.map(function (a) { return { id: '@' + a.id, name: a.name, sub: a.code + ' · ' + a.kids.length + ' فرع', lvl: a.lvl - base }; }); }
      else if (dim === 'u') Object.keys(Tt.us).forEach(function (id) { out.push({ id: '@' + id, name: userName(id) }); });
      return out.sort(function (a, b) { return String(a.name).localeCompare(String(b.name), 'ar'); });
    }
    function fObj(f) { return f && typeof f === 'object' ? f : (parseFilter(f) || {}); }
    function fCount(f) { f = fObj(f); return Object.keys(f).reduce(function (n, k) { return n + ((f[k] && f[k].length) || 0); }, 0); }
    // شريط التصفية: كل تصفية مطبّقة مجموعة بعنوانها وقيمها (كل قيمة تُحذف وحدها)، وزر «إضافة تصفية» يفتح قائمة مرتبة: عرض فقط / استثناء
    function fltPanelHTML(dims, f, key) {
      f = fObj(f);
      var applied = dims.filter(function (d) { var v = f[DIM[d][0]]; return v && v.length; });
      applied = applied.filter(function (d, i) { return applied.map(function (x) { return DIM[x][0]; }).indexOf(DIM[d][0]) === i; });
      var inc = dims.filter(function (d) { return !/^x/.test(d); }), exc = dims.filter(function (d) { return /^x/.test(d); });
      var tile = function (d) { var n = (f[DIM[d][0]] || []).length; return '<button class="fx-tile' + (/^x/.test(d) ? ' x' : '') + (n ? ' on' : '') + '" data-fadd="' + key + '|' + d + '"><b>' + esc(DIM[d][1]) + (n ? ' <span class="fx-n">' + n + '</span>' : '') + '</b><span>' + esc(DIM[d][3] || '') + '</span></button>'; };
      var open = F.fpOpen && F.fpOpen[key];
      return '<div class="fx' + (applied.length ? ' has' : '') + '"><div class="fx-bar"><span class="fx-t">' + ICON_FILTER + ' التصفية' + (applied.length ? ' <span class="fp-cnt">' + fCount(f) + '</span>' : '') + '</span>' +
        (applied.length ? '<div class="fp-applied fx-list">' + applied.map(function (d) {
          var k = DIM[d][0], v = f[k];
          return '<div class="fx-grp' + (/^x/.test(k) ? ' x' : '') + '"><button class="fx-k" data-fedit="' + key + '|' + d + '" title="تعديل">' + esc(DIM[d][1]) + ' ▾</button>' + v.map(function (x, i) {
            return '<span class="fp-tag' + (/^x/.test(k) ? ' x' : '') + '">' + esc(fltName(k, x)) + '<button aria-label="إزالة" data-frm="' + key + '|' + k + '|' + i + '">×</button></span>';
          }).join('') + '</div>';
        }).join('') + '</div>' : '<span class="fx-none small muted">بدون تصفية: يُعرض الكل</span>') +
        '<details class="fp fx-menu" data-fp="' + key + '"' + (open ? ' open' : '') + '><summary class="fx-add">+ إضافة تصفية</summary><div class="fx-pop">' +
        '<div class="fx-sec">عرض فقط</div><div class="fx-tiles">' + inc.map(tile).join('') + '</div>' +
        (exc.length ? '<div class="fx-sec x">استثناء (إخفاء)</div><div class="fx-tiles">' + exc.map(tile).join('') + '</div>' : '') + '</div></details>' +
        (savedFilters().length ? '<button class="fx-saved" data-fload="' + key + '">الفلاتر الجاهزة <span class="fx-n">' + savedFilters().length + '</span></button>' : '') +
        (applied.length ? '<button class="fx-save" data-fsave="' + key + '">☆ حفظ كفلتر جاهز</button><button class="fx-clear" data-fclr="' + key + '">مسح الكل</button>' : '') + '</div></div>';
    }
    function bindFltPanel(m, key, dims, getF, setF) {
      var dt = q('[data-fp="' + key + '"]', m); if (dt) dt.addEventListener('toggle', function () { F.fpOpen = F.fpOpen || {}; F.fpOpen[key] = dt.open; });
      var pick = function (d) {
        var k = DIM[d][0], f = Object.assign({}, fObj(getF()));
        F.fpOpen = F.fpOpen || {}; F.fpOpen[key] = false;
        pickMulti({ title: (/^x/.test(d) ? '' : 'عرض فقط: ') + DIM[d][1], hint: DIM[d][3], options: fltOptions(d), value: f[k] || [], resolve: d === 'st' || d === 'xst' ? stResolve : null }).then(function (v) { if (!v) { A.render(); return; } f[k] = v; if (!v.length) delete f[k]; setF(fCount(f) ? f : null); });
      };
      qa('[data-fadd^="' + key + '|"], [data-fedit^="' + key + '|"]', m).forEach(function (b) { b.onclick = function (e) { e.preventDefault(); pick((b.dataset.fadd || b.dataset.fedit).split('|')[1]); }; });
      qa('[data-frm^="' + key + '|"]', m).forEach(function (b) {
        b.onclick = function () { var p2 = b.dataset.frm.split('|'), f = Object.assign({}, fObj(getF())); f[p2[1]] = (f[p2[1]] || []).filter(function (x, i) { return i !== Number(p2[2]); }); if (!f[p2[1]].length) delete f[p2[1]]; setF(fCount(f) ? f : null); };
      });
      var c = q('[data-fclr="' + key + '"]', m);
      if (c) c.onclick = function () { setF(null); };
      var sv = q('[data-fsave="' + key + '"]', m); if (sv) sv.onclick = function () { saveCurrentFilter(getF()); };
      var ld = q('[data-fload="' + key + '"]', m); if (ld) ld.onclick = function () { pickSaved(dims).then(function (x) { if (!x) return; var f = fltFor(x.flt, dims); if (f) { setF(f); toast('طُبّق «' + x.name + '»'); } }); };
      // إغلاق القائمة عند الضغط خارجها
      if (dt && dt.open) setTimeout(function () { var h = function (e) { if (!dt.contains(e.target)) { dt.open = false; document.removeEventListener('click', h, true); } }; document.addEventListener('click', h, true); }, 0);
    }
    var ICON_FILTER = '<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true" style="vertical-align:-3px"><path fill="currentColor" d="M3 5h18l-7 8v6l-4 2v-8z"/></svg>';

    var ASOF_MOVE = { trial_bal: 1, coa: 1, recv_balances: 1, pay_balances: 1 };
    function paramsHTML(def, p) {
      var h = '';
      var has = function (k) { return def.params.indexOf(k) >= 0; };
      if (has('period')) h += periodHTML(p, 'rep');
      else if (has('asof')) h += periodHTML(p, 'rep') + '<div class="small muted asof-note">' + (ASOF_MOVE[(F.cur && ((F.cur.custom && F.cur.custom.def.base) || F.cur.id)) || ''] ? 'الفترة من ' + N(p.from || p.asof) + ' إلى ' + N(p.to || p.asof) + ((F.cur && F.cur.id) === 'trial_bal' ? '' : ': رصيد أول المدة وحركة الفترة والرصيد في نهايتها') : 'يُحسب حتى نهاية الفترة: ' + N(p.to || p.asof)) + '</div>';
      var sel = function (k, label, opts) { return '<label class="field fin-param"><span class="lbl">' + label + '</span><select class="input" data-pk="' + k + '">' + opts.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (String(p[k]) === String(o[0]) ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select></label>'; };
      var row = '';
      if ((isCmp(p.preset) || (p.gsplit === 'cols' && splitInfo(p.flt))) && F.cur && F.cur.res && F.cur.res.cmp) { if (!p.cmpcol || !F.cur.res.cmp.cols.some(function (c) { return c[0] === p.cmpcol; })) p.cmpcol = F.cur.res.cmp.mk; row += sel('cmpcol', 'الرقم المقارن', F.cur.res.cmp.cols); }

      if (has('asof2')) row += '<label class="field fin-param"><span class="lbl">مقارنة بتاريخ</span><input type="date" class="input num" data-pk="asof2" value="' + esc(p.asof2 || addD(p.asof.slice(0, 4) + '-01-01', -1)) + '"></label>';
      if (has('gran')) row += sel('gran', 'التجميع', GRAN);
      if (has('level')) row += sel('level', 'المستوى', [[1, 'المستوى 1'], [2, 'المستوى 2'], [3, 'المستوى 3'], [4, 'المستوى 4'], [5, 'المستوى 5'], [6, 'كل المستويات']]);
      if (has('top')) row += sel('top', 'العرض', [[0, 'الكل'], [10, 'أعلى 10'], [20, 'أعلى 20'], [50, 'أعلى 50'], [100, 'أعلى 100']]);
      if (has('measure')) row += sel('measure', 'القيمة', [['value', 'صافي المبيعات (د.ل)'], ['qty', 'الكمية']]);
      if (has('rmeas')) row += sel('rmeas', 'القيمة', [['net', 'صافي المبيعات (د.ل)'], ['profit', 'مجمل الربح'], ['qty', 'الكمية'], ['n', 'عدد الفواتير']].concat(def.rmeasX || []));
      if (has('rcat')) row += sel('rcat', 'فئة المندوب', [['', 'كل الفئات']].concat(repCats().map(function (c) { return [c, c]; })));
      if (has('rep')) {
        var rl = Object.keys(T().ag).filter(function (k) { return !p.rcat || repCat(k) === p.rcat; }).map(function (k) { return [k, repName(k) + ' · ' + repCat(k)]; }).sort(function (a, b) { return a[1].localeCompare(b[1], 'ar'); });
        if (rl.length && (!p.rep || !rl.some(function (x) { return x[0] === p.rep; }))) p.rep = rl[0][0];
        row += sel('rep', 'المندوب', rl);
      }
      if (has('rby')) row += sel('rby', 'حسب', [['cust', 'العميل'], ['item', 'الصنف']]);
      if (has('vby')) row += sel('vby', 'العرض', [['none', 'كل سند (تفصيلي)'], ['box', 'مجمّع حسب الصندوق/البنك'], ['party', 'مجمّع حسب الطرف'], ['day', 'مجمّع حسب اليوم']]);
      if (has('nonzero')) row += sel('nonzero', 'الأرصدة', [['nz', 'غير الصفرية فقط'], ['mv', 'من عليهم حركة في الفترة'], ['all', 'الكل']]);
      if (has('idle')) row += sel('idle', 'بلا شراء منذ', [[15, '15 يوماً'], [30, '30 يوماً'], [60, '60 يوماً'], [90, '90 يوماً'], [180, '180 يوماً']]);
      if (has('etype')) row += sel('etype', 'نوع القيد', [['all', 'الكل'], ['r', 'سندات القبض'], ['p', 'سندات الدفع'], ['j', 'قيود يومية'], ['i', 'قيود الفواتير'], ['o', 'افتتاحي']]);
      if (has('boxkind')) row += sel('boxkind', 'النوع', [['all', 'الصناديق والبنوك'], ['صندوق', 'الصناديق فقط'], ['بنك', 'البنوك فقط']]);
      if (has('box')) row += sel('box', 'الصندوق/البنك', [['all', 'كل الصناديق والبنوك (ملخص)']].concat(activeBoxes().map(function (b) { return [b.acc, b.name]; })));
      (def.sel || []).forEach(function (x) { row += sel(x[0], x[1], x[2]); });
      if (has('search')) row += '<label class="field fin-param"><span class="lbl">بحث</span><input class="input" data-pk="search" value="' + esc(p.search || '') + '" placeholder="رقم أو اسم"></label>';
      if (has('item1')) row += '<div class="field fin-param" style="flex:1 1 100%;max-width:520px"><span class="lbl">الصنف</span><button class="input" data-itempick style="text-align:start;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + (p.item1 && T().item[p.item1] ? esc(itemName(p.item1)) : 'اختر الصنف…') + '</button></div>';
      if (has('cust1')) { var ck1 = c1Default(p); if (ck1) p.cust1 = ck1; row += '<div class="field fin-param" style="flex:1 1 100%;max-width:520px"><span class="lbl">العميل</span><button class="input" data-custpick style="text-align:start;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + (ck1 ? esc(c1Sub(ck1)) : 'اختر العميل…') + '</button></div>'; }
      if (has('account')) row += '<div class="field fin-param" style="flex:2"><span class="lbl">الحساب</span><button class="input" data-accpick style="text-align:start">' + (p.account ? esc(acc(p.account) ? acc(p.account).code + ' · ' + acc(p.account).name : '—') : p.accs && p.accs.length ? esc(p.accs.map(function (c) { var a = F.D.byCode[c]; return c + ' · ' + (a ? a.name : ''); }).join('، ')) : 'اختر الحساب…') + '</button></div>';
      if (row) h += '<div class="fin-params">' + row + '</div>';
      if (has('flt')) h += fltPanelHTML(fdimsFor(def), p.flt, 'rep');
      return h;
    }

    function reportHTML() {
      var c = F.cur, def = curDef();
      if (!def) { F.cur = null; return catalogHTML(); }
      var res;
      try { res = runCur(); } catch (e) { res = { cols: [], rows: [], empty: 'تعذّر إعداد التقرير: ' + e.message }; if (window.console) console.error(e); }
      c.res = res;
      var p = c.p;
      var h = '<div class="card head-card"><div class="hc-top">' + backBtnHTML() + '<div class="grow"><h2>' + esc(res.title || def.name) + '</h2><div class="small muted hc-desc">' + esc(res.subtitle || def.desc || '') + '</div></div>' +
        '<div class="rh-act"><button class="btn sm" data-xls aria-label="Excel">' + ICON_XLS + '<span class="bt-txt">Excel</span></button>' + (curDef() && curDef().run && F.cur && F.cur.res && F.cur.res.printDoc ? '<button class="btn sm" data-htmd aria-label="ملف تفاعلي" title="ملف تقرير يُفتح في أي متصفح دون المنظومة: الملخص ظاهر، والتفاصيل تظهر عند الضغط على السطر">' + ICON.print + '<span class="bt-txt">ملف تفاعلي</span></button>' : '') + (curDef() && curDef().drill ? '<button class="btn sm" data-xlsl aria-label="Excel مع التفاصيل" title="ملف Excel: الملخص + ورقة لكل سطر، والضغط على السطر يفتح تفاصيله">' + ICON_XLS + '<span class="bt-txt">Excel مع التفاصيل</span></button>' : '') + '<button class="btn sm" data-prt aria-label="طباعة">' + ICON.print + '<span class="bt-txt">طباعة</span></button>' + (c.custom && canEdit() ? '<button class="btn sm ' + (c.custom.tmp ? 'accent' : 'ghost') + '" data-edit aria-label="تعديل">' + ICON_EDIT + '<span class="bt-txt">' + (c.custom.tmp ? 'رجوع للتعديل والحفظ' : 'تعديل') + '</span></button>' : '') + '</div></div>' +
        (p._pin && p.flt ? '<div class="pin-note">📌 مُطبَّق الفلتر المثبّت «' + esc(p._pin) + '» · يُلغى من صفحة التقارير ← الفلاتر الجاهزة</div>' : '') + paramsHTML(def, p) + (res.empty && !hasView(p.view) ? '' : viewPanelHTML(res, p)) +
        (res.note ? '<div class="small muted rep-note">' + esc(plain(res.note)) + '</div>' : '') + (res._custRows ? '' : grpDefaultHTML()) + splitBarHTML(res, p) + '</div>';
      if (res.empty) return h + '<div class="card empty">' + esc(res.empty) + '</div>';
      if (res.kpiHTML) h += res.kpiHTML; else if (res.kpis && res.kpis.length) h += repKpisHTML(res.kpis);
      if (res.chart && (res.chart.rowsOverride || res.rows.length > 1)) h += '<div class="card">' + chartSVG(res.chart, res.rows) + '</div>';
      if (!res.rows.length && hasView(p.view)) return h + '<div class="card empty">لا توجد أسطر تطابق شروط التخصيص. عدّل الشروط أو اضغط «إلغاء كل التعديلات».</div>';
      h += '<div class="card scroll-x fin-table">' + (res._custRows ? grpBarHTML(res, p) : '') + (res._itemRows && !res._custRows ? igrpBarHTML(res, p) : '') + tableHTML(res) + '</div>';
      return h;
    }
    var FMT_SHORT = { p: 'pct', q: 'qty', n: 'int' };
    function cell(c, v, r) {
      if (v === '' || v === undefined || v === null) return '';
      var rf = r && r._fmt ? FMT_SHORT[r._fmt] || r._fmt : null;
      if (rf && (c.t === 'money') && typeof v === 'number') return fmtVal(v, rf);
      if (c.t === 'money') return fm(v);
      if (c.t === 'money0') return fk(v);
      if (c.t === 'int') return fk(v);
      if (c.t === 'qty') return fq(v);
      if (c.t === 'pct') return fp(v);
      if (typeof v === 'string' && /^\d{4}-\d\d-\d\d( \d\d:\d\d(:\d\d)?)?$/.test(v)) return '<span class="nw">' + esc(v) + '</span>';
      return esc(v);
    }
    function lvlCol(res) { return res._lvlc !== undefined ? res._lvlc : res.cols[0] && res.cols[0].k === 'code' ? 1 : 0; }
    function isNum(c) { return ['money', 'money0', 'int', 'qty', 'pct'].indexOf(c.t) >= 0; }
    function tableHTML(res) {
      var sk = F.cur && F.cur.sort;
      var rows = res.rows.slice();
      if (sk) { var col = res.cols.filter(function (c) { return c.k === sk.k; })[0]; if (col) rows.sort(function (a, b) { if (res._grouped && a._g !== b._g) return a._g - b._g; if (res._grouped && (a._gh || b._gh)) return (b._gh || 0) - (a._gh || 0); var x = a[sk.k], y = b[sk.k]; if (isNum(col)) { x = Number(x) || 0; y = Number(y) || 0; } return (x < y ? -1 : x > y ? 1 : 0) * sk.dir; }); }
      if (!rows.length) return '<p class="muted" style="margin:0">لا توجد حركة في هذه الفترة</p>';
      var clickable = rows.some(function (r) { return r._acc || r._box || r._c1 || r._dr; }), hasDr = rows.some(function (r) { return r._dr; }), hasC1 = rows.some(function (r) { return r._c1; });
      var shown = rows.length > 3000 ? rows.slice(0, 3000) : rows;
      return '<table class="tbl fin"><thead><tr>' + res.cols.map(function (c) { return '<th class="' + (isNum(c) ? 'n' : c.t === 'long' ? 'lt' : '') + '" data-sort="' + c.k + '">' + thHTML(c.l) + (sk && sk.k === c.k ? '<span class="ths">' + (sk.dir > 0 ? '▲' : '▼') + '</span>' : '') + '</th>'; }).join('') + '</tr></thead><tbody>' +
        shown.map(function (r) {
          return '<tr class="' + (r._gh ? 'gh ' : '') + (r._b ? 'b ' : '') + (r._hl ? 'hl ' : '') + (r._sub ? 'sub ' : '') + ((r._acc || r._box || r._c1 || r._dr) && clickable ? 'tap' : '') + '"' + (r._dr ? ' data-dr="' + esc(r._dr) + '"' : r._c1 ? ' data-c1="' + esc(r._c1) + '"' : r._acc ? ' data-acc="' + esc(r._acc) + '"' : r._box ? ' data-box="' + esc(r._box) + '"' : '') + '>' +
            res.cols.map(function (c, i) { return '<td class="' + (isNum(c) ? 'n' : c.t === 'long' ? 'lt' : '') + '"' + (r._lvl && i === lvlCol(res) ? ' style="padding-inline-start:' + (6 + r._lvl * 18) + 'px"' : '') + '>' + cell(c, r[c.k], r) + '</td>'; }).join('') + '</tr>';
        }).join('') + '</tbody>' + (res.total ? '<tfoot><tr>' + res.cols.map(function (c, i) { return '<td class="' + (isNum(c) ? 'n' : '') + '">' + (i === 0 ? esc(res.total[c.k] && !isNum(c) ? res.total[c.k] : res.total.name || res.total.desc || 'الإجمالي') : cell(c, res.total[c.k], res.total)) + '</td>'; }).join('') + '</tr></tfoot>' : '') + '</table>' +
        '<p class="small muted" style="margin:8px 0 0">' + fk(rows.length) + ' سطر' + (shown.length < rows.length ? ' (يظهر أول ' + fk(shown.length) + '، وملف Excel فيه الكل)' : '') + (hasDr ? ' · اضغط على أي سطر لرؤية حركاته وطريقة احتسابه' : clickable ? (hasC1 ? ' · اضغط على أي عميل لفتح ملفه الكامل' : ' · اضغط على أي حساب لفتح كشف حسابه') : '') + ' · اضغط على عنوان أي عمود للترتيب</p>';
    }

    function bindReport(m) {
      var c = F.cur, p = c.p, def = curDef();
      var save = function () { st.finParams = st.finParams || {}; st.finParams[c.id] = Object.assign({}, p); try { localStorage.setItem('rk.finParams', JSON.stringify(st.finParams)); } catch (e) {} };
      q('[data-back]', m).onclick = function () { if (window.RKNav && RKNav.back()) return; var y = F.catY || 0; F.cur = null; A.render(); var go2 = function (n) { window.scrollTo(0, y); if (n && Math.abs(window.scrollY - y) > 2) requestAnimationFrame(function () { go2(n - 1); }); }; requestAnimationFrame(function () { go2(5); }); };
      bindPeriod(m, 'rep', function () { return p; }, function (ps) { Object.assign(p, ps); save(); A.render(); }, def.params.indexOf('period') >= 0);
      qa('[data-pk]', m).forEach(function (el) {
        el.addEventListener('change', function () { p[el.dataset.pk] = el.value; if (el.dataset.pk === 'from' || el.dataset.pk === 'to') p.preset = 'custom'; save(); A.render(); });
      });
      var cp = q('[data-custpick]', m);
      if (cp) cp.onclick = function () { pickCustomer(p.cust1).then(function (k) { if (k) { p.cust1 = k; c1Last(k); save(); A.render(); } }); };
      var ip = q('[data-itempick]', m);
      if (ip) ip.onclick = function () { pickMulti({ title: 'اختر الصنف', hint: 'اختر صنفاً واحداً', options: fltOptions('item'), value: p.item1 ? ['@' + p.item1] : [] }).then(function (v) { if (v && v.length) { p.item1 = String(v[v.length - 1]).replace(/^@/, ''); save(); A.render(); } }); };
      var ap = q('[data-accpick]', m);
      if (ap) ap.onclick = function () { pickAccount({ title: 'اختر الحساب', any: true }).then(function (id) { if (id) { p.account = id; delete p.accs; save(); A.render(); } }); };
      bindFltPanel(m, 'rep', fdimsFor(def), function () { return p.flt; }, function (f) { p.flt = f; delete p._pin; save(); A.render(); });
      bindGrpBar(m, p, save); bindIgrpBar(m, p, save); bindSplitBar(m, p, save);
      qa('th[data-sort]', m).forEach(function (th) { th.onclick = function () { var k = th.dataset.sort; c.sort = c.sort && c.sort.k === k ? { k: k, dir: -c.sort.dir } : { k: k, dir: -1 }; A.render(); }; });
      qa('tr[data-acc]', m).forEach(function (tr) { tr.onclick = function () { var asof = def.params.indexOf('asof') >= 0; openReport('statement', { account: tr.dataset.acc, preset: asof ? 'custom' : p.preset, from: asof ? p.asof.slice(0, 4) + '-01-01' : p.from, to: asof ? p.asof : p.to }); }; });
      qa('tr[data-c1]', m).forEach(function (tr) { tr.onclick = function () { var asof = def.params.indexOf('asof') >= 0; c1Last(tr.dataset.c1); openReport('c1_card', { cust1: tr.dataset.c1, preset: asof ? 'custom' : p.preset, from: asof ? p.asof.slice(0, 4) + '-01-01' : p.from, to: asof ? p.asof : p.to }); }; });
      qa('tr[data-dr]', m).forEach(function (tr) { tr.onclick = function () { openDrill(def, p, tr.dataset.dr); }; });
      qa('[data-kdr]', m).forEach(function (el) { el.onclick = function (ev) { ev.stopPropagation(); openDrill(def, p, el.dataset.kdr); }; });
      qa('tr[data-box]', m).forEach(function (tr) { tr.onclick = function () { p.box = tr.dataset.box; save(); A.render(); }; });
      q('[data-xls]', m).onclick = function () { exportXLSX(c.res, def.name, p); };
      var hd = q('[data-htmd]', m); if (hd) hd.onclick = function () { busy(hd, true); toast('يُجهَّز الملف…'); setTimeout(function () { exportHTMLDoc(def, p, def.name).then(function (kb) { busy(hd, false); toast('نُزّل الملف التفاعلي (' + kb + ' ك.ب)'); }).catch(function (e) { busy(hd, false); toast(e.message, true); }); }, 30); };
      var xl2 = q('[data-xlsl]', m); if (xl2) xl2.onclick = function () { busy(xl2, true); toast('يُجهَّز الملف…'); setTimeout(function () { exportLinkedXLSX(def, c.res, p, def.name).then(function (n) { busy(xl2, false); toast('نُزّل الملف: الملخص + ' + n + ' ورقة تفاصيل'); }).catch(function (e) { busy(xl2, false); toast(e.message, true); }); }, 30); };
      q('[data-prt]', m).onclick = function () { printReport(c.res, def.name, p); };
      bindViewPanel(m, save);
      var ed = q('[data-edit]', m);
      if (ed) ed.onclick = function () { F.custom = JSON.parse(JSON.stringify(c.custom)); F.preview = true; go('builder'); };
    }

    /* ---------- التصدير والطباعة ---------- */
    function periodText(p, def) { return def.params.indexOf('asof') >= 0 ? 'في ' + p.asof : def.params.indexOf('period') >= 0 ? (isCmp(p.preset) ? presetName(p.preset, p.year) + ' · ' : '') + (p.from === p.to ? p.from : 'من ' + p.from + ' إلى ' + p.to) : ''; }
    function plain(s) { return String(s || '').replace(/<[^>]+>/g, ''); }
    // ورقة Excel من نتيجة تقرير؛ rowAt[i] = رقم صف السطر i (لإضافة روابط)
    function xlsxSheet(X, res, name, p) {
        var def = curDef(), ws = {}, r = 0, nc = res.cols.length, rowAt = [];
        var put = function (rr, cc, cl) { ws[X.utils.encode_cell({ r: rr, c: cc })] = cl; };
        put(r++, 0, xcell('شركة راكان لاستيراد المواد الغذائية والتوزيع', { font: XS.font({ color: { rgb: '595959' } }) }));
        put(r++, 0, xcell(res.title || name, { font: XS.font({ bold: true, sz: 14, color: { rgb: '0C4CA2' } }) }));
        put(r++, 0, xcell(periodText(p, def) + (res.note ? ' · ' + plain(res.note) : ''), { font: XS.font({ color: { rgb: '595959' } }) }));
        put(r++, 0, xcell('آخر بيانات من سراج: ' + ((F.meta && F.meta.last) || ''), { font: XS.font({ sz: 9, color: { rgb: '7F7F7F' } }) }));
        if (res.kpis && res.kpis.length) { r++; res.kpis.forEach(function (x) { put(r, 0, xcell(x.l, { font: XS.font({ bold: true, color: { rgb: '0C4CA2' } }) })); put(r, 1, x.t === 'money' || x.t === 'int' ? xcell(Number(x.v) || 0, { font: XS.font({ bold: true }) }, x.t === 'money' ? '#,##0.000' : '#,##0') : xcell(kpiVal(x), { font: XS.font({ bold: true }) })); if (x.s) put(r, 2, xcell(x.s, { font: XS.font({ sz: 9, color: { rgb: '7F7F7F' } }) })); r++; }); }
        r++;
        var hr = r;
        res.cols.forEach(function (c, j) { put(r, j, xcell(c.l, { font: XS.font({ bold: true, color: { rgb: 'FFFFFF' } }), fill: { fgColor: { rgb: '0C4CA2' } }, alignment: { horizontal: 'center', vertical: 'center', wrapText: true }, border: XS.border })); });
        r++;
        var zOf = function (c, row) { var f = row && row._fmt ? FMT_SHORT[row._fmt] || row._fmt : null; if (f && c.t === 'money') return f === 'pct' ? '0.0"%"' : f === 'int' || f === 'money0' ? '#,##0' : f === 'qty' ? '#,##0.##' : f === 'dec2' ? '#,##0.00' : '#,##0.000'; return c.t === 'money' ? '#,##0.000' : c.t === 'int' || c.t === 'money0' ? '#,##0' : c.t === 'qty' ? '#,##0.##' : c.t === 'pct' ? '0.0"%"' : null; };
        var val = function (c, v, j, row) { if (v === undefined || v === null || v === '') return ''; if (isNum(c) && typeof v === 'number') return Math.round(v * 1000) / 1000; return plain(v); };
        res.rows.forEach(function (row, ri) {
          rowAt[ri] = r;
          res.cols.forEach(function (c, j) {
            var v = val(c, row[c.k], j, row); if (row._lvl && typeof v === 'string' && j === lvlCol(res)) v = new Array(row._lvl + 1).join('    ') + v;
            var s = { font: XS.font({ bold: !!row._b }), border: XS.border }; if (row._hl) s.fill = { fgColor: { rgb: 'E8EFFA' } };
            if (isNum(c)) s.alignment = { horizontal: 'right' };
            put(r, j, xcell(v, s, zOf(c, row)));
          });
          r++;
        });
        if (res.total) {
          res.cols.forEach(function (c, j) { var v = j === 0 ? 'الإجمالي' : val(c, res.total[c.k], j, res.total); put(r, j, xcell(v, { font: XS.font({ bold: true }), fill: { fgColor: { rgb: 'FDE7DC' } }, border: { top: { style: 'medium', color: { rgb: 'F15C22' } }, bottom: XS.border.bottom, left: XS.border.left, right: XS.border.right } }, zOf(c, res.total))); });
          r++;
        }
        ws['!ref'] = X.utils.encode_range({ s: { r: 0, c: 0 }, e: { r: Math.max(r - 1, hr), c: Math.max(nc - 1, 0) } });
        ws['!cols'] = res.cols.map(function (c) { return { wch: c.t === 'text' ? 30 : 16 }; });
        ws['!views'] = [{ RTL: true }];
        ws['!autofilter'] = { ref: X.utils.encode_range({ s: { r: hr, c: 0 }, e: { r: hr, c: Math.max(nc - 1, 0) } }) };
        return { ws: ws, rowAt: rowAt, hr: hr };
    }
    function exportXLSX(res, name, p) {
      A.withXLSX().then(function (X) {
        var ws = xlsxSheet(X, res, name, p).ws;
        var wb = X.utils.book_new(); wb.Workbook = { Views: [{ RTL: true }] };
        X.utils.book_append_sheet(wb, ws, 'التقرير');
        download(X, wb, 'rakan-' + (res.title || name).replace(/[\\/:*?"<>|]/g, '').slice(0, 40) + '-' + today() + '.xlsx');
      }).catch(function (e) { toast(e.message, true); });
    }
    // سكربت الملف التفاعلي (يُضمَّن كما هو في الملف المصدَّر؛ لا يعتمد على المنظومة)
    function rkDocRuntime() {
      var M = document.getElementById('apx'), B = M.querySelector('.in'), T = [].slice.call(document.querySelectorAll('template[data-ap]')), cur = null;
      function find(id) { for (var i = 0; i < T.length; i++) { if (T[i].getAttribute('data-ap') === id || T[i].content.getElementById(id)) return T[i]; } return null; }
      // قسم «تجميعي»: يملأ جدوله من صفوف الأقسام التي تبدأ معرفاتها بالبادئة (مثل كل سندات التحصيل من أقسام الأشهر)
      // f شرط اختياري (الشهر|خاصية|…) يُقارن بـ data-z في الصف: الفارغ = الكل، وj يناير، وr ما بعده
      function joinRows(pre, f) {
        var R = [], p = f ? f.split('|') : null;
        T.forEach(function (x) { if (x.getAttribute('data-ap').indexOf(pre) !== 0) return; [].forEach.call(x.content.querySelectorAll('tbody > tr'), function (r) {
          if (p) { var z = (r.getAttribute('data-z') || '').split('|'); if (!p.every(function (v, i) { return v === '' || (i ? z[i] === v : v === 'j' ? z[0] <= '2026-01' : v === 'r' ? z[0] > '2026-01' : z[0] === v); })) return; }
          R.push(r);
        }); });
        return R;
      }
      function build(t) {
        var f = document.importNode(t.content, true), s = f.firstElementChild, pre = s && s.getAttribute('data-join');
        if (pre) { var tb = s.querySelector('tbody'); joinRows(pre, s.getAttribute('data-f')).forEach(function (r) { tb.appendChild(document.importNode(r, true)); }); }
        return f;
      }
      // القوائم الطويلة (كل السندات) تُعرض صفحات من 500 سطر حتى لا يتجمد المتصفح؛ والتصدير يشمل كل الأسطر
      var PG = 500;
      function pager(s, R) {
        var tb = s.querySelector('tbody'), nav = document.createElement('div'), pg = 0, pages = Math.ceil(R.length / PG) || 1;
        nav.className = 'pgr';
        function draw() {
          tb.innerHTML = ''; R.slice(pg * PG, pg * PG + PG).forEach(function (r) { tb.appendChild(document.importNode(r, true)); });
          nav.innerHTML = '<button type="button" data-pg="-1"' + (pg ? '' : ' disabled') + '>‹ السابق</button> <span>صفحة ' + (pg + 1) + ' من ' + pages + ' · الأسطر ' + (pg * PG + 1) + '–' + Math.min(R.length, pg * PG + PG) + ' من ' + R.length + '</span> <button type="button" data-pg="1"' + (pg < pages - 1 ? '' : ' disabled') + '>التالي ›</button>';
          M.querySelector('.box').scrollTop = 0;
        }
        nav.addEventListener('click', function (e) { var b = e.target.closest('[data-pg]'); if (!b || b.disabled) return; pg = Math.max(0, Math.min(pages - 1, pg + Number(b.getAttribute('data-pg')))); draw(); });
        var tbl = tb.closest('table'); tbl.parentNode.insertBefore(nav, tbl); draw();
      }
      function open(id) {
        var t = find(id); if (!t) return; B.innerHTML = ''; cur = t;
        var f = document.importNode(t.content, true), s0 = f.firstElementChild, pre = s0 && s0.getAttribute('data-join');
        B.appendChild(f); if (pre) pager(B.firstElementChild, joinRows(pre, s0.getAttribute('data-f')));
        var s = B.firstElementChild; if (s) s.removeAttribute('id'); M.classList.add('on'); document.body.style.overflow = 'hidden';
        var g = id !== t.getAttribute('data-ap') ? B.querySelector('[id="' + id + '"]') : null;
        // الضغط على بند محدد (مجموعة أو شهر) يعرض تفاصيله وحده، مع رابط لعرض القائمة كاملة
        if (g && s) {
          var keep = [g], n = g.nextElementSibling;
          while (n && !n.id && !n.classList.contains('ap-sub') && !/^H[12]$/.test(n.tagName)) { keep.push(n); n = n.nextElementSibling; }
          var h2 = s.querySelector('h2'), box = document.createElement('section'); box.className = 'aps';
          if (h2) box.appendChild(h2);
          var lk = document.createElement('div'); lk.className = 'pr-links'; lk.innerHTML = '<a class="dl" href="#' + t.getAttribute('data-ap') + '">عرض القائمة كاملة</a>'; box.appendChild(lk);
          keep.forEach(function (e) { box.appendChild(e); });
          B.innerHTML = ''; B.appendChild(box); cur = { piece: true };
        }
        M.querySelector('.box').scrollTop = 0;
      }
      function close() { M.classList.remove('on'); B.innerHTML = ''; cur = null; document.body.style.overflow = ''; }
      // ---------- تصدير Excel (xlsx حقيقي يُبنى داخل المتصفح دون إنترنت) ----------
      function tx(el) { return (el.textContent || '').replace(/\s+/g, ' ').trim(); }
      function num(td) { var n = td.querySelector('.num'); if (!n || td.querySelectorAll('.num').length > 1) return null; var s = tx(n), neg = /^\(.*\)$/.test(s) || /^-|−/.test(s); s = s.replace(/[^\d.]/g, ''); if (!s || isNaN(+s)) return null; return neg ? -s : +s; }
      function title(root) { var h = root.querySelector('h2,h1'); if (!h) return ''; h = h.cloneNode(true); [].forEach.call(h.querySelectorAll('i,a.ap-back,a.dl'), function (x) { if (x.tagName === 'I' || /↩/.test(x.textContent)) x.remove(); }); return tx(h); }
      function rowsOf(root) {
        var out = [], first = true;
        [].forEach.call(root.querySelectorAll('h2,h3,.ap-sub,table'), function (el) {
          if (el.tagName !== 'TABLE') { var c = el.cloneNode(true); [].forEach.call(c.querySelectorAll('i,a.ap-back'), function (x) { x.remove(); }); if (!first) out.push([]); out.push([{ v: tx(c).replace(/↩.*$/, '').trim(), b: 1 }]); first = false; return; }
          [].forEach.call(el.rows, function (tr) {
            var r = [], hd = tr.parentNode.tagName !== 'TBODY';
            [].forEach.call(tr.cells, function (td) { var n = num(td); r.push(n === null ? { v: tx(td), b: hd } : { v: n, n: 1, b: hd }); for (var k = 1; k < (td.colSpan || 1); k++) r.push({ v: '' }); });
            out.push(r);
          });
          first = false;
        });
        return out;
      }
      function xe(s) { return String(s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
      function col(i) { var s = ''; i++; while (i) { var m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = (i - m - 1) / 26; } return s; }
      function sheetXML(rows) {
        var w = [];
        rows.forEach(function (r) { r.forEach(function (c, i) { var l = c.n ? 14 : String(c.v).length; w[i] = Math.min(60, Math.max(w[i] || 8, l + 2)); }); });
        var x = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView rightToLeft="1" workbookViewId="0"/></sheetViews>';
        if (w.length) x += '<cols>' + w.map(function (v, i) { return '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + v + '" customWidth="1"/>'; }).join('') + '</cols>';
        x += '<sheetData>';
        rows.forEach(function (r, ri) {
          x += '<row r="' + (ri + 1) + '">';
          r.forEach(function (c, ci) { if (c.v === '' || c.v == null) return; var ref = col(ci) + (ri + 1); x += c.n ? '<c r="' + ref + '" s="' + (c.b ? 3 : 2) + '"><v>' + c.v + '</v></c>' : '<c r="' + ref + '" t="inlineStr"' + (c.b ? ' s="1"' : '') + '><is><t xml:space="preserve">' + xe(c.v) + '</t></is></c>'; });
          x += '</row>';
        });
        return x + '</sheetData></worksheet>';
      }
      var CRC = (function () { var t = [], c; for (var n = 0; n < 256; n++) { c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
      function crc(u) { var c = 0xFFFFFFFF; for (var i = 0; i < u.length; i++) c = CRC[(c ^ u[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
      // ضغط deflate عبر CompressionStream إن توفّر (يصغّر الملف كثيراً)، وإلا تخزين دون ضغط
      function deflate(u) {
        if (typeof CompressionStream === 'undefined') return Promise.resolve(null);
        try { var cs = new CompressionStream('deflate-raw'); var w = cs.writable.getWriter(); w.write(u); w.close(); return new Response(cs.readable).arrayBuffer().then(function (b) { return new Uint8Array(b); }).catch(function () { return null; }); } catch (e) { return Promise.resolve(null); }
      }
      function zip(files) {
        var enc = new TextEncoder();
        return Promise.all(files.map(function (f) { var d = enc.encode(f.d); return deflate(d).then(function (z) { return { nm: enc.encode(f.n), d: d, z: z && z.length < d.length ? z : null }; }); })).then(function (F) {
          var parts = [], cd = [], off = 0;
          function h(b) { var a = new Uint8Array(b); return { a: a, v: new DataView(a.buffer) }; }
          F.forEach(function (f) {
            var c = crc(f.d), m = f.z ? 8 : 0, body = f.z || f.d, L = h(30);
            L.v.setUint32(0, 0x04034b50, true); L.v.setUint16(4, 20, true); L.v.setUint16(6, 0x0800, true); L.v.setUint16(8, m, true); L.v.setUint32(14, c, true); L.v.setUint32(18, body.length, true); L.v.setUint32(22, f.d.length, true); L.v.setUint16(26, f.nm.length, true);
            parts.push(L.a, f.nm, body);
            var C = h(46); C.v.setUint32(0, 0x02014b50, true); C.v.setUint16(4, 20, true); C.v.setUint16(6, 20, true); C.v.setUint16(8, 0x0800, true); C.v.setUint16(10, m, true); C.v.setUint32(16, c, true); C.v.setUint32(20, body.length, true); C.v.setUint32(24, f.d.length, true); C.v.setUint16(28, f.nm.length, true); C.v.setUint32(42, off, true);
            cd.push(C.a, f.nm); off += 30 + f.nm.length + body.length;
          });
          var cs = cd.reduce(function (s, a) { return s + a.length; }, 0), E = h(22);
          E.v.setUint32(0, 0x06054b50, true); E.v.setUint16(8, F.length, true); E.v.setUint16(10, F.length, true); E.v.setUint32(12, cs, true); E.v.setUint32(16, off, true);
          return new Blob(parts.concat(cd, [E.a]), { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
        });
      }
      function xlsx(sheets, fname) {
        var used = {}, S = sheets.filter(function (s) { return s.rows.length; }).map(function (s, i) {
          var n = (s.name || '').replace(/[\[\]:*?\/\\]/g, ' ').replace(/\([^)]*\)/g, ' ').replace(/[—–]/g, '-').replace(/\s+/g, ' ').trim(); if (n.length > 28) { n = n.slice(0, 28); n = n.slice(0, Math.max(12, n.lastIndexOf(' '))).trim(); } n = n || ('ورقة ' + (i + 1)); var b = n, k = 2;
          while (used[n]) n = b.slice(0, 26) + ' ' + (k++); used[n] = 1; return { n: n, rows: s.rows };
        });
        var f = [
          { n: '[Content_Types].xml', d: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' + S.map(function (s, i) { return '<Override PartName="/xl/worksheets/sheet' + (i + 1) + '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>'; }).join('') + '</Types>' },
          { n: '_rels/.rels', d: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>' },
          { n: 'xl/workbook.xml', d: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><bookViews><workbookView/></bookViews><sheets>' + S.map(function (s, i) { return '<sheet name="' + xe(s.n) + '" sheetId="' + (i + 1) + '" r:id="rId' + (i + 1) + '"/>'; }).join('') + '</sheets></workbook>' },
          { n: 'xl/_rels/workbook.xml.rels', d: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' + S.map(function (s, i) { return '<Relationship Id="rId' + (i + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet' + (i + 1) + '.xml"/>'; }).join('') + '<Relationship Id="rId' + (S.length + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>' },
          { n: 'xl/styles.xml', d: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="1"><numFmt numFmtId="164" formatCode="#,##0.000;[Red]-#,##0.000"/></numFmts><fonts count="2"><font><sz val="11"/><name val="Arial"/></font><font><b/><sz val="11"/><name val="Arial"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="4"><xf xfId="0"/><xf fontId="1" applyFont="1" xfId="0"/><xf numFmtId="164" applyNumberFormat="1" xfId="0"/><xf numFmtId="164" fontId="1" applyNumberFormat="1" applyFont="1" xfId="0"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>' }
        ].concat(S.map(function (s, i) { return { n: 'xl/worksheets/sheet' + (i + 1) + '.xml', d: sheetXML(s.rows) }; }));
        return zip(f).then(function (blob) {
          var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = fname.replace(/[\\\/:*?"<>|]/g, '').slice(0, 80) + '.xlsx';
          document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 60000);
        });
      }
      var DT = (document.title || 'تقرير').trim();
      function busy(btn, fn) { var old = btn.textContent; btn.textContent = 'جارٍ التجهيز…'; btn.disabled = true; setTimeout(function () { var done = function () { btn.textContent = old; btn.disabled = false; }; try { Promise.resolve(fn()).then(done, done); } catch (e) { done(); } }, 30); }
      function exportCur(btn) { if (!cur) return; busy(btn, function () { var s = document.createElement('div'); if (cur.piece) s.appendChild(B.firstElementChild.cloneNode(true)); else s.appendChild(build(cur)); var sub = s.querySelector('.ap-sub'); var nm = (sub ? tx(sub.querySelector('b') || sub) : '') || title(s) || 'تفاصيل'; return xlsx([{ name: nm, rows: rowsOf(s) }], DT + ' - ' + nm); }); }
      function exportAll(btn) {
        busy(btn, function () {
          var sk = [];
          T.forEach(function (t) { var s = t.content.firstElementChild, p = s && !s.hasAttribute('data-noexp') && s.getAttribute('data-join'); if (p) sk.push(p); });
          var sh = [{ name: 'الملخص', rows: rowsOf(document.getElementById('rkdoc')) }];
          T.forEach(function (t) {
            var id = t.getAttribute('data-ap'), s0 = t.content.firstElementChild; if ((s0 && s0.hasAttribute('data-noexp')) || sk.some(function (p) { return id.indexOf(p) === 0; })) return;
            var box = document.createElement('div'); box.appendChild(build(t)); sh.push({ name: title(box).replace(/^ملحق:\s*/, ''), rows: rowsOf(box) });
          });
          return xlsx(sh, DT);
        });
      }
      document.addEventListener('click', function (e) {
        var b = e.target.closest('[data-xx]'); if (b) { e.preventDefault(); if (b.getAttribute('data-xx') === 'all') exportAll(b); else exportCur(b); return; }
        var a = e.target.closest('a[href^="#ap-"]'), kd = !a && !M.contains(e.target) && e.target.closest('[data-kdr]'); if (kd) a = kd.querySelector('a[href^="#ap-"]'); if (!a) return; e.preventDefault(); var id = a.getAttribute('href').slice(1); if (id === 'ap-top') { close(); return; } open(id);
      });
      M.querySelector('.x').onclick = close; M.addEventListener('click', function (e) { if (e.target === M) close(); }); document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
    }
    // ملف تقرير تفاعلي (HTML) يعمل دون المنظومة ودون إنترنت: الملخص ظاهر، والتفاصيل مخفية تظهر عند الضغط على السطر، والطباعة للملخص فقط
    function exportHTMLDoc(def, p, name) {
      var p2 = Object.assign({}, p, { app: 'yes', htm: 1 }), html = def.run(p2).printDoc();
      var b64 = function (buf) { var s = '', u = new Uint8Array(buf); for (var i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); return btoa(s); };
      var mime = function (u) { return /\.woff2$/.test(u) ? 'font/woff2' : /\.ttf$/.test(u) ? 'font/ttf' : /\.png$/.test(u) ? 'image/png' : /\.svg$/.test(u) ? 'image/svg+xml' : 'image/jpeg'; };
      var inl = function (u) { return fetch(u).then(function (r) { return r.arrayBuffer(); }).then(function (b) { return 'data:' + mime(u) + ';base64,' + b64(b); }).catch(function () { return u; }); };
      return fetch('style.css').then(function (r) { return r.text(); }).then(function (css) {
        var urls = {}; css.replace(/url\((fonts\/[^)]+)\)/g, function (m, u) { urls[u] = 1; }); html.replace(/<img[^>]+src="([^"]+)"/g, function (m, u) { if (!/^data:/.test(u)) urls[u] = 1; });
        var list = Object.keys(urls);
        return Promise.all(list.map(inl)).then(function (dat) {
          var map = {}; list.forEach(function (u, i) { map[u] = dat[i]; });
          css = css.replace(/url\((fonts\/[^)]+)\)/g, function (m, u) { return 'url(' + map[u] + ')'; });
          html = html.replace(/(<img[^>]+src=")([^"]+)"/g, function (m, a, u) { return a + (map[u] || u) + '"'; });
          var extra = 'body{margin:0;background:#EEF2F8}#rkdoc{display:block;max-width:860px;margin:18px auto;background:#fff;padding:26px 30px;box-shadow:0 2px 14px rgba(12,76,162,.12);border-radius:10px}' +
            '.aps{display:none}#apx{position:fixed;inset:0;background:rgba(15,30,60,.45);display:none;z-index:9;padding:3vh 2vw}#apx.on{display:block}#apx .box{background:#fff;max-width:900px;height:94vh;margin:0 auto;border-radius:12px;overflow:auto;padding:14px 22px;position:relative}' +
            '#apx .x{position:sticky;top:0;float:left;background:#0C4CA2;color:#fff;border:0;border-radius:8px;padding:6px 14px;font:700 13px Tajawal,sans-serif;cursor:pointer;z-index:2}#apx .aps{display:block}#apx h2.pb{break-before:auto}' +
            '.pgr{display:flex;gap:10px;align-items:center;justify-content:center;margin:8px 0;font:12px Tajawal,sans-serif;color:#5B6678}.pgr button{background:#0C4CA2;color:#fff;border:0;border-radius:6px;padding:4px 12px;font:700 12px Tajawal,sans-serif;cursor:pointer}.pgr button:disabled{opacity:.35;cursor:default}.xb{margin-inline-start:8px;background:#1E7B45;color:#fff;border:0;border-radius:8px;padding:5px 12px;font:700 12px Tajawal,sans-serif;cursor:pointer}#apx .xb2{background:#1E7B45;margin-left:6px}.pro a.dl{cursor:pointer}.hint{max-width:860px;margin:10px auto 0;font:12px Tajawal,sans-serif;color:#5B6678;text-align:center}' +
            '@media print{body{background:#fff}body>#rkdoc{display:block!important;box-shadow:none;margin:0;padding:0;max-width:none}#apx,.hint,.aps{display:none!important}}';
          // التفاصيل تُحفظ داخل <template> (لا تُرسم ولا تُحمَّل في الصفحة) وتُعرض فقط عند الضغط — يبقى فتح الملف خفيفاً
          var dp = new DOMParser().parseFromString('<div id="r">' + html + '</div>', 'text/html'), root = dp.getElementById('r'), tpl = '';
          Array.prototype.slice.call(root.querySelectorAll('section.aps')).forEach(function (sx) { tpl += '<template data-ap="' + sx.id + '">' + sx.outerHTML + '</template>'; sx.parentNode.removeChild(sx); });
          html = root.innerHTML;
          var js = '(' + rkDocRuntime.toString() + ')();';
          var title = (def.name || name || 'تقرير').replace(/[<>]/g, '');
          var doc = '<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' + esc(title) + '</title><style>' + css + '</style><style>' + extra + '</style></head><body>' +
            '<div class="hint">اضغط على أي بند لعرض تفاصيله · للطباعة أو حفظ PDF استخدم أمر الطباعة (يُطبع الملخص فقط) <button class="xb" type="button" data-xx="all">⬇ تصدير الكل Excel</button></div><div id="rkdoc">' + html + '</div>' +
            tpl + '<div id="apx"><div class="box"><button class="x" type="button">✕ إغلاق</button><button class="x xb2" type="button" data-xx="cur">⬇ Excel</button><div class="in pro"></div></div></div><script>' + js + '<\/script></body></html>';
          var blob = new Blob([doc], { type: 'text/html;charset=utf-8' }), a = document.createElement('a');
          a.href = URL.createObjectURL(blob); a.download = 'rakan-' + title.replace(/[\\/:*?"<>|]/g, '').slice(0, 40) + '-' + today() + '.html';
          document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
          return Math.round(doc.length / 1024);
        });
      });
    }
    // ملف Excel تفاعلي: ورقة الملخص، وورقة لكل تفصيل؛ الضغط على سطر في الملخص ينقل لورقته، و«↩ الملخص» للعودة
    function exportLinkedXLSX(def, res, p, name) {
      return A.withXLSX().then(function (X) {
        var wb = X.utils.book_new(); wb.Workbook = { Views: [{ RTL: true }] };
        var keys = [], seen = {}; res.rows.forEach(function (r) { if (r._dr && !seen[r._dr]) { seen[r._dr] = 1; keys.push(r._dr); } });
        (res.kpis || []).forEach(function (k) { if (k.dr && !seen[k.dr]) { seen[k.dr] = 1; keys.push(k.dr); } });
        var sheets = {}, used = {}, n = 0;
        var sname = function (t) { var b = String(t || 'تفصيل').replace(/[\\\/:*?\[\]']/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 26) || 'تفصيل', x = b, i = 2; while (used[x]) x = b.slice(0, 24) + ' ' + i++; used[x] = 1; return x; };
        used['الملخص'] = 1;
        var details = [];
        keys.forEach(function (k) { var d; try { d = def.drill(p, k); } catch (e) { d = null; } if (!d || !d.cols || !(d.rows || []).length) return; var nm = sname(d.title); sheets[k] = nm; details.push({ k: k, nm: nm, d: d }); });
        var S = xlsxSheet(X, res, name, p), link = function (ws, addr, sh) { if (ws[addr]) { ws[addr].l = { Target: "#'" + sh + "'!A1", Tooltip: 'اضغط لفتح التفاصيل' }; ws[addr].s = Object.assign({}, ws[addr].s || {}, { font: XS.font({ color: { rgb: '0C4CA2' }, underline: true, bold: !!(ws[addr].s && ws[addr].s.font && ws[addr].s.font.bold) }) }); } };
        res.rows.forEach(function (r, i) { if (r._dr && sheets[r._dr]) link(S.ws, X.utils.encode_cell({ r: S.rowAt[i], c: lvlCol(res) }), sheets[r._dr]); });
        X.utils.book_append_sheet(wb, S.ws, 'الملخص');
        details.forEach(function (x) {
          var res2 = { title: x.d.title, cols: x.d.cols, rows: x.d.rows, total: x.d.total, note: (x.d.how || []).map(plain).join(' · ') };
          var D = xlsxSheet(X, res2, x.d.title, p);
          D.ws['A1'] = { t: 's', v: '↩ الرجوع إلى الملخص', l: { Target: "#'الملخص'!A1" }, s: { font: XS.font({ bold: true, color: { rgb: '0C4CA2' }, underline: true }) } };
          x.d.rows.forEach(function (r, i) { if (r._dr && sheets[r._dr]) link(D.ws, X.utils.encode_cell({ r: D.rowAt[i], c: 0 }), sheets[r._dr]); });
          X.utils.book_append_sheet(wb, D.ws, x.nm);
        });
        download(X, wb, 'rakan-' + (res.title || name).replace(/[\\/:*?"<>|]/g, '').slice(0, 40) + '-تفاعلي-' + today() + '.xlsx');
        return details.length;
      });
    }
    /* ---------- الطباعة الاحترافية: اختيار الاتجاه وحجم الخط تلقائياً، وتقسيم الأعمدة على أجزاء عند الحاجة دون فقد أي عمود ---------- */
    var PX2MM = 25.4 / 96;
    function pMeasure(t, pt, bold) { return textW(String(t), pt * 96 / 72, bold) * PX2MM; }
    // عنوان العمود على سطرين كحد أقصى: العنوان الرئيسي، وما بين القوسين سطراً ثانياً أصغر
    function thSplit(l) { l = String(l || ''); var m = l.match(/^(.*?)\s*\(([^()]*(?:\([^()]*\)[^()]*)*)\)\s*$/); return m && m[1] ? [m[1], m[2]] : [l, '']; }
    function thHTML(l) { var x = thSplit(l); return '<span class="thm' + (x[0].split(/\s+/).length <= 3 ? ' one' : '') + '">' + esc(x[0]) + '</span>' + (x[1] ? ' <span class="ths">(' + esc(x[1]) + ')</span>' : ''); }
    function thWidth(l, pt) {
      var x = thSplit(l), words = x[0].split(/\s+/), lw = Math.max.apply(null, words.map(function (w) { return pMeasure(w, pt - 0.5, true); })), full = pMeasure(x[0], pt - 0.5, true);
      var main = words.length <= 3 ? full : Math.max(lw, Math.min(full, Math.max(full * 0.55, lw)));   // العنوان الرئيسي في سطر أو سطرين متوازنين
      var sub = x[1] ? Math.min(pMeasure('(' + x[1] + ')', pt - 1.5, false), 30) : 0;
      return Math.min(Math.max(main, sub, lw), 38);
    }
    function pColWidths(res, rows, cols, pt) {
      return cols.map(function (c) {
        var num = isNum(c), hw = thWidth(c.l, pt), natural = 0, word = 0;
        var sample = rows.length > 400 ? rows.filter(function (r, i) { return i % Math.ceil(rows.length / 400) === 0 || r._b; }) : rows;
        sample.concat(res.total ? [res.total] : []).forEach(function (r) {
          var v = plain(cell(c, r[c.k], r)); if (!v) return;
          String(v).split('\n').forEach(function (ln) { var w = pMeasure(ln, pt, !!r._b); if (w > natural) natural = w; });   // متعدد الأسطر: أطول سطر
          if (!num) v.split(/\s+/).forEach(function (x) { var ww = pMeasure(x, pt); if (ww > word) word = ww; });
        });
        var cap = num ? 999 : c.t === 'long' ? 46 : 40, w = num ? natural : Math.max(word, Math.min(natural, cap));
        return Math.max(w, hw, num ? 9 : 12) + 3.2;   // + الحشوة
      });
    }
    function printPlan(res, mode) {
      var rows = res.rows, cols = res.cols.filter(function (c) { return rows.some(function (r) { var v = r[c.k]; return v !== '' && v !== undefined && v !== null; }) || (res.total && res.total[c.k] !== undefined && res.total[c.k] !== ''); });
      if (!cols.length) cols = res.cols.slice();
      var best = null, AV = { portrait: 190, landscape: 277 }, sizes = [8.5, 8, 7.5, 7, 6.6], tries = mode === 'portrait' ? ['portrait'] : mode === 'landscape' ? ['landscape'] : ['portrait', 'landscape'];
      if (mode !== 'split') for (var o = 0; o < tries.length; o++) for (var k = 0; k < sizes.length; k++) {
        var ws = pColWidths(res, rows, cols, sizes[k]), tot = ws.reduce(function (a, b) { return a + b; }, 0);
        if (tot <= AV[tries[o]]) { var cand = { orient: tries[o], pt: sizes[k], parts: [{ cols: cols, ws: ws.map(function (w) { return w / tot * 100; }) }] }; if (!best || cand.pt > best.pt) best = cand; break; }
      }
      // العمودي يُفضَّل إذا كان خطه 8 فأكبر أو مساوياً للأفقي، وإلا فالأفقي بخط أوضح
      if (best && mode !== 'split') return best;
      // تقسيم الأعمدة: أعمدة التعريف (الاسم/الرمز) تتكرر في كل جزء، وبقية الأعمدة توزَّع بالترتيب
      var pt = mode === 'split' ? 8 : 7.5, orient = mode === 'portrait' ? 'portrait' : 'landscape', av = AV[orient], ws2 = pColWidths(res, rows, cols, pt);
      var nKey = 1; if (cols.length > 2 && !isNum(cols[1]) && (cols[0].k === 'code' || ws2[0] < 30)) nKey = 2;
      // أعمدة يطلب التقرير تكرارها في كل جزء (مثل الوحدة والكمية) إن كانت في أول الجدول
      if (res.printKeys) { var pk = 0; while (pk < cols.length && res.printKeys.indexOf(cols[pk].k) >= 0) pk++; if (pk > nKey) nKey = pk; }
      var keyW = ws2.slice(0, nKey).reduce(function (a, b) { return a + b; }, 0), parts = [], cur = [];
      for (var i = nKey; i < cols.length; i++) {
        var used = keyW + cur.reduce(function (a, x) { return a + ws2[x]; }, 0);
        if (cur.length && used + ws2[i] > av) { parts.push(cur); cur = []; }
        cur.push(i);
      }
      if (cur.length) parts.push(cur);
      return { orient: orient, pt: pt, split: true, parts: parts.map(function (ix) {
        var idx = []; for (var z = 0; z < nKey; z++) idx.push(z); idx = idx.concat(ix);
        var w = idx.map(function (x) { return ws2[x]; }), t = w.reduce(function (a, b) { return a + b; }, 0), fill = t < av * 0.75;
        return { cols: idx.map(function (x) { return cols[x]; }), ws: w.map(function (x) { return fill ? x / av * 100 : x / t * 100; }), fill: fill };
      }) };
    }
    function printTableHTML(res, part, pt) {
      var cols = part.cols, rows = res.rows, lc = lvlCol(res), lk = res.cols[lc] && res.cols[lc].k;
      return '<table class="p-tbl p-auto" style="font-size:' + pt + 'pt' + (part.fill ? ';width:auto;min-width:' + Math.round(part.ws.reduce(function (a, b) { return a + b; }, 0)) + '%' : '') + '"><colgroup>' + part.ws.map(function (w) { return '<col style="width:' + w.toFixed(2) + '%">'; }).join('') + '</colgroup><thead><tr>' +
        cols.map(function (c) { return '<th class="' + (isNum(c) ? 'n' : '') + '">' + thHTML(c.l) + '</th>'; }).join('') + '</tr></thead><tbody>' +
        rows.map(function (r) {
          return '<tr class="' + (r._gh ? 'gh ' : r._b ? 'b ' : '') + (r._hl ? 'hl' : '') + '">' + cols.map(function (c) {
            return '<td class="' + (isNum(c) ? 'n' : c.t === 'long' ? 'lt' : '') + '"' + (r._lvl && c.k === lk ? ' style="padding-inline-start:' + (1.5 + r._lvl * 3.5) + 'mm"' : '') + '>' + cell(c, r[c.k], r) + '</td>';
          }).join('') + '</tr>';
        }).join('') + '</tbody>' +
        (res.total ? '<tfoot><tr>' + cols.map(function (c, i) { return '<td class="' + (isNum(c) ? 'n' : '') + '">' + (i === 0 ? esc(res.total[c.k] && !isNum(c) ? res.total[c.k] : res.total.name || 'الإجمالي') : cell(c, res.total[c.k], res.total)) + '</td>'; }).join('') + '</tr></tfoot>' : '') + '</table>';
    }
    // تقرير بتنسيق طباعة خاص (res.printDoc): يُطبع كما صُمّم، A4 عمودي، مع رقم الصفحة في التذييل
    function printPro(res, name) {
      var P = document.getElementById('print');
      P.innerHTML = res.printDoc();
      var st = document.getElementById('p-page-style') || document.head.appendChild(Object.assign(document.createElement('style'), { id: 'p-page-style' }));
      var t = String(res.title || name).replace(/["\\]/g, '');
      st.textContent = '@media print { @page { size: A4 portrait; margin: 12mm 12mm 15mm; @bottom-right { content: "راكان لاستيراد المواد الغذائية والتوزيع — ' + t + '"; font: 7.5pt Tajawal, sans-serif; color: #5B6678; } @bottom-left { content: "صفحة " counter(page) " من " counter(pages); font: 7.5pt Tajawal, sans-serif; color: #5B6678; } } }';
      var clean = function () { st.textContent = ''; window.removeEventListener('afterprint', clean); };
      window.addEventListener('afterprint', clean);
      if (window.RKSnd) RKSnd.play('print');
      var go = function () { setTimeout(function () { window.print(); }, 250); };
      var imgs = Array.prototype.slice.call(P.querySelectorAll('.pro img')).filter(function (im) { return !im.complete; }), left = imgs.length;
      if (!left) go(); else imgs.forEach(function (im) { im.onload = im.onerror = function () { if (--left === 0) go(); }; });
    }
    function printReport(res, name, p, mode) {
      if (res.printDoc) return printPro(res, name);
      if (!mode) {   // نافذة اختيار سريعة مع الخيار التلقائي الموصى به
        var auto = printPlan(res, 'auto'), desc = function (pl) { return (pl.orient === 'landscape' ? 'أفقي' : 'عمودي') + ' · خط ' + pl.pt + (pl.split && pl.parts.length > 1 ? ' · الأعمدة على ' + pl.parts.length + ' أجزاء' : ''); };
        return sheet('طباعة التقرير', '<div class="form"><p class="small muted" style="margin:0">' + fk(res.rows.length) + ' سطر · ' + res.cols.length + ' عمود. يُختار الاتجاه وحجم الخط تلقائياً حتى تظهر كل الأعمدة بوضوح.</p><div class="list">' +
          [['auto', 'تلقائي (موصى به)', desc(auto)], ['portrait', 'عمودي', desc(printPlan(res, 'portrait'))], ['landscape', 'أفقي', desc(printPlan(res, 'landscape'))], ['split', 'تقسيم الأعمدة على أجزاء بخط أوضح', desc(printPlan(res, 'split'))]].map(function (o, i) {
            return '<label class="item tap"><input type="radio" name="pmode" value="' + o[0] + '"' + (i === 0 ? ' checked' : '') + '><div class="main"><b>' + o[1] + '</b><div class="meta"><span>' + esc(o[2]) + '</span></div></div></label>';
          }).join('') + '</div><button class="btn primary big" data-pgo>طباعة</button></div>', function (s) {
          q('[data-pgo]', s.el).onclick = function () { var v = (q('input[name=pmode]:checked', s.el) || {}).value || 'auto'; s.close(); printReport(res, name, p, v); };
        });
      }
      var def = curDef(), P = document.getElementById('print'), plan = printPlan(res, mode);
      var head = function (k) { return '<div class="p-head"><img src="logo.png" alt=""><div class="t"><b>' + esc(res.title || name) + '</b><span>شركة راكان لاستيراد المواد الغذائية والتوزيع · ' + esc(periodText(p, def)) + (res.subtitle ? ' · ' + esc(plain(res.subtitle)) : '') + '</span></div><span class="p-copy">' +
        (plan.split ? 'الجزء ' + (k + 1) + ' من ' + plan.parts.length : esc('طُبع ' + RK.nowStr().slice(0, 16))) + '</span></div>'; };
      var foot = '<p class="p-note">آخر بيانات من سراج: ' + esc((F.meta && F.meta.last) || '') + ' · طُبع ' + esc(RK.nowStr().slice(0, 16)) + ' · ' + fk(res.rows.length) + ' سطر · تقارير راكان تقرأ من سراج ولا تعدّل فيه</p>';
      P.innerHTML = '<div class="p-rep p-' + plan.orient + '">' + plan.parts.map(function (part, k) {
        return '<section class="p-part">' + head(k) + (k === 0 && res.note ? '<p class="p-note">' + esc(plain(res.note)) + '</p>' : '') + (k === 0 && res.kpis ? '<div class="p-kpis">' + res.kpis.map(function (x) { return '<div><span>' + esc(x.l) + '</span><b>' + esc(kpiVal(x)) + '</b>' + (x.s ? '<i>' + esc(x.s) + '</i>' : '') + '</div>'; }).join('') + '</div>' : '') +
          (plan.split ? '<p class="p-note p-cols">الأعمدة في هذا الجزء: ' + esc(part.cols.map(function (c) { return c.l; }).join('، ')) + '</p>' : '') + printTableHTML(res, part, plan.pt) + foot + '</section>';
      }).join('') + '</div>';
      var st = document.getElementById('p-page-style') || document.head.appendChild(Object.assign(document.createElement('style'), { id: 'p-page-style' }));
      st.textContent = '@media print { @page { size: A4 ' + plan.orient + '; margin: 9mm 8mm 11mm; @bottom-center { content: "صفحة " counter(page) " من " counter(pages); font: 8pt Tajawal, sans-serif; color: #555; } } }';
      var clean = function () { st.textContent = ''; window.removeEventListener('afterprint', clean); };
      window.addEventListener('afterprint', clean);
      if (window.RKSnd) RKSnd.play('print');
      setTimeout(function () { window.print(); }, 200);
    }

    /* ---------- اختيار حساب ---------- */
    // اختيار عميل واحد: بحث بالاسم أو الرمز، مرتب بمبيعات آخر سنة
    function pickCustomer(cur) {
      return new Promise(function (res) {
        sheet('اختر العميل', '<input class="input" id="cq" placeholder="ابحث باسم العميل أو رمز حسابه"><div class="list acc-list" id="cl"></div>', function (s) {
          var inp = q('#cq', s.el), cl = q('#cl', s.el), all = custChoices();
          function draw() {
            var t = normAr(inp.value.trim());
            var list = all.filter(function (r) { return !t || normAr(r.name + ' ' + r.code).indexOf(t) >= 0; }).slice(0, 200);
            cl.innerHTML = list.map(function (r) { return '<button class="item tap acc-it' + (r.k === cur ? ' sel' : '') + '" data-k="' + esc(r.k) + '"><div class="main"><b>' + esc(r.name) + '</b><div class="meta">' + (r.code ? '<span class="num">' + esc(r.code) + '</span>' : '') + '<span>مبيعات سنة: ' + fk(r.net) + '</span>' + (r.last ? '<span>آخر شراء ' + esc(r.last) + '</span>' : '') + '</div></div>' + (r.k === cur ? '✓' : '') + '</button>'; }).join('') || '<p class="muted">لا نتائج</p>';
            qa('[data-k]', cl).forEach(function (b) { b.onclick = function () { s.done = true; s.close(); res(b.dataset.k); }; });
          }
          inp.oninput = draw; draw(); setTimeout(function () { inp.focus(); }, 50);
          s.onclose = function () { if (!s.done) res(null); };
        });
      });
    }
    function pickAccount(opts) {
      opts = opts || {};
      return new Promise(function (res) {
        var sel = opts.multi ? (opts.value || []).slice() : null;
        sheet(opts.title || 'اختر الحساب', '<input class="input" id="aq" placeholder="ابحث بالرمز أو الاسم">' + (opts.hint ? '<div class="msg info">' + esc(opts.hint) + '</div>' : '') +
          '<div class="list acc-list" id="al"></div>' + (opts.multi ? '<button class="btn primary big" data-ok>' + (opts.okText || 'حفظ الاختيار') + '</button>' : ''), function (s) {
          var inp = q('#aq', s.el), al = q('#al', s.el);
          function draw() {
            var t = inp.value.trim();
            var list = (opts.list || F.D.accList).filter(function (a) { return (!opts.filter || opts.filter(a)) && (!t || (a.code + ' ' + a.name).indexOf(t) >= 0); }).slice(0, 300);
            al.innerHTML = list.map(function (a) {
              var on = sel && sel.indexOf(String(opts.byId ? a.id : a.code)) >= 0;
              return '<button class="item tap acc-it' + (on ? ' sel' : '') + '" data-a="' + esc(a.id) + '" style="padding-inline-start:' + (8 + (t ? 0 : (a.lvl - 1) * 14)) + 'px"><div class="main"><b>' + esc(a.name) + '</b><div class="meta"><span class="num">' + esc(a.code) + '</span><span>مستوى ' + a.lvl + '</span>' + (a.leaf ? '' : '<span>رئيسي · ' + a.kids.length + ' فرع</span>') + '</div></div>' + (on ? '✓' : '') + '</button>';
            }).join('') || '<p class="muted">لا نتائج</p>';
            var okb = q('[data-ok]', s.el); if (okb && sel) okb.textContent = (opts.okText || 'حفظ الاختيار') + (sel.length ? ' (' + sel.length + ')' : '');
            qa('[data-a]', al).forEach(function (b) {
              b.onclick = function () {
                var a = opts.list ? opts.list.filter(function (x) { return x.id === b.dataset.a; })[0] : acc(b.dataset.a);
                if (!sel) { s.done = true; s.close(); res(a.id); return; }
                var c = String(opts.byId ? a.id : a.code), i = sel.indexOf(c); if (i >= 0) sel.splice(i, 1); else sel.push(c); draw();
              };
            });
          }
          inp.oninput = draw; draw(); setTimeout(function () { inp.focus(); }, 50);
          var ok = q('[data-ok]', s.el);
          if (ok) ok.onclick = function () { s.done = true; s.close(); res(sel); };
          s.onclose = function () { if (!s.done) res(null); };
        });
      });
    }
    // اختيار متعدد من قائمة (عملاء، أصناف، مخازن…): المحدد يظهر بالاسم في الأعلى، وكل سطر بمربع اختيار واضح
    function pickMulti(opts) {
      return new Promise(function (res) {
        var sel = (opts.resolve ? opts.resolve(opts.value || []) : (opts.value || [])).map(String), byId = {}, onlySel = false;
        opts.options.forEach(function (o) { byId[String(o.id)] = o; });
        var nameOf = function (id) { var o = byId[id] || byId['@' + id] || byId[String(id).replace(/^@/, '')]; return o ? o.name + (o.grp ? ' — ' + o.grp : '') : String(id).replace(/^@/, ''); };
        sheet(opts.title || 'اختر', (opts.hint ? '<p class="small muted" style="margin:0 0 6px">' + esc(opts.hint) + '</p>' : '') + '<div class="pm-sel" id="pms"></div><input class="input" id="mq" placeholder="اكتب للبحث بالاسم أو الرمز…">' +
          '<div class="row small pm-tools"><label class="chk"><input type="checkbox" id="mso"> المحدد فقط</label><span class="grow"></span><button class="btn sm ghost" data-all>تحديد كل الظاهر</button><button class="btn sm ghost" data-none>إلغاء التحديد</button></div>' +
          '<div class="list acc-list pm-list" id="ml"></div><button class="btn primary big" data-ok></button>', function (s) {
          var inp = q('#mq', s.el), ml = q('#ml', s.el), shown = [];
          function drawSel() {
            q('#pms', s.el).innerHTML = sel.length ? '<div class="small"><b>المحدد (' + sel.length + '):</b></div><div class="pm-tags">' + sel.map(function (id, i) { return '<span class="fp-tag">' + esc(nameOf(id)) + '<button data-un="' + i + '" aria-label="إزالة">×</button></span>'; }).join('') + '</div>'
              : '<div class="small muted">لم تحدد شيئاً بعد. بدون تحديد يُعرض الكل.</div>';
            qa('[data-un]', s.el).forEach(function (b) { b.onclick = function () { sel.splice(Number(b.dataset.un), 1); draw(); }; });
            q('[data-ok]', s.el).textContent = sel.length ? 'تطبيق (' + sel.length + ' محدد)' : 'تطبيق (الكل)';
          }
          function draw() {
            var t = inp.value.trim();
            var list = opts.options.filter(function (o) { return (!onlySel || sel.indexOf(String(o.id)) >= 0) && (!t || (o.name + ' ' + (o.sub || '')).indexOf(t) >= 0); });
            shown = list.slice(0, 400);
            var lastG = null;
            ml.innerHTML = shown.map(function (o) { var on = sel.indexOf(String(o.id)) >= 0, gh = ''; if (o.grp && o.grp !== lastG) { lastG = o.grp; var gn = shown.filter(function (x) { return x.grp === o.grp; }), gs = gn.filter(function (x) { return sel.indexOf(String(x.id)) >= 0; }).length; gh = '<div class="pm-grp"><b>' + esc(o.grp) + '</b><span class="small muted">' + (gs ? gs + ' من ' : '') + gn.length + '</span><span class="grow"></span><button type="button" class="btn sm ghost" data-gall="' + esc(o.grp) + '">' + (gs === gn.length ? 'إلغاء الكل' : 'تحديد الكل') + '</button></div>'; } return gh + '<button class="item tap pm-it' + (on ? ' sel' : '') + '" data-o="' + esc(o.id) + '"' + (o.lvl && !t ? ' style="padding-inline-start:' + (10 + o.lvl * 16) + 'px"' : '') + '><span class="pm-box">' + (on ? '✓' : '') + '</span><div class="main"><b>' + esc(o.name) + '</b>' + (o.sub ? '<div class="meta"><span class="num">' + esc(o.sub) + '</span></div>' : '') + '</div></button>'; }).join('') +
              (list.length > shown.length ? '<p class="small muted">يظهر ' + shown.length + ' من ' + list.length + '، اكتب في البحث لتضييق القائمة</p>' : '') || '<p class="muted">لا نتائج</p>';
            qa('[data-o]', ml).forEach(function (b) { b.onclick = function () { var id = b.dataset.o, i = sel.indexOf(id); if (i >= 0) sel.splice(i, 1); else sel.push(id); draw(); }; });
            qa('[data-gall]', ml).forEach(function (b) { b.onclick = function () { var g = shown.filter(function (x) { return x.grp === b.dataset.gall; }).map(function (x) { return String(x.id); }), all = g.every(function (id) { return sel.indexOf(id) >= 0; }); if (all) sel = sel.filter(function (id) { return g.indexOf(id) < 0; }); else g.forEach(function (id) { if (sel.indexOf(id) < 0) sel.push(id); }); draw(); }; });
            drawSel();
          }
          inp.oninput = draw; draw(); setTimeout(function () { inp.focus(); }, 50);
          q('#mso', s.el).onchange = function () { onlySel = this.checked; draw(); };
          q('[data-all]', s.el).onclick = function () { shown.forEach(function (o) { if (sel.indexOf(String(o.id)) < 0) sel.push(String(o.id)); }); draw(); };
          q('[data-none]', s.el).onclick = function () { sel = []; draw(); };
          q('[data-ok]', s.el).onclick = function () { s.done = true; s.close(); res(sel); };
          s.onclose = function () { if (!s.done) res(null); };
        });
      });
    }

    /* ---------- الحساب المبسّط: اختر ما تريد من قائمة، واربط العناصر بـ + − × ÷ ---------- */
    var FMT_SIMPLE = [['money0', 'مبلغ بدون كسور'], ['money', 'مبلغ بثلاث خانات'], ['dec2', 'رقم بخانتين'], ['qty', 'كمية'], ['int', 'عدد'], ['pct', 'نسبة مئوية %']];
    function accNames(codes) { return (codes || []).map(function (c) { var a = F.D.byCode[c]; return a ? a.name : c; }); }
    function namesOf(k, list) { return (list || []).map(function (x) { return fltName(k, x); }); }
    function termOpts(t) {   // وصف خيارات العنصر بالكلمات
      var parts = [], f = t.flt || {};
      if (t.acc && t.acc.length) parts.push(t.acc.map(function (c) { var a = F.D.byCode[c]; return c + (a ? ' ' + a.name : ''); }).join('، '));
      if (t.st && t.st.length) parts.push('المخزن: ' + namesOf('st', stResolve(t.st)).join('، '));
      if (t.box) parts.push(t.box === 'صندوق' ? 'نقداً (الصناديق)' : t.box === 'بنك' ? 'تحويل (البنوك)' : t.box);
      ['cust', 'item', 'st', 'ag', 'xcust', 'xitem'].forEach(function (k) { if (f[k] && f[k].length) parts.push(DIM[k][1] + ': ' + namesOf(k, k === 'st' ? stResolve(f[k]) : f[k]).join('، ')); });
      if (f.acc && f.acc.length) parts.push((TKMAP[t.k] && TKMAP[t.k].type === 'stock' ? 'لدى الحساب (المباع له − المرتجع منه حتى نهاية الفترة): ' : 'الحساب: ') + accNames(f.acc).join('، '));
      return parts.join(' · ');
    }
    function termLabel(t) {
      var d = TKMAP[t.k]; if (!d) return '؟';
      if (d.type === 'num') return String(Number(t.n) || 0);
      if (d.type === 'var') return '«' + (t.v || '…') + '»';
      var o = termOpts(t);
      return d.label + (o ? ' (' + o + ')' : '');
    }
    function termsText(terms) { return (terms || []).map(function (t, i) { return (i ? OPS[t.op || '+'] + ' ' : '') + termLabel(t); }).join(' '); }
    function itemText(it) { if (it.terms && it.terms.length) return termsText(it.terms); var tt = it.f ? fToTerms(it.f) : null; return tt ? termsText(tt) : (it.f || ''); }
    function pickTermKind() {
      return new Promise(function (res) {
        sheet('ماذا تريد أن تحسب؟', TK.map(function (g) {
          return '<div class="tk-g"><div class="tk-gt">' + esc(g[0]) + '</div><div class="tk-list">' + g[1].map(function (t) { return '<button class="tk-it" data-k="' + esc(t[0]) + '">' + esc(t[1]) + '</button>'; }).join('') + '</div></div>';
        }).join(''), function (s) {
          qa('[data-k]', s.el).forEach(function (b) { b.onclick = function () { s.done = true; s.close(); res(b.dataset.k); }; });
          s.onclose = function () { if (!s.done) res(null); };
        });
      });
    }
    function tbHTML(id, terms, names) {
      return '<div class="tb" id="' + id + '">' + terms.map(function (t, i) {
        var d = TKMAP[t.k] || {}, f = t.flt || {};
        var btn = function (attr, label, val) { return '<button type="button" class="chip tb-o' + (val ? ' on' : '') + '" ' + attr + '>' + esc(label) + ' ▾</button>'; };
        var o = '';
        var accB = btn('data-tfacc', (f.acc || []).length ? 'الحسابات: ' + accNames(f.acc).join('، ') : 'كل الحسابات', (f.acc || []).length);
        if (d.type === 'flt') o = btn('data-tf="cust"', (f.cust || []).length ? 'العملاء: ' + f.cust.length : 'كل العملاء', (f.cust || []).length) + btn('data-tf="item"', (f.item || []).length ? 'الأصناف: ' + f.item.length : 'كل الأصناف', (f.item || []).length) + btn('data-tf="st"', (f.st || []).length ? 'المخازن: ' + f.st.length : 'كل المخازن', (f.st || []).length) + accB;
        else if (d.type === 'cust') o = btn('data-tf="cust"', (f.cust || []).length ? 'العملاء: ' + f.cust.length : 'كل العملاء', (f.cust || []).length);
        else if (d.type === 'coll') o = '<select class="input tb-sel" data-tbox><option value="">كل التحصيل</option><option value="صندوق"' + (t.box === 'صندوق' ? ' selected' : '') + '>نقداً (الصناديق)</option><option value="بنك"' + (t.box === 'بنك' ? ' selected' : '') + '>تحويل (البنوك)</option></select>' + btn('data-tf="cust"', (f.cust || []).length ? 'العملاء: ' + f.cust.length : 'كل العملاء', (f.cust || []).length);
        else if (d.type === 'box') o = '<select class="input tb-sel" data-tbox><option value="">الصناديق والبنوك</option><option value="صندوق"' + (t.box === 'صندوق' ? ' selected' : '') + '>الصناديق فقط</option><option value="بنك"' + (t.box === 'بنك' ? ' selected' : '') + '>البنوك فقط</option></select>';
        else if (d.type === 'acc') o = btn('data-tacc', (t.acc || []).length ? 'الحساب: ' + t.acc.map(function (c) { var a = F.D.byCode[c]; return a ? a.name : c; }).join('، ') : 'اختر الحساب', (t.acc || []).length);
        else if (d.type === 'stock') o = btn('data-tst', (t.st || []).length ? 'المخازن: ' + namesOf('st', stResolve(t.st)).join('، ') : 'كل المخازن', (t.st || []).length) + btn('data-tf="item"', (f.item || []).length ? 'الأصناف: ' + f.item.length : 'كل الأصناف', (f.item || []).length) + accB;
        else if (d.type === 'num') o = '<input class="input tb-num num" type="number" step="any" data-tnum value="' + esc(t.n === undefined ? '' : t.n) + '" placeholder="مثل 100">';
        else if (d.type === 'var') o = '<select class="input tb-sel" data-tvar><option value="">اختر…</option>' + (names || []).map(function (n) { return '<option' + (t.v === n ? ' selected' : '') + '>' + esc(n) + '</option>'; }).join('') + '</select>';
        var det = termOpts(t);
        return '<div class="tb-row" data-i="' + i + '">' +
          (i ? '<select class="input tb-op" data-top aria-label="العملية">' + Object.keys(OPS).map(function (k) { return '<option value="' + k + '"' + ((t.op || '+') === k ? ' selected' : '') + '>' + OPS[k] + '</option>'; }).join('') + '</select>' : '<span class="tb-op0">=</span>') +
          '<div class="tb-main"><button type="button" class="tb-what" data-tw>' + esc(d.label || 'اختر…') + ' ▾</button><div class="tb-opts">' + o + '</div>' + (det && d.type !== 'acc' ? '<div class="tb-det small">' + esc(det) + '</div>' : '') + '</div>' +
          '<button type="button" class="iconbtn tb-del" data-tdel aria-label="حذف العنصر">✕</button></div>';
      }).join('') + '<button type="button" class="btn sm tb-add" data-tadd>+ إضافة عنصر (جمع، طرح، ضرب، قسمة)</button></div>';
    }
    function bindTb(box, terms, names, onChange) {
      var row = function (el) { return terms[Number(el.closest('.tb-row').dataset.i)]; };
      qa('[data-tw]', box).forEach(function (b) { b.onclick = function () { var t = row(b); pickTermKind().then(function (k) { if (!k) return; Object.keys(t).forEach(function (x) { if (x !== 'op') delete t[x]; }); t.k = k; onChange(); if (TKMAP[k].type === 'acc') pickAcc(t); }); }; });
      var pickAcc = function (t) { pickAccount({ multi: true, value: t.acc || [], title: 'اختر الحساب (الحساب الرئيسي يشمل فروعه)' }).then(function (codes) { if (codes) { t.acc = codes; onChange(); } }); };
      qa('[data-tacc]', box).forEach(function (b) { b.onclick = function () { pickAcc(row(b)); }; });
      qa('[data-tf]', box).forEach(function (b) {
        b.onclick = function () { var t = row(b), k = b.dataset.tf; t.flt = t.flt || {}; pickMulti({ title: 'اختر ' + DIM[k][1], options: fltOptions(k), value: t.flt[k] || [], resolve: k === 'st' ? stResolve : null }).then(function (v) { if (!v) return; if (v.length) t.flt[k] = v; else delete t.flt[k]; if (!Object.keys(t.flt).length) delete t.flt; onChange(); }); };
      });
      qa('[data-tfacc]', box).forEach(function (b) { b.onclick = function () { var t = row(b), stk = (TKMAP[t.k] || {}).type === 'stock'; pickAccount({ multi: true, value: (t.flt && t.flt.acc) || [], title: 'اختر الحسابات (الحساب الرئيسي يشمل فروعه)', hint: stk ? 'مثل حساب الوكلاء: تُحسب الكمية لدى الحساب = المباع له − المرتجع منه حتى نهاية الفترة. اترك الاختيار فارغاً لكمية المخازن.' : 'تُحسب الكميات والمبالغ لفواتير هذه الحسابات فقط.' }).then(function (codes) { if (!codes) return; t.flt = t.flt || {}; if (codes.length) t.flt.acc = codes; else delete t.flt.acc; if (!Object.keys(t.flt).length) delete t.flt; onChange(); }); }; });
      qa('[data-tst]', box).forEach(function (b) { b.onclick = function () { var t = row(b); pickMulti({ title: 'اختر المخازن', options: fltOptions('st'), value: t.st || [], resolve: stResolve, hint: stMixed() ? 'المخازن مقسّمة حسب الإدارة والفرع، فاختر من القسم الصحيح.' : '' }).then(function (v) { if (v) { t.st = v; onChange(); } }); }; });
      qa('[data-tbox]', box).forEach(function (el) { el.onchange = function () { row(el).box = el.value; onChange(); }; });
      qa('[data-tvar]', box).forEach(function (el) { el.onchange = function () { row(el).v = el.value; onChange(); }; });
      qa('[data-tnum]', box).forEach(function (el) { el.oninput = function () { row(el).n = el.value === '' ? '' : Number(el.value); onChange(true); }; });
      qa('[data-top]', box).forEach(function (el) { el.onchange = function () { row(el).op = el.value; onChange(); }; });
      qa('[data-tdel]', box).forEach(function (b) { b.onclick = function () { terms.splice(Number(b.closest('.tb-row').dataset.i), 1); if (terms[0]) delete terms[0].op; onChange(); }; });
      q('[data-tadd]', box).onclick = function () { pickTermKind().then(function (k) { if (!k) return; var t = { k: k }; if (terms.length) t.op = '+'; terms.push(t); onChange(); if (TKMAP[k].type === 'acc') pickAcc(t); }); };
    }
    function editItem(item, kind, ctx) {
      // kind: card | row | frow ; ctx: { from, to, vars, names, perLabel, flt }
      return new Promise(function (res) {
        var d = JSON.parse(JSON.stringify(item || {}));
        d.fmt = d.fmt || (kind === 'card' ? 'money0' : kind === 'row' ? 'dec2' : 'money');
        var sepInit = !!(item && item.name && !itemF(item));
        var terms = d.terms && d.terms.length ? d.terms : (d.f ? fToTerms(d.f) : []);
        var adv = !terms;           // معادلة نصية متقدمة لا يمكن تحويلها
        if (adv) terms = [];
        var sub = d.subTerms ? d.subTerms : (d.sub ? fToTerms(d.sub) || [] : []);
        var fmtOpts = function (v) { return FMT_SIMPLE.map(function (o) { return '<option value="' + o[0] + '"' + (v === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join(''); };
        var repOpts = '<option value="">تلقائي: حركات حسابات البطاقة أو التقرير المناسب</option><option value="-"' + (d.rep === '-' ? ' selected' : '') + '>بدون (لا تفتح شيئاً)</option>' + Object.keys(R).map(function (k) { return '<option value="' + k + '"' + (d.rep === k ? ' selected' : '') + '>' + esc(R[k].name) + '</option>'; }).join('');
        var html = '<div class="form fe">' +
          '<div class="field"><label class="lbl" for="fen">' + (kind === 'card' ? 'اسم البطاقة' : 'اسم السطر') + '</label><input id="fen" class="input" value="' + esc(d.name || '') + '" placeholder="مثل: صافي مبيعات الزيت"></div>' +
          (kind !== 'card' ? '<label class="chk"><input type="checkbox" id="fesep"' + (sepInit ? ' checked' : '') + '> عنوان قسم فقط (بدون رقم)</label>' : '') +
          '<div id="febody"><div class="field"><span class="lbl">طريقة الحساب</span><div id="tbm"></div></div>' +
          '<div class="fe-res" id="fep"></div>' +
          '<div class="field"><label class="lbl" for="fefmt">شكل الرقم</label><select id="fefmt" class="input">' + fmtOpts(d.fmt) + '</select></div>' +
          (kind === 'card' ? '<details class="fe-more"' + (sub.length ? ' open' : '') + '><summary>سطر صغير تحت الرقم (اختياري)</summary><div id="tbs"></div><div class="row"><div class="field grow"><label class="lbl" for="fesl">نص بعده</label><input id="fesl" class="input" value="' + esc(d.subl || '') + '" placeholder="مثل: فاتورة"></div><div class="field grow"><label class="lbl" for="fesf">شكله</label><select id="fesf" class="input">' + fmtOpts(d.subfmt || 'int') + '</select></div></div></details>' +
            '<details class="fe-more"><summary>خيارات البطاقة</summary><label class="chk"><input type="checkbox" id="fecmp"' + (d.cmp !== false ? ' checked' : '') + '> قارن بالفترة السابقة</label>' +
            '<div class="field"><label class="lbl" for="feg">الأفضل أن يكون الرقم</label><select id="feg" class="input"><option value="up"' + (d.good !== 'down' ? ' selected' : '') + '>أعلى (مثل المبيعات)</option><option value="down"' + (d.good === 'down' ? ' selected' : '') + '>أقل (مثل المديونية)</option></select></div>' +
            '<div class="field"><label class="lbl" for="ferep">عند الضغط على البطاقة افتح تقرير</label><select id="ferep" class="input">' + repOpts + '</select></div></details>' : '') +
          (kind === 'frow' ? '<label class="chk"><input type="checkbox" id="feb"' + (d.bold ? ' checked' : '') + '> خط عريض</label>' : '') +
          '<details class="fe-more fe-adv"' + (adv ? ' open' : '') + '><summary>كتابة الحساب يدوياً (للمتقدمين فقط)</summary><textarea id="fef" class="input fe-f" rows="2" dir="rtl" spellcheck="false">' + esc(adv ? d.f : termsToF(terms)) + '</textarea><div class="small muted">يتغير تلقائياً مع اختياراتك في الأعلى.</div></details>' +
          '</div><div id="feerr"></div><button class="btn primary big" id="fesv">حفظ</button></div>';
        sheet(kind === 'card' ? (item && item.name ? 'تعديل البطاقة' : 'بطاقة جديدة') : (item && item.name ? 'تعديل السطر' : 'سطر جديد'), html, function (s) {
          var ta = q('#fef', s.el), prev = q('#fep', s.el), sep = q('#fesep', s.el);
          var curF = function () { return adv ? ta.value.trim() : termsToF(terms); };
          var preview = function () {
            var src = curF();
            if (!src) { prev.innerHTML = '<span class="muted">اضغط «+ إضافة عنصر» واختر ما تريد حسابه</span>'; return; }
            var r = tryFormula(src, ctx.from, ctx.to, ctx.vars, ctx.flt);
            prev.innerHTML = r.err ? '<span class="derr">✗ ' + esc(r.err) + '</span>' : '<span class="muted">النتيجة ' + esc(ctx.perLabel || '') + ':</span> <b class="num">' + fmtVal(r.v, q('#fefmt', s.el).value) + '</b>';
          };
          var drawTb = function () {
            var box = q('#tbm', s.el);
            if (adv) { box.innerHTML = '<div class="msg info">هذا حساب مكتوب يدوياً ولا يمكن عرضه كعناصر. عدّله من «كتابة الحساب يدوياً» أو <button type="button" class="btn sm" data-reset>ابدأ من جديد بالاختيار</button></div>'; q('[data-reset]', box).onclick = function () { adv = false; terms.length = 0; drawTb(); }; preview(); return; }
            box.innerHTML = tbHTML('tbmain', terms, ctx.names);
            bindTb(box, terms, ctx.names, function (light) { if (!light) drawTb(); else preview(); ta.value = termsToF(terms); });
            ta.value = termsToF(terms); preview();
          };
          var drawSub = function () { var box = q('#tbs', s.el); if (!box) return; box.innerHTML = tbHTML('tbsub', sub, ctx.names); bindTb(box, sub, ctx.names, function (light) { if (!light) drawSub(); }); };
          drawTb(); drawSub();
          if (!terms.length && !adv && !sepInit) setTimeout(function () { if (q('[data-tadd]', s.el)) q('[data-tadd]', s.el).click(); }, 60);
          var syncSep = function () { if (sep) q('#febody', s.el).hidden = sep.checked; };
          if (sep) { sep.onchange = syncSep; syncSep(); }
          ta.oninput = function () { var tt = fToTerms(ta.value); if (tt) { adv = false; terms.length = 0; tt.forEach(function (x) { terms.push(x); }); q('#tbm', s.el).innerHTML = tbHTML('tbmain', terms, ctx.names); bindTb(q('#tbm', s.el), terms, ctx.names, function (light) { if (!light) drawTb(); else preview(); ta.value = termsToF(terms); }); } else adv = true; preview(); };
          q('#fefmt', s.el).onchange = preview;
          q('#fesv', s.el).onclick = function () {
            var o = { name: q('#fen', s.el).value.trim() };
            if (!o.name) { q('#feerr', s.el).innerHTML = '<div class="msg err">اكتب الاسم</div>'; q('#fen', s.el).focus(); return; }
            if (sep && sep.checked) { s.done = true; s.close(); res({ name: o.name, f: '' }); return; }
            var src = curF();
            if (!src) { q('#feerr', s.el).innerHTML = '<div class="msg err">أضف عنصراً واحداً على الأقل</div>'; return; }
            var bad = !adv && terms.filter(function (t) { var dd = TKMAP[t.k]; return dd && ((dd.type === 'acc' && !(t.acc || []).length) || (dd.type === 'var' && !t.v) || (dd.type === 'num' && (t.n === '' || t.n === undefined))); })[0];
            if (bad) { q('#feerr', s.el).innerHTML = '<div class="msg err">أكمل اختيار: ' + esc(TKMAP[bad.k].label) + '</div>'; return; }
            try { parseFormula(src); } catch (e) { q('#feerr', s.el).innerHTML = '<div class="msg err">' + esc(e.message) + '</div>'; return; }
            if (adv) o.f = src; else { o.terms = terms; o.f = src; }
            o.fmt = q('#fefmt', s.el).value;
            if (kind === 'card') {
              o.id = d.id || ('c' + Date.now().toString(36));
              if (sub.length) { o.subTerms = sub; o.sub = termsToF(sub); }
              o.subl = q('#fesl', s.el).value.trim(); o.subfmt = q('#fesf', s.el).value;
              o.cmp = q('#fecmp', s.el).checked; o.good = q('#feg', s.el).value; o.rep = q('#ferep', s.el).value;
            }
            if (kind === 'frow') o.bold = q('#feb', s.el).checked;
            s.done = true; s.close(); res(o);
          };
          s.onclose = function () { if (!s.done) res(null); };
        });
      });
    }
    /* ---------- محرّر بند التقرير اليومي المبسّط: حسابات وقيم يدوية تُضاف أو تُخصم ---------- */
    var ACC_KINDS = [['رصيد', 'الرصيد في نهاية اليوم'], ['حركة', 'صافي حركة اليوم (مدين − دائن)'], ['مدين', 'المدين في اليوم'], ['دائن', 'الدائن في اليوم'], ['رصيد_دائن', 'الرصيد الدائن'], ['افتتاحي', 'الرصيد أول اليوم']];
    function dailySimpleOk(it) { if (!it) return true; var t = it.terms && it.terms.length ? it.terms : (it.f ? fToTerms(it.f) : []); return !!t && t.every(function (x) { return !x.op || x.op === '+' || x.op === '-'; }) && t.every(function (x) { return TKMAP[x.k] && TKMAP[x.k].type !== 'var'; }); }
    function editDaily(item, ctx) {
      if (item && !dailySimpleOk(item)) return editItem(item, 'row', ctx);
      return new Promise(function (res) {
        var d = JSON.parse(JSON.stringify(item || { name: '', fmt: 'dec2' }));
        var terms = (d.terms && d.terms.length ? d.terms : (d.f ? fToTerms(d.f) || [] : [])).map(function (t) { return Object.assign({}, t); });
        // صفر في البداية يعني أن أول عنصر مخصوم
        if (terms.length > 1 && terms[0].k === '#num' && Number(terms[0].n) === 0 && terms[1].op === '-') terms.shift(); else if (terms[0]) terms[0].op = terms[0].op || '+';
        var ready = []; TK.forEach(function (g) { g[1].forEach(function (t) { if (['acc', 'num', 'var'].indexOf(t[2]) < 0) ready.push([t[0], t[1], g[0]]); }); });
        var src = function () { var tt = terms.slice(); if (tt[0] && tt[0].op === '-') tt.unshift({ k: '#num', n: 0 }); return termsToF(tt.map(function (t, i) { var o = Object.assign({}, t); if (!i) delete o.op; return o; })); };
        var valOf = function (t) { var x = Object.assign({}, t); delete x.op; var r = tryFormula(termToF(x), ctx.from, ctx.to, ctx.vars, ctx.flt); return r.err ? '<span class="derr">✗</span>' : fmtVal(r.v, 'dec2'); };
        var accChips = function (t) { return (t.acc || []).map(function (c) { var a = F.D.byCode[c]; return '<span class="col-pill"><b class="num">' + esc(c) + '</b> ' + esc(a ? a.name : '(غير موجود)') + '</span>'; }).join('') || '<span class="small muted">لم تُختر حسابات</span>'; };
        var rowHTML = function (t, i) {
          var dd = TKMAP[t.k] || {}, body;
          if (dd.type === 'acc') body = '<select class="input dc-kind" data-dk="' + i + '">' + ACC_KINDS.map(function (k) { return '<option value="' + k[0] + '"' + (t.k === k[0] ? ' selected' : '') + '>' + k[1] + '</option>'; }).join('') + '</select><div class="st-pills dc-accs">' + accChips(t) + '<button type="button" class="btn sm" data-dacc="' + i + '">' + ((t.acc || []).length ? 'تغيير الحسابات' : 'اختر الحسابات') + '</button></div>';
          else if (dd.type === 'num') body = '<label class="dc-num"><span class="small muted">قيمة يدوية</span><input type="number" step="any" class="input num" data-dn="' + i + '" value="' + esc(t.n === undefined ? '' : t.n) + '" placeholder="0"></label>';
          else body = '<select class="input dc-kind" data-dr="' + i + '">' + ready.map(function (r) { return '<option value="' + r[0] + '"' + (t.k === r[0] ? ' selected' : '') + '>' + esc(r[2] + ' · ' + r[1]) + '</option>'; }).join('') + '</select>' + (termOpts(t) ? '<div class="small muted">' + esc(termOpts(t)) + '</div>' : '') +
            (dd.type === 'flt' || dd.type === 'stock' ? '<div class="st-pills dc-accs">' + (dd.type === 'stock' ? '<button type="button" class="chip tb-o' + ((t.st || []).length ? ' on' : '') + '" data-dfst="' + i + '">' + esc((t.st || []).length ? 'المخازن: ' + namesOf('st', stResolve(t.st)).join('، ') : 'كل المخازن') + ' ▾</button>' : '') + '<button type="button" class="chip tb-o' + ((t.flt && t.flt.acc || []).length ? ' on' : '') + '" data-dfacc="' + i + '">' + esc((t.flt && t.flt.acc || []).length ? 'الحسابات: ' + accNames(t.flt.acc).join('، ') : 'كل الحسابات') + ' ▾</button></div>' : '');
          return '<div class="dc-row' + (t.op === '-' ? ' minus' : '') + '"><button type="button" class="dc-sign" data-sg="' + i + '" title="إضافة أو خصم">' + (t.op === '-' ? '−' : '+') + '</button><div class="dc-main">' + body + '</div><div class="dc-val num">' + valOf(t) + '</div><button type="button" class="iconbtn" data-dcdel="' + i + '" aria-label="حذف">✕</button></div>';
        };
        var fmtOpts = FMT_SIMPLE.map(function (o) { return '<option value="' + o[0] + '"' + (d.fmt === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('');
        sheet(item && item.name ? 'تعديل البند' : 'بند جديد', '<div class="form dc">' +
          '<div class="field"><label class="lbl" for="dcn">اسم البند</label><input id="dcn" class="input" value="' + esc(d.name || '') + '" placeholder="مثل: النقدية المتاحة"></div>' +
          '<div class="field"><span class="lbl">مكوّنات البند (كل سطر يُضاف + أو يُخصم −)</span><div id="dcl" class="dc-list"></div>' +
          '<div class="row dc-add"><button type="button" class="btn sm" data-dadd-acc>+ حسابات</button><button type="button" class="btn sm" data-dadd-num>+ قيمة يدوية</button><button type="button" class="btn sm ghost" data-dadd-rd>+ بند جاهز (مبيعات، تحصيل…)</button></div></div>' +
          '<div class="fe-res" id="dct"></div>' +
          '<div class="field"><label class="lbl" for="dcf">شكل الرقم</label><select id="dcf" class="input">' + fmtOpts + '</select></div>' +
          '<div id="dcerr"></div><div class="row"><button type="button" class="btn ghost" id="dcadv">تعديل متقدم</button><span class="grow"></span><button class="btn primary big" id="dcsv">حفظ</button></div></div>', function (s) {
          var list = q('#dcl', s.el);
          var draw = function () {
            list.innerHTML = terms.length ? terms.map(rowHTML).join('') : '<p class="small muted" style="margin:0">أضف حسابات أو قيمة يدوية أو بنداً جاهزاً.</p>';
            var f = src(), r = f ? tryFormula(f, ctx.from, ctx.to, ctx.vars, ctx.flt) : null;
            q('#dct', s.el).innerHTML = !f ? '' : r.err ? '<span class="derr">✗ ' + esc(r.err) + '</span>' : '<span class="muted">قيمة البند ' + esc(ctx.perLabel || '') + ':</span> <b class="num">' + fmtVal(r.v, q('#dcf', s.el).value) + '</b>';
            qa('[data-sg]', list).forEach(function (b) { b.onclick = function () { var t = terms[Number(b.dataset.sg)]; t.op = t.op === '-' ? '+' : '-'; draw(); }; });
            qa('[data-dcdel]', list).forEach(function (b) { b.onclick = function () { terms.splice(Number(b.dataset.dcdel), 1); draw(); }; });
            qa('[data-dk]', list).forEach(function (el) { el.onchange = function () { terms[Number(el.dataset.dk)].k = el.value; draw(); }; });
            qa('[data-dr]', list).forEach(function (el) { el.onchange = function () { var t = terms[Number(el.dataset.dr)]; terms[Number(el.dataset.dr)] = { k: el.value, op: t.op }; draw(); }; });
            qa('[data-dn]', list).forEach(function (el) { el.onchange = function () { terms[Number(el.dataset.dn)].n = el.value === '' ? '' : Number(el.value); draw(); }; });
            qa('[data-dfst]', list).forEach(function (b) { b.onclick = function () { var t = terms[Number(b.dataset.dfst)]; pickMulti({ title: 'اختر المخازن', options: fltOptions('st'), value: t.st || [], resolve: stResolve, hint: stMixed() ? 'المخازن مقسّمة حسب الإدارة والفرع، فاختر من القسم الصحيح.' : '' }).then(function (v) { if (v) { t.st = v; draw(); } }); }; });
            qa('[data-dfacc]', list).forEach(function (b) { b.onclick = function () { var t = terms[Number(b.dataset.dfacc)], stk = (TKMAP[t.k] || {}).type === 'stock'; pickAccount({ multi: true, value: (t.flt && t.flt.acc) || [], title: 'اختر الحسابات (الحساب الرئيسي يشمل فروعه)', hint: stk ? 'مثل حساب الوكلاء: تُحسب الكمية لدى الحساب = المباع له − المرتجع منه حتى نهاية الفترة. اترك الاختيار فارغاً لكمية المخازن.' : 'تُحسب الكميات والمبالغ لفواتير هذه الحسابات فقط.' }).then(function (c) { if (!c) return; t.flt = t.flt || {}; if (c.length) t.flt.acc = c; else delete t.flt.acc; if (!Object.keys(t.flt).length) delete t.flt; draw(); }); }; });
            qa('[data-dacc]', list).forEach(function (b) { b.onclick = function () { var t = terms[Number(b.dataset.dacc)]; pickAcc(t.acc || []).then(function (c) { if (c) { t.acc = c; draw(); } }); }; });
          };
          var pickAcc = function (cur) { return pickAccount({ multi: true, value: cur.slice(), title: 'اختر الحسابات', hint: 'يمكن اختيار أكثر من حساب، رئيسي أو فرعي. يُجمع رصيدها أو حركتها معاً.' }); };
          q('[data-dadd-acc]', s.el).onclick = function () { pickAcc([]).then(function (c) { if (c && c.length) { terms.push({ k: 'رصيد', op: '+', acc: c }); draw(); } }); };
          q('[data-dadd-num]', s.el).onclick = function () { terms.push({ k: '#num', op: '+', n: '' }); draw(); var el = qa('[data-dn]', list).pop(); if (el) el.focus(); };
          q('[data-dadd-rd]', s.el).onclick = function () { terms.push({ k: 'مبيعات', op: '+' }); draw(); };
          q('#dcf', s.el).onchange = draw;
          q('#dcadv', s.el).onclick = function () { s.done = true; s.close(); var o = { name: q('#dcn', s.el).value.trim(), fmt: q('#dcf', s.el).value, f: src() }; o.terms = fToTerms(o.f) || []; editItem(o, 'row', ctx).then(res); };
          q('#dcsv', s.el).onclick = function () {
            var name = q('#dcn', s.el).value.trim(), err = q('#dcerr', s.el);
            if (!name) { err.innerHTML = '<div class="msg err">اكتب اسم البند</div>'; return; }
            if (!terms.length) { err.innerHTML = '<div class="msg err">أضف مكوّناً واحداً على الأقل</div>'; return; }
            var bad = terms.filter(function (t) { var dd = TKMAP[t.k] || {}; return (dd.type === 'acc' && !(t.acc || []).length) || (dd.type === 'num' && (t.n === '' || t.n === undefined || isNaN(Number(t.n)))); })[0];
            if (bad) { err.innerHTML = '<div class="msg err">' + (TKMAP[bad.k].type === 'acc' ? 'اختر الحسابات في كل سطر حسابات' : 'اكتب القيمة اليدوية') + '</div>'; return; }
            var tt = terms.map(function (t) { return Object.assign({}, t); }); if (tt[0].op === '-') tt.unshift({ k: '#num', n: 0 }); delete tt[0].op;
            var o = { name: name, terms: tt, f: termsToF(tt), fmt: q('#dcf', s.el).value };
            if (d.bold) o.bold = d.bold;
            s.done = true; s.close(); res(o);
          };
          s.onclose = function () { if (!s.done) res(null); };
          draw();
        });
      });
    }
    // قائمة قابلة للتعديل (ترتيب، تعديل، حذف) مع وصف الحساب بالكلمات والقيمة الحالية
    function listEditorHTML(key, list, ctx) {
      var vals = evalList(list, ctx.from, ctx.to);
      return '<div class="list fe-list">' + (list.length ? list.map(function (it, i) {
        var v = vals[i], hasF = !!itemF(it);
        return '<div class="item fe-row' + (!hasF ? ' fe-sep' : '') + '"><div class="main"><b>' + esc(it.name || '—') + '</b>' + (hasF ? '<div class="meta"><span class="fe-txt">' + esc(itemText(it)) + '</span><span>' + (v.err ? '<span class="derr">✗ ' + esc(v.err) + '</span>' : '= <b class="num">' + fmtVal(v.v, it.fmt) + '</b>') + '</span></div>' : '<div class="meta"><span>عنوان قسم</span></div>') + '</div>' +
          '<div class="fe-btns"><button class="iconbtn" data-le="' + key + '" data-op="up" data-i="' + i + '" title="أعلى"' + (i ? '' : ' disabled') + '>↑</button><button class="iconbtn" data-le="' + key + '" data-op="down" data-i="' + i + '" title="أسفل"' + (i < list.length - 1 ? '' : ' disabled') + '>↓</button>' +
          '<button class="btn sm ghost" data-le="' + key + '" data-op="edit" data-i="' + i + '">تعديل</button><button class="btn sm ghost" data-le="' + key + '" data-op="del" data-i="' + i + '" title="حذف">✕</button></div></div>';
      }).join('') : '<p class="muted">لا توجد أسطر بعد</p>') + '</div>';
    }
    function bindListEditor(m, key, getList, kind, ctxFn, onChange) {
      qa('[data-le="' + key + '"]', m).forEach(function (b) {
        b.onclick = function () {
          var list = getList(), i = Number(b.dataset.i), op = b.dataset.op;
          if (op === 'up' && i > 0) { var t = list[i - 1]; list[i - 1] = list[i]; list[i] = t; onChange(); }
          else if (op === 'down' && i < list.length - 1) { var t2 = list[i + 1]; list[i + 1] = list[i]; list[i] = t2; onChange(); }
          else if (op === 'del') A.confirmBox('حذف', 'حذف «' + esc(list[i].name) + '»؟ (لا يُحذف نهائياً إلا بعد «حفظ التغييرات»)', 'حذف').then(function (y) { if (y) { list.splice(i, 1); onChange(); } });
          else if (op === 'edit') (key === 'daily' && itemF(list[i]) ? editDaily(list[i], ctxFn(i)) : editItem(list[i], kind, ctxFn(i))).then(function (o) { if (o) { list[i] = o; onChange(); } });
        };
      });
    }
    function ctxFor(list, i, from, to, label, flt) {
      var vars = {}, names = [];
      evalList(list.slice(0, i), from, to, flt).forEach(function (r, j) { var n = list[j].name; if (itemF(list[j]) && n) { vars[n] = r.err ? 'err' : r.v; names.push(n); } });
      return { from: from, to: to, vars: vars, names: names, perLabel: label, flt: flt };
    }

    /* ---------- منشئ التقرير المخصص ---------- */
    function legacyBuilderHTML() {
      var d = F.custom || (F.custom = { name: '', cat: 'تقاريري', def: { ds: 'sinv', row: 'month', col: '', meas: ['net', 'profit'], chart: 'bar', top: 0, fdim: '', filter: '' } });
      var df = d.def, formula = df.kind === 'formula';
      var opt = function (list, v) { return list.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (String(v) === String(o[0]) ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join(''); };
      var h = '<div class="card"><h2>تقرير مخصص</h2><p class="small muted" style="margin:0 0 10px">صمّم تقريرك واحفظه باسم ليظهر في «تقاريري المخصصة» لكل المستخدمين.</p>' +
        '<div class="chips" style="margin-bottom:12px"><button class="chip' + (formula ? '' : ' on') + '" data-bk="data">تجميع البيانات (صفوف وأعمدة)</button><button class="chip' + (formula ? ' on' : '') + '" data-bk="formula">بنود أختارها بنفسي (حساب مبسّط)</button></div><div class="form">';
      if (formula) {
        var t = today();
        h += '<p class="small" style="margin:0">أضف أسطراً، وكل سطر تختار له ما يُحسب من قائمة (مبيعات، رصيد حساب، مخزون…) وتربط بينها بـ + − × ÷ إن احتجت. ثم اختر الأعمدة: شهر، أسبوع، أو يوم.</p>' +
          '<div class="row"><div class="field grow"><label class="lbl" for="bcols">الأعمدة</label><select id="bcols" class="input">' + opt([['single', 'عمود واحد (الفترة كاملة)'], ['month', 'عمود لكل شهر'], ['week', 'عمود لكل أسبوع'], ['day', 'عمود لكل يوم']], df.cols || 'month') + '</select></div>' +
          '<div class="field grow"><label class="lbl" for="bch">رسم بياني (للسطر الأول)</label><select id="bch" class="input">' + opt([['', 'بدون'], ['bar', 'أعمدة'], ['line', 'خط']], df.chart || '') + '</select></div></div>' +
          '<div class="field"><span class="lbl">الأسطر</span>' + listEditorHTML('frow', df.rows || [], { from: t.slice(0, 7) + '-01', to: t }) +
          '<div class="row" style="margin-top:8px"><button class="btn sm" data-fadd>+ سطر</button><button class="btn sm ghost" data-fsep>+ عنوان قسم</button></div></div>';
      } else {
        var ds = DS[df.ds], dims = ds.dims.map(function (k) { return [k, DIMS[k][0]]; });
        h += '<div class="field"><label class="lbl" for="bds">مصدر البيانات</label><select id="bds" class="input">' + opt(Object.keys(DS).map(function (k) { return [k, DS[k].name]; }), df.ds) + '</select></div>' +
          '<div class="row"><div class="field grow"><label class="lbl" for="brow">الصفوف حسب</label><select id="brow" class="input">' + opt(dims, df.row) + '</select></div>' +
          '<div class="field grow"><label class="lbl" for="bcol">الأعمدة حسب (اختياري)</label><select id="bcol" class="input"><option value="">بدون</option>' + opt(dims.filter(function (x) { return x[0] !== df.row; }), df.col) + '</select></div></div>' +
          '<div class="field"><span class="lbl">الأرقام</span><div class="chips">' + Object.keys(ds.meas).map(function (k) { return '<label class="chip' + (df.meas.indexOf(k) >= 0 ? ' on' : '') + '"><input type="checkbox" hidden value="' + k + '"' + (df.meas.indexOf(k) >= 0 ? ' checked' : '') + '>' + esc(ds.meas[k][0]) + '</label>'; }).join('') + '</div>' +
          (df.col ? '<span class="small muted">مع «الأعمدة حسب» يُعرض الرقم الأول فقط موزعاً على الأعمدة</span>' : '') + '</div>' +
          '<div class="row"><div class="field grow"><label class="lbl" for="bfd">تصفية حسب (اختياري)</label><select id="bfd" class="input"><option value="">بدون</option>' + opt(dims, df.fdim) + '</select></div>' +
          '<div class="field grow"><label class="lbl" for="bfv">يحتوي على</label><input id="bfv" class="input" value="' + esc(df.filter || '') + '" placeholder="مثل: طرابلس"></div></div>' +
          '<div class="row"><div class="field grow"><label class="lbl" for="btop">العرض</label><select id="btop" class="input">' + opt([[0, 'الكل'], [10, 'أعلى 10'], [20, 'أعلى 20'], [50, 'أعلى 50']], df.top) + '</select></div>' +
          '<div class="field grow"><label class="lbl" for="bch">الرسم</label><select id="bch" class="input">' + opt([['', 'بدون'], ['bar', 'أعمدة'], ['line', 'خط'], ['hbar', 'أشرطة أفقية']], df.chart) + '</select></div></div>';
      }
      h += '<div class="row"><div class="field grow"><label class="lbl" for="bname">اسم التقرير</label><input id="bname" class="input" value="' + esc(d.name || '') + '" placeholder="' + (formula ? 'مثل: مؤشرات الإدارة الشهرية' : 'مثل: مبيعات العملاء شهرياً') + '"></div></div>' +
        '<div class="row"><button class="btn primary" data-brun>معاينة</button><button class="btn accent" data-bsave>' + (d.id ? 'حفظ التعديل' : 'حفظ التقرير') + '</button>' +
        (d.id ? '<button class="btn danger" data-bdel>حذف</button>' : '') + '<button class="btn ghost" data-bnew>جديد</button></div></div></div>';
      if (F.preview) {
        var t2 = today(), p = F.previewP || { from: t2.slice(0, 4) + '-01-01', to: t2 };
        var res = runCustom(df, p);
        h += '<div class="card"><div class="small muted">معاينة: ' + perLabel(p.from, p.to) + ' (يمكن تغيير الفترة بعد الحفظ)' + (res.note ? ' · ' + esc(plain(res.note)) : '') + '</div></div>' +
          (res.empty ? '<div class="card empty">' + esc(res.empty) + '</div>' : (res.chart && (res.chart.rowsOverride || res.rows.length > 1) ? '<div class="card">' + chartSVG(res.chart, res.rows) + '</div>' : '') + '<div class="card scroll-x fin-table">' + tableHTML(res) + '</div>');
      }
      return h;
    }
    function legacyBindBuilder(m) {
      var d = F.custom, df = d.def;
      d._upd = null;
      var nm = q('#bname', m); nm.oninput = function () { d.name = this.value; };
      qa('[data-bk]', m).forEach(function (b) {
        b.onclick = function () {
          if ((b.dataset.bk === 'formula') === (df.kind === 'formula')) return;
          d.def = df = b.dataset.bk === 'formula' ? { kind: 'formula', cols: 'month', chart: '', rows: [{ name: 'صافي المبيعات', terms: [{ k: 'مبيعات' }], fmt: 'money' }, { name: 'مجمل الربح', terms: [{ k: 'ربح' }], fmt: 'money' }, { name: 'هامش الربح %', terms: [{ k: '#var', v: 'مجمل الربح' }, { k: '#var', v: 'صافي المبيعات', op: '/' }, { k: '#num', n: 100, op: '*' }], fmt: 'pct' }] }
            : { ds: 'sinv', row: 'month', col: '', meas: ['net', 'profit'], chart: 'bar', top: 0, fdim: '', filter: '' };
          F.preview = false; A.render();
        };
      });
      if (df.kind === 'formula') {
        var t = today(), from = t.slice(0, 7) + '-01';
        q('#bcols', m).onchange = function () { df.cols = this.value; A.render(); };
        q('#bch', m).onchange = function () { df.chart = this.value; A.render(); };
        df.rows = df.rows || [];
        bindListEditor(m, 'frow', function () { return df.rows; }, 'frow', function (i) { return ctxFor(df.rows, i, from, t, 'هذا الشهر'); }, function () { A.render(); });
        q('[data-fadd]', m).onclick = function () { editItem(null, 'frow', ctxFor(df.rows, df.rows.length, from, t, 'هذا الشهر')).then(function (o) { if (o) { df.rows.push(o); A.render(); } }); };
        q('[data-fsep]', m).onclick = function () { editItem({ name: '', f: '' }, 'row', { from: from, to: t }).then(function (o) { if (o) { df.rows.push({ name: o.name, f: o.f || '', fmt: o.fmt }); A.render(); } }); };
      } else {
        var upd = function (rerender) {
          df.ds = q('#bds', m).value;
          var dsd = DS[df.ds];
          if (dsd.dims.indexOf(df.row) < 0) df.row = dsd.dims[2];
          df.row = q('#brow', m).value && dsd.dims.indexOf(q('#brow', m).value) >= 0 ? q('#brow', m).value : df.row;
          df.col = q('#bcol', m).value; if (df.col === df.row || dsd.dims.indexOf(df.col) < 0) df.col = '';
          df.meas = qa('.chips input:checked', m).map(function (c) { return c.value; }).filter(function (k) { return dsd.meas[k]; });
          if (!df.meas.length) df.meas = [Object.keys(dsd.meas)[0]];
          df.fdim = q('#bfd', m).value; df.filter = q('#bfv', m).value.trim(); df.top = Number(q('#btop', m).value) || 0; df.chart = q('#bch', m).value;
          d.name = q('#bname', m).value.trim();
          if (rerender) A.render();
        };
        ['#bds', '#brow', '#bcol', '#bfd', '#btop', '#bch'].forEach(function (s) { q(s, m).onchange = function () { if (s === '#bds') { df.meas = []; df.row = 'month'; df.col = ''; df.fdim = ''; } upd(true); }; });
        qa('.chips label', m).forEach(function (l) { l.onclick = function (e) { e.preventDefault(); var c = q('input', l); c.checked = !c.checked; upd(true); }; });
        q('#bfv', m).onchange = function () { upd(F.preview); };
        d._upd = upd;
      }
      q('[data-brun]', m).onclick = function () { if (d._upd) d._upd(false); F.preview = true; A.render(); };
      q('[data-bnew]', m).onclick = function () { F.custom = null; F.preview = false; A.render(); };
      q('[data-bsave]', m).onclick = function () {
        if (d._upd) d._upd(false);
        d.name = nm.value.trim();
        if (!d.name) { toast('اكتب اسم التقرير', true); nm.focus(); return; }
        if (df.kind === 'formula' && !(df.rows || []).some(function (r) { return itemF(r); })) { toast('أضف سطراً فيه معادلة', true); return; }
        var b = this; busy(b, true);
        var def = JSON.parse(JSON.stringify(df));
        call('fin_report_save', { report: { id: d.id, name: d.name, cat: d.cat, def: def } }).then(function (r) {
          F.reports = r.reports; var saved = r.reports.filter(function (x) { return x.name === d.name; }).pop();
          toast('حُفظ التقرير في «تقاريري المخصصة»'); F.custom = null; F.preview = false;
          if (saved) openReport('c:' + saved.id, null, { noPush: true }); else go('reports');
        }).catch(function (e) { busy(b, false); toast(e.message, true); });
      };
      var del = q('[data-bdel]', m);
      if (del) del.onclick = function () {
        A.confirmBox('حذف التقرير', 'حذف «' + esc(d.name) + '» من التقارير المخصصة؟', 'حذف').then(function (y) {
          if (!y) return;
          call('fin_report_delete', { id: d.id }).then(function (r) { F.reports = r.reports; F.custom = null; F.preview = false; toast('حُذف التقرير'); go('reports'); }).catch(function (e) { toast(e.message, true); });
        });
      };
    }

    /* ---------- الإعدادات ---------- */
    // تنظيم الإعدادات: مجموعات واضحة، ولكل صفحة عنوان ووصف قصير
    var SV = function (d) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">' + d + '</svg>'; };
    var SICON = {
      general: SV('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>'),
      groups: SV('<path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4z"/><path d="M14 17h6M17 14v6"/>'),
      cgroups: SV('<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><circle cx="17.5" cy="9" r="2.5"/><path d="M16 14.2c2.9.3 5 2.6 5 5.8"/>'),
      igroups: SV('<path d="M21 8l-9-5-9 5 9 5 9-5z"/><path d="M3 8v8l9 5 9-5V8"/><path d="M12 13v8"/>'),
      reps: SV('<circle cx="12" cy="7" r="3.5"/><path d="M5 21v-1a7 7 0 0 1 14 0v1"/><path d="M9 14l3 3 3-3"/>'),
      boxes: SV('<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10h18M7 15h3"/>'),
      coll: SV('<path d="M12 3v18M17 7.5c0-1.9-2.2-3-5-3s-5 1.1-5 3 2.2 2.8 5 3.5 5 1.6 5 3.5-2.2 3-5 3-5-1.1-5-3"/>'),
      cards: SV('<rect x="3" y="3" width="8" height="8" rx="1.5"/><rect x="13" y="3" width="8" height="5" rx="1.5"/><rect x="13" y="10" width="8" height="11" rx="1.5"/><rect x="3" y="13" width="8" height="8" rx="1.5"/>'),
      daily: SV('<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M3 9h18M8 2v4M16 2v4M7 13h4M7 17h7"/>'),
      odoo: SV('<path d="M10 14a4.5 4.5 0 0 0 6.4 0l3.2-3.2a4.5 4.5 0 0 0-6.4-6.4L12 5.6"/><path d="M14 10a4.5 4.5 0 0 0-6.4 0l-3.2 3.2a4.5 4.5 0 0 0 6.4 6.4l1.2-1.2"/>'),
      sec: SV('<path d="M12 3l8 3v6c0 4.5-3.4 8.3-8 9-4.6-.7-8-4.5-8-9V6l8-3z"/><path d="M9 12l2 2 4-4"/>')
    };
    var SET_NAV = [
      { g: 'عام', items: [['general', 'الإعدادات العامة', 'السنة المالية، وتحديث التقارير، والبيانات على الجهاز']] },
      { g: 'الحسابات والتصنيف', items: [['groups', 'حسابات العملاء والموردين', 'الحسابات الرئيسية للعملاء والموردين في كل فرع'], ['cgroups', 'مجموعات العملاء', 'تجميع العملاء للتقارير والتصفية'], ['igroups', 'مجموعات الأصناف', 'تجميع الأصناف للتقارير والتصفية'], ['reps', 'المندوبون وفئاتهم', 'ربط المناديب بالعملاء والمخازن وتصنيفهم'], ['evalset', 'تقييم النشاط والتسويات', 'أرقام الاستلام وبنود التسوية المصرفية غير المقيدة']] },
      { g: 'النقدية والتحصيل', items: [['boxes', 'الصناديق والبنوك', 'الحسابات النقدية والمصرفية وأنواع سنداتها'], ['coll', 'قواعد التحصيل', 'الحسابات المستبعدة من التحصيل وحسابات التحصيل الإضافية']] },
      { g: 'لوحة المؤشرات والتقارير', items: [['cards', 'بطاقات لوحة المؤشرات', 'البطاقات وطريقة حساب كل منها'], ['daily', 'التقرير اليومي', 'أسطر التقرير اليومي للإدارة ومعادلاتها']] },
      { g: 'الإدارة', mgr: true, items: [['odoo', 'ربط أودو', 'الاتصال المباشر بحسابك في أودو وحالة التحديث'], ['sec', 'الأمان والدخول', 'الخروج التلقائي والأجهزة الموثوقة ورموز الدخول']] }
    ];
    var SET_TABS = []; SET_NAV.forEach(function (g) { g.items.forEach(function (it) { SET_TABS.push([it[0], it[1]]); }); });
    function setNarrow() { try { return window.matchMedia('(max-width: 820px)').matches; } catch (e) { return false; } }
    function setNavHTML(tab, isMgr) {
      return '<nav class="set-nav" aria-label="أقسام الإعدادات">' + SET_NAV.filter(function (g) { return !g.mgr || isMgr; }).map(function (g) {
        return '<div class="set-grp"><div class="set-gh">' + esc(g.g) + '</div>' + g.items.map(function (it) {
          var dirty = F.dirtyKeys && F.dirtyKeys[it[0]];
          return '<button class="set-it' + (tab === it[0] ? ' on' : '') + '" data-stab="' + it[0] + '"' + (tab === it[0] ? ' aria-current="page"' : '') + '><span class="set-ic">' + (SICON[it[0]] || '') + '</span><span class="set-tx"><b>' + esc(it[1]) + (dirty ? ' <i class="set-dot" title="تغييرات غير محفوظة"></i>' : '') + '</b><small>' + esc(it[2]) + '</small></span><span class="set-chev" aria-hidden="true">›</span></button>';
        }).join('') + '</div>';
      }).join('') + '</nav>';
    }
    function setPageHead(tab) {
      var g = SET_NAV.filter(function (x) { return x.items.some(function (it) { return it[0] === tab; }); })[0] || SET_NAV[0], it = g.items.filter(function (x) { return x[0] === tab; })[0] || g.items[0];
      return '<div class="set-head">' + (setNarrow() ? '<button class="btn sm ghost set-back" data-stab="">→ كل الإعدادات</button>' : '') + '<div class="set-crumb">الإعدادات › ' + esc(g.g) + '</div><h2 class="set-title">' + esc(it[1]) + '</h2><p class="set-desc">' + esc(it[2]) + '</p></div>';
    }
    // العنوان مكرر في أول بطاقة: يُحذف لأن رأس الصفحة يعرضه
    function stripTitle(html, names) { names.forEach(function (nm) { html = html.replace('<h2>' + nm + '</h2>', ''); }); return html; }
    function boxSuggestions() {
      var defined = {}; F.boxes.forEach(function (b) { defined[b.acc] = 1; });
      return F.D.accList.filter(function (a) {
        if (!a.leaf || defined[a.id]) return false;
        var anc = acc(a.parent), names = a.name, g = 0;
        while (anc && g++ < 6) { names += ' ' + anc.name; anc = acc(anc.parent); }
        return /الصناديق|خزين|صندوق|المصارف|مصرف|بنك/.test(names) && !/معلق|حوالات|البطاقات/.test(a.name);
      }).map(function (a) { return { acc: a.id, name: a.name.trim(), kind: /مصرف|بنك/.test(a.name + ' ' + (acc(a.parent) || {}).name) ? 'بنك' : 'صندوق', bal: balance([a.id], null, null).close, n: (F.D.byAcc[a.id] || []).length }; })
        .filter(function (x) { return x.n > 0; }).sort(function (x, y) { return y.n - x.n; });
    }
    function editDraft(k) {
      F.edit = F.edit || {};
      if (!F.edit[k]) F.edit[k] = k === 'cards' ? JSON.parse(JSON.stringify(cards())) : JSON.parse(JSON.stringify(dailyDef()));
      return F.edit[k];
    }
    function settingsHTML() {
      var isMgr = A.st.user && A.st.user.role === 'manager';
      if (F.setTab === 'data') F.setTab = 'general';
      if ((F.setTab === 'sec' || F.setTab === 'odoo') && !isMgr) F.setTab = 'general';
      var narrow = setNarrow();
      // الهاتف: قائمة الأقسام أولاً، ثم الصفحة مع زر رجوع؛ الشاشة الكبيرة: القائمة بجانب الصفحة
      if (narrow && !F.setTab) return '<div class="set-layout set-home"><div class="set-head"><h2 class="set-title">الإعدادات</h2><p class="set-desc">اختر القسم الذي تريد ضبطه</p></div>' + setNavHTML('', isMgr) + '</div>';
      var tab = F.setTab || 'general';
      return '<div class="set-layout">' + (narrow ? '' : setNavHTML(tab, isMgr)) + '<section class="set-main">' + setPageHead(tab) + settingsBody(tab, isMgr) + '</section></div>';
    }
    function settingsBody(tab, isMgr) {
      var h = '', s = (F.meta && F.meta.settings) || {};
      if (tab === 'sec') return secHTML(); if (tab === 'odoo') return odooSetHTML();
      if (tab === 'general') {
        h += '<div class="card"><h3 class="set-ch">السنة المالية</h3><div class="field"><label class="lbl" for="fys">بداية السنة المالية</label><input type="date" class="input num" id="fys" value="' + esc(s.year_start || '2026-01-01') + '" style="max-width:220px"' + (canEdit() ? '' : ' disabled') + '><span class="small muted">تبدأ منها أرصدة الإيرادات والمصروفات والمقارنات السنوية</span></div></div>';
        h += '<div class="card"><h3 class="set-ch">تحديث التقارير المفتوحة</h3><label class="chk"><input type="checkbox" id="arep"' + (autoRep() ? ' checked' : '') + (canEdit() ? '' : ' disabled') + '> تحديث التقرير المفتوح تلقائياً عند وصول بيانات جديدة من سراج</label><p class="small muted" style="margin:4px 0 0">دون تحديد (الافتراضي): يظهر فوق التقرير شريط «وصلت بيانات أحدث» وتحدّثه متى شئت، فلا تتغير الأرقام أثناء المراجعة أو الطباعة. مع التحديد: يُعاد التقرير وحده بنفس الفترة والتصفية ومكانك في الصفحة، ويتأجل إذا كنت تكتب أو في نافذة مفتوحة. ينطبق على كل المستخدمين.</p></div>';
        h += '<div class="card dev-set"><h3 class="set-ch">التقرير اليومي</h3><label class="chk"><input type="checkbox" id="devd"' + (devDaily() ? ' checked' : '') + '> إظهار علامة «قيد التطوير» على التقرير اليومي</label><p class="small muted" style="margin:4px 0 0">تظهر بجانب زر التقرير في القائمة ورسالةً أعلى التقرير. أزل التحديد عند اعتماد التقرير.</p></div>';
        h += '<div class="card"><h3 class="set-ch">البيانات على هذا الجهاز</h3><p class="small" style="margin:0">' + fk(dataCount()) + ' سجل · آخر مزامنة ' + esc((F.meta && F.meta.last) || '—') + '</p><p class="small muted">تُحفظ البيانات المالية على هذا الجهاز مشفّرة لتفتح التقارير فوراً، وتبقى بعد الخروج غير قابلة للقراءة حتى يدخل نفس المستخدم من جديد.</p><button class="btn sm ghost" data-open="data_check">فحص سلامة البيانات</button></div>';
        return h;
      }
      if (tab === 'coll') return collExclHTML() + collAddHTML();
      if (tab === 'boxes') {
        // لكل فرع (والإدارة العامة) صناديقه وبنوكه منفصلة، لأن لكل منها دليل حسابات مستقل في سراج
        var brs = multiBr() ? branches() : [{ code: viewBr() === '*' ? '' : (F.curBr || ''), name: '' }];
        h += '<div class="card"><h2>الصناديق والبنوك</h2><p class="small muted" style="margin:0">عرّف الصناديق والحسابات المصرفية التي تريد متابعة أرصدتها وحركتها وتحصيلها. كل واحد مربوط بحساب في دليل حسابات سراج' + (multiBr() ? '، ولكل فرع وللإدارة العامة قائمة منفصلة' : '') + '. يمكنك تحديد أنواع السندات التي تظهر في تقارير كل صندوق. «إيقاف» يخفيه من التقارير، و«حذف التعريف» يلغي ربطه (ولا يمس سراج).</p></div>';
        brs.forEach(function (br) {
          var inBr = function () {
            var bx = F.boxes.filter(function (b) { return !multiBr() || !!T().acc[b.acc]; }).sort(function (a, b) { return (b.active - a.active) || (a.sort || 0) - (b.sort || 0); });
            var sug = boxSuggestions(), bts = T().bt || {};
            var o = '<div class="card box-br">' + (br.name ? '<h2 class="box-brh">' + esc(br.name) + ' <span class="badge">' + bx.filter(function (b) { return b.active; }).length + '</span></h2>' : '') +
              (bx.length ? '<div class="list">' + bx.map(function (b) {
                var tl = boxTypesOnly(b).map(function (t) { return (bts[t] || T().it[t] || {}).name || t; }), sd = boxSide(b);
                return '<div class="item' + (b.active ? '' : ' muted') + '"><div class="main"><b>' + esc(b.name) + ' <span class="badge">' + esc(b.kind) + '</span>' + (b.active ? '' : ' <span class="badge">موقوف</span>') + '</b><div class="meta"><span class="num">' + esc((acc(b.acc) || {}).code || '') + '</span><span>' + esc(accName(b.acc)) + '</span><span>الرصيد الآن: <b class="num">' + fm(balance([b.acc], null, null).close) + '</b></span></div>' +
                  '<div class="meta"><span>' + (tl.length ? 'السندات المعروضة: ' + esc(tl.join('، ')) : 'السندات المعروضة: كل الأنواع') + '</span><span class="badge' + (sd ? ' warn' : '') + '">' + (sd === 'dr' ? 'المدين فقط' : sd === 'cr' ? 'الدائن فقط' : 'مدين ودائن') + '</span></div></div>' +
                  '<div class="fe-btns"><button class="btn sm ghost" data-bedit="' + esc(b.id) + '" data-bbr="' + esc(br.code) + '">تعديل</button>' + (b.active ? '' : '<button class="btn sm ghost" data-bon="' + esc(b.id) + '">تفعيل</button>') + '<button class="btn sm ghost danger-t" data-bdel="' + esc(b.id) + '">حذف التعريف</button></div></div>';
              }).join('') + '</div>' : '<div class="msg info">لم يُعرّف أي صندوق أو بنك' + (br.name ? ' في ' + esc(br.name) : '') + ' بعد.</div>') +
              '<div class="row" style="margin-top:10px"><button class="btn primary" data-badd="' + esc(br.code) + '">+ تعريف صناديق أو بنوك' + (br.name ? ' في ' + esc(br.name) : '') + '</button><span class="small muted" style="align-self:center">يمكن تحديد عدة حسابات دفعة واحدة</span></div>';
            if (sug.length) o += '<details class="box-sug"' + (bx.length ? '' : ' open') + '><summary>حسابات مقترحة من دليل سراج (' + sug.length + ')</summary><p class="small muted" style="margin:6px 0 8px">حسابات تحت «الصناديق» و«المصارف» عليها حركة ولم تُعرّف بعد.</p><div class="list">' +
              sug.map(function (x) { return '<label class="item tap"><input type="checkbox" data-sug="' + esc(br.code) + '|' + esc(x.acc) + '|' + esc(x.kind) + '" data-sname="' + esc(x.name) + '"><div class="main"><b>' + esc(x.name) + '</b><div class="meta"><span class="badge">' + x.kind + '</span><span>' + fk(x.n) + ' حركة</span><span>الرصيد ' + fm(x.bal) + '</span></div></div></label>'; }).join('') +
              '</div><button class="btn accent" data-sugadd="' + esc(br.code) + '" style="margin-top:10px">تعريف المحدد</button></details>';
            return o + '</div>';
          };
          h += multiBr() ? withBr(br.code, inBr) : inBr();
        });
      } else if (tab === 'cards') {
        var cl = editDraft('cards'), r = presetRange('month');
        h += '<div class="card"><h2>بطاقات لوحة المؤشرات</h2><p class="small muted" style="margin:0 0 10px">كل بطاقة تختار لها ما تحسبه من قائمة (مثل: صافي المبيعات لعميل أو صنف معين، أو رصيد حساب ناقص رصيد حساب آخر). القيم الظاهرة هنا لهذا الشهر.</p>' +
          listEditorHTML('cards', cl, { from: r[0], to: r[1] }) +
          '<div class="row" style="margin-top:10px"><button class="btn" data-cadd>+ بطاقة</button><span class="grow"></span><button class="btn ghost" data-creset>استعادة الافتراضي</button><button class="btn accent" data-csave' + (F.dirtyKeys && F.dirtyKeys.cards ? '' : ' disabled') + '>حفظ التغييرات</button></div></div>';
      } else if (tab === 'daily') {
        var dd = editDraft('daily'), d0 = F.D.maxDate || today();
        h +=           '<div class="card"><h2>التقرير اليومي للإدارة</h2><p class="small muted" style="margin:0 0 10px">رتّب الأسطر وغيّر معادلة كل سطر. القيم الظاهرة هنا ليوم ' + N(d0) + '.</p>' +
          '<div class="field"><label class="lbl" for="dtitle">عنوان التقرير</label><input id="dtitle" class="input" value="' + esc(dd.title || '') + '"></div>' +
          listEditorHTML('daily', dd.rows, { from: d0, to: d0 }) +
          '<div class="row" style="margin-top:10px"><button class="btn" data-dadd>+ سطر</button><button class="btn ghost" data-dsep>+ عنوان قسم</button><span class="grow"></span><button class="btn ghost" data-dreset>استعادة الافتراضي</button><button class="btn accent" data-dsave' + (F.dirtyKeys && F.dirtyKeys.daily ? '' : ' disabled') + '>حفظ التغييرات</button></div></div>' +
          '<div class="card"><h3>ملاحظة عن Sell-Out</h3><p class="small" style="margin:0">«Total Sell-Out» افتراضياً = الكمية المباعة لكل العملاء. لحصره في عملاء أو أصناف أو مخزن معين: اضغط «تعديل» على السطر، ثم «كل العملاء» أو «كل الأصناف» واختر ما تريد.</p></div>';
      } else if (tab === 'igroups') {
        h += igSettingsHTML();
      } else if (tab === 'cgroups') {
        h += cgSettingsHTML() + grpDefaultSettingsHTML();
      } else if (tab === 'evalset') {
        h += evalSettingsHTML();
      } else if (tab === 'reps') {
        h += repsSettingsHTML();
      } else if (tab === 'groups') {
        var grpField = function (k, code) {
          var codes = multiBr() ? grpCodes(k, code) : (s[k] || (k === 'recv' ? '1601' : '261'));
          var n = multiBr() ? leavesOf(byCodes(codes, code)).length : (k === 'recv' ? recvIds() : payIds()).length;
          return '<div class="field"><span class="lbl">' + (k === 'recv' ? 'حسابات العملاء (للمديونيات وأعمار الديون والتحصيل)' : 'حسابات الموردين') + '</span><button class="input" data-grp="' + k + '" data-gbr="' + esc(multiBr() ? code : '') + '" style="text-align:start">' + esc(grpLabel(codes, multiBr() ? code : undefined)) + '</button><span class="small muted">' + fk(n) + (k === 'recv' ? ' حساب عميل' : ' حساب مورد') + '</span></div>';
        };
        h += '<div class="card"><h2>مجموعات الحسابات</h2>' + (multiBr() ? '<p class="small muted" style="margin:0 0 10px">لكل فرع دليل حسابات مستقل في سراج، فحدّد حسابات العملاء والموردين لكل فرع.</p>' : '') + '<div class="form">' +
          (multiBr() ? branches().map(function (b) { return '<h3 style="margin:6px 0 0">' + esc(b.name) + '</h3>' + grpField('recv', b.code) + grpField('pay', b.code); }).join('') : grpField('recv', '') + grpField('pay', '')) +
          '</div></div>';
      }
      return stripTitle(h, ['الصناديق والبنوك', 'بطاقات لوحة المؤشرات', 'مجموعات الحسابات']);
    }
    function grpLabel(codes, br) { return String(codes).split(',').map(function (c) { var a = (F.D.byCodeAll[c] || []).filter(function (x) { return br === undefined || x.br === br; })[0]; return a ? c + ' · ' + a.name : c + (br !== undefined ? ' (غير موجود في هذا الفرع)' : ''); }).join('، '); }
    function markDirty(k, on) { F.dirtyKeys = F.dirtyKeys || {}; F.dirtyKeys[k] = on; F.dirty = Object.keys(F.dirtyKeys).some(function (x) { return F.dirtyKeys[x]; }); }
    function saveConfig(k, value, btn) {
      if (btn) busy(btn, true);
      return call('fin_config_save', { key: k, value: value }).then(function (r) {
        F.config = r.config || {}; F.edit[k] = null; markDirty(k, false); PARSED = {};
        S.set('fin:aux', { boxes: F.boxes, reports: allReports(), config: F.config });
        toast(value === null ? 'استُعيد الافتراضي' : 'حُفظ'); A.render();
      }).catch(function (e) { if (btn) busy(btn, false); toast(e.message, true); });
    }
    /* ---------- حسابات لا تُحسب حركاتها في التحصيل ---------- */
    function collExclHTML() {
      var lst = collExclList(), y0 = yearStart(), t0 = today(), amt = {};
      if (lst.length) collLines(y0, t0, null, true).forEach(function (l) { var k = l.exa[0]; if (k) amt[k] = (amt[k] || 0) + l.amt; });
      var brs = multiBr() ? branches() : [{ code: '', name: '' }], bts = T().bt || {};
      var tname = function (t) { return (bts[t] || T().it[t] || {}).name || t; };
      return '<div class="card cx-card"><h2>حسابات لا تُحسب حركاتها في التحصيل</h2><p class="small muted" style="margin:0 0 10px">لكل حساب تختار أنواع الحركات المستبعدة (افتراضياً سندات القبض فقط) والحسابات المقابلة (افتراضياً أي حساب). أي سند من هذه الأنواع بين الحساب وأحد حساباته المقابلة لا يُحسب تحصيلاً في كل التقارير ولوحة المؤشرات. استعملها للحسابات بين الإدارة والفروع حتى لا يُحسب نفس المبلغ مرتين. الحساب الرئيسي يشمل فروعه.</p>' +
        (lst.length ? '<div class="list">' + lst.map(function (x, i) { var a = acc(x.acc), ty = Array.isArray(x.types) ? x.types : [], cps = Array.isArray(x.cps) ? x.cps : [];
          return '<div class="item"><div class="main"><b>' + esc(a ? a.name : x.name) + '</b><div class="meta"><span class="num">' + esc(a ? a.code : x.code) + '</span>' + (multiBr() ? '<span class="badge">' + esc(brName((a && a.br) || '')) + '</span>' : '') + (a ? '' : '<span class="badge warn">غير موجود في البيانات الحالية</span>') +
            '</div><div class="meta cx-rule">' + (cps.length ? '' : '<span class="badge' + (ty.length ? '' : ' warn') + '">' + (ty.length ? 'الأنواع: ' + esc(ty.map(tname).join('، ')) : 'كل أنواع الحركات') + '</span>') +
            '</div>' + (cps.length ? cps.map(function (c) { var ca = acc(c.acc), ct = Array.isArray(c.types) ? c.types : []; return '<div class="meta cx-rule"><span class="badge">مقابل: ' + esc(ca ? ca.code + ' ' + ca.name : c.name || c.code) + '</span><span class="badge' + (ct.length ? '' : ' warn') + '">' + (ct.length ? esc(ct.map(tname).join('، ')) : 'كل أنواع الحركات') + '</span></div>'; }).join('') : '<div class="meta cx-rule"><span class="badge warn">مع أي حساب مقابل</span></div>') + '<div class="meta cx-rule">' +
            '<span>المستبعد منذ بداية السنة: <b class="num">' + fm(amt[x.acc] || 0) + '</b></span></div></div>' +
            (canEdit() ? '<div class="fe-btns"><button class="btn sm" data-cxed="' + i + '">الحسابات المقابلة والحركات</button><button class="btn sm ghost" data-cxdel="' + i + '">إلغاء الاستبعاد</button></div>' : '') + '</div>'; }).join('') + '</div>' :
          '<div class="msg info">لا توجد حسابات مستبعدة: كل ما يدخل الصناديق والبنوك المعرّفة من حسابات العملاء يُحسب تحصيلاً.</div>') +
        (canEdit() ? '<div class="row" style="margin-top:10px">' + brs.map(function (b) { return '<button class="btn" data-cxadd="' + esc(b.code) + '">+ حساب مستبعد' + (b.name ? ' من ' + esc(b.name) : '') + '</button>'; }).join('') + '<span class="grow"></span><button class="btn ghost" data-cxrep>عرض الحركات المستبعدة</button></div>' : '') + '</div>';
    }
    // أنواع السندات التي فيها الحساب طرفاً وكانت ستُحسب تحصيلاً منذ بداية السنة: { نوع: { name, n, amt, r } }
    // كل أنواع السندات التي فيها الحساب طرفاً منذ بداية السنة، ومعها أثر كل نوع في التحصيل: { نوع: { name, lines, n, amt, r } }
    function collAccTypes(id, cps) {
      var ids = accTree(id), cp = null, y0 = yearStart(); if (cps && cps.length) { cp = {}; cps.forEach(function (c) { accTree(c.acc, cp); }); }
      var o = {}, seen = {};
      Object.keys(ids).forEach(function (aid) { (F.D.byAcc[aid] || []).forEach(function (l) { if (l.d < y0) return; var t = String(l.bt), r = o[t] || (o[t] = { name: l.btn || t, lines: 0, n: 0, amt: 0, r: false }); r.lines++; if (l.k === 'r') r.r = true; }); });
      collLines(y0, today(), null, 'raw').forEach(function (l) {
        if (!l.accs.some(function (a) { return ids[a]; })) return;
        if (cp && !l.accs.some(function (a) { return cp[a] && !ids[a]; })) return;
        var t = String(l.bt), r = o[t] || (o[t] = { name: l.btn || t, lines: 0, n: 0, amt: 0, r: false });
        if (!seen[t + '|' + l.e]) { seen[t + '|' + l.e] = 1; r.n++; } r.amt += l.amt;
      });
      return o;
    }
    // الحسابات المقابلة: الحسابات التي ظهرت مع الحساب في سندات التحصيل منذ بداية السنة أولاً (بمبالغها)، ثم بقية الدليل
    function collCpPick(x) {
      var ids = accTree(x.acc), amt = {};
      collLines(yearStart(), today(), null, 'raw').forEach(function (l) { if (!l.accs.some(function (a) { return ids[a]; })) return; var seen = {}; l.accs.forEach(function (a) { if (ids[a] || seen[a]) return; seen[a] = 1; amt[a] = (amt[a] || 0) + l.amt; }); });
      var top = Object.keys(amt).sort(function (a, b) { return amt[b] - amt[a]; }).map(function (a) { var ac = acc(a); return ac ? Object.assign({}, ac, { name: ac.name + '  — ' + fm(amt[a]), lvl: 1 }) : null; }).filter(Boolean);
      var rest = F.D.accList.filter(function (a) { return !amt[a.id] && !ids[a.id]; });
      return pickAccount({ title: 'الحسابات المقابلة لـ ' + (x.name || x.code), multi: true, byId: true, list: top.concat(rest), value: (Array.isArray(x.cps) ? x.cps : []).map(function (c) { return String(c.acc); }),
        hint: 'لا يُستبعد إلا السند الذي فيه أحد هذه الحسابات مقابل الحساب المستبعد. في الأعلى الحسابات التي ظهرت معه في سندات التحصيل منذ بداية السنة بمبالغها. بلا اختيار = أي حساب مقابل.' })
        .then(function (v) { return v === null ? null : v.map(function (id) { var a = acc(id) || {}; return { acc: id, code: a.code || '', name: (a.name || '').trim() }; }); });
    }
    // محرّر قاعدة الاستبعاد: الحسابات المقابلة، ولكل حساب مقابل أنواع حركاته (أو أنواع عامة مع أي حساب مقابل)
    function collRuleEditor(x0, br, isNew) {
      var x = JSON.parse(JSON.stringify(x0)); x.cps = Array.isArray(x.cps) ? x.cps : []; x.types = Array.isArray(x.types) ? x.types : [];
      var inBr = function (fn) { return multiBr() ? withBr(br, fn) : fn(); };
      var raw = inBr(function () { return collLines(yearStart(), today(), null, 'raw'); }), ex = inBr(function () { return accTree(x.acc); });
      // أنواع السندات بين الحساب المستبعد وحساب مقابل (أو أي حساب): { نوع: { name, n, amt, r } }
      var pairTypes = function (cpId) {
        return inBr(function () {
          var cp = cpId ? accTree(cpId) : null, y0 = yearStart(), o = {}, seen = {};
          Object.keys(ex).forEach(function (aid) { (F.D.byAcc[aid] || []).forEach(function (l) {
            if (l.d < y0 || seen[l.e]) return; var ls = F.D.byEntry[l.e] || [];
            if (cp && !ls.some(function (q) { return cp[q.a] && !ex[q.a]; })) return;
            seen[l.e] = 1; var t = String(l.bt), r = o[t] || (o[t] = { name: l.btn || t, n: 0, amt: 0, r: false }); r.n++; if (l.k === 'r') r.r = true; }); });
          raw.forEach(function (l) { if (!l.accs.some(function (a) { return ex[a]; })) return; if (cp && !l.accs.some(function (a) { return cp[a] && !ex[a]; })) return; var t = String(l.bt); if (o[t]) o[t].amt += l.amt; });
          return o;
        });
      };
      if (isNew && !x.cps.length && !x.types.length) { var o0 = pairTypes(null); x.types = Object.keys(o0).filter(function (k) { return o0[k].r; }); }
      return new Promise(function (res) {
        sheet('الحسابات المقابلة والحركات — ' + (x.name || x.code), '<div class="msg info">اختر الحسابات المقابلة للحساب المستبعد، ولكل حساب مقابل أنواع الحركات التي لا تُحسب تحصيلاً. بجانب كل نوع: عدد السندات بينهما منذ بداية السنة وما يضيفه حالياً إلى التحصيل. بلا اختيار أنواع = كل الأنواع.</div><div id="cxe"></div>' +
          '<div class="row" style="margin-top:10px"><button class="btn" data-cxeadd>+ إضافة حساب مقابل</button><span class="grow"></span><button class="btn primary" data-cxesave>حفظ</button></div>', function (s) {
          var box = q('#cxe', s.el);
          var chips = function (o, sel, key) {
            var ks = Object.keys(o).sort(function (a, b) { return (o[b].amt - o[a].amt) || (o[b].n - o[a].n); });
            if (!ks.length) return '<div class="small muted">لا توجد سندات بينهما منذ بداية السنة.</div>';
            return '<div class="cxe-types">' + ks.map(function (k) { var r = o[k], on = sel.indexOf(k) >= 0; return '<button type="button" class="chip cxe-t' + (on ? ' on' : '') + '" data-cxet="' + esc(key) + '|' + esc(k) + '"><b>' + esc(r.name) + '</b><span>' + r.n + ' سند · ' + (r.amt > 0.005 ? 'يضيف للتحصيل ' + fm(r.amt) : 'لا يدخل في التحصيل') + '</span></button>'; }).join('') + '</div>' +
              '<div class="small muted">' + (sel.length ? 'المستبعد: ' + sel.map(function (k) { return (o[k] || { name: k }).name; }).join('، ') : 'لم تُحدَّد أنواع: تُستبعد كل الأنواع') + '</div>';
          };
          var draw = function () {
            box.innerHTML = x.cps.length ? x.cps.map(function (c, i) { var ca = inBr(function () { return acc(c.acc); }); c.types = Array.isArray(c.types) ? c.types : [];
              return '<div class="cxe-cp"><div class="cxe-h"><b>' + esc(ca ? ca.code + ' · ' + ca.name : c.name || c.code) + '</b><span class="grow"></span><button class="btn sm ghost" data-cxerm="' + i + '">حذف</button></div>' + chips(pairTypes(c.acc), c.types.map(String), String(i)) + '</div>'; }).join('')
              : '<div class="cxe-cp"><div class="cxe-h"><b>أي حساب مقابل</b></div>' + chips(pairTypes(null), x.types.map(String), 'all') + '</div>';
            qa('[data-cxet]', box).forEach(function (b) { b.onclick = function () { var p = b.dataset.cxet.split('|'), list = p[0] === 'all' ? x.types : x.cps[Number(p[0])].types, j = list.map(String).indexOf(p[1]); if (j >= 0) list.splice(j, 1); else list.push(p[1]); draw(); }; });
            qa('[data-cxerm]', box).forEach(function (b) { b.onclick = function () { x.cps.splice(Number(b.dataset.cxerm), 1); draw(); }; });
          };
          draw();
          q('[data-cxeadd]', s.el).onclick = function () {
            inBr(function () { return collCpPick(x); }).then(function (c) { if (!c) return;
              x.cps = c.map(function (n) { var old = x.cps.filter(function (y) { return String(y.acc) === String(n.acc); })[0]; if (old) return old; var o = pairTypes(n.acc); n.types = Object.keys(o).filter(function (k) { return o[k].amt > 0.005; }); return n; });
              draw(); });
          };
          q('[data-cxesave]', s.el).onclick = function () { s.done = true; s.close(); if (x.cps.length) x.types = []; res(x); };
          s.onclose = function () { if (!s.done) res(isNew ? x : null); };
        });
      });
    }
    function collTypesPick(x, isNew) {
      var o = collAccTypes(x.acc, x.cps), keys = Object.keys(o).sort(function (a, b) { return (o[b].amt > 0.005) - (o[a].amt > 0.005) || (o[b].amt - o[a].amt) || (o[b].r - o[a].r) || (o[b].lines - o[a].lines); });
      if (!keys.length) { toast('لا توجد حركات على هذا الحساب منذ بداية السنة؛ يُستبعد بكل الأنواع'); return Promise.resolve(isNew ? [] : null); }
      var def = Array.isArray(x.types) && x.types.length ? x.types.map(String) : isNew ? keys.filter(function (k) { return o[k].r; }) : [];
      var none = keys.every(function (k) { return !(o[k].amt > 0.005); });
      return pickMulti({ title: 'أنواع الحركات المستبعدة — ' + (x.name || x.code), value: def,
        hint: 'كل أنواع الحركات على هذا الحساب منذ بداية السنة' + (x.cps && x.cps.length ? ' (مع الحسابات المقابلة المحددة)' : '') + '. بجانب كل نوع: ما يضيفه حالياً إلى التحصيل، أو «لا يدخل في التحصيل» إن كان لا يُحسب أصلاً (فاستبعاده لا يغيّر شيئاً). بلا اختيار = كل الأنواع.' + (none ? ' تنبيه: لا شيء من حركات هذا الحساب يُحسب تحصيلاً حالياً، لأنه ليس حساب عميل ولا صندوقاً أو بنكاً معرّفاً.' : ''),
        options: keys.map(function (k) { var r = o[k]; return { id: k, name: r.name, sub: (r.amt > 0.005 ? 'يضيف للتحصيل ' + fm(r.amt) + ' (' + r.n + ' سند)' : 'لا يدخل في التحصيل') + ' · ' + r.lines + ' سطر على الحساب' + (r.r ? ' · سند قبض' : '') }; }) })
        .then(function (v) { return v === null && isNew ? def : v; });   // إغلاق النافذة لحساب جديد = سندات القبض فقط
    }
    function collExclSave(list, btn) {
      if (btn) busy(btn, true);
      return call('fin_config_save', { key: 'collx', value: list }).then(function (r) { F.config = r.config || {}; S.set('fin:aux', { boxes: F.boxes, reports: allReports(), config: F.config }); resetCache(); toast('حُفظ'); A.render(); })
        .catch(function (e) { if (btn) busy(btn, false); toast(e.message, true); });
    }
    /* ---------- حسابات أخرى تُحسب في التحصيل ---------- */
    // ما أضافته كل قاعدة إلى التحصيل في الفترة (الحساب وفروعه، دون حسابات العملاء الأصلية): { acc: مبلغ }
    function collAddAmounts(from, to) {
      var lst = collAddList(), out = {}; if (!lst.length) return out;
      var base = {}; recvIds().forEach(function (x) { base[x] = 1; });
      var trees = lst.map(function (x) { return { acc: String(x.acc), t: accTree(x.acc) }; });
      collLines(from, to).forEach(function (l) { if (!l.cus || !(l.cR > 0)) return; Object.keys(l.cus).forEach(function (a) { if (base[a]) return; trees.forEach(function (r) { if (r.t[a]) out[r.acc] = (out[r.acc] || 0) + l.amt * l.cus[a] / l.cR; }); }); });
      return out;
    }
    // أنواع السندات التي يكون فيها الحساب (وفروعه) دائناً مقابل صندوق أو بنك منذ بداية السنة: { نوع: { name, n, amt } }
    function collAddTypes(id) {
      var ids = accTree(id), bx = {}, y0 = yearStart(), o = {}, seen = {}; boxIds('').forEach(function (x) { bx[x] = 1; });
      Object.keys(ids).forEach(function (aid) { if (bx[aid]) return; (F.D.byAcc[aid] || []).forEach(function (l) {
        if (l.d < y0 || !l.cr || seen[l.e]) return; seen[l.e] = 1;
        var ls = F.D.byEntry[l.e] || [], dB = 0, cA = 0; ls.forEach(function (q) { if (bx[q.a] && q.dr) dB += q.dr; if (ids[q.a] && !bx[q.a] && q.cr) cA += q.cr; });
        var t = String(l.bt), r = o[t] || (o[t] = { name: l.btn || t, n: 0, amt: 0 }); if (dB > 0) { r.n++; r.amt += Math.min(dB, cA); }
      }); });
      Object.keys(o).forEach(function (t) { if (!o[t].n) delete o[t]; });
      return o;
    }
    function collAddTypesPick(x, br, isNew) {
      var o = multiBr() ? withBr(br, function () { return collAddTypes(x.acc); }) : collAddTypes(x.acc), keys = Object.keys(o).sort(function (a, b) { return o[b].amt - o[a].amt; });
      if (!keys.length) { toast('لا توجد منذ بداية السنة سندات دخل فيها مبلغ من هذا الحساب إلى صندوق أو بنك؛ سيُحسب بكل الأنواع عند حدوثها'); return Promise.resolve(isNew ? [] : null); }
      var def = Array.isArray(x.types) && x.types.length ? x.types.map(String) : isNew ? keys.slice() : [];
      return pickMulti({ title: 'أنواع السندات المحسوبة تحصيلاً — ' + (x.name || x.code), value: def,
        hint: 'أنواع السندات التي دخل فيها مبلغ من هذا الحساب (دائن) إلى صندوق أو بنك معرّف منذ بداية السنة، وبجانب كل نوع ما سيضيفه إلى التحصيل. اختر ما يُحسب تحصيلاً فقط (مثلاً سندات القبض). بلا اختيار = كل الأنواع.',
        options: keys.map(function (k) { var r = o[k]; return { id: k, name: r.name, sub: 'يضيف ' + fm(r.amt) + ' (' + r.n + ' سند منذ بداية السنة)' }; }) })
        .then(function (v) { return v === null && isNew ? def : v; });
    }
    function collAddHTML() {
      var lst = collAddList(), amt = collAddAmounts(yearStart(), today()), brs = multiBr() ? branches() : [{ code: '', name: '' }], bts = T().bt || {};
      var tname = function (t) { return (bts[t] || T().it[t] || {}).name || t; };
      var tot = Object.keys(amt).reduce(function (s0, k) { return s0 + amt[k]; }, 0);
      return '<div class="card cx-card"><h2>حسابات أخرى تُحسب في التحصيل</h2><p class="small muted" style="margin:0 0 10px">التحصيل يُحسب أصلاً من حسابات العملاء فقط. أضف هنا حسابات أخرى (مثل السلف أو حسابات جارية أو إيرادات أخرى): أي سند يكون فيه الحساب دائناً مقابل صندوق أو بنك معرّف يُحسب تحصيلاً في كل التقارير ولوحة المؤشرات، بنفس قاعدة العملاء. لا يؤثر على المديونيات وأعمار الديون. حسابات الاستبعاد أعلاه تنطبق عليها أيضاً. الحساب الرئيسي يشمل فروعه.</p>' +
        (lst.length ? '<div class="list">' + lst.map(function (x, i) { var a = acc(x.acc), ty = Array.isArray(x.types) ? x.types : [];
          return '<div class="item"><div class="main"><b>' + esc(a ? a.name : x.name) + '</b><div class="meta"><span class="num">' + esc(a ? a.code : x.code) + '</span>' + (multiBr() ? '<span class="badge">' + esc(brName((a && a.br) || '')) + '</span>' : '') + (a ? '' : '<span class="badge warn">غير موجود في البيانات الحالية</span>') + '</div>' +
            '<div class="meta cx-rule"><span class="badge' + (ty.length ? '' : ' warn') + '">' + (ty.length ? 'الأنواع: ' + esc(ty.map(tname).join('، ')) : 'كل أنواع السندات') + '</span></div>' +
            '<div class="meta cx-rule"><span>أضاف للتحصيل منذ بداية السنة: <b class="num">' + fm(amt[String(x.acc)] || 0) + '</b></span></div></div>' +
            (canEdit() ? '<div class="fe-btns"><button class="btn sm" data-caty="' + i + '">أنواع السندات</button><button class="btn sm ghost" data-cadel="' + i + '">إزالة</button></div>' : '') + '</div>'; }).join('') + '</div>' +
          '<div class="small muted" style="margin-top:6px">المجموع المضاف منذ بداية السنة: <b class="num">' + fm(tot) + '</b></div>' :
          '<div class="msg info">لا توجد حسابات إضافية: التحصيل من حسابات العملاء فقط.</div>') +
        (canEdit() ? '<div class="row" style="margin-top:10px">' + brs.map(function (b) { return '<button class="btn" data-caadd="' + esc(b.code) + '">+ حساب تحصيل' + (b.name ? ' في ' + esc(b.name) : '') + '</button>'; }).join('') + '</div>' : '') + '</div>';
    }
    function collAddSave(list, btn) {
      if (btn) busy(btn, true);
      return call('fin_config_save', { key: 'colla', value: list }).then(function (r) { F.config = r.config || {}; S.set('fin:aux', { boxes: F.boxes, reports: allReports(), config: F.config }); resetCache(); toast('حُفظ'); A.render(); })
        .catch(function (e) { if (btn) busy(btn, false); toast(e.message, true); });
    }
    function bindCollAdd(m) {
      qa('[data-caadd]', m).forEach(function (b) { b.onclick = function () {
        var code = b.dataset.caadd, inBr = function (fn) { return multiBr() ? withBr(code, fn) : fn(); };
        var bx = {}, rv = {}; inBr(function () { boxIds('').forEach(function (x) { bx[x] = 1; }); recvIds().forEach(function (x) { rv[x] = 1; }); });
        var list = inBr(function () { return F.D.accList.slice(); }).filter(function (a) { return !bx[a.id] && !rv[a.id]; }), cur = collAddList();
        pickAccount({ title: 'حسابات أخرى تُحسب في التحصيل' + (multiBr() ? ' — ' + brName(code) : ''), list: list, multi: true, byId: true, value: cur.map(function (x) { return String(x.acc); }).filter(function (id) { return list.some(function (a) { return a.id === id; }); }),
          hint: 'حسابات غير العملاء يُقبض منها مبالغ إلى الصناديق والبنوك (سلف، حسابات جارية، إيرادات أخرى…). لا تظهر هنا الصناديق والبنوك المعرّفة ولا حسابات العملاء لأنها محسوبة أصلاً. الحساب الرئيسي يشمل فروعه.' }).then(function (ids) {
          if (!ids) return;
          var other = cur.filter(function (x) { return !list.some(function (a) { return a.id === String(x.acc); }); });
          var add = ids.map(function (id) { var old0 = cur.filter(function (x) { return String(x.acc) === id; })[0]; if (old0) return old0; var a = list.filter(function (x) { return x.id === id; })[0] || {}; return { acc: id, code: a.code || '', name: (a.name || '').trim(), types: [], _new: true }; });
          var seq = Promise.resolve();
          add.forEach(function (x) { if (!x._new) return; seq = seq.then(function () { delete x._new; return collAddTypesPick(x, code, true).then(function (t) { x.types = t || []; }); }); });
          seq.then(function () { collAddSave(other.concat(add), b); });
        });
      }; });
      qa('[data-caty]', m).forEach(function (b) { b.onclick = function () { var l = collAddList().map(function (x) { return JSON.parse(JSON.stringify(x)); }), i = Number(b.dataset.caty), x = l[i], a = acc(x.acc);
        collAddTypesPick(x, a ? a.br || '' : '', false).then(function (t) { if (t === null) return; l[i].types = t; collAddSave(l, b); }); }; });
      qa('[data-cadel]', m).forEach(function (b) { b.onclick = function () { var l = collAddList().slice(), x = l[Number(b.dataset.cadel)]; A.confirmBox('إزالة من التحصيل', 'لا تُحسب حركات «' + esc(x.name || x.code) + '» تحصيلاً بعد الآن؟', 'إزالة').then(function (y) { if (!y) return; l.splice(Number(b.dataset.cadel), 1); collAddSave(l, b); }); }; });
    }
    function bindCollExcl(m) {
      qa('[data-cxadd]', m).forEach(function (b) { b.onclick = function () {
        var code = b.dataset.cxadd, list = multiBr() ? withBr(code, function () { return F.D.accList.slice(); }) : F.D.accList, cur = collExclList();
        pickAccount({ title: 'حساب لا تُحسب حركاته في التحصيل' + (multiBr() ? ' — ' + brName(code) : ''), list: list, multi: true, byId: true, value: cur.map(function (x) { return String(x.acc); }).filter(function (id) { return list.some(function (a) { return a.id === id; }); }),
          hint: 'مثل حساب الفرع في الإدارة العامة، أو حساب الإدارة في الفرع. الحساب الرئيسي يشمل فروعه.' }).then(function (ids) {
          if (!ids) return;
          var other = cur.filter(function (x) { return !list.some(function (a) { return a.id === String(x.acc); }); });
          var add = ids.map(function (id) { var old0 = cur.filter(function (x) { return String(x.acc) === id; })[0]; if (old0) return old0; var a = list.filter(function (x) { return x.id === id; })[0] || acc(id) || {}; return { acc: id, code: a.code || '', name: (a.name || '').trim(), types: null, _new: true }; });
          // الحسابات الجديدة: اختيار أنواع الحركات (افتراضياً سندات القبض)
          var seq = Promise.resolve();
          add.forEach(function (x, k) { if (!x._new) return; seq = seq.then(function () { delete x._new; x.types = []; return collRuleEditor(x, code, true).then(function (y) { if (y) add[k] = y; }); }); });
          seq.then(function () { collExclSave(other.concat(add), b); });
        });
      }; });
      qa('[data-cxed]', m).forEach(function (b) { b.onclick = function () { var l = collExclList().map(function (x) { return JSON.parse(JSON.stringify(x)); }), i = Number(b.dataset.cxed), x = l[i], a = acc(x.acc), br = a ? a.br || '' : '';
        collRuleEditor(x, br, false).then(function (y) { if (!y) return; l[i] = y; collExclSave(l, b); }); }; });
      qa('[data-cxdel]', m).forEach(function (b) { b.onclick = function () { var l = collExclList().slice(), x = l[Number(b.dataset.cxdel)]; A.confirmBox('إلغاء الاستبعاد', 'تُحسب حركات «' + esc(x.name || x.code) + '» تحصيلاً من جديد؟', 'إلغاء الاستبعاد').then(function (y) { if (!y) return; l.splice(Number(b.dataset.cxdel), 1); collExclSave(l, b); }); }; });
      var rb = q('[data-cxrep]', m); if (rb) rb.onclick = function () { openReport('coll_offset', { view: 'excl', preset: 'year', from: yearStart(), to: today() }); A.go('reports'); };
    }
    /* ---------- الأمان والدخول (المدير) ---------- */
    var IDLE_OPTS = [[0, 'بدون خروج تلقائي'], [15, '15 دقيقة'], [30, '30 دقيقة'], [60, 'ساعة'], [120, 'ساعتان'], [240, '4 ساعات'], [480, '8 ساعات']];
    // التسويات المصرفية: الرابط وكلمة مرور منظومة التسويات (تُحفظ في الخادم فقط) ومن يُسمح له بالدخول الموحّد
    function reconCardHTML() {
      var c = F.reconCfg, us = (F.sec && F.sec.users) || [];
      if (!c) { if (!F.reconLoading) { F.reconLoading = true; call('recon_cfg', {}).then(function (r) { F.reconCfg = r; F.reconLoading = false; if (F.setTab === 'sec') A.render(); }).catch(function (e) { F.reconLoading = false; F.reconCfg = { err: e.message }; }); } return '<div class="card"><h2>التسويات المصرفية</h2><div class="card loading"><span class="spin"></span> جارٍ التحميل…</div></div>'; }
      if (c.err) return '<div class="card"><h2>التسويات المصرفية</h2><div class="msg warn">' + esc(c.err) + '</div></div>';
      var others = us.filter(function (u) { return u.role !== 'manager' && u.active !== 'لا' && u.active !== false; });
      return '<div class="card recon-set"><h2>التسويات المصرفية</h2><p class="small muted" style="margin:0 0 10px">زر «التسويات المصرفية» في القائمة يفتح منظومة مذكرات التسوية ويُدخل المستخدم مباشرة. ومن يفتح صفحة منظومة التسويات مباشرة يدخل باسم المستخدم والرقم السري الخاصين به هنا (إذا غيّر رقمه السري يتغير دخوله هناك تلقائياً). المدير مسموح له دائماً، واختر هنا من يُسمح له أيضاً. كل دخول يُسجَّل في سجل التدقيق.</p>' +
        '<div class="field"><label class="lbl" for="rc_url">رابط منظومة التسويات</label><input class="input" id="rc_url" dir="ltr" value="' + esc(c.url || '') + '"></div>' +
        '<div class="field"><label class="lbl" for="rc_pw">كلمة مرور منظومة التسويات</label><input class="input" id="rc_pw" type="password" autocomplete="new-password" dir="ltr" placeholder="' + (c.has_pw ? 'محفوظة ✓ — اكتب كلمة جديدة لتغييرها' : 'اكتب كلمة مرور منظومة التسويات') + '"><span class="small muted">تُحفظ في الخادم فقط ولا تظهر لأي مستخدم؛ تُعطى لمنظومة التسويات عند الدخول الموحّد لمن هو مسموح له. ' + (c.has_pw ? '<b style="color:var(--green)">محفوظة ✓</b>' : '<b style="color:var(--orange)">غير محفوظة بعد: الزر يفتح المنظومة ويطلب كلمة المرور</b>') + '</span></div>' +
        '<div class="lbl" style="margin-top:6px">المستخدمون المسموح لهم (غير المدير)</div><div class="recon-users">' + (others.length ? others.map(function (u) { return '<label class="chk"><input type="checkbox" data-rcu="' + esc(u.id) + '"' + ((c.users || []).indexOf(u.id) >= 0 ? ' checked' : '') + '> ' + esc(u.name) + ' <span class="muted small">' + esc(u.role_ar || '') + '</span></label>'; }).join('') : '<span class="small muted">لا يوجد مستخدمون غير المدير</span>') + '</div>' +
        '<div class="row" style="margin-top:10px"><button class="btn primary" id="rc_save">حفظ إعدادات التسويات</button></div></div>';
    }
    function secHTML() {
      var x = F.sec;
      if (!x) { if (!F.secLoading) { F.secLoading = true; call('users_list').then(function (r) { F.sec = { idle_min: r.idle_min, trust_devices: r.trust_devices, codes_to_manager: r.codes_to_manager, users: r.users || [] }; F.secLoading = false; if (A.secNow && A.setSec) A.setSec(F.sec); A.render(); }).catch(function (e) { F.secLoading = false; toast(e.message, true); }); } return '<div class="card loading"><span class="spin"></span> جارٍ التحميل…</div>'; }
      return '<div class="card"><h2>الخروج التلقائي عند عدم النشاط</h2><p class="small muted" style="margin:0 0 10px">إذا لم يستعمل المستخدم المنظومة طوال هذه المدة (لا نقر ولا كتابة ولا تمرير) يُسجَّل خروجه تلقائياً، وتبقى البيانات المالية على الجهاز مشفّرة لا تُقرأ إلا بعد دخوله من جديد، ويعود بالرقم السري فقط على جهازه الموثوق. تنطبق على كل المستخدمين وكل الأجهزة.</p>' +
        '<div class="chips sec-idle">' + IDLE_OPTS.map(function (o) { return '<button class="chip' + (Number(x.idle_min) === o[0] ? ' on' : '') + '" data-idle="' + o[0] + '">' + o[1] + '</button>'; }).join('') + '</div></div>' +
        '<div class="card"><h2>تذكر الأجهزة الموثوقة</h2><p class="small muted" style="margin:0 0 10px">الجهاز الموثوق هو الذي أدخل عليه المستخدم رمز التحقق من بريده مرة واحدة (حتى 5 أجهزة لكل مستخدم). يمكن إلغاء أجهزة مستخدم من شاشة المستخدمين.</p>' +
        '<label class="chk"><input type="checkbox" id="sec_trust"' + (x.trust_devices ? ' checked' : '') + '> لا تطلب رمز البريد عند الدخول من جهاز موثوق</label>' +
        '<div class="msg ' + (x.trust_devices ? 'info' : 'warn') + '" style="margin-top:8px">' + (x.trust_devices ? 'مفعّل: يُطلب الرمز من الجهاز الجديد فقط، ثم يكفي الرقم السري.' : 'غير مفعّل: يُطلب رمز البريد عند كل دخول، حتى من جهاز سبق التحقق منه.') + '</div></div>' +
        '<div class="card"><h2>رمز التحقق لمن ليس له بريد</h2><p class="small muted" style="margin:0 0 10px">يُرسل الرمز إلى البريد المكتوب في حساب المستخدم، ويصله من حساب Google المالك للمنظومة. من ليس له بريد يدخل بالرقم السري فقط، إلا إذا فعّلت هذا الخيار.</p>' +
        '<label class="chk"><input type="checkbox" id="sec_c2m"' + (x.codes_to_manager ? ' checked' : '') + '> أرسل رمز دخوله إلى بريد المدير، ويعطيه المدير الرمز</label></div>' + reconCardHTML();
    }
    function bindSec(m) {
      var rs = q('#rc_save', m);
      if (rs) rs.onclick = function () {
        var body = { save: true, url: q('#rc_url', m).value.trim(), users: qa('[data-rcu]', m).filter(function (x) { return x.checked; }).map(function (x) { return x.dataset.rcu; }) }, pw = q('#rc_pw', m).value;
        if (pw) body.pw = pw;
        else if (!(F.reconCfg && F.reconCfg.has_pw)) { toast('اكتب كلمة مرور منظومة التسويات في خانتها أولاً ثم اضغط حفظ', true); var pi = q('#rc_pw', m); if (pi) pi.focus(); return; }
        busy(rs, true);
        call('recon_cfg', body).then(function (r) {
          F.reconCfg = r;
          if (pw && !r.has_pw) { busy(rs, false); toast('لم تُحفظ كلمة المرور في الخادم — حاول مرة أخرى', true); return; }
          toast(pw ? 'حُفظت كلمة مرور التسويات ✓ — يدخل المسموح لهم الآن بأرقامهم السرية' : 'حُفظت إعدادات التسويات المصرفية'); A.render();
        }).catch(function (e) { busy(rs, false); toast(e.message, true); });
      };
      var save = function (body, el) {
        if (el) el.disabled = true;
        return call('sec_save', body).then(function (r) { F.sec = { idle_min: r.idle_min, trust_devices: r.trust_devices, codes_to_manager: r.codes_to_manager }; if (A.setSec) A.setSec(F.sec); toast('حُفظ'); A.render(); })
          .catch(function (e) { toast(e.message, true); A.render(); });
      };
      qa('[data-idle]', m).forEach(function (b) { b.onclick = function () { save({ idle_min: Number(b.dataset.idle) }, b); }; });
      var t = q('#sec_trust', m); if (t) t.onchange = function () { save({ trust_devices: t.checked }, t); };
      var c = q('#sec_c2m', m); if (c) c.onchange = function () { save({ codes_to_manager: c.checked }, c); };
    }
    function bindSettings(m) {
        var ar = q('#arep', m); if (ar) ar.onchange = function () { var on = this.checked; setAutoRep(on).then(function () { toast(on ? 'ستُحدَّث التقارير المفتوحة تلقائياً' : 'سيظهر شريط «وصلت بيانات أحدث» بدل التحديث التلقائي'); }).catch(function (e) { toast(e.message, true); }); };
      qa('[data-stab]', m).forEach(function (b) { b.onclick = function () { F.setTab = b.dataset.stab || null; A.render(); try { window.scrollTo(0, 0); } catch (e) {} }; });
      if (!F.setTab && setNarrow()) return;
      var tab = F.setTab || 'general';
      if (tab === 'sec') return bindSec(m); if (tab === 'odoo') return bindOdoo(m);
      if (tab === 'general') {
        var dv = q('#devd', m); if (dv) dv.onchange = function () { var on = this.checked; setDevDaily(on).then(function () { toast(on ? 'ستظهر علامة «قيد التطوير»' : 'أُزيلت علامة «قيد التطوير»'); }); };
        var fy = q('#fys', m); if (fy) fy.onchange = function () { call('fin_settings_save', { settings: { year_start: this.value } }).then(function (r) { F.meta.settings = r.settings; resetCache(); S.set('fin:meta', F.meta); toast('حُفظت'); A.render(); }).catch(function (e) { toast(e.message, true); }); };
        return;
      }
      if (tab === 'coll') { bindCollExcl(m); bindCollAdd(m); return; }
      if (tab === 'boxes') {
        qa('[data-badd]', m).forEach(function (b) { b.onclick = function () { boxAdd(b.dataset.badd); }; });
        qa('[data-bedit]', m).forEach(function (b) { b.onclick = function () { boxForm(F.boxes.filter(function (x) { return x.id === b.dataset.bedit; })[0], b.dataset.bbr); }; });
        qa('[data-bon]', m).forEach(function (b) {
          b.onclick = function () { var x = Object.assign({}, F.boxes.filter(function (y) { return y.id === b.dataset.bon; })[0], { active: true }); busy(b, true); call('fin_box_save', { box: x }).then(function (r) { F.boxes = r.boxes; toast('فُعّل'); A.render(); }).catch(function (e) { busy(b, false); toast(e.message, true); }); };
        });
        qa('[data-bdel]', m).forEach(function (b) {
          b.onclick = function () {
            var x = F.boxes.filter(function (y) { return y.id === b.dataset.bdel; })[0];
            A.confirmBox('حذف التعريف', 'إلغاء ربط «' + esc(x.name) + '» بالحساب ' + esc((acc(x.acc) || {}).code || x.acc) + ' وحذف تعريفه نهائياً من المنظومة المالية؟ لن يظهر بعد ذلك في تقارير الصناديق والتحصيل. لا يتأثر سراج، ويمكنك تعريفه من جديد في أي وقت.', 'حذف التعريف').then(function (y) {
              if (!y) return;
              call('fin_box_delete', { id: x.id }).then(function (r) { F.boxes = r.boxes; S.set('fin:aux', { boxes: F.boxes, reports: allReports(), config: F.config }); toast('حُذف التعريف'); A.render(); }).catch(function (e) { toast(e.message, true); });
            });
          };
        });
        qa('[data-sugadd]', m).forEach(function (sa) {
          sa.onclick = function () {
            var pick = qa('[data-sug^="' + sa.dataset.sugadd + '|"]', m).filter(function (c) { return c.checked; }).map(function (c) { var x = c.dataset.sug.split('|'); return { acc: x[1], kind: x[2], name: c.dataset.sname }; });
            if (!pick.length) { toast('حدّد حساباً واحداً على الأقل', true); return; }
            busy(sa, true);
            var chain = Promise.resolve();
            pick.forEach(function (x, i) { chain = chain.then(function () { return call('fin_box_save', { box: { acc: x.acc, name: x.name, kind: x.kind, sort: F.boxes.length + i } }).then(function (r) { F.boxes = r.boxes; }); }); });
            chain.then(function () { toast('عُرّف ' + pick.length + ' صندوق/بنك'); A.render(); }).catch(function (e) { busy(sa, false); toast(e.message, true); A.render(); });
          };
        });
      } else if (tab === 'cards') {
        var cl = editDraft('cards'), r = presetRange('month'), ch = function () { markDirty('cards', true); A.render(); };
        bindListEditor(m, 'cards', function () { return cl; }, 'card', function (i) { return ctxFor(cl, i, r[0], r[1], 'هذا الشهر'); }, ch);
        q('[data-cadd]', m).onclick = function () { editItem({ cmp: true, good: 'up' }, 'card', ctxFor(cl, cl.length, r[0], r[1], 'هذا الشهر')).then(function (o) { if (o) { cl.push(o); ch(); } }); };
        q('[data-csave]', m).onclick = function () { saveConfig('cards', cl, this); };
        q('[data-creset]', m).onclick = function () { A.confirmBox('استعادة الافتراضي', 'استبدال البطاقات الحالية بالبطاقات الافتراضية الست؟', 'استعادة').then(function (y) { if (y) saveConfig('cards', null); }); };
      } else if (tab === 'daily') {
        var dd = editDraft('daily'), d0 = F.D.maxDate || today(), chd = function () { markDirty('daily', true); A.render(); };
        bindListEditor(m, 'daily', function () { return dd.rows; }, 'row', function (i) { return ctxFor(dd.rows, i, d0, d0, 'يوم ' + d0); }, chd);
        q('#dtitle', m).onchange = function () { dd.title = this.value.trim(); chd(); };
        q('[data-dadd]', m).onclick = function () { editDaily(null, ctxFor(dd.rows, dd.rows.length, d0, d0, 'يوم ' + d0)).then(function (o) { if (o) { dd.rows.push(o); chd(); } }); };
        q('[data-dsep]', m).onclick = function () { editItem({ name: '', f: '' }, 'row', { from: d0, to: d0 }).then(function (o) { if (o) { dd.rows.push(o); chd(); } }); };
        q('[data-dsave]', m).onclick = function () { saveConfig('daily', { title: dd.title, rows: dd.rows }, this); };
        q('[data-dreset]', m).onclick = function () { A.confirmBox('استعادة الافتراضي', 'استبدال أسطر التقرير اليومي بالأسطر الافتراضية (مثل نموذج الإدارة)؟', 'استعادة').then(function (y) { if (y) saveConfig('daily', null); }); };
      } else if (tab === 'igroups') {
        bindIgSettings(m);
      } else if (tab === 'cgroups') {
        bindCgSettings(m); bindGrpBar(m, {}, function () {});
      } else if (tab === 'evalset') {
        bindEvalSettings(m);
      } else if (tab === 'reps') {
        bindRepsSettings(m);
      } else if (tab === 'groups') {
        qa('[data-grp]', m).forEach(function (b) {
          b.onclick = function () {
            var k = b.dataset.grp, gb = b.dataset.gbr || '', cur = String(multiBr() ? grpCodes(k, gb) : (((F.meta && F.meta.settings) || {})[k] || (k === 'recv' ? '1601' : '261'))).split(',');
            pickAccount({ multi: true, value: cur, title: (k === 'recv' ? 'حسابات العملاء' : 'حسابات الموردين') + (multiBr() ? ' · ' + brName(gb) : ''), hint: 'اختر الحسابات الرئيسية التي تحتها العملاء أو الموردون. كل الحسابات الفرعية تحتها تُحسب تلقائياً.', filter: function (a) { return (!multiBr() || a.br === gb) && (!a.leaf || a.lvl <= 4); } })
              .then(function (codes) {
                if (!codes || !codes.length) return;
                var body = {}; body[k] = codes.join(',');
                call('fin_settings_save', { settings: body, br: multiBr() ? gb : '' }).then(function (r) { F.meta.settings = r.settings; resetCache(); S.set('fin:meta', F.meta); toast('حُفظت'); A.render(); }).catch(function (e) { toast(e.message, true); });
              });
          };
        });
      }
    }
    // تعريف صندوق أو أكثر: اختر حساباً واحداً (نموذج كامل) أو عدة حسابات دفعة واحدة
    function boxGuessKind(a, inBr) { return inBr(function () { var n = a.name, p0 = acc(a.parent), g = 0; while (p0 && g++ < 4) { n += ' ' + p0.name; p0 = acc(p0.parent); } return /مصرف|بنك|مصارف/.test(n) ? 'بنك' : 'صندوق'; }); }
    function boxAdd(brCode) {
      var mb = multiBr(), br = brCode || '', inBr = function (fn) { return mb ? withBr(br, fn) : fn(); };
      var list = inBr(function () { return F.D.accList.filter(function (a) { return a.leaf; }).slice(); });
      var defined = {}; F.boxes.forEach(function (x) { defined[x.acc] = x.name; });
      pickAccount({ multi: true, byId: true, value: [], list: list, okText: 'التالي', title: 'اختر حساباً أو أكثر' + (mb ? ' · ' + brName(br) : ''), hint: 'يمكنك تحديد عدة صناديق وبنوك لتعريفها دفعة واحدة. الحسابات المعرّفة مسبقاً لا تُكرَّر.', filter: function (a) { return !defined[a.id]; } }).then(function (ids) {
        if (!ids || !ids.length) return;
        if (ids.length === 1) { boxForm({ acc: ids[0], name: String((list.filter(function (a) { return a.id === ids[0]; })[0] || {}).name || '').trim(), kind: boxGuessKind(list.filter(function (a) { return a.id === ids[0]; })[0], inBr), active: true, sort: F.boxes.length, types: [], _new: true }, br); return; }
        var rows = ids.map(function (id) { var a = list.filter(function (x) { return x.id === id; })[0] || { id: id, name: id, code: '' }; return { acc: id, code: a.code, name: String(a.name).trim(), kind: boxGuessKind(a, inBr) }; });
        sheet('تعريف ' + rows.length + ' حسابات دفعة واحدة' + (mb ? ' · ' + brName(br) : ''), '<div class="form"><p class="small muted" style="margin:0">راجع الاسم والنوع لكل حساب، ثم اضغط «تعريف الكل». يمكنك تحديد أنواع السندات لكل واحد لاحقاً من «تعديل».</p><div class="list bulk-box">' + rows.map(function (r, i) {
          return '<div class="item"><div class="main"><div class="small muted num">' + esc(r.code) + '</div><input class="input" data-bn="' + i + '" value="' + esc(r.name) + '"></div><div class="chips">' + ['صندوق', 'بنك'].map(function (k) { return '<button type="button" class="chip' + (r.kind === k ? ' on' : '') + '" data-bk="' + i + '|' + k + '">' + k + '</button>'; }).join('') + '</div><button type="button" class="iconbtn" data-bx="' + i + '" aria-label="إزالة">✕</button></div>';
        }).join('') + '</div><div class="field"><span class="lbl">الحركة التي تظهر في التقارير (للكل)</span><div class="chips">' + BOX_SIDES.map(function (o) { return '<button class="chip' + (o[0] === '' ? ' on' : '') + '" data-bside="' + o[0] + '">' + o[1] + '</button>'; }).join('') + '</div></div><div id="bberr"></div><button class="btn primary big" id="bbsv">تعريف الكل (' + rows.length + ')</button></div>', function (s) {
          var bside = '';
          qa('[data-bside]', s.el).forEach(function (c) { c.onclick = function () { bside = c.dataset.bside; qa('[data-bside]', s.el).forEach(function (x) { x.classList.toggle('on', x === c); }); }; });
          qa('[data-bn]', s.el).forEach(function (el) { el.oninput = function () { rows[Number(el.dataset.bn)].name = el.value; }; });
          qa('[data-bk]', s.el).forEach(function (c) { c.onclick = function () { var x = c.dataset.bk.split('|'); rows[Number(x[0])].kind = x[1]; qa('[data-bk^="' + x[0] + '|"]', s.el).forEach(function (y) { y.classList.toggle('on', y === c); }); }; });
          qa('[data-bx]', s.el).forEach(function (c) { c.onclick = function () { var i = Number(c.dataset.bx); rows[i].skip = true; c.closest('.item').remove(); q('#bbsv', s.el).textContent = 'تعريف الكل (' + rows.filter(function (r) { return !r.skip; }).length + ')'; }; });
          q('#bbsv', s.el).onclick = function () {
            var todo = rows.filter(function (r) { return !r.skip; }), btn = this;
            if (!todo.length) { s.close(); return; }
            if (todo.some(function (r) { return !String(r.name).trim(); })) { q('#bberr', s.el).innerHTML = '<div class="msg err">اكتب اسماً لكل حساب</div>'; return; }
            busy(btn, true); var done = 0, chain = Promise.resolve();
            todo.forEach(function (r, i) { chain = chain.then(function () { return call('fin_box_save', { box: { acc: r.acc, name: String(r.name).trim(), kind: r.kind, sort: F.boxes.length + i, types: bside ? ['side:' + bside] : [] } }).then(function (x) { F.boxes = x.boxes; done++; btn.textContent = 'جارٍ التعريف… ' + done + ' من ' + todo.length; }); }); });
            chain.then(function () { S.set('fin:aux', { boxes: F.boxes, reports: allReports(), config: F.config }); resetCache(); s.close(); toast('عُرّف ' + done + ' صندوق/بنك'); A.render(); })
              .catch(function (e) { busy(btn, false); q('#bberr', s.el).innerHTML = '<div class="msg err">' + esc(e.message) + (done ? ' (عُرّف ' + done + ' قبل الخطأ)' : '') + '</div>'; F.boxes = F.boxes; A.render(); });
          };
        });
      });
    }
    function boxForm(b, brCode) {
      var isNew = !b || b._new; var d = b ? Object.assign({}, b) : { acc: '', name: '', kind: 'صندوق', active: true, sort: F.boxes.length, types: [] }; delete d._new; if (isNew) b = null;
      d.side = boxSide(d); d.types = boxTypesOnly(d);
      var mb = multiBr(), br = brCode || '';
      // داخل نموذج الفرع حتى تظهر حساباته وأنواع سنداته فقط
      var inBr = function (fn) { return mb ? withBr(br, fn) : fn(); };
      var accLabel = function () { return inBr(function () { return d.acc ? ((acc(d.acc) || {}).code || '') + ' · ' + accName(d.acc) : 'اختر الحساب…'; }); };
      var typeOpts = function () {
        return inBr(function () {
          var g = {}, Tt = T();
          (F.D.byAcc[d.acc] || []).forEach(function (l) { var k = String(l.bt || ''), o = g[k] || (g[k] = { k: k, name: l.btn || k, n: 0, v: 0 }); o.n++; o.v += l.dr + l.cr; });
          d.types.forEach(function (k) { if (!g[k]) g[k] = { k: k, name: ((Tt.bt || {})[k] || Tt.it[k] || {}).name || k, n: 0, v: 0 }; });
          return Object.keys(g).map(function (k) { return g[k]; }).sort(function (a, b) { return b.n - a.n; });
        });
      };
      var accList = inBr(function () { return F.D.accList.filter(function (a) { return a.leaf; }).slice(); });
      var drawTypes = function (el) {
        var ops = typeOpts();
        el.innerHTML = !d.acc ? '<p class="small muted" style="margin:0">اختر الحساب أولاً لتظهر أنواع السندات التي عليه.</p>' : !ops.length ? '<p class="small muted" style="margin:0">لا توجد حركات على هذا الحساب بعد.</p>' :
          '<p class="small muted" style="margin:0 0 6px">' + (d.types.length ? 'تظهر في التقارير الأنواع المحددة فقط.' : 'بدون تحديد: تظهر كل الأنواع.') + '</p><div class="list bt-list">' + ops.map(function (o) {
            var on = d.types.indexOf(o.k) >= 0;
            return '<label class="item tap"><input type="checkbox" data-bt="' + esc(o.k) + '"' + (on ? ' checked' : '') + '><div class="main"><b>' + esc(o.name) + '</b><div class="meta"><span>' + fk(o.n) + ' حركة</span><span>' + fm(o.v) + '</span></div></div></label>';
          }).join('') + '</div><div class="row small" style="margin-top:6px"><button type="button" class="btn sm ghost" data-btall>كل الأنواع</button></div>';
        qa('[data-bt]', el).forEach(function (c) { c.onchange = function () { var k = c.dataset.bt, i = d.types.indexOf(k); if (c.checked && i < 0) d.types.push(k); if (!c.checked && i >= 0) d.types.splice(i, 1); drawTypes(el); }; });
        var all = q('[data-btall]', el); if (all) all.onclick = function () { d.types = []; drawTypes(el); };
      };
      return sheet((b ? 'تعديل ' + b.name : 'تعريف صندوق أو بنك') + (mb ? ' · ' + brName(br) : ''), '<div class="form"><div class="field"><span class="lbl">الحساب في دليل سراج' + (mb ? ' (' + esc(brName(br)) + ')' : '') + '</span><button class="input" id="bacc" style="text-align:start">' + esc(accLabel()) + '</button></div>' +
        '<div class="field"><label class="lbl" for="bnm">الاسم في التقارير</label><input id="bnm" class="input" value="' + esc(d.name) + '"></div>' +
        '<div class="field"><span class="lbl">النوع</span><div class="chips">' + ['صندوق', 'بنك'].map(function (k) { return '<button class="chip' + (d.kind === k ? ' on' : '') + '" data-k="' + k + '">' + k + '</button>'; }).join('') + '</div></div>' +
        '<div class="field"><span class="lbl">الحركة التي تظهر في التقارير</span><div class="chips">' + BOX_SIDES.map(function (o) { return '<button class="chip' + (d.side === o[0] ? ' on' : '') + '" data-side="' + o[0] + '">' + o[1] + '</button>'; }).join('') + '</div><p class="small muted" style="margin:4px 0 0">الرصيد يبقى الرصيد الفعلي للحساب؛ الحركة المخفية تظهر في عمود «غير معروضة».</p></div>' +
        '<div class="field"><span class="lbl">أنواع السندات التي تظهر في التقارير</span><div id="btypes"></div></div>' +
        '<div class="field"><label class="lbl" for="bso">الترتيب</label><input id="bso" type="number" class="input num" value="' + esc(d.sort) + '" style="max-width:120px"></div>' +
        (b ? '<label class="chk"><input type="checkbox" id="bac"' + (d.active ? ' checked' : '') + '> نشط (يظهر في التقارير)</label>' : '') +
        '<div id="berr"></div><button class="btn primary big" id="bsv">حفظ</button></div>', function (s) {
        drawTypes(q('#btypes', s.el));
        q('#bacc', s.el).onclick = function () {
          pickAccount({ title: 'حساب الصندوق أو البنك' + (mb ? ' · ' + brName(br) : ''), list: accList }).then(function (id) {
            if (!id) return; d.acc = id; d.types = []; var a = accList.filter(function (x) { return x.id === id; })[0] || {};
            q('#bacc', s.el).textContent = (a.code || '') + ' · ' + (a.name || '');
            if (!q('#bnm', s.el).value) q('#bnm', s.el).value = String(a.name || '').trim();
            drawTypes(q('#btypes', s.el));
          });
        };
        qa('[data-k]', s.el).forEach(function (c) { c.onclick = function () { d.kind = c.dataset.k; qa('[data-k]', s.el).forEach(function (x) { x.classList.toggle('on', x === c); }); }; });
        qa('[data-side]', s.el).forEach(function (c) { c.onclick = function () { d.side = c.dataset.side; qa('[data-side]', s.el).forEach(function (x) { x.classList.toggle('on', x === c); }); }; });
        q('#bsv', s.el).onclick = function () {
          var btn = this; busy(btn, true);
          d.name = q('#bnm', s.el).value.trim(); d.sort = Number(q('#bso', s.el).value) || 0; if (b) d.active = q('#bac', s.el).checked;
          var sendBox = Object.assign({}, d, { types: d.types.concat(d.side ? ['side:' + d.side] : []) }); delete sendBox.side;
          call('fin_box_save', { box: sendBox }).then(function (r) { F.boxes = r.boxes; S.set('fin:aux', { boxes: F.boxes, reports: allReports(), config: F.config }); resetCache(); s.close(); toast('حُفظ'); A.render(); })
            .catch(function (e) { busy(btn, false); q('#berr', s.el).innerHTML = '<div class="msg err">' + esc(e.message) + '</div>'; });
        };
      });
    }

