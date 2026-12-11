/* Thư viện của em Bảo — phần nội dung học (app2) */
(function(){
'use strict';
const T=window.TV;if(!T)return;
const {$,$$,store,esc,toast,say,rubyH,plainT}=T;
const todayS=T.todayS,addDays=T.addDays;
const H=(s)=>rubyH(esc(s).replace(/&lt;u&gt;/g,'<u>').replace(/&lt;\/u&gt;/g,'</u>'));
const shuf=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const pick=(a,n)=>shuf(a).slice(0,n);
const lazy={};
function need(name){const key={strokes:'__KS',tests:'__MT'}[name];if(key&&window[key])return Promise.resolve();return lazy[name]||(lazy[name]=T.loadScript('lib/data/'+name+'.js?v=1212').catch(e=>{delete lazy[name];throw e}))}

/* ---------- dữ liệu ---------- */
const VOC=(window.__V||[]).map((v,i)=>({i,w:v[0],r:v[1],p:v[2],t:v[3],m:v[4],hv:v[5],ex:v[6],exv:v[7],lb:v[8],rk:v[9]}));
const KAN=(window.__K||[]).map(k=>({c:k[0],hv:k[1],vi:k[2],on:k[3],kun:k[4],n:k[5],lv:k[6],ex:k[7]}));
const KMAP={};KAN.forEach(k=>KMAP[k.c]=k);
const GRM=window.__G||[];const GMAP={};GRM.forEach(g=>GMAP[g.id]=g);
const KW=window.__KW||{},DLG=window.__DLG||{};
const L=T.L;

/* ---------- giọng đọc 2 người ---------- */
let vtok=0;
function jaVoices(){try{return speechSynthesis.getVoices().filter(v=>/^ja/i.test(v.lang))}catch(e){return[]}}
function playLines(lines,rate,onend){T.hush();const my=++vtok;const s=window.speechSynthesis;if(!s){toast('Máy này chưa có giọng đọc tiếng Nhật');return}
 const vs=jaVoices();const male=vs.find(v=>/otoya|male|男|ichiro|keita|daichi|hattori|takumi/i.test(v.name));const fem=vs.find(v=>v!==male&&/kyoko|female|女|haruka|ayumi|nanami|o-ren|sayaka|mizuki/i.test(v.name))||vs.find(v=>v!==male)||vs[0];
 lines.forEach(([sp,t],i)=>{const u=new SpeechSynthesisUtterance(t);u.lang='ja-JP';u.rate=rate||.9;const v=sp==='M'?(male||vs[0]):fem;if(v)u.voice=v;u.pitch=sp==='M'?(male?1:.7):(fem&&fem!==male?1.05:1.3);
  if(i===lines.length-1&&onend)u.onend=()=>{if(my===vtok)onend()};s.speak(u)})}
const stopVoice=()=>{vtok++;T.hush()};

/* ---------- tiến độ & kỹ năng ---------- */
const SKI={chu:0,tu:1,np:2,nghe:3,doc:4,noi:5,viet:6,thi:7};
function markSkill(k){const i=SKI[k];if(i===undefined)return;T.KS.last[i]=new Date().toLocaleDateString('sv');T.saveK();try{T.paintSkills()}catch(e){}}
function markStep(k,j){const i=SKI[k];const a=T.KS.done[i]||(T.KS.done[i]=[]);if(!a.includes(j)){a.push(j);T.saveK();try{T.paintSkills()}catch(e){}}}
function lessonDone(i,on=true){if(on)T.done.add(i);else T.done.delete(i);store.set('tvb-done',[...T.done]);T.paintRoad();paintShelf()}
/* câu làm sai */
const WR=()=>store.get('tvb-wrong',[]);
function addWrong(q,src){const w=WR();const key=JSON.stringify([q.k,q.s||q.pre||q.w||'',q.l,q.r,q.qi,q.q||'']);if(w.some(x=>x.key===key))return;w.push({key,q,src,ts:Date.now(),ok:0});if(w.length>400)w.splice(0,w.length-400);store.set('tvb-wrong',w)}
function wrongOk(key){const w=WR();const x=w.find(x=>x.key===key);if(!x)return;x.ok++;store.set('tvb-wrong',x.ok>=2?w.filter(y=>y!==x):w)}

/* ---------- thẻ ôn tập ---------- */
function addCards(list){const srs=T.srs;let n=0;list.forEach(c=>{if(!srs[c.key]){srs[c.key]={w:c.w,k:c.k||'',r:c.r||'',m:c.m,hv:c.hv||'',iv:0,ef:2.5,due:todayS(),n:0,src:c.src||''};n++}});if(n){T.saveSrs();T.resetQueue();T.paintRev()}return n}
const vCard=v=>({key:v.w,w:v.w,k:v.r,r:T.kana2roma(v.r,v.p==='v'),m:v.m,hv:v.hv,src:'voc'});
const kCard=k=>({key:'K:'+k.c,w:k.c,k:[...k.on.map(T.hira),...k.kun.map(x=>x.replace(/\..*/,'').replace(/-/g,''))].slice(0,4).join('・'),r:'',m:k.vi,hv:k.hv,src:'kanji'});
const gCard=g=>({key:'G:'+g.id,w:g.pat,k:g.E[0]?g.E[0][5]:'',r:'',m:g.m,hv:'NGỮ PHÁP',src:'gram'});
const inSrs=k=>!!T.srs[k];

/* ---------- bộ chạy trắc nghiệm dùng chung ---------- */
/* item: {q:html, o:[html], a, say?:text, auto?:bool, exp?:html, k?, raw?} */
function runQuiz(box,items,opt={}){let i=0,ok=0,ans=null;const res=[];
 const furiOff=()=>!store.get('tvb-furi',true);
 function paint(){if(i>=items.length){const pct=Math.round(ok/items.length*100);box.innerHTML=`<div class="card quiz" style="margin:auto"><div class="qw">${pct>=(opt.pass||70)?'合格':'もう一度'}</div><p style="text-align:center;font-size:20px;font-weight:700;margin:0">Đúng ${ok}/${items.length} câu (${pct}%)</p><p class="tag" style="text-align:center">${pct>=(opt.pass||70)?(opt.passTxt||'Đạt.'):(opt.failTxt||'Chưa đạt. Câu sai đã được lưu vào mục “Câu đã làm sai” trong Ôn tập.')}</p><div class="row" style="justify-content:center"><button class="btn pri" data-a="again">Làm lại</button>${opt.backTxt?`<button class="btn" data-a="back">${opt.backTxt}</button>`:''}</div></div>`;
   box.querySelector('[data-a=again]').onclick=()=>{i=0;ok=0;ans=null;res.length=0;items=opt.reshuffle?opt.reshuffle():shuf(items);paint()};
   const bk=box.querySelector('[data-a=back]');if(bk)bk.onclick=()=>opt.onBack&&opt.onBack();
   if(opt.onDone)opt.onDone(ok,items.length,res);return}
  const it=items[i];
  box.innerHTML=`<div class="card quiz ${furiOff()?'furi-off':''}" style="margin:auto;max-width:620px"><div class="tag">Câu ${i+1}/${items.length}${opt.title?' · '+opt.title:''}</div><div class="jp qbody" style="font-size:22px;line-height:1.9;margin:10px 0">${it.q}</div>${it.say?`<button class="btn" data-a="say">Nghe lại</button>`:''}<div class="opts">${it.o.map((o,j)=>`<button class="btn jp${ans===null?'':j===it.a?' qok':j===ans?' qno':''}" data-j="${j}" style="font-family:var(--jp);font-size:18px">${o}</button>`).join('')}</div>${ans!==null?`<div style="margin-top:12px">${ans===it.a?'<b>Đúng rồi.</b>':'<b>Chưa đúng.</b>'} ${it.exp||''}</div><div class="row" style="margin-top:12px"><button class="btn pri" data-a="next">${i+1<items.length?'Câu tiếp →':'Xem kết quả'}</button></div>`:''}</div>`;
  if(it.say&&ans===null&&it.auto!==false)setTimeout(()=>say(it.say),150);
  box.querySelectorAll('[data-j]').forEach(b=>b.onclick=()=>{if(ans!==null)return;ans=+b.dataset.j;const good=ans===it.a;if(good)ok++;else if(it.raw)addWrong(it.raw,opt.src||'quiz');res.push(good);if(it.wkey&&good)wrongOk(it.wkey);paint()});
  const sb=box.querySelector('[data-a=say]');if(sb)sb.onclick=()=>say(it.say);
  const nx=box.querySelector('[data-a=next]');if(nx){nx.onclick=()=>{i++;ans=null;paint();box.scrollIntoView({block:'start'})};nx.focus()}}
 paint()}

/* câu hỏi từ vựng */
function vQ(v,type,pool){pool=pool||VOC.filter(x=>x.lb===v.lb||x.lb);
 const others=n=>pick(pool.filter(x=>x.w!==v.w&&x.m!==v.m&&x.r!==v.r),n);
 if(type==='read'&&/[一-鿿]/.test(v.w)){const ds=pick(pool.filter(x=>x.r!==v.r&&Math.abs(x.r.length-v.r.length)<=1),3).map(x=>x.r);const o=shuf([v.r,...ds]);return{q:`<div style="font-size:40px;font-weight:700;text-align:center">${esc(v.w)}</div><div class="tag" style="text-align:center">Chữ này đọc là gì?</div>`,o:o.map(esc),a:o.indexOf(v.r),exp:`${esc(v.w)} đọc là <b class="jp">${esc(v.r)}</b>: ${esc(v.m)}`}}
 if(type==='listen'){const ds=others(3);const o=shuf([v,...ds]);return{q:`<div class="tag">Nghe rồi chọn từ đúng</div>`,say:v.r,o:o.map(x=>esc(x.w)+(x.w!==x.r?` <small class="tag">${esc(x.r)}</small>`:'')),a:o.indexOf(v),exp:`${esc(v.w)} (${esc(v.r)}): ${esc(v.m)}`}}
 if(type==='vi2jp'){const ds=others(3);const o=shuf([v,...ds]);return{q:`<div style="font-family:inherit;font-size:22px;font-weight:700">${esc(v.m)}</div><div class="tag">Chọn từ tiếng Nhật đúng nghĩa</div>`,o:o.map(x=>esc(x.w)),a:o.indexOf(v),exp:`${esc(v.w)} (${esc(v.r)})`}}
 const ds=others(3);const o=shuf([v,...ds]);return{q:`<div style="font-size:36px;font-weight:700;text-align:center">${esc(v.w)}</div><div class="tag" style="text-align:center">${esc(v.r)}</div>`,say:v.r,auto:false,o:o.map(x=>`<span style="font-family:system-ui,sans-serif">${esc(x.m)}</span>`),a:o.indexOf(v),exp:`${esc(v.w)} (${esc(v.r)}): ${esc(v.m)}`}}
/* câu hỏi ngữ pháp */
function gQ(g,j){const E=g.E[j];const o=shuf([E[1],...E[4]]);return{q:`${rubyH(E[0])}（　　）${rubyH(E[2])}<div class="tag" style="font-family:system-ui,sans-serif;font-size:15px">${esc(E[3])}</div>`,o:o.map(esc),a:o.indexOf(E[1]),exp:`Mẫu <b class="jp">${esc(g.pat)}</b>: ${esc(g.m)}`,raw:{k:'bunpo',s:E[0]+'（　　）'+E[2],o:o,a:o.indexOf(E[1]),vi:E[3]}}}

/* ---------- KANA đầy đủ ---------- */
const GOJ='あ a,い i,う u,え e,お o,か ka,き ki,く ku,け ke,こ ko,さ sa,し shi,す su,せ se,そ so,た ta,ち chi,つ tsu,て te,と to,な na,に ni,ぬ nu,ね ne,の no,は ha,ひ hi,ふ fu,へ he,ほ ho,ま ma,み mi,む mu,め me,も mo,や ya,,ゆ yu,,よ yo,ら ra,り ri,る ru,れ re,ろ ro,わ wa,,,,を wo,ん n,,,,'.split(',').map(x=>x?{c:x.split(' ')[0],r:x.split(' ')[1]}:null);
const DAK='が ga,ぎ gi,ぐ gu,げ ge,ご go,ざ za,じ ji,ず zu,ぜ ze,ぞ zo,だ da,ぢ ji,づ zu,で de,ど do,ば ba,び bi,ぶ bu,べ be,ぼ bo,ぱ pa,ぴ pi,ぷ pu,ぺ pe,ぽ po'.split(',').map(x=>({c:x.split(' ')[0],r:x.split(' ')[1]}));
const YOO='きゃ kya,きゅ kyu,きょ kyo,しゃ sha,しゅ shu,しょ sho,ちゃ cha,ちゅ chu,ちょ cho,にゃ nya,にゅ nyu,にょ nyo,ひゃ hya,ひゅ hyu,ひょ hyo,みゃ mya,みゅ myu,みょ myo,りゃ rya,りゅ ryu,りょ ryo,ぎゃ gya,ぎゅ gyu,ぎょ gyo,じゃ ja,じゅ ju,じょ jo,びゃ bya,びゅ byu,びょ byo,ぴゃ pya,ぴゅ pyu,ぴょ pyo'.split(',').map(x=>({c:x.split(' ')[0],r:x.split(' ')[1]}));
const EXT='ティ ti,ディ di,トゥ tu,ドゥ du,ファ fa,フィ fi,フェ fe,フォ fo,ウィ wi,ウェ we,ウォ wo,ヴァ va,ヴィ vi,ヴ vu,シェ she,ジェ je,チェ che,イェ ye'.split(',').map(x=>({c:x.split(' ')[0],r:x.split(' ')[1]}));
const toKata=s=>s.replace(/[ぁ-ゖ]/g,c=>String.fromCharCode(c.charCodeAt(0)+0x60));
const KSETS=[ // theo bài 1–5
 {t:'Hiragana あ → の',L:0,kat:0,list:()=>GOJ.slice(0,25).filter(Boolean)},
 {t:'Hiragana は → ん',L:1,kat:0,list:()=>GOJ.slice(25).filter(Boolean)},
 {t:'Biến âm, âm ghép',L:2,kat:0,list:()=>[...DAK,...YOO]},
 {t:'Katakana',L:3,kat:1,list:()=>[...GOJ.filter(Boolean),...DAK].map(x=>({c:toKata(x.c),r:x.r}))},
 {t:'Katakana mở rộng',L:4,kat:1,list:()=>[...YOO.map(x=>({c:toKata(x.c),r:x.r})),...EXT]}];
let kaTab=store.get('tvb-katab','h'),kaSel=null,kaDraw=null;
function kanaHTML(){
 const kat=kaTab==='k';const tr=x=>x?({c:kat?toKata(x.c):x.c,r:x.r}):null;
 const cell=(x)=>x?`<button data-c="${x.c}" data-r="${x.r}" aria-pressed="${kaSel&&kaSel.c===x.c}"><span class="jp">${x.c}</span><small>${x.r}</small></button>`:'<span></span>';
 return `<div class="seg" id="kaTabs">${[['h','Hiragana ひらがな'],['k','Katakana カタカナ']].map(([k,t])=>`<button data-t="${k}" aria-pressed="${kaTab===k}">${t}</button>`).join('')}</div>
 <div class="two"><div>
 <h2 style="margin:4px 0 8px">Chữ cơ bản</h2><div class="kgrid">${GOJ.map(tr).map(cell).join('')}</div>
 <h2>Biến âm ゛ ゜</h2><p class="tag" style="margin:-6px 0 8px">Thêm 2 chấm ゛ thì âm thành đục: か ka → が ga. Thêm vòng tròn ゜ vào hàng は: は ha → ぱ pa.</p><div class="kgrid">${DAK.map(tr).map(cell).join('')}</div>
 <h2>Âm ghép</h2><p class="tag" style="margin:-6px 0 8px">Chữ hàng い + や ゆ よ viết nhỏ thì đọc liền thành 1 âm: き + ゃ = きゃ kya.</p><div class="kgrid" style="grid-template-columns:repeat(3,minmax(0,1fr))">${YOO.map(tr).map(cell).join('')}</div>
 ${kat?`<h2>Âm mở rộng của katakana</h2><p class="tag" style="margin:-6px 0 8px">Dùng để viết âm của từ nước ngoài.</p><div class="kgrid" style="grid-template-columns:repeat(3,minmax(0,1fr))">${EXT.map(cell).join('')}</div>`:''}
 <div class="card" style="margin-top:16px"><b>Âm ngắt っ và trường âm</b>
 <p style="margin:6px 0">${kat?'ッ':'っ'} viết nhỏ: ngừng một nhịp rồi đọc phụ âm sau mạnh hơn: きって kitte (tem), ${kat?'ベッド beddo (giường)':'ざっし zasshi (tạp chí)'}.</p>
 <p style="margin:6px 0">${kat?'Katakana kéo dài nguyên âm bằng dấu ー: コーヒー koohii, ケーキ keeki.':'Hiragana kéo dài bằng cách thêm nguyên âm: おかあさん okaasan, おにいさん oniisan, くうき kuuki. Hàng え thường thêm い (せんせい sensei), hàng お thường thêm う (がっこう gakkou).'}</p>
 <div class="row"><button class="say-btn" data-s="${kat?'ベッド':'きって'}">Nghe ${kat?'ベッド':'きって'}</button><button class="say-btn" data-s="${kat?'コーヒー':'おかあさん'}">Nghe ${kat?'コーヒー':'おかあさん'}</button></div></div>
 </div><div class="card" id="kaFocus" style="text-align:center;position:sticky;top:150px"></div></div>
 <h2>Luyện tập theo bài</h2><div class="shelf" id="kaSets">${KSETS.map((s,i)=>`<button class="book" data-i="${i}"><span class="g jp">${s.list()[0].c}</span><b>Bài ${i+1}</b><span class="tag">${s.t}</span><span class="tag" style="margin-top:auto">${T.done.has(s.L)?'✓ Đã đạt':'Đạt 80% để xong bài'}</span></button>`).join('')}</div>
 <div id="kaQuiz" style="margin-top:14px"></div>`}
function paintKaFocus(){const f=$('#kaFocus');if(!f)return;const x=kaSel||{c:kaTab==='k'?'ア':'あ',r:'a'};
 const words=Object.values(KW).flat().filter(w=>w[0].includes(x.c)).slice(0,3);
 f.innerHTML=`<div class="big">${x.c}</div><div style="font-size:28px;font-weight:700;margin:6px 0 10px">${x.r}</div><button class="btn" data-s="${x.c}">Nghe</button>
 ${words.length?`<hr style="border:0;border-top:1px dashed var(--rule);margin:14px 0"><div class="tag">Từ có chữ này</div>${words.map(w=>`<div style="margin:6px 0"><span class="jp" style="font-size:24px;font-weight:700">${w[0]}</span> <span class="tag">${w[1]}</span><div>${w[2]}</div><button class="say-btn" data-s="${w[0]}">Nghe</button></div>`).join('')}`:''}
 <hr style="border:0;border-top:1px dashed var(--rule);margin:14px 0"><div class="tag">Viết thử bằng ngón tay hoặc bút</div>${padHTML('kaPad')}`;
 kaDraw=pad($('#kaPad'),x.c,null)}
function kanaDrill(si){const s=KSETS[si];const list=s.list();const words=KW[si]||[];
 const qs=[];const pool=shuf(list);
 for(let n=0;n<20;n++){const x=pool[n%pool.length];const typ=n%4;
  if(typ===3&&words.length){const w=words[n%words.length];const ds=pick(words.filter(y=>y!==w),3);const o=shuf([w,...ds]);qs.push({q:`<div style="font-size:40px;font-weight:700;text-align:center">${w[0]}</div><div class="tag" style="text-align:center">Đọc từ này thế nào?</div>`,o:o.map(y=>`<span style="font-family:system-ui,sans-serif">${y[1]}</span>`),a:o.indexOf(w),say:w[0],auto:false,exp:`${w[0]} = ${w[1]}: ${w[2]}`});continue}
  const ds=pick(list.filter(y=>y.r!==x.r),3);const o=shuf([x,...ds]);
  if(typ===1)qs.push({q:'<div class="tag" style="text-align:center">Nghe rồi chọn chữ đúng</div>',say:x.c,o:o.map(y=>y.c),a:o.indexOf(x),exp:`Âm ${x.r} viết là ${x.c}`});
  else qs.push({q:`<div style="font-size:56px;font-weight:700;text-align:center">${x.c}</div>`,o:o.map(y=>`<span style="font-family:system-ui,sans-serif">${y.r}</span>`),a:o.indexOf(x),say:x.c,auto:false,exp:`${x.c} đọc là ${x.r}`})}
 const box=$('#kaQuiz');box.scrollIntoView({behavior:'smooth'});
 runQuiz(box,qs,{title:s.t,pass:80,passTxt:`Xong bài ${si+1}. Bài này đã được đánh dấu hoàn thành trong Lộ trình.`,failTxt:'Cần đúng 80% để xong bài. Ôn bảng chữ ở trên rồi làm lại nhé.',reshuffle:()=>{kanaDrill(si);return qs},onDone:(ok,n)=>{markSkill('chu');if(ok/n>=.8){lessonDone(s.L);markStep('chu',s.kat?3:1)}}})}
function paintKana(){const v=$('#kana');if(!v)return;
 v.innerHTML=`<a class="back" href="#thu-vien">← Thư viện</a><h1>Kana · <span class="jp">${kaTab==='k'?'カタカナ':'ひらがな'}</span></h1><p class="tag" style="margin:0 0 12px">Chạm vào chữ để nghe và tập viết. Mỗi bài luyện 20 câu, đúng 80% là xong bài trên Lộ trình.</p>`+kanaHTML();
 paintKaFocus()}
function bindKana(){const v=$('#kana');v.onclick=e=>{const t=e.target.closest('[data-t]');if(t&&t.closest('#kaTabs')){kaTab=t.dataset.t;store.set('tvb-katab',kaTab);kaSel=null;paintKana();return}
 const c=e.target.closest('button[data-c]');if(c){kaSel={c:c.dataset.c,r:c.dataset.r};$$('#kana .kgrid button').forEach(b=>b.setAttribute('aria-pressed',b===c));paintKaFocus();say(kaSel.c);if(matchMedia('(max-width:760px)').matches)$('#kaFocus').scrollIntoView({behavior:'smooth'});return}
 const s=e.target.closest('[data-s]');if(s){say(s.dataset.s);return}
 const b=e.target.closest('#kaSets .book');if(b)kanaDrill(+b.dataset.i)}}

/* ---------- bảng viết tay ---------- */
function padHTML(id){return `<div class="pad" id="${id}"><canvas width="600" height="600"></canvas><div class="row" style="justify-content:center;margin-top:8px"><button class="say-btn" data-p="guide">Ẩn/hiện chữ mẫu</button><button class="say-btn" data-p="clear">Xóa</button><span class="tag" data-p="cnt"></span></div></div>`}
function pad(el,ch,strokeN){if(!el)return null;const cv=el.querySelector('canvas'),x=cv.getContext('2d');let guide=true,strokes=[],cur=null;
 const css=getComputedStyle(document.documentElement);
 function draw(){const W=cv.width;x.clearRect(0,0,W,W);x.strokeStyle='rgba(176,138,74,.45)';x.lineWidth=2;x.setLineDash([10,10]);x.beginPath();x.moveTo(W/2,0);x.lineTo(W/2,W);x.moveTo(0,W/2);x.lineTo(W,W/2);x.stroke();x.setLineDash([]);
  if(guide&&ch){x.fillStyle='rgba(150,130,110,.22)';x.font=`${W*.78}px "Hiragino Maru Gothic ProN","Yu Gothic","Noto Sans JP",sans-serif`;x.textAlign='center';x.textBaseline='middle';x.fillText(ch,W/2,W/2+W*.04)}
  x.strokeStyle=css.getPropertyValue('--ink')||'#2A2420';if(!/#|rgb/.test(x.strokeStyle))x.strokeStyle='#2A2420';x.lineWidth=W*.035;x.lineCap='round';x.lineJoin='round';
  for(const s of strokes){x.beginPath();s.forEach((p,i)=>i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]));if(s.length===1)x.lineTo(s[0][0]+.1,s[0][1]);x.stroke()}
  const c=el.querySelector('[data-p=cnt]');if(c)c.textContent=strokes.length?`Đã viết ${strokes.length} nét${strokeN?` / chữ này có ${strokeN} nét`:''}`:(strokeN?`Chữ này có ${strokeN} nét`:'')}
 const pt=e=>{const r=cv.getBoundingClientRect();return[(e.clientX-r.left)*cv.width/r.width,(e.clientY-r.top)*cv.height/r.height]};
 cv.onpointerdown=e=>{e.preventDefault();cv.setPointerCapture(e.pointerId);cur=[pt(e)];strokes.push(cur);draw()};
 cv.onpointermove=e=>{if(!cur)return;e.preventDefault();cur.push(pt(e));draw()};
 cv.onpointerup=cv.onpointercancel=()=>{if(cur){cur=null;store.set('tvb-hw',(store.get('tvb-hw',0)||0)+1);markSkill('viet')}draw()};
 el.querySelectorAll('[data-p]').forEach(b=>{if(b.dataset.p==='guide')b.onclick=()=>{guide=!guide;draw()};if(b.dataset.p==='clear')b.onclick=()=>{strokes=[];draw()}});
 draw();return{clear(){strokes=[];draw()}}}

/* ---------- KANJI ---------- */
let kjLv=store.get('tvb-kjlv',5),kjSel=null,kjF='all',kjAnim=0;
const kjList=()=>KAN.filter(k=>k.lv===kjLv&&(kjF==='all'||(kjF==='new'?!inSrs('K:'+k.c):inSrs('K:'+k.c))));
function kjExamples(k){return(k.ex||[]).map(i=>VOC[i]).filter(Boolean).slice(0,4)}
function strokeSVG(c){const P=(window.__KS||{})[c];if(!P)return'<p class="tag">Chưa có dữ liệu nét cho chữ này.</p>';
 return `<svg viewBox="0 0 109 109" class="ksvg" aria-label="Thứ tự nét chữ ${c}"><g fill="none" stroke="var(--rule)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">${P.map(d=>`<path d="${d}"/>`).join('')}</g><g class="kan" fill="none" stroke="var(--ink)" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round">${P.map((d,i)=>`<path d="${d}" data-i="${i}"/>`).join('')}</g><g class="knum" font-size="7" fill="var(--goldink)"></g></svg>`}
function animStrokes(svg){if(!svg)return;const my=++kjAnim;const ps=[...svg.querySelectorAll('.kan path')];
 ps.forEach(p=>{const L=p.getTotalLength?p.getTotalLength():60;p.style.transition='none';p.style.strokeDasharray=L;p.style.strokeDashoffset=L});
 let i=0;const step=()=>{if(my!==kjAnim||i>=ps.length)return;const p=ps[i];const L=+p.style.strokeDasharray||60;p.getBoundingClientRect();p.style.transition=`stroke-dashoffset ${Math.max(.25,L/90)}s linear`;p.style.strokeDashoffset=0;
  try{const pt=p.getPointAtLength(0);const t=document.createElementNS('http://www.w3.org/2000/svg','text');t.setAttribute('x',pt.x-5);t.setAttribute('y',pt.y-2);t.textContent=i+1;svg.querySelector('.knum').appendChild(t)}catch(e){}
  i++;setTimeout(step,Math.max(250,L/90*1000)+120)};setTimeout(step,200)}
function paintKanji(){const v=$('#kanji');if(!v)return;const list=kjList();
 if(kjSel&&!KMAP[kjSel])kjSel=null;
 v.innerHTML=`<a class="back" href="#thu-vien">← Thư viện</a><h1>Kanji <span class="jp" style="font-size:.7em;color:var(--muted)">漢字</span></h1>
 <p class="tag" style="margin:0 0 8px">${KAN.filter(k=>k.lv===5).length} chữ N5 và ${KAN.filter(k=>k.lv===4).length} chữ N4. Chạm vào chữ để xem nghĩa, Hán Việt, cách đọc, thứ tự nét và tập viết.</p>
 <div class="seg" id="kjLv">${[5,4].map(l=>`<button data-l="${l}" aria-pressed="${kjLv===l}">N${l}</button>`).join('')}</div>
 <div class="seg" id="kjF">${[['all','Tất cả'],['new','Chưa thêm vào ôn'],['in','Đã thêm vào ôn']].map(([k,t])=>`<button data-f="${k}" aria-pressed="${kjF===k}">${t}</button>`).join('')}</div>
 <div class="two"><div><div class="kgrid kjg">${list.map(k=>`<button data-c="${k.c}" aria-pressed="${kjSel===k.c}"${inSrs('K:'+k.c)?' class="inrev"':''}><span class="jp">${k.c}</span><small>${esc(k.hv.split(/[ ,]/)[0])}</small></button>`).join('')||'<p class="tag">Không có chữ nào.</p>'}</div>
 <div class="row" style="margin-top:12px"><button class="btn" id="kjAddAll">Thêm ${list.filter(k=>!inSrs('K:'+k.c)).length} chữ đang hiện vào ôn tập</button><button class="btn" id="kjQuiz">Kiểm tra 15 chữ</button></div></div>
 <div class="card" id="kjBox" style="position:sticky;top:150px"></div></div><div id="kjQz" style="margin-top:14px"></div>
 <p class="note">Thứ tự nét: KanjiVG (Ulrich Apel, giấy phép CC BY-SA 3.0, kanjivg.tagaini.net). Cách đọc: KANJIDIC (EDRDG) qua bộ kanji-data. Danh sách chữ N5/N4 là danh sách không chính thức. Nghĩa tiếng Việt và Hán Việt do Claude viết.</p>`;
 paintKjBox()}
function paintKjBox(){const b=$('#kjBox');if(!b)return;const k=KMAP[kjSel]||kjList()[0];if(!k){b.innerHTML='';return}kjSel=k.c;
 const ex=kjExamples(k);const on=k.on.map(x=>x).join('、'),kun=k.kun.join('、');
 b.innerHTML=`<div style="display:flex;gap:14px;align-items:center"><div class="kstroke">${strokeSVG(k.c)}</div><div><div class="hv" style="font-size:18px">${esc(k.hv)}</div><div style="font-size:20px;font-weight:700">${esc(k.vi)}</div><div class="tag">${k.n} nét · N${k.lv}</div></div></div>
 <div style="margin:10px 0"><div><span class="tag">Âm On (đọc kiểu Hán):</span> <span class="jp">${esc(on)||'—'}</span></div><div><span class="tag">Âm Kun (đọc kiểu Nhật):</span> <span class="jp">${esc(kun)||'—'}</span></div></div>
 <div class="row"><button class="btn" id="kjPlay">Xem thứ tự nét</button><button class="btn${inSrs('K:'+k.c)?'':' pri'}" id="kjAdd">${inSrs('K:'+k.c)?'Đã có trong ôn tập':'+ Ôn chữ này'}</button></div>
 ${ex.length?`<div class="tag" style="margin-top:12px">Từ có chữ này</div>${ex.map(v=>`<div class="sen" style="display:flex;gap:10px;align-items:center;margin:6px 0"><button class="say-btn" data-s="${esc(v.r)}">Nghe</button><div><span class="jp" style="font-size:20px;font-weight:700">${esc(v.w)}</span> <span class="tag">${esc(v.r)}</span><div>${esc(v.m)}</div></div></div>`).join('')}`:''}
 <div class="tag" style="margin-top:12px">Tập viết</div>${padHTML('kjPad')}`;
 pad($('#kjPad'),k.c,k.n);
 $('#kjPlay').onclick=()=>animStrokes(b.querySelector('.ksvg'));
 $('#kjAdd').onclick=()=>{toast(addCards([kCard(k)])?`Đã thêm chữ ${k.c} vào ôn tập.`:'Chữ này đã có trong ôn tập.');markSkill('chu');paintKanji()};
 b.querySelectorAll('[data-s]').forEach(x=>x.onclick=()=>say(x.dataset.s));
 setTimeout(()=>animStrokes(b.querySelector('.ksvg')),100)}
function kanjiQuiz(list){const qs=pick(list,15).map(k=>{const typ=Math.random();const ds=pick(KAN.filter(x=>x.c!==k.c&&x.lv===k.lv),3);
  if(typ<.5){const o=shuf([k,...ds]);return{q:`<div style="font-size:56px;font-weight:700;text-align:center">${k.c}</div><div class="tag" style="text-align:center">Nghĩa của chữ này?</div>`,o:o.map(x=>`<span style="font-family:system-ui,sans-serif">${esc(x.hv)} · ${esc(x.vi)}</span>`),a:o.indexOf(k),exp:`${k.c}: ${esc(k.hv)}, ${esc(k.vi)}`}}
  const ex=kjExamples(k)[0];if(ex){const dv=pick(VOC.filter(v=>v.r!==ex.r&&Math.abs(v.r.length-ex.r.length)<=1&&v.lb),3);const o=shuf([ex,...dv]);return{q:`<div style="font-size:44px;font-weight:700;text-align:center">${esc(ex.w)}</div><div class="tag" style="text-align:center">Đọc thế nào?</div>`,o:o.map(v=>esc(v.r)),a:o.indexOf(ex),exp:`${esc(ex.w)} (${esc(ex.r)}): ${esc(ex.m)}`}}
  const o=shuf([k,...ds]);return{q:`<div style="font-family:system-ui,sans-serif;font-size:22px;font-weight:700;text-align:center">${esc(k.hv)} · ${esc(k.vi)}</div><div class="tag" style="text-align:center">Chữ nào?</div>`,o:o.map(x=>`<span style="font-size:30px">${x.c}</span>`),a:o.indexOf(k),exp:`${k.c}: ${esc(k.vi)}`}});
 runQuiz($('#kjQz'),qs,{title:'Kanji',onDone:()=>markSkill('chu')});$('#kjQz').scrollIntoView({behavior:'smooth'})}
function bindKanji(){$('#kanji').onclick=e=>{const l=e.target.closest('#kjLv button');if(l){kjLv=+l.dataset.l;store.set('tvb-kjlv',kjLv);kjSel=null;paintKanji();return}
 const f=e.target.closest('#kjF button');if(f){kjF=f.dataset.f;kjSel=null;paintKanji();return}
 const c=e.target.closest('.kjg button');if(c){kjSel=c.dataset.c;$$('.kjg button').forEach(b=>b.setAttribute('aria-pressed',b===c));paintKjBox();if(matchMedia('(max-width:760px)').matches)$('#kjBox').scrollIntoView({behavior:'smooth'});return}
 if(e.target.closest('#kjAddAll')){const n=addCards(kjList().map(kCard));toast(n?`Đã thêm ${n} chữ vào ôn tập.`:'Các chữ này đã có trong ôn tập.');markSkill('chu');paintKanji();return}
 if(e.target.closest('#kjQuiz')){const l=kjList();if(l.length<4){toast('Cần ít nhất 4 chữ trong danh sách đang hiện.');return}kanjiQuiz(l)}}}
function openKanji(c){kjSel=c;if(KMAP[c])kjLv=KMAP[c].lv;kjF='all';location.hash='kanji'}

/* ---------- NGỮ PHÁP ---------- */
let npLv=store.get('tvb-nplv',5),npOpen=null;
function gramHTML(g,open){return `<div class="card gpt" style="margin-bottom:10px" data-g="${g.id}"><button class="linkish gh" data-g="${g.id}" style="display:block;width:100%;text-align:left;background:none;border:0;padding:0;color:inherit"><span class="jp" style="font-size:20px;font-weight:700">${esc(g.pat)}</span> <span class="lv">Bài ${g.les}</span>${inSrs('G:'+g.id)?'<span class="lv">Đang ôn</span>':''}<div>${esc(g.m)}</div></button>
 ${open?`<div style="margin-top:10px"><div class="tag">Cấu trúc</div><div class="jp" style="font-weight:700">${esc(g.st)}</div><p style="margin:8px 0">${esc(g.ex)}</p>${g.E.map(E=>`<div class="sen" style="display:flex;gap:10px;align-items:flex-start;margin:8px 0"><button class="say-btn" data-s="${esc(E[5])}">Nghe</button><div><div class="jp jt" style="font-size:19px">${rubyH(E[0])}<u>${esc(E[1])}</u>${rubyH(E[2])}</div><div class="tag">${esc(E[3])}</div></div></div>`).join('')}
 <div class="row"><button class="btn" data-addg="${g.id}">${inSrs('G:'+g.id)?'Đã có trong ôn tập':'+ Ôn mẫu này'}</button><button class="btn" data-qg="${g.id}">Làm 3 câu</button></div><div class="gq" style="margin-top:10px"></div></div>`:''}</div>`}
function paintGram(){const v=$('#ngu-phap');if(!v)return;const list=GRM.filter(g=>g.lv===npLv);const les=[...new Set(list.map(g=>g.les))];
 v.innerHTML=`<a class="back" href="#thu-vien">← Thư viện</a><h1>Ngữ pháp <span class="jp" style="font-size:.7em;color:var(--muted)">文法</span></h1>
 <p class="tag" style="margin:0 0 8px">${GRM.filter(g=>g.lv===5).length} mẫu N5 và ${GRM.filter(g=>g.lv===4).length} mẫu N4, xếp theo bài trên Lộ trình. Chạm vào mẫu để xem giải thích và ví dụ.</p>
 <div class="seg" id="npLv">${[5,4].map(l=>`<button data-l="${l}" aria-pressed="${npLv===l}">N${l}</button>`).join('')}</div>
 <div class="${store.get('tvb-furi',true)?'':'furi-off'}">${les.map(n=>`<div class="stage">Bài ${n} · ${esc(L[n-1]?L[n-1].t:'')}</div>`+list.filter(g=>g.les===n).map(g=>gramHTML(g,npOpen===g.id)).join('')).join('')}</div>
 <p class="note">Giải thích và câu ví dụ do Claude viết, chưa có người bản xứ kiểm tra. Danh sách mẫu N5/N4 dựa theo các mẫu thường gặp trong giáo trình, JLPT không công bố danh sách chính thức.</p>`}
function bindGram(){$('#ngu-phap').onclick=e=>{const l=e.target.closest('#npLv button');if(l){npLv=+l.dataset.l;store.set('tvb-nplv',npLv);npOpen=null;paintGram();return}
 const s=e.target.closest('[data-s]');if(s){say(s.dataset.s);return}
 const a=e.target.closest('[data-addg]');if(a){const g=GMAP[a.dataset.addg];toast(addCards([gCard(g)])?'Đã thêm mẫu này vào ôn tập.':'Mẫu này đã có trong ôn tập.');markSkill('np');paintGram();return}
 const q=e.target.closest('[data-qg]');if(q){const g=GMAP[q.dataset.qg];runQuiz(q.closest('.gpt').querySelector('.gq'),g.E.map((_,j)=>gQ(g,j)),{title:g.pat,src:'gram',onDone:()=>markSkill('np')});return}
 const h=e.target.closest('.gh');if(h){npOpen=npOpen===h.dataset.g?null:h.dataset.g;paintGram();const el=$(`.gpt[data-g="${h.dataset.g}"]`);if(el)el.scrollIntoView({block:'nearest'})}}}

/* ---------- BÀI HỌC ---------- */
const LMAP5={5:['ng','gt'],6:['so','tg'],7:['sh'],8:['nc'],9:['hd','tg'],10:['an','nc'],11:['tc','md'],12:['sh','tn'],13:['hd','cv'],14:['cv','gi','xh','kn','tt']};
const LMAP4={16:['nc','gi'],17:['hd','cv'],18:['tt','kn'],19:['ng','an'],20:['nc','md','tc'],21:['xh','tn'],22:['cv','sh'],23:['gt','xh']};
const LV={},LK={};
(function assign(){
 for(const [lv,map] of [[5,LMAP5],[4,LMAP4]]){const ls=Object.keys(map).map(Number);ls.forEach(i=>LV[i]=[]);
  const words=VOC.filter(v=>v.lb===lv).sort((a,b)=>a.rk-b.rk);const byT={};words.forEach(v=>(byT[v.t]=byT[v.t]||[]).push(v));
  for(const t in byT){let tgt=ls.filter(i=>map[i].includes(t));if(!tgt.length)tgt=ls;byT[t].forEach((v,j)=>{const cand=tgt.slice().sort((a,b)=>LV[a].length-LV[b].length);LV[j<tgt.length?tgt[j]:cand[0]].push(v)})}
  // kanji
  const ks=KAN.filter(k=>k.lv===lv);const used=new Set();ls.forEach(i=>LK[i]=[]);
  ls.forEach(i=>{const kp=((L[i].p.find(p=>p[0]==='Kanji')||[])[1]||'').replace('一〜十','一二三四五六七八九十');[...kp].forEach(c=>{if(KMAP[c]&&KMAP[c].lv===lv&&!used.has(c)){LK[i].push(KMAP[c]);used.add(c)}})});
  ks.filter(k=>!used.has(k.c)).forEach(k=>{const i=ls.slice().sort((a,b)=>LK[a].length-LK[b].length)[0];LK[i].push(k)})}})();
const lGram=i=>GRM.filter(g=>g.les===i+1);
let curLes=store.get('tvb-curles',5),lTab='v',lvGroup=0;
const LP=()=>store.get('tvb-lp',{});
function lpSet(i,k,v){const p=LP();(p[i]=p[i]||{})[k]=v;store.set('tvb-lp',p)}
function openLesson(i){curLes=i;store.set('tvb-curles',i);lTab=i<5?'k':i===15||i===24?'r':'v';lvGroup=0;if(location.hash==='#bai')paintLesson();else location.hash='bai'}
function lessonTabs(i){if(i<5)return[['k','Bảng chữ & luyện']];if(i===15||i===24)return[['r','Ôn tập & thi thử']];
 return[['v','Từ vựng'],['kj','Kanji'],['g','Ngữ pháp'],['d','Hội thoại'],['q','Kiểm tra cuối bài']]}
function paintLesson(){const v=$('#bai');if(!v)return;const i=curLes,l=L[i];const p=LP()[i]||{};
 const tabs=lessonTabs(i);if(!tabs.some(t=>t[0]===lTab))lTab=tabs[0][0];
 let body='';
 if(lTab==='k'){const si=i;body=`<p>Bài này học <b>${esc(KSETS[si].t)}</b>. Mở bảng chữ để xem từng chữ, nghe và tập viết, rồi làm bài luyện 20 câu. Đúng 80% là xong bài.</p><div class="row"><button class="btn pri" id="lKana">Mở bảng chữ và luyện</button></div>
  <div class="kgrid" style="margin-top:14px">${KSETS[si].list().map(x=>`<button data-c="${x.c}" data-s="${x.c}"><span class="jp">${x.c}</span><small>${x.r}</small></button>`).join('')}</div>`}
 else if(lTab==='r'){const lv=i===15?5:4;const ls=Object.keys(lv===5?LMAP5:LMAP4).map(Number);const nd=ls.filter(x=>T.done.has(x)).length;const tr=store.get('tvb-tests',{});const mine=Object.keys(tr).filter(k=>k.startsWith('N'+lv)&&tr[k].pass);
  body=`<p>Đã xong ${nd}/${ls.length} bài N${lv}. Bài này xong khi ông đạt một đề thi thử N${lv} (hoặc tự đánh dấu).</p>
  <div class="row"><a class="btn" href="#on-tap">Ôn thẻ đến hạn</a><button class="btn" id="lMix">Kiểm tra trộn 30 câu N${lv}</button><a class="btn pri" href="#thi-thu">Làm đề thi thử N${lv}</a></div>
  <p class="tag">${mine.length?`Đã đạt: ${mine.join(', ')}`:'Chưa đạt đề nào.'}</p><div id="lQz" style="margin-top:12px"></div>`}
 else if(lTab==='v'){const ws=LV[i]||[];const groups=[];for(let j=0;j<ws.length;j+=20)groups.push(ws.slice(j,j+20));const g=groups[lvGroup]||[];
  const nIn=ws.filter(w=>inSrs(w.w)).length;
  body=`<p class="tag" style="margin:0 0 8px">${ws.length} từ N${i<16?5:4} của bài này, chia ${groups.length} nhóm. Đã thêm vào ôn tập ${nIn}/${ws.length} từ.</p>
  <div class="seg" id="lvG">${groups.map((_,j)=>`<button data-j="${j}" aria-pressed="${j===lvGroup}">Nhóm ${j+1}${groups[j].every(w=>inSrs(w.w))?' ✓':''}</button>`).join('')}</div>
  <div class="row" style="margin-bottom:10px"><button class="btn pri" id="lvAdd">Thêm nhóm này vào ôn tập</button><button class="btn" id="lvQz">Kiểm tra nhóm này</button></div><div id="lvQzBox"></div>
  <div class="${store.get('tvb-furi',true)?'':'furi-off'}">${g.map(w=>`<div class="ent"><div><span class="w">${esc(w.w)}</span>${w.r!==w.w?`<span class="k">${esc(w.r)}</span>`:''}${inSrs(w.w)?'<span class="lv">Đang ôn</span>':''}<div>${w.hv?`<span class="hv" style="margin-right:8px">${esc(w.hv)}</span>`:''}${esc(w.m)}</div><div class="jp jt" style="margin-top:4px">${rubyH(esc(w.ex))}</div><div class="tag">${esc(w.exv)}</div></div><div class="row"><button class="say-btn" data-s="${esc(w.r)}">Nghe</button><button class="say-btn" data-s="${esc(plainT(w.ex))}">Câu</button></div></div>`).join('')}</div>`}
 else if(lTab==='kj'){const ks=LK[i]||[];body=`<p class="tag" style="margin:0 0 8px">${ks.length} chữ Hán của bài này. Chạm vào chữ để xem thứ tự nét và tập viết.</p><div class="kgrid">${ks.map(k=>`<button data-k="${k.c}"${inSrs('K:'+k.c)?' class="inrev"':''}><span class="jp">${k.c}</span><small>${esc(k.hv.split(/[ ,]/)[0])}</small></button>`).join('')}</div>
  <div class="row" style="margin-top:12px"><button class="btn pri" id="lkAdd">Thêm ${ks.length} chữ vào ôn tập</button></div>`}
 else if(lTab==='g'){const gs=lGram(i);body=`<div class="${store.get('tvb-furi',true)?'':'furi-off'}">${gs.map(g=>gramHTML(g,true)).join('')||'<p>Bài này không có mẫu ngữ pháp mới.</p>'}</div><div class="row"><button class="btn pri" id="lgAdd">Thêm ${gs.length} mẫu vào ôn tập</button></div>`}
 else if(lTab==='d'){const d=DLG[i];body=d?`<h2 style="margin:0 0 8px">${esc(d.t)}</h2><div class="row" style="margin-bottom:8px"><button class="btn pri" id="ldAll">Nghe cả đoạn</button><button class="pill" id="ldVi">${store.get('tvb-dvi',true)?'Ẩn':'Hiện'} tiếng Việt</button><a class="btn" href="#cong-cu" id="ldRec">Ghi âm nói theo</a></div>
  <div class="card ${store.get('tvb-furi',true)?'':'furi-off'}">${d.L.map((x,j)=>`<div class="sen" style="display:flex;gap:10px;align-items:flex-start;margin:8px 0"><button class="say-btn" data-l="${j}">${x[0]}</button><div><div class="jp jt" style="font-size:20px">${rubyH(esc(x[1]))}</div>${store.get('tvb-dvi',true)?`<div class="tag">${esc(x[3])}</div>`:''}</div></div>`).join('')}</div>
  <p class="tag">A và B đọc bằng 2 giọng khác nhau nếu máy có sẵn 2 giọng tiếng Nhật. Nghe từng câu rồi nói theo, sau đó tắt tiếng Việt và tự nói lại.</p>`:'<p>Chưa có hội thoại.</p>'}
 else if(lTab==='q'){body=`<p>12 câu: nghĩa từ, cách đọc chữ Hán, nghe và ngữ pháp của bài. Đúng 70% là xong bài.</p><div class="row"><button class="btn pri" id="lqGo">Bắt đầu</button></div>${p.q!=null?`<p class="tag">Lần gần nhất: ${p.q}%</p>`:''}<div id="lqBox" style="margin-top:12px"></div>`}
 v.innerHTML=`<a class="back" href="#lo-trinh">← Lộ trình</a><div class="tag">Bài ${i+1}${T.done.has(i)?' · ✓ Đã xong':''}</div><h1 style="margin-top:2px">${esc(l.t)}</h1>
 <div class="seg" id="lTabs">${tabs.map(([k,t])=>`<button data-t="${k}" aria-pressed="${k===lTab}">${t}</button>`).join('')}</div><div id="lBody">${body}</div>
 <div class="row" style="margin-top:18px;justify-content:space-between">${i>0?`<button class="btn" data-go="${i-1}">← Bài ${i}</button>`:'<span></span>'}<button class="btn" id="lMark">${T.done.has(i)?'Bỏ đánh dấu xong':'Tự đánh dấu xong'}</button>${i<L.length-1?`<button class="btn" data-go="${i+1}">Bài ${i+2} →</button>`:''}</div>`}
function lessonQuiz(i){const ws=LV[i]||[],gs=lGram(i);const qs=[];
 pick(ws,5).forEach(w=>qs.push(vQ(w,Math.random()<.5?'mean':'vi2jp',ws.length>8?ws:null)));
 pick(ws.filter(w=>/[一-鿿]/.test(w.w)),3).forEach(w=>qs.push(vQ(w,'read',ws.length>8?ws:null)));
 pick(ws,1).forEach(w=>qs.push(vQ(w,'listen',ws.length>8?ws:null)));
 const ge=[];gs.forEach(g=>g.E.forEach((_,j)=>ge.push([g,j])));pick(ge,12-qs.length).forEach(([g,j])=>qs.push(gQ(g,j)));
 while(qs.length<12&&ws.length)qs.push(vQ(ws[Math.floor(Math.random()*ws.length)],'mean'));
 qs.forEach(q=>{if(!q.raw)q.raw={k:'mc',q:q.q,o:q.o,a:q.a,exp:q.exp,say:q.say}});
 runQuiz($('#lqBox'),shuf(qs),{title:'Bài '+(i+1),pass:70,passTxt:'Đạt. Bài này đã được đánh dấu xong trên Lộ trình.',failTxt:'Cần đúng 70%. Câu sai đã lưu vào Ôn tập → Câu đã làm sai.',reshuffle:()=>{lessonQuiz(i);return[]},src:'bai',onDone:(ok,n)=>{const pc=Math.round(ok/n*100);lpSet(i,'q',pc);markSkill('tu');markSkill('np');if(pc>=70)lessonDone(i)}})}
function mixQuiz(lv,n,box,title){const ls=Object.keys(lv===5?LMAP5:LMAP4).map(Number);const ws=ls.flatMap(i=>LV[i]);const ge=[];GRM.filter(g=>g.lv===lv).forEach(g=>g.E.forEach((_,j)=>ge.push([g,j])));
 const qs=[];const nv=Math.round(n*.6);pick(ws,nv).forEach((w,k)=>qs.push(vQ(w,['mean','read','listen','vi2jp'][k%4],ws)));pick(ge,n-nv).forEach(([g,j])=>qs.push(gQ(g,j)));
 qs.forEach(q=>{if(!q.raw)q.raw={k:'mc',q:q.q,o:q.o,a:q.a,exp:q.exp,say:q.say}});
 runQuiz(box,shuf(qs),{title,src:'tron',onDone:()=>{markSkill('tu');markSkill('np')}})}
function bindLesson(){$('#bai').onclick=e=>{const i=curLes;
 const t=e.target.closest('#lTabs button');if(t){lTab=t.dataset.t;paintLesson();return}
 const go=e.target.closest('[data-go]');if(go){openLesson(+go.dataset.go);scrollTo(0,0);return}
 if(e.target.closest('#lMark')){lessonDone(i,!T.done.has(i));paintLesson();return}
 if(e.target.closest('#lKana')){location.hash='kana';setTimeout(()=>{const b=$(`#kaSets .book[data-i="${i}"]`);if(b)b.scrollIntoView({behavior:'smooth'})},200);return}
 const g=e.target.closest('#lvG button');if(g){lvGroup=+g.dataset.j;paintLesson();return}
 if(e.target.closest('#lvAdd')){const ws=(LV[i]||[]).slice(lvGroup*20,lvGroup*20+20);const n=addCards(ws.map(vCard));toast(n?`Đã thêm ${n} từ vào ôn tập.`:'Nhóm này đã có trong ôn tập.');markSkill('tu');paintLesson();return}
 if(e.target.closest('#lvQz')){const ws=(LV[i]||[]).slice(lvGroup*20,lvGroup*20+20);const all=LV[i];runQuiz($('#lvQzBox'),ws.map((w,k)=>vQ(w,['mean','vi2jp','read','listen'][k%4],all)).map(q=>Object.assign(q,{raw:{k:'mc',q:q.q,o:q.o,a:q.a,exp:q.exp,say:q.say}})),{title:'Nhóm '+(lvGroup+1),src:'bai',onDone:()=>markSkill('tu')});return}
 const k=e.target.closest('[data-k]');if(k){openKanji(k.dataset.k);return}
 if(e.target.closest('#lkAdd')){const n=addCards((LK[i]||[]).map(kCard));toast(n?`Đã thêm ${n} chữ vào ôn tập.`:'Các chữ này đã có trong ôn tập.');markSkill('chu');paintLesson();return}
 if(e.target.closest('#lgAdd')){const n=addCards(lGram(i).map(gCard));toast(n?`Đã thêm ${n} mẫu vào ôn tập.`:'Các mẫu này đã có trong ôn tập.');markSkill('np');paintLesson();return}
 const ag=e.target.closest('[data-addg]');if(ag){addCards([gCard(GMAP[ag.dataset.addg])]);toast('Đã thêm vào ôn tập.');paintLesson();return}
 const qg=e.target.closest('[data-qg]');if(qg){const gg=GMAP[qg.dataset.qg];runQuiz(qg.closest('.gpt').querySelector('.gq'),gg.E.map((_,j)=>gQ(gg,j)),{title:gg.pat,src:'gram',onDone:()=>markSkill('np')});return}
 const dl=e.target.closest('[data-l]');if(dl){const x=DLG[i].L[+dl.dataset.l];playLines([[x[0]==='A'?'M':'F',x[2]]]);return}
 if(e.target.closest('#ldAll')){playLines(DLG[i].L.map(x=>[x[0]==='A'?'M':'F',x[2]]));markSkill('noi');return}
 if(e.target.closest('#ldVi')){store.set('tvb-dvi',!store.get('tvb-dvi',true));paintLesson();return}
 if(e.target.closest('#ldRec')){toolSrc={d:i};return}
 if(e.target.closest('#lqGo')){lessonQuiz(i);return}
 if(e.target.closest('#lMix')){mixQuiz(i===15?5:4,30,$('#lQz'),'Trộn N'+(i===15?5:4));return}
 const s=e.target.closest('[data-s]');if(s){say(s.dataset.s);return}}}

/* ---------- THI THỬ ---------- */
const KN={yomi:'漢字読み · Đọc chữ Hán',hyoki:'表記 · Viết chữ Hán',bunmyaku:'文脈規定 · Chọn từ hợp ngữ cảnh',iikae:'言い換え類義 · Câu đồng nghĩa',yoho:'用法 · Cách dùng từ',bunpo:'文法形式 · Chọn mẫu ngữ pháp',narabe:'文の組み立て · Sắp xếp câu (★)',doku:'読解 · Đọc hiểu',kadai:'課題理解 · Hiểu nhiệm vụ',point:'ポイント理解 · Nắm ý chính',hatsuwa:'発話表現 · Chọn câu nói',sokuji:'即時応答 · Đáp nhanh'};
const KH={yomi:'Chọn cách đọc đúng của chữ gạch chân.',hyoki:'Chọn cách viết chữ Hán đúng của từ gạch chân.',bunmyaku:'Chọn từ điền vào （　　）.',iikae:'Chọn câu có nghĩa gần nhất với câu gạch chân.',yoho:'Chọn câu dùng từ đúng nhất.',bunpo:'Chọn từ điền vào （　　）.',narabe:'Sắp 4 mảnh thành câu đúng rồi chọn mảnh nằm ở vị trí ★.',doku:'Đọc đoạn văn rồi trả lời.',kadai:'Nghe hội thoại, chọn việc người đó sẽ làm.',point:'Nghe câu hỏi trước, rồi nghe hội thoại và chọn đáp án.',hatsuwa:'Đọc tình huống, nghe 3 câu, chọn câu nói phù hợp.',sokuji:'Nghe một câu, rồi nghe 3 câu đáp, chọn câu đáp đúng.'};
const SECN=['言語知識（文字・語彙）· Từ vựng','言語知識（文法）・読解 · Ngữ pháp và đọc','聴解 · Nghe'];
let TS=null; // phiên thi
function mtRes(){return store.get('tvb-tests',{})}
function paintTests(){const v=$('#thi-thu');if(!v)return;
 if(!window.__MT){v.innerHTML='<a class="back" href="#thu-vien">← Thư viện</a><h1>Thi thử</h1><p>Đang tải đề…</p>';need('tests').then(paintTests,()=>{v.innerHTML+='<p>Chưa tải được đề. Kiểm tra mạng rồi mở lại.</p>'});return}
 if(TS){paintTS();return}
 const R=mtRes();
 v.innerHTML=`<a class="back" href="#thu-vien">← Thư viện</a><h1>Thi thử JLPT <span class="jp" style="font-size:.7em;color:var(--muted)">模擬試験</span></h1>
 <p class="tag" style="margin:0 0 6px">10 đề N5 và 10 đề N4, mỗi đề đủ 3 phần như đề thật: Từ vựng, Ngữ pháp và đọc, Nghe. Chế độ thi có bấm giờ, mỗi bài nghe chỉ phát 1 lần. Chế độ luyện không bấm giờ, nghe lại được, xem đáp án ngay.</p>
 ${[5,4].map(lv=>`<h2>N${lv}</h2><div class="shelf">${window.__MT.filter(m=>m.lv===lv).map(m=>{const r=R[m.id];return `<button class="book" data-mt="${m.id}"><span class="g">${m.id.split('-')[1]}</span><b>Đề ${m.id}</b><span class="tag">${m.S.reduce((a,s)=>a+s.length,0)} câu · ${m.time.reduce((a,b)=>a+b,0)} phút</span><span class="tag" style="margin-top:auto">${r?`${r.pass?'✓ Đạt':'Chưa đạt'} · cao nhất ${r.best}/180`:'Chưa làm'}</span></button>`}).join('')}</div>`).join('')}
 <details class="note" style="margin-top:18px"><summary>Về điểm và nguồn đề</summary><p>Điểm quy đổi theo tỉ lệ câu đúng: phần Từ vựng + Ngữ pháp + Đọc tối đa 120, phần Nghe tối đa 60, tổng 180. Đạt khi tổng từ ${'80 (N5) / 90 (N4)'} và mỗi phần không dưới điểm liệt (38 và 19). JLPT thật chấm theo thang điểm chuẩn hóa nên điểm thật có thể khác. Câu hỏi do Claude viết và máy tạo từ ngân hàng từ vựng, ngữ pháp của app, chưa có người bản xứ kiểm tra; đôi khi một câu tự tạo có thể có hơn một đáp án chấp nhận được, khi đó ông bấm “Báo câu lỗi” ở phần xem lại để app bỏ câu đó khỏi lần sau. Không có hình như đề thật, đáp án phần nghe là chữ. Giọng đọc là giọng máy.</p></details>`}
function startTest(id,mode){const m=window.__MT.find(x=>x.id===id);const bad=new Set(store.get('tvb-badq',[]));
 const S=m.S.map(sec=>sec.filter(q=>!bad.has(qKey(q))));
 TS={id,m,mode,S,sec:0,ans:S.map(s=>s.map(()=>null)),end:0,played:{},done:false};if(mode==='thi')TS.end=Date.now()+m.time[0]*60000;paintTS();scrollTo(0,0)}
const qKey=q=>q.k+':'+(q.s||q.pre||q.w||'')+(q.l!=null?'L'+q.l:'')+(q.r!=null?'R'+q.r+'.'+q.qi:'');
function lbItem(q){return window.__LB[q.l]}
function qHTML(q,qi,ans,show){const opts=q=>q.o;let head='',o=[],a=q.a;
 if(q.k==='doku'){const r=window.__RB[q.r];const qq=r.q[q.qi];head=(q.qi===0?`<div class="card jp jt" style="white-space:pre-wrap;font-size:18px;line-height:2;margin-bottom:10px">${rubyH(esc(r.p))}</div>`:'')+`<div class="jp">${rubyH(esc(qq[0]))}</div>${show?`<div class="tag">${esc(qq[1])}</div>`:''}`;o=qq[2].map(x=>rubyH(esc(x)));a=qq[3]}
 else if(q.l!=null){const it=lbItem(q);const hideTxt=TS&&TS.mode==='thi'&&!show&&(q.k==='hatsuwa'||q.k==='sokuji');
  head=`<div class="row" style="align-items:center"><button class="btn" data-play="${qi}">${TS&&TS.mode==='thi'&&TS.played[TS.sec+'-'+qi]&&!show?'Đã phát':'▶ Phát bài nghe'}</button>${q.k==='hatsuwa'?`<div class="jp">${rubyH(esc(it.nr))}</div>`:''}</div>${q.k!=='hatsuwa'&&q.k!=='sokuji'&&it.n?`<div class="jp" style="margin-top:6px">${show||!TS||TS.mode!=='thi'?rubyH(esc(it.nr)):''}</div>`:''}
  ${show?`<details style="margin-top:6px" open><summary class="tag">Lời bài nghe</summary>${it.L.map(([sp,t,r])=>`<div class="jp">${sp==='M'?'男':'女'}：${rubyH(esc(r))}</div>`).join('')}<div class="tag">${esc(it.x)}</div></details>`:''}`;
  o=hideTxt?it.o.map((_,j)=>'Câu '+(j+1)):it.or.map(x=>rubyH(esc(x)));a=it.a}
 else if(q.k==='narabe'){head=`<div class="jp" style="font-size:20px">${rubyH(esc(q.pre))} ＿＿ ＿＿ <b>★</b> ＿＿ ${rubyH(esc(q.post))}</div>${show?`<div class="tag">Câu đúng: <span class="jp">${rubyH(esc(q.full))}</span> · ${esc(q.vi)}</div><div class="tag">Tiếng Nhật đôi khi có hơn một cách xếp đúng; đây là câu gốc.</div>`:''}`;o=q.o.map(x=>rubyH(esc(x)))}
 else if(q.k==='yoho'){head=`<div class="jp" style="font-size:24px;font-weight:700">${esc(q.w)}</div>`;o=q.o.map(x=>rubyH(esc(x)))}
 else{head=`<div class="jp" style="font-size:20px">${H(q.s)}</div>${show&&q.vi?`<div class="tag">${esc(q.vi)}${q.vi2?' · '+esc(q.vi2):''}</div>`:''}`;o=q.o.map(x=>q.k==='hyoki'||q.k==='yomi'?esc(x):rubyH(esc(x)))}
 return `<div class="qq tq" data-qi="${qi}"><div class="tag">${qi+1}.</div>${head}<div class="seg" style="margin:8px 0 0">${o.map((x,j)=>`<button data-qi="${qi}" data-o="${j}" aria-pressed="${ans===j}" class="jp ${show?(j===a?'qok':ans===j?'qno':''):''}">${x}</button>`).join('')}</div>${show&&ans!==a?`<button class="linkish tag" data-bad="${qi}">Báo câu lỗi</button>`:''}</div>`}
function correct(q){if(q.k==='doku')return window.__RB[q.r].q[q.qi][3];if(q.l!=null)return lbItem(q).a;return q.a}
function paintTS(){const v=$('#thi-thu');const s=TS.sec,qs=TS.S[s];const show=TS.done||TS.mode==='luyen';
 if(TS.done){paintResult();return}
 let groups='';let last='';qs.forEach((q,qi)=>{if(q.k!==last){groups+=`<h3 style="margin:18px 0 4px">${KN[q.k]}</h3><p class="tag" style="margin:0 0 6px">${KH[q.k]}</p>`;last=q.k}const sh=TS.mode==='luyen'&&TS.ans[s][qi]!==null;groups+=qHTML(q,qi,TS.ans[s][qi],sh)});
 v.innerHTML=`<div class="row" style="justify-content:space-between;align-items:center;padding:8px 0"><b>Đề ${TS.id} · ${TS.mode==='thi'?'Thi có bấm giờ':'Luyện'}</b><span class="row" style="gap:6px"><button class="pill" id="tsFuri">Furigana: ${store.get('tvb-furi',true)?'bật':'tắt'}</button><button class="pill" id="tsQuit">Thoát</button></span></div><span class="pill tnum" id="tsClock" style="position:fixed;right:12px;bottom:96px;z-index:20;font-size:18px;box-shadow:0 2px 8px rgba(0,0,0,.15)" ${TS.mode==='thi'?'':'hidden'}></span>
 <h2 style="margin-top:6px">Phần ${s+1}/3 · ${SECN[s]}</h2><div class="card ${store.get('tvb-furi',true)?'':'furi-off'}">${groups}</div>
 <div class="row" style="margin-top:14px"><button class="btn pri" id="tsNext">${s<2?'Nộp phần này, sang phần '+(s+2):'Nộp bài'}</button><span class="tag" id="tsLeft"></span></div>`;
 tick()}
let tickT=null;
function tick(){clearTimeout(tickT);if(!TS||TS.done)return;const c=$('#tsClock');if(!c)return;const left=$('#tsLeft');const un=TS.ans[TS.sec].filter(x=>x===null).length;if(left)left.textContent=un?`Còn ${un} câu chưa chọn`:'Đã chọn hết';
 if(TS.mode!=='thi'){c.textContent='';return}const ms=TS.end-Date.now();if(ms<=0){toast('Hết giờ phần này.');nextSec();return}
 const m=Math.floor(ms/60000),sec=Math.floor(ms%60000/1000);c.textContent=`${m}:${String(sec).padStart(2,'0')}`;tickT=setTimeout(tick,500)}
function nextSec(){stopVoice();if(TS.sec<2){TS.sec++;if(TS.mode==='thi')TS.end=Date.now()+TS.m.time[TS.sec]*60000;paintTS();scrollTo(0,0)}else finishTest()}
function scoreOf(){const sc=TS.S.map((sec,s)=>{let ok=0;sec.forEach((q,qi)=>{if(TS.ans[s][qi]===correct(q))ok++});return[ok,sec.length]});
 const ab=sc[0][0]+sc[1][0],an=sc[0][1]+sc[1][1];const A=Math.round(ab/an*120),Lp=Math.round(sc[2][0]/sc[2][1]*60);return{sc,A,Lp,tot:A+Lp,pass:A+Lp>=TS.m.pass&&A>=TS.m.sec[0]&&Lp>=TS.m.sec[1]}}
function finishTest(){TS.done=true;clearTimeout(tickT);const r=scoreOf();const R=mtRes();const o=R[TS.id]||{best:0,hist:[]};o.best=Math.max(o.best,r.tot);o.pass=o.pass||r.pass;o.hist=(o.hist||[]).concat([{d:todayS(),t:r.tot,A:r.A,L:r.Lp,m:TS.mode}]).slice(-10);R[TS.id]=o;store.set('tvb-tests',R);
 TS.S.forEach((sec,s)=>sec.forEach((q,qi)=>{if(TS.ans[s][qi]!==correct(q))addWrong(q,'thi')}));
 markSkill('thi');markSkill('nghe');markSkill('doc');markStep('thi',0);if(TS.mode==='thi')markStep('thi',TS.m.lv===5?1:3);if(r.pass&&TS.m.lv===5){markStep('thi',2);lessonDone(15)}if(r.pass&&TS.m.lv===4)lessonDone(24);
 paintTS();scrollTo(0,0)}
function paintResult(){const v=$('#thi-thu');const r=scoreOf();
 const byK={};TS.S.forEach((sec,s)=>sec.forEach((q,qi)=>{const b=byK[q.k]=byK[q.k]||[0,0];b[1]++;if(TS.ans[s][qi]===correct(q))b[0]++}));
 v.innerHTML=`<a class="back" href="#thi-thu" id="tsBack">← Danh sách đề</a><h1>Kết quả đề ${TS.id}</h1>
 <div class="card" style="text-align:center"><div class="big" style="font-size:64px">${r.tot}<span style="font-size:24px">/180</span></div><div style="font-size:22px;font-weight:700">${r.pass?'合格 · Đạt':'不合格 · Chưa đạt'}</div>
 <p class="tag">Từ vựng + Ngữ pháp + Đọc: ${r.A}/120 (liệt dưới ${TS.m.sec[0]}) · Nghe: ${r.Lp}/60 (liệt dưới ${TS.m.sec[1]}) · Mức đạt N${TS.m.lv}: ${TS.m.pass}</p></div>
 <h2>Theo dạng câu</h2><div class="card">${Object.entries(byK).map(([k,[a,b]])=>`<div style="display:flex;justify-content:space-between;gap:10px;padding:4px 0;border-bottom:1px dashed var(--rule)"><span>${KN[k]}</span><b>${a}/${b}</b></div>`).join('')}</div>
 <p class="tag">Câu sai đã lưu vào Ôn tập → Câu đã làm sai.</p>
 <h2>Xem lại</h2><div class="seg" id="tsRv">${[0,1,2].map(s=>`<button data-s="${s}" aria-pressed="${TS.sec===s}">Phần ${s+1}</button>`).join('')}</div>
 <div class="card ${store.get('tvb-furi',true)?'':'furi-off'}">${TS.S[TS.sec].map((q,qi)=>qHTML(q,qi,TS.ans[TS.sec][qi],true)).join('')}</div>
 <div class="row" style="margin-top:14px"><button class="btn pri" id="tsAgain">Làm lại đề này</button><button class="btn" id="tsList">Về danh sách đề</button></div>`}
function playItem(it,onend){const seq=[];if(it.ty==='kadai'||it.ty==='point'){seq.push(['F',it.n]);it.L.forEach(x=>seq.push([x[0],x[1]]));seq.push(['F',it.n.split('。').slice(-2).join('。')||it.n])}
 else if(it.ty==='hatsuwa'){seq.push(['F',it.n]);it.o.forEach((x,j)=>seq.push(['M',(j+1)+'。'+x]))}
 else{seq.push([it.L[0][0],it.L[0][1]]);it.o.forEach((x,j)=>seq.push([it.L[0][0]==='M'?'F':'M',(j+1)+'。'+x]))}
 playLines(seq,.9,onend)}
function bindTests(){$('#thi-thu').onclick=e=>{
 const b=e.target.closest('[data-mt]');if(b&&!TS){const id=b.dataset.mt;const m=window.__MT.find(x=>x.id===id);const box=document.createElement('div');box.className='card';box.style.marginTop='12px';
  box.innerHTML=`<b>Đề ${id}</b><p class="tag">Thời gian: Từ vựng ${m.time[0]} phút, Ngữ pháp và đọc ${m.time[1]} phút, Nghe khoảng ${m.time[2]} phút.</p><div class="row"><button class="btn pri" data-start="thi">Thi có bấm giờ</button><button class="btn" data-start="luyen">Luyện, xem đáp án ngay</button></div>`;
  box.querySelectorAll('[data-start]').forEach(x=>x.onclick=()=>startTest(id,x.dataset.start));$$('#thi-thu .startbox').forEach(x=>x.remove());box.classList.add('startbox');b.parentNode.after(box);box.scrollIntoView({behavior:'smooth',block:'nearest'});return}
 if(!TS)return;
 const o=e.target.closest('[data-o]');if(o&&!TS.done){const qi=+o.dataset.qi;if(TS.mode==='luyen'&&TS.ans[TS.sec][qi]!==null)return;TS.ans[TS.sec][qi]=+o.dataset.o;
  if(TS.mode==='luyen'){const el=o.closest('.tq');el.outerHTML=qHTML(TS.S[TS.sec][qi],qi,TS.ans[TS.sec][qi],true)}else o.parentNode.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===o));tick();return}
 const p=e.target.closest('[data-play]');if(p){const qi=+p.dataset.play;const key=TS.sec+'-'+qi;if(TS.mode==='thi'&&TS.played[key]&&!TS.done){toast('Đề thật chỉ phát 1 lần. Chế độ Luyện thì nghe lại được.');return}TS.played[key]=1;p.textContent='Đang phát…';playItem(lbItem(TS.S[TS.sec][qi]),()=>{p.textContent=TS.mode==='thi'&&!TS.done?'Đã phát':'▶ Nghe lại'});return}
 const bad=e.target.closest('[data-bad]');if(bad){const q=TS.S[TS.sec][+bad.dataset.bad];const B=store.get('tvb-badq',[]);B.push(qKey(q));store.set('tvb-badq',B);bad.textContent='Đã báo, lần sau sẽ bỏ câu này';return}
 if(e.target.closest('#tsNext')){const un=TS.ans[TS.sec].filter(x=>x===null).length;if(un&&!e.target.dataset.arm){e.target.dataset.arm=1;e.target.textContent=`Còn ${un} câu chưa chọn. Bấm lần nữa để nộp`;return}nextSec();return}
 if(e.target.closest('#tsFuri')){store.set('tvb-furi',!store.get('tvb-furi',true));paintTS();return}
 if(e.target.closest('#tsQuit')){if(!e.target.dataset.arm){e.target.dataset.arm=1;e.target.textContent='Bấm lần nữa để thoát';return}stopVoice();TS=null;clearTimeout(tickT);paintTests();return}
 const rv=e.target.closest('#tsRv button');if(rv){TS.sec=+rv.dataset.s;paintResult();return}
 if(e.target.closest('#tsAgain')){startTest(TS.id,TS.mode);return}
 if(e.target.closest('#tsList')||e.target.closest('#tsBack')){e.preventDefault();TS=null;paintTests();scrollTo(0,0)}}}

/* ---------- LUYỆN ĐỀ NGHE ---------- */
let ngTy=store.get('tvb-ngty','kadai'),ngLv=store.get('tvb-nglv',5),ngI=0,ngAns=null,ngRate=.9;
function ngList(){return(window.__LB||[]).map((x,i)=>[x,i]).filter(([x])=>x.lv===ngLv&&x.ty===ngTy)}
function paintNgDe(){const v=$('#nghe-de');if(!v)return;if(!window.__LB){v.innerHTML='<a class="back" href="#nghe">← Luyện nghe</a><h1>Luyện đề nghe</h1><p>Đang tải…</p>';need('tests').then(paintNgDe);return}
 const list=ngList();if(ngI>=list.length)ngI=0;const ok=new Set(store.get('tvb-lbok',[]));const [it,idx]=list[ngI]||[];
 v.innerHTML=`<a class="back" href="#nghe">← Luyện nghe</a><h1>Luyện đề nghe <span class="jp" style="font-size:.7em;color:var(--muted)">聴解</span></h1>
 <p class="tag" style="margin:0 0 8px">Bài nghe theo 4 dạng của đề JLPT. Nghe trước, chọn đáp án, rồi xem lời và giải thích. Giọng máy đọc, 2 giọng nam nữ nếu máy có.</p>
 <div class="seg" id="ngLv">${[5,4].map(l=>`<button data-l="${l}" aria-pressed="${ngLv===l}">N${l}</button>`).join('')}</div>
 <div class="seg" id="ngTy">${['kadai','point','hatsuwa','sokuji'].map(t=>`<button data-t="${t}" aria-pressed="${ngTy===t}">${KN[t].split(' · ')[1]}</button>`).join('')}</div>
 <div class="tag">Tốc độ</div><div class="seg" id="ngR">${[[.7,'Chậm'],[.9,'Vừa'],[1,'Thường']].map(([r,t])=>`<button data-r="${r}" aria-pressed="${ngRate===r}">${t}</button>`).join('')}</div>
 ${it?`<div class="card ${store.get('tvb-furi',true)?'':'furi-off'}"><div class="row" style="justify-content:space-between"><b>Bài ${ngI+1}/${list.length}${ok.has(idx)?' ✓':''}</b><span class="tag">Đã đúng ${list.filter(([,i])=>ok.has(i)).length}/${list.length}</span></div><p class="tag">${KH[ngTy]}</p>
 <div class="row"><button class="btn pri" id="ngPlay">▶ Phát</button></div>
 ${ngTy==='hatsuwa'?`<div class="jp" style="margin:8px 0;font-size:19px">${rubyH(esc(it.nr))}</div><div class="tag">${esc(it.x)}</div>`:''}
 ${(ngTy==='kadai'||ngTy==='point')&&ngAns!==null?`<div class="jp" style="margin:8px 0">${rubyH(esc(it.nr))}</div>`:''}
 <div class="opts" style="display:grid;gap:8px;margin-top:10px">${it.or.map((o,j)=>`<button class="btn jp${ngAns===null?'':j===it.a?' qok':j===ngAns?' qno':''}" data-o="${j}" style="justify-content:flex-start">${ngAns===null&&(ngTy==='hatsuwa'||ngTy==='sokuji')?'Câu '+(j+1):(j+1)+'. '+rubyH(esc(o))}</button>`).join('')}</div>
 ${ngAns!==null?`<div style="margin-top:10px"><b>${ngAns===it.a?'Đúng rồi.':'Chưa đúng.'}</b> ${esc(it.x)}</div><details open style="margin-top:6px"><summary class="tag">Lời bài nghe</summary>${it.L.map(([sp,t,r])=>`<div class="jp">${sp==='M'?'男':'女'}：${rubyH(esc(r))}</div>`).join('')}</details>`:''}
 <div class="row" style="margin-top:12px"><button class="btn" id="ngPrev2">← Bài trước</button><button class="btn" id="ngNext2">Bài sau →</button></div></div>`:'<p>Chưa có bài.</p>'}`}
function bindNgDe(){$('#nghe-de').onclick=e=>{const l=e.target.closest('#ngLv button');if(l){ngLv=+l.dataset.l;store.set('tvb-nglv',ngLv);ngI=0;ngAns=null;paintNgDe();return}
 const t=e.target.closest('#ngTy button');if(t){ngTy=t.dataset.t;store.set('tvb-ngty',ngTy);ngI=0;ngAns=null;paintNgDe();return}
 const r=e.target.closest('#ngR button');if(r){ngRate=+r.dataset.r;paintNgDe();return}
 const list=ngList();const [it,idx]=list[ngI]||[];
 if(e.target.closest('#ngPlay')){const b=e.target.closest('#ngPlay');b.textContent='Đang phát…';const seq=[];playItemRate(it,ngRate,()=>{b.textContent='▶ Nghe lại'});markSkill('nghe');return}
 const o=e.target.closest('[data-o]');if(o&&ngAns===null){ngAns=+o.dataset.o;if(ngAns===it.a){const s=new Set(store.get('tvb-lbok',[]));s.add(idx);store.set('tvb-lbok',[...s])}else addWrong({k:it.ty,l:idx},'nghe');paintNgDe();return}
 if(e.target.closest('#ngNext2')){stopVoice();ngI=(ngI+1)%list.length;ngAns=null;paintNgDe();return}
 if(e.target.closest('#ngPrev2')){stopVoice();ngI=(ngI-1+list.length)%list.length;ngAns=null;paintNgDe()}}}
function playItemRate(it,rate,onend){const keep=playLines;const seq=[];if(it.ty==='kadai'||it.ty==='point'){seq.push(['F',it.n]);it.L.forEach(x=>seq.push([x[0],x[1]]));seq.push(['F',it.n])}else if(it.ty==='hatsuwa'){seq.push(['F',it.n]);it.o.forEach((x,j)=>seq.push(['M',(j+1)+'。'+x]))}else{seq.push([it.L[0][0],it.L[0][1]]);it.o.forEach((x,j)=>seq.push([it.L[0][0]==='M'?'F':'M',(j+1)+'。'+x]))}playLines(seq,rate,onend)}

/* ---------- ÔN HÔM NAY (hub) ---------- */
function wrongItem(x){const q=x.q;
 if(q.k==='mc')return{q:q.q,o:q.o,a:q.a,exp:q.exp,say:q.say,auto:false,wkey:x.key};
 if(q.k==='doku'&&window.__RB){const r=window.__RB[q.r],qq=r.q[q.qi];return{q:`<div class="card jp" style="white-space:pre-wrap;font-size:17px;line-height:1.9">${rubyH(esc(r.p))}</div><div class="jp" style="margin-top:8px">${rubyH(esc(qq[0]))}</div>`,o:qq[2].map(o=>rubyH(esc(o))),a:qq[3],exp:esc(qq[1]),wkey:x.key}}
 if(q.l!=null&&window.__LB){const it=window.__LB[q.l];return{q:`<div class="tag">${KN[it.ty]||''}</div>${it.ty==='hatsuwa'?rubyH(esc(it.nr)):''}<button class="btn" data-a="pl">▶ Phát</button>`,o:it.or.map(o=>rubyH(esc(o))),a:it.a,exp:`${esc(it.x)}<div class="jp">${it.L.map(l=>rubyH(esc(l[2]))).join('<br>')}</div>`,wkey:x.key,play:it}}
 if(q.k==='narabe')return{q:`${rubyH(esc(q.pre))} ＿ ＿ ★ ＿ ${rubyH(esc(q.post))}`,o:q.o.map(o=>rubyH(esc(o))),a:q.a,exp:`Câu đúng: ${rubyH(esc(q.full))}`,wkey:x.key};
 if(q.k==='yoho')return{q:`<b>${esc(q.w)}</b>`,o:q.o.map(o=>rubyH(esc(o))),a:q.a,wkey:x.key};
 if(q.s)return{q:H(q.s)+(q.vi?`<div class="tag" style="font-family:system-ui">${esc(q.vi)}</div>`:''),o:q.o.map(o=>q.k==='yomi'||q.k==='hyoki'?esc(o):rubyH(esc(o))),a:q.a,exp:q.vi2?esc(q.vi2):'',wkey:x.key};
 return null}
function paintHub(){let h=$('#hub');if(!h){h=document.createElement('div');h.id='hub';$('#on-tap h1').after(h)}
 const due=T.dueCount(),wr=WR().length;const learned=Object.keys(T.srs).filter(k=>T.srs[k].n>0).length;const lastW=store.get('tvb-weekly','');const wkDue=!lastW||(Date.now()-new Date(lastW))>6*864e5;
 h.innerHTML=`<div class="pbtiles" style="margin-bottom:14px">
 <button class="pbtile" data-h="cards"><span class="g">札</span><b>Thẻ đến hạn</b><span class="tag">${due} thẻ: từ, kanji, ngữ pháp</span></button>
 <button class="pbtile" data-h="wrong"><span class="g">✗</span><b>Câu đã làm sai</b><span class="tag">${wr} câu · làm đúng 2 lần thì bỏ khỏi danh sách</span></button>
 <button class="pbtile" data-h="mix"><span class="g">混</span><b>Kiểm tra trộn</b><span class="tag">15 câu từ những thẻ đã ôn (${learned})</span></button>
 <button class="pbtile${wkDue?' gram':''}" data-h="week"><span class="g">週</span><b>Kiểm tra tuần</b><span class="tag">${wkDue?'Đến lúc làm rồi · ':''}30 câu từ mọi bài đã xong</span></button></div><div id="hubBox"></div>`}
function hubMix(n,box,title,onDone){const keys=Object.keys(T.srs).filter(k=>T.srs[k].n>0||n>15);const qs=[];
 const vs=keys.filter(k=>!/^[KG]:/.test(k)).map(k=>VOC.find(v=>v.w===k)).filter(Boolean);
 const ks=keys.filter(k=>k.startsWith('K:')).map(k=>KMAP[k.slice(2)]).filter(Boolean);
 const gs=keys.filter(k=>k.startsWith('G:')).map(k=>GMAP[k.slice(2)]).filter(Boolean);
 const doneG=GRM.filter(g=>T.done.has(g.les-1));const gAll=[...new Set([...gs,...doneG])];
 const doneV=[...T.done].flatMap(i=>LV[i]||[]);const vAll=[...new Set([...vs,...(n>15?doneV:[])])];
 pick(vAll,Math.round(n*.55)).forEach((v,k)=>qs.push(vQ(v,['mean','read','listen','vi2jp'][k%4],vAll.length>12?vAll:null)));
 pick(ks,Math.round(n*.15)).forEach(k=>{const ds=pick(KAN.filter(x=>x.c!==k.c&&x.lv===k.lv),3);const o=shuf([k,...ds]);qs.push({q:`<div style="font-size:56px;font-weight:700;text-align:center">${k.c}</div>`,o:o.map(x=>`<span style="font-family:system-ui">${esc(x.hv)} · ${esc(x.vi)}</span>`),a:o.indexOf(k),exp:`${k.c}: ${esc(k.vi)}`})});
 const ge=[];gAll.forEach(g=>g.E.forEach((_,j)=>ge.push([g,j])));pick(ge,n-qs.length).forEach(([g,j])=>qs.push(gQ(g,j)));
 if(qs.length<4){box.innerHTML='<div class="card">Chưa đủ dữ liệu. Học và ôn vài thẻ, hoặc xong một bài trên Lộ trình rồi quay lại nhé.</div>';return}
 qs.forEach(q=>{if(!q.raw)q.raw={k:'mc',q:q.q,o:q.o,a:q.a,exp:q.exp,say:q.say}});
 runQuiz(box,shuf(qs).slice(0,n),{title,src:'tron',onDone})}
function bindHub(){$('#on-tap').addEventListener('click',e=>{const b=e.target.closest('[data-h]');if(!b)return;const box=$('#hubBox');const k=b.dataset.h;
 if(k==='cards'){box.innerHTML='';$('#flash').scrollIntoView({behavior:'smooth'});return}
 if(k==='wrong'){const go=()=>{const items=WR().slice(-20).map(wrongItem).filter(Boolean);if(!items.length){box.innerHTML='<div class="card">Chưa có câu sai nào. Làm bài kiểm tra hoặc đề thi thử, câu sai sẽ vào đây.</div>';return}
   runQuiz(box,shuf(items),{title:'Câu đã làm sai',onDone:()=>{paintHub()}});box.addEventListener('click',ev=>{const p=ev.target.closest('[data-a=pl]');if(!p)return;const it=items.find(x=>x.play&&box.querySelector('.qbody').contains(p));if(it)playItemRate(it.play,.9)})};
  if(WR().some(x=>x.q.l!=null||x.q.k==='doku')&&!window.__LB)need('tests').then(go);else go();return}
 if(k==='mix'){hubMix(15,box,'Kiểm tra trộn',()=>{markSkill('tu')});return}
 if(k==='week'){hubMix(30,box,'Kiểm tra tuần',()=>{store.set('tvb-weekly',todayS());markSkill('tu');markSkill('np');paintHub()})}})}

/* ---------- CÔNG CỤ ---------- */
let toolTab=store.get('tvb-tooltab','rec'),toolSrc=null,recI=0,rec=null,recChunks=[],recURL=null,recMime='';
function recSents(){if(toolSrc&&toolSrc.d!=null&&DLG[toolSrc.d])return DLG[toolSrc.d].L.map(x=>({jp:x[2],r:x[1],vi:x[3],sp:x[0]==='A'?'M':'F',src:'Bài '+(toolSrc.d+1)}));
 const out=[];Object.keys(DLG).forEach(i=>DLG[i].L.forEach(x=>out.push({jp:x[2],r:x[1],vi:x[3],sp:x[0]==='A'?'M':'F',src:'Bài '+(+i+1)})));return out}
function examDate(){return store.get('tvb-exam',{d:'',lv:5})}
function paintTools(){const v=$('#cong-cu');if(!v)return;
 const tabs=[['rec','Ghi âm nói theo'],['diary','Nhật ký'],['plan','Kế hoạch thi'],['stat','Thống kê'],['off','Dùng offline']];
 let body='';
 if(toolTab==='rec'){const ss=recSents();if(recI>=ss.length)recI=0;const s=ss[recI];
  body=`<p class="tag">Nghe câu mẫu, bấm Ghi âm rồi nói theo, sau đó nghe lại giọng mình và so với mẫu. Bản ghi chỉ nằm trên máy, tắt trang là mất.</p>
  <div class="seg" id="recSrc"><button data-src="all" aria-pressed="${!toolSrc}">Mọi hội thoại</button>${toolSrc?`<button aria-pressed="true">Bài ${toolSrc.d+1}</button>`:''}</div>
  <div class="card"><div class="tag">${s.src} · câu ${recI+1}/${ss.length}</div><div class="jp jt" style="font-size:24px;margin:8px 0">${rubyH(esc(s.r))}</div><div class="tag">${esc(s.vi)}</div>
  <div class="row" style="margin-top:12px"><button class="btn" id="recHear">Nghe mẫu</button><button class="btn pri" id="recGo">${rec&&rec.state==='recording'?'■ Dừng':'● Ghi âm'}</button><button class="btn" id="recMe" ${recURL?'':'disabled'}>Nghe giọng mình</button><button class="btn" id="recBoth" ${recURL?'':'disabled'}>Mẫu rồi giọng mình</button></div>
  <div class="row" style="margin-top:12px"><button class="btn" id="recPrev">← Câu trước</button><button class="btn" id="recNext">Câu sau →</button></div><audio id="recAu" hidden></audio></div>`}
 else if(toolTab==='diary'){const D=store.get('tvb-diary',{});const d=store.get('tvb-dsel',todayS());const days=Object.keys(D).sort().reverse();
  body=`<p class="tag">Mỗi ngày viết 2–3 câu tiếng Nhật về ngày của ông. Bấm “Xem cách đọc” để máy tách từ và hiện furigana, giúp phát hiện chữ gõ nhầm. Bấm “Sao chép” để dán cho thầy cô hoặc AI sửa giúp.</p>
  <div class="card"><label class="tag" for="dyDate">Ngày</label><input type="date" id="dyDate" class="inp" value="${d}" style="max-width:220px"><textarea id="dyTxt" class="inp jp" rows="5" lang="ja" placeholder="例：今日は会社で図面を描きました。">${esc(D[d]||'')}</textarea>
  <div class="row" style="margin-top:10px"><button class="btn pri" id="dySave">Lưu</button><button class="btn" id="dyFuri">Xem cách đọc</button><button class="btn" id="dyCopy">Sao chép</button><button class="btn" id="dySay">Nghe</button></div><div id="dyOut" class="jp jt" style="margin-top:10px;font-size:19px"></div></div>
  <h2>Đã viết ${days.length} ngày</h2><div>${days.slice(0,30).map(k=>`<button class="les" data-day="${k}"><span class="n" style="font-size:12px">${k.slice(8)}/${k.slice(5,7)}</span><span class="jp">${esc((D[k]||'').slice(0,60))}</span><span></span></button>`).join('')}</div>`}
 else if(toolTab==='plan'){const E=examDate();const lv=E.lv;const ls=Object.keys(lv===5?{0:1,1:1,2:1,3:1,4:1,...LMAP5,15:1}:{...LMAP4,24:1}).map(Number);const left=ls.filter(i=>!T.done.has(i));
  const days=E.d?Math.ceil((new Date(E.d)-new Date(todayS()))/864e5):null;const wk=days?Math.max(1,Math.floor(days/7)):null;
  const vl=VOC.filter(x=>x.lb===lv&&!inSrs(x.w)).length,kl=KAN.filter(k=>k.lv===lv&&!inSrs('K:'+k.c)).length,gl=GRM.filter(g=>g.lv===lv&&!inSrs('G:'+g.id)).length;
  body=`<div class="card"><div class="row" style="align-items:end"><div><label class="tag" for="exD">Ngày thi</label><input type="date" id="exD" class="inp" value="${E.d}"></div><div><div class="tag">Cấp độ</div><div class="seg" id="exLv" style="margin:4px 0 0">${[5,4].map(l=>`<button data-l="${l}" aria-pressed="${lv===l}">N${l}</button>`).join('')}</div></div></div>
  <p class="tag">JLPT ở Việt Nam thường thi 2 lần mỗi năm, vào Chủ nhật đầu tháng 7 và đầu tháng 12. Ông xem ngày chính xác và hạn đăng ký trên trang của đơn vị tổ chức thi.</p></div>
  ${days!=null?`<div class="card" style="margin-top:12px"><div class="big" style="font-size:56px">${days}</div><div>ngày nữa tới kỳ thi N${lv} (khoảng ${wk} tuần)</div>
  <h3>Còn phải học</h3><ul><li>${left.length} bài trên Lộ trình → khoảng <b>${Math.ceil(left.length/wk)}</b> bài mỗi tuần</li><li>${vl} từ N${lv} chưa đưa vào ôn → khoảng <b>${Math.ceil(vl/Math.max(1,days))}</b> từ mới mỗi ngày</li><li>${kl} chữ Hán N${lv} → <b>${Math.ceil(kl/wk)}</b> chữ mỗi tuần</li><li>${gl} mẫu ngữ pháp N${lv} → <b>${Math.ceil(gl/wk)}</b> mẫu mỗi tuần</li></ul>
  <h3>Gợi ý</h3><ul><li>${days>42?`Học hết bài trước ngày ${addDaysFrom(E.d,-42)}, để 6 tuần cuối làm đề.`:'Thời gian ngắn: ưu tiên ôn thẻ và làm đề thi thử ngay.'}</li><li>6 tuần cuối: mỗi tuần làm 2 đề thi thử có bấm giờ, xem lại câu sai.</li><li>Mỗi ngày: ôn hết thẻ đến hạn, nghe 1–2 bài trong Luyện đề nghe.</li></ul></div>`:'<p>Chọn ngày thi để app tính kế hoạch.</p>'}`}
 else if(toolTab==='stat'){const s=T.srs;const keys=Object.keys(s);const isV=k=>!/^[KG]:/.test(k);const mature=k=>s[k].iv>=21;
  const tr=mtRes();const tests=Object.values(tr);const D=store.get('tvb-diary',{});const ok=store.get('tvb-lbok',[]).length;const rd=store.get('tvb-read',[]).length;
  const row=(a,b)=>`<div style="display:flex;justify-content:space-between;gap:10px;padding:6px 0;border-bottom:1px dashed var(--rule)"><span>${a}</span><b>${b}</b></div>`;
  const ml=store.get('tvb-minlog',{});const mins=Object.values(ml).reduce((a,b)=>a+b,0);
  body=`<div class="card">${row('Bài đã xong trên Lộ trình',`${T.done.size}/${L.length}`)}${row('Từ vựng trong ôn tập',`${keys.filter(isV).length} (nhớ chắc ${keys.filter(k=>isV(k)&&mature(k)).length})`)}${row('Chữ Hán trong ôn tập',`${keys.filter(k=>k.startsWith('K:')).length}/${KAN.length}`)}${row('Mẫu ngữ pháp trong ôn tập',`${keys.filter(k=>k.startsWith('G:')).length}/${GRM.length}`)}${row('Bài nghe làm đúng',`${ok}/${(window.__LB||[]).length||318}`)}${row('Truyện đã đọc',`${rd}/${T.STORIES.length}`)}${row('Đề thi thử đã làm',`${tests.length}/20 · đạt ${tests.filter(x=>x.pass).length}`)}${row('Câu sai đang chờ ôn',WR().length)}${row('Số ngày viết nhật ký',Object.keys(D).length)}${row('Nét đã tập viết tay',store.get('tvb-hw',0))}${row('Thời gian học bằng hẹn giờ',`${mins} phút`)}</div>
  <p class="tag">“Nhớ chắc” là thẻ có lịch ôn cách nhau từ 21 ngày trở lên.</p>`}
 else if(toolTab==='off'){body=`<p>App tự lưu lại những phần ông đã mở để lần sau dùng không cần mạng. Bấm nút dưới để tải trước toàn bộ dữ liệu học (khoảng 3 MB), trừ bộ tách từ của Góc bài hát và Nhật ký (khoảng 23 MB, chỉ tải khi ông dùng tới).</p><div class="row"><button class="btn pri" id="offGo">Tải dữ liệu để dùng offline</button></div><p class="tag" id="offSt"></p>`}
 v.innerHTML=`<a class="back" href="#thu-vien">← Thư viện</a><h1>Công cụ</h1><div class="seg" id="toolTabs">${tabs.map(([k,t])=>`<button data-t="${k}" aria-pressed="${k===toolTab}">${t}</button>`).join('')}</div>${body}<details class="note" style="margin-top:22px"><summary>Nguồn dữ liệu và giới hạn của app</summary>
<p><b>Danh sách từ N5/N4:</b> danh sách không chính thức của Jonathan Waller (tanos.co.uk), qua bộ open-anki-jlpt-decks (MIT). JLPT không công bố danh sách từ, kanji, ngữ pháp chính thức.</p>
<p><b>Kanji:</b> cách đọc và số nét từ KANJIDIC (EDRDG, CC BY-SA 4.0) qua bộ kanji-data; thứ tự nét từ KanjiVG (Ulrich Apel, CC BY-SA 3.0).</p>
<p><b>Thứ hạng từ phổ biến:</b> wordfreq (Robyn Speer, CC BY-SA 4.0).</p>
<p><b>Nghĩa tiếng Việt, Hán Việt, câu ví dụ, giải thích ngữ pháp, hội thoại, truyện, bài nghe, đề thi thử:</b> Claude viết, chưa có người bản xứ kiểm tra. Cách đọc trên chữ Hán do bộ tách từ kuromoji tạo, có thể sai vài chỗ. Giọng đọc là giọng máy của thiết bị.</p>
<p><b>Chưa có:</b> thứ tự nét cho kana (chỉ có chữ mẫu mờ để tô), hình minh họa như đề thật, file nghe giọng người, chấm phát âm tự động.</p></details>`}
const addDaysFrom=(d,n)=>{const x=new Date(d);x.setDate(x.getDate()+n);return x.toLocaleDateString('vi-VN')};
async function recToggle(){if(rec&&rec.state==='recording'){rec.stop();return}
 try{const st=await navigator.mediaDevices.getUserMedia({audio:true});recMime=['audio/mp4','audio/webm','audio/ogg'].find(m=>window.MediaRecorder&&MediaRecorder.isTypeSupported&&MediaRecorder.isTypeSupported(m))||'';
  rec=new MediaRecorder(st,recMime?{mimeType:recMime}:undefined);recChunks=[];rec.ondataavailable=e=>{if(e.data.size)recChunks.push(e.data)};
  rec.onstop=()=>{st.getTracks().forEach(t=>t.stop());if(recURL)URL.revokeObjectURL(recURL);recURL=URL.createObjectURL(new Blob(recChunks,{type:recMime||'audio/webm'}));store.set('tvb-recn',(store.get('tvb-recn',0)||0)+1);markSkill('noi');paintTools()};
  rec.start();paintTools()}catch(e){toast('Không mở được micro. Cho phép app dùng micro trong cài đặt trình duyệt rồi thử lại.')}}
function bindTools(){$('#cong-cu').onclick=async e=>{const t=e.target.closest('#toolTabs button');if(t){toolTab=t.dataset.t;store.set('tvb-tooltab',toolTab);paintTools();return}
 const ss=recSents();
 if(e.target.closest('[data-src=all]')){toolSrc=null;recI=0;paintTools();return}
 if(e.target.closest('#recHear')){const s=ss[recI];playLines([[s.sp,s.jp]],.9);return}
 if(e.target.closest('#recGo')){recToggle();return}
 if(e.target.closest('#recMe')){const a=$('#recAu');a.src=recURL;a.play();return}
 if(e.target.closest('#recBoth')){const s=ss[recI];playLines([[s.sp,s.jp]],.9,()=>{const a=$('#recAu');a.src=recURL;a.play()});return}
 if(e.target.closest('#recNext')){recI=(recI+1)%ss.length;recURL=null;paintTools();return}
 if(e.target.closest('#recPrev')){recI=(recI-1+ss.length)%ss.length;recURL=null;paintTools();return}
 if(e.target.closest('#dySave')){const D=store.get('tvb-diary',{});const d=$('#dyDate').value||todayS();const txt=$('#dyTxt').value.trim();if(txt)D[d]=txt;else delete D[d];store.set('tvb-diary',D);if(txt){markSkill('viet');markStep('viet',3)}toast('Đã lưu nhật ký.');paintTools();return}
 if(e.target.closest('#dyCopy')){const txt=$('#dyTxt').value;try{await navigator.clipboard.writeText(txt);toast('Đã sao chép.')}catch(err){$('#dyTxt').select();toast('Chọn sẵn chữ rồi, ông bấm Sao chép của máy.')}return}
 if(e.target.closest('#dySay')){say($('#dyTxt').value);return}
 if(e.target.closest('#dyFuri')){const out=$('#dyOut');out.textContent='Đang tải bộ tách từ (lần đầu hơi lâu)…';try{const tk=await T.getTokenizer(()=>{});const toks=tk.tokenize($('#dyTxt').value);out.innerHTML=toks.map(x=>{const s=x.surface_form;return /[一-鿿々]/.test(s)&&x.reading&&x.reading!=='*'?`<ruby>${esc(s)}<rt>${esc(T.hira(x.reading))}</rt></ruby>`:esc(s)}).join('').replace(/\n/g,'<br>')}catch(err){out.textContent='Chưa tải được bộ tách từ. Cần mạng cho lần đầu.'}return}
 const dd=e.target.closest('[data-day]');if(dd){store.set('tvb-dsel',dd.dataset.day);paintTools();scrollTo(0,0);return}
 const xl=e.target.closest('#exLv button');if(xl){const E=examDate();E.lv=+xl.dataset.l;store.set('tvb-exam',E);paintTools();paintHome();return}
 if(e.target.closest('#offGo')){const st=$('#offSt');const files=['index.html','manifest.json','lib/pop.js','lib/app2.js?v=1212','lib/data/core.js?v=1212','lib/data/stories.js?v=1212','lib/data/extra.js?v=1212','lib/data/strokes.js?v=1212','lib/data/tests.js?v=1212','icons/icon-192.png','icons/apple-touch-icon.png'];let n=0;
  for(const f of files){try{await fetch(f,{cache:'reload'});n++;st.textContent=`Đã tải ${n}/${files.length}`}catch(err){st.textContent='Lỗi mạng, thử lại sau.';return}}
  st.textContent='Xong. Nếu trình duyệt hỗ trợ, app sẽ mở được khi không có mạng.'}};
 $('#cong-cu').addEventListener('change',e=>{if(e.target.id==='dyDate'){store.set('tvb-dsel',e.target.value);paintTools()}if(e.target.id==='exD'){const E=examDate();E.d=e.target.value;store.set('tvb-exam',E);paintTools();paintHome()}})}

/* ---------- KỆ SÁCH, MÀN HÌNH CHÍNH ---------- */
function bookP(k){const s=T.srs;const pc=(a,b)=>b?Math.round(a/b*100):0;
 if(k==='kana')return pc([0,1,2,3,4].filter(i=>T.done.has(i)).length,5);
 if(k==='voc'){const n=VOC.filter(v=>v.lb&&s[v.w]).length;return pc(n,VOC.filter(v=>v.lb).length)}
 if(k==='kanji')return pc(Object.keys(s).filter(x=>x.startsWith('K:')).length,KAN.length);
 if(k==='gram')return pc(Object.keys(s).filter(x=>x.startsWith('G:')).length,GRM.length);
 if(k==='doc')return pc(store.get('tvb-read',[]).length,T.STORIES.length);
 if(k==='nghe')return pc(store.get('tvb-lbok',[]).length,318);
 if(k==='thi')return pc(Object.keys(mtRes()).length,20);
 return null}
function paintShelf(){const B=[
 {g:'あ',t:'Kana',s:'Hiragana · Katakana đủ bảng',to:'kana',p:'kana'},
 {g:'語',t:'Từ vựng',s:`N5 → N4 · ${VOC.filter(v=>v.lb).length} từ theo bài`,to:'lo-trinh',p:'voc'},
 {g:'漢',t:'Kanji',s:`N5 → N4 · ${KAN.length} chữ, thứ tự nét`,to:'kanji',p:'kanji'},
 {g:'文',t:'Ngữ pháp',s:`N5 → N4 · ${GRM.length} mẫu`,to:'ngu-phap',p:'gram'},
 {g:'試',t:'Thi thử',s:'10 đề N5 · 10 đề N4',to:'thi-thu',p:'thi'},
 {g:'聴',t:'Luyện nghe',s:'Đề nghe 4 dạng, shadowing, nghe chép',to:'nghe',p:'nghe'},
 {g:'読',t:'Đọc',s:`${T.STORIES.length} truyện N5 → N4`,to:'doc',p:'doc'},
 {g:'頻',t:'Từ phổ biến',s:'1.000 từ hay gặp nhất',to:'pho-bien',lab:'Học theo nhóm 20 từ'},
 {g:'話',t:'Giao tiếp',s:'Hội thoại theo tình huống',to:'giao-tiep',lab:'Người Nhật nói thật'},
 {g:'具',t:'Công cụ',s:'Ghi âm, nhật ký, kế hoạch thi, thống kê',to:'cong-cu',lab:'Ghi âm · Nhật ký · Kế hoạch'},
 {g:'辞',t:'Từ điển',s:'Nhật · Việt',to:'tu-dien',lab:`${T.dict.length} từ`},
 {g:'歌',t:'Bài hát',s:'Dán lời, tách từ, tra nghĩa',to:'bai-hat',lab:'Dán lời bài hát'},
 {g:'音',t:'Âm nhạc',s:'Ban nhạc, nhạc cụ, sáng tác',to:'chu-de',tp:'am'},
 {g:'旅',t:'Du lịch',s:'Sân bay, tàu, khách sạn, đền chùa',to:'chu-de',tp:'dl'},
 {g:'史',t:'Lịch sử',s:'Thời đại, triều đình, chiến tranh',to:'chu-de',tp:'ls'},
 {g:'図',t:'Kiến trúc · BIM',s:'Bản vẽ, kết cấu, công trình',to:'chu-de',tp:'kt'}];
 T.books.splice(0,T.books.length,...B);
 $('#shelf').innerHTML=B.map((b,i)=>{const p=b.p?bookP(b.p):null;return `<button class="book" data-i="${i}"><span class="g">${b.g}</span><b>${b.t}</b><span class="tag">${b.s}</span>${p!=null?`<span class="bar" aria-hidden="true"><i style="width:${p}%"></i></span><span class="tag">${p}% ${b.p==='thi'?'đề đã làm':b.p==='nghe'?'bài nghe đã đúng':b.p==='doc'?'truyện đã đọc':b.p==='kana'?'bài đã xong':'đã đưa vào ôn'}</span>`:`<span class="tag" style="margin-top:auto">${b.lab||'Từ theo chủ đề'}</span>`}</button>`}).join('')}
function paintHome(){const E=examDate();let el=$('#examLine');if(!el){el=document.createElement('p');el.id='examLine';el.style.margin='0 0 4px';$('#todayMin').closest('p').after(el)}
 const days=E.d?Math.ceil((new Date(E.d)-new Date(todayS()))/864e5):null;el.innerHTML=days!=null&&days>=0?`Còn <b>${days} ngày</b> tới kỳ thi N${E.lv}. <a href="#cong-cu" class="linkish" data-tool="plan" style="color:var(--goldink);font-weight:600">Xem kế hoạch</a>`:`<a href="#cong-cu" class="linkish" data-tool="plan" style="color:var(--goldink);font-weight:600">Đặt ngày thi để app lên kế hoạch</a>`;
 el.querySelectorAll('[data-tool]').forEach(a=>a.onclick=()=>{toolTab='plan';store.set('tvb-tooltab','plan')});
 const wr=WR().length;let w2=$('#wrongLine');if(!w2){w2=document.createElement('p');w2.id='wrongLine';w2.style.margin='0 0 4px';el.after(w2)}w2.innerHTML=wr?`Có <b>${wr} câu</b> làm sai đang chờ ôn lại. <a href="#on-tap" class="linkish" style="color:var(--goldink);font-weight:600">Ôn ngay</a>`:'';paintShelf()}

/* ---------- khởi động ---------- */
function migrate(){if(store.get('tvb-v2'))return;
 const srs=T.srs;const sample=['水','猫','駅','先生','本','切符'];let ch=false;
 for(const k of Object.keys(srs)){const c=srs[k];if(sample.includes(k)&&!c.n&&!c.src){delete srs[k];ch=true}}if(ch){T.saveSrs();T.resetQueue();T.paintRev()}
 const d=store.get('tvb-done',null);if(d&&d.length===1&&d[0]===0){T.done.delete(0);store.set('tvb-done',[...T.done]);T.paintRoad()}
 store.set('tvb-v2',1)}
function addView(id,paint){if(!$('#'+id)){const s=document.createElement('section');s.className='view';s.id=id;$('main').appendChild(s)}if(!T.views.includes(id))T.views.push(id);VP[id]=paint}
const VP={};
function onRoute(){const h=location.hash.slice(1);if(h!=='thi-thu'&&h!=='nghe-de')stopVoice();if(VP[h])VP[h]();if(h==='thu-vien')paintHome();if(h==='on-tap')paintHub();if(h==='lo-trinh')T.paintRoad()}
function init(){
 const st=document.createElement('style');st.textContent=`.pad canvas{width:100%;max-width:300px;aspect-ratio:1;display:block;margin:6px auto 0;border:1.5px solid var(--rule);border-radius:14px;background:var(--paper);touch-action:none}
 .kstroke svg{width:120px;height:120px;background:var(--paper);border-radius:14px;border:1px solid var(--rule)}
 .kgrid button.inrev{border-color:var(--gold);border-width:2px}
 .tq .seg button{text-align:left;font-family:var(--jp);font-size:17px}
 .tq u{text-decoration-thickness:2px;text-underline-offset:4px}
 #thi-thu h3{font-size:16px;color:var(--goldink)}
 .ent .jt{font-size:17px}
 .gpt .lv{vertical-align:middle}`;document.head.appendChild(st);
 addView('kanji',()=>{if(!window.__KS){paintKanji();need('strokes').then(()=>{if(location.hash==='#kanji')paintKjBox()})}else paintKanji()});
 addView('ngu-phap',paintGram);addView('bai',paintLesson);addView('thi-thu',paintTests);addView('nghe-de',paintNgDe);addView('cong-cu',paintTools);VP.kana=paintKana;
 bindKana();bindKanji();bindGram();bindLesson();bindTests();bindNgDe();bindTools();bindHub();
 // nút sang luyện đề nghe trong trang Luyện nghe
 const ng=$('#nghe h1');if(ng&&!$('#toNgDe')){const a=document.createElement('a');a.id='toNgDe';a.className='btn pri';a.href='#nghe-de';a.textContent='Luyện đề nghe JLPT (318 bài) →';a.style.margin='0 0 12px';ng.after(a)}
 $('#shelf').onclick=e=>{const el=e.target.closest('.book');if(!el)return;const b=T.books[el.dataset.i];if(b.tp)T.setTopic(b.tp);location.hash=b.to};
 // ghi phút học mỗi ngày
 const raw=store.set;store.set=function(k,v){if(k==='tvb-min'&&v&&v.d){const ml=store.get('tvb-minlog',{});ml[v.d]=v.m;raw.call(store,'tvb-minlog',ml)}return raw.apply(store,arguments)};
 migrate();paintKana();paintHome();
 addEventListener('hashchange',onRoute);T.route();onRoute();
 if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(()=>{});
 T.openLesson=openLesson;T.markSkill=markSkill;window.TV2={openLesson,openKanji,LV,LK,runQuiz,paintTests,startTest,mixQuiz,need}}
try{init()}catch(e){console.error(e);toast('Lỗi khởi động phần học: '+e.message)}
})();
