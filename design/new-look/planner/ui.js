// screens; every view returns text, every tap returns the next state
const MN={vice:'Dom Costa',sky:'Doc Ila',fl:'Colonel Rane'};
const SAY={hello:{vice:'Morning, Ro. What’s the big one today?',sky:'Morning, Ro. What are we testing today?',fl:'Good morning, Ro. What has to be done today?'},
 put:{vice:'Put it all on the table.<br>No sorting yet.',sky:'Hand it all to the robots.<br>No sorting yet.',fl:'Write it all down.<br>No sorting yet.'},
 quickn:{vice:n=>`${n} easy shots here, two minutes each. Shall we take them first?`,sky:n=>`${n} small ones, two minutes each. Shall we send those off first?`,fl:n=>`${n} of these take two minutes. Shall we clear them first?`},
 quick1:{vice:'An easy shot, two minutes. Shall we take it now?',sky:'A small one, two minutes. Shall we send it off now?',fl:'This one takes two minutes. Shall we do it now?'},
 one:{vice:t=>`Shall we open with ${t}?`,sky:t=>`Shall we try ${t} first?`,fl:t=>`Shall we begin with ${t}?`},
 enough:{vice:'What counts as a win today?',sky:'When do we call it a success?',fl:'What is enough for today?'},
 stuck:{vice:'What’s blocking the shot?',sky:'Which part isn’t working?',fl:'What is in the way?'},
 came:{vice:'Go. The table will wait. When do I bring it back?',sky:'Go. A robot will hold it. When do I bring it back?',fl:'Go. I have stopped the clock. When shall I bring it back?'},
 slip:{vice:'So the plan changed. They do. What still fits?',sky:'That test failed. Good, now we know. What still fits?',fl:'The plan has changed, so we adjust. What still fits?'},
 done:{vice:'Clean. That one is off the table.',sky:'It works! That one is finished.',fl:'Done. Good work.'},
 rest:{vice:'Step outside for a bit.',sky:'Let it cool down.',fl:'At ease.'},
 night:{vice:'That’s the last game. What got done?',sky:'Enough for tonight. What got done?',fl:'End of the day. What got done?'}};
const OPT={stuck:['users-three','Someone is stuck'],costs:['coins','It costs me something'],matters:['heart','Nobody notices, but I care'],nothing:['cloud','Nothing happens']};
const EST=[2,5,10,15,20,30,45,60,75,90,120];
const FIN={rough:'a rough version',part:'one part, finished',send:'ready to send'};
const cap1=s=>s.charAt(0).toUpperCase()+s.slice(1),esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const shortT=t=>t.s||'“'+esc(t.title)+'”';
function fresh(k){return{world:(k&&k.world)||'vice',v:'look',now:646,T:TASKS.map(t=>({...t})),past:JSON.parse(JSON.stringify(PAST)),done:[],cur:null,skip:[],enough:null,part:null,len:0,left:0,run:0,rounds:0,why:null,held:[],when:null,line:'',asked:[],calls:[],ticks:[],say:null,from:null,nid:20,got:null}}
const get=(s,id)=>s.T.find(t=>t.id===id),cur=s=>get(s,s.cur);
const cap=s=>room(DAY,DAY.start).plan;
function asks(s){return s.T.filter(t=>!t.wait&&t.due!==0&&!t.matters&&t.est>QUICK&&!t.held).sort((a,b)=>(a.mine?0:1)-(b.mine?0:1)||(a.due==null?9:a.due)-(b.due==null?9:b.due)).slice(0,2).map(t=>t.id)}
const ld=s=>lead(s.T,cap(s),s.past,s.skip,s.done);
// ---- pieces
const btn=(t,a,c='')=>`<button class="wb kbtn ${c}" data-a="${a}">${t}</button>`;
const gbtn=(t,a)=>`<button class="kbtn kgh" data-a="${a}">${t}</button>`;
const link=(t,a)=>`<button class="klink" data-a="${a}">${t}</button>`;
const opt=(i,t,a,sub)=>`<button class="kopt" data-a="${a}">${I[i]?`<span class="ki">${I[i]}</span>`:''}<span>${t}${sub?`<small>${sub}</small>`:''}</span></button>`;
const chip=(t,a,on)=>`<button class="kchip${on?' on':''}" data-a="${a}">${t}</button>`;
const opts=x=>`<div class="kopts">${x.join('')}</div>`;
const face=(s,m)=>`<img class="kface" alt="${MN[s.world]}" src="${IMG['k_'+s.world+'_'+m]}">`;
const STEPS=['look','empty','quick','ask','one','enough'];
function top(s){const i=STEPS.indexOf(s.v),B=['empty','quick','ask','one','enough','stuck','fix'].includes(s.v);return `<div class="ktop"><span class="kclock">${hm(s.now)}</span>${i>=0?`<span class="kdots" aria-label="Step ${i+1} of ${STEPS.length}">${STEPS.map((_,j)=>`<i class="${j<i?'d':j===i?'n':''}"></i>`).join('')}</span>`:''}${B?`<button class="kback" data-a="back" aria-label="Back">${I['arrow-left']}</button>`:''}</div>`}
function scene(s,img,say,body,sub){return `<img class="kbg" alt="" src="${IMG[img+'_'+s.world]}"><div class="kshade"></div>${top(s)}<div class="g kcard"><p class="ksay">${say}</p>${sub?`<p class="ksub">${sub}</p>`:''}${body}</div>`}
function list(s,mood,say,body,foot,img){return `<img class="kbg kblur" alt="" src="${IMG[(img||'still')+'_'+s.world]}"><div class="kveil"></div>${top(s)}<div class="ktalk">${face(s,mood)}<div class="g kbub"><p>${say}</p></div></div><div class="g klist">${body}</div><div class="kfoot">${foot}</div>`}
function strip(){const a=DAY.start,b=DAY.end,x=m=>((m-a)/(b-a)*100).toFixed(2),G=room(DAY,a).gaps;return `<div class="kstrip" role="img" aria-label="Free time between ${hm(a)} and ${hm(b)}">${G.map(g=>`<i class="f" style="left:${x(g[0])}%;width:${x(g[1]-g[0]+a)}%"></i>`).join('')}${DAY.events.map(e=>`<i class="e" style="left:${x(e.leave||e.from)}%;width:${x(e.to-(e.leave||e.from)+a)}%"></i>`).join('')}</div><div class="khrs">${[11,14,17,20,23].map(h=>`<span>${h}</span>`).join('')}</div>`}
const mmss=n=>{n=Math.max(0,Math.ceil(n));return Math.floor(n/60)+':'+String(n%60).padStart(2,'0')};
function ring(s,z,w){const r=(z-w)/2,c=2*Math.PI*r,q=s.len?Math.max(0,s.left/s.len):0;return `<span class="kring" style="width:${z}px;height:${z}px"><svg width="${z}" height="${z}" viewBox="0 0 ${z} ${z}" aria-hidden="true"><circle cx="${z/2}" cy="${z/2}" r="${r}" fill="none" stroke="currentColor" stroke-opacity=".16" stroke-width="${w}"/><circle class="karc" cx="${z/2}" cy="${z/2}" r="${r}" fill="none" stroke="var(--acc)" stroke-width="${w}" stroke-linecap="round" stroke-dasharray="${c.toFixed(1)}" stroke-dashoffset="${(c*(1-q)).toFixed(1)}" data-c="${c.toFixed(1)}" transform="rotate(-90 ${z/2} ${z/2})"/></svg><b class="kleft">${mmss(s.left)}</b></span>`}
const due=t=>t.due===0?'due today':t.due===1?'due tomorrow':t.due!=null?'due '+DAYN[t.due]:'';
const waitT=t=>[t.wait==='stuck'&&t.who?cap1(t.who)+' is waiting':'',t.carried?`it has moved ${t.carried} days`:''].filter(Boolean).join(', and ')||cap1(because(t));
const doing=s=>{const t=cur(s);return s.part||(s.enough&&t.est>ROUND?'Enough today: '+FIN[s.enough]:t.kind==='call'?(s.calls.length?s.calls.map(i=>t.call[i]).join('  '):'Just dial'):cap1(due(t)||'one round'))};
const H=()=>`${opt('thumbs-up','Good, another 20','more')}${opt('hand-palm','I’m stuck','go:stuck')}${opt('check','It’s done','fin')}${opt('lightning','Something came up','came')}`;
const secs={look:'Only 70% of your free time gets planned. You said the plan is usually too big, so it starts smaller than you would make it.',
 empty:'Everything goes down before anything is sorted. Tap a time to change it. Anything marked 2 min gets done first.',
 quick:'Your rule: if it takes two minutes, do it right away. For a call, the questions are ready before you dial.',
 ask:'Two questions at most. Not “is it important?”, but what happens if it waits. That one has an answer.',
 one:'You said you don’t decide, you just begin somewhere. So you get one suggestion with the reason, never a list. Due today 40 points, someone waiting 30, tomorrow 25, waiting costs you 20, you care about it 15, moved again and again up to 15.',
 enough:'The finish line comes before the start. It helps with “not good enough”, and with the last bit that never ends.',
 round:'A short clock, 20 minutes. The same thing shows on the laptop and the watch, so there is no plan to remember.',
 how:'You said this question brings you back. It comes when the clock ends, when a held task is due, or after a quiet hour. Never in a meeting, and six times a day at most.',
 stuck:'These are the reasons you gave: too big, boring, not good enough. Each has its own way out.',
 fix:'Every way out is ten minutes or less, and you may stop after it.',
 came:'You get asked right then, as you wanted. The times are real moments in this day. One line about where you were makes it easy to come back.',
 held:'Quiet until then. The report that took four days would have come back the same afternoon.',
 back:'It starts from the line you left. Two minutes is enough to get back in.',
 last:'The last bit is a task of its own: three small ticks, and the last one is sending it.',
 done:'One next thing, and a break if you want it.',
 rest:'A real break, with an end.',
 slip:'No red marks, and the old plan is gone. What is left of the day gets one thing that fits.',
 night:'One minute. Nothing is lost: everything held has a time.',
 why:'One tap about what got in the way. It changes a number for tomorrow.',
 lesson:'The answer changes how the next day is planned, and when you get asked.'};
// ---- the screens
const V={
 look(s){const R=room(DAY,DAY.start);return scene(s,'mentor',SAY.hello[s.world],strip()+btn('Put it all down','go:empty'),`${dur(R.free)} free today. We plan ${dur(R.plan)} of it, no more.`)},
 empty(s){return list(s,'talk',SAY.put[s.world],`<div class="krows">${s.T.map(t=>`<div class="krow"><span class="kt">${esc(t.title)}</span><button class="ktime${t.est<=QUICK?' q':''}" data-a="est:${t.id}" aria-label="Change the time">${dur(t.est)}</button></div>`).join('')}</div><div class="kadd"><input class="kin" type="text" maxlength="40" placeholder="Anything else?" aria-label="Anything else?"><button class="kplus" data-a="add" aria-label="Add">${I.plus}</button></div>`,btn('That is everything','sort'))},
 quick(s){const Q=quicks(s.T,s.done),t=Q[0];return scene(s,'mentor',s.say||(Q.length>1?SAY.quickn[s.world](['','','Two','Three','Four'][Q.length]||Q.length):SAY.quick1[s.world]),`<h3 class="kq">${esc(t.title)}</h3><p class="kqs">${waitT(t)}</p>${t.call?`<p class="kqs" style="margin-top:12px;color:var(--ink)">What do you need to ask?</p><div class="kchips">${t.call.map((c,i)=>chip(c,'call:'+i,s.calls.includes(i))).join('')}</div>`:''}${btn('Start, 2 min','quick:'+t.id)}${link('Not now','qlater:'+t.id)}`)},
 ask(s){const t=get(s,s.asked[0]);return scene(s,'mentor','What happens if this waits till tomorrow?',`<h3 class="kq">${esc(t.title)}</h3>${opts(Object.keys(OPT).map(k=>opt(OPT[k][0],OPT[k][1],'ans:'+k)))}`)},
 one(s){const L=ld(s),t=L.one;if(!t)return scene(s,'chai','That is everything. What would you like to do with the evening?',btn('Close the day','mode:night'));const r=real(t,s.past),B=L.rest.slice(0,3);return scene(s,'mentor',s.say||SAY.one[s.world](shortT(t)),`<h3 class="kq">${esc(t.title)}</h3><p class="kqs">${cap1(because(t))}. ${r>t.est?`You said ${dur(t.est)}. The last ones took longer, so count on ${dur(r)}.`:`${dur(r)}.`}</p>${btn('Yes, this one','yes:'+t.id)}${link('Another one','other:'+t.id)}${B.length||L.not.length?`<p class="kthen">${B.length?`<b>Then</b> ${B.map(x=>esc(x.s||x.title)).join(', ')}`:''}${L.not.length?`<br><b>Not today</b> ${L.not.map(x=>esc(x.s||x.title)).join(', ')}`:''}</p>`:''}`)},
 enough(s){return scene(s,'mentor',SAY.enough[s.world],opts([opt('pencil-simple','A rough version, only for me','enough:rough'),opt('check','One part, finished','enough:part'),opt('paper-plane-tilt','Ready to send','enough:send')]),`Choose the finish line for ${shortT(cur(s))} before you start.`)},
 round(s){const t=cur(s);return `<img class="kbg" alt="" src="${IMG[(t.kind==='call'?'call':'work')+'_'+s.world]}"><div class="kshade"></div>${top(s)}<div class="g kcard"><div class="krd">${ring(s,104,9)}<div><h3 class="kq" style="margin:0!important">${esc(t.title)}</h3><p class="kqs">${esc(doing(s))}</p></div></div>${btn(t.est<=QUICK?(t.verb||'Done'):'It’s done','fin')}<div class="ktwo">${link('I’m stuck','go:stuck')}${link('Something came up','came')}</div></div>`},
 how(s){const t=cur(s),long=s.rounds>=REST_AFTER;return scene(s,'chai','How’s it going?',opts([long?opt('coffee','Ten minutes off','rest'):'',H()]),long?`That is an hour on ${shortT(t)}. Water and a stretch first?`:`${dur(Math.round(s.len/60))} on ${shortT(t)}.`)},
 stuck(s){return scene(s,'chai',SAY.stuck[s.world],opts([opt('stack','It’s too big','fix:big'),opt('smiley-meh','It’s boring','fix:bore'),opt('eye','It’s not good enough','fix:good'),opt('path','I’ve lost the thread','fix:lost')]))},
 fix(s){const t=cur(s),w=s.why,b=link('Something else','go:stuck');if(w==='big')return scene(s,'chai','What is the smallest part of it?',`<div class="kchips">${(t.parts||['The first line','One small piece','The easy bit']).map((p,i)=>chip(p,'part:'+i)).join('')}</div>${b}`,'Ten minutes on that, nothing else.');
  if(w==='bore')return scene(s,'chai','How much can you get rid of in ten minutes?',btn('Race, 10 min','go10:race')+b,'Loud music, one sprint. Then you may stop.');
  if(w==='good')return scene(s,'chai','Who will see this version?',btn('A bad version, 10 min','go10:bad')+b,'Only you. So make a bad one on purpose. Fixing it is easier than starting it.');
  return scene(s,'chai','Where did it last make sense?',btn('Start, 2 min','go2')+b,'Go back to that line and read from there. Two minutes.')},
 came(s){const t=cur(s),O=holdTimes(s.now,DAY);return scene(s,'mentor',s.from==='q'?'All right. When do I bring it back?':SAY.came[s.world],`<h3 class="kq">${esc(t.title)}</h3><div class="kchips">${O.map((o,i)=>chip(`${o.label}, ${hm(o.at)}`,'when:'+i,s.when===i)).join('')}</div>${s.from==='q'?'':`<p class="kqs" style="margin-top:14px">Where are you right now?</p><div class="kadd"><input class="kin" type="text" maxlength="48" value="${esc(s.line)}" placeholder="One line, to get back in" aria-label="Where are you right now?"></div>`}${s.when!=null?btn('Hold it for me','hold'):btn('Pick a time','none','dim')}`)},
 held(s){const h=s.held[s.held.length-1],t=get(s,h.id);return scene(s,'chai',`Got it. ${h.tom?'Tomorrow at ':''}${hm(h.at)}.`,`<div class="knext"><span>${hm(h.at)}</span><div><b>${esc(t.title)}</b><small>${h.line?`You were at: ${esc(h.line)}`:h.label}</small></div></div>${btn(h.tom?'Close the day':`Jump to ${hm(h.at)}`,h.tom?'mode:night':'jump')}${s.q?link('Go on with the morning','sort'):link('What else is there?','go:one')}`,h.tom?'Off your mind till then.':'I’ll ask on your laptop and your watch. Go.')},
 back(s){const h=s.got,t=cur(s);return scene(s,'chai',`Shall we get back into ${shortT(t)}?`,opts([opt('hourglass-medium','Two minutes, just to get in','go2'),opt('play',`${dur(Math.min(ROUND,Math.max(2,t.est)))}`,'again'),opt('clock','Later again','came')]),h&&h.line?`You were at: ${esc(h.line)}.`:`${cap1(because(t))}.`)},
 last(s){const t=cur(s),L=t.last||['Read it once','Fix one thing','Send it'],k=s.ticks.length;return scene(s,'mentor',t.who&&t.who!=='the printer'?`What is left before ${t.who} can have it?`:'What is left before it’s gone?',`<div class="krows" style="margin-top:8px">${L.map((x,i)=>`<button class="krow pickrow${s.ticks.includes(i)?' on':''}" data-a="tk:${i}"><span class="knum">${s.ticks.includes(i)?I.check:''}</span><span class="kt">${esc(x)}</span></button>`).join('')}</div>${k===L.length?btn('Gone','gone'):btn(k?`${L.length-k} to go`:'Tick them as you go','none','dim')}${link('Hold the last bit','came')}`)},
 done(s){const L=ld(s),n=L.one;return scene(s,'chai',SAY.done[s.world],n?`<div class="knext"><span>${dur(Math.min(real(n,s.past),ROUND))}</span><div><b>${esc(n.title)}</b><small>${cap1(because(n))}.</small></div></div>${btn('Go on with it','yes:'+n.id)}<div class="ktwo">${link('Another one','go:one')}${link('Ten minutes off','rest')}</div>`:btn('Close the day','mode:night'),s.say||(n?`Shall we go on with ${shortT(n)}?`:'There is nothing left for today.'))},
 rest(s){return scene(s,'chai',`${SAY.rest[s.world]} I’ll ask again at ${hm(s.now+10)}.`,btn('I’m back','go:one'),'Away from the screen, if you can.')},
 slip(s){const L=ld(s),t=L.one,g=order(s.T.filter(x=>!s.done.includes(x.id)&&x.est>QUICK&&real(x,s.past)<=ROUND),s.past)[0],E=DAY.events.find(e=>e.from>s.now);return scene(s,'chai',SAY.slip[s.world],opts([g&&g!==t?opt('check',cap1(shortT(g)),'fits:'+g.id,`${dur(real(g,s.past))}, and it’s finished`):'',t?opt('hourglass-medium',`20 minutes on ${shortT(t)}`,'fits:'+t.id,cap1(because(t))):'',opt('arrow-right','Nothing. Start fresh tomorrow','mode:night')].filter(Boolean)),`It’s ${hm(s.now)}.${E?` The ${E.title.toLowerCase()} is at ${hm(E.from)}.`:''} The old plan is gone. One thing is enough.`)},
 night(s){const I_=s.plan;return list(s,'calm',SAY.night[s.world],`<div class="krows">${I_.map(i=>`<button class="krow pickrow${s.done.includes(i)?' on':''}" data-a="did:${i}"><span class="knum">${s.done.includes(i)?I.check:''}</span><span class="kt">${esc(get(s,i).title)}</span></button>`).join('')}</div>${s.held.length?`<p class="kh">I’m holding</p>${s.held.map(h=>`<div class="krow n"><span class="kt">${esc(get(s,h.id).title)}${h.line?`<small>You were at: ${esc(h.line)}</small>`:''}</span><span class="kd">Tomorrow, 11:00</span></div>`).join('')}`:''}`,btn(I_.every(i=>s.done.includes(i))?'Good night':'That was the day',I_.every(i=>s.done.includes(i))?'bye':'go:why'),'stilln')},
 why(s){const u=get(s,s.plan.find(i=>!s.done.includes(i)));return scene(s,'chain',`What got in the way of ${shortT(u)}?`,opts([opt('lightning','Something came up','why:came'),opt('hourglass-medium','It took longer','why:long'),opt('hand-palm','I didn’t feel like it','why:feel'),opt('bell-slash','I forgot about it','why:forgot')]))},
 lesson(s){const n=s.plan.filter(i=>s.done.includes(i)).length,u=get(s,s.plan.find(i=>!s.done.includes(i)));const W={came:['Did I get to hold it for you?','Press “Something came up” next time, even for a minute. Then it has a time to come back.'],long:['Then my number was wrong, not you.',`Next time I count ${dur(r5(real(u,s.past)*1.15))} for one like this, not ${dur(real(u,s.past))}.`],feel:['Was the first step too big?',`Tomorrow ${shortT(u)} starts with ten minutes on the smallest part.`],forgot:['Then I was too quiet.','Tomorrow I ask once more, on your laptop and watch, an hour after lunch.']}[s.why];return scene(s,'chain',W[0],`<div class="knext"><span>${n}/${s.plan.length}</span><div><b>${n>=s.plan.length/2?'A decent day':'Some days are like that'}</b><small>${cap1(shortT(u))}: tomorrow, 11:00.</small></div></div>${btn('Good night','bye')}`,W[1])}};
const start=(s,id,min,part)=>{s.cur=id;s.len=min*60;s.left=min*60;s.run=1;s.part=part||null;s.v='round';s.when=null;s.held=s.held.filter(h=>h.id!==id);s.T=s.T.map(t=>t.id===id?{...t,held:0}:t);return s};
const endRound=(s)=>{s.now+=Math.max(1,Math.round((s.len-Math.max(0,s.left))/60));s.run=0};
const afterQuick=s=>{const q=quicks(s.T,s.done);s.calls=[];s.asked=s.asked.filter(i=>!s.done.includes(i));s.v=q.length?'quick':s.asked.length?'ask':'one'};
function act(s,a,input){const[k,v]=a.split(/:(.*)/s);s={...s,say:null};const id=+v;if(input!=null&&s.v==='came')s.line=String(input).slice(0,48);
 if(k==='none')return s;
 if(k==='go'){s.run=0;s.v=v}
 else if(k==='sort'){s.asked=asks(s);s.q=0;s.now=Math.max(s.now,648);afterQuick(s)}
 else if(k==='back'){const o={empty:'look',quick:'empty',ask:'empty',one:'empty',enough:'one',stuck:'how',fix:'stuck'};s.v=o[s.v]||'look'}
 else if(k==='est'){s.T=s.T.map(t=>t.id===id?{...t,est:EST[(EST.indexOf(t.est)+1)%EST.length]}:t)}
 else if(k==='add'){const x=(input||'').trim();if(x){const m=x.match(/(\d+)\s*(h|hr|m|min)\b/i),e=m?Math.max(1,Math.min(240,+m[1]*(/h/i.test(m[2])?60:1))):30;s.T=[...s.T,{id:s.nid++,title:cap1(x.replace(m?m[0]:'','').trim()||x),est:e,kind:/^call\b/i.test(x)?'call':'new',call:/^call\b/i.test(x)&&e<=QUICK?['Say what I need','Ask when','Ask who']:undefined,mine:1}]}}
 else if(k==='call'){s.calls=s.calls.includes(id)?s.calls.filter(i=>i!==id):[...s.calls,id]}
 else if(k==='quick'){start(s,id,2)}
 else if(k==='qlater'){s.cur=id;s.from='q';s.when=null;s.line='';s.v='came'}
 else if(k==='ans'){const t=s.asked[0];s.T=s.T.map(q=>q.id===t?{...q,wait:v==='matters'?'nothing':v,matters:v==='matters'?1:0}:q);s.asked=s.asked.slice(1);if(!s.asked.length)s.v='one'}
 else if(k==='other'){s.skip=[...s.skip,id];const L=lead(s.T,cap(s),s.past,s.skip,s.done);if(!L.one||s.skip.includes(L.one.id)){s.skip=[];s.say='That was all of them. Which would be easiest to begin?'}}
 else if(k==='yes'){s.cur=id;s.enough=null;s.rounds=0;s.ticks=[];const t=get(s,id);s.now=Math.max(s.now,653);if(real(t,s.past)<=ROUND)start(s,id,Math.min(ROUND,t.est));else s.v='enough'}
 else if(k==='enough'){s.enough=v;start(s,s.cur,ROUND)}
 else if(k==='skip'){s.left=0;return act(s,'tick')}
 else if(k==='tick'){if(s.v==='round'&&s.left<=0){endRound(s);s.rounds++;s.v='how'}}
 else if(k==='more'){start(s,s.cur,ROUND)}
 else if(k==='again'){const t=cur(s);start(s,s.cur,Math.min(ROUND,Math.max(2,t.est)))}
 else if(k==='go2'){start(s,s.cur,2,'Just getting back in')}
 else if(k==='go10'){start(s,s.cur,10,v==='race'?'A race against the clock':'A bad version, on purpose')}
 else if(k==='part'){const t=cur(s);start(s,s.cur,10,'Only: '+(t.parts||['the first line','one small piece','the easy bit'])[id].replace(/^./,c=>c.toLowerCase()))}
 else if(k==='fix'){s.why=v;s.v='fix'}
 else if(k==='fin'){const t=cur(s);if(s.v==='round')endRound(s);s.run=0;if(t.est<=QUICK){s.done=[...s.done,t.id];const q=quicks(s.T,s.done);if(s.now<700){afterQuick(s);s.say=s.v==='quick'?(t.carried?`${t.carried} days old, gone in two minutes. And this one?`:'Gone. And this one?'):null}else s.v='done'}
  else if(s.enough==='send'||t.due===0||t.wait==='stuck'){s.ticks=[];s.v='last'}else{s.done=[...s.done,t.id];s.v='done';s.say=s.enough?`${cap1(FIN[s.enough])}. Tomorrow it gets one round to finish it.`:null}}
 else if(k==='tk'){s.ticks=s.ticks.includes(id)?s.ticks.filter(i=>i!==id):[...s.ticks,id]}
 else if(k==='gone'){s.done=[...s.done,s.cur];s.v='done'}
 else if(k==='came'){if(s.v==='round')endRound(s);s.run=0;s.from=null;s.when=null;s.line='';s.v='came'}
 else if(k==='when'){s.when=id}
 else if(k==='hold'){const o=holdTimes(s.now,DAY)[s.when];if(!o)return s;s.held=[...s.held.filter(h=>h.id!==s.cur),{id:s.cur,at:o.at,label:o.label,tom:o.tom,line:s.from==='q'?'':s.line.trim()}];s.T=s.T.map(t=>t.id===s.cur?{...t,held:1}:t);if(s.from==='q'){s.v='held';s.q=1}else{s.v='held';s.q=0}}
 else if(k==='jump'){const h=s.held[s.held.length-1];s.got=h;s.cur=h.id;s.now=h.at;s.v='back'}
 else if(k==='rest'){s.rounds=0;s.v='rest'}
 else if(k==='fits'){s.enough='part';const t=get(s,id);start(s,id,Math.min(ROUND,t.est))}
 else if(k==='did'){s.done=s.done.includes(id)?s.done.filter(i=>i!==id):[...s.done,id]}
 else if(k==='why'){s.why=v;s.v='lesson'}
 else if(k==='world'){s.world=v}
 else if(k==='mode'){const w=fresh(s);if(v==='plan')return w;const F=(o)=>Object.assign(w,{T:w.T.map(t=>t.id===6?{...t,wait:'stuck',who:'the editor'}:t.id===4?{...t,wait:'nothing',matters:1}:t),done:[2,3]},o);
  if(v==='work'){F({now:660,enough:'send'});return start(w,1,ROUND)}
  if(v==='came'){F({now:727,enough:'send',v:'came',cur:1,line:'page 12, the numbers table'});return w}
  if(v==='slip')return F({now:880,v:'slip'});
  if(v==='night'){const keep=s.held.length||s.done.length>2;const b=keep?{...s,now:1390,run:0}:F({now:1390,done:[2,3,1,5],held:[{id:6,at:660,label:'Tomorrow',tom:1,line:'shot 14'}]});const P=lead(b.T,cap(b),b.past,[],[]);b.plan=[...new Set([...b.done,...[P.one,...P.rest].filter(Boolean).map(t=>t.id)])].filter(i=>!b.held.some(h=>h.id===i));if(b.plan.every(i=>b.done.includes(i))&&!keep)b.plan.push(7);b.v='night';return b}}
 else if(k==='bye'){return fresh(s)}
 return s}
const NIGHT=['night','why','lesson'];
const tone=s=>NIGHT.includes(s.v)||s.now>=1140?'dk':'lt';
function phone(s){return `<div class="kp gx ${s.world} ${tone(s)}">${V[s.v](s)}</div>`}
// ---- the same moment on the laptop and on the watch
const ASKS=['how','back','stuck','fix','came','slip'];
function panel(s){const t=s.cur&&cur(s),f=m=>`<img class="kpf" alt="${MN[s.world]}" src="${IMG['k_'+s.world+'_'+m]}">`,b=(x,a,g)=>`<button class="kpb${g?' g2':''}" data-a="${a}">${x}</button>`;let x;
 if(s.v==='round')x=`<div class="kpr">${ring(s,66,6)}<div><b>${esc(t.title)}</b><small>${esc(doing(s))}</small></div></div><div class="kpx">${b(t.est<=QUICK?(t.verb||'Done'):'It’s done','fin')}${b('Something came up','came',1)}</div>`;
 else if(s.v==='how')x=`<div class="kpr">${f('talk')}<div><b class="kpq">How’s it going?</b><small>${dur(Math.round(s.len/60))} on ${shortT(t)}</small></div></div><div class="kpx">${b('Good','more')}${b('Stuck','go:stuck',1)}${b('Done','fin',1)}${b('Came up','came',1)}</div>`;
 else if(s.v==='back')x=`<div class="kpr">${f('talk')}<div><b class="kpq">Back into ${shortT(t)}?</b><small>${s.got&&s.got.line?'You were at: '+esc(s.got.line):hm(s.now)}</small></div></div><div class="kpx">${b('Two minutes','go2')}${b('Later','came',1)}</div>`;
 else if(s.v==='slip')x=`<div class="kpr">${f('talk')}<div><b class="kpq">How’s it going?</b><small>Shall we pick one thing?</small></div></div><div class="kpx">${b('Yes, show me','none')}${b('Not today','mode:night',1)}</div>`;
 else if(s.held.length&&!NIGHT.includes(s.v)&&s.v!=='came'){const h=s.held[s.held.length-1];x=`<div class="kpr">${f('calm')}<div><b>I’m holding ${shortT(get(s,h.id))}</b><small>${h.tom?'Tomorrow, ':''}${hm(h.at)}</small></div></div>`}
 else x=`<div class="kpr">${f('calm')}<div><b>${NIGHT.includes(s.v)?'That was the day':t&&ASKS.concat('last','done','rest','enough').includes(s.v)?esc(t.title):'Making the plan'}</b><small>${NIGHT.includes(s.v)?'Tomorrow, 11:00':s.v==='came'?'Waiting for a time':'The clock shows here once you start'}</small></div></div>`;
 return `<div class="kdv kpan ${s.world} lt">${x}</div>`}
function watch(s){const t=s.cur&&cur(s),f=`<img alt="" src="${IMG['k_'+s.world+'_talk']}">`;let x;
 if(s.v==='round')x=`<div class="kwr">${ring(s,196,9)}<small>${esc(t.s||t.title)}</small></div>`;
 else if(s.v==='how'||s.v==='slip')x=`${f}<b>How’s it going?</b>${s.v==='how'?`<span class="kwx"><button data-a="more" aria-label="Good">${I['thumbs-up']}</button><button data-a="go:stuck" aria-label="Stuck">${I['hand-palm']}</button></span>`:''}`;
 else if(s.v==='back')x=`${f}<b>Back into ${shortT(t)}?</b><span class="kwx"><button data-a="go2" aria-label="Two minutes">${I.play}</button><button data-a="came" aria-label="Later">${I.clock}</button></span>`;
 else x=`<strong>${hm(s.now)}</strong>${s.held.length?`<small>Holding ${shortT(get(s,s.held[s.held.length-1].id))}</small>`:'<small>Quiet</small>'}`;
 return `<div class="kdv kwat ${s.world} dk${s.v==='how'||s.v==='back'||s.v==='slip'?' buz':''}"><div>${x}</div></div>`}
function devs(s){return `<h3>On the laptop, always on top</h3>${panel(s)}<h3>On the watch</h3>${watch(s)}`}
function side(s){const m=NIGHT.includes(s.v)?'night':s.v==='slip'?'slip':['came','held','back'].includes(s.v)?'came':['round','how','stuck','fix','last','done','rest'].includes(s.v)?'work':'plan';const seg=(k,O,c)=>`<div class="kseg">${O.map(([v,t])=>`<button class="${c===v?'on':''}" data-a="${k}:${v}">${t}</button>`).join('')}</div>`;
 return `<h3>World</h3>${seg('world',[['vice','Vice Nights'],['sky','Skyline'],['fl','First Light']],s.world)}<h3>Moment</h3>${seg('mode',[['plan','Morning'],['work','Working'],['came','Something came up'],['slip','I lost the thread'],['night','Close the day']],m)}<div class="krule"><h3>Why it works this way</h3><p>${secs[s.v]}</p></div>${s.v==='round'?`<p class="knote">The clock runs 60 times faster here. <button class="kskip" data-a="skip">Skip to the end</button></p>`:''}`}
if(typeof module!=='undefined')module.exports={fresh,act,phone,side,devs,V,secs};
