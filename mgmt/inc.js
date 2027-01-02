/* نسخة الإدارة، موضوع قوائم الدخل والعمولات: قراءة أرقام المنظومة وبناء الجمل منها. لا يوجد أي رقم أو اسم وكيل في هذه الملفات. المبالغ بالدينار. */
const X=(()=>{try{return window.__RKX||(parent!==window&&parent.__rkX)||(opener&&opener.__rkX)||null}catch(e){return window.__RKX||null}})();
if(!X||X.k!=='inc'){document.body.innerHTML='<p style="font:700 20px Tahoma;text-align:center;padding:15vh 20px">افتح هذه الصفحة من منظومة التقارير المالية، قسم «نسخة الإدارة».</p>';throw new Error('no data')}
const $=i=>document.getElementById(i),U=n=>(window.__F&&window.__F[n])||n,calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
document.querySelectorAll('[data-src]').forEach(e=>e.src=U(e.dataset.src));
const ab=Math.abs,clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),ease=x=>{x=clamp(x);return 1-(1-x)**3},smooth=x=>{x=clamp(x);return x*x*(3-2*x)},back=x=>{x=clamp(x);const s=1.35;return 1+(s+1)*(x-1)**3+s*(x-1)**2};
const sum=(a,f)=>a.reduce((x,y)=>x+(f?f(y):y),0),last=a=>a[a.length-1],imax=a=>a.indexOf(Math.max(...a)),f1=v=>{const r=(+v).toFixed(1);return r==='-0.0'?'0.0':r.replace('-','\u200e−')};
const f0=v=>{v=Math.round(v||0);return(v<0?'\u200e−':'')+ab(v).toLocaleString('en-US')};
/* مبلغ مختصر: 28.9 مليون، 312 ألف، 540 ديناراً. cu يرجع الرقم والوحدة منفصلين */
const cu=v=>{const a=ab(v);return a>=999500?[(a/1e6).toFixed(1),'مليون']:a>=1000?[Math.round(a/1e3).toLocaleString('en-US'),'ألف']:[String(Math.round(a)),'دينار']},am=v=>cu(v).join(' '),sg=v=>(v<-.5?'\u200e−':'')+am(v);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const cnt=(n,one,two,few,many)=>n===1?one+(/ة$/.test(one)?' واحدة':' واحد'):n===2?two:n>=3&&n<=10||(n%100>=3&&n%100<=10)?n+' '+few:n+' '+(many||one);
const din=n=>n===1?'دينار واحد':n===2?'ديناران':n%100>=3&&n%100<=10?n+' دنانير':n+' ديناراً';
const nice=(v,st)=>{st=st||[1,2,2.5,5,10];if(!(v>0))return 1;const p=10**Math.floor(Math.log10(v));for(const s of st)if(v<=s*p*1.0001)return s*p;return 10*p};
const Y=X.y,MON=['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'],YR=X.full?`سنة ${Y}`:`${Y} حتى ${+X.to.slice(8)} ${MON[+X.to.slice(5,7)-1]}`;
const dt=s=>s?`${s.slice(8,10)}/${s.slice(5,7)}/${s.slice(0,4)}${s.length>10?' الساعة '+s.slice(11,16):''}`:'';
/* أسماء الوكلاء: من ملف المنظومة إن وُجد، وإلا من اسم الحساب بعد حذف الكلمات العامة */
const nmOf=(k,full)=>{const a=X.nm[k];if(a)return a;const t=String(full||k).replace(/\(.*?\)/g,' ').replace(/(^|\s)(وكيل|موزع|حساب|شركة|فرع)(?=\s)/g,' ').replace(/\s+/g,' ').trim();return[t.length>18?t.slice(0,17)+'…':t,full||'']};
const GN={adv:'الدعاية والإعلان',sal:'الرواتب والمكافآت',dmg:'بضاعة تالفة وعينات',dep:'الإهلاك',car:'النقل والوقود والسيارات',rent:'الإيجارات',bad:'ديون مشكوك في تحصيلها',oth:'مصروفات مالية وإدارية',mnt:'الصيانة والمستلزمات'};
const GW={adv:'حملات ومواد لترويج البضاعة.',sal:'مرتبات وعمل إضافي وبدلات ومكافآت.',dmg:'بضاعة دفعنا ثمنها ولم نبعها: تلفت أو وُزعت عينات.',dep:'نصيب السنة من ثمن السيارات والمعدات التي نستخدمها سنوات.',car:'نقل المشتريات والبضاعة ووقود السيارات.',rent:'إيجار المباني والسكن والمخازن.',bad:'مبلغ وُضع جانباً لديون قد لا تُحصَّل.',oth:'عمولات مصرفية ومنظومات وسفر ورسوم.',mnt:'صيانة ومستلزمات مكتبية وحاسوب.'};
/* عائلات المنتجات من أسماء الأصناف */
const famOf=n=>/بتر/.test(n)?'bitter':/شعير/.test(n)?'malt':/بيانكي|كولاجين/.test(n)?'bienky':/مياه/.test(n)?'water':/لوز|طاقة|فونتانا/.test(n)?'other':/عصير|عنب|برتقال|رمان|ليمون|فراولة|أناناس|اناناس|كوكتيل|مانجو/.test(n)?'juice':'other';
const FN_={bitter:'بتر صودا الندى',juice:'عصائر الندى',bienky:'بيانكي',malt:'شعير الندى',water:'مياه الندى',other:'أصناف أخرى'};
const DC=new Map(),derive=q=>{if(DC.has(q))return DC.get(q);const a=q.ag.map(x=>{const[k,S,D,R,C,cm,ds,ni,nr,bal]=x,N=S-D-R,G=N-C,nm=nmOf(k,(q.nm||{})[k]);return{k,n:nm[0],f:nm[1],x:nm[2],S,D,R,N,C,G,cm,ds,L:G-cm-ds,ni,nr,bal,ms:q.ms[k]||Array(12).fill(0),fm:q.fm[k]||{},v:q.cm.filter(c=>c[3]===k)}});
const t=i=>sum(a,x=>x[i]),d={q,sy:q.sy,me:q.me,a,S:t('S'),D:t('D'),R:t('R'),N:t('N'),C:t('C'),G:t('G'),ds:t('ds'),cm:sum(q.cm,c=>c[2]),ear:q.ear,oi:q.oi,np:q.np};
d.cx=d.cm-t('cm');d.L=d.G-d.cm-d.ds;d.ex=q.ex.map(([k,it])=>({k,n:GN[k]||k,w:GW[k]||'',it,v:sum(it,z=>z[1])})).sort((p,r)=>r.v-p.v);d.E=sum(d.ex,x=>x.v);d.adj=d.np-(d.L-d.E+d.ear+d.oi);d.rest=d.G-d.cm-d.np;/* كل ما بين العمولات والربح الصافي */
d.m=Object.fromEntries(a.map(x=>[x.k,x]));d.A=a.filter(x=>x.S>0&&x.N>=d.N*.0005&&!x.x);d.top=d.A[0];
const fm={};q.it.forEach(([n,,N,C])=>{const k=famOf(n),f=fm[k]||(fm[k]={k,n:FN_[k],N:0,G:0});f.N+=N;f.G+=N-C});d.fam=Object.values(fm).filter(f=>f.N>0).sort((p,r)=>r.G-p.G);DC.set(q,d);return d};
/* القراءة المختارة: النظام وطريقة الجرد */
const SEL={sy:'S',me:'P'};try{const s=JSON.parse(localStorage.getItem('rk.incSel')||'{}');if(s.sy==='O'&&X.I.O)SEL.sy='O';if(s.me==='M')SEL.me='M'}catch(e){}
const SYN={S:'سراج',O:'أودو'},MEN={P:'الدوري',M:'المستمر'},rd=(s,m)=>X.I[s]?derive(X.I[s][m]):null,D0=()=>rd(SEL.sy,SEL.me),RDS=[['S','P'],['S','M'],['O','P'],['O','M']].filter(r=>X.I[r[0]]).map(([s,m])=>({s,m,n:`${SYN[s]} ${MEN[m]}`,d:rd(s,m)}));
const onSel=[],setSel=(s,m)=>{SEL.sy=s;SEL.me=m;try{localStorage.setItem('rk.incSel',JSON.stringify(SEL))}catch(e){}paintSel();onSel.forEach(f=>f(D0()))};
const paintSel=()=>{document.querySelectorAll('.isel button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.s?b.dataset.s===SEL.sy:b.dataset.m===SEL.me));document.querySelectorAll('.isrc').forEach(e=>e.innerHTML=srcLine())};
const selHTML=()=>`<div class="isel" role="group" aria-label="مصدر الأرقام">${X.I.O?'<span><button data-s="S">سراج</button><button data-s="O">أودو</button></span>':''}<span><button data-m="P" title="بعد تصحيح تكلفة البضاعة">الجرد الدوري</button><button data-m="M" title="كما هي في النظام">الجرد المستمر</button></span></div>`;
const srcLine=()=>`الأرقام: ${esc(X.who)}، ${YR}، من ${SYN[SEL.sy]} بالجرد ${MEN[SEL.me]} (${SEL.me==='P'?'بعد تصحيح تكلفة البضاعة':'كما هي في النظام'}).${SEL.sy==='S'?(X.asof?` محسوبة ببيانات ${dt(X.asof)}.`:''):` ${X.olive?'مقروءة من أودو مباشرة':'من ملف'} ${dt(X.oat)}${Y===2026?'، وفيها يناير كاملاً':''}.`}`;
document.head.insertAdjacentHTML('beforeend',`<style>.isel{display:flex;gap:8px;flex:none}.isel span{display:flex;background:var(--sb,#0b254014);border-radius:12px;padding:3px}.isel button{border:0;background:none;color:inherit;font:inherit;font-weight:700;font-size:15px;min-height:38px;padding:2px 13px;border-radius:9px;cursor:pointer;white-space:nowrap}.isel button[aria-pressed=true]{background:var(--sa,#0c4ca2);color:var(--st,#fff)}@media(max-width:600px){.isel button{padding:2px 9px;font-size:14px;min-height:40px}}</style>`);
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('.isel button');if(b)setSel(b.dataset.s||SEL.sy,b.dataset.m||SEL.me);const a=e.target.closest&&e.target.closest('a[href^="#"]');if(!a)return;e.preventDefault();const t=$(a.getAttribute('href').slice(1));if(t)t.scrollIntoView({behavior:calm?'auto':'smooth'})});
/* كل 100 دينار مقسّمة على أجزاء: أعداد صحيحة مجموعها 100 */
const split=p=>{const v=p.map(x=>Math.max(0,x)),t=sum(v)||1,q=v.map(x=>x/t*100),o=q.map(Math.floor);q.map((x,i)=>[x-o[i],i]).sort((a,b)=>b[0]-a[0]).slice(0,100-sum(o)).forEach(x=>o[x[1]]++);p.forEach((x,i)=>{if(x/t>.0005&&!o[i]){o[i]=1;o[imax(o)]--}});return o};
const pc=(v,t)=>t?v/t*100:0;
/* حكم قصير على كل وكيل */
const verdict=(x,d)=>{const r=pc(x.L,x.N),t=x.cm+x.ds;return x.L<-500?{t:'d',s:`ما أخذه أكبر من ربح بضاعته بـ${am(x.L)}.`}:r<1?{t:'d',s:'لم يترك للشركة شيئاً يُذكر.'}:r<4?{t:'w',s:`ترك ${am(x.L)} فقط، أي ${f1(r)} من كل 100 دينار مبيعات.`}:{t:'g',s:`ترك ${am(x.L)}، أي ${f1(r)} من كل 100 دينار مبيعات.`}};
/* نقل رأس الصفحة عند تغيير القراءة */
const year=(r,b,n,lab,apply)=>{r.max=n;r.value=n;let t=0;const stop=()=>{clearInterval(t);t=0;b.textContent=lab},go=ms=>apply(+r.value,ms);r.oninput=()=>{stop();go(350)};b.onclick=()=>{if(t)return stop();if(+r.value>=n){r.value=0;go(700)}b.textContent='إيقاف';t=setInterval(()=>{r.value=+r.value+1;go(900);if(+r.value>=n)stop()},1500)};b.textContent=lab;return{go,stop}};
