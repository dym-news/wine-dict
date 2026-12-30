// 자료(txt)와 화면(css, js)을 한 파일 index.html로 합칩니다.  실행: node build.js
const fs=require('fs'),path=require('path'),rd=f=>fs.readFileSync(path.join(__dirname,f),'utf8').replace(/\r/g,'').trim();
const font=(n,f,w)=>`@font-face{font-family:"${n}";font-weight:${w};font-display:block;src:url(data:font/woff2;base64,${fs.readFileSync(path.join(__dirname,'font',f+'.woff2')).toString('base64')}) format("woff2")}\n`;
const S=(n,t,x,temp,open,f)=>({n,t,x,temp,open,f});
const STYLES={
gew:S('게뷔르츠트라미너','W',[3,0,2,2],'8~10℃','차갑게 바로',['팟타이','새우 커리','훈제 연어','묑스테르 치즈']),
alba:S('스페인 화이트','W',[2,0,4,1],'8~10℃','차갑게 바로',['생굴','문어 숙회','감바스 알 아히요','봉골레 파스타']),
jura:S('쥐라 화이트','W',[4,0,5,1],'12~14℃','30분 전에 열기, 너무 차지 않게',['숙성 콩테 치즈','로스트 치킨과 모렐 버섯','호두','송아지 크림 스튜']),
tba:S('귀부 리슬링','D',[4,0,5,5],'8~10℃','작은 잔에 차갑게, 조금씩',['로크포르 치즈','살구 타르트','푸아그라','크렘 브륄레']),
bdx:S('보르도 레드','R',[3,3,3,1],'16~18℃','바로 마시거나 30분 전에 열기',['소고기 스튜','떡갈비','미트소스 스파게티','카망베르 치즈']),
bdxw:S('보르도 화이트','W',[4,0,4,1],'10~12℃','10분 전에 꺼내기',['랍스터 구이','광어 버터구이','가리비 관자','염소 치즈']),
mer:S('캘리포니아식 메를로','R',[4,3,3,1],'16~18℃','30분 전에 열기',['오리 가슴살 구이','버섯 피자','소고기 미트볼','카망베르 치즈']),
ama:S('아마로네','R',[5,4,3,2],'16~18℃','1~2시간 전에 열기, 큰 잔 사용',['소고기 와인찜','소갈비찜','파르미지아노 레지아노','블루 치즈']),
spred:S('스페인 레드','R',[4,3,3,1],'15~17℃','20~30분 전에 열기',['하몽','초리소','양고기 스튜','만체고 치즈']),
swsp:S('달콤한 레드 스파클링','S',[2,1,3,5],'6~8℃','차갑게 바로',['초콜릿 케이크','딸기','베리 타르트']),
ice:S('아이스와인','D',[5,0,5,5],'6~8℃','작은 잔에 차갑게',['블루 치즈','레몬 타르트','복숭아 타르트']),
tok:S('토카이','D',[4,0,5,5],'8~10℃','작은 잔에 차갑게',['푸아그라','로크포르 치즈','살구 타르트']),
bdxL:S('보르도 왼쪽 강변 레드','R',[4,4,3,1],'16~18℃','어린 빈티지는 1~2시간 전에 열기',['소고기 안심 스테이크','양갈비 구이','비프 부르기뇽','콩테 치즈','미몰레트 치즈']),
bdxR:S('보르도 오른쪽 강변 레드','R',[4,3,3,1],'16~18℃','1시간 전에 열기',['오리 콩피','한우 안심','트러플 리소토','카망베르 치즈']),
cab:S('캘리포니아식 카베르네','R',[5,4,3,1],'16~18℃','30분~1시간 전에 열기',['립아이 스테이크','한우 채끝','수제 버거','숙성 체다 치즈','양갈비']),
chcab:S('칠레 레드','R',[4,4,3,1],'16~18℃','30분 전에 열기',['LA갈비','양갈비','소고기 엠파나다','숙성 고다 치즈']),
burR:S('부르고뉴 피노 누아','R',[2,2,4,1],'14~16℃','20분 전에 열기, 큰 잔 사용',['오리 가슴살 구이','로스트 치킨','양송이 버터볶음','브리 치즈']),
newpn:S('신대륙 피노 누아','R',[3,2,4,1],'14~16℃','바로 마셔도 좋음',['훈제 오리','연어 스테이크','버섯 피자','닭갈비']),
burW:S('오크 숙성 샤르도네','W',[4,0,3,1],'10~12℃','10분 전에 꺼내기',['랍스터 버터구이','가리비 관자','로스트 치킨','까르보나라']),
chab:S('샤블리','W',[2,0,5,1],'8~10℃','차갑게 바로',['생굴','광어회','봉골레 파스타','염소 치즈']),
sb:S('소비뇽 블랑','W',[2,0,5,1],'7~9℃','차갑게 바로',['생굴','새우 세비체','아스파라거스 구이','페타 치즈 샐러드']),
ries:S('리슬링','W',[2,0,5,3],'7~9℃','차갑게 바로',['팟타이','간장게장','돼지고기 수육','연어 초밥']),
itw:S('이탈리아 화이트','W',[2,0,4,1],'8~10℃','차갑게 바로',['봉골레 파스타','농어 구이','오징어 튀김','프로슈토 멜론']),
champ:S('샴페인','S',[3,0,5,1],'8~10℃','차갑게, 넓은 화이트 잔도 좋음',['생굴','프라이드 치킨','캐비아 카나페','브리야 사바랭 치즈','새우 튀김']),
cava:S('까바·스파클링','S',[2,0,4,1],'6~8℃','차갑게 바로',['감바스 알 아히요','하몽','감자튀김','오징어 튀김']),
mosc:S('모스카토','D',[1,0,3,5],'6~8℃','차갑게 바로',['딸기 생크림 케이크','복숭아 타르트','리코타 치즈와 꿀']),
rose:S('프로방스 로제','O',[2,1,4,1],'8~10℃','차갑게 바로',['니수아즈 샐러드','새우 구이','브라타 치즈와 토마토','하몽 멜론']),
neb:S('네비올로','R',[4,5,5,1],'16~18℃','1~2시간 전에 열기, 큰 잔 사용',['트러플 타야린 파스타','소고기 와인찜','양갈비','파르미지아노 레지아노']),
bru:S('브루넬로','R',[4,4,4,1],'16~18℃','1시간 전에 열기',['티본 스테이크','멧돼지 라구 파스타','페코리노 치즈','양고기 스튜']),
chi:S('키안티','R',[3,3,4,1],'15~17℃','20분 전에 열기',['마르게리타 피자','라구 파스타','토마토 미트볼','페코리노 치즈']),
stosc:S('슈퍼 투스칸','R',[4,4,3,1],'16~18℃','1시간 전에 열기',['소고기 탈리아타','라구 파스타','양갈비','페코리노 치즈']),
rioja:S('리오하','R',[3,3,3,1],'15~17℃','20~30분 전에 열기',['새끼양 구이','하몽 이베리코','만체고 치즈','초리소']),
ribera:S('리베라 델 두에로·토로','R',[4,4,3,1],'16~18℃','1시간 전에 열기',['새끼양 구이','한우 채끝','이베리코 목살','만체고 치즈']),
mourv:S('모나스트렐·무르베드르','R',[4,3,2,1],'15~17℃','20~30분 전에 열기',['양꼬치','초리소','목살 구이','하몽']),
prim:S('프리미티보','R',[5,3,3,2],'15~17℃','바로 마셔도 좋음',['라구 파스타','불고기','바비큐 폭립','고다 치즈']),
zin:S('진판델 블렌드','R',[5,3,2,2],'15~17℃','20분 전에 열기',['바비큐 폭립','칠리 콘 카르네','페퍼로니 피자','훈제 치즈']),
syr:S('북부 론 시라','R',[4,4,3,1],'16~18℃','1~2시간 전에 열기',['양갈비 허브구이','후추 스테이크','오리 구이','콩테 치즈']),
srhone:S('남부 론 레드','R',[4,3,2,1],'15~17℃','30분~1시간 전에 열기',['양고기 스튜','프로방스식 오리구이','라타투이','카망베르 치즈']),
shz:S('호주 쉬라즈','R',[5,4,3,1],'16~18℃','30분~1시간 전에 열기',['양갈비','바비큐 폭립','후추 스테이크','숙성 체다 치즈']),
mal:S('말벡','R',[4,3,3,1],'16~18℃','30분 전에 열기',['숯불 소갈비','엠파나다','치미추리 스테이크','블루 치즈']),
ruby:S('루비 포트','F',[4,3,3,5],'16~18℃','개봉 후 냉장 보관, 2~4주 안에',['다크 초콜릿','스틸턴 블루 치즈','체리 타르트']),
auscab:S('호주 카베르네','R',[4,4,3,1],'16~18℃','30분~1시간 전에 열기',['양갈비','립아이 스테이크','숙성 체다 치즈']),
viet:S('베트남 레드','R',[3,3,3,1],'16℃ 안팎','더운 날은 살짝 차게',['소고기 라롯 구이','돼지갈비 구이','비프 스테이크']),
tawny:S('토니 포트','F',[4,2,3,5],'12~14℃','살짝 차게, 개봉 후 한두 달 가능',['스틸턴 블루 치즈','피칸 파이','크렘 브륄레','구운 아몬드']),
sher:S('드라이 셰리','F',[3,0,3,1],'7~9℃','차갑게, 개봉 후 냉장 보관하고 1~2주 안에',['하몽 이베리코','구운 아몬드','올리브','새우튀김']),
px:S('달콤한 셰리·PX','F',[5,0,3,5],'10~14℃','작은 잔에 조금씩, 개봉 후 한두 달 가능',['바닐라 아이스크림','다크 초콜릿','블루 치즈','호두 파이']),
mad:S('마데이라','F',[4,1,5,4],'12~16℃','개봉 후에도 몇 달은 맛이 잘 변하지 않음',['견과류 타르트','콩테 치즈','캐러멜 푸딩','다크 초콜릿']),
gru:S('그뤼너 벨트리너','W',[2,0,4,1],'8~10℃','차갑게 바로',['비너 슈니첼','아스파라거스 구이','돼지고기 수육','연어 초밥']),
vio:S('비오니에','W',[4,0,2,1],'10~12℃','10분 전에 꺼내기',['가리비 관자','랍스터 버터구이','치킨 크림 커리','브리 치즈']),
beau:S('보졸레','R',[2,2,4,1],'12~14℃','살짝 차게 바로',['샤퀴테리','로스트 치킨','버섯 피자','브리 치즈']),
saf:S('남아공 레드','R',[4,4,3,1],'16~18℃','30분~1시간 전에 열기',['양갈비','바비큐 폭립','소고기 스테이크','숙성 고다 치즈']),
leb:S('레바논 레드','R',[4,3,4,1],'16~18℃','1시간 전에 열기, 찌꺼기는 가라앉혀 따르기',['양꼬치','양고기 스튜','소고기 케밥','숙성 콩테 치즈']),
pas:S('말린 포도로 만든 스위트','D',[4,0,4,5],'8~10℃','작은 잔에 차갑게',['블루 치즈','아몬드 비스코티','살구 타르트','견과류 케이크']),
saut:S('소테른','D',[5,0,4,5],'8~10℃','차갑게 바로',['푸아그라','로크포르 치즈','살구 타르트']),
};
const SRC={};for(const l of rd('sources.txt').split('\n')){const[k,ch,country,seller,ym,cur,mul,kind,url]=l.split('|');SRC[k]={ch,country,seller,ym,cur,kind,url:encodeURI(url),mul:+mul}}
const yr=v=>v&&(v.length===4?v:(+v>40?'19':'20')+v);
const P={};for(const l of (rd('prices.txt')+'\n'+rd('prices2.txt')).split('\n')){const[id,...a]=l.trim().split(' ');P[id]??=[];for(const x of a){let[body,url]=x.split('@@'),sq='';[body,sq]=body.split('~');const m=body.match(/^([a-z]+\d*):(.+)$/);if(!m||!SRC[m[1]])throw Error('가격 줄 오류 '+id+' '+x);let rest=m[2],item='';if(rest.includes('@'))[rest,item]=rest.split('@');
  for(const q of rest.split(',')){const[v,p]=q.includes('/')?q.split('/'):['',q],n=Math.round(+p*SRC[m[1]].mul*100)/100;if(!(n>0))throw Error('숫자 오류 '+id+' '+x);const r=[m[1],yr(v)||'',n];if(url||item||sq)r.push(url||(item?'https://dailyshot.co/m/item/'+item:'~'+sq.replace(/_/g,' ')));P[id].push(r)}}}
/* 비비노 평점: 데일리샷 상품 화면에 표시된 값(2026년 12월). 없는 와인은 비워 둡니다 */
const VIV={};for(const l of rd('vivino.txt').split('\n')){const[i,v]=l.split(' ');if(!(+v>=1&&+v<=5))throw Error('비비노 평점 오류 '+l);VIV[i]=+v}
/* 평론가 점수·구매자 평점(Wine.com 화면), 딜렉터블 평점: 아이디|빈티지:점수;…|평점,명수|평점,명수,전문가평점,명수 */
const CR={};for(const l of rd('scores.txt').split('\n')){const[i,c,b,d]=l.split('|');const o=CR[i]={};if(c)o.c=c.split(';').map(x=>{const[v,s]=x.split(':');return[v.endsWith('*')?yr(v.slice(0,-1))+'*':yr(v)||'',s.split(',').map(z=>{const n=+z.slice(2);if(!(n>=80&&n<=100))throw Error('평론가 점수 오류 '+l);return[z.slice(0,2),n]})]});if(b)o.b=b.split(',').map(Number);if(d){const[v,...n]=d.split(',');o.d=[...n.map(Number),v?+v:0]}}
/* 전문지 후기 분석: 아이디|건수|평균|최저|최고|해:점수,…|표현:건수,…|탄닌 단단,탄닌 부드러움,신맛,묵직함,가벼움,단맛,바로 마심,묵힘 */
const DN=[],RV={};for(const l of rd('reviews.txt').split('\n')){const[i,n,a,lo,hi,y,d,s]=l.split('|');RV[i]=[+n,+a,+lo,+hi,y?y.split(',').map(x=>x.split(':').map(Number)):[],d?d.split(',').map(x=>{const[k,v]=x.split(':');let j=DN.indexOf(k);if(j<0)j=DN.push(k)-1;return[j,+v]}):[],s.split(',').map(Number)]}
const VINT={};for(const l of rd('vintage.txt').split('\n')){const[k,n,s]=l.split('|');VINT[k]={n,y:s.split(' ').map(x=>{const[y,v]=x.split(':');return[+yr(y),+v]})}}
let b=0;const W=[];for(const l of rd('wines.txt').split('\n')){if(l[0]==='#'){b=+l[1];continue}const[id,ko,en,st,c,r,g,vk,d,f,al,x7,x8]=l.split('|');const s=STYLES[st];if(!s)throw Error('스타일 없음 '+id+st);if(!P[id])throw Error('가격 없음 '+id);
  let gr='',lg='';for(const z of[x7,x8])if(z){if(/^[\d,]+$/.test(z))gr=z;else lg=z}const x=[...s.x];gr.split(',').forEach((v,i)=>{if(v!=='')x[i]=+v});
  W.push({id,b,ko,en,st,t:s.t,c,r,g,vk,d,f:f.split(';'),al,lg,x,vv:VIV[id],cr:CR[id],rv:RV[id],p:P[id]})}
for(const k in STYLES){delete STYLES[k].x;delete STYLES[k].t}for(const k in SRC)delete SRC[k].mul;
for(const w of W){const u=new Set();w.p=w.p.filter(p=>{const k=p.slice(0,3).join();return u.has(k)?false:u.add(k)})}
for(const id in P)if(!W.some(w=>w.id===id))throw Error('모르는 와인 '+id);
for(const o of[CR,RV,VIV])for(const id in o)if(!W.some(w=>w.id===id))throw Error('모르는 와인 '+id);
module.exports={W,SRC,VINT};
const VER='1.9.1';
const js=`const VER='${VER}';\nconst WINES=${JSON.stringify(W)};\nconst SRC=${JSON.stringify(SRC)};\nconst VINT=${JSON.stringify(VINT)};\nconst DN=${JSON.stringify(DN)};\nconst STYLES=${JSON.stringify(STYLES)};\n${rd('study.js')}\n${rd('art.js')}\n${rd('app.js')}`.replace(/<\/script/g,'<\\/script');
const html=`<!DOCTYPE html>\n<html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>나만의 와인 백과사전</title><meta name="claude:search" content="와인 950여 종의 국내·면세·해외 가격 그래프, 평점과 후기 분석, 맛 등급, 안주, 빈티지와 와인 공부 페이지"><meta name="format-detection" content="telephone=no"><style>\n${font('Pre','ui','45 920')}${font('Buri','title','700')}${rd('design.css')}\n</style></head><body><main id="app"></main><nav aria-label="메뉴"><div></div></nav><div id="toast" role="status"></div><script>\n${js}\n</script></body></html>`;
// 앱 파일은 out/web에 만들고, 저장소 폴더라면 맨 위 폴더에도 바로 덮어씁니다
const out=path.join(__dirname,'../out'),web=path.join(out,'web');fs.mkdirSync(web,{recursive:true});fs.writeFileSync(path.join(out,'index.html'),html);
/* 웹앱용: 홈 화면에 추가할 수 있고 스스로 업데이트되는 같은 화면 */
const head='<link rel="manifest" href="manifest.webmanifest"><link rel="icon" href="icon-192.png"><link rel="apple-touch-icon" href="icon-192.png"><meta name="theme-color" media="(prefers-color-scheme:light)" content="#E4D8EE"><meta name="theme-color" media="(prefers-color-scheme:dark)" content="#2D1F36"><meta name="robots" content="noindex"><script>window.WEBAPP=1</script>';
fs.writeFileSync(path.join(web,'index.html'),html.replace('<style>',()=>head+'<style>'));
for(const f of['sw.js','manifest.webmanifest','icon-192.png','icon-512.png'])fs.copyFileSync(path.join(__dirname,'web',f),path.join(web,f));fs.writeFileSync(path.join(web,'.nojekyll'),'');
if(fs.existsSync(path.join(__dirname,'../.git')))for(const f of fs.readdirSync(web))fs.copyFileSync(path.join(web,f),path.join(__dirname,'..',f));
if(require.main===module)console.log('와인',W.length,'가격',W.reduce((s,w)=>s+w.p.length,0),'크기',Math.round(html.length/1024)+'KB');
