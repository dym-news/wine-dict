/* ===== 도구 ===== */
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const won=n=>n==null?'확인 안 됨':n>=1e6?Math.round(n/1e4).toLocaleString()+'만원':n>=1e4?(Math.round(n/1e3)/10).toLocaleString()+'만원':Math.round(n).toLocaleString()+'원';
const med=a=>{if(!a.length)return null;a=[...a].sort((x,y)=>x-y);const m=a.length>>1;return a.length%2?a[m]:(a[m-1]+a[m])/2};
const quant=(a,q)=>{a=[...a].sort((x,y)=>x-y);const p=(a.length-1)*q,i=Math.floor(p);return a[i]+(a[Math.min(i+1,a.length-1)]-a[i])*(p-i)};
const nice=n=>{const u=n>=1e6?1e4:n>=1e5?1e3:n>=1e4?500:100;return Math.round(n/u)*u};
const ymd=()=>{const d=new Date();return new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,10)};
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const ymKo=s=>{const[y,m]=s.split('-');return`${y}년 ${+m}월`};
const SYM={KRW:'원',USD:'$',EUR:'€',JPY:'¥',GBP:'£',AUD:'A$',VND:'₫'};
const CUR={KRW:'원',USD:'달러 $',EUR:'유로 €',JPY:'엔 ¥',GBP:'파운드 £',AUD:'호주 달러 A$',VND:'베트남 동 ₫'};
const cur=(n,c)=>c==='KRW'?Math.round(n).toLocaleString()+'원':SYM[c]+n.toLocaleString(undefined,{maximumFractionDigits:2});
const CH={국내:['--kr','국내'],면세:['--df','면세'],해외:['--ov','해외']};
function toast(t){const e=$('#toast');e.textContent=t;e.style.display='block';clearTimeout(toast.t);toast.t=setTimeout(()=>e.style.display='none',2600)}

/* ===== 저장: 이 기기 안에만 저장합니다 ===== */
const FX0={USD:1337.15,EUR:1427.41,JPY:8.2622,GBP:1705.94,AUD:870.03,VND:.051557,date:'2026-12-24'};
const DEF={logs:[],todo:[],prices:[],fav:[],cellar:[],fx:FX0};
let DB=JSON.parse(JSON.stringify(DEF)),idb=null,volatile=false;
const Store={
  open(){return new Promise(ok=>{let r;const fail=()=>{volatile=true;ok()};
    try{r=indexedDB.open('wine-dict',1)}catch(e){return fail()}
    r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onerror=fail;
    r.onsuccess=()=>{idb=r.result;const q=idb.transaction('kv').objectStore('kv').get('db');q.onsuccess=()=>{if(q.result){DB={...DEF,...q.result};DB.fx={...FX0,...DB.fx}}ok()};q.onerror=fail}})},
  save(){if(!idb)return Promise.resolve(false);return new Promise(ok=>{const t=idb.transaction('kv','readwrite');t.objectStore('kv').put(DB,'db');t.oncomplete=()=>ok(true);t.onerror=t.onabort=()=>{toast('저장하지 못했습니다. 저장 공간을 확인해 주세요.');ok(false)}})}
};
const krw=(p,c)=>c==='KRW'?p:p*DB.fx[c];

/* ===== 와인 데이터 ===== */
const byId=Object.fromEntries(WINES.map(w=>[w.id,w]));
const TYPE_KO={R:'레드',W:'화이트',O:'로제',S:'스파클링',D:'스위트',F:'주정강화'};
const BANDS=['','10만원 미만','10~20만원','20~50만원','50~100만원','100만원 이상'];
const DSQ='https://dailyshot.co/m/search/result?q=';  // ~로 시작하는 출처는 데일리샷 검색 결과
const pricesOf=w=>w.p.map(([s,v,p,u])=>({...SRC[s],v,p,url:u?u[0]==='~'?DSQ+encodeURIComponent(u.slice(1)):u:SRC[s].url})).concat(DB.prices.filter(x=>x.wid===w.id).map(x=>({...x,mine:true,kind:'내가 본 가격',seller:x.seller||'직접 입력'})));
const monthsAgo=ym=>{const[y,m]=ym.split('-').map(Number),d=new Date();return(d.getFullYear()-y)*12+d.getMonth()+1-m};
const REC=24;                                   // 최근 몇 개월을 '지금 시세'로 볼지
const homePrices=w=>pricesOf(w).filter(x=>x.ch==='국내'&&monthsAgo(x.ym)<=REC);
const rep=w=>med(homePrices(w).map(x=>x.p));      // 국내 대표가(가운데 값)
/* 연도별 가격: 연도가 적힌 가격이 두 해 이상이면 가장 최근에 본 가격의 가운데 값을 보여줍니다. 국내가가 있으면 국내가를 씁니다 */
const byVintage=w=>{const m={};pricesOf(w).filter(x=>/^\d{4}$/.test(x.v)&&x.ch!=='면세').forEach(x=>(m[x.v]??=[]).push(x));const a=Object.entries(m).sort((x,y)=>y[0]-x[0]).map(([v,p])=>{const h=p.filter(x=>x.ch==='국내'),q=h.length?h:p,ym=q.map(x=>x.ym).sort().pop(),n=q.filter(x=>x.ym===ym);return{v,p:med(n.map(x=>krw(x.p,x.cur))),ym,t:h.length?'국내':n.every(x=>x.kind==='경매')?'해외 경매':'해외'}});return a.length>1?a:[]};
const VTOP=8;                                   // 연도별 가격에서 처음에 펼쳐 둘 줄 수
const vrow=a=>a.map(x=>`<tr><td>${x.v}년산</td><td><span class="xs">${x.t} · ${x.ym.replace('-','.')}</span></td><td style="text-align:right;white-space:nowrap"><b>${x.t==='국내'?'':'약 '}${won(x.p)}</b></td></tr>`).join('');
const vMax=w=>{const y=pricesOf(w).filter(x=>x.ch==='국내'&&x.v&&monthsAgo(x.ym)<=REC).sort((a,b)=>b.p-a.p);return y.length>1&&y.some(x=>x.v!==y[0].v&&x.p<y[0].p)&&!y.some(x=>x.v!==y[0].v&&x.p===y[0].p)?y[0]:null};
/* 목록에 보일 값: 최근 국내가가 없으면 옛 국내가, 그것도 없으면 해외·경매가 */
const shown=w=>{const r=rep(w);if(r)return[r,''];const ps=pricesOf(w),o=ps.filter(x=>x.ch==='국내').sort((a,b)=>b.ym.localeCompare(a.ym))[0];if(o)return[o.p,o.ym.replace('-','.')+' 국내'];const f=ps.filter(x=>x.ch==='해외');return f.length?[med(f.map(x=>krw(x.p,x.cur))),f.every(x=>x.kind==='경매')?'해외 경매':'해외']:[null,'']};
/* 싼 편/비싼 편 기준: 가격 4개 이상이면 하위·상위 1/4(판매처 3곳 미만이면 '대략'), 부족하면 실제 가격 범위에 15% 여유 */
function basis(w,v){
  let a=homePrices(w),same=v?a.filter(x=>x.v===v):[];
  if(same.length)a=same;
  if(!a.length)return null;
  const p=a.map(x=>x.p),sellers=new Set(a.map(x=>x.seller.split(' ')[0])).size,many=p.length>=4,firm=many&&sellers>=3;
  return{lo:nice(many?quant(p,.25):Math.min(...p)*.85),hi:nice(many?quant(p,.75):Math.max(...p)*1.15),n:p.length,sellers,many,firm,same:same.length>0};
}
const overseas=w=>pricesOf(w).filter(x=>x.ch==='해외'&&x.kind!=='경매'&&monthsAgo(x.ym)<=36);

/* ===== 검색: 된소리·거센소리·띄어쓰기 차이를 무시합니다 ===== */
const JA={'ᄁ':'ᄀ','ᄏ':'ᄀ','ᄄ':'ᄃ','ᄐ':'ᄃ','ᄈ':'ᄇ','ᄑ':'ᄇ','ᄍ':'ᄌ','ᄎ':'ᄌ','ᄊ':'ᄉ','ᅢ':'ᅦ','ᅤ':'ᅨ','ᅬ':'ᅦ','ᅰ':'ᅦ','ᅫ':'ᅦ'};
const norm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f\s'’.,·()\-&]/g,'').replace(/[\u1100-\u11ff]/g,c=>JA[c]||c);
WINES.forEach(w=>{w.k0=norm(w.ko+'|'+w.en);w.k1=norm([w.ko,w.en,w.al].join(' '));w.k2=norm([w.c,w.r,w.g,TYPE_KO[w.t],STYLES[w.st].n].join(' '))});
const grams=s=>{const r=new Set();for(let i=0;i<s.length-2;i++)r.add(s.slice(i,i+3));return r};
function search(q){
  const ts=q.trim().split(/\s+/).map(norm).filter(Boolean),all=norm(q);if(!ts.length)return{hit:WINES,near:[]};
  const hit=WINES.map(w=>{let s=w.k1.includes(all)?100:0;if(w.k0.includes(all))s+=50;for(const t of ts){if(w.k1.includes(t))s+=10;else if(w.k2.includes(t))s+=3;else if(!s)return[0,w];else if(s<100)return[0,w]}return[s,w]}).filter(x=>x[0]).sort((a,b)=>b[0]-a[0]).map(x=>x[1]);
  if(hit.length)return{hit,near:[]};
  const g=grams(all);const near=WINES.map(w=>{const h=grams(w.k1);let c=0;g.forEach(x=>h.has(x)&&c++);return[c/(g.size||1),w]}).filter(x=>x[0]>=.4).sort((a,b)=>b[0]-a[0]).slice(0,4).map(x=>x[1]);
  return{hit:[],near};
}

/* ===== 보유 중 ===== */
const haveN=id=>DB.cellar.reduce((s,c)=>s+(c.wid===id?c.n:0),0);

/* ===== 화면 조각 ===== */
const rowHtml=(w,extra,price,note)=>{let p=price;const hv=haveN(w.id);if(p===undefined)[p,note]=shown(w);return`<li><a class="w" href="#/w/${w.id}">${bottle(w)}<span class="grow"><b>${esc(w.ko)}</b><span class="m">${hv?`<em class="own">보유 ${hv}병</em>`:''}${extra||(F.sort==='mag'&&w.rv&&!location.hash.startsWith('#/w')?`<em class="vv num">전문지 ${Math.round(w.rv[1])}점</em>`:w.vv?`<em class="vv num">비비노 ${w.vv.toFixed(1)}</em>`:'')+esc(w.c+' · '+w.r)}</span></span><span class="p num">${p?won(p):'<span class="xs">가격 미확인</span>'}${note?`<span class="xs">${note}</span>`:''}</span></a></li>`};
const shelf=a=>a.length?`<div class="shelf">${a.map(w=>{const[p,n]=shown(w);return`<a href="#/w/${w.id}"><span class="bx">${bottle(w)}</span><b>${esc(w.ko)}</b><span class="num">${p?won(p):'가격 미확인'}${n?`<br>${n}`:''}</span></a>`}).join('')}</div>`:'';
const stars=n=>`<span class="st" aria-label="별점 ${n}점">${'★'.repeat(n)}</span><span class="st0" aria-hidden="true">${'★'.repeat(5-n)}</span>`;
const pm=(id,step)=>[`<button type="button" class="pm" data-step="-${step}" data-for="${id}" aria-label="줄이기">${ic('minus')}</button>`,`<button type="button" class="pm" data-step="${step}" data-for="${id}" aria-label="늘리기">${ic('plus')}</button>`];
const stepper=(id,val,step,unit,min=0,max='')=>`<div class="step">${pm(id,step)[0]}<input type="number" inputmode="decimal" id="${id}" value="${val}" min="${min}" max="${max}" step="any" placeholder="0" aria-label="${unit}">${pm(id,step)[1]}</div>`;
const shape=(ch,x,y,r=5)=>{const c=`var(${CH[ch][0]})`,s=`fill="${c}" stroke="var(--card)" stroke-width="2"`;return ch==='국내'?`<circle cx="${x}" cy="${y}" r="${r+1}" ${s}/>`:ch==='면세'?`<rect x="${x-r}" y="${y-r}" width="${2*r}" height="${2*r}" rx="1" ${s}/>`:`<path d="M${x} ${y-r-1.5}L${x+r+1.5} ${y+r}L${x-r-1.5} ${y+r}Z" ${s}/>`};
const legend=chs=>`<div class="leg">${chs.map(c=>`<span><svg viewBox="0 0 14 14">${shape(c,7,7,4.5)}</svg>${c}</span>`).join('')}</div>`;
/* 위 막대: 화살표 버튼, 내려가면 제목이 나타남 */
const bar=(t,sub='',right='',h1=true)=>`<header class="bar band"><button class="ib" id="bk" aria-label="뒤로">${ic('back')}</button><span class="bt" aria-hidden="true">${esc(t)}</span>${right||'<span class="ib"></span>'}</header>${h1?`<div class="hd band"><h1>${esc(t)}</h1>${sub?`<p>${sub}</p>`:''}</div>`:''}`;
const top1=(t,sub='',right='')=>`<div class="hd top band">${right?`<div class="row btw"><h1>${t}</h1>${right}</div>`:`<h1>${t}</h1>`}${sub?`<p>${sub}</p>`:''}</div>`;
const tabs=(arr,on,base)=>`<div class="tabs band" role="group">${arr.map(x=>`<button data-tab="${esc(base+encodeURIComponent(x))}" aria-pressed="${x===on}">${esc(x)}</button>`).join('')}</div>`;
const bindTabs=()=>{$$('[data-tab]').forEach(b=>b.onclick=()=>swap(b.dataset.tab));const s=$('.tabs [aria-pressed=true]');if(s)s.parentNode.scrollLeft=s.offsetLeft-60};
const tasteBars=(x,names)=>`<div class="taste">${names.map((n,i)=>`<div><b>${n}</b><span class="tk" role="img" aria-label="${n} 5단계 중 ${x[i]}" style="--v:${x[i]*20}%"><i></i></span><em>${x[i]} ${['없음','낮음','약간 낮음','보통','높음','매우 높음'][x[i]]}</em></div>`).join('')}</div>`;
const strip=y=>`<div class="vt num">${y.map(([y,s])=>`<div class="${s>=95?'a':s>=90?'m':''}"><b>${s}</b>'${String(y).slice(2)}</div>`).join('')}</div>`;
const vKey=`<div class="key"><span><i style="background:var(--h1)"></i>95점 이상</span><span><i style="background:var(--h2)"></i>90~94점</span><span><i style="background:var(--h3)"></i>90점 미만</span></div>`;

/* ===== 아래에서 올라오는 고르기 창 (휴대폰 뒤로 버튼으로도 닫힘) ===== */
let dlg=null;
function sheet(title,opts,val,pick,extra=''){
  const d=document.createElement('dialog');d.setAttribute('aria-label',title);
  d.innerHTML=`<div class="sh"><h2>${esc(title)}</h2><button class="ib" data-close aria-label="닫기">${ic('x')}</button></div><div class="op" role="listbox">${opts.map((o,i)=>`<button role="option" data-i="${i}" aria-selected="${String(o.v)===String(val)}" ${o.n===0&&String(o.v)!==String(val)?'disabled':''}>${esc(o.t)}${o.n!=null?`<span class="num">${o.n}</span>`:''}${String(o.v)===String(val)?ic('check'):''}</button>`).join('')}</div>${extra}`;
  document.body.append(d);dlg=d;d.showModal();try{history.pushState({i:idx,sheet:1},'')}catch(e){d.solo=1}
  d.oncancel=e=>{e.preventDefault();shut()};
  d.onclick=e=>{const b=e.target.closest('[data-i]');if(b){shut();pick(opts[b.dataset.i].v)}else if(e.target===d||e.target.closest('[data-close]'))shut()};
  return d;
}
function shut(){if(!dlg)return;const d=dlg;dlg=null;d.close();d.remove();if(!d.solo)history.back()}
/* 기본 드롭다운을 고르기 창으로 바꿉니다 */
function enhance(){$$('select').forEach(s=>{if(s.btn)return;const b=s.btn=document.createElement('button');b.type='button';b.className='sel';b.innerHTML=`<span></span>${ic('down')}`;s.after(b);b.setAttribute('aria-haspopup','listbox');b.onclick=()=>sheet(s.dataset.t||s.getAttribute('aria-label')||'고르기',[...s.options].map(o=>({v:o.value,t:o.dataset.l||o.text})),s.value,v=>{s.value=v;s.dispatchEvent(new Event('change',{bubbles:true}))})});syncSel()}
const syncSel=()=>$$('select').forEach(s=>s.btn&&(s.btn.firstChild.textContent=s.selectedOptions[0]?.text||''));
document.addEventListener('change',syncSel);

/* ===== 1. 찾기 ===== */
const VMIN=4;                                    // '비비노 4.0+' 버튼 기준
const F={own:false,viv:false,q:'',band:0,type:'',country:'',sort:'band'},SORTS={band:'가격대순',low:'낮은 가격순',high:'높은 가격순',viv:'비비노 평점순',mag:'전문지 점수순',name:'이름순'};
const pass=(w,skip)=>(!F.own||haveN(w.id)>0)&&(!F.viv||w.vv>=VMIN)&&(skip==='band'||!F.band||w.b===F.band)&&(skip==='type'||!F.type||w.t===F.type)&&(skip==='country'||!F.country||w.c===F.country);
function vHome(){
  $('#app').innerHTML=`<div class="hd top band" style="padding-bottom:6px"><div class="row btw"><h1>와인 백과사전</h1>${cmpBtn()}</div></div>
  <div class="find band"><label class="sf">${ic('search')}<input type="search" id="q" placeholder="이름, 산지, 품종으로 찾기" value="${esc(F.q)}" aria-label="와인 검색" autocomplete="off" enterkeyhint="search"><button class="x" id="qx" type="button" aria-label="지우기">${ic('x')}</button></label></div>
  <div class="kinds band">${Object.entries(TYPE_KO).map(([k,v])=>`<button data-type="${k}">${glass(k)}${v}</button>`).join('')}</div>
  <div class="fbar" id="fb"></div><div id="res"></div>`;
  $('#q').oninput=e=>{F.q=e.target.value;drawList()};$('#q').onkeydown=e=>{if(e.key==='Enter')e.target.blur()};
  $('#qx').onclick=e=>{e.preventDefault();$('#q').value=F.q='';drawList();$('#q').focus()};
  $$('[data-type]').forEach(b=>b.onclick=()=>{F.type=F.type===b.dataset.type?'':b.dataset.type;drawList()});drawList();
}
function drawFilters(hit){
  const n=(k,v)=>hit.filter(w=>pass(w,k)&&(!v||(k==='band'?w.b:w.c)===v)).length;
  $('.kinds').classList.toggle('pick',!!F.type);$$('[data-type]').forEach(b=>b.setAttribute('aria-pressed',F.type===b.dataset.type));
  const up=()=>{drawList();toList()},on=F.band||F.country||F.type||F.sort!=='band'||F.own||F.viv;
  $('#fb').innerHTML=`${on?`<button class="fc re" id="clr0" aria-label="조건 모두 풀기">${ic('reset')}</button>`:''}<button class="fc pl ${F.viv?'on':''}" id="fV" aria-pressed="${F.viv}">비비노 ${VMIN.toFixed(1)}+</button><button class="fc ${F.band?'on':''}" id="fB">${F.band?BANDS[F.band]:'가격'}${ic('down')}</button><button class="fc ${F.country?'on':''}" id="fC">${F.country||'나라'}${ic('down')}</button><button class="fc ${F.sort!=='band'?'on':''}" id="fS">${SORTS[F.sort]}${ic('down')}</button>${DB.cellar.length?`<button class="fc pl ${F.own?'on':''}" id="fO" aria-pressed="${F.own}">보유 중</button>`:''}`;
  $('#fV').onclick=()=>{F.viv=!F.viv;up()};
  if($('#fO'))$('#fO').onclick=()=>{F.own=!F.own;up()};
  if(on)$('#clr0').onclick=clearF;
  $('#fB').onclick=()=>sheet('가격',[{v:0,t:'전체',n:n('band',0)},...[1,2,3,4,5].map(b=>({v:b,t:BANDS[b],n:n('band',b)}))],F.band,v=>{F.band=v;up()});
  $('#fC').onclick=()=>sheet('나라',[{v:'',t:'전체',n:n('country','')},...[...new Set(WINES.map(w=>w.c))].map(c=>({v:c,t:c,n:n('country',c)})).sort((a,b)=>b.n-a.n)],F.country,v=>{F.country=v;up()});
  $('#fS').onclick=()=>sheet('정렬',Object.entries(SORTS).map(([v,t])=>({v,t})),F.sort,v=>{F.sort=v;up()});
}
const clearF=()=>{Object.assign(F,{own:false,viv:false,band:0,type:'',country:'',sort:'band'});drawList()};
const toList=()=>{const y=$('.kinds').offsetTop+$('.kinds').offsetHeight-64;if(scrollY>y)scrollTo(0,y)};
function drawList(){
  const {hit,near}=search(F.q);let a=hit.filter(w=>pass(w));drawFilters(hit);
  const v=w=>shown(w)[0]??9e9;if(F.sort==='low')a=[...a].sort((x,y)=>v(x)-v(y));if(F.sort==='high')a=[...a].sort((x,y)=>(shown(y)[0]??0)-(shown(x)[0]??0));if(F.sort==='viv')a=[...a].sort((x,y)=>(y.vv||0)-(x.vv||0));if(F.sort==='mag')a=[...a].sort((x,y)=>(y.rv?.[1]||0)-(x.rv?.[1]||0));if(F.sort==='name')a=[...a].sort((x,y)=>x.ko.localeCompare(y.ko,'ko'));
  const q=F.q.trim(),el=$('#res');
  const add=`<section class="sec"><h2>찾는 와인이 없나요?</h2><p class="sm mut">적어 두면 나중에 사전에 넣을 수 있습니다.</p><a class="btn full" href="#/todo/new/${encodeURIComponent(q)}">추가할 목록에 적기</a></section>`;
  if(!a.length){const other=hit.length;el.innerHTML=`<div class="empty">${glass('W')}<b>${other?'조건에 맞는 와인이 없습니다':`'${esc(q)}' 검색 결과가 없습니다`}</b>${other?`가격·종류·나라 조건을 풀면 ${other}종이 있습니다.<button class="btn" id="clr" style="margin:16px auto 0">조건 풀기</button>`:near.length?'혹시 이 와인인가요?':''}</div>${near.length?`<ul class="list">${near.map(w=>rowHtml(w)).join('')}</ul>`:''}${add}`;
    if(other)$('#clr').onclick=clearF;return}
  const cap='<span class="xs">국내 대표가 · 750ml</span>',ul=x=>`<ul class="list">${x.map(w=>rowHtml(w)).join('')}</ul>`;
  el.innerHTML=(F.sort==='band'&&!q?[1,2,3,4,5].map(b=>[b,a.filter(w=>w.b===b)]).filter(x=>x[1].length).map(([b,x],i)=>`<div class="lh"><h2>${BANDS[b]} <span class="sm mut num" style="font-family:var(--body);font-weight:500;letter-spacing:0">${x.length}</span></h2>${i?'':cap}</div>${ul(x)}`).join(''):`<div class="lh"><span class="sm mut num">${a.length}종</span>${cap}</div>${ul(a)}`)+(q?add:'');
}

/* ===== 2. 와인 카드 ===== */
function timeChart(w,ps,bs){
  const t=x=>{const[y,m]=x.ym.split('-').map(Number);return y+(m-.5)/12};
  const months=new Set(ps.map(x=>x.ym));
  const W=Math.min(680,document.documentElement.clientWidth)-40,H=220,L=46,R=14,T=14,B=30;
  const vals=ps.map(x=>krw(x.p,x.cur)),ymax=Math.max(...vals,bs?bs.hi:0)*1.08,mag=10**Math.floor(Math.log10(ymax/4)),stp=[1,2,2.5,5,10].map(k=>k*mag).find(k=>ymax/k<=4.6),top=Math.ceil(ymax/stp)*stp;
  let x0=Math.min(...ps.map(t)),x1=Math.max(...ps.map(t));if(x1-x0<.5){x0-=.25;x1+=.25}else{const g=(x1-x0)*.05;x0-=g;x1+=g}
  const X=v=>L+(v-x0)/(x1-x0)*(W-L-R),Y=v=>T+(1-v/top)*(H-T-B);
  let g='';for(let v=0;v<=top+1;v+=stp)g+=`<line x1="${L}" x2="${W-R}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)"/><text x="${L-6}" y="${Y(v)+4}" text-anchor="end">${v?won(v).replace('원',''):'0'}</text>`;
  if(bs){const x24=Math.max(L,X((()=>{const d=new Date();return d.getFullYear()+d.getMonth()/12-2})()));g=`<rect x="${x24}" width="${W-R-x24}" y="${Y(bs.lo)}" height="${Y(0)-Y(bs.lo)}" fill="var(--cheap-bg)"/><rect x="${x24}" width="${W-R-x24}" y="${T}" height="${Math.max(0,Y(bs.hi)-T)}" fill="var(--high-bg)"/>`+g+`<text x="${W-R-4}" y="${Y(0)-6}" text-anchor="end" class="z">싼 편</text>${Y(bs.hi)-T>16?`<text x="${W-R-4}" y="${T+13}" text-anchor="end" class="z">비싼 편</text>`:''}`}
  const ys=[...new Set(ps.map(x=>+x.ym.slice(0,4)))].sort(),span=x1-x0;let last=-99;
  let ax='';(span<1.2?[...months].sort():ys.map(String)).forEach(k=>{const px=X(k.length>4?t({ym:k}):Math.max(+k,x0+.001)),lab=k.length>4?`${k.slice(2,4)}.${+k.slice(5)}월`:k+'년';const cx=Math.min(Math.max(px,L+18),W-R-20);if(cx-last<52)return;last=cx;ax+=`<text x="${cx}" y="${H-9}" text-anchor="middle">${lab}</text>`});
  /* 같은 달·같은 채널의 국내 가격은 가운데 값으로 선을 잇습니다 */
  const dm={};ps.forEach(x=>{if(x.ch==='국내')(dm[x.ym]??=[]).push(x.p)});const line=Object.keys(dm).sort().map(k=>[X(t({ym:k})),Y(med(dm[k]))]);
  const off={국내:0,면세:-7,해외:7};
  const pts=ps.map((x,i)=>({x:X(t(x))+off[x.ch],y:Y(krw(x.p,x.cur)),i,ch:x.ch}));
  return`<div class="chart"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="가격 흐름 그래프. 자세한 값은 아래 표에 있습니다.">${g}${ax}${line.length>1?`<path d="M${line.map(p=>p.join(' ')).join('L')}" fill="none" stroke="var(--kr)" stroke-width="2" stroke-linejoin="round" opacity=".55"/>`:''}${pts.map(p=>`<g data-pt="${p.i}">${shape(p.ch,p.x,p.y)}</g>`).join('')}<g id="mark"></g><rect id="hit" x="0" y="0" width="${W}" height="${H}" fill="transparent"/></svg></div>
  ${legend([...new Set(ps.map(x=>x.ch))])}<div class="tip" id="tip" style="margin-top:8px">점을 누르면 정보원과 연·월이 나옵니다.${months.size<2?' 아직 한 달치만 있어, 가격을 더 적으면 흐름이 이어집니다.':''}</div>`+(timeChart.pts=pts,'');
}
const feel=w=>{const[b,t,a,s]=w.x;return[b>=4?'묵직함':b<=2?'가벼움':'중간 무게',t>=4?'떫은맛 강함':t>=3?'떫은맛 보통':t?'떫은맛 약함':'떫은맛 없음',a>=5?'신맛 강함':'',s>=5?'달콤함':s>=2?'살짝 단맛':'달지 않음'].filter(Boolean).join(' · ')};
/* ===== 2-0. 평점과 후기 ===== */
const CRN={JS:'제임스 서클링',RP:'와인 애드버킷',WS:'와인 스펙테이터',WE:'와인 인수지애스트',JD:'제브 더넉',VN:'비노스',DC:'디캔터',WW:'윌프레드 웡',TP:'테이스팅 패널',AU:'호주 와인 전문가',JM:'재스퍼 모리스'};
const REV_MIN=3;                                 // 후기가 이보다 적으면 막대 대신 낱말만 보여 줍니다
const enough=(k,n,r=.25)=>k>=2&&k/n>=r;
/* 후기에 나온 말의 수를 문장으로 바꿉니다 */
function revSay(rv){
  const[n,,,,,,[tp,tm,ac,bp,bm,sw,dk,ag]]=rv,o=[];if(n<REV_MIN)return o;
  if(enough(tp,n)&&tp>tm*1.5)o.push(`떫은맛이 단단하다는 말이 많습니다 (${tp}건).`);else if(enough(tm,n)&&tm>tp*1.5)o.push(`떫은맛이 부드럽다는 말이 많습니다 (${tm}건).`);else if(enough(tp+tm,n)&&tp&&tm)o.push(`떫은맛은 단단하다(${tp}건)와 부드럽다(${tm}건)로 갈립니다.`);
  if(enough(bp,n,.4)&&bp>bm*2)o.push(`진하고 묵직하다는 말이 많습니다 (${bp}건).`);else if(enough(bm,n)&&bm>=bp)o.push(`가볍고 섬세하다는 말이 많습니다 (${bm}건).`);
  if(enough(ac,n))o.push(`신맛이 또렷하다는 말이 있습니다 (${ac}건).`);
  if(enough(sw,n,.4))o.push(`단맛을 짚은 후기가 있습니다 (${sw}건).`);
  if(enough(ag,n,.3)&&ag>dk)o.push(`묵혀 두면 더 좋다는 말이 있습니다 (${ag}건).`);else if(enough(dk,n,.2)&&dk>ag)o.push(`바로 마시기 좋다는 말이 있습니다 (${dk}건).`);
  return o;
}
const topYears=rv=>rv[4].length<3?[]:[...rv[4]].sort((a,b)=>b[1]-a[1]||b[0]-a[0]).slice(0,3);
function reviews(w){
  const c=w.cr||{},rv=w.rv;if(!w.vv&&!w.cr&&!rv)return`<section class="sec"><h2>평점과 후기</h2><p class="sm mut">확인한 평점과 후기가 아직 없습니다.</p></section>`;
  const T=[],t=(l,v,o,s)=>T.push(`<div><span>${l}</span><b>${v}<small>/${o}</small></b><span>${s}</span></div>`),nf=n=>n.toLocaleString('ko');
  if(w.vv)t('비비노',w.vv.toFixed(1),5,'사용자');
  if(rv)t('전문지',Math.round(rv[1]),100,`후기 ${rv[0]}건`);
  if(c.b)t('구매자',c.b[0].toFixed(1),5,`${nf(c.b[1])}명`);
  if(c.d)t('딜렉터블',c.d[0].toFixed(1),10,c.d[1]?`${nf(c.d[1])}명${c.d[4]?', '+c.d[4]+'년산':''}`:'사용자');
  const say=rv?revSay(rv):[],ty=rv?topYears(rv):[];
  const src=[w.vv&&'비비노 평점은 데일리샷에 표시된 값입니다(2026년 12월).',rv&&`전문지 후기는 Wine Enthusiast에 2017년까지 실린 ${rv[0]}건을 분석했습니다(${rv[4].length?`${rv[4][0][0]===rv[4].at(-1)[0]?rv[4][0][0]:rv[4][0][0]+'~'+rv[4].at(-1)[0]}년산`:'빈티지 표시 없음'}).`,(c.c||c.b)&&(c.c?c.b?'평론가 점수와 구매자 평점은':'평론가 점수는':'구매자 평점은')+' Wine.com 화면에서 확인했습니다(2026년 10~12월).'+(c.c?' 판매처는 높은 점수 위주로 보여 주는 편입니다.':''),c.d&&'딜렉터블은 delectable.com 사용자 평점입니다(2026년 12월).'].filter(Boolean);
  return`<section class="sec" id="rv"><h2>평점과 후기</h2>${T.length?`<div class="rt num">${T.join('')}</div>`:''}
  ${c.c?`<h4>평론가 점수</h4><table class="num cs">${c.c.map(([v,s])=>`<tr><td>${v?v.replace('*','')+'년산':'빈티지 없음'}${v.endsWith('*')?'<br><span class="xs">출시 전 시음</span>':''}</td><td><div>${s.map(([k,p])=>`<span>${CRN[k]||k} <b>${p}</b></span>`).join('')}</div></td></tr>`).join('')}</table>`:''}
  ${rv&&rv[5].length?`<h4>${rv[0]<REV_MIN?'후기에 나온':`후기 ${rv[0]}건에 자주 나온`} 맛과 향</h4>${rv[0]<REV_MIN?`<p class="sm" style="margin:0">${rv[5].slice(0,6).map(([k])=>DN[k]).join(', ')}</p>`:`<ul class="fq num">${rv[5].slice(0,6).map(([k,n])=>`<li><span>${DN[k]}</span><i style="--v:${n/rv[0]*100}%"></i><b>${n}건</b></li>`).join('')}</ul>`}`:''}
  ${say.length?`<ul class="say">${say.map(x=>`<li>${x}</li>`).join('')}</ul>`:''}
  ${ty.length?`<p class="sm" style="margin:12px 0 0"><b>점수가 높았던 해</b> ${ty.map(([y,p])=>`${y}년 ${p}점`).join(', ')}</p>`:''}
  <p class="cap">${src.join(' ')}</p></section>`;
}
function vWine(id){
  const w=byId[id];if(!w)return go('#/');const st=STYLES[w.st],ps=pricesOf(w),r=rep(w);
  const df=bestOf(w,'면세'),ov=bestOf(w,'해외'),cset=[...new Set(ps.filter(x=>x.ch==='해외').map(x=>x.country))].sort((a,b)=>(a==='세계 평균')-(b==='세계 평균')),ctry=cset.length>1?cset[0]+' 등':cset[0]||'',auc=ps.filter(x=>x.kind==='경매'),mx=vMax(w);
  const vs=[...new Set(ps.filter(x=>x.ch==='국내'&&x.v).map(x=>x.v))].sort().reverse(),vt=VINT[w.vk],vp=byVintage(w),logs=DB.logs.filter(l=>l.wid===id),fav=DB.fav.includes(id);
  const pairs=[...w.f,...st.f.filter(f=>!w.f.some(x=>x.slice(0,3)===f.slice(0,3)))].slice(0,7);
  const sim=WINES.filter(x=>x.id!==id&&x.st===w.st).sort((a,b)=>Math.abs(Math.log((rep(a)||1e6)/(r||1e6)))-Math.abs(Math.log((rep(b)||1e6)/(r||1e6)))).slice(0,6);
  const mk=c=>`<svg viewBox="0 0 14 14">${shape(c,7,7,4.5)}</svg>`,big=(c,t,v,s='')=>`<div><span>${mk(c)}${t}</span><b>${v}</b>${s?`<span>${s}</span>`:''}</div>`;
  $('#app').innerHTML=`${bar(w.ko,'',`<a class="ib" href="#/pick/${id}" aria-label="다른 와인과 비교">${ic('cmp')}</a><button class="ib" id="fav" aria-label="찜" aria-pressed="${fav}">${ic('heart')}</button>`,false)}
  <section class="hero band">${bottle(w)}<div class="tt"><div class="kd">${TYPE_KO[w.t]} · ${BANDS[w.b]}</div><h1>${esc(w.ko)}</h1><p class="en" lang="en">${esc(w.en)}</p><p class="desc" style="padding:0">${esc(w.d)}</p></div>
   <div class="two"><a class="btn pri" href="#/log/new/${id}">마신 기록</a>${haveN(id)?`<a class="btn" href="#/have">보유 ${haveN(id)}병</a>`:`<a class="btn" href="#/have/new/${id}">보유 추가</a>`}</div></section>
  <section class="sec"><dl class="facts"><dt>느낌</dt><dd>${feel(w)}</dd>${w.vv||w.rv||w.cr?`<dt>평점</dt><dd class="num"><button class="lk" id="torv">${[w.vv&&`비비노 <b>${w.vv.toFixed(1)}</b>`,w.rv&&`전문지 <b>${Math.round(w.rv[1])}</b>`,!w.vv&&!w.rv&&(w.cr.d?`딜렉터블 <b>${w.cr.d[0].toFixed(1)}</b>/10`:w.cr.b?`구매자 <b>${w.cr.b[0].toFixed(1)}</b>`:`평론가 <b>${w.cr.c[0][1][0][1]}</b>`)].filter(Boolean).join(' · ')}${ic('down')}</button></dd>`:''}<dt>산지</dt><dd>${esc(w.c)} · ${esc(w.r)}</dd><dt>품종</dt><dd>${esc(w.g)}</dd><dt>온도</dt><dd>${st.temp} · ${st.open}</dd></dl></section>
  <section class="sec"><h2>이 가격, 싼 편일까?</h2>
   ${vs.length>1?`<label class="f">빈티지<select id="pv" data-t="빈티지"><option value="">전체 빈티지로 비교</option>${vs.map(v=>`<option value="${v}">${v}년산만 비교</option>`).join('')}</select></label>`:''}
   <div id="gz"></div><div class="money" style="margin-top:18px"><select id="pc" aria-label="통화">${Object.entries(CUR).map(([k,t])=>`<option value="${k}" data-l="${t}">${SYM[k]}</option>`).join('')}</select><input type="number" inputmode="decimal" id="pp" step="any" min="0" placeholder="눈앞의 가격" aria-label="눈앞의 가격">${pm('pp',5000).join('')}</div><div id="vd" aria-live="polite"></div></section>
  <section class="sec"><h2>가격</h2><div class="three num">${big('국내','국내',r?won(r):'없음')}${big('면세','면세',df?won(df):'없음')}${big('해외',ctry||'해외',ov?won(ov):auc.length?won(med(auc.map(x=>krw(x.p,x.cur)))):'없음',!ov&&auc.length?'경매가':'')}</div>
   ${timeChart(w,ps,basis(w))}
   <details><summary>가격 ${ps.length}건과 정보원 ${ic('down')}</summary><table class="num"><tr><th>연·월</th><th>정보원</th><th style="text-align:right">가격</th></tr>${ps.map((x,i)=>[x,i]).sort((a,b)=>b[0].ym.localeCompare(a[0].ym)||a[0].ch.localeCompare(b[0].ch)).map(([x])=>`<tr><td>${x.ym.replace('-','.')}</td><td>${x.url?`<a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.seller)}</a>`:esc(x.seller)}<br><span class="xs">${x.ch}${x.ch==='해외'?` ${esc(x.country)}`:''} · ${x.v?esc(x.v)+'년산':'빈티지 표시 없음'} · ${x.kind}</span></td><td style="text-align:right;white-space:nowrap"><b>${cur(x.p,x.cur)}</b>${x.cur!=='KRW'?`<br><span class="xs">약 ${won(krw(x.p,x.cur))}</span>`:''}${x.mine?`<br><button class="tx" data-delp="${x.id}">지우기</button>`:''}</td></tr>`).join('')}</table></details>
   <p class="cap">위 숫자는 가운데 값입니다. 빈티지가 섞여 있고, 면세·해외는 ${DB.fx.date} 환율로 바꿨습니다.${ps.some(x=>x.ch==='면세')?' 면세는 할인된 가격입니다.':''} 해외 가격에는 배송비와 관세가 없습니다.</p>
   <a class="btn full" style="margin-top:16px" href="#/price/${id}">${ic('plus')}내가 본 가격 추가</a></section>
  <section class="sec"><h2>맛</h2>${tasteBars(w.x,['바디','탄닌','산도','당도'])}<p class="cap">품종·산지·양조 스타일로 정리한 5단계 등급이며 측정값은 아닙니다. 탄닌은 떫은맛, 당도 '낮음'은 달지 않다는 뜻입니다.</p></section>
  ${reviews(w)}
  <section class="sec"><h2>같이 먹으면 좋은 안주</h2><ul class="pair">${w.f.slice(0,7).map(f=>`<li>${ic('check')}${esc(f)}</li>`).join('')}</ul>${pairs.length>w.f.length?`<p class="sm mut" style="margin:14px 0 0">이것도 어울려요: ${pairs.slice(w.f.length).map(esc).join(', ')}</p>`:''}</section>
  <section class="sec"><h2>빈티지</h2>${w.lg||mx&&vs.length>1?`<dl class="facts" style="margin-bottom:18px">${w.lg?`<dt>유명한 해</dt><dd>${esc(w.lg)}</dd>`:''}${mx&&vs.length>1?`<dt>비싼 해</dt><dd>${mx.v}년산, 국내 ${won(mx.p)}<br><span class="xs">${ymKo(mx.ym)} ${esc(mx.seller)}</span></dd>`:''}</dl>`:''}
   ${vp.length?`<h4 style="margin-top:0">연도별 가격</h4><table class="num" id="vp"><tr><th>빈티지</th><th>어디 가격</th><th style="text-align:right">750ml</th></tr>${vrow(vp.slice(0,VTOP))}</table>${vp.length>VTOP?`<details><summary>더 오래된 해 ${vp.length-VTOP}개 ${ic('down')}</summary><table class="num">${vrow(vp.slice(VTOP))}</table></details>`:''}<p class="cap" style="margin-bottom:20px">같은 와인이라도 해에 따라 값이 크게 다릅니다.${vp.some(x=>x.t!=='국내')?' 해외 가격에는 배송비와 관세·주세가 없습니다.':''}</p>`:''}
   ${vt?`<h4 style="margin-top:0">${esc(vt.n)} 점수</h4>${strip(vt.y)}${vKey}<p class="cap">Wine Spectator 빈티지 차트(2026년 1월), 100점 만점. 지역 전체 점수라 이 와인만의 점수는 아닙니다.</p>`:`<p class="sm mut">${(w.t==='S'||w.t==='F')&&!vp.length&&!w.lg?'여러 해를 섞는 와인이라 빈티지를 크게 따지지 않아도 됩니다.':'이 지역은 확인한 빈티지 점수가 없습니다.'+(w.b<4?' 이런 와인은 최근 빈티지를 고르면 무난합니다.':'')}</p>`}</section>
  ${logs.length?`<section class="sec"><h2>내 기록</h2>${logs.map(logHtml).join('')}</section>`:''}
  ${sim.length?`<section class="sec"><h2>비슷한 와인</h2>${shelf(sim)}<a class="btn full" style="margin-top:18px" href="#/cmp/${[id,...sim.slice(0,2).map(x=>x.id)].join()}">${ic('cmp')}비슷한 와인과 비교</a></section>`:''}`;
  $('#bk').onclick=back;
  if($('#torv'))$('#torv').onclick=()=>$('#rv').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'});
  $('#fav').onclick=async()=>{DB.fav=fav?DB.fav.filter(x=>x!==id):[...DB.fav,id];await Store.save();toast(fav?'찜을 취소했습니다.':'찜했습니다. 내 기록에서 볼 수 있습니다.');keep(()=>vWine(id))};
  $$('[data-delp]').forEach(b=>b.onclick=async()=>{const x=DB.prices.find(p=>p.id===b.dataset.delp);DB.prices=DB.prices.filter(p=>p!==x);await Store.save();keep(()=>vWine(id));toast('가격을 지웠습니다.')});
  const svg=$('.chart svg'),pts=timeChart.pts,pickPt=e=>{const b=svg.getBoundingClientRect(),k=svg.viewBox.baseVal.width/b.width,x=(e.clientX-b.left)*k,y=(e.clientY-b.top)*k;let m=null,d=1600;pts.forEach(p=>{const q=(p.x-x)**2+(p.y-y)**2;if(q<d){d=q;m=p}});if(!m)return;const near=pts.filter(p=>(p.x-m.x)**2+(p.y-m.y)**2<64);$('#mark').innerHTML=`<circle cx="${m.x}" cy="${m.y}" r="11" fill="none" stroke="var(--ink)" stroke-width="2"/>`;const s=ps[m.i];$('#tip').innerHTML=`<b>${cur(s.p,s.cur)}${s.cur!=='KRW'?` (약 ${won(krw(s.p,s.cur))})`:''}</b><br>${s.ch}${s.ch==='해외'?' · '+esc(s.country):''} · ${esc(s.seller)} · ${ymKo(s.ym)}${s.v?` · ${esc(s.v)}년산`:''} · ${s.kind}${near.length>1?`<br><span class="xs">근처에 ${near.length-1}건이 더 겹쳐 있습니다. 아래 표에서 볼 수 있습니다.</span>`:''}`};
  svg.addEventListener('click',pickPt);svg.addEventListener('pointermove',e=>e.pointerType==='mouse'&&pickPt(e));
  const judge=()=>{const v=$('#pv')?.value||'',b=basis(w,v),c=$('#pc').value,raw=parseFloat($('#pp').value),p=raw>0?krw(raw,c):0;
    const at=b&&p?Math.min(97,Math.max(3,p<=b.lo?p/b.lo*31:p<b.hi?31+(p-b.lo)/(b.hi-b.lo)*38:69+(p-b.hi)/b.hi*31)):0;
    $('#gz').innerHTML=b?`<div class="gauge num"><span class="ct" style="left:31%">${won(b.lo)}</span><span class="ct" style="left:69%">${won(b.hi)}</span><div class="tr"><i></i><i></i><i></i></div>${p?`<span class="me" style="left:${at}%"></span>`:''}<div class="gl"><span>싼 편</span><span>보통</span><span>비싼 편</span></div></div><p class="cap" style="margin-top:8px">${b.firm?`최근 2년 국내 가격 ${b.n}건, 판매처 ${b.sellers}곳 기준`:b.many?`국내 가격 ${b.n}건, 판매처 ${b.sellers}곳 기준이라 대략적입니다`:`국내 가격이 ${b.n}건뿐이라 대략적인 기준입니다`}${b.same?` · ${v}년산`:''}</p>`:`<p class="sm mut" style="margin:0">최근 2년 국내 가격이 없어 기준을 만들 수 없습니다. 가격을 넣으면 해외 가격과 비교해 드립니다.</p>`;
    const el=$('#vd');if(!p){el.innerHTML='';return}
    const rel=ov?p/ov:null,rt=rel?`해외 가격의 ${rel.toFixed(1)}배입니다.`:'';
    if(!b){const a=auc.length?med(auc.map(x=>krw(x.p,x.cur))):null;el.innerHTML=`<div class="verdict"><b>판단 보류</b>${rt||(a?`경매가 가운데 값 ${won(a)}의 ${(p/a).toFixed(1)}배입니다.`:'비교할 가격이 없습니다.')}</div>`;return}
    const k=p<=b.lo?['lo','싼 편입니다']:p>=b.hi?['hi','비싼 편입니다']:['','보통 가격입니다'];
    el.innerHTML=`<div class="verdict ${k[0]}"><b>${k[1]}</b>${c!=='KRW'?`약 ${won(p)}입니다. `:''}${rt}${df&&p>df?` 면세 할인가(${won(df)})보다는 비쌉니다.`:''}${b.firm?'':' 자료가 적으니 참고만 하세요.'}</div>`};
  $('#pp').oninput=judge;$('#pc').onchange=e=>{const b=$$('[data-for=pp]'),s=e.target.value==='KRW'?5000:e.target.value==='JPY'?500:e.target.value==='VND'?10000:5;b[0].dataset.step=-s;b[1].dataset.step=s;judge()};if($('#pv'))$('#pv').onchange=judge;judge();enhance();
}
/* 가격 추가 */
function vPrice(id){
  const w=byId[id];$('#app').innerHTML=`${bar(`내가 본 가격 추가`,`${esc(w.ko)}`)}<form class="sec" id="fm">
  <label class="f">어디 가격인가요?<select id="ch"><option>국내</option><option>면세</option><option>해외</option></select></label>
  <label class="f" id="cw" hidden>나라<input type="text" id="co" placeholder="예: 일본"></label>
  <label class="f">통화<select id="cu">${Object.entries(CUR).map(([k,t])=>`<option value="${k}">${t}</option>`).join('')}</select></label>
  <label class="f">가격 (750ml 한 병)${stepper('pr','',1000,'가격')}</label>
  <label class="f">가게 이름<input type="text" id="se" placeholder="예: 이마트 성수점"></label>
  <label class="f">빈티지 (라벨의 연도)<input type="number" inputmode="numeric" id="vi" placeholder="예: 2021" min="1900" max="2100"></label>
  <label class="f">본 연·월<input type="month" id="ym" value="${ymd().slice(0,7)}" required></label><button class="btn pri full">저장</button></form>`;
  $('#bk').onclick=back;$('#ch').onchange=e=>{const v=e.target.value;$('#cw').hidden=v!=='해외';$('#cu').value=v==='면세'?'USD':v==='해외'?'JPY':'KRW'};
  $('#fm').onsubmit=async e=>{e.preventDefault();const p=parseFloat($('#pr').value);if(!(p>0))return toast('가격을 적어 주세요.');if(!/^\d{4}-\d{2}$/.test($('#ym').value))return toast('연·월을 골라 주세요.');const ch=$('#ch').value;DB.prices.push({id:uid(),wid:id,ch,country:ch==='국내'?'한국':ch==='면세'?'면세점':$('#co').value.trim()||'나라 미기재',cur:$('#cu').value,p,seller:$('#se').value.trim(),v:$('#vi').value,ym:$('#ym').value});await Store.save();toast('가격을 저장했습니다.');back()};enhance();
}

/* ===== 2-1. 비교: #/cmp/아이디,아이디 (2~3종), 고르는 화면은 #/pick/아이디들/탭 ===== */
const CMAX=3,LV=['없음','낮음','약간 낮음','보통','높음','매우 높음'],TASTE=['바디','탄닌','산도','당도'];
const bestOf=(w,ch)=>{const a=pricesOf(w).filter(x=>x.ch===ch&&x.kind!=='경매'&&monthsAgo(x.ym)<=36&&!(ch==='면세'&&x.kind==='평소가'));return a.length?med(a.map(x=>krw(x.p,x.cur))):null};
const idsOf=s=>[...new Set((s||'').split(','))].filter(i=>byId[i]).slice(0,CMAX);
/* 혼자만 가장 크거나 작을 때만 그 와인을 돌려줍니다 */
const only=(v,big)=>{const a=v.filter(x=>x!=null);if(a.length<2)return -1;const m=big?Math.max(...a):Math.min(...a);return a.filter(x=>x===m).length===1?v.indexOf(m):-1};
const cmpBtn=(ids,tab)=>`<a class="btn cb" href="#/pick/${ids||'-'}/${tab||''}">${ic('cmp')}비교</a>`;
let cmpEdit=false;
function vCmp(q){
  const ws=idsOf(q).map(i=>byId[i]);if(ws.length<2)return swap('#/pick/'+(ws[0]?.id||'-'));
  const row=(t,cells,win=-1,tag='')=>`<div class="cr"><h3>${t}</h3><div class="cc">${cells.map((c,i)=>`<div class="${i===win?'win':''}">${c}${i===win&&tag?`<em class="tg">${tag}</em>`:''}</div>`).join('')}</div></div>`;
  const seg=v=>`<span class="sg" aria-hidden="true">${[1,2,3,4,5].map(i=>`<i class="${i<=v?'f':''}"></i>`).join('')}</span><span class="num"><b>${v}</b> ${LV[v]}</span>`;
  const none='<span class="mut">확인 안 됨</span>',pr=f=>{const v=ws.map(f);return[v.map(x=>x==null?none:`<b class="num pz">${won(x)}</b>`),only(v,false),'가장 쌈']};
  const T=i=>ws.map(w=>w.x[i]),home=ws.map(rep);
  const sum=[['가장 묵직함',only(T(0),true)],['떫은맛 적음',only(T(1),false)],['가장 새콤함',only(T(2),true)],['가장 달콤함',only(T(3),true)],['국내가 저렴',only(home,false)]].filter(x=>x[1]>=0);
  const fit=n=>Object.keys(FOOD).filter(f=>ws.every(w=>(FOOD[f][w.st]||0)>=n)),f3=fit(3),f2=fit(2),all=ws.length===2?'둘 다':'셋 다';
  const PR=[['국내',rep],['면세',w=>bestOf(w,'면세')],['해외',w=>bestOf(w,'해외')]],miss=PR.filter(x=>!ws.some(x[1])).map(x=>x[0]);
  const bs=ws.map(w=>basis(w)),mine=ws.map(w=>{const l=DB.logs.filter(x=>x.wid===w.id&&+x.star>0);return l.length?l.reduce((s,x)=>s+ +x.star,0)/l.length:null}),own=ws.map(w=>haveN(w.id));
  $('#app').innerHTML=`${bar('와인 비교','','<button class="tx" id="chg" style="padding:0 12px;color:var(--main)">바꾸기</button>')}
  <div class="cw band" style="--n:${ws.length}"><div class="cc">${ws.map((w,i)=>`<div><a href="#/w/${w.id}">${bottle(w)}<b>${esc(w.ko)}</b></a><span>${TYPE_KO[w.t]}</span>${ws.length>2?`<button class="ib rm" data-rm="${w.id}" aria-label="${esc(w.ko)} 빼기">${ic('x')}</button>`:''}</div>`).join('')}</div></div>
  <div style="--n:${ws.length}">
  <section class="sec"><h2>한눈에</h2>${sum.length?`<dl class="facts">${sum.map(([t,i])=>`<dt>${t}</dt><dd>${esc(ws[i].ko)}</dd>`).join('')}</dl>`:'<p class="sm mut">맛 등급과 가격에서 뚜렷하게 앞서는 와인이 없습니다. 아래에서 산지와 안주를 비교해 보세요.</p>'}
   <p class="cap">안주: ${f3.length?`${all} 아주 잘 맞는 것은 <b>${f3.map(esc).join(', ')}</b>입니다.`:f2.length?`${all} 무난한 것은 <b>${f2.map(esc).join(', ')}</b>입니다.`:'모두에게 맞는 안주가 없어 음식에 따라 고르시는 편이 좋습니다.'}</p></section>
  <section class="sec"><h2>맛</h2>${TASTE.map((t,i)=>row(t+['<small>묵직한 정도</small>','<small>떫은맛</small>','<small>신맛</small>','<small>단맛</small>'][i],T(i).map(seg),only(T(i),true))).join('')}<p class="cap">품종·산지·양조 스타일로 정리한 5단계 등급이며 측정값은 아닙니다.</p></section>
  <section class="sec"><h2>가격</h2>${PR.filter(x=>ws.some(x[1])).map(([t,f])=>row(t,...pr(f))).join('')||'<p class="sm mut">확인한 가격이 없습니다.</p>'}${bs.some(Boolean)?row('국내에서 이 값이면 싼 편',bs.map(b=>b?`<b class="num pz">${won(b.lo)}</b> 이하${b.firm?'':'<br><span class="xs">자료가 적어 대략</span>'}`:none)):''}<p class="cap">${miss.length&&miss.length<3?miss.join('·')+' 가격은 확인하지 못했습니다. ':''}모은 가격의 가운데 값이며 빈티지가 섞여 있습니다. 면세·해외는 ${DB.fx.date} 환율로 바꿨고, 해외 가격에는 배송비와 관세가 없습니다.</p></section>
  <section class="sec"><h2>안주와 마시는 법</h2>${row('어울리는 안주',ws.map(w=>w.f.slice(0,3).map(esc).join('<br>')))}${row('온도',ws.map(w=>STYLES[w.st].temp))}${row('열기',ws.map(w=>esc(STYLES[w.st].open)))}</section>
  <section class="sec"><h2>${ws.some(w=>w.vv||w.rv||w.cr)?'평점, 산지, 품종':'산지와 품종'}</h2>${ws.some(w=>w.vv)?row('비비노 평점',ws.map(w=>w.vv?`<b class="num">${w.vv.toFixed(1)}</b>`:none),only(ws.map(w=>w.vv??null),true),'가장 높음'):''}${ws.some(w=>w.rv)?row('전문지 점수<small>100점 만점</small>',ws.map(w=>w.rv?`<b class="num">${Math.round(w.rv[1])}</b><br><span class="xs">후기 ${w.rv[0]}건</span>`:none),only(ws.map(w=>w.rv?.[0]>=REV_MIN?Math.round(w.rv[1]):null),true),'가장 높음')+row('후기에 자주 나온 맛과 향',ws.map(w=>w.rv?.[5].length?w.rv[5].slice(0,3).map(([k])=>DN[k]).join('<br>'):none)):''}${ws.some(w=>w.cr?.b)?row('Wine.com 구매자 평점',ws.map(w=>w.cr?.b?`<b class="num">${w.cr.b[0].toFixed(1)}</b>`:none),only(ws.map(w=>w.cr?.b?.[0]??null),true),'가장 높음'):''}${ws.some(w=>w.cr?.d)?row('딜렉터블 평점<small>10점 만점</small>',ws.map(w=>w.cr?.d?`<b class="num">${w.cr.d[0].toFixed(1)}</b>`:none),only(ws.map(w=>w.cr?.d?.[0]??null),true),'가장 높음'):''}${row('산지',ws.map(w=>`${esc(w.c)}<br>${esc(w.r)}`))}${row('품종',ws.map(w=>esc(w.g)))}${ws.some(w=>w.lg)?row('유명한 해',ws.map(w=>w.lg?esc(w.lg):none)):''}</section>
  ${mine.some(x=>x!=null)||own.some(Boolean)?`<section class="sec"><h2>내 정보</h2>${mine.some(x=>x!=null)?row('내 별점',mine.map(x=>x==null?'<span class="mut">기록 없음</span>':`<b>${+x.toFixed(1)}점</b>`),only(mine,true)):''}${own.some(Boolean)?row('보유 중',own.map(n=>n?`<b>${n}병</b>`:'<span class="mut">없음</span>')):''}</section>`:''}</div>
  ${ws.length<CMAX?`<div class="pad"><button class="btn full" id="add">${ic('plus')}한 종 더 비교하기</button></div>`:''}`;
  const edit=()=>{cmpEdit=true;go('#/pick/'+ws.map(w=>w.id).join())};
  $('#bk').onclick=back;$('#chg').onclick=edit;if($('#add'))$('#add').onclick=edit;
  $$('[data-rm]').forEach(b=>b.onclick=()=>swap('#/cmp/'+ws.filter(w=>w.id!==b.dataset.rm).map(w=>w.id).join()));
}
function vPick(q,tab){
  const sel=idsOf(q),edit=cmpEdit;cmpEdit=false;let k='';
  const L={전체:WINES,추천:(R.last||[]).map(i=>byId[i]),'보유 중':WINES.filter(w=>haveN(w.id)),찜:WINES.filter(w=>DB.fav.includes(w.id)),'마신 와인':WINES.filter(w=>DB.logs.some(l=>l.wid===w.id))},T=Object.keys(L).filter(t=>L[t].length);let cur=T.includes(tab)?tab:'전체';
  $('#app').innerHTML=`${bar('비교할 와인 고르기','2종이나 3종을 고르세요.')}<div class="find band pk"><label class="sf">${ic('search')}<input type="search" id="q" placeholder="이름, 산지, 품종으로 찾기" aria-label="비교할 와인 검색" autocomplete="off" enterkeyhint="search"><button class="x" id="qx" type="button" aria-label="지우기">${ic('x')}</button></label></div>
  <div class="fbar pk" id="fb"></div><ul class="list" id="pl"></ul><div class="tray"><div id="ch"></div><button class="btn pri" id="ok"></button></div>`;
  const draw=()=>{
    $('#fb').innerHTML=T.map(t=>`<button class="fc pl ${t===cur?'on':''}" data-t="${t}" aria-pressed="${t===cur}">${t}</button>`).join('');$('#fb').hidden=T.length<2;
    $$('#fb [data-t]').forEach(b=>b.onclick=()=>{cur=b.dataset.t;draw()});
    const s=k?search(k):null,hit=s&&(s.hit.length?s.hit:s.near),a=hit?hit.filter(w=>L[cur].includes(w)):L[cur];
    $('#pl').innerHTML=a.map(w=>{const[p,n]=shown(w),on=sel.includes(w.id);return`<li><button class="w" data-id="${w.id}" aria-pressed="${on}"><span class="cx">${on?ic('check'):''}</span>${bottle(w)}<span class="grow"><b>${esc(w.ko)}</b><span class="m">${esc(TYPE_KO[w.t]+' · '+w.c)}</span></span><span class="p num">${p?won(p):''}${n?`<span class="xs">${n}</span>`:''}</span></button></li>`}).join('')||`<li class="empty"><b>검색 결과가 없습니다</b>이름을 짧게 적거나 '전체'에서 찾아보세요.</li>`;
    $$('#pl [data-id]').forEach(b=>b.onclick=()=>{const i=b.dataset.id,at=sel.indexOf(i);if(at>=0)sel.splice(at,1);else if(sel.length>=CMAX)return toast('3종까지 고를 수 있습니다. 하나를 빼고 골라 주세요.');else sel.push(i);const on=sel.includes(i);b.setAttribute('aria-pressed',on);b.firstChild.innerHTML=on?ic('check'):'';tray()});
    tray()};
  const tray=()=>{$('#ch').innerHTML=sel.map(i=>`<button data-x="${i}" aria-label="${esc(byId[i].ko)} 빼기">${bottle(byId[i])}<span>${ic('x')}</span></button>`).join('')+'<i></i>'.repeat(CMAX-sel.length);
    const o=$('#ok');o.disabled=sel.length<2;o.textContent=sel.length<2?`${2-sel.length}종 더 고르기`:`${sel.length}종 비교하기`;
    $$('#ch [data-x]').forEach(b=>b.onclick=()=>{sel.splice(sel.indexOf(b.dataset.x),1);draw()})};
  $('#q').oninput=e=>{k=e.target.value.trim();if(k)cur='전체';draw()};$('#q').onkeydown=e=>{if(e.key==='Enter')e.target.blur()};
  $('#qx').onclick=e=>{e.preventDefault();$('#q').value=k='';draw();$('#q').focus()};
  $('#bk').onclick=back;
  /* 비교 화면에서 고치러 왔으면 그 화면으로 돌아가 바꿉니다 */
  $('#ok').onclick=()=>{const h='#/cmp/'+sel.join();if(edit&&idx>0){if(sel.join()!==idsOf(q).join())addEventListener('hashchange',()=>swap(h),{once:true});history.back()}else swap(h)};
  draw();
}

/* ===== 3. 추천 ===== */
const FOOD={'한우·스테이크':{saf:3,leb:2,bdx:2,mer:2,ama:3,spred:2,viet:2,cab:3,auscab:3,bdxL:3,bdxR:3,chcab:3,mal:3,stosc:3,bru:3,ribera:3,syr:2,shz:2,rioja:2,neb:2},'양고기':{saf:3,leb:3,bdx:2,spred:3,ama:2,bdxL:3,syr:3,ribera:3,rioja:3,srhone:3,shz:3,cab:2,auscab:2,mourv:2,mal:2,bru:2},'삼겹살·목살':{beau:2,saf:2,gru:2,spred:3,mer:2,bdx:2,srhone:3,zin:3,prim:3,mourv:3,mal:2,rioja:2,ries:2,champ:2,newpn:2},'양념갈비·불고기':{saf:2,mer:2,ama:2,spred:2,viet:3,zin:3,prim:3,shz:3,chcab:2,mal:2,mourv:2},'치킨':{beau:3,sher:2,vio:2,alba:2,jura:3,champ:3,cava:3,newpn:2,rose:2,zin:2},'회·초밥':{sher:2,gru:3,alba:3,bdxw:2,chab:3,sb:3,champ:3,cava:2,ries:2,itw:2},'굴·조개':{sher:3,gru:2,alba:3,bdxw:2,chab:3,sb:3,champ:3,itw:2,cava:2},'새우·랍스터':{sher:3,gru:2,vio:3,alba:3,gew:2,bdxw:3,burW:3,champ:3,sb:2,itw:2,rose:2,cava:2},'토마토 파스타·피자':{beau:3,mer:2,bdx:2,spred:2,chi:3,stosc:2,bru:2,prim:2,rose:2},'크림 파스타':{vio:3,jura:2,bdxw:2,burW:3,itw:2,champ:2,newpn:2},'매운 음식':{gru:2,vio:2,gew:3,alba:2,ries:3,mosc:2,rose:2,zin:2,cava:2},'오리·버섯':{beau:2,leb:2,mad:2,jura:3,mer:3,bdx:2,burR:3,newpn:3,neb:3,srhone:3,bdxR:3,bru:2},'브라타·샐러드':{gru:2,vio:2,alba:2,bdxw:2,sb:3,rose:3,champ:2,cava:2,itw:2,chi:2},'하드 치즈·하몽':{sher:3,mad:2,leb:2,beau:2,jura:3,spred:3,ama:3,bdx:2,rioja:3,bdxL:3,neb:3,bru:3,cab:2,auscab:2,mourv:2,tawny:2,ruby:2},'블루치즈':{px:3,mad:2,pas:3,gew:2,tba:3,ama:3,ice:3,tok:3,tawny:3,ruby:3,saut:3,mal:2},'디저트':{px:3,mad:3,pas:3,tba:3,swsp:3,ice:3,tok:3,mosc:3,tawny:3,ruby:3,saut:3}};
const R={food:'',lo:3,hi:10,type:'',body:'',soft:false,skip:0,where:'국내'},BUD=[['1~3만원',1,3],['3~10만원',3,10],['10~20만원',10,20],['20~50만원',20,50],['50만원 이상',50,3000]],BODY={'':'무게','1':'가볍게','3':'보통 무게','5':'묵직하게'};
const myTaste=()=>{const a=DB.logs.filter(l=>l.star>=4&&byId[l.wid]).map(l=>byId[l.wid]);if(!a.length)return null;return{x:[0,1,2,3].map(i=>a.reduce((s,w)=>s+w.x[i],0)/a.length),st:new Set(a.map(w=>w.st)),n:a.length}};
const budName=()=>BUD.find(b=>b[1]===R.lo&&b[2]===R.hi)?.[0]||`${R.lo}~${R.hi}만원`;
function vRec(){
  const m=myTaste();$('#app').innerHTML=`${top1('오늘 뭐 마실까?','',cmpBtn('','추천'))}<div class="ask band" id="ask"></div><div class="fbar" style="top:0" id="fb"></div><div id="rr"></div><p class="cap pad">${m?`별점 4점 이상 준 와인 ${m.n}병의 취향도 함께 반영했습니다.`:'마신 와인에 별점을 남기면 내 취향도 반영됩니다.'}</p>`;drawAsk();
}
function drawAsk(){
  const q=(id,l,v)=>`<button id="${id}"><small>${l}</small><b>${esc(v)}</b>${ic('down')}</button>`,fc=(id,t,on,d=1)=>`<button class="fc ${on?'on':''}" id="${id}" ${d?'':`aria-pressed="${!!on}"`}>${t}${d?ic('down'):'&nbsp;'}</button>`,set=(k,v)=>{R[k]=v;R.skip=0;drawAsk()};
  $('#ask').innerHTML=q('aF','안주',R.food||'상관없음')+q('aB','예산',R.where==='보유 중'?'상관없음':budName())+q('aT','종류',R.type?TYPE_KO[R.type]:'모든 와인');
  $('#fb').innerHTML=fc('aW',BODY[R.body],R.body)+fc('aS','떫은맛 적게',R.soft,0)+fc('aP',{국내:'국내 구매',면세:'면세점'}[R.where]||R.where,R.where!=='국내');
  $('#aF').onclick=()=>sheet('무엇과 드시나요?',[{v:'',t:'상관없음'},...Object.keys(FOOD).map(f=>({v:f,t:f}))],R.food,v=>set('food',v));
  $('#aT').onclick=()=>sheet('와인 종류',[{v:'',t:'모든 와인'},...Object.entries(TYPE_KO).map(([v,t])=>({v,t}))],R.type,v=>set('type',v));
  $('#aW').onclick=()=>sheet('무게감',Object.entries(BODY).map(([v,t])=>({v,t:v?t:'상관없음'})).sort((a,b)=>a.v-b.v),R.body,v=>set('body',v));
  $('#aP').onclick=()=>sheet('어디 있는 와인으로 고를까요?',[{v:'국내',t:'국내'},{v:'면세',t:'면세점 (가격이 확인된 와인만)'},{v:'보유 중',t:'내가 보유 중인 와인',n:new Set(DB.cellar.map(c=>c.wid).filter(Boolean)).size}],R.where,v=>set('where',v));
  $('#aS').onclick=()=>set('soft',!R.soft);
  $('#aB').onclick=()=>{const d=sheet('예산',BUD.map(b=>({v:b[1]+','+b[2],t:b[0]})),R.lo+','+R.hi,v=>{[R.lo,R.hi]=v.split(',').map(Number);if(R.where==='보유 중')R.where='국내';set('skip',0)},`<div class="bud"><label class="f">최소 (만원)${stepper('lo',R.lo,1,'최소 예산')}</label><label class="f">최대 (만원)${stepper('hi',R.hi,1,'최대 예산')}</label><button class="btn pri" id="bo">이 예산으로 보기</button></div>`);
    $('#bo',d).onclick=()=>{const lo=+$('#lo',d).value||0,hi=+$('#hi',d).value||0;if(hi<lo||!hi)return toast('최대 예산을 최소보다 크게 적어 주세요.');R.lo=lo;R.hi=hi;if(R.where==='보유 중')R.where='국내';shut();set('skip',0)}};
  if(R.where==='보유 중'&&!DB.cellar.length){R.where='국내';return drawAsk()}
  drawRec();
}
const dfOf=w=>{const a=pricesOf(w).filter(x=>x.ch==='면세'&&x.kind!=='평소가');return a.length?med(a.map(x=>krw(x.p,x.cur))):null};
function drawRec(){
  const m=myTaste(),el=$('#rr'),own=R.where==='보유 중',price=own?w=>haveN(w.id)?shown(w)[0]??0:null:R.where==='면세'?dfOf:rep;
  const a=WINES.map(w=>{const p=price(w);if(p==null||!own&&(p<R.lo*1e4||p>R.hi*1e4))return null;if(R.type&&w.t!==R.type)return null;let s=0,why=[];
    if(R.food){const f=FOOD[R.food][w.st];if(!f)return null;s+=f*3;why.push(f===3?`${R.food}에 아주 잘 맞음`:`${R.food}에 무난함`)}
    if(R.body){const d=Math.abs(w.x[0]-R.body);if(d>1)return null;s+=2-d}
    if(R.soft){if(w.x[1]>3)return null;s+=(3-w.x[1])*.6;why.push(w.x[1]===0?'떫은맛 없음':'떫은맛이 적은 편')}
    if(m){const d=w.x.reduce((t,v,i)=>t+Math.abs(v-m.x[i]),0);s+=Math.max(0,3-d*.6);if(m.st.has(w.st)){s+=1.5;why.push('높은 별점을 준 와인과 같은 스타일')}}
    if(R.where==='면세'){const h=rep(w);if(h){s+=Math.min(4,h/p);if(h/p>1.15)why.push(`국내 대표가 ${won(h)}보다 쌈`)}}
    else if(!own){const o=overseas(w);if(o.length){const k=p/med(o.map(x=>krw(x.p,x.cur)));if(k<=1.35){s+=1.5;why.push('해외 가격과 차이가 작음')}}}
    if(!own&&DB.logs.some(l=>l.wid===w.id))s-=2;
    return{w,s,p,why}}).filter(Boolean).sort((x,y)=>y.s-x.s||y.w.p.length-x.w.p.length);
  /* 같은 스타일만 몰리지 않게 섞습니다 */
  const out=[],cnt={};let rest=a;while(rest.length){const i=rest.findIndex((x,j)=>(cnt[x.w.st]||0)<=Math.min(...rest.map(y=>cnt[y.w.st]||0))||x.s-3>(rest[j+1]?.s??-9));const x=rest[Math.max(0,i)];out.push(x);cnt[x.w.st]=(cnt[x.w.st]||0)+1;rest=rest.filter(y=>y!==x)}
  if(!out.length){el.innerHTML=`<div class="empty">${glass('R')}<b>조건에 맞는 와인이 없습니다</b>${own?'보유 중인 와인 가운데에는 없습니다. 안주나 종류를 바꿔 보세요.':'예산을 넓히거나 종류·무게 조건을 풀어 보세요.'}</div>`;return}
  R.last=out.map(x=>x.w.id);if(R.skip>=out.length)R.skip=0;const show=out.slice(R.skip,R.skip+5);
  el.innerHTML=`<div class="lh"><h2>추천 와인</h2><span class="xs num">${out.length}종 중 ${R.skip+1}~${R.skip+show.length}</span></div><ul class="list">${show.map(x=>rowHtml(x.w,esc((x.why.length?x.why.slice(0,2):[STYLES[x.w.st].n+' 스타일']).join(' · ')),x.p,R.where==='면세'?'면세':own?shown(x.w)[1]:'')).join('')}</ul>${out.length>5?`<div class="pad"><button class="btn full" id="more">${ic('reset')}다른 와인 보기</button></div>`:''}`;
  if($('#more'))$('#more').onclick=()=>{R.skip+=5;drawRec();scrollTo(0,$('#ask').offsetTop+$('#ask').offsetHeight)};
}

/* ===== 4. 내 기록 ===== */
const okImg=s=>typeof s==='string'&&/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(s);
const logHtml=l=>`<article class="log"><div class="row btw"><h4>${l.wid&&byId[l.wid]?`<a href="#/w/${esc(l.wid)}">${esc(l.name)}</a>`:esc(l.name)}${l.v?` ${esc(l.v)}`:''}</h4><a class="tx" href="#/log/edit/${esc(l.id)}">고치기</a></div><div>${stars(Math.min(5,Math.max(0,+l.star||0)))}</div><div class="sm mut">${esc(String(l.date).replace(/-/g,'.'))}${l.place?' · '+esc(l.place):''}${l.price?' · '+won(+l.price):''}${l.food?' · '+esc(l.food):''}</div>${l.memo?`<p style="margin:8px 0 0;white-space:pre-line">${esc(l.memo)}</p>`:''}${okImg(l.img)?`<img class="photo" src="${l.img}" alt="${esc(l.name)} 사진">`:''}</article>`;
function vLogs(){
  const a=[...DB.logs].sort((x,y)=>String(y.date).localeCompare(String(x.date))),fv=DB.fav.map(i=>byId[i]).filter(Boolean);
  $('#app').innerHTML=`${top1('내가 마신 와인',a.length?`지금까지 ${a.length}번 기록했습니다.`:'')}<div class="pad"><a class="btn pri full" href="#/log/new">${ic('plus')}기록 추가</a></div>${fv.length?`<section class="sec" style="padding-top:8px;border:0"><h2>찜한 와인</h2>${shelf(fv)}</section>`:''}${a.length?`<section class="sec" style="padding-top:4px">${a.map(logHtml).join('')}</section>`:`<div class="empty">${glass('R')}<b>아직 기록이 없습니다</b>별점을 남기면 추천이 내 취향에 맞춰집니다.</div>`}`;
}
async function shrink(file){const u=URL.createObjectURL(file);try{const im=new Image();im.src=u;await im.decode();const k=Math.min(1,1000/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=im.width*k;c.height=im.height*k;c.getContext('2d').drawImage(im,0,0,c.width,c.height);return c.toDataURL('image/jpeg',.8)}finally{URL.revokeObjectURL(u)}}
const photoField=img=>`<label class="up">${ic('cam')}라벨 사진 고르기<input type="file" id="img" accept="image/*"></label><div id="pv0">${okImg(img)?`<img class="photo" src="${img}" alt="저장된 사진"><button type="button" class="tx" id="rmimg">사진 지우기</button>`:''}</div>`;
function bindPhoto(st){const set=()=>{$('#pv0').innerHTML=okImg(st.img)?`<img class="photo" src="${st.img}" alt="고른 사진"><button type="button" class="tx" id="rmimg">사진 지우기</button>`:'';if($('#rmimg'))$('#rmimg').onclick=()=>{st.img='';$('#img').value='';set()}};set();$('#img').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{st.img=await shrink(f);set()}catch(x){toast('사진을 열지 못했습니다. 다른 사진을 골라 주세요.')}}}
function vLog(mode,arg,cid){
  const old=mode==='edit'?DB.logs.find(l=>l.id===arg):null,w=byId[old?old.wid:arg],cel=old?null:DB.cellar.find(c=>cid?c.id===cid:w&&c.wid===w.id);if(mode==='edit'&&!old)return go('#/logs');
  const l=old?{...old}:{id:uid(),wid:w?.id||'',name:w?.ko||(cid&&cel?.name)||'',v:(cid&&cel?.v)||'',date:ymd(),star:0,place:'',price:(cid&&cel?.price)||'',food:'',memo:'',img:''};
  $('#app').innerHTML=`${bar(old?'기록 고치기':'기록 추가')}<form class="sec" id="fm">
  <label class="f">와인<input type="text" id="nm" list="wl" value="${esc(l.name)}" placeholder="이름을 적으면 사전에서 찾아줍니다" required autocomplete="off"><datalist id="wl">${WINES.map(x=>`<option value="${esc(x.ko)}">`).join('')}</datalist></label>
  <div class="f">별점<div class="stars" role="group" aria-label="별점">${[1,2,3,4,5].map(i=>`<button type="button" data-s="${i}" aria-label="${i}점">★</button>`).join('')}</div></div>
  <label class="f">마신 날<input type="date" id="dt" value="${esc(l.date)}" required></label>
  <label class="f">빈티지 (라벨의 연도)<input type="number" inputmode="numeric" id="vi" value="${esc(l.v)}" placeholder="예: 2021"></label>
  <label class="f">장소<input type="text" id="pl" value="${esc(l.place)}" placeholder="예: 집, 친구집, 와인바 이름"></label>
  <label class="f">가격 (원)${stepper('pr',esc(l.price),1000,'가격')}</label>
  <label class="f">같이 먹은 안주<input type="text" id="fd" value="${esc(l.food)}" placeholder="예: 양갈비"></label>
  <label class="f">메모<textarea id="me" placeholder="맛, 분위기, 다시 살지">${esc(l.memo)}</textarea></label>${photoField(l.img)}${cel?`<label class="ck"><input type="checkbox" id="dec" ${cid?'checked':''}><span>보유 중 ${cel.n}병에서 1병 빼기</span></label>`:''}
  <button class="btn pri full" style="margin-top:12px">저장</button>${old?'<button type="button" class="btn full danger" id="del" style="margin-top:8px">이 기록 지우기</button>':''}</form>`;
  $('#bk').onclick=back;const paint=()=>$$('[data-s]').forEach(b=>{b.classList.toggle('on',+b.dataset.s<=l.star);b.setAttribute('aria-pressed',+b.dataset.s===l.star)});paint();$$('[data-s]').forEach(b=>b.onclick=()=>{l.star=+b.dataset.s;paint()});bindPhoto(l);
  if(old)armDelete($('#del'),async()=>{DB.logs=DB.logs.filter(x=>x.id!==l.id);await Store.save();toast('기록을 지웠습니다.');go('#/logs')});
  $('#fm').onsubmit=async e=>{e.preventDefault();const n=$('#nm').value.trim(),f=WINES.find(x=>x.ko===n);Object.assign(l,{name:n,wid:f?.id||'',date:$('#dt').value,v:$('#vi').value,place:$('#pl').value.trim(),price:$('#pr').value,food:$('#fd').value.trim(),memo:$('#me').value.trim()});
    if(old)DB.logs=DB.logs.map(x=>x.id===l.id?l:x);else DB.logs.push(l);const dec=$('#dec')?.checked;if(dec){cel.n--;if(cel.n<1)DB.cellar=DB.cellar.filter(c=>c!==cel)}const ok=await Store.save();if(ok)toast(dec?'기록하고 보유 중에서 1병 뺐습니다.':'기록했습니다.');else if(volatile)toast('이 미리보기에서는 창을 닫으면 기록이 사라집니다.');go('#/logs')};
}
/* 지우기는 두 번 눌러야 실행됩니다 */
function armDelete(b,fn){const t=b.textContent;b.onclick=()=>{if(b.dataset.arm)return fn();b.dataset.arm=1;b.textContent='한 번 더 누르면 지웁니다';setTimeout(()=>{delete b.dataset.arm;b.textContent=t},3000)}}

/* ===== 4-1. 보유 중 목록 ===== */
function vHave(mode,arg){
  if(mode==='new'||mode==='edit')return vHaveForm(mode,arg);if(mode==='pick')return vHavePick(arg||'');
  const ord='RWOSDF',a=DB.cellar.map(c=>({c,w:byId[c.wid]})).sort((x,y)=>(x.w?ord.indexOf(x.w.t):9)-(y.w?ord.indexOf(y.w.t):9)||x.c.name.localeCompare(y.c.name,'ko')),sum=a.reduce((s,x)=>s+x.c.n,0);
  $('#app').innerHTML=`${top1('보유 중',a.length?`${a.length}종, 모두 ${sum}병 있습니다.`:'',new Set(a.map(x=>x.w).filter(Boolean)).size>1?cmpBtn('','보유 중'):'')}<div class="pad"><a class="btn pri full" href="#/have/new">${ic('plus')}와인 넣기</a></div>
  ${a.map(({c,w})=>`<article class="hv">${bottle(w||{t:'R',st:''})}<div class="grow"><div class="row btw"><h4>${w?`<a href="#/w/${w.id}">${esc(c.name)}</a>`:esc(c.name)}</h4><a class="tx" href="#/have/edit/${esc(c.id)}">고치기</a></div>
   <div class="sm mut">${[c.v&&esc(c.v)+'년산',c.price&&won(+c.price)+'에 구매',c.place&&esc(c.place)].filter(Boolean).join(' · ')||(w?esc(w.c+' · '+w.r):'사전에 없는 와인')}</div>${w?`<div class="sm mut">안주: ${esc(w.f.slice(0,2).join(', '))}</div>`:''}
   <div class="row btw" style="margin-top:10px"><span class="cnt"><button class="pm" data-n="-1" data-c="${esc(c.id)}" aria-label="한 병 빼기">${ic('minus')}</button><b class="num">${c.n}병</b><button class="pm" data-n="1" data-c="${esc(c.id)}" aria-label="한 병 더하기">${ic('plus')}</button></span><a class="btn mini" href="#/log/new/${w?w.id:'-'}/${esc(c.id)}">마셨어요</a></div></div></article>`).join('')||`<div class="empty">${glass('R')}<b>보유 중인 와인이 없습니다</b>와인 카드의 '보유 추가'나 위 버튼으로 넣어 주세요.</div>`}
  ${a.length?'<p class="cap pad">\'마셨어요\'를 누르면 기록을 남기면서 1병이 빠집니다. 추천에서도 보유 중인 와인만 골라 볼 수 있습니다.</p>':''}`;
  $$('[data-n]').forEach(b=>b.onclick=async()=>{const c=DB.cellar.find(x=>x.id===b.dataset.c),n=c.n+ +b.dataset.n;if(n<1)return toast("마지막 병은 '마셨어요'나 '고치기'에서 뺄 수 있습니다.");c.n=n;await Store.save();keep(()=>vHave())});
}
function vHaveForm(mode,arg){
  const old=mode==='edit'?DB.cellar.find(c=>c.id===arg):null,w=byId[arg];if(mode==='edit'&&!old)return go('#/have');
  const c=old?{...old}:{id:uid(),wid:w?.id||'',name:w?.ko||'',v:'',n:1,price:'',place:'',date:ymd()};
  $('#app').innerHTML=`${bar(old?'보유 와인 고치기':'보유 중에 넣기')}<form class="sec" id="fm">
  <label class="f">와인<input type="text" id="nm" list="wl" value="${esc(c.name)}" placeholder="이름을 적으면 사전에서 찾아줍니다" required autocomplete="off"><datalist id="wl">${WINES.map(x=>`<option value="${esc(x.ko)}">`).join('')}</datalist></label>
  <label class="f">몇 병${stepper('nn',c.n,1,'병 수',1)}</label>
  <label class="f">빈티지 (라벨의 연도)<input type="number" inputmode="numeric" id="vi" value="${esc(c.v)}" placeholder="예: 2018"></label>
  <label class="f">산 가격 (원, 한 병)${stepper('pr',esc(c.price),1000,'가격')}</label>
  <label class="f">산 곳<input type="text" id="pl" value="${esc(c.place)}" placeholder="예: 면세점, 이마트, 선물"></label>
  <button class="btn pri full" style="margin-top:12px">저장</button>${old?'<button type="button" class="btn full danger" id="del" style="margin-top:8px">보유 중에서 지우기</button>':''}</form>`;
  $('#bk').onclick=()=>back('#/have');if(old)armDelete($('#del'),async()=>{DB.cellar=DB.cellar.filter(x=>x.id!==c.id);await Store.save();toast('보유 중에서 지웠습니다.');go('#/have')});
  $('#fm').onsubmit=async e=>{e.preventDefault();const n=$('#nm').value.trim(),f=WINES.find(x=>x.ko===n);Object.assign(c,{name:n,wid:f?.id||'',n:Math.max(1,Math.round(+$('#nn').value||1)),v:$('#vi').value,price:$('#pr').value,place:$('#pl').value.trim()});await putHave(c,old);toast('보유 중에 저장했습니다.');go('#/have')};
}
/* 같은 와인·같은 빈티지는 한 줄로 합칩니다 */
async function putHave(c,old){const same=DB.cellar.find(x=>x.id!==c.id&&x.name===c.name&&x.v===c.v);if(old)DB.cellar=DB.cellar.map(x=>x.id===c.id?c:x);else if(same)same.n+=c.n;else DB.cellar.push(c);await Store.save()}
/* 링크로 여러 병을 한 번에 넣기: #/have/pick/아이디:연도,아이디 */
function vHavePick(q){
  const a=q.split(',').map(x=>x.split(':')).map(([i,v])=>({w:byId[i],v:/^\d{4}$/.test(v)?v:''})).filter(x=>x.w);if(!a.length)return go('#/have');
  $('#app').innerHTML=`${bar('보유 중에 넣을까요?')}<ul class="list">${a.map(x=>rowHtml(x.w,x.v?x.v+'년산 1병':'1병')).join('')}</ul><div class="pad"><button class="btn pri full" id="ok">${a.length}병 넣기</button></div>`;
  $('#bk').onclick=()=>back('#/have');$('#ok').onclick=async()=>{for(const x of a)await putHave({id:uid(),wid:x.w.id,name:x.w.ko,v:x.v,n:1,price:'',place:'',date:ymd()});toast('보유 중에 넣었습니다.');swap('#/have')};
}

/* ===== 5. 공부 ===== */
const PAGES=[['types','와인 종류 여섯 가지','레드부터 주정강화까지, 온도와 안주'],['grapes','포도 품종','20가지의 맛과 산지'],['france','프랑스','마을별 좋은 와이너리'],['world','나라별 와인','이탈리아부터 독일까지'],['grades','등급 제도','나라마다 다른 기준'],['label','라벨 읽기','여섯 곳만 보면 됩니다'],['vintage','빈티지','지역별 좋은 해'],['words','용어 사전','바디, 탄닌, 떼루아']];
const rangeOf=a=>{const p=a.map(rep).filter(x=>x!=null);return p.length?`${won(Math.min(...p))} ~ ${won(Math.max(...p))}<br><span class="xs">사전 속 ${p.length}종의 국내 가격, 가운데 ${won(med(p))}</span>`:'확인한 국내 가격 없음'};
const initial=c=>{const n=c.charCodeAt(0)-0xAC00;return n>=0&&n<11172?'ㄱㄱㄴㄷㄷㄹㅁㅂㅂㅅㅅㅇㅈㅈㅊㅋㅌㅍㅎ'[Math.floor(n/588)]:'A–Z'};
function vStudy(p,arg){
  const page=PAGES.find(x=>x[0]===p),h=(b,sub='',tb='')=>{$('#app').innerHTML=bar(page[1],sub)+tb+b;$('#bk').onclick=()=>back('#/study');bindTabs()};
  if(!page){$('#app').innerHTML=`${top1('와인 공부')}<div class="tiles" style="padding-top:18px">${PAGES.map(([k,t,d],i)=>`<a class="tile ${i%7?'':'wide'}" style="--c:${TILE[k][0]}" href="#/study/${k}">${TILE[k][1]}<b>${t}</b><span>${d}</span></a>`).join('')}</div>`;return}
  const towns=TOWNS.split('\n').map(l=>l.split('|'));
  const town=t=>{const m=t[2].match(/^(.+?)\s+([A-ZÀ-Ž].*)$/),ws=WINES.filter(w=>w.c===t[0]&&w.r.includes(t[5]));return`<div class="town"><h4>${esc(m?m[1]:t[2])}${m?` <small lang="fr">${esc(m[2])}</small>`:''}</h4><p style="margin:0">${esc(t[3])}</p><dl class="facts"><dt>와이너리</dt><dd>${esc(t[4])}</dd></dl>${shelf(ws)}</div>`};
  const group=ts=>[...new Set(ts.map(t=>t[1]))].map(g=>`<section class="sec"><h2>${esc(g)}</h2>${ts.filter(t=>t[1]===g).map(town).join('')}</section>`).join('');
  if(p==='types'){
    const at=v=>(v-4)/16*100,rows=TYPES.map(t=>`<a class="t${t.t}" href="#/study/types/${t.t}" data-j="${t.t}">${glass(t.t)}<span>${t.k.replace('샴페인·','')}</span><span class="rg num" style="--a:${at(t.r[0])}%;--b:${(t.r[1]-t.r[0])/16*100}%"><i></i><em class="${t.r[1]>15?'r':''}">${t.r[0]}~${t.r[1]}℃</em></span></a>`).join('');
    h(`<section class="sec"><h2>마시기 좋은 온도</h2><div class="temp">${rows}</div><p class="cap">왼쪽일수록 차갑게 마십니다. 냉장고는 보통 3~5℃입니다.</p></section>`+TYPES.map(t=>{const ws=WINES.filter(w=>w.t===t.t);return`<section class="sec" id="k${t.t}"><div class="kind"><div><h2>${t.k}</h2><p>${t.how}</p></div>${glass(t.t)}</div><dl class="facts" style="margin-top:10px"><dt>맛</dt><dd>${t.feel}</dd><dt>안주</dt><dd>${t.food}</dd><dt>온도</dt><dd>${t.temp}</dd><dt>알아두기</dt><dd>${t.tip}</dd><dt>가격</dt><dd class="num">${rangeOf(ws)}</dd></dl><button class="btn full" style="margin-top:18px" data-see="${t.t}">${t.k} ${ws.length}종 보기</button></section>`}).join(''));
    $$('[data-j]').forEach(a=>a.onclick=e=>{e.preventDefault();const y=$('#k'+a.dataset.j).getBoundingClientRect().top+scrollY-52;scrollTo({top:y,behavior:'smooth'})});
    $$('[data-see]').forEach(b=>b.onclick=()=>{Object.assign(F,{own:false,viv:false,q:'',band:0,country:'',sort:'band',type:b.dataset.see});go('#/')});
  }
  if(p==='grapes'){
    const list=k=>GRAPES.split('\n').map(l=>l.split('|')).filter(g=>g[2]===k).map(g=>{const x=g[3].split(',').map(Number),ws=WINES.filter(w=>w.g.includes(g[7])||(g[8]&&w.g.includes(g[8])));return`<details><summary>${cluster(k==='레드'?'R':'W',x[0])}<span><b>${g[0]}</b><small lang="en">${g[1]}</small></span>${ic('down')}</summary><div><p>${g[4]}</p>${tasteBars(x,['바디','탄닌','산도'])}<dl class="facts"><dt>산지</dt><dd>${g[5]}</dd><dt>안주</dt><dd>${g[6]}</dd><dt>가격</dt><dd class="num">${rangeOf(ws)}</dd></dl>${ws.length?`<a class="btn full" href="#/find/${encodeURIComponent(g[7])}">이 품종 와인 ${ws.length}종 보기</a>`:''}</div></details>`}).join('');
    const c=arg==='화이트'?'화이트':'레드';h(`<section class="sec gr" style="padding-top:8px">${list(c)}<p class="cap">포도 색이 진할수록 묵직한 품종입니다. 가격에는 다른 품종과 섞은 와인도 들어 있습니다.</p></section>`,'',tabs(['레드','화이트'],c,'#/study/grapes/'));
  }
  if(p==='france'){const fr=towns.filter(t=>t[0]==='프랑스'),rs=[...new Set(fr.map(t=>t[1].split(' ')[0]))],c=rs.includes(arg)?arg:rs[0];h(`${c===rs[0]?`<section class="sec"><p class="lead">${COUNTRY.프랑스}</p></section>`:''}${group(fr.filter(t=>t[1].split(' ')[0]===c))}`,'',tabs(rs,c,'#/study/france/'))}
  if(p==='world'){const cs=[...new Set(towns.map(t=>t[0]))].filter(c=>c!=='프랑스'),c=cs.includes(arg)?arg:cs[0],ws=WINES.filter(w=>w.c===c);h(`<section class="sec"><p class="lead">${COUNTRY[c]}</p><dl class="facts"><dt>가격</dt><dd class="num">${rangeOf(ws)}</dd></dl>${ws.length?`<button class="btn full" id="cf" style="margin-top:18px">${c} 와인 ${ws.length}종 보기</button>`:''}</section>${group(towns.filter(t=>t[0]===c))}`,'',tabs(cs,c,'#/study/world/'));if($('#cf'))$('#cf').onclick=()=>{Object.assign(F,{own:false,viv:false,q:'',band:0,type:'',sort:'band',country:c});go('#/')}}
  if(p==='grades'){const G=GRADES.split('<h3>').slice(1).map(x=>x.split('</h3>')),ns=G.map(g=>g[0].split('·').length>2?'그 외 나라':g[0]),i=Math.max(0,ns.indexOf(arg));h(`<section class="sec art">${G[i][1].replace(/<\/summary>/g,ic('down')+'</summary>')}</section>`,'',tabs(ns,ns[i],'#/study/grades/'))}
  if(p==='label')h(`<section class="sec art">${LABEL.replace('<div class="lbl">',`<div class="lbl"><svg viewBox="-2 0 114 60" aria-hidden="true">${chateau('#6D2E74')}</svg>`)}</section>`);
  if(p==='vintage')h(`<section class="sec">${vKey}<p class="cap">Wine Spectator 빈티지 차트(2026년 1월), 100점 만점입니다. 지역 전체 점수입니다.</p></section><section class="sec">${Object.values(VINT).map(v=>`<h4 style="margin:0 0 8px">${v.n}</h4>${strip(v.y)}<div style="height:18px"></div>`).join('')}</section>`,'색이 진한 해를 고르면 됩니다.');
  if(p==='words'){const G=GLOSSARY.split('\n').map(l=>l.split('|')).sort((a,b)=>a[0].localeCompare(b[0],'ko'));
    h('<section class="sec gls" id="wr" style="padding-top:0"></section>','',`<div class="find band" style="top:52px"><label class="sf">${ic('search')}<input type="search" id="wq" placeholder="용어 찾기" aria-label="용어 찾기" autocomplete="off"><button class="x" type="button" id="wx" aria-label="지우기">${ic('x')}</button></label></div>`);
    const d=q=>{let k='';$('#wr').innerHTML=G.filter(g=>norm(g[0]+g[1]).includes(norm(q))).map(g=>{const i=initial(g[0]),t=i!==k?`${k?'</dl>':''}<h2>${i}</h2><dl>`:'';k=i;return`${t}<dt>${g[0]}</dt><dd>${g[1]}</dd>`}).join('')+(k?'</dl>':'<div class="empty">찾는 용어가 없습니다.</div>')};d('');$('#wq').oninput=e=>d(e.target.value);$('#wx').onclick=e=>{e.preventDefault();$('#wq').value='';d('')}}
}

/* ===== 웹앱 업데이트: 열 때마다 새 내용을 받아 두고, 있으면 알립니다 ===== */
const Up={on:!!window.WEBAPP&&'serviceWorker'in navigator,ask:null,asked:false,
  check(){navigator.serviceWorker.ready.then(r=>{r.update().catch(()=>{});r.active?.postMessage('check')})},
  start(){if(!Up.on)return;navigator.serviceWorker.register('sw.js').catch(()=>{});navigator.storage?.persist?.();
    navigator.serviceWorker.addEventListener('message',e=>{if(e.data==='new')Up.show();else if(Up.asked){Up.asked=false;toast(e.data==='same'?'이미 최신입니다.':'인터넷에 연결되지 않아 확인하지 못했습니다.')}});
    Up.check();document.addEventListener('visibilitychange',()=>{if(!document.hidden)Up.check()});
    addEventListener('beforeinstallprompt',e=>{e.preventDefault();Up.ask=e;if(location.hash==='#/more')vMore()})},
  show(){if($('#newv'))return;Up.asked=false;const d=document.createElement('div');d.id='newv';d.innerHTML='<span>새 내용이 도착했습니다</span><button>적용</button>';d.lastChild.onclick=()=>location.reload();document.body.append(d)}};

/* ===== 6. 더보기 ===== */
function vMore(){const m=(h,i,t,d)=>`<li><a href="#/${h}">${ic(i)}<span class="grow"><b>${t}</b><span>${d}</span></span>${ic('next')}</a></li>`;$('#app').innerHTML=`${top1('더보기')}<ul class="menu">${m('todo','note',`추가할 목록${DB.todo.length?` ${DB.todo.length}`:''}`,'사전에 없던 와인 적어 두기')}${m('duty','bag','면세 한도 계산','2리터, 400달러 안인지 확인')}${m('backup','save','백업과 되돌리기','기록을 파일로 저장하고 새 폰으로 옮기기')}${m('fx','coin','환율',`${DB.fx.date} 기준 1달러 ${DB.fx.USD.toLocaleString()}원`)}${m('about','info','자료 출처와 한계',`가격 ${WINES.reduce((s,w)=>s+w.p.length,0)}건, 2026년 12월 정리`)}</ul><div class="pad" style="padding-top:0">${Up.on?`<button class="btn full" id="upd">${ic('reset')}업데이트 확인</button>`:''}${Up.ask?'<button class="btn full" id="inst" style="margin-top:8px">홈 화면에 추가</button>':''}<p class="cap">버전 ${VER} · 와인 ${WINES.length}종${Up.on?' · 인터넷에 연결된 채로 열면 새 내용을 스스로 받아 옵니다.':''}</p></div>`;
  if($('#upd'))$('#upd').onclick=()=>{Up.asked=true;Up.check();toast('새 내용이 있는지 확인하고 있습니다.')};if($('#inst'))$('#inst').onclick=()=>{Up.ask.prompt();Up.ask=null;vMore()}}
function vTodo(mode,arg){
  if(mode==='new'){const s={img:''};$('#app').innerHTML=`${bar(`추가할 와인 적기`)}<form class="sec" id="fm"><label class="f">이름 (라벨에 적힌 그대로)<input type="text" id="nm" value="${esc(arg||'')}"></label><label class="f">빈티지<input type="number" inputmode="numeric" id="vi" placeholder="예: 2021"></label><label class="f">본 가격 (원)${stepper('pr','',1000,'가격')}</label><label class="f">본 곳<input type="text" id="pl"></label><label class="f">메모<textarea id="me"></textarea></label>${photoField('')}<button class="btn pri full" style="margin-top:12px">저장</button></form>`;$('#bk').onclick=back;bindPhoto(s);
    $('#fm').onsubmit=async e=>{e.preventDefault();const n=$('#nm').value.trim();if(!n&&!s.img)return toast('이름이나 사진 중 하나는 넣어 주세요.');DB.todo.push({id:uid(),name:n||'이름 모름(사진)',v:$('#vi').value,price:$('#pr').value,place:$('#pl').value.trim(),memo:$('#me').value.trim(),img:s.img,date:ymd()});await Store.save();toast('추가할 목록에 적었습니다.');go('#/todo')};return}
  const a=DB.todo;$('#app').innerHTML=`${bar(`추가할 목록`)}<div class="pad"><a class="btn pri full" href="#/todo/new">${ic('plus')}와인 적기</a></div>${a.length?`<section class="sec" style="padding-top:4px">${a.map(t=>`<article class="log"><div class="row btw"><b class="grow">${esc(t.name)}${t.v?' '+esc(t.v):''}</b><button class="tx" data-del="${esc(t.id)}">지우기</button></div><div class="sm mut">${esc(String(t.date).replace(/-/g,'.'))}${t.price?' · '+won(+t.price):''}${t.place?' · '+esc(t.place):''}</div>${t.memo?`<p style="margin:4px 0 0">${esc(t.memo)}</p>`:''}${okImg(t.img)?`<img class="photo" src="${t.img}" alt="${esc(t.name)} 사진">`:''}</article>`).join('')}</section><div class="pad"><button class="btn full" id="cp">목록 글로 복사하기</button><p class="cap">복사한 글을 Claude에게 보내면 사전에 넣을 수 있습니다.</p><textarea id="cpt" hidden readonly></textarea></div>`:`<div class="empty">${glass('W')}<b>비어 있습니다</b>검색해도 안 나온 와인을 여기에 적어 두세요.</div>`}`;
  $('#bk').onclick=()=>back('#/more');$$('[data-del]').forEach(b=>armDelete(b,async()=>{DB.todo=DB.todo.filter(t=>t.id!==b.dataset.del);await Store.save();vTodo()}));
  if($('#cp'))$('#cp').onclick=()=>copyText('와인 백과사전에 추가할 목록\n'+a.map(t=>`- ${t.name}${t.v?' '+t.v:''}${t.price?`, ${t.price}원`:''}${t.place?`, ${t.place}`:''} (${t.date})${t.memo?' '+t.memo:''}`).join('\n'),$('#cpt'));
}
async function copyText(t,ta){try{await navigator.clipboard.writeText(t);toast('복사했습니다.')}catch(e){ta.hidden=false;ta.value=t;ta.select();let ok=false;try{ok=document.execCommand('copy')}catch(x){}toast(ok?'복사했습니다.':'아래 글을 길게 눌러 복사해 주세요.')}}
function vDuty(){
  const L=[{n:1,ml:750,d:100}];const draw=()=>{const ml=L.reduce((s,x)=>s+x.n*x.ml,0),d=L.reduce((s,x)=>s+x.n*x.d,0),ok=ml<=2000&&d<=400;
    $('#dr').innerHTML=`<div class="verdict ${ok?'lo':'hi'}"><b>${ok?'면세 한도 안입니다':'한도를 넘었습니다'}</b><span class="num">총 ${(ml/1000).toFixed(2)}L / 2L · $${d.toLocaleString()} / $400</span></div>`};
  const body=()=>{$('#dl').innerHTML=L.map((x,i)=>`<div class="sec"><div class="row"><b class="grow">와인 ${i+1}</b>${L.length>1?`<button class="tx" data-x="${i}">빼기</button>`:''}</div><label class="f">병 수${stepper('n'+i,x.n,1,'병 수')}</label><label class="f">한 병 용량 (ml)${stepper('m'+i,x.ml,250,'용량')}</label><label class="f">한 병 가격 (달러)${stepper('d'+i,x.d,5,'가격')}</label></div>`).join('');L.forEach((x,i)=>{[['n','n'],['m','ml'],['d','d']].forEach(([a,k])=>$('#'+a+i).oninput=e=>{x[k]=+e.target.value||0;draw()})});$$('[data-x]').forEach(b=>b.onclick=()=>{L.splice(+b.dataset.x,1);body();draw()})};
  $('#app').innerHTML=`${bar(`면세 한도 계산`,`술은 합쳐서 2리터 이하, 400달러 이하면 면세입니다. 병 수 제한은 없습니다. 750ml 와인은 사실상 두 병까지입니다.`)}<div class="pad" id="dr"></div><div id="dl"></div><div class="pad"><button class="btn full" id="ad">${ic('plus')}와인 하나 더</button><p class="cap">2026년 10월 기사 기준입니다. 출국 전에 관세청 안내를 한 번 확인하세요.</p></div>`;
  $('#bk').onclick=()=>back('#/more');$('#ad').onclick=()=>{L.push({n:1,ml:750,d:100});body();draw()};body();draw();
}
const FXROW=[['USD','1달러',10,1],['EUR','1유로',10,1],['JPY','100엔',10,100],['GBP','1파운드',10,1],['AUD','1호주달러',10,1],['VND','1,000동',1,1000]];
function vFx(){$('#app').innerHTML=`${bar(`환율`,`면세가와 해외가를 원화로 바꿀 때 씁니다. 인터넷이 없어도 되도록 직접 고치는 방식입니다.`)}<form class="sec" id="fm">${FXROW.map(([k,t,s,m])=>`<label class="f">${t} (원)${stepper('x'+k,+(DB.fx[k]*m).toFixed(2),s,t)}</label>`).join('')}<button class="btn pri full">저장</button></form><p class="cap pad" style="margin:0">처음 값: 2026년 12월 24일 매매기준율(한국씨티은행, 호주달러는 한국수출입은행). 베트남 동은 12월 18일 시세(Trading Economics)</p>`;$('#bk').onclick=()=>back('#/more');
  $('#fm').onsubmit=async e=>{e.preventDefault();const n={};for(const [k,,,m] of FXROW){const v=+$('#x'+k).value/m;if(!(v>0))return toast('0보다 큰 값을 적어 주세요.');n[k]=v}DB.fx={...n,date:ymd()};await Store.save();toast('환율을 바꿨습니다.');go('#/more')}}
function vBackup(){
  $('#app').innerHTML=`${bar(`백업과 되돌리기`)}<div class="warn">기록은 이 휴대폰 안에만 있습니다. 앱을 지우거나 폰을 바꾸면 사라지니 가끔 백업해 주세요.</div><section class="sec"><h2>백업</h2><p class="sm mut">마신 기록 ${DB.logs.length}건, 보유 중 ${DB.cellar.length}종, 추가할 와인 ${DB.todo.length}건, 내가 넣은 가격 ${DB.prices.length}건</p><button class="btn pri full" id="ex">파일로 저장</button><textarea id="ext" hidden readonly style="margin-top:8px"></textarea></section><section class="sec"><h2>되돌리기</h2><p class="sm mut">백업 파일을 고르면 지금 기록에 합칩니다. 지금 기록은 지워지지 않습니다.</p><label class="up">${ic('save')}백업 파일 고르기<input type="file" id="im" accept=".json,application/json"></label></section>`;
  $('#bk').onclick=()=>back('#/more');
  $('#ex').onclick=()=>{const t=JSON.stringify({app:'wine-dict',v:1,date:ymd(),...DB}),n=`와인백과사전-백업-${ymd()}.json`;if(window.AndroidApp){window.AndroidApp.save(n,t);return}if(self!==top)return copyText(t,$('#ext'));
    try{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([t],{type:'application/json'}));a.download=n;a.click();toast('백업 파일을 저장했습니다.')}catch(e){copyText(t,$('#ext'))}};
  $('#im').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{const j=JSON.parse(await f.text());if(j.app!=='wine-dict')throw 0;const mg=(k)=>{const have=new Set(DB[k].map(x=>x.id)),add=(Array.isArray(j[k])?j[k]:[]).filter(x=>x&&x.id&&!have.has(x.id));DB[k]=[...DB[k],...add];return add.length};
      j.prices=(j.prices||[]).filter(x=>x.p>0&&/^\d{4}-\d{2}$/.test(x.ym)&&CH[x.ch]&&SYM[x.cur]);const n=mg('logs'),m=mg('todo'),p=mg('prices');j.cellar=(j.cellar||[]).filter(x=>x&&x.n>0&&typeof x.name==='string');const h=mg('cellar');DB.fav=[...new Set([...DB.fav,...(j.fav||[]).filter(x=>byId[x])])];await Store.save();vBackup();toast(`기록 ${n}건, 보유 ${h}종, 목록 ${m}건, 가격 ${p}건을 합쳤습니다.`)}catch(x){toast('이 앱의 백업 파일이 아닙니다.')}};
}
function vAbout(){const s={};WINES.forEach(w=>w.p.forEach(p=>{const k=SRC[p[0]];const n=k.ch+'|'+k.seller+'|'+k.ym+'|'+k.url;s[n]=(s[n]||0)+1}));
  $('#app').innerHTML=`${bar(`자료 출처와 한계`)}<section class="sec"><ul style="padding-left:18px;margin:0"><li>가격은 표에 적힌 연·월에 확인한 값입니다. 앱이 스스로 갱신하지 않습니다.</li><li>국내 가격은 매장 행사가가 많아 백화점이나 와인바보다 낮을 수 있습니다.</li><li>과거 가격은 기사와 블로그에서 찾은 것만 있어 드문드문합니다.</li><li>맛 등급과 안주는 품종·산지 스타일을 바탕으로 Claude가 정리했습니다.</li><li>평점은 사이트마다 기준이 달라 서로 섞지 않고 따로 적었습니다. 비비노 평점은 데일리샷 상품 화면에 표시된 값입니다.</li><li>후기는 원문을 옮기지 않고, Wine Enthusiast에 2017년까지 실린 후기(공개 자료, CC BY-NC-SA 4.0)에서 맛과 향 표현이 나온 횟수를 세어 정리했습니다.</li><li>평론가 점수와 구매자 평점은 <a href="https://www.wine.com/" target="_blank" rel="noopener">Wine.com</a>, 고급 와인 일부의 평점은 <a href="https://delectable.com/" target="_blank" rel="noopener">Delectable</a>에서 확인했습니다.</li><li>'유명한 해'는 널리 알려진 평가를 정리한 것이고, 점수표는 지역 전체 점수입니다.</li><li>라벨 사진을 알아보는 기능은 인터넷이 필요해 넣지 않았습니다. 이름으로 찾아 주세요.</li><li>병 그림은 와인 스타일을 나타낸 것이고 실제 병 사진이 아닙니다.</li><li>글씨체는 Pretendard와 마루 부리(SIL Open Font License 1.1)입니다.</li></ul></section><section class="sec"><h2>가격 정보원</h2><table><tr><th>정보원</th><th>연·월</th><th>건수</th></tr>${Object.entries(s).sort().map(([k,n])=>{const[c,b,y,u]=k.split('|');return`<tr><td>${c}<br><a href="${esc(u)}" target="_blank" rel="noopener">${esc(b)}</a></td><td class="num">${y.replace('-','.')}</td><td class="num">${n}</td></tr>`}).join('')}</table><p class="xs" style="margin:0">링크는 인터넷이 있을 때만 열립니다.</p></section>`;$('#bk').onclick=()=>back('#/more')}

/* ===== 화면 이동 ===== */
const go=h=>{if(location.hash===h)render();else location.hash=h};
let idx=0,swapping=false;const back=(to='#/')=>{idx>0?history.back():go(typeof to==='string'?to:'#/')},swap=h=>{swapping=true;location.replace(h)};
const pos={};let lastKey='#/',lastI=0;const keep=f=>{const y=scrollY;f();scrollTo(0,y)};
const NAV=[['#/','찾기','search'],['#/rec','추천','glass'],['#/have','보유 중','wine'],['#/logs','내 기록','note'],['#/study','공부','book'],['#/more','더보기','more']];
function render(restore){
  const h=location.hash||'#/',[,p,a,b,c]=h.split('/').map(x=>{try{return decodeURIComponent(x)}catch(e){return x}});
  if(p==='find'){Object.assign(F,{own:false,viv:false,q:a,band:0,type:'',country:'',sort:'band'});return swap('#/')}
  ({'':vHome,w:()=>vWine(a),price:()=>byId[a]?vPrice(a):vHome(),rec:vRec,cmp:()=>vCmp(a),pick:()=>vPick(a,b),logs:vLogs,log:()=>vLog(a,b,c),have:()=>vHave(a,b),study:()=>vStudy(a,b),more:vMore,todo:()=>vTodo(a,b),duty:vDuty,fx:vFx,backup:vBackup,about:vAbout}[p||'']||vHome)();
  const tab={w:'#/',cmp:'#/',pick:'#/',price:'#/',log:'#/logs',todo:'#/more',duty:'#/more',fx:'#/more',backup:'#/more',about:'#/more'}[p]||'#/'+(p||'');
  $('nav div').innerHTML=NAV.map(([u,t,i])=>`<a href="${u}" ${u===tab?'aria-current="page"':''}>${ic(i)}${t}</a>`).join('');enhance();
  scrollTo(0,restore?pos[idx]||0:0);onscroll();
}
onscroll=()=>{const b=$('.bar');if(b)b.classList.toggle('on',scrollY>(b.nextElementSibling?.classList.contains('hero')?90:46))};
document.addEventListener('click',e=>{const b=e.target.closest('[data-step]');if(!b)return;const i=document.getElementById(b.dataset.for),s=+b.dataset.step;let v=(parseFloat(i.value)||(i.id==='pp'?rep(byId[location.hash.split('/')[2]])&&$('#pc').value==='KRW'?nice(rep(byId[location.hash.split('/')[2]]))-s:0:0))+s;i.value=Math.max(0,+v.toFixed(2));i.dispatchEvent(new Event('input',{bubbles:true}))});
/* 방문 순서를 history.state에 적어 뒤로 갈 때 보던 위치로 돌아갑니다 */
history.scrollRestoration='manual';
addEventListener('scroll',()=>{if(!dlg)pos[idx]=scrollY},{passive:true});
addEventListener('popstate',()=>{if(dlg){const d=dlg;dlg=null;d.close();d.remove()}});
addEventListener('hashchange',()=>{const s=history.state,old=s&&s.i!=null;if(old)idx=s.i;else{if(!swapping)idx++;history.replaceState({i:idx},'')}const keepY=swapping&&$('.tabs');swapping=false;const y=scrollY;render(old);if(keepY&&$('.tabs')){const t=$('.hd').offsetHeight;scrollTo(0,Math.min(y,t))}});
const mq=matchMedia('(prefers-color-scheme:dark)'),th=()=>{const r=document.documentElement;if(!r.dataset.host)r.dataset.theme=(window.AndroidApp?AndroidApp.dark():mq.matches)?'dark':'light'};window.applyTheme=th;
if(document.documentElement.dataset.theme)document.documentElement.dataset.host=1;th();mq.addEventListener?.('change',th);
Up.start();
Store.open().then(()=>{idx=history.state?.i||0;history.replaceState({i:idx},'');render();if(!window.AndroidApp&&self!==top)$('#app').insertAdjacentHTML('afterbegin','<div class="warn">웹 미리보기입니다. 인터넷이 필요하고, 여기에 남긴 기록은 앱으로 옮겨지지 않습니다.</div>')});
