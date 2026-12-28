{
const $=(s,e=document)=>e.querySelector(s),H=60,NOW=11*H+20,STOP=20*H,SLEEP=26*H;
const W={firstlight:'First Light',vice:'Vice Nights',skyline:'Skyline'};
const TABS={laptop:'Laptop',phone:'Phone',popup:'Pop-up',watch:'Watch'};
const L=(a,b,c)=>({firstlight:a,vice:b,skyline:c});
const SAY={round:[L('How are we getting on?','How’s it going, Ro?','Progress check. How is it going?'),L('Time for a word. Is it moving?','That’s the round. Where are we?','Timer says stop. What do we know?')],stuck:L('What is in the way?','What’s blocking the shot?','Which part isn’t working?'),came:L('Go. When shall I bring it back?','Go. When do I bring it back?','Go. A robot will hold it. Back when?'),need:L('At your service. What is it?','You called. What do you need?','Reporting for duty. What is it?')};
const WAY={big:['It’s too big',L('What is the smallest part of it?','What’s the easiest shot on the table?','Which piece can you test on its own?'),10,'Just that part'],bore:['It’s boring',L('Ten minutes at full speed, then you may stop.','Loud music, ten minutes, clear what you can.','How much fits into ten minutes? Guess first.'),10,'Race the clock'],good:['It’s not good enough',L('Write a poor one first.','Play a bad one on purpose.','Version one is meant to be bad.'),10,'Make a bad one'],lost:['I’ve lost the thread',L('Where did it last make sense?','Where did you last have it?','What was the last step that worked?'),2,'Get back in']};
const I={tick:'<path d="M5 13l4 4L19 7"/>',pause:'<path d="M8 5v14M16 5v14"/>',play:'<path d="M7 5l12 7-12 7z"/>',dots:'<path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="4"/>',small:'<path d="M5 12h14"/>',back:'<path d="M15 5l-7 7 7 7"/>'};
const ic=(n,go,l,on='')=>`<button class="ic ${on}" data-go="${go}" aria-label="${l}" title="${l}"><svg viewBox="0 0 24 24">${I[n]}</svg></button>`;
const esc=t=>String(t).replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
const LENS=[2,5,10,15,20,30,45,60,90,120,180];
const start=()=>({
  tasks:[{id:1,t:'Reply to the printer',len:20,g:'today',at:13*H},{id:2,t:'Lunch',len:45,g:'today',at:14*H,lunch:1},{id:3,t:'Call the bank',len:15,g:'today',at:15*H},
    {id:4,t:'Answer the emails',len:20,g:'today',at:null,was:10*H+30,star:1},{id:5,t:'Send the invoice',len:30,g:'today',at:null,star:1},{id:6,t:'Write the ferry film proposal',len:150,g:'today',at:null},{id:7,t:'Cut the teaser',len:120,g:'today',at:null},{id:8,t:'Reply to Meher',len:5,g:'today',at:null},{id:9,t:'Book the studio',len:5,g:'today',at:null},{id:10,t:'Water the plants',len:5,g:'today',at:null},
    {id:11,t:'Order the present',len:20,g:'week',at:null},{id:12,t:'Pack for Alibaug',len:120,g:'week',at:null},{id:13,t:'Fix the desk lamp',len:30,g:'someday',at:null}],
  meets:[{id:'m1',t:'Edit review call',at:16*H,len:60},{id:'m2',t:'Client check-in',at:18*H,len:30}],
  run:{id:90,t:'Edit the event reel',left:38*60,min:60,on:true,step:'the colour pass'},back:null,done:0,
  toast:null,card:null,way:null,move:null,scr:'today',add:'',len:30,pts:2415,
  size:'strip',x:'r',y:16,up:false,fade:true,share:true,hid:null,front:false,glow:false,said:0,
  wat:0,bed:false});
let S=start(),w='firstlight',tab=innerWidth<900?'phone':'laptop',undo=null,drag=null,seq=100;
const hm=(m,ap=1)=>`${Math.floor(m/60)%12||12}:${String(m%60).padStart(2,'0')}${ap?m%1440<720?' am':' pm':''}`;
const span=(a,b)=>`${hm(a,(a%1440<720)!==(b%1440<720))} to ${hm(b)}`;
const len=m=>m<60?`${m} min`:m%60?`${Math.floor(m/60)} hr ${m%60}`:`${m/60} hr`;
const task=id=>S.tasks.find(t=>t.id==id);
/* ---- the rules of the day (the same as in the app's own trial) ---- */
const hit=(a,l,b)=>a<b.at+b.len&&b.at<a+l;
const runEnd=()=>NOW+Math.max(5,Math.ceil(S.run?S.run.left/300:0)*5);
const fixed=()=>[...(S.run?[{id:'run',at:NOW,len:runEnd()-NOW}]:[]),...S.meets.filter(m=>!m.out)];
const placed=()=>S.tasks.filter(t=>t.at!==null);
const gap=(bs,l,from,to)=>[from,...bs.map(b=>b.at+b.len)].filter(a=>a>=from&&a+l<=to&&!bs.some(b=>hit(a,l,b))).sort((a,b)=>a-b)[0]??null;
/* Dropped where he drops it; only what is in the way moves, as little as it has to. Meetings and lunch stay. */
function drop(it,want){
  const others=placed().filter(t=>t.id!==it.id),stay=[...fixed(),...others.filter(t=>t.lunch)],from=Math.max(want,NOW);
  let at=from;
  if(from+it.len>SLEEP||stay.some(b=>hit(from,it.len,b))){const s=stay.flatMap(b=>[b.at-it.len,b.at+b.len]).filter(a=>a>=NOW&&a+it.len<=SLEEP&&!stay.some(b=>hit(a,it.len,b)));if(!s.length)return null;at=s.reduce((a,b)=>Math.abs(b-want)<Math.abs(a-want)?b:a)}
  const out=[...stay,{id:it.id,at,len:it.len}],to={},off=[];to[it.id]=at;
  for(const b of others.filter(t=>!t.lunch).sort((a,b)=>a.at-b.at)){if(!out.some(o=>hit(b.at,b.len,o))){out.push(b);continue}const f=gap(out,b.len,b.at,SLEEP);if(f===null)off.push(b.id);else{to[b.id]=f;out.push({...b,at:f})}}
  return {at,to,off};
}
function put(it,p){for(const t of S.tasks)if(p.to[t.id]!==undefined){t.at=p.to[t.id];t.g='today';delete t.was}else if(p.off.includes(t.id))t.at=null}
const loose=()=>S.tasks.filter(t=>t.g==='today'&&t.at===null);
/* What waits for him under "Back to" still has to be done today. */
const waits=()=>S.back?[{id:'back',len:Math.max(5,Math.ceil(S.back.left/300)*5),g:'today',at:null}]:[];
function plan(){const bs=[...fixed(),...placed()],out={};for(const t of [...waits(),...loose()]){const a=gap(bs,t.len,runEnd(),SLEEP+600);out[t.id]=a;bs.push({id:t.id,at:a,len:t.len})}return out}
/* When he would be done: everything for today laid into what is free. */
const finish=(skip=[])=>{const keep=S.tasks;S.tasks=keep.filter(t=>!skip.includes(t.id));const p=plan();const e=Math.max(S.run?runEnd():NOW,...[...waits(),...S.tasks].filter(t=>t.g==='today'&&!t.lunch).map(t=>(t.at??p[t.id])+t.len));S.tasks=keep;return e};
const spare=()=>{const c=S.tasks.filter(t=>t.g==='today'&&!t.lunch&&!t.star).sort((a,b)=>(a.at!==null)-(b.at!==null)||b.len-a.len),out=[];while(finish(out)>STOP&&out.length<Math.min(3,c.length))out.push(c[out.length].id);return out};
const count=()=>{const n=S.tasks.filter(t=>t.g==='today'&&!t.lunch).length+(S.run&&S.run.t!=='A pause'?1:0)+(S.back?1:0),m=S.meets.filter(x=>!x.out&&!x.done).length;return `${n} to do, ${m} ${m===1?'meeting':'meetings'}`};
/* "330" is the next half past three that comes while he is up. */
function read(v){const m=/^(\d{1,2})(?:\s*[:.]?\s*(\d{2}))?\s*(a|p|am|pm)?$/i.exec(v.trim());if(!m)return null;const h=+m[1],n=+(m[2]||0),s=m[3]?.[0].toLowerCase();if(n>59||h>23||(s&&(h>12||!h)))return null;const one=s?(h%12)*60+n+(s==='p'?720:0):h*60+n;return (s||h>12||!h?[one]:[(h%12)*60+n,(h%12)*60+n+720]).flatMap(x=>[x,x+1440]).sort((a,b)=>a-b).find(x=>x>=NOW&&x<SLEEP)??null}
function line(v){let t=v.trim(),l=30;const m=/[\s,]+(?:for\s+)?(\d{1,3})(?:\s*(?:min|m))?$/i.exec(t);if(m&&+m[1]>0){l=+m[1];t=t.slice(0,m.index)}return {t,l,said:!!m}}
/* ---- pieces ---- */
const left=()=>!S.run?'':S.run.left>0?`${Math.ceil(S.run.left/60)} min left`:S.run.left>-60?'Time is up':`${Math.floor(-S.run.left/60)} min over`;
const fin=()=>{const e=finish(),x=e>STOP?spare():[];return `<div class="box fin"><span><b>Done around ${hm(e)}</b><small>${e>STOP?`You wanted ${hm(STOP)}`:`You wanted ${hm(STOP)}. It fits`}</small></span>${x.length?`<button class="t" data-go="spare">Move ${x.length} to tomorrow</button>`:''}</div>`};
const toast=()=>S.toast?`<div class="box toast" role="status"><span>${S.toast}</span><button class="t" data-go="undo">Undo</button></div>`:'';
const backTo=()=>S.back?`<button class="back" data-go="resume"><span>Back to “${esc(S.back.t)}”<small>You were at: ${esc(S.back.step||'the start')}</small></span><span>Go on</span></button>`:'';
const nowCard=()=>`<section class="box nowc"><p class="soft">${S.run?`Now, ${S.run.on?left():'paused'}`:'Nothing on'}</p><b class="n">${S.run?esc(S.run.t):'Pick one'}</b>${S.run?`<div class="row"><button class="b main" data-go="done">Done</button><button class="b" data-go="more-15">15 min more</button><button class="b" data-go="mentor">Help me</button></div>`:`<div class="row"><button class="b main" data-go="other">Pick one for me</button></div>`}${backTo()}</section>`;
function rowOf(t){const g=drag&&drag.id===t.id;return `<div class="r ${g?'gone':''}" data-id="${t.id}"><button class="tk" data-go="tick-${t.id}" aria-label="Done: ${esc(t.t)}"></button><b>${esc(t.t)}${t.was!==undefined?`<small>was at ${hm(t.was)}</small>`:''}</b>${tab==='laptop'?ic('play','start-'+t.id,'Take it up now'):''}<div class="ln"><span><button data-go="len-${t.id}--1" aria-label="Shorter">−</button>${len(t.len)}<button data-go="len-${t.id}-1" aria-label="Longer">+</button></span><span class="tm"><i></i><input data-time="${t.id}" id="tm${t.id}" placeholder="Set time" aria-label="Time for ${esc(t.t)}" autocomplete="off"></span></div></div>`}
const list=()=>[['today','No time yet'],['week','This week'],['someday','Someday']].map(([g,n])=>{const a=S.tasks.filter(t=>t.g===g&&t.at===null);return `<h3>${n}<span class="soft">${a.length}</span></h3>${a.map(rowOf).join('')||(g==='today'?'<p class="soft" style="padding:4px 6px">Everything has a time.</p>':'')}`}).join('');
function day(px){
  const p=drag&&drag.p,at=t=>p&&p.to[t.id]!==undefined?p.to[t.id]:t.at,y=m=>(m-11*H)*px+12;
  let ts=S.tasks.filter(t=>at(t)!==null&&!(p&&p.off.includes(t.id))).map(t=>({...t,at:at(t),shift:!!p&&t.id!==drag.id&&p.to[t.id]!==undefined&&p.to[t.id]!==t.at,want:!!p&&t.id===drag.id}));
  if(drag&&drag.over==='day'&&!p)ts=ts.filter(t=>t.id!==drag.id);
  /* short ones in a row become one block, so that they can be read */
  ts.sort((a,b)=>a.at-b.at);const out=[];for(const t of ts){const q=out.at(-1),s=t.len<=10&&!t.lunch&&!t.want&&!t.shift;if(s&&q&&q.few&&t.at===q.at+q.len){q.few.push(t);q.len+=t.len}else out.push(s?{...t,few:[t]}:t)}
  const blk=(b,cls,extra='')=>{const h=Math.max(24,b.len*px-3),tall=h>=42;return `<div class="k ${cls} ${tall?'tall':''}" style="top:${y(b.at)}px;height:${h}px" ${cls.includes('task')&&!(b.few&&b.few.length>1)?`data-id="${b.id}" data-b="1"`:''}><b>${b.few&&b.few.length>1?`${b.few.length} quick ones: ${esc(b.few.map(x=>x.t).join(', '))}`:esc(b.t)}</b><small>${span(b.at,b.at+b.len)}</small>${extra}</div>`};
  return `<div class="cv" data-day data-px="${px}" style="height:${15*H*px+30}px">${Array.from({length:16},(_,i)=>`<div class="h" style="top:${y((11+i)*H)}px"><span>${hm((11+i)*H).replace(':00','')}</span></div>`).join('')}<i class="now" style="top:${y(NOW)}px"></i>${S.run?blk({...S.run,at:NOW,len:runEnd()-NOW},'run'):''}${S.meets.filter(m=>!m.out).map(m=>blk(m,'meet'+(m.done?' done':''),`<button class="tk" data-go="meet-${m.id}" aria-label="${esc(m.t)}: been there, or not for me">${m.done?'✓':''}</button>`)).join('')}${out.map(b=>blk(b,`task ${b.lunch?'lunch':''} ${b.want?'want':''} ${b.shift?'shift':''}`,b.want?'':b.few&&b.few.length>1?`<button class="x" data-go="offs-${b.few.map(x=>x.id).join('.')}" aria-label="Take them off">×</button>`:`<button class="x" data-go="off-${b.id}" aria-label="Take it off the day">×</button>`)).join('')}</div>`}
/* ---- the mentor and the questions ---- */
const say=(b,s)=>`<div class="say"><img src="art/${w}-mentor.webp" alt=""><p><b>${b}</b><span class="soft">${s}</span></p></div>`;
const opt=(go,a,b='')=>`<button class="opt" data-go="${go}"><span>${a}</span>${b}</button>`;
const foot=(...x)=>`<div class="row links">${x.map(([g,t])=>`<button class="t" data-go="${g}">${t}</button>`).join('')}</div>`;
const nextOne=()=>S.tasks.filter(t=>t.g==='today'&&!t.lunch).sort((a,b)=>(b.star||0)-(a.star||0)||(a.at??0)-(b.at??0))[0];
const CARD={
 round:()=>say(SAY.round[S.said%2][w],S.run?`${S.run.min} min on “${esc(S.run.t)}”`:'')+`<div class="row">${[5,15,30].map((m,i)=>`<button class="b ${i===1?'main':''}" data-go="more-${m}">+${m} min</button>`).join('')}<button class="b" data-go="done">It’s done</button></div>`+foot(['stuck','I’m stuck'],['other','Something else'],['snooze','Ask in 5 min']),
 mentor:()=>say(SAY.need[w],S.run?`On now: ${esc(S.run.t)}`:'Nothing is on')+`<div style="margin-top:8px">${opt('other','Pick one thing for me')+opt('stuck','I’m stuck')+opt('came','Something came up')+opt('break','Ten minutes off')+opt('fit','My day slipped, fit it in again')}</div>`+foot(['close','Nothing, thanks']),
 stuck:()=>say(SAY.stuck[w],S.run?esc(S.run.t):'')+`<div style="margin-top:8px">${Object.entries(WAY).map(([k,v])=>opt('way-'+k,v[0])).join('')}</div>`+foot(['close','Not now']),
 way:()=>{const v=WAY[S.way];return say(v[1][w],`${v[2]} minutes, nothing else`)+`<div class="row"><button class="b main" data-go="race">${v[3]}, ${v[2]} min</button></div>`+foot(['stuck','Something else is wrong'],['close','Not now'])},
 came:()=>say(SAY.came[w],`I hold “${S.run?esc(S.run.t):''}” until then`)+`<div class="row"><button class="b" data-go="hold-in 30 minutes">In 30 min</button><button class="b" data-go="hold-after lunch">After lunch</button><button class="b" data-go="hold-tomorrow">Tomorrow</button></div><div class="row"><input class="in" id="own" placeholder="Or a time: 430" aria-label="Your own time" autocomplete="off"></div>`+foot(['close','Not now']),
 other:()=>{const n=nextOne();return n?say(`How about “${esc(n.t)}”?`,`${n.star?'You starred it':'It is next'}, and it takes ${len(n.len)}`)+`<div class="row"><button class="b main" data-go="start-${n.id}">Take it up now</button></div><div style="margin-top:8px">${S.tasks.filter(d=>d!==n&&d.g==='today'&&!d.lunch).slice(0,3).map(d=>opt('start-'+d.id,esc(d.t),`<small>${len(d.len)}</small>`)).join('')}</div>`+foot(['close','Stay with this one']):say('Nothing is waiting.','Enjoy it')+foot(['close','Close'])},
 spare:()=>{const x=(S.move||[]).map(task).filter(Boolean);return `<b style="font-size:18px">These can wait for tomorrow</b><p class="soft">Then you are done around ${hm(finish(S.move||[]))}. What you starred stays.</p><div style="margin-top:6px">${x.map(t=>opt('keep-'+t.id,esc(t.t),`<small>${len(t.len)}, keep it</small>`)).join('')}</div><div class="row"><button class="b main" data-go="moveit" ${x.length?'':'disabled'}>Move ${x.length}</button><button class="b" data-go="close">Leave it</button></div>`},
 meet:()=>{const m=S.meets.find(x=>x.id===S.way);return `<b style="font-size:18px">${esc(m.t)}</b><p class="soft">${span(m.at,m.at+m.len)}, from your calendar</p><div class="row"><button class="b main" data-go="been">I was there</button><button class="b" data-go="notme">Not for me</button></div>`+foot(['close','Close'])},
 menu:()=>`<b style="font-size:18px">Size and hiding</b><div class="row">${[['tiny','Tiny'],['strip','Small'],['open','Open']].map(([k,t])=>`<button class="b ${S.size===k?'main':''}" data-go="${k}">${t}</button>`).join('')}</div><div style="margin-top:10px">${opt('fade','See-through when I don’t use it',`<i class="sw ${S.fade?'y':''}"></i>`)+opt('share','Not seen when I share my screen',`<i class="sw ${S.share?'y':''}"></i>`)}</div><p class="soft" style="margin-top:8px">Hide it</p><div class="row" style="margin-top:4px"><button class="b" data-go="hide-for 30 minutes">30 min</button><button class="b" data-go="hide-until 4:00 pm">Until my call</button><button class="b" data-go="hide-for today">Today</button></div>`+foot(['close','Close'])
};
const card=()=>S.card?`<div class="box card" role="dialog" aria-label="A question">${CARD[S.card]()}</div>`:'';
const sheet=()=>S.card?`<div class="sheet"><div class="box card">${CARD[S.card]()}</div></div>`:'';
/* ---- the four places ---- */
const V={
laptop:()=>`<div class="scr"><div class="lap" style="background-image:url(art/${w}-wide.webp)"><h2>Monday 28<small>${count()}</small></h2>
 <section class="box lst" data-list><form data-add style="padding:0 14px 6px"><input class="in" id="addl" placeholder="Add a task: call Asha 15" aria-label="Add a task" autocomplete="off"></form><div class="rows" data-s="l">${list()}</div><div style="padding:8px 14px 14px"><button class="b" style="width:100%" data-go="fit" ${loose().length?'':'disabled'}>Fit the rest in</button></div></section>
 <div class="mid">${S.card?card():nowCard()}${toast()}</div>
 <section class="box dy">${fin().replace('box fin','fin')}<div class="hrs" data-s="d">${day(1.05)}</div></section></div></div>`,
phone:()=>{
 if(S.scr==='day')return `<div class="ph" style="background-image:url(art/${w}-scene.webp)"><header><h2>Your day<small>${count()}</small></h2>${ic('back','scr-today','Back')}</header><section class="box dy">${fin().replace('box fin','fin')}<div class="hrs" data-s="pd">${day(.95)}</div></section>${toast()}<section class="box lst" data-list><div class="rows" data-s="pl">${list()}</div></section>${sheet()}</div>`;
 if(S.scr==='add'){const a=line(S.add);return `<div class="ph" style="background-image:url(art/${w}-scene.webp)"><header><span></span>${ic('back','scr-today','Back')}</header><section class="box pad"><label class="soft" for="addp">What needs doing?</label><input class="big" id="addp" value="${esc(S.add)}" placeholder="Call Asha 15" autocomplete="off"><p class="soft" style="margin-top:12px">How long, roughly?</p><div class="chips">${[2,10,15,30,60].map(m=>`<button class="b" aria-pressed="${(a.said?a.l:S.len)===m}" data-go="alen-${m}">${m===60?'1 hour':m+' min'}</button>`).join('')}</div><button class="b main" style="width:100%" data-go="new-now">Take it up now</button><div class="row" style="margin-top:8px"><button class="b" data-go="new-today">Later today</button><button class="b" data-go="new-week">This week</button><button class="b" data-go="new-someday">Someday</button></div></section>${fin()}</div>`}
 if(S.scr==='you'){const all=6240,lv=Math.floor(all/1000)+1;return `<div class="ph" style="background-image:url(art/${w}-scene.webp)"><header><h2>You</h2>${ic('back','scr-today','Back')}</header><section class="box pad"><p class="soft">Points to spend</p><b style="font-size:34px;line-height:1">${S.pts.toLocaleString('en-IN')}</b><p class="soft" style="margin-top:12px">Level ${lv}</p><div class="meter"><i style="width:${all%1000/10}%"></i></div><p class="soft">${1000-all%1000} more to level ${lv+1}. Spending never takes a level away.</p></section><section class="box pad"><b style="font-size:19px">12 days in a row</b><p class="soft">Two freezes kept for a bad day. You earn one each week you do well, and never pay for it.</p><p class="soft" style="margin-top:8px">If it does break, do your habits the next day and it comes back.</p></section><section class="box pad"><b>Treats</b>${opt('close','Dinner out','<small>1,500</small>')+opt('close','A new game','<small>4,000</small>')}</section></div>`}
 const n=[...placed().map(t=>({at:t.at,t:t.t})),...S.meets.filter(m=>!m.out&&!m.done)].sort((a,b)=>a.at-b.at).slice(0,2);
 return `<div class="ph" style="background-image:url(art/${w}-scene.webp)"><header><h2>Monday 28<small>${count()}</small></h2><button class="pill" style="background:var(--card)" data-go="scr-you">${S.pts.toLocaleString('en-IN')}</button></header><button class="ro" data-go="mentor" aria-label="Call the mentor"></button>${nowCard()}${toast()}<button class="box nx" data-go="scr-day"><span class="soft">Done around ${hm(finish())}${finish()>STOP?`, you wanted ${hm(STOP)}`:''}</span>${n.map(x=>`<span><time>${hm(x.at)}</time>${esc(x.t)}</span>`).join('')}<span class="t" style="padding:0;min-height:26px">Open my day</span></button><nav class="box nav"><button class="b" data-go="scr-today">Today</button><button class="b" data-go="same">Tasks</button><button class="b main" data-go="scr-add" aria-label="Add a task">+</button><button class="b" data-go="same">Plans</button><button class="b" data-go="same">Shelf</button></nav>${sheet()}</div>`},
popup:()=>{
 const f=S.run?Math.min(1,Math.max(.001,1-S.run.left/60/S.run.min)):.001,img=!S.run?'rest':S.run.t==='A pause'?'rest':/call/i.test(S.run.t)?'call':'work';
 const face=c=>`<button class="seen ${S.glow?'glow':''}" data-go="${c?'strip':'mentor'}" aria-label="${c?'Make it bigger':'Call the mentor'}" title="${c?'Make it bigger':'Call the mentor'}"><img src="art/${w}-${img}.webp" alt=""><svg viewBox="0 0 70 70" fill="none"><circle cx="35" cy="35" r="33" stroke="var(--ln)" stroke-width="3.5"/><circle cx="35" cy="35" r="33" stroke="var(--acc)" stroke-width="4" pathLength="1" stroke-dasharray="${f} 1"/></svg>${c?`<em>${S.run?S.run.left>0?Math.ceil(S.run.left/60)+' min':S.run.left>-60?'Time':'+'+Math.floor(-S.run.left/60)+' min':'Rest'}</em>`:''}</button>`;
 const strip=`<div class="box strip" data-pop>${face()}<button class="wd" data-go="open" title="Open it"><small>${S.run?S.run.on?left():'Paused':'Nothing on'}</small><b>${S.run?esc(S.run.t):'Pick one'}</b></button>${ic(S.run&&S.run.on?'pause':'play','pause','Pause or go on')}${ic('tick','done','Done','on')}${ic('dots','menu','Size and hiding')}</div>`;
 const p=plan(),rest=[...S.tasks.filter(t=>t.g==='today').map(t=>({...t,when:t.at??p[t.id]})),...S.meets.filter(m=>!m.out&&!m.done).map(m=>({...m,when:m.at,m:1}))].sort((a,b)=>a.when-b.when).slice(0,S.back?2:4);
 const open=`<div class="box"><div class="pic" data-pop style="background-image:url(art/${w}-scene.webp)"><div class="row">${ic('dots','menu','Size and hiding')}${ic('small','strip','Make it small')}</div></div><div class="pad"><div class="row"><div class="wd"><small>${S.run?S.run.on?left():'Paused':'Nothing on'}</small><b style="font-size:21px">${S.run?esc(S.run.t):'Pick one'}</b></div>${ic(S.run&&S.run.on?'pause':'play','pause','Pause or go on')}</div><div class="row" style="margin-top:8px"><button class="b main" data-go="done">Done</button><button class="b" data-go="more-15">+15 min</button><button class="b" data-go="mentor">Help me</button></div>${backTo()}<form data-add style="margin:10px 0 6px"><input class="in" id="addo" placeholder="Add a task: call Asha 15" aria-label="Add a task" autocomplete="off"></form>${rest.map(d=>`<div class="d"><time>${hm(d.when)}</time><span>${esc(d.t)}</span>${d.m||d.lunch?'':ic('play','start-'+d.id,'Take it up now')}</div>`).join('')}${foot(['app','Move things in the app'])}</div></div>`;
 return `<div class="desk"><div class="doc"><b style="display:block;margin-bottom:20px;font-size:20px">Your other work</b>${[92,84,88,60,0,90,78,86,45].map(x=>`<i style="width:${x}%"></i>`).join('')}</div>${S.hid?'':`<div class="pop ${S.x} ${S.up?'up':''} ${S.fade&&!S.card&&!S.glow&&!S.toast&&S.size!=='open'?'fade':''}" style="${S.up?'bottom':'top'}:${S.size==='open'?12:S.y}px">${S.size==='tiny'?`<div class="tiny" data-pop>${face(1)}</div>`:S.size==='open'&&!S.card?open:strip}${S.size!=='open'&&!S.card?backTo().replace('margin','margin'):''}${card()}${toast()}</div>`}<div class="tb"><button data-go="${S.hid?'unhide':'app'}">Life Tracker${S.hid?`, hidden ${S.hid}`:''}</button><span>${hm(NOW)}</span></div></div>`},
watch:()=>{const st=S.wat,b=S.bed;
 const steps=[[1,'The clock ends on the laptop'],[2,'The watch gets the question by itself'],[3,b?'The watch is in Bedtime mode, so it stays quiet':'It buzzes three short times, and lights up'],[4,b?'No “got it” within 20 seconds':'It answers: “got it”. The phone stays quiet']];
 return `<div class="wt"><div class="dial ${st===3&&!b?'buzz':''}">${st>=3&&!b?`<b>${SAY.round[0][w]}</b><small>${S.run?esc(S.run.t):''}</small><div class="row"><button class="b main" data-go="wmore">+15 min</button><button class="b" data-go="wdone">Done</button></div><button class="t" style="color:#ffd27a" data-go="wsnooze">Ask in 5 min</button>`:`<span class="clk">${hm(NOW,0)}</span><small>${S.run?esc(S.run.t):'Nothing on'}</small><small>${count()}</small>`}</div><div class="steps">${steps.filter(x=>x[0]<=st).map(x=>`<div class="${x[0]===st?'ok':''}">${x[1]}</div>`).join('')||'<div>Tap “Ask me on the watch” to see each step.</div>'}${st>=4&&b?`<div class="box"><b>Your phone buzzes instead</b><p class="soft">${SAY.round[0][w]} The watch is in Bedtime mode.</p><div class="row" style="margin-top:8px"><button class="b main" data-go="wmore">+15 min</button><button class="b" data-go="wdone">Done</button></div></div>`:''}</div></div>`}
};
const TRY={laptop:[['late','See a day that fits'],['round','The clock ends'],['reset','Start over']],phone:[['late','See a day that fits'],['round','The clock ends'],['reset','Start over']],popup:[['ends','The clock ends'],['over','Past the time'],['mentor','Call the mentor'],['menu','Size and hiding'],['reset','Start over']],watch:[['wask','Ask me on the watch'],['bed','Bedtime mode'],['reset','Start over']]};
const NOTE={laptop:'Drag a task onto the day. Dashed blocks show what would move before you let go. Drag it back to the list to take its time away. Hold Shift for steps of 5 minutes. Tap a meeting’s circle to say you were there, or that it isn’t for you.',phone:'Open My day, hold a task for a moment, then drag it up onto the day. Or type 330 under Set time. Tap Ro to call the mentor, and your points to see the simpler game part.',popup:'Tap Ro’s picture to call the mentor. Drag the pop-up to any edge. When the clock ends, the ring glows for five seconds before he asks.',watch:'The watch now buzzes by itself and says so. If it can’t, the phone does it and tells you why.'};
function draw(){
 document.documentElement.dataset.w=w;const keep={},a=document.activeElement,ai=a&&a.id&&a.tagName==='INPUT'?[a.id,a.value,a.selectionStart]:null;
 document.querySelectorAll('[data-s]').forEach(e=>keep[e.dataset.s]=e.scrollTop);const sx=$('.scr')?.scrollLeft;
 $('#worlds').innerHTML=Object.entries(W).map(([k,t])=>`<button class="pill" aria-pressed="${k===w}" data-world="${k}">${t}</button>`).join('');
 $('#tabs').innerHTML=Object.entries(TABS).map(([k,t])=>`<button class="pill" aria-pressed="${k===tab}" data-tab="${k}">${t}</button>`).join('');
 $('#try').innerHTML=TRY[tab].map(([k,t])=>`<button class="pill" data-go="${k}" ${k==='bed'?`aria-pressed="${S.bed}"`:''}>${t}</button>`).join('');
 $('#stage').innerHTML=V[tab]();$('#note').textContent=NOTE[tab]+' The tasks are made up, and all four places share the same day.';
 document.querySelectorAll('[data-s]').forEach(e=>{if(keep[e.dataset.s]!==undefined)e.scrollTop=keep[e.dataset.s]});if(sx)$('.scr').scrollLeft=sx;
 if(ai){const e=document.getElementById(ai[0]);if(e){if(ai[0]!=='addp')e.value=ai[1];e.focus();try{e.setSelectionRange(ai[2],ai[2])}catch{}}}
}
const tell=t=>{S.toast=t;S.card=null;clearTimeout(tell.i);tell.i=setTimeout(()=>{if(S.toast===t){S.toast=null;draw()}},9000)};
const begin=(t,m,step)=>{S.run={id:t.id||++seq,t:t.t,left:m*60,min:m,on:true,step:step||t.step}};
function hold(){if(S.run&&S.run.t!=='A pause')S.back={...S.run,left:Math.max(300,S.run.left)}}
function make(t,l,g){const x={id:++seq,t,len:l,g,at:null};S.tasks.unshift(x);return x}
const keepers=['laptop','scr','tiny','strip','open','fade','share','close','stuck','way','came','other','mentor','menu','spare','keep','undo','alen','wask','bed','late','app','unhide','ends','hide','meet','reset','same'];
let timers=[];const later=(f,ms)=>timers.push(setTimeout(f,ms));
function go(g){
 const i=g.indexOf('-'),k=i<0?g:g.slice(0,i),v=i<0?'':g.slice(i+1);
 if(!keepers.includes(k))undo=JSON.stringify(S);
 const T=task(v);
 if(k==='reset'){timers.forEach(clearTimeout);S=start()}
 else if(k==='undo'){if(undo){const s=S.scr;S=JSON.parse(undo);S.scr=s;S.toast=S.card=null}}
 else if(k==='round'){S.said++;S.run&&(S.run.left=0);S.card='round'}
 else if(k==='ends'){S.hid=null;S.card=null;S.said++;if(!S.run)begin({t:'Edit the event reel'},20);S.run.left=0;S.glow=true;later(()=>{S.glow=false;if(S.run)S.card='round';draw()},5000)}
 else if(k==='over'){S.run&&(S.run.left=-3*60);tell('The clock ran on. Your 3 extra minutes count too')}
 else if(k==='way'){S.way=v;S.card='way'}
 else if(k==='meet'){const m=S.meets.find(x=>x.id===v);if(m.done){m.done=false}else{S.way=v;S.card='meet'}}
 else if(k==='been'){S.meets.find(x=>x.id===S.way).done=true;S.pts+=15;tell('Been there. 15 points')}
 else if(k==='notme'){S.meets.find(x=>x.id===S.way).out=true;tell('Gone from today. It stays in your calendar')}
 else if(CARD[k]){if(k==='spare')S.move=spare();S.hid=null;S.card=k;S.toast=null}
 else if(k==='keep')S.move=S.move.filter(x=>x!=v);
 else if(k==='moveit'){S.move.forEach(id=>{const t=task(id);S.tasks=S.tasks.filter(x=>x!==t)});tell(`${S.move.length} moved to tomorrow`)}
 else if(k==='late'){S.move=spare();S.move.forEach(id=>S.tasks=S.tasks.filter(x=>x.id!==id));undo=null;S.toast=S.card=null}
 else if(k==='close')S.card=null;
 else if(k==='more'){if(S.run){S.run.left=Math.max(0,S.run.left)+v*60;S.run.min+=+v;S.run.on=true}tell(`${v} more minutes`)}
 else if(k==='done'||k==='wdone'){const t=S.run&&S.run.t;S.pts+=20;S.run=null;S.wat=0;tell(t?`Done: ${esc(t)}`:'Done');if(!S.back){const n=nextOne();if(n&&k==='done')S.toast+=`. Next could be ${esc(n.t)}`}}
 else if(k==='start'){hold();S.tasks=S.tasks.filter(x=>x!==T);begin(T,T.len);tell(S.back&&S.back.t!==T.t?`${esc(T.t)} is on. The other one waits`:`${esc(T.t)} is on`)}
 else if(k==='resume'){const b=S.back;S.back=null;if(S.run&&S.run.t!=='A pause')make(S.run.t,Math.max(5,Math.ceil(S.run.left/300)*5),'today');S.run={...b,on:true};tell(`Back in, at ${esc(b.step||'the start')}`)}
 else if(k==='same')tell('Tasks, Plans and Shelf stay as they are');
 else if(k==='pause'){if(S.run)S.run.on=!S.run.on}
 else if(k==='tick'){S.tasks=S.tasks.filter(x=>x!==T);S.pts+=T.len<=10?15:25;tell(`Done: ${esc(T.t)}`)}
 else if(k==='len'){const m=v.split('-'),t=task(m[0]),d=v.endsWith('--1')?-1:1,j=LENS.findIndex(x=>x>=t.len);t.len=LENS[Math.max(0,Math.min(LENS.length-1,j+d))]}
 else if(k==='off'){T.at=null;tell(`${esc(T.t)} is back on the list`)}
 else if(k==='offs'){v.split('.').forEach(x=>task(x).at=null);tell('Back on the list')}
 else if(k==='fit'){const p=plan();let n=0;for(const t of loose())if(p[t.id]+t.len<=SLEEP){t.at=p[t.id];n++}tell('Fitted in. Move what you like')}
 else if(k==='snooze'||k==='wsnooze'){if(S.run)S.run.left=Math.max(S.run.left,300);S.wat=0;tell('I ask again in 5 minutes')}
 else if(k==='wmore'){if(S.run){S.run.left=900;S.run.min+=15}S.wat=0}
 else if(k==='race'){const x=WAY[S.way];S.run?(S.run.left=x[2]*60,S.run.min=x[2]):0;tell(`${x[3]}, ${x[2]} minutes`)}
 else if(k==='break'){hold();begin({t:'A pause'},10);tell('Ten minutes off')}
 else if(k==='hold'){const t=S.run&&S.run.t;S.run=null;tell(`“${esc(t)}” comes back ${esc(v)}`)}
 else if(k==='scr'){S.scr=v;S.card=null;S.toast=null}
 else if(k==='alen'){S.len=+v;S.add=line(S.add).t}
 else if(k==='new'){const a=line(S.add);if(!a.t){$('#addp').focus();return}const l=a.said?a.l:S.len;S.add='';S.scr='today';if(v==='now'){hold();begin({t:a.t},l);tell(`${esc(a.t)} is on. The other one waits`)}else{make(a.t,l,v);tell(`Added to ${v==='today'?'today':v==='week'?'this week':'someday'}`)}}
 else if(['tiny','strip','open'].includes(k)){S.size=k;S.card=null}
 else if(k==='fade'||k==='share')S[k]=!S[k];
 else if(k==='hide'){S.hid=v;S.card=null}
 else if(k==='unhide')S.hid=null;
 else if(k==='app'){tab='laptop';S.card=null}
 else if(k==='bed'){S.bed=!S.bed;S.wat=0}
 else if(k==='wask'){timers.forEach(clearTimeout);if(!S.run)begin({t:'Edit the event reel'},20);S.wat=1;[2,3,4].forEach((n,j)=>later(()=>{if(S.wat){S.wat=n;draw()}},900*(j+1)+(n===4&&S.bed?900:0)+(n===4&&!S.bed?700:0)))}
 draw();if(k==='came')$('#own')?.focus();if(k==='scr'&&v==='add')$('#addp')?.focus();
}
let eat=false;
addEventListener('click',e=>{if(eat){eat=false;return}const b=e.target.closest('[data-go],[data-tab],[data-world]');if(!b)return;if(b.dataset.world){w=b.dataset.world;draw()}else if(b.dataset.tab){tab=b.dataset.tab;S.card=S.toast=null;draw()}else go(b.dataset.go)});
addEventListener('input',e=>{if(e.target.id==='addp'){S.add=e.target.value;const a=line(S.add),n=a.said?a.l:S.len;document.querySelectorAll('.chips .b').forEach(b=>b.setAttribute('aria-pressed',b.dataset.go==='alen-'+n))}const t=e.target.dataset.time;if(t){const m=read(e.target.value);e.target.previousElementSibling.textContent=e.target.value.trim()?m===null?'What time?':hm(m):''}});
function setTime(el){const t=task(el.dataset.time),m=read(el.value);if(!el.value.trim()||m===null)return;undo=JSON.stringify(S);const p=drop(t,m);if(!p)return;put(t,p);el.blur();const n=Object.keys(p.to).length-1;tell(`${esc(t.t)} at ${hm(p.at)}${n?`. ${n===1?'One other':n+' others'} made room`:''}`);draw()}
addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.dataset.time)setTime(e.target);if(e.key==='Enter'&&e.target.id==='own'&&e.target.value.trim()){const m=read(e.target.value);go('hold-'+(m===null?'at '+e.target.value.trim():'at '+hm(m)))}if(e.key==='Enter'&&e.target.id==='addp'){e.target.blur();go('new-today')}if(e.key==='Enter'&&e.ctrlKey&&e.target.closest('[data-add]')){e.preventDefault();addLine(e.target,true)}if(e.key==='Escape'&&S.card)go('close')});
function addLine(el,now){const a=line(el.value);if(!a.t)return;undo=JSON.stringify(S);el.value='';if(now){hold();begin({t:a.t},a.l);tell(`${esc(a.t)} is on. The other one waits`)}else{make(a.t,a.l,'today');tell(`Added: ${esc(a.t)}, ${len(a.l)}`)}draw()}
addEventListener('submit',e=>{e.preventDefault();const f=$('input',e.target);if(f)addLine(f,false)});
/* ---- dragging: tasks, and the pop-up ---- */
addEventListener('pointerdown',e=>{
 eat=false;const el=e.target.closest('[data-id]'),pop=e.target.closest('[data-pop]');
 if(el&&!e.target.closest('button,input')){
  const t=task(el.dataset.id);if(!t)return;const b=!!el.dataset.b,touch=e.pointerType==='touch',r=el.getBoundingClientRect(),grab=b?e.clientY-r.top:12,x0=e.clientX,y0=e.clientY;let on=false,lx=x0,ly=y0;
  const take=()=>{on=true;undo=JSON.stringify(S);drag={id:t.id,p:null,over:null};navigator.vibrate?.(12);const h=document.createElement('div');h.className='hold';h.id='hold';h.style.width=Math.min(250,r.width)+'px';document.body.append(h);move({clientX:lx,clientY:ly})};
  const wait=touch&&!b?setTimeout(take,230):0;
  const move=m=>{lx=m.clientX;ly=m.clientY;if(!on){const far=Math.hypot(lx-x0,ly-y0);if(touch&&!b){if(far>9){clearTimeout(wait);end()}return}if(far<5)return;take();return}
   const cv=$('[data-day]'),box=cv?.parentElement.getBoundingClientRect(),li=$('[data-list]')?.getBoundingClientRect(),inn=q=>q&&lx>=q.left-20&&lx<=q.right+20&&ly>=q.top&&ly<=q.bottom;
   if(inn(box)){const px=+cv.dataset.px,s=m.shiftKey?5:15,want=Math.round((11*H+(ly-grab-cv.getBoundingClientRect().top-12)/px)/s)*s;const was=drag.p?.at;drag.over='day';drag.p=drop(t,want);if(was!==drag.p?.at&&touch)navigator.vibrate?.(4);if(ly>box.bottom-36)cv.parentElement.scrollTop+=8;if(ly<box.top+36)cv.parentElement.scrollTop-=8}else{drag.p=null;drag.over=inn(li)?'list':'day'}
   const px=cv?.dataset.px;if(cv)cv.outerHTML=day(+px);
   const h=$('#hold');h.innerHTML=`${esc(t.t)}<small>${drag.p?span(drag.p.at,drag.p.at+t.len):b?'Back to the list':len(t.len)}</small>`;h.style.left=lx+14+'px';h.style.top=ly-10+'px'};
  const stop=ev=>on&&ev.preventDefault();
  const end=()=>{clearTimeout(wait);removeEventListener('pointermove',move);removeEventListener('pointerup',end);removeEventListener('pointercancel',end);removeEventListener('touchmove',stop);$('#hold')?.remove();if(!on)return;eat=true;setTimeout(()=>eat=false,60);const p=drag.p,ov=drag.over;drag=null;if(p){put(t,p);const n=Object.keys(p.to).length-1;tell(`${esc(t.t)} at ${hm(p.at)}${n?`. ${n===1?'One other':n+' others'} made room`:''}`)}else if(ov==='list'&&b){task(t.id).at=null;tell(`${esc(t.t)} is back on the list`)}draw()};
  addEventListener('pointermove',move);addEventListener('pointerup',end);addEventListener('pointercancel',end);addEventListener('touchmove',stop,{passive:false});return}
 if(!pop||e.target.closest('.ic'))return;
 const P=$('.pop'),st=$('.desk').getBoundingClientRect(),q=pop.getBoundingClientRect(),dx=e.clientX-q.left,dy=e.clientY-q.top;let on=false;
 const mv=m=>{if(!on&&Math.hypot(m.clientX-e.clientX,m.clientY-e.clientY)<6)return;on=true;P.className='pop';P.style.bottom='';P.style.left=m.clientX-dx-st.left+'px';P.style.top=m.clientY-dy-st.top+'px'};
 const up=()=>{removeEventListener('pointermove',mv);removeEventListener('pointerup',up);removeEventListener('pointercancel',up);if(!on)return;eat=true;setTimeout(()=>eat=false,60);const z=pop.getBoundingClientRect();S.x=z.left+z.width/2-st.left<st.width/2?'l':'r';S.up=z.top+z.height/2-st.top>st.height/2;S.y=Math.max(S.up?54:12,S.up?st.bottom-z.bottom:z.top-st.top);draw()};
 addEventListener('pointermove',mv);addEventListener('pointerup',up);addEventListener('pointercancel',up)});
setInterval(()=>{if(!S.run||!S.run.on||drag||S.card)return;S.run.left--;if(S.run.left%60===0&&document.activeElement?.tagName!=='INPUT')draw()},1000);
draw();
}
