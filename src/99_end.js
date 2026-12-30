    // عند الخروج: تُنسى البيانات من الذاكرة ويُنسى المفتاح؛ النسخة المشفّرة تبقى على الجهاز لفتح فوري عند الدخول التالي
    A.paintSync = paintSync; A.navSnap = navSnap; A.navApply = navApply;
    A.openSec = function () { F.setTab = 'sec'; F.sec = null; A.go('settings'); };
    A.onLogout(function () { F.sec = null; F.setTab = null; var pk = Object.keys((F.pks && F.pks.list) || {}); F.packs = {}; F.pks = null; F.rows = null; F.D = null; F.Dby = null; F.Dcache = null; F.br = undefined; F.rev = 0; F.meta = null; F.cur = null; F.edit = null; F.dirtyKeys = null; F.dirty = false; F.snap = null; F.reconCfg = null; ckForget(); return Promise.resolve(); });
    try { st.finParams = JSON.parse(localStorage.getItem('rk.finParams') || '{}'); } catch (e) { st.finParams = {}; }

    janWrap();
    // للاختبارات: الوصول للمحرّك
    window.__rkfin = { withJan: withJan, janData: janData, evData: evData, F: F, R: R, call: call, evExtSave: evExtSave, collExclSave: collExclSave, collRecon: collRecon, exportXLSX: exportXLSX, openDrill: openDrill, cfItems: cfItems, cfSummary: cfSummary, cfIndirect: cfIndirect, cashIds: cashIds, cfClass: cfClass, zData: zData, boxRecon: boxRecon, evData: evData, evExt: evExt, evalSettingsHTML: evalSettingsHTML, payItems: payItems, repsSettingsHTML: repsSettingsHTML, parseCatText: parseCatText, custTreeAccs: custTreeAccs, iclTree: iclTree, resetCache: resetCache, cgOf: cgOf, runCustom: runCustom, runPair: runPair, runFree: runFree, applyView: applyView, CATS: CATS, repCat: repCat, repCollections: repCollections, SRC: SRC, normAr: normAr, build: rebuild, buildOne: build, useBr: useBr, setBr: setBr, withBr: withBr, branches: branches, recvIds: recvIds, runCur: runCur, balance: balance, salesStats: salesStats, evalFormula: evalFormula, tryFormula: tryFormula, evalList: evalList,
      stockTotals: stockTotals, collections: collections, collSplit: collSplit, termsToF: termsToF, fToTerms: fToTerms, itemText: function (x) { return itemText(x); }, fltOptions: function (d) { return fltOptions(d); }, dailyData: function () { return dailyData(); }, cards: cards, dailyDef: dailyDef, T: T, evalList: evalList, costAt: costAt, hasPrevYear: hasPrevYear, repKeys: repKeys, prevRange: prevRange, stockAt: stockAt, itemName: itemName, balance: balance };
  };
})();
