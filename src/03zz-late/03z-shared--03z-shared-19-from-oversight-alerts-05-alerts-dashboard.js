function alRuleDays(k){ var d = +cfgGet(k) || 0; return d > 0 ? d : 0; }

function alRuleList(rule){
  var d = alRuleDays(rule[1]); if (!d) return [];
  return svListSites().filter(function(x){ try { return rule[3](x, STATE.recs[x.id], d); } catch (e){ return false; } });
}

function alAll(){
  var mk = PV.AL_RULES.map(function(r){ return alRuleDays(r[1]); }).join(','); if (DB.memo && DB.memo.al && DB.memo.al.k === mk) return DB.memo.al.v;
  var v = PV.AL_RULES.map(function(rule){ var d = alRuleDays(rule[1]); return { k:rule[0], cfg:rule[1], label:t(rule[2]) + ' ' + nm(d) + ' ' + t('يوم'), days:d, sites:d ? alRuleList(rule) : [], off:!d }; });
  if (DB.memo) DB.memo.al = { k:mk, v:v }; return v; }

function alCard(){

  var A = alAll().filter(function(a){ return !(CUR === 'mfu' && a.k === 'al_permit'); }), tot = A.reduce(function(a, b){ return a + b.sites.length; }, 0);
  return card('' + t('تنبيهات القواعد') + ' \u2014 ' + nm(tot),
    (may('settings') ? '<p class="hint" style="margin:0 0 6px">' + esc(t('تُضبَط أيامُها من ثوابت النظام')) + '</p>' : '') + '<div class="mfu-kpis">' + A.map(function(a){ return '<div class="mfu-kpi"' + (a.off ? '' : ' data-svlist="' + a.k + '" role="button" tabindex="0" style="cursor:pointer" title="' + esc(t('اضغط للقائمة والتصدير')) + '"') + '><div class="mfu-kpi-l">' + esc(a.label) + (a.off ? '' : ' \u203A') + '</div><div class="mfu-kpi-v"' + (a.sites.length ? ' style="color:#C0392B"' : '') + '>' + (a.off ? '<span class="hint">' + esc(t('معطَّلة')) + '</span>' : nm(a.sites.length)) + '</div></div>'; }).join('') + '</div>');
}

function svListSites(){
  var all = STATE.sites || []; if (CUR !== 'mfu' || !(MFU.flt.z || MFU.flt.t)) return all;
  return all.filter(function(x){ var tx = taxOf(x); return (!MFU.flt.z || tx.g === MFU.flt.z) && (!MFU.flt.t || tx.t === MFU.flt.t); });
}

function svListRows(key){
  var mk = key + '|' + CUR + '|' + (MFU.flt.z || '') + '|' + (MFU.flt.t || '') + (/^al_/.test(key) ? '|' + PV.AL_RULES.map(function(r){ return alRuleDays(r[1]); }).join(',') : ''), LM = DB.memo ? DB.memo.lists : null;
  if (LM && LM[mk]) return LM[mk].slice();
  var res = svListRows0(key); if (LM) LM[mk] = res;
  return res.slice();
}

function svListCount(key){
  if (!SV_LISTS[key]) return svListRows(key).length;
  var LM = DB.memo ? DB.memo.lists : null, mk = '#' + key + '|' + CUR + '|' + (MFU.flt.z || '') + '|' + (MFU.flt.t || '');
  if (LM && LM[mk] != null) return LM[mk];
  var f = SV_LISTS[key][1], n = 0; svListSites().forEach(function(x){ if (f(x, STATE.recs[x.id])) n++; });
  if (LM) LM[mk] = n; return n;
}

function svObKey(key){ var m = /^(obok|obbad)\|(.+)$/.exec(String(key || '')); return m ? { bad:m[1] === 'obbad', ty:m[2] } : null; }

function svListRows0(key){
  if (MFU.lists[key]) return MFU.lists[key].rows();
  var OK = svObKey(key);
  if (OK) return svListRows0(OK.bad ? 'chal' : 'clean').filter(function(row){ var x = siteFind(row[0]); return x && taxOf(x).t === OK.ty; });
  var L = SV_LISTS[key] || svDynList(key);
  if (!L && /^al_/.test(key)){ var rule = PV.AL_RULES.filter(function(r){ return r[0] === key; })[0]; if (!rule) return [];
    var ids = {}; alRuleList(rule).forEach(function(x){ ids[x.id] = 1; }); L = [t(rule[2]) + ' ' + nm(alRuleDays(rule[1])) + ' ' + t('يوم'), function(x){ return !!ids[x.id]; }]; }
  if (!L) return [];
  return svListSites().filter(function(x){ return L[1](x, STATE.recs[x.id]); }).map(function(x){
    var r = STATE.recs[x.id], c = taxOf(x);
    return [x.id, String(x.name || ''), t(c.g), t(c.t), String(x.co || ''), r && r.at ? dayKey(+r.at) : '', r ? (r.by || '') : '',
            key === 'badphoto' ? photosOf(x.id).filter(function(e){ return photoQualityFlags(e[1].q).length; }).map(function(e){ return (e[1].kind || '') + ': ' + photoQualityFlags(e[1].q).map(function(f){ return t(f); }).join('/'); }).join('، ') :
            (key === 'campins' || key === 'corins') ? (mfuInstalled(x) ? t('مُركّب') : t((STATE.inss[x.id] || {}).status || 'لم يبدأ')) :
            key === 'obs' ? (mfuObsMap()[x.id] || []).join('، ') :
            key === 'nophoto' ? t(svPhotoState(x, r)) : svStateText(r)];
  });
}

function svListHead(key){ if (MFU.lists[key]) return MFU.lists[key].head; return ['النقطة', 'الاسم', 'القطاع', 'النوع', 'الشركة', 'آخر زيارة', 'بواسطة', key === 'nophoto' || key === 'al_nophoto' || key === 'badphoto' ? 'الصور' : (key === 'campins' || key === 'corins') ? 'التركيب' : key === 'obs' ? 'المعوّقات' : 'الحالة — سبب عدم المسح أو التحديات']; }

function svListTitle(key){ if (MFU.lists[key]) return t(MFU.lists[key].title); var OK = svObKey(key); if (OK) return t((PV.TAX_DEF[OK.ty] || { l:OK.ty }).l) + ' \u2014 ' + t(OK.bad ? 'بعوائق' : 'بدون عوائق'); if (SV_LISTS[key]) return t(SV_LISTS[key][0]); var DL = svDynList(key); if (DL) return t(DL[0]); var rule = PV.AL_RULES.filter(function(r){ return r[0] === key; })[0]; return rule ? t(rule[2]) + ' ' + nm(alRuleDays(rule[1])) + ' ' + t('يوم') : key; }

function svListPop(){
  if (SV_POP && PV.DSL && PV.DSL[SV_POP] && typeof dsListReg === 'function') dsListReg(SV_POP);
  if (!SV_POP || !(SV_LISTS[SV_POP] || svDynList(SV_POP) || MFU.lists[SV_POP] || svObKey(SV_POP) || /^al_/.test(SV_POP))) return '';
  var rowsAll = svListRows(SV_POP), head = svListHead(SV_POP), dcz = svDashCols(head);
  var zonesAll = []; if (dcz.zone > -1){ var zm = {}; rowsAll.forEach(function(r){ zm[String(r[dcz.zone] || '')] = 1; }); zonesAll = Object.keys(zm).filter(Boolean); }
  var rows = svPopFilter(rowsAll, head);
  var shown = rows.slice(0, PV.SV_SHOW);
  var dc0 = svDashCols(head), canDash = dc0.zone > -1 || dc0.type > -1 || dc0.comp > -1;
  var asDash = canDash && SV_VIEW !== 'list';
  var PCN = {}, PP = STATE.photos || {}; Object.keys(PP).forEach(function(k){ var x = PP[k]; if (x && !x.del && x.site && !/^ins|^dis/.test(String(x.kind || ''))) PCN[x.site] = (PCN[x.site] || 0) + 1; });
  return '<div class="svpop-veil" data-svpopclose="1" style="position:fixed;inset:0;background:rgba(0,0,0,.5);z-index:2000"></div>'
    + '<div class="svpop" role="dialog" aria-modal="true" data-keepscroll="svpop:' + esc(SV_POP) + '" style="position:fixed;z-index:2001;inset:6vh 4vw auto 4vw;max-height:86vh;overflow:auto;background:var(--surface);color:var(--ink);border:1px solid var(--line);border-radius:14px;padding:14px;box-shadow:0 10px 40px rgba(0,0,0,.35)">'
    + '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap"><h3 style="margin:0">' + (SV_SUB ? svSubTitle(rows) : esc(svListTitle(SV_POP)) + ' \u2014 ' + nm(rows.length)) + (SV_ZF && !SV_SUB ? ' <small class="hint" style="margin:0">' + [SV_ZF ? esc(t(SV_ZF)) : '', SV_SUB ? esc(t(svSubLabel())) : ''].filter(Boolean).join(' \u00b7 ') + ' \u00b7 ' + nm(rowsAll.length) + ' ' + esc(t('في الكل')) + '</small>' : '') + '</h3>'
    + '<div class="actions" style="margin:0">' + btn('\u2B07 ' + t('تصدير إكسل — التفاصيل'), 'btn-primary btn-sm', ' data-svpopxls="' + esc(SV_POP) + '"')
      + (canDash ? btn(asDash ? '\u2630 ' + t('القائمة') : '' + t('اللوحة'), 'btn-quiet btn-sm', ' data-svview="' + (asDash ? 'list' : 'dash') + '"') : '')
      + (canDash && asDash ? btn('' + t('طباعة اللوحة'), 'btn-quiet btn-sm', ' data-svprint="1"') : '')
      + btn('\u2715 ' + t('إغلاق'), 'btn-quiet btn-sm', ' data-svpopclose="1"') + '</div></div>'
    + (PV.SV_STACK.length ? '<div class="actions" style="margin:8px 0 0">' + btn('\u2192 ' + t('رجوع'), 'btn-secondary', ' data-svback="1" title="' + esc(t('للشاشة السابقة')) + '"') + '</div>' : '')
    + (zonesAll.length > 1 ? '<div class="chips" style="margin:8px 0 0">' + [['', 'كل القطاعات']].concat(zonesAll.map(function(z){ return [z, z]; })).map(function(z){ return '<button type="button" class="chip' + (SV_ZF === z[0] ? ' on' : '') + '" data-svzf="' + esc(z[0]) + '">' + esc(t(z[1])) + '</button>'; }).join('') + '</div>' : '')
    + (MFU.lists[SV_POP] && typeof MFU.lists[SV_POP].note === 'function' ? MFU.lists[SV_POP].note() : '')
    + (SV_POP === 'nophoto' ? '<p class="hint" style="margin:6px 0">' + esc(t('وجِّه الشباب لهذه النقاط لإضافة الصور من «تعديل المسح» — «التُقطت ولم تُرفع» تعني أن الصور على جهاز صاحب الزيارة: يفتح التطبيق على الشبكة.')) + '</p>' : '')

    + (asDash && rows.length ? svDashHtml(SV_POP, rows, head) + svPeopleHtml(rows, head) : '')
    + (!asDash && rows.length ? table(head.map(function(h){ return h; }).concat([t('الصور')]), shown.map(function(r){ var sx = siteFind(r[0]), pn = PCN[r[0]] || ((STATE.recs[r[0]] || {}).photos || []).length;

        var lateD = svLateDays(r, head);
        return [ sx ? siteIdHtml(sx) : '<span class="num">' + esc(r[0]) + '</span>' ].concat(r.slice(1).map(function(c, ci){ if (lateD && ci + 1 === svDashCols(head).date) return '<span class="ds-late">' + esc(c) + ' \u00b7 ' + nm(lateD) + ' ' + esc(t('يوم')) + '</span>'; return ci === 0 && sx && c ? '<span data-fly="' + esc(sx.id) + '" role="link" style="cursor:pointer">' + esc(c) + '</span>' : esc(c || '\u2014'); }))
          .concat([pn ? '<button type="button" class="btn btn-secondary btn-sm" data-svphotos="' + esc(r[0]) + '">\u{1F4F7} ' + nm(pn) + '</button>' : '<span class="hint" style="margin:0">' + esc(t('لا صور')) + '</span>']); }))
                   + (rows.length > shown.length ? '<div class="actions" style="justify-content:center;margin:10px 0">' + btn('\u2193 ' + t('عرض المزيد') + ' (' + nm(Math.min(80, rows.length - shown.length)) + ' ' + t('من') + ' ' + nm(rows.length - shown.length) + ')', 'btn-secondary btn-sm', ' data-svmore="1"') + '</div><p class="hint" style="text-align:center">' + esc(t('والكل في ملف الإكسل')) + '</p>' : '')
                   : (asDash ? '' : '<p class="hint">' + esc(t('لا نقاط')) + '</p>'))
    + '</div>'
    + (PV.SV_PHO ? svPhoPanel(PV.SV_PHO) : '');
}

PV.SV_LATE_D = 7;
function svLateDays(r, head){
  var dc = svDashCols(head); if (dc.date < 0) return 0;
  var d = String(r[dc.date] || ''); if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return 0;
  if (typeof insDone === 'function' && insDone(r[0])) return 0;
  var age = Math.floor((Date.now() - Date.parse(d + 'T12:00:00')) / 86400000);
  return age > PV.SV_LATE_D ? age : 0;
}
function svPeopleHtml(rows, head){
  var dc = svDashCols(head); if (dc.by < 0) return '';
  var m = {}, late = 0; rows.forEach(function(r){ var w = String(r[dc.by] || '').trim() || t('غير مسند'); m[w] = (m[w] || 0) + 1; if (svLateDays(r, head)) late++; });
  var k = Object.keys(m).sort(function(a, b){ return m[b] - m[a]; }); if (!k.length) return '';
  var mx = m[k[0]];
  return '<div class="ds-people"><div class="ds-ph"><b>' + esc(t('حسب الشخص')) + '</b>' + (late ? ' <span class="ds-late">' + esc(t('متوقّفة أكثر من ٧ أيام')) + ' ' + nm(late) + '</span>' : '') + '</div>'
    + k.slice(0, 12).map(function(w, i){ return '<div class="ds-prow"><span class="ds-pn">' + esc(dispName(w)) + '</span><span class="ds-pbar"><i style="width:' + Math.max(4, Math.round(m[w] / mx * 100)) + '%;animation-delay:' + (i * 40) + 'ms"></i></span><b class="num">' + nm(m[w]) + '</b></div>'; }).join('')
    + (k.length > 12 ? '<div class="hint" style="margin:4px 0 0">' + esc(t('وغيرهم')) + ' ' + nm(k.length - 12) + '</div>' : '') + '</div>';
}
function svDashCols(head){
  var H = (head || []).map(function(h){ return String(h || ''); }), f = function(rx){ for (var i = 0; i < H.length; i++) if (rx.test(H[i])) return i; return -1; };
  var st = H.length - 1; if (/^الصور$|^التركيب$/.test(H[st] || '')) st = -1;
  var sn = st > -1 ? H[st] : ''; if (/^الحالة/.test(sn)) sn = 'الحالة والتحديات';
  return { zone:f(/القطاع/), type:f(/^النوع/), comp:f(/الشركة/), date:f(/آخر زيارة|التاريخ|تاريخ|آخر/), by:f(/بواسطة|المنفّذ|المنفذ|الفني|الفريق/), state:st, stateName:sn };
}

function svBaseOf(key){
  var all = STATE.sites || [];
  if (typeof MFU !== 'undefined' && MFU.lists[key] && MFU.lists[key].base) return MFU.lists[key].base();    if (/^(sv|rem)$/.test(key)) return { n:all.length, name:'كل النقاط', zones:svZoneTot(all) };
  var vis = all.filter(function(x){ return svVisited(STATE.recs[x.id]); }); return { n:vis.length, name:'المزار', zones:svZoneTot(vis) };
}

function svZoneTot(L){ var m = {}; L.forEach(function(x){ m[x.zone] = (m[x.zone] || 0) + 1; }); return m; }

function svDashHtml(key, rows, head){
  var ck = key + '|' + rows.length + '|' + (typeof STAT_VER !== 'undefined' ? STAT_VER : 0) + '|' + (typeof SV_ZF !== 'undefined' ? SV_ZF : '') + '|' + (typeof SV_SUB !== 'undefined' ? SV_SUB : '') + '|' + LANG;
  if (svDashHtml.ck === ck && svDashHtml.html) return svDashHtml.html;
  var html = svDashHtml0(key, rows, head); svDashHtml.ck = ck; svDashHtml.html = html; return html;
}

function svPrimWhy(rec){
  if (!rec || !svDone(rec)) return -1; var cc = chalCats(rec); if (!cc.length) return -1;
  for (var q = 0; q < PV.SV_WHY_ORDER.length; q++){ var w = PV.SV_WHY[PV.SV_WHY_ORDER[q]]; if (w.ks.some(function(k){ return cc.indexOf(k) > -1; })) return PV.SV_WHY_ORDER[q]; }
  return 5;
}

function svStOf(id){
  if (typeof insDone === 'function' && insDone(id)) return 'ins';
  if (typeof taskKindOf === 'function' && taskKindOf(id, 'install')) return 'sched';

  var gx = (typeof capInScope === 'function' && capInScope(id)) || (typeof tafInScope === 'function' && tafInScope(id)) ? siteFind(id) : null, gl = gx ? lifeOf(gx) : '';
  if (gl === 'camwait' || gl === 'camback' || gl === 'minwait' || gl === 'minback') return gl;
  var r = STATE.recs[id]; if (!r || !svVisited(r)) return 'todo'; if (!svDone(r)) return 'again';
  var pw = svPrimWhy(r); if (pw < 0) return 'ready'; return pw === 3 ? 'coord' : 'prep';
}

function svRing(p, size, color, label){
  var deg = Math.max(0, Math.min(100, p)), inner = Math.round(size * 0.76);
  return '<div style="width:' + size + 'px;height:' + size + 'px;border-radius:50%;background:conic-gradient(' + color + ' 0 ' + deg + '%,var(--line) 0);display:flex;align-items:center;justify-content:center;flex:0 0 auto">'
    + '<i style="width:' + inner + 'px;height:' + inner + 'px;border-radius:50%;background:var(--surface,#141B2A);display:flex;align-items:center;justify-content:center;font-style:normal;font-weight:800;font-size:' + Math.round(size / 4.6) + 'px">' + label + '</i></div>';
}

function svSubPass(id){
  if (!SV_SUB) return true; var p = SV_SUB.split(':');
  if (p[0] === 'st') return svStOf(id) === p[1];
  if (p[0] === 'why') return svStOf(id) !== 'ins' && svPrimWhy(STATE.recs[id]) === +p[1];
  var x = siteFind(id);
  if (p[0] === 'type') return !!x && taxOf(x).t === p[1];
  if (p[0] === 'neww') return mtGrpOf(id) === p[1] && mtNewWeek(id);
  if (p[0] === 'life') return !!x && lifeOf(x) === p[1];
  if (p[0] === 'co') return !!x && x.co === SV_SUB.slice(3);
  if (p[0] === 'cob'){ if (!x || x.type !== 'مجمع' || !x.co) return false; var cb = mtCoStats().filter(function(o){ return o.co === x.co; })[0]; return !!cb && cb.b === p[1]; }
  if (p[0] === 'grp') return p[1] === 'all' ? /^(prep|coord)$/.test(svStOf(id)) : mtGrpOf(id) === p[1];
  if (p[0] === 'day'){ var dk = p[1], kd = p[2] || ''; return (STATE.steps || []).some(function(st){ return mtStepSite(st) === id && dayKey(+st.at || 0) === dk && (!kd || st.kind === kd); }); }
  if (p[0] === 'ct') return svCtOf(x) === p[1];
  return true;
}

function svCtOf(x){
  if (!x || x.type !== 'مجمع' || x.zone !== 'التلال') return '';
  if (siteTard(x)) return 'tard';

  var cs = ctypeSrc(x); return cs && cs.field && (cs.v === 'عادي' || cs.v === 'ترددي') ? 'norm' : 'none';
}
PV.SV_CT = [{ k:'tard', n:'مجمعات ترددي', e:'\u{1F6A7}', c:'#F59E0B' }, { k:'norm', n:'مجمعات عادي', e:'\u{1F3D8}', c:'#22C55E' }, { k:'none', n:'لم يُحدَّد نوعها بعد', e:'\u2754', c:'#94A3B8' }];
function svCtSec(rows){
  var cc = { tard:0, norm:0, none:0 }, gates = 0;
  rows.forEach(function(r){ var x = siteFind(r[0]), k = svCtOf(x); if (!k) return; cc[k]++; if (k === 'tard') gates += siteTbar(x); });
  if (!(cc.tard + cc.norm + cc.none)) return '';
  var tile = 'background:var(--surface-2);border-radius:14px;padding:12px';
  return '<div class="hint" style="margin:4px 0 6px;font-size:14px">' + esc(t('نوع المجمع — التلال')) + '</div>'
    + '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:12px">'
    + PV.SV_CT.map(function(o){
        return '<div role="button" tabindex="0" data-svsub="ct:' + o.k + '" title="' + esc(t('اضغط للتفاصيل والإكسل')) + '" style="' + tile + ';text-align:center;padding:10px 6px;cursor:pointer;border-top:4px solid ' + o.c + '">'
          + '<div style="font-size:24px">' + o.e + '</div><div class="num" style="font-size:22px;font-weight:800">' + nm(cc[o.k]) + '</div><div style="font-size:13px">' + esc(t(o.n)) + ' \u203A</div>'
          + (o.k === 'tard' ? '<div class="hint" style="margin:2px 0 0;font-size:12px">' + esc(t('بوابات التوجيه')) + ' <b class="num">' + nm(gates) + '</b></div>' : '')
          + (o.k === 'none' ? '<div class="hint" style="margin:2px 0 0;font-size:12px">' + esc(t('تُحدَّد في زيارة المسح')) + '</div>' : '') + '</div>';
      }).join('') + '</div>';
}
function svCtGates(rows){
  var L = rows.map(function(r){ var x = siteFind(r[0]); return x && svCtOf(x) === 'tard' ? { x:x, n:siteTbar(x), ts:ctSrc((STATE.recs || {})[x.id], 'tbar') } : null; }).filter(Boolean)
    .sort(function(a, b){ return (b.n - a.n) || String(a.x.id).localeCompare(String(b.x.id)); });
  if (!L.length) return '';
  var tot = L.reduce(function(a, o){ return a + o.n; }, 0), withN = L.filter(function(o){ return o.n > 0; }).length;
  return '<div style="background:var(--surface-2);border-radius:14px;padding:12px;margin:0 0 12px">'
    + '<div style="font-weight:800;font-size:16px;margin:0 0 8px">' + esc(t('مجموع بوابات التوجيه')) + ': <span class="num">' + nm(tot) + '</span> ' + esc(t('في')) + ' ' + nm(withN) + ' ' + esc(t('مجمع'))
    + (L.length - withN ? ' \u00b7 <span style="color:#EF4444">' + nm(L.length - withN) + ' ' + esc(t('بلا عدد بعد')) + '</span>' : '') + '</div>'
    + table(['المجمع', 'الشركة', 'عدد بوابات التوجيه', 'سجّلها'], L.slice(0, 400).map(function(o){
        return [siteIdHtml(o.x) + (o.x.name && o.x.name !== o.x.id ? '<div class="hint" style="margin:0">' + esc(o.x.name) + '</div>' : ''), esc(dispName(o.x.co || '\u2014')),
          o.n > 0 ? '<b class="num" style="font-size:16px">' + nm(o.n) + '</b>' : '<span class="hint" style="margin:0;color:#EF4444">' + esc(t('بلا عدد بعد')) + '</span>',
          esc(dispName((o.ts && o.ts.field && o.ts.by) || '\u2014'))]; }))
    + '</div>';
}

function svSubLabel(){ if (!SV_SUB) return ''; var p = SV_SUB.split(':');
  if (p[0] === 'st'){ var o = PV.SV_ST.filter(function(x){ return x.k === p[1]; })[0]; return o ? o.n : ''; }
  if (p[0] === 'neww') return 'تحتاج تنسيق مع الجهة المالكة — جديدة هذا الأسبوع';
  if (p[0] === 'life') return p[1] === 'minwait' ? tafWaitLbl() : ((LIFE[p[1]] || {}).n || p[1]);
  if (p[0] === 'type') return (PV.TAX_DEF[p[1]] || { l:p[1] }).l; if (p[0] === 'co') return SV_SUB.slice(3);
  if (p[0] === 'ct'){ var ct = PV.SV_CT.filter(function(o){ return o.k === p[1]; })[0]; return ct ? ct.n : ''; }
  if (p[0] === 'cob'){ var b = PV.MT_COB.filter(function(x){ return x.k === p[1]; })[0]; return b ? t('شركات') + ' — ' + t(b.n) : ''; }
  if (p[0] === 'grp'){ if (p[1] === 'all') return t('عليها تحدي'); var g = PV.MT_GRP.filter(function(x){ return x.k === p[1]; })[0]; return g ? g.n : ''; }
  if (p[0] === 'day'){ var dd = new Date(p[1] + 'T12:00:00'), WDN = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت']; return t(WDN[dd.getDay()]) + ' ' + nm(dd.getDate()) + '/' + nm(dd.getMonth() + 1) + (p[2] ? ' \u00b7 ' + t(({ visit:'زيارة', ins:'تركيب', dis:'فك' })[p[2]] || p[2]) : ''); }
  var w = PV.SV_WHY[+p[1]]; return w ? w.n : ''; }

function svSubUnit(){ return /^(co|cob|ct):/.test(SV_SUB) ? 'مجمع' : 'نقطة'; }

function svSubTitle(rows){
  var p = SV_SUB.split(':'), n = rows.length, lab = svSubLabel(), extra = '';
  if (p[0] === 'cob'){ lab = PV.SV_COB_T[p[1]] || lab; var nc = mtCoStats().filter(function(o){ return o.b === p[1]; }).length; extra = ' ' + esc(t('في')) + ' ' + nm(nc) + ' ' + esc(t('شركة')); }
  if (p[0] === 'co') lab = t('مجمعات') + ' ' + SV_SUB.slice(3);
  if (p[0] === 'day') lab = t('شغل') + ' ' + lab;
  return esc(t(lab)) + ' \u2014 ' + nm(n) + ' ' + esc(t(svSubUnit())) + extra + (SV_ZF ? ' <small class="hint" style="margin:0">' + esc(t(SV_ZF)) + '</small>' : '');
}

function svPopFilter(rowsAll, head){
  var dcz = svDashCols(head);
  return rowsAll.filter(function(r){ return (!SV_ZF || dcz.zone < 0 || String(r[dcz.zone] || '') === SV_ZF) && svSubPass(r[0]); });
}

function svDashHtml0(key, rows, head){
  var C = svDashCols(head || svListHead(key)), n = rows.length, base = svBaseOf(key), sub = !!SV_SUB;
  var tile = 'background:var(--surface-2);border-radius:14px;padding:12px';
  var stc = {}, wc = {}, multi = 0;
  rows.forEach(function(r){ var k = svStOf(r[0]); stc[k] = (stc[k] || 0) + 1;
    if (k === 'prep' || k === 'coord'){ var rec = STATE.recs[r[0]], pw = svPrimWhy(rec); if (pw > -1 && pw !== 3){ wc[pw] = (wc[pw] || 0) + 1; var cc = chalCats(rec), kinds = PV.SV_WHY.filter(function(w){ return w.ks.some(function(x){ return cc.indexOf(x) > -1; }); }).length; if (kinds > 1) multi++; } } });

  var prog = /^(sv|srv|insd|hand|disd)$/.test(key), pct = Math.round(n / Math.max(1, base.n) * 100);
  var ringC = prog ? (pct >= 90 ? '#22C55E' : pct >= 50 ? '#F59E0B' : '#EF4444') : 'var(--acc,#2E86DE)';
  var hero = sub
    ? '<div style="' + tile + ';margin:10px 0;display:flex;align-items:center;gap:12px"><span style="font-size:30px">' + ((PV.SV_ST.filter(function(o){ return 'st:' + o.k === SV_SUB; })[0] || {}).e || (PV.SV_CT.filter(function(o){ return 'ct:' + o.k === SV_SUB; })[0] || {}).e || (PV.SV_WHY[+String(SV_SUB).split(':')[1]] || {}).e || '\u25CF') + '</span><div><div class="num" style="font-size:30px;font-weight:800;line-height:1.1">' + nm(n) + '</div><div style="font-size:15px">' + esc(t(svSubUnit())) + ' \u2014 ' + esc(t(/^cob:/.test(SV_SUB) ? (PV.SV_COB_T[SV_SUB.slice(4)] || svSubLabel()) : /^co:/.test(SV_SUB) ? t('مجمعات') + ' ' + SV_SUB.slice(3) : svSubLabel())) + '</div></div></div>'
    : '<div style="display:flex;align-items:center;gap:16px;' + tile + ';margin:10px 0">' + svRing(pct, 108, ringC, nm(pct) + '\u066A') + '<div><div class="num" style="font-size:34px;font-weight:800;line-height:1.1">' + nm(n) + '</div><div class="hint" style="margin:2px 0 0;font-size:14px">' + esc(t('نقطة')) + ' \u00b7 ' + esc(t('من')) + ' ' + nm(base.n) + '</div></div></div>';

  var sts = PV.SV_ST.filter(function(o){ return stc[o.k]; });
  var stSec = sts.length > 1 ? '<div class="hint" style="margin:4px 0 6px;font-size:14px">' + esc(t('حالها الآن')) + '</div>'
    + '<div style="display:flex;height:22px;border-radius:12px;overflow:hidden;margin:4px 0 10px">' + sts.map(function(o){ return '<i title="' + esc(t(o.n)) + '" style="display:block;width:' + (stc[o.k] / n * 100).toFixed(2) + '%;background:' + o.c + '"></i>'; }).join('') + '</div>'
    + '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px;margin-bottom:12px">' + sts.map(function(o){
        return '<div role="button" tabindex="0" data-svsub="st:' + o.k + '" title="' + esc(t('اضغط للتفاصيل والإكسل')) + '" style="' + tile + ';display:flex;align-items:center;gap:10px;cursor:pointer"><span style="width:14px;height:14px;border-radius:50%;background:' + o.c + ';flex:0 0 auto"></span><div><div class="num" style="font-size:22px;font-weight:800">' + nm(stc[o.k]) + '</div><div style="font-size:13px">' + o.e + ' ' + esc(t(o.n)) + ' \u203A</div>' + (o.k === 'coord' ? '<div class="hint" style="margin:0;font-size:12px">' + esc(t('عائق في الموقع')) + '</div>' : '') + '</div></div>'; }).join('') + '</div>' : '';

  var why = Object.keys(wc).map(Number).sort(function(a, b){ return wc[b] - wc[a]; }), prepN = why.reduce(function(a, wi){ return a + wc[wi]; }, 0);
  var whySec = why.length && !(sub && /^why:/.test(SV_SUB)) ? '<div class="hint" style="margin:4px 0 6px;font-size:14px">' + esc(t('تحتاج تجهيز — ليه؟')) + ' <span class="num">(' + nm(prepN) + ')</span></div><div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:6px">'
    + why.map(function(wi){ var w = PV.SV_WHY[wi]; return '<div role="button" tabindex="0" data-svsub="why:' + wi + '" title="' + esc(t('اضغط للتفاصيل والإكسل')) + '" style="' + tile + ';text-align:center;padding:10px 6px;cursor:pointer"><div style="font-size:24px">' + w.e + '</div><div class="num" style="font-size:18px;font-weight:800;margin-top:2px">' + nm(wc[wi]) + '</div><div style="font-size:12px">' + esc(t(w.n)) + ' \u203A</div></div>'; }).join('') + '</div>'
    + (multi ? '<p class="hint" style="margin:0 0 12px;font-size:12px">' + esc(t('كل نقطةٍ محسوبة مرةً بأهم تحدٍّ فيها — و')) + nm(multi) + ' ' + esc(t('منها فيها تحدٍّ آخر كمان')) + '</p>' : '<div style="margin-bottom:12px"></div>') : '';

  var zc = {}; if (C.zone > -1) rows.forEach(function(r){ var z = String(r[C.zone] || ''); if (z) zc[z] = (zc[z] || 0) + 1; });
  var zks = Object.keys(zc).sort(function(a, b){ return zc[b] - zc[a]; });
  var zoneSec = zks.length > 1 && !SV_ZF ? '<div class="hint" style="margin:4px 0 6px;font-size:14px">' + esc(t('القطاعات')) + '</div><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(96px,1fr));gap:8px;margin-bottom:12px">'
    + zks.map(function(z){ var of = (base.zones || {})[z] || zc[z], zp = Math.round(zc[z] / Math.max(1, of) * 100);
      return '<div role="button" tabindex="0" data-svzf="' + esc(z) + '" style="' + tile + ';text-align:center;cursor:pointer" title="' + esc(t('اضغط لعرض هذا القطاع وحده')) + '">'
        + (sub ? '<div class="num" style="font-size:20px;font-weight:800">' + nm(zc[z]) + '</div>' : '<div style="display:flex;justify-content:center;margin-bottom:6px">' + svRing(zp, 56, prog ? (zp >= 90 ? '#22C55E' : zp >= 50 ? '#F59E0B' : '#EF4444') : 'var(--acc,#2E86DE)', nm(zp) + '\u066A') + '</div>')
        + '<div style="font-size:13px">' + esc(t(z)) + ' \u203A</div>' + (sub ? '' : '<div class="hint num" style="margin:0;font-size:12px">' + nm(zc[z]) + '</div>') + '</div>'; }).join('') + '</div>' : '';

  var ctSec = SV_ZF === 'التلال' && !sub ? svCtSec(rows) : '', gtSec = SV_SUB === 'ct:tard' ? svCtGates(rows) : '';
  return hero + gtSec + stSec + whySec + zoneSec + ctSec
    + '<button type="button" class="btn btn-primary" data-svpopxls="1" style="display:block;width:100%;margin-top:12px">\u2B07 ' + esc(t('نزّل التفاصيل (إكسل)')) + '</button>';
}

function svPhoPanel(id){ var px = siteFind(id);
        return '<div id="svPhoVeil" data-svphoclose="1" style="position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:2002"></div>'
          + '<div id="svPhoBox" class="svpop" role="dialog" aria-modal="true" data-keepscroll="svpho" style="position:fixed;z-index:2003;inset:4vh 3vw auto 3vw;max-height:92vh;overflow:auto;background:var(--surface);color:var(--ink);border:1px solid var(--line);border-radius:14px;padding:14px;box-shadow:0 10px 40px rgba(0,0,0,.45)">'
          + '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><h3 style="margin:0">\u{1F4F7} ' + (px ? siteIdHtml(px) + ' <span class="hint" style="margin:0">' + esc(px.name || '') + '</span>' : esc(id)) + '</h3>'
          + btn('\u2715 ' + t('رجوع للقائمة'), 'btn-quiet btn-sm', ' data-svphoclose="1"') + '</div>'
          + (px && STATE.recs[px.id] ? '<p class="hint" style="margin:6px 0 0">' + esc(svStateText(STATE.recs[px.id])) + '</p>' : '')
          + (photosOf(id).length ? '' : '<p class="hint">' + esc(photosMissingLine(id, STATE.recs[id])) + '</p>') + photoGalleryHtml(id) + '</div>'; }

function mfuFltLabel(){ return [MFU.flt.z || '', MFU.flt.t || ''].filter(Boolean).join(' \u00b7 '); }
