    /* ---------- صفحة «نسخة الإدارة»: تنقل بين النماذج، واختيار السنة، وملء الشاشة، وحفظ ملف تفاعلي ---------- */
    var MG_URL = 'mgmt/', mgErr = '';
    function mgIc(d) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>'; }
    var MG_FULL = '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>', MG_EXIT = '<path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/>', MG_SAVE = '<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>';
    // موضوعان بنفس الأنماط: تقييم النشاط (XMOD)، وقوائم الدخل والعمولات (IMOD)
    var IMOD = [
      ['ibrand', 'بمنتجاتنا', 'العبوات تشرح من أين يأتي الربح وأين يذهب', XMOD[0][3]],
      ['ireal', 'مشاهد واقعية', 'أوعية وميزان ونقود لقائمة الدخل', XMOD[1][3]],
      ['ilive', 'مدينة ونهر وقرار', 'مدينة الوكلاء ونهر الربح وغرفة القرار', XMOD[2][3]],
      ['iboard', 'لوحة المدير', 'القائمة والعمولات والقراءات الأربع وعرض الاجتماع', XMOD[3][3]]
    ];
    function mgTopic() { var v = F.mgt; if (!v) { try { v = localStorage.getItem('rk.mgmtT'); } catch (e) {} } return v === 'inc' ? 'inc' : 'act'; }
    function mgSet(t) { F.mgt = t; try { localStorage.setItem('rk.mgmtT', t); } catch (e) {} }
    function mgList() { return mgTopic() === 'inc' ? IMOD : XMOD; }
    function mgKey() { return mgTopic() === 'inc' ? 'rk.mgmtI' : 'rk.mgmt'; }
    function mgModel() { var L = mgList(), v = (F.mgms || {})[mgTopic()]; if (!v) { try { v = localStorage.getItem(mgKey()); } catch (e) {} } return L.some(function (x) { return x[0] === v; }) ? v : L[0][0]; }
    // أرقام موضوع قوائم الدخل: القراءات الأربع وأسماء الوكلاء المختصرة
    function incData(y) {
      var t = today(), to = y + '-12-31', A4 = incAll(y), m = F.meta || {}; if (to > t) to = t;
      return { v: 1, k: 'inc', y: y, from: y + '-01-01', to: to, full: to === y + '-12-31' ? 1 : 0, asof: m.last ? String(m.last).slice(0, 16) : '', oat: A4.at, olive: A4.live ? 1 : 0, who: brName(multiBr() ? '' : '*'), I: { S: A4.S, O: A4.O }, nm: A4.nm };
    }
    function mgYear() { var ys = execYears(); return ys.indexOf(F.mgy) >= 0 ? F.mgy : execDefY(ys); }
    function execBanner() { return '<button class="mg-ban" data-mgopen>' + mgIc(XMOD[0][3]) + '<span><b>نسخة الإدارة</b><small>كل تقارير هذا القسم بلغة بسيطة ونماذج تفاعلية، بنفس الأرقام</small></span><i>افتح</i></button>'; }
    function execHTML() {
      var id = mgModel(), ys = execYears(), y = mgYear(), m = F.meta || {}, tp = mgTopic();
      return '<div class="mgx" id="mgx"><div class="mg-tp" role="tablist" aria-label="الموضوع">' + [['act', 'تقييم النشاط', 'النقد والمخزون والديون والعائد'], ['inc', 'قوائم الدخل والعمولات', 'الربح، وعمولات الوكلاء، وأين ذهب المال']].map(function (x) { return '<button role="tab" data-mgt="' + x[0] + '" aria-selected="' + (x[0] === tp) + '"><b>' + x[1] + '</b><small>' + x[2] + '</small></button>'; }).join('') + '</div><div class="mg-bar"><div class="mg-tabs" role="tablist" aria-label="النماذج">' + mgList().map(function (x) {
        return '<button role="tab" class="mg-t" data-mg="' + x[0] + '" aria-selected="' + (x[0] === id) + '" title="' + esc(x[2]) + '">' + mgIc(x[3]) + '<span>' + esc(x[1]) + '</span></button>';
      }).join('') + '</div><div class="mg-act">' + (ys.length > 1 ? '<select class="input mg-y" aria-label="السنة">' + ys.map(function (v) { return '<option value="' + v + '"' + (v === y ? ' selected' : '') + '>سنة ' + v + '</option>'; }).join('') + '</select>' : '<b class="mg-y1">سنة ' + y + '</b>') +
        '<button class="btn sm" data-mgfull>' + mgIc(MG_FULL) + '<span>ملء الشاشة</span></button><button class="btn sm" data-mgsave title="ملف يُفتح في أي متصفح دون المنظومة، بأرقام هذه اللحظة">' + mgIc(MG_SAVE) + '<span>حفظ ملف</span></button></div></div>' +
        '<div class="mg-f"><div class="mg-w" role="status"><span class="spin"></span> تُحسب أرقام السنة من التقارير…</div><iframe title="نسخة الإدارة" allow="fullscreen" allowfullscreen></iframe></div>' +
        '<p class="mg-n">الأرقام محسوبة من تقارير المنظومة' + (m.last ? ' ببيانات سراج ' + odAt(m.last) : '') + (tp !== 'inc' ? '' : odSt().y[y] ? '، وأرقام أودو مقروءة منه مباشرة ' + odAt(odSt().y[y].at) : incPack() && y === incPack().y ? '، وأرقام أودو من ملف ' + N(dmy(incPack().at)) : '') + '، وتتغير مع كل بيانات جديدة.</p></div>';
    }
    function bindExec(m) {
      var box = q('#mgx', m), fr = q('iframe', box), w = q('.mg-w', box), big = function () { return document.fullscreenElement === box || box.classList.contains('big'); };
      var fit = function () { if (!fr.isConnected) { window.removeEventListener('resize', fit); return; } var f = fr.parentNode; if (big()) { f.style.height = ''; return; } var bn = q('.bnav'), t = f.getBoundingClientRect().top + (window.scrollY || 0); f.style.height = Math.max(460, window.innerHeight - t - (bn ? bn.offsetHeight + 12 : 34)) + 'px'; };
      var show = function () {
        qa('.mg-t', box).forEach(function (b) { var on = b.dataset.mg === mgModel(); b.setAttribute('aria-selected', on); if (on && b.scrollIntoView) { var p = b.parentNode; p.scrollLeft += b.getBoundingClientRect().left - p.getBoundingClientRect().left - (p.clientWidth - b.offsetWidth) / 2; } });
        w.hidden = false; w.innerHTML = '<span class="spin"></span> تُحسب أرقام السنة من التقارير…'; fr.style.visibility = 'hidden';
        setTimeout(function () {
          if (!fr.isConnected) return;
          try { window.__rkX = mgTopic() === 'inc' ? incData(mgYear()) : execData(mgYear()); } catch (e) { if (window.console) console.error(e); w.innerHTML = 'تعذّر حساب الأرقام: ' + esc(e.message); return; }
          if (window.__rkX.k === 'inc' ? !window.__rkX.I.S.P.ag.length : !window.__rkX.T.sales) { w.innerHTML = 'لا توجد مبيعات في سنة ' + mgYear() + ' بعد. اختر سنة أخرى.'; return; }
          fr.onload = function () { w.hidden = true; fr.style.visibility = ''; };
          // تبديل الإطار بلا خطوة جديدة في سجل المتصفح، فيبقى زر «رجوع» للمنظومة
          var u = new URL(MG_URL + mgModel() + '/index.html', location.href).href; try { fr.contentWindow.location.replace(u); } catch (e) { fr.src = u; }
        }, 40);
      };
      qa('.mg-t', box).forEach(function (b) { b.onclick = function () { (F.mgms = F.mgms || {})[mgTopic()] = b.dataset.mg; try { localStorage.setItem(mgKey(), b.dataset.mg); } catch (e) {} show(); }; });
      qa('[data-mgt]', box).forEach(function (b) { b.onclick = function () { if (b.dataset.mgt === mgTopic()) return; mgSet(b.dataset.mgt); A.render(); }; });
      var ys = q('.mg-y', box); if (ys) ys.onchange = function () { F.mgy = Number(ys.value); show(); };
      var fb = q('[data-mgfull]', box), paint = function () { fb.innerHTML = mgIc(big() ? MG_EXIT : MG_FULL) + '<span>' + (big() ? 'تصغير' : 'ملء الشاشة') + '</span>'; fit(); };
      fb.onclick = function () {
        if (document.fullscreenElement) { document.exitFullscreen(); return; } if (box.classList.contains('big')) { box.classList.remove('big'); paint(); return; }
        var fl = function () { box.classList.add('big'); paint(); }; if (box.requestFullscreen) box.requestFullscreen().catch(fl); else fl();
      };
      box.addEventListener('fullscreenchange', paint);
      q('[data-mgsave]', box).onclick = function () { var b = this; if (!window.__rkX) return; busy(b, true); execSave(mgModel(), window.__rkX).then(function (kb) { busy(b, false); toast('حُفظ الملف (' + (kb / 1024).toFixed(1) + ' م.ب)'); }, function (e) { busy(b, false); toast('تعذّر حفظ الملف: ' + e.message, true); }); };
      window.addEventListener('resize', fit); fit(); show();
    }
    // ملف واحد مستقل: الصفحة وبرامجها وخطوطها وصورها، ومعها أرقام اللحظة
    function execFile(id, X) {
      var base = MG_URL + id + '/', txt = function (u) { return fetch(u).then(function (r) { if (!r.ok) throw new Error(u); return r.text(); }); };
      var dat = function (u) { return fetch(u).then(function (r) { if (!r.ok) throw new Error(u); return r.blob(); }).then(function (b) { return new Promise(function (ok, no) { var f = new FileReader(); f.onload = function () { ok(f.result); }; f.onerror = no; f.readAsDataURL(b); }); }); };
      return Promise.all([txt(base + 'index.html'), txt(MG_URL + 'files.json')]).then(function (a) {
        var h = a[0], list = ['../logo.png'].concat(JSON.parse(a[1])[id] || []), fonts = uniq((h.match(/url\(([^)]+\.woff2)\)/g) || []).map(function (x) { return x.slice(4, -1); })), js = (h.match(/<script src="([^"]+)"><\/script>/g) || []).map(function (x) { return x.slice(13, -11); });
        return Promise.all([Promise.all(list.map(function (u) { return dat(base + u); })), Promise.all(fonts.map(function (u) { return dat(base + u); })), Promise.all(js.map(function (u) { return txt(base + u); }))]).then(function (d) {
          var fm = {}, safe = function (o) { return JSON.stringify(o).replace(/</g, '\\u003c'); }; list.forEach(function (u, i) { fm[u] = d[0][i]; });
          fonts.forEach(function (u, i) { h = h.split('url(' + u + ')').join('url(' + d[1][i] + ')'); });
          js.forEach(function (u, i) { h = h.split('<script src="' + u + '"><\/script>').join('<script>' + d[2][i].replace(/<\/script/gi, '<\\/script') + '<\/script>'); });
          var i0 = h.indexOf('<script>'); return h.slice(0, i0) + '<script>window.__F=' + safe(fm) + ';window.__RKX=' + safe(X) + '<\/script>' + h.slice(i0);
        });
      });
    }
    function execSave(id, X) {
      return execFile(id, X).then(function (h) {
        var nm = (X.k === 'inc' ? 'قوائم الدخل ' : '') + XMOD.concat(IMOD).filter(function (x) { return x[0] === id; })[0][1], b = new Blob([h], { type: 'text/html;charset=utf-8' }), a = document.createElement('a');
        a.href = URL.createObjectURL(b); a.download = ('راكان ' + X.y + ' ' + nm).replace(/\s+/g, '_') + '.html'; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 2000); return Math.round(b.size / 1024);
      });
    }
    A.VIEWS.exec = {
      // بيانات أحدث والنموذج معروض: شريط «وصلت بيانات أحدث» بدل قطع العرض، أو تحديث فوري إن كان التحديث التلقائي مفعّلاً
      load: function (quiet) { var had = !!F.D; return A.VIEWS.reports.load(quiet).then(function (ch) { if (ch && had && quiet && F.sub === 'exec' && q('#mgx')) { if (autoRep() && !document.fullscreenElement) return true; newDataBar(); return false; } return ch; }); },
      html: function () {
        F.sub = 'exec'; F.cur = null;
        if (!F.D) { var h = A.VIEWS.reports.html(); F.sub = 'exec'; return h; }
        if (!hasData()) { var h2 = A.VIEWS.reports.html(); F.sub = 'exec'; return h2; }
        return execHTML();
      },
      bind: function (m) { if (q('#mgx', m)) bindExec(m); else { var r = q('[data-frefresh]', m); if (r) r.onclick = function () { busy(r, true); load(true).then(function () { A.render(); }, function (e) { busy(r, false); toast(e.message, true); }); }; } }
    };
