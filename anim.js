/* 網站動畫：封面、抱抱、時間軸、倒數、清單與記帳的小回饋 */
(()=>{
'use strict';
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
const $=i=>document.getElementById(i);
const qs=(s,r=document)=>[...r.querySelectorAll(s)];
const rnd=(a,b)=>a+Math.random()*(b-a);
const pick=a=>a[Math.floor(Math.random()*a.length)];
// 測試用：網址加 ?now=2027-01-26T15:00 可以模擬當下時間
const NOW=(()=>{const q=new URLSearchParams(location.search).get('now');const d=q?new Date(q):null;return d&&!isNaN(d)?()=>new Date(d):()=>new Date()})();

if(!calm)document.documentElement.classList.add('anim');
else qs('.hero .car, .mmap .walker animateMotion').forEach(c=>c.remove());

/* ---------- 特效：彩帶、噴花 ---------- */
let fx=null;
const layer=()=>{if(!fx||!fx.isConnected){fx=document.createElement('div');fx.className='fx';fx.setAttribute('aria-hidden','true');document.body.append(fx)}return fx};
const COLORS=['#ff5a5f','#ffd34d','#2bb5d6','#1f8a5a','#ff9466','#8a63d2'];
function confetti(n=70){
 if(calm)return;
 const L=layer(),W=innerWidth,H=innerHeight;
 for(let i=0;i<n;i++){
  const el=document.createElement('i');
  if(Math.random()<.35){el.textContent=pick(['🌺','🐟','🌺','⭐']);el.style.fontSize=rnd(16,26)+'px'}
  else{el.style.cssText=`width:${rnd(7,11)}px;height:${rnd(10,16)}px;background:${pick(COLORS)};border-radius:2px`}
  L.append(el);
  const x=rnd(0,W),dx=rnd(-80,80),r=rnd(-540,540),d=rnd(2400,4200);
  el.animate([{transform:`translate(${x}px,-30px) rotate(0deg)`},{transform:`translate(${x+dx}px,${H+40}px) rotate(${r}deg)`}],{duration:d,delay:rnd(0,900),easing:'cubic-bezier(.25,.4,.5,1)',fill:'both'}).onfinish=()=>el.remove();
 }
}
function burst(x,y,chars=['🐟','🌺','✨']){
 if(calm)return;
 const L=layer();
 for(let i=0;i<9;i++){
  const el=document.createElement('i');el.textContent=pick(chars);el.style.fontSize=rnd(14,22)+'px';L.append(el);
  const a=rnd(0,Math.PI*2),dist=rnd(40,90);
  el.animate([{transform:`translate(${x-9}px,${y-9}px) scale(.4)`,opacity:1},{transform:`translate(${x-9+Math.cos(a)*dist}px,${y-9+Math.sin(a)*dist-30}px) scale(1) rotate(${rnd(-90,90)}deg)`,opacity:0}],{duration:rnd(650,950),easing:'cubic-bezier(.2,.8,.4,1)',fill:'both'}).onfinish=()=>el.remove();
 }
}
function party(title,sub){
 const p=document.createElement('div');p.className='party';p.setAttribute('role','status');
 p.innerHTML=`<div><img src="img/cat-go.jpg" alt="抱抱開心地叫"><b></b><small></small></div>`;
 p.querySelector('b').textContent=title;p.querySelector('small').textContent=sub;
 const close=()=>p.remove();p.addEventListener('click',close);
 document.body.append(p);setTimeout(close,4200);confetti(90);
}

/* ---------- 抱抱：點一下會跳、換一句話；泡泡打字 ---------- */
const LINES={
 home:['摸摸頭可以，摸肚子要收費喔。','聽說沖繩的魚很好吃，幫我記下來！','我已經在練習說「めんそーれ」了喵。','往左滑就可以看每天的行程喔！'],
 flights:['靠窗的位子讓我坐好不好？','行李箱裡有我的位置嗎？','飯店有游泳池耶，我只看不下水。'],
 d1:['暖暮的叉燒可以分我一片嗎？','飛機上的點心要分我一口。','沖繩比台灣快一小時，我的晚餐也要提早！','單軌電車好像會飛的貓跳台。'],
 d2:['阿古豬炸豬排的邊邊可以給我嗎？','鯨鯊好大，比我大好多好多倍！','蝦蝦飯的蝦殼留給我。','海豚會跳圈圈，我也會跳沙發！'],
 d3:['淳久堂的扭蛋幫我轉一顆貓咪的！','達摩不倒翁跟我一樣推不倒。','厚切牛舌！厚切牛舌！','在波上宮幫我許願：罐罐吃不完。'],
 d4:['市場的魚都要讓我先聞聞！','生魚片我可以吃一片嗎？','今天睡到自然醒最棒了。','帶一包金楚糕回來給我聞聞。','沙翁看起來好像毛球喵。'],
 d5:['要回家了，有沒有想我？','記得幫我帶伴手禮喔！','我在門口等你們～'],
 games:['再玩一局嘛！','我是扭蛋機的老闆喵。','小魚乾存起來可以多轉扭蛋！'],
 pay:['錢包要拿好，不要被海鷗叼走。','罐罐的錢也要記進去喔！','記一筆，硬幣就會掉進錢包喔。'],
 todo:['保母的電話寫好了嗎？','護照、錢包、手機，還有我！','全部勾完有驚喜喔～']
};
const textNode=say=>[...say.childNodes].find(n=>n.nodeType===3&&n.data.trim());
function typeOut(say,txt){
 const t=textNode(say);if(!t)return;
 clearInterval(say._ty);
 if(calm){t.data=txt;return}
 let i=0;t.data='';say.classList.add('typing');
 say._ty=setInterval(()=>{i++;t.data=txt.slice(0,i);if(i>=txt.length){clearInterval(say._ty);say.classList.remove('typing')}},55);
}
for(const b of qs('.buddy')){
 const img=b.querySelector('img'),say=b.querySelector('.say');if(!img||!say)continue;
 const t=textNode(say);if(!t)continue;
 say._orig=t.data;
 img.setAttribute('role','button');img.tabIndex=0;img.setAttribute('aria-label','摸摸抱抱');
 const poke=()=>{
  img.classList.remove('hop');void img.offsetWidth;img.classList.add('hop');
  const pane=b.closest('.pane'),pool=[say._orig,...(LINES[pane&&pane.id]||[])].filter(x=>x!==textNode(say).data);
  typeOut(say,pick(pool));
  const r=img.getBoundingClientRect();burst(r.left+r.width/2,r.top+10,['💕','🐟','✨']);
 };
 img.addEventListener('click',poke);
 img.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();poke()}});
}
// 第一次滑到某一頁時，抱抱的話一個字一個字出現
const seen=new Set();
const paneIO=new IntersectionObserver(es=>{for(const e of es){
 if(!e.isIntersecting||seen.has(e.target.id))continue;seen.add(e.target.id);
 qs('.buddy .say',e.target).forEach((s,k)=>setTimeout(()=>typeOut(s,s._orig||textNode(s).data),250+k*400));
}},{root:$('main'),threshold:.55});
if(!calm)qs('.pane').forEach(p=>paneIO.observe(p));

/* ---------- 時間軸：一格一格浮上來 ---------- */
if(!calm){
 const io=new IntersectionObserver(es=>{
  let k=0;for(const e of es){if(!e.isIntersecting)continue;e.target.style.transitionDelay=(k++*90)+'ms';e.target.classList.add('in');io.unobserve(e.target)}
 },{threshold:.12});
 qs('.tl li').forEach(li=>io.observe(li));
 setTimeout(()=>qs('.tl li:not(.in)').forEach(li=>{const r=li.getBoundingClientRect();if(r.width===0)li.classList.add('in')}),3000);
}

/* ---------- 旅行當天：標出「現在」這一格 ---------- */
const WORD={'上午':9*60,'中午':12*60,'下午':14*60,'晚上':19*60,'全天':0};
function markNow(){
 qs('.tl li.now').forEach(li=>{li.classList.remove('now');li.querySelector('.nowtag')?.remove()});
 const d=NOW(),y=d.getFullYear(),m=d.getMonth(),day=d.getDate();
 if(y!==2027||m!==0||day<24||day>28)return;
 const pane=$('d'+(day-23));if(!pane)return;
 const mins=d.getHours()*60+d.getMinutes();
 let hit=null;
 for(const li of qs('.tl > li',pane)){
  const t=li.querySelector('.tm')?.textContent.replace(/\s/g,'')||'';
  const hm=t.match(/(\d{1,2}):(\d{2})/);
  const w=Object.keys(WORD).find(x=>t.includes(x));
  const v=hm?(+hm[1])*60+(+hm[2]):w!==undefined?WORD[w]:null;
  if(v!==null&&v<=mins)hit=li;
 }
 if(!hit)return;
 hit.classList.add('now');
 const tag=document.createElement('span');tag.className='nowtag';tag.textContent='現在 · 我們在這裡';
 const bx=hit.querySelector('.bx'),ti=bx&&bx.querySelector('.ti');if(ti)ti.before(tag);else bx?.prepend(tag);
}
markNow();setInterval(markNow,60000);

/* ---------- 倒數：翻牌 ---------- */
(()=>{
 const b=$('cdn');if(!b||calm)return;
 const n=parseInt(b.textContent,10);if(!(n>0))return;
 let v=n+12;b.textContent=v;
 const tick=()=>{v--;b.textContent=v;b.classList.remove('flip');void b.offsetWidth;b.classList.add('flip');if(v>n)setTimeout(tick,v-n<4?190:85)};
 setTimeout(tick,500);
})();
// 出發當天：滿版撒花（每天一次）
(()=>{
 const d=NOW();if(!(d.getFullYear()===2027&&d.getMonth()===0&&d.getDate()===24))return;
 const k='oka2027-party-dep';try{if(localStorage.getItem(k))return;localStorage.setItem(k,'1')}catch(e){}
 setTimeout(()=>party('今天出發囉！','めんそーれ 沖繩～抱抱在家等你們'),700);
})();

/* ---------- 清單：打勾噴小魚乾，全勾完抱抱慶祝 ---------- */
$('cl')?.addEventListener('change',e=>{
 const c=e.target;if(!c.matches('input[type=checkbox]'))return;
 if(c.checked){const r=c.getBoundingClientRect();burst(r.left+r.width/2,r.top+r.height/2)}
 const all=qs('#cl input[type=checkbox]');
 if(c.checked&&all.every(x=>x.checked))setTimeout(()=>party('全部準備好了！','護照、行李、抱抱的保母都 OK，出發囉～'),350);
});

/* ---------- 數字滾動：記帳總額、換算結果 ---------- */
function roll(el,dur){
 if(!el||calm)return;
 const parse=s=>{const m=s.match(/^(\D*?)(-?[\d,]+(?:\.\d+)?)(.*)$/s);if(!m)return null;const num=m[2].replace(/,/g,'');return{pre:m[1],v:parseFloat(num),dec:(num.split('.')[1]||'').length,post:m[3]}};
 const fmt=(v,dec)=>v.toLocaleString('en-US',{minimumFractionDigits:dec,maximumFractionDigits:dec});
 let last=parse(el.textContent),mine=null,raf=0;
 new MutationObserver(()=>{
  const s=el.textContent;if(s===mine)return;
  const t=parse(s);const from=last?last.v:null;last=t;cancelAnimationFrame(raf);
  if(!t||from===null||from===t.v)return;
  const t0=performance.now();
  const step=now=>{const k=Math.min(1,(now-t0)/dur),e=1-Math.pow(1-k,3);mine=t.pre+fmt(from+(t.v-from)*e,t.dec)+t.post;el.textContent=mine;if(k<1)raf=requestAnimationFrame(step);else mine=null};
  raf=requestAnimationFrame(step);
 }).observe(el,{childList:true,characterData:true,subtree:true});
}
roll($('tJ'),900);roll($('tT'),900);roll($('cout'),260);

/* ---------- 記一筆：硬幣掉進錢包 ---------- */
document.addEventListener('submit',e=>{
 if(calm||e.target.id!=='xf'||!($('xamt')?.value||'').trim())return;
 const btn=$('xsave'),wal=document.querySelector('#pay .sechd img');if(!btn||!wal)return;
 const a=btn.getBoundingClientRect(),b=wal.getBoundingClientRect();
 const c=document.createElement('img');c.src='img/ira-yen.png';c.alt='';
 c.style.cssText='position:fixed;left:0;top:0;width:34px;height:34px;z-index:70;pointer-events:none';
 document.body.append(c);
 const off=b.bottom<0||b.top>innerHeight;
 const x0=a.left+a.width/2-17,y0=a.top-17,x1=off?x0:b.left+b.width/2-17,y1=off?y0-10:b.top+b.height*.55-17,mx=(x0+x1)/2,my=Math.min(y0,y1)-120;
 c.animate([
  {transform:`translate(${x0}px,${y0}px) rotateY(0deg) scale(.6)`},
  {transform:`translate(${mx}px,${my}px) rotateY(540deg) scale(1.1)`,offset:.5},
  {transform:`translate(${x1}px,${y1}px) rotateY(1080deg) scale(.5)`,opacity:.9}
 ],{duration:900,easing:'cubic-bezier(.3,.1,.4,1)',fill:'both'}).onfinish=()=>{
  c.remove();if(off){burst(x0+17,y0,['✨','💰','✨']);return}wal.classList.remove('wig');void wal.offsetWidth;wal.classList.add('wig');
  const r=wal.getBoundingClientRect();burst(r.left+r.width/2,r.top+r.height/2,['✨','💰','✨']);
 };
},true);

window.okaFx={confetti,burst,party};
})();
