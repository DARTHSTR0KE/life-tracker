// The mentor's rules. No AI, no network: the same tasks always give the same plan.
const hm=m=>{m=((m%1440)+1440)%1440;return Math.floor(m/60)+':'+String(m%60).padStart(2,'0')};
const dur=m=>m<60?m+'\u00a0min':Math.floor(m/60)+'\u00a0h'+(m%60?'\u00a0'+m%60:'');
const r5=x=>Math.round(x/5)*5,r15=x=>Math.floor(x/15)*15;
const DAYN=['today','tomorrow','Wednesday','Thursday','Friday','Saturday'];
const RULES={share:.7,maxBig:3,smallUpTo:20,smallSitting:60,minGap:20,longestStretch:90,shortestPart:40,breathe:10,lunch:45};
// ---- how long things really take: his own past, or a careful guess
function real(t,past){const p=past[t.kind];return p&&p.n>=3?r5(t.est*Math.min(2,Math.max(1,p.x))):r5(t.est*1.25)}
// ---- what a day can hold
function room(day,from){const B=day.events.map(e=>({a:e.leave||e.from,b:e.to+(e.after==null?RULES.breathe:e.after),e}));
 if(from<day.lunch+15)B.push({a:day.lunch,b:day.lunch+RULES.lunch,e:{title:'Lunch',lunch:1}});B.sort((x,y)=>x.a-y.a);
 const G=[];let c=from;for(const b of B){if(b.b<=c)continue;if(b.a-c>=RULES.minGap)G.push([c,Math.min(b.a,day.end)]);c=Math.max(c,b.b)}if(day.end-c>=RULES.minGap)G.push([c,day.end]);
 const free=G.reduce((s,g)=>s+g[1]-g[0],0);return{gaps:G,free,plan:r15(free*day.share)}}
// ---- what comes first, and the reason in words
function weigh(t){const R=[];const w=t.wait;
 if(t.due===0)R.push([40,'it is due today']);else if(t.due===1)R.push([25,'it is due tomorrow']);else if(t.due!=null&&t.due<=5)R.push([10,'it is due '+DAYN[t.due]]);
 if(w==='stuck')R.push([30,(t.who||'someone')+' is waiting']);if(w==='costs')R.push([20,'waiting costs you']);
 if(t.matters)R.push([15,'it matters and nobody will chase you for it']);if(t.carried&&w!=='nothing')R.push([Math.min(15,5*t.carried),'it has moved '+t.carried+' days already']);
 R.sort((a,b)=>b[0]-a[0]);return{points:R.reduce((s,r)=>s+r[0],0),why:R.slice(0,2).map(r=>r[1])}}
const because=t=>{const w=weigh(t).why;return w.length?w.join(', and '):'nothing breaks if it waits'};
const order=(T,past)=>T.slice().sort((a,b)=>weigh(b).points-weigh(a).points||real(a,past)-real(b,past)||a.id-b.id);
// time for a task inside a plan: all of it, or the first part of something too long for today
const mins=(p,t,past)=>p&&p.part&&p.part[t.id]||real(t,past);
const isSmall=(t,past)=>real(t,past)<=RULES.smallUpTo;
// ---- three big things, one sitting of small ones, and the rest is not today
function pick(T,cap,past){const O=order(T,past),small=[],big=[],not=[];let sm=0;
 for(const t of O.filter(t=>isSmall(t,past))){if(sm+real(t,past)<=RULES.smallSitting&&weigh(t).points>0){small.push(t.id);sm+=real(t,past)}else not.push(t.id)}
 let left=cap-sm;const B=O.filter(t=>!isSmall(t,past));
 for(const t of B){const m=real(t,past);if(big.length<RULES.maxBig&&(m<=left||!big.length)&&weigh(t).points>0){big.push(t.id);left-=m}else not.push(t.id)}
 // something that matters but nobody chases gets a place too, even if only its first hour; or it never happens
 const part={},get=id=>T.find(t=>t.id===id),c=B.find(t=>t.matters&&!big.includes(t.id));
 if(c&&!big.some(id=>get(id).matters)){if(big.length===RULES.maxBig){const l=get(big[2]);if(l.wait!=='stuck'&&l.due!==0){big.pop();left+=real(l,past);not.unshift(l.id)}}
  if(big.length<RULES.maxBig&&left>=RULES.shortestPart){const m=real(c,past);if(m>left)part[c.id]=r5(Math.min(60,left)-2);big.push(c.id);not.splice(not.indexOf(c.id),1)}}
 return{big,small,not,part}}
const total=(p,T,past)=>[...p.big,...p.small].reduce((s,id)=>s+mins(p,T.find(t=>t.id===id),past),0);
// ---- when the day is too full: who leaves
function leaver(p,T,past,keep){return order(p.big.map(id=>T.find(t=>t.id===id)),past).reverse().find(t=>t.id!==keep&&t.due!==0)||null}
function when(t){return t.due!=null&&t.due>0?DAYN[Math.max(1,t.due-1)]:t.due===0?'tomorrow':t.est>30?'Saturday':'tomorrow'}
// ---- times
function place(p,T,day,from,past){const G=room(day,from).gaps.map(g=>g.slice()),out=[];
 const put=(t,min,label,first)=>{let left=min,part=0,parts=[];for(const g of G){while(left>0&&g[1]-g[0]>=Math.min(left,RULES.shortestPart)&&(left<=RULES.shortestPart?g[1]-g[0]>=left:true)){
   let n=Math.min(left,g[1]-g[0],RULES.longestStretch);if(left-n>0&&left-n<20)n=left-n>0&&g[1]-g[0]>=left?left:n;parts.push({id:t,from:g[0],to:g[0]+n,label});g[0]+=n+RULES.breathe;left-=n;if(left<=0)break;if(g[1]-g[0]<RULES.shortestPart)break}if(left<=0)break}
  parts.forEach((x,i)=>{x.part=parts.length>1?[i+1,parts.length]:null;out.push(x)});return left<=0};
 const fits=[];p.big.forEach(id=>{const t=T.find(x=>x.id===id);fits.push([id,put(id,mins(p,t,past),t.title)])});
 if(p.small.length){const m=p.small.reduce((s,id)=>s+real(T.find(t=>t.id===id),past),0);let g=G.filter(g=>g[0]>=day.slump&&g[1]-g[0]>=m)[0]||G.filter(g=>g[1]-g[0]>=m)[0];if(g){out.push({id:'small',from:g[0],to:g[0]+m,label:'Small things, one sitting'});g[0]+=m+RULES.breathe}}
 day.events.forEach(e=>out.push({id:'ev',from:e.from,to:e.to,label:e.title,leave:e.leave,ev:1}));if(from<day.lunch+15)out.push({id:'lunch',from:day.lunch,to:day.lunch+RULES.lunch,label:'Lunch',ev:1});
 if(day.walk){const w=day.walk,H=G.filter(g=>g[0]<=w.before-w.min&&g[1]-g[0]>=w.min),far=g=>Math.abs(Math.max(g[0],Math.min(w.at,g[1]-w.min))-w.at),g=H.sort((a,b)=>far(a)-far(b))[0];if(g){const a=Math.max(g[0],Math.min(w.at||g[0],g[1]-w.min));out.push({id:'walk',from:a,to:a+w.min,label:'Walk',note:w.note})}}
 out.sort((a,b)=>a.from-b.from);return{blocks:out,fits}}
// ---- "what now?"
function gapTask(min,T,done,past){return order(T.filter(t=>!done.includes(t.id)&&real(t,past)<=min),past)[0]||null}
function replan(p,T,day,now,past,done=[]){const q={big:p.big.filter(i=>!done.includes(i)),small:p.small.filter(i=>!done.includes(i)),not:p.not.slice(),part:p.part||{}},moved=[];let cap=room(day,now).plan;
 while(total(q,T,past)>cap&&q.big.length>1){const l=leaver(q,T,past,q.big[0])||T.find(t=>t.id===q.big[q.big.length-1]);q.big=q.big.filter(i=>i!==l.id);q.not.unshift(l.id);moved.push(l)}
 return{plan:q,moved,...place(q,T,day,now,past)}}
// ---- the parts made for him: quick things first, short clocks, and nothing that gets lost
const QUICK=2,ROUND=20,REST_AFTER=3;
const quicks=(T,done=[])=>T.filter(t=>t.est<=QUICK&&!done.includes(t.id)&&!t.held).sort((a,b)=>(b.carried||0)-(a.carried||0)||a.id-b.id);
// which one first: the best that is left, never a list
function lead(T,cap,past,skip=[],done=[]){const L=T.filter(t=>!done.includes(t.id)&&!t.held&&t.est>QUICK),P=pick(L,cap,past),q=[...P.big,...P.small].map(i=>L.find(t=>t.id===i)),o=q.concat(order(L,past).filter(t=>!q.includes(t)&&weigh(t).points>0));const c=o.filter(t=>!skip.includes(t.id));return{one:c[0]||o[0]||null,rest:order(q.filter(t=>t!==(c[0]||o[0])),past),not:P.not.map(i=>L.find(t=>t.id===i)).filter(t=>t!==(c[0]||o[0]))}}
// when to bring something back: real moments of this day, never "later"
function holdTimes(now,day){const inEv=m=>day.events.find(e=>m>=(e.leave||e.from)&&m<e.to),R=[];let a=Math.ceil((now+30)/5)*5,e=inEv(a);if(e)a=e.to+RULES.breathe;if(a<day.end-15)R.push({k:'soon',at:a,label:e?'After the '+e.title.toLowerCase().replace('client ',''):'In 30 minutes'});
 const n=day.events.find(x=>x.from>a);if(n&&n.to+RULES.breathe<day.end-45)R.push({k:'after',at:n.to+RULES.breathe,label:'After the '+n.title.toLowerCase()});
 const l=day.end-30;if(l-now>60&&!inEv(l))R.push({k:'late',at:l,label:'Before I stop'});R.push({k:'tom',at:day.start,label:'Tomorrow',tom:1});return R}
// when to ask "how's it going?": at the end of a round, when something held is due, or after a quiet hour; not in meetings, not too often
const ASK={quiet:60,apart:45,most:6};
function nextAsk({now,roundEnd=null,held=[],last=null,active=null,asked=0,off=false,day}){if(off)return null;const free=m=>{for(let i=0;i<9;i++){const e=day.events.find(e=>m>=(e.leave||e.from)&&m<e.to);if(!e)break;m=e.to+(e.after==null?RULES.breathe:e.after)}return m};const C=[];
 if(roundEnd!=null)C.push([roundEnd,'round']);held.filter(h=>!h.tom).forEach(h=>C.push([free(Math.max(now,h.at)),'held',h]));
 if(roundEnd==null&&asked<ASK.most)C.push([free(Math.max(now,(active==null?day.start:active)+ASK.quiet,last==null?0:last+ASK.apart)),'quiet']);
 const c=C.filter(c=>c[0]<day.end).sort((a,b)=>a[0]-b[0])[0];return c?{at:c[0],why:c[1],h:c[2]||null}:null}
if(typeof module!=='undefined')module.exports={mins,hm,dur,real,room,weigh,because,order,pick,total,leaver,when,place,gapTask,replan,RULES,isSmall,quicks,lead,holdTimes,nextAsk,QUICK,ROUND,REST_AFTER,ASK};
