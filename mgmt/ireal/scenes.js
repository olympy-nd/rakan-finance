/* المشاهد الواقعية لقوائم الدخل: نفس صور «مشاهد واقعية» ومواضعها، والأرقام تُمرَّر من القراءة المختارة */
const IM={},RP='../real/',ld=(k,e)=>IM[k]?.ok||(IM[k]=new Image,IM[k].ok=new Promise(r=>{IM[k].onload=IM[k].onerror=()=>r();IM[k].src=U(RP+k+'.'+e)})),need=a=>Promise.all(a.map(x=>{const[k,e]=x.split('.');return ld(k,e)})),rnd=s=>()=>(s=(s*16807)%2147483647)/2147483647;
/* ١ النقود: H عدد كل مجموعة من 100 */
const CN=[0,1,2,3],CIMG=['co_plate.jpg','co_st.webp',...CN.flatMap(m=>[0,1,2].map(v=>`co_${m}${v}.webp`))];
const coinDraw=(c,W,H,N)=>{const P=LP.coins,G=[];CN.forEach(m=>{let n=N[m];if(m===3&&n>0)n--;if(n<=0)return;const sl=P.s[m],cap=m?14:21,u=Math.min(sl.length,Math.max(1,Math.ceil(n/cap)));let r=n;for(let i=0;i<u;i++){const q=Math.ceil(r/(u-i));G.push({m,s:sl[i],q});r-=q}});G.sort((a,b)=>a.s.y-b.s.y);
const put=(x,m,s,y,v,dx)=>{const J=P.j[m],b=J.bx,k=s.w/J.w,i=IM[`co_${m}${v}`];if(!i?.naturalWidth)return;x.drawImage(i,(s.x+dx-(J.c[0]-b[0])*k)*W,(y-(J.c[1]-b[1])*k)*H,(b[2]-b[0])*k*W,(b[3]-b[1])*k*H)};
c.globalAlpha=1;c.drawImage(IM.co_plate,0,0,W,H);
const q=document.createElement('canvas');q.width=W;q.height=H;const x=q.getContext('2d');G.forEach((g,n)=>{const R=rnd(n*97+11);for(let i=g.q-1;i>=0;i--)put(x,g.m,g.s,g.s.y+(i+1)*g.s.dz,Math.floor(R()*3),(R()-.5)*.0024)});
const st=P.st,bs=st.bx;if(N[3]>0){x.save();x.translate(0,2*st.base*H);x.scale(1,-1);x.drawImage(IM.co_st,bs[0]*W,bs[1]*H,(bs[2]-bs[0])*W,(bs[3]-bs[1])*H);x.restore()}
x.globalCompositeOperation='destination-in';const L=x.createLinearGradient(0,H*.60,0,H*.98);L.addColorStop(0,'rgba(0,0,0,.62)');L.addColorStop(.6,'rgba(0,0,0,.25)');L.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=L;x.fillRect(0,0,W,H);c.filter='blur(1.2px)';c.drawImage(q,0,0);c.filter='none';
G.forEach((g,n)=>{const s=g.s,w=s.w*W;c.save();c.translate(s.x*W,s.y*H+w*.07);c.scale(1,.34);const S=c.createRadialGradient(0,0,w*.3,0,0,w*.72);S.addColorStop(0,'rgba(0,0,0,.85)');S.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=S;c.beginPath();c.arc(0,0,w*.72,0,7);c.fill();c.restore();const R=rnd(n*97+11);for(let i=0;i<g.q;i++)put(c,g.m,s,s.y-i*s.dz,Math.floor(R()*3),(R()-.5)*.0024)});
if(N[3]>0)c.drawImage(IM.co_st,bs[0]*W,bs[1]*H,(bs[2]-bs[0])*W,(bs[3]-bs[1])*H)};
/* ٢ الأوعية: v بترتيب GK، mx سعة الوعاء */
const GK=['s','c','t','z'],GC={s:'70,130,255',c:'60,190,205',t:'255,200,70',z:'255,110,50'},GIMG=['gl0.jpg','gl1.jpg'];
const glassDraw=(c,W,H,v,mx)=>{c.globalAlpha=1;c.drawImage(IM.gl0,0,0,W,H);const F=IM.gl1,w=F.naturalWidth,h=F.naturalHeight;GK.forEach((k,j)=>{const p=LP.glass[k],f=clamp(v[j]/mx);if(f<=.002)return;const y=p.b+(p.t-p.b)*f,ry=Math.max(.0012,p.rb+(p.rt-p.rb)*f),x0=p.x0,x1=p.x1,cx=(x0+x1)/2*W,rx=(x1-x0)/2*W,a=Math.max(0,y-2*ry),b=p.y+.02;
c.save();c.beginPath();c.moveTo(x0*W,(y-ry)*H);c.ellipse(cx,(y-ry)*H,rx,ry*H,0,Math.PI,0,true);c.lineTo((x1+.012)*W,b*H);c.lineTo((x0-.012)*W,b*H);c.closePath();c.clip();c.drawImage(F,(x0-.012)*w,a*h,(x1-x0+.024)*w,(b-a)*h,(x0-.012)*W,a*H,(x1-x0+.024)*W,(b-a)*H);c.restore();
if(f<.985){c.save();c.beginPath();c.ellipse(cx,(y-ry)*H,rx,ry*H,0,0,7);c.fillStyle=`rgba(${GC[k]},.5)`;c.fill();c.lineWidth=H/620;c.strokeStyle='rgba(255,255,255,.55)';c.stroke();c.restore()}})};
/* ٣ الميزان: b صناديق ربح البضاعة، p سبائك ما أخذه الوكيل، su قيمة القطعة. الميل بقدر الفرق بينهما */
const SIMG=['sc_plate.jpg','sc_beam.webp',...['buy','pay'].flatMap(k=>Array.from({length:15},(_,i)=>`sc_${k}_${String(i).padStart(2,'0')}.webp`))];
const scaleDraw=(c,W,H,b,p,su)=>{const pcs=v=>Math.min(14,v>su*.05?Math.max(1,Math.round(v/su)):0),S=LP.scale,t=clamp((b-p)/Math.max(b,p,1)*1.6,-1,1)*13*Math.PI/180,pv=[S.pv[0]*W,S.pv[1]*H],o={};c.globalAlpha=1;c.drawImage(IM.sc_plate,0,0,W,H);
[['buy',b,S.er],['pay',p,S.el]].forEach(([k,v,e])=>{const J=S[k],bx=J.bx,dx=e[0]*W-pv[0],dy=e[1]*H-pv[1],ex=pv[0]+dx*Math.cos(t)-dy*Math.sin(t),ey=pv[1]+dx*Math.sin(t)+dy*Math.cos(t),i=IM[`sc_${k}_${String(pcs(v)).padStart(2,'0')}`];o[k]=[(ex+(J.lo[0]-J.e[0])*W)/W,(ey+(J.lo[1]-J.e[1])*H)/H];if(i?.naturalWidth)c.drawImage(i,ex+(bx[0]-J.e[0])*W,ey+(bx[1]-J.e[1])*H,(bx[2]-bx[0])*W,(bx[3]-bx[1])*H)});
const B=S.beam;c.save();c.translate(...pv);c.rotate(t);c.drawImage(IM.sc_beam,B[0]*W-pv[0],B[1]*H-pv[1],(B[2]-B[0])*W,(B[3]-B[1])*H);c.restore();return o};
