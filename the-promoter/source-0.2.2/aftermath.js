// Aftermath (0.2.2). A knockout is not one thing, and neither is what it does to a fighter.
// Most shrug it off. Some come back better for it. Some come back gun-shy: cautious, hesitant, pulling out of exchanges.
// Some come back reckless, with a point to prove. Some find their punch resistance has gone. A few fall out of love with
// the sport. Which one depends on the fighter (heart, composure, pride, age, how many times it has happened before), on
// how bad the knockout was, and on the trainer. A late stoppage in a fight he was competitive in is not a knockout in
// this sense and usually leaves nothing behind.
// Nobody knows at first. The trainer forms a view once the fighter is back in the gym, and a good trainer is right more
// often. Everyone else finds out in the next fight or two. How the comeback is handled matters: rushed back, it gets
// worse; given a sensible rebuild and then a real test, a gun-shy fighter can find himself again. Some never do.
const KOLabel={shrug:'Unaffected',learned:'Better for it',gunshy:'Gun-shy',reckless:'Reckless',chin:'Punch resistance gone',heart:'Lost the hunger',recovered:'Himself again',faded:'Never quite the same',settled:'Settled down'};
// Knockouts are now as common as in life, so it takes a heavier one to leave a mark.
const KOBar=66;
function KOClamp(v,lo=1,hi=99){return Math.max(lo,Math.min(hi,v));}
function KOPro(f){const F=f.sex==='F';return {he:F?'she':'he',him:F?'her':'him',his:F?'her':'his',He:F?'She':'He',self:F?'herself':'himself'};}
function KOTrainer(s,f){const p=f.trainerId?s.tables.people[f.trainerId]:null;return p?.trainer&&p.status==='active'?p:null;}
function KOSeverity(f,b,v){
 const ko=/^KO/i.test(String(b.result.method??''));let sev=20+(ko?16:6)+(v.early?12:0)+Math.min(3,v.kdAgainst)*8+((v.exp??50)>=65?10:0)+((f.record.lossesByStoppage??1)<=1?10:0);
 if(v.late&&v.perf>=40)sev-=20;return Math.max(5,Math.min(100,Math.round(sev)));
}
function KOWeights(s,f,sev){
 const a=f.attributes,p=f.personality??{},hd=f.hidden??{},age=Bt(f.dob,s.clock.day),prior=Math.max(0,(f.record.lossesByStoppage??1)-1),tr=KOTrainer(s,f)?.trainer;
 const R=.35*(hd.heart??50)+.25*(a.composure??50)+.2*(100-(p.embarrassmentSensitivity??50))+.2*(hd.chin??50)+((tr?.motivation??50)-50)*.15-(age>=33?10:0)-prior*8-(sev-50)*.4;
 const w={shrug:56+(R-50)*.9,learned:age<=30?10+((hd.learning??50)-50)*.25+((a.tacticalDiscipline??50)-50)*.15+((tr?.teaching??50)-50)*.15:0,gunshy:8-(R-50)*.6+(sev-KOBar)*.3,
  reckless:10+((p.assertiveness??50)-50)*.3+((p.embarrassmentSensitivity??50)-50)*.2+((p.riskAppetite??50)-50)*.2,chin:2+Math.min(2,prior)*6+Math.max(0,age-31)*1.5+Math.max(0,(f.condition?.wear??0)-55)*.3+Math.max(0,sev-60)*.12,heart:age>=28?2+Math.max(0,age-32)*2.5+Math.min(2,prior)*2.5+(60-(p.ambition??50))*.12:0};
 for(const k of Object.keys(w))w[k]=Math.max(0,w[k]);return w;
}
function KOPick(w,roll){const total=Object.values(w).reduce((a,b)=>a+b,0)||1;let acc=0;for(const [k,v] of Object.entries(w)){acc+=v/total;if(roll<=acc)return k;}return 'shrug';}
// Changes are stored as deltas so they can be taken back, in whole or in part.
function KODelta(f,k,path,key,amount,lo=1,hi=99){const obj=path==='style'?f.style:path==='attr'?f.attributes:path==='hidden'?f.hidden:f.personality;if(!obj||obj[key]===undefined)return;const before=obj[key],after=KOClamp(Math.round((before+amount)*100)/100,lo,hi);obj[key]=after;(k.deltas??(k.deltas=[])).push({path,key,d:+(after-before).toFixed(2)});}
function KORevert(f,k,share=1){for(const x of k.deltas??[]){const obj=x.path==='style'?f.style:x.path==='attr'?f.attributes:x.path==='hidden'?f.hidden:f.personality;if(obj&&obj[x.key]!==undefined)obj[x.key]=KOClamp(Math.round((obj[x.key]-x.d*share)*100)/100);x.d=+(x.d*(1-share)).toFixed(2);}if(share>=1)k.deltas=[];if(k.devOrig!==undefined&&share>=1){f.potential.developmentRate=k.devOrig;k.devOrig=undefined;}}
function KOApply(s,f,k){
 const c=f.condition;
 if(k.state==='gunshy'){KODelta(f,k,'style','tradeWillingness',-18,5,95);KODelta(f,k,'style','pace',-8,5,95);KODelta(f,k,'style','pressure',-10,5,95);KODelta(f,k,'attr','composure',-4);KODelta(f,k,'attr','workRate',-3);c.confidence=Math.min(c.confidence??50,36);}
 else if(k.state==='reckless'){KODelta(f,k,'style','tradeWillingness',16,5,95);KODelta(f,k,'style','pressure',8,5,95);KODelta(f,k,'attr','composure',-4);c.confidence=Math.max(c.confidence??50,62);}
 else if(k.state==='chin'){KODelta(f,k,'hidden','chin',-Math.round(8+k.sev*.08));c.wear=Math.min(100,(c.wear??0)+5);k.permanent=true;}
 else if(k.state==='heart'){KODelta(f,k,'pers','ambition',-15);KODelta(f,k,'attr','workRate',-4);k.devOrig=f.potential.developmentRate;f.potential.developmentRate=Math.max(5,Math.round(f.potential.developmentRate*.6));c.confidence=Math.min(c.confidence??50,45);}
 else if(k.state==='learned')k.pending=true;
}
function KOLearn(f,k){k.pending=false;for(const key of ['guard','defensiveReactions','positionRecovery'])KODelta(f,k,'attr',key,2.5);KODelta(f,k,'attr','composure',2);KODelta(f,k,'style','tradeWillingness',-6,5,95);k.deltas=[];}
function KOKnown(s,f,k,text,delta){if(k.known)return;k.known=true;k.knownDay=s.clock.day;try{if(typeof FRNote==='function'&&delta)FRNote(s,f,delta,text);}catch(e){}}
// A knockout has just happened.
function KOReact(ctx,f,o,b,v){
 const s=ctx.state,sev=KOSeverity(f,b,v),day=s.clock.day,own=f.promoterCompanyId===s.player.companyId,p=KOPro(f);
 if(sev<KOBar||((f.record.lossesByStoppage??1)>=4&&sev<80)){if(f.ko&&['gunshy','heart'].includes(f.ko.state))f.ko.rec=(f.ko.rec??0)-1;return null;}
 if(f.ko&&f.ko.deltas?.length&&!f.ko.permanent){KORevert(f,f.ko,f.ko.state==='gunshy'?.5:1);}
 const prev=f.ko?.state,w=KOWeights(s,f,sev);if(prev==='gunshy'||prev==='faded'){w.shrug*=.4;w.chin+=10;w.heart+=8;}
 const state=KOPick(w,PDHash(f.id+':ko:'+b.id)),k={state,sev,since:day,boutId:b.id,by:o.id,fights:0,rec:0,known:false,count:(f.ko?.count??0)+1};f.ko=k;KOApply(s,f,k);
 if(own)ut(s,{category:'fighter',priority:'normal',title:`${f.lastName}: how will ${p.he} take it?`,body:[`${f.firstName} ${f.lastName} was ${/^KO/i.test(String(b.result.method))?'knocked out':'stopped'} by ${oe(s,o.id)} in round ${b.result.round}. Fighters take that in very different ways, and it is too early to know which this is.`,`${KOTrainer(s,f)?fn(s,f.trainerId):'The gym'} will have a view once ${p.he} is back in training, around ${Q(day+35,'short')}. Until then: no dates, no decisions.`],refs:{fighterId:f.id},actions:[{key:'open',label:'Open the fighter',route:`/fighter/${f.id}`}]});
 return k;
}
// A later fight: the signs show, and things get better or worse.
function KOProgress(ctx,f,o,b,v){
 const s=ctx.state,k=f.ko;if(!k||k.boutId===b.id||['recovered','faded','settled','done'].includes(k.state)&&k.known)return;const own=f.promoterCompanyId===s.player.companyId,p=KOPro(f),day=s.clock.day,gap=Re(o)-Re(f),by=s.tables.fighters[k.by]?.lastName??'that',since=day-k.since;k.fights++;
 const tell=(title,lines)=>{if(own)ut(s,{category:'fighter',priority:'normal',title,body:lines,refs:{fighterId:f.id},actions:[{key:'open',label:'Open the fighter',route:`/fighter/${f.id}`}]});};
 if(k.state==='gunshy'){
  if(k.fights===1){if(since<100)k.rec-=1;else if(since>=150)k.rec+=1;}
  if(v.won)k.rec+=(gap>=-8?2:(k.softUsed?0:(k.softUsed=true,1)))+(v.stop?1:0);else if(v.lost)k.rec-=1;
  if(!k.known){KOKnown(s,f,k,`Has not looked the same since the ${by} knockout`,-2.5);tell(`${f.lastName} is not the same fighter`,[`${f.lastName} ${v.won?'won':'boxed'} but ${p.he} was hesitant, pulling out of exchanges and looking for the exit. The knockout by ${by} is still in ${p.his} head.`,gap<-8?'A soft touch was the right first step. It will take a real test, won, to put it behind '+p.him+'.':'It can be worked through, or it can be permanent. The next two fights will tell.'].concat(since<100?['The comeback came too soon. That has not helped.']:[]));}
  if(k.rec>=3){KORevert(f,k,1);k.state='recovered';k.resolved=day;try{FRNote(s,f,2.5,`Looks ${p.self} again after the ${by} knockout`);}catch(e){}tell(`${f.lastName} has put it behind ${p.him}`,[`That was the old ${f.lastName}: committed, letting ${p.his} hands go. The knockout is finally out of ${p.his} system.`]);}
  else if(k.fights>=4){KORevert(f,k,.5);k.state='faded';k.resolved=day;k.permanent=true;try{FRNote(s,f,-2,'Never been the same fighter since the knockout');}catch(e){}tell(`${f.lastName} has never been the same`,[`Four fights on and the hesitation has not gone. This is who ${f.lastName} is now: a safer, lesser version of the fighter ${p.he} was.`]);}
  return;}
 if(k.state==='reckless'){
  if(!k.known){KOKnown(s,f,k,null,0);tell(`${f.lastName} is fighting angry`,[`${f.lastName} went looking for a war from the first bell. ${p.He} has a point to prove since ${by}, and ${p.he} is taking chances ${p.he} never used to.`,'It makes for good television and short careers. It usually settles after a couple of fights, or a second defeat.']);}
  if(v.lost||k.fights>=3){KORevert(f,k,.5);k.state='settled';k.resolved=day;k.deltas=[];}
  return;}
 if(k.state==='chin'){if(!k.known&&(v.kdAgainst>0||(v.lost&&v.stop))){KOKnown(s,f,k,'Punch resistance is being questioned',-3);tell(`Questions about ${f.lastName}’s chin`,[`${f.lastName} was hurt by shots ${p.he} used to walk through. The trade has noticed: after ${by}, the punch resistance is not what it was.`,'This does not come back. Careful matchmaking against big punchers is the only answer.']);}return;}
 if(k.state==='learned'){if(k.pending)KOLearn(f,k);if(!k.known&&v.won){KOKnown(s,f,k,`Came back from the ${by} defeat a better fighter`,2);tell(`${f.lastName} is better for it`,[`${f.lastName} looked tighter and smarter. The defeat by ${by} taught ${p.him} what a winning run never could.`]);k.state='done';}return;}
 if(k.state==='shrug'){if(!k.known){k.known=true;k.knownDay=day;tell(`${f.lastName}: no ill effects`,[`${f.lastName} looked exactly like ${p.self}. ${by} was one of those nights, nothing more.`]);}k.state='done';return;}
 if(k.state==='heart'&&!k.known){KOKnown(s,f,k,'Going through the motions',-2);tell(`${f.lastName} is going through the motions`,[`${f.lastName} boxed like a fighter who would rather be somewhere else. Since ${by}, the hunger has gone.`]);}
}
// What the trainer makes of it. A better trainer reads it right more often. A new trainer forms his own view.
function KORead(s,f){
 const k=f.ko;if(!k)return null;const p=KOPro(f),day=s.clock.day,tr=KOTrainer(s,f),who=tr?fn(s,tr.id):'The gym',by=s.tables.fighters[k.by]?.lastName??'the knockout';
 if(['recovered','faded','settled','done'].includes(k.state)&&k.known)return {stage:'over',label:KOLabel[k.state]??'Behind '+p.him,text:k.state==='recovered'?`Fully over the ${by} knockout.`:k.state==='faded'?`Never quite the same since ${by}: more cautious, and a little less than ${p.he} was.`:k.state==='settled'?`The anger after ${by} has gone. ${p.He} boxes with a little more risk than before.`:`${by} left no mark.`};
 if(day-k.since<30)return {stage:'early',label:'Too early to tell',text:`${p.He} is resting. ${who} will know more once ${p.he} is back in the gym, around ${Q(k.since+35,'short')}.`};
 const T={shrug:[`Back in the gym and ${p.self}. ${who} sees nothing to worry about.`,'No special handling needed.'],learned:[`${p.He} has gone back to basics and is working on what went wrong. ${who} likes what he sees.`,'Let the work finish before the next date: three months is about right.'],
  gunshy:[`${p.He} is flinching in sparring and pulling out of exchanges. ${who} thinks the knockout is still in ${p.his} head.`,'Do not rush it. A confidence-builder first, then a real test. A good win against a credible opponent is what clears it.'],reckless:[`${p.He} is sparring angry and wants the same opponent again tomorrow. ${who} is struggling to slow ${p.him} down.`,'Exciting, and dangerous against a puncher. It usually settles in two or three fights.'],
  chin:[`${p.He} is being buzzed in sparring by shots ${p.he} used to walk through. ${who} is worried about ${p.his} punch resistance.`,'It does not come back. Keep '+p.him+' away from big punchers.'],heart:[`${p.He} is missing sessions. ${who} is not sure ${p.he} wants it any more.`,'Time away brings some of them back. So does a fight that means something. Others are finished and do not know it yet.']};
 if(k.known)return {stage:'known',label:KOLabel[k.state],text:T[k.state]?.[0],advice:T[k.state]?.[1]};
 const skill=tr?(tr.trainer.teaching+tr.trainer.motivation)/2:35,pOk=Math.min(.9,.5+(skill-40)/100*.65),roll=PDHash(f.id+':koread:'+(tr?.id??'none')+':'+k.boutId);
 if(roll<pOk)return {stage:'read',label:KOLabel[k.state],text:T[k.state][0],advice:T[k.state][1],skill};
 if(roll<pOk+(1-pOk)*.6)return {stage:'vague',label:'Hard to read',text:`${who} cannot make ${p.him} out. Some days ${p.he} looks fine, some days not. The next fight will say more than the gym can.`,skill};
 const wrong={shrug:'gunshy',learned:'shrug',gunshy:'shrug',reckless:'shrug',chin:'shrug',heart:'gunshy'}[k.state];return {stage:'read',label:KOLabel[wrong],text:T[wrong][0],advice:T[wrong][1],skill};
}
// Advice when a fight is being made for a fighter still carrying a knockout.
function KOPlanNote(s,fid,oppId,day){
 const f=s.tables.fighters[fid],k=f?.ko;if(!k||['recovered','settled','done'].includes(k.state))return null;const since=(day??s.clock.day)-k.since,o=oppId?s.tables.fighters[oppId]:null,gap=o?Re(o)-Re(f):null,p=KOPro(f),by=s.tables.fighters[k.by]?.lastName??'the knockout';
 if(since<100&&k.fights===0)return `${f.lastName} was stopped by ${by} ${Math.round(since/7)} weeks before this date. Coming back inside about fourteen weeks makes whatever it left behind worse.`;
 if(k.fights===0&&gap!==null&&gap>=-4)return `First fight back after ${by}, against an opponent at ${p.his} own level. Nobody knows yet how ${p.he} took it.`;
 if(k.known&&k.state==='gunshy'&&gap!==null)return gap<-8?(k.softUsed?`${f.lastName} has had the confidence-builder. Another soft touch will not fix it: it takes a real test.`:`A confidence-builder for a gun-shy fighter. Sensible as a first step.`):`A real test for a gun-shy fighter. Win it and ${p.he} may be ${p.self} again; lose and it sets in.`;
 if(k.known&&k.state==='chin'&&o&&(o.attributes?.power??50)>=70)return `${oe(s,o.id)} is a puncher, and ${f.lastName}’s punch resistance has gone.`;
 return null;
}
let KORecentCache={key:'',list:[]};
function KORecentBouts(s){const key=`${s.meta?.seed??''}:${s.clock.day}`;if(KORecentCache.key!==key){const list=[],day=s.clock.day;for(const e of Object.values(s.tables.events)){if(e.day>day||e.day<day-10)continue;for(const id of e.boutIds??[]){const b=s.tables.bouts[id];if(b)list.push(b);}}KORecentCache={key,list};}return KORecentCache.list;}
function KODaily(ctx){
 const s=ctx.state;if(!s.player.companyId)return;const w=s.player.aftermath??(s.player.aftermath={version:1}),day=s.clock.day,cid=s.player.companyId;
 if(!w.seeded){w.seeded=true;for(const b of Object.values(s.tables.bouts))if(b.status==='completed')b.koLogged=true;}
 for(const b of KORecentBouts(s)){if(b.koLogged||b.status!=='completed'||!b.result)continue;b.koLogged=true;const out=b.result.outcome;if(!out||out==='no_contest')continue;
  for(const [fid,oid,side] of [[b.fighterAId,b.fighterBId,'A'],[b.fighterBId,b.fighterAId,'B']]){const f=s.tables.fighters[fid],o=s.tables.fighters[oid];if(!f||!o)continue;
   try{const v=FRBoutView(s,b,side);if(f.ko)KOProgress(ctx,f,o,b,v);if(v.lost&&v.stop)KOReact(ctx,f,o,b,v);}catch(err){}}}
 if(day%7!==0||FWNow.on)return;
 for(const f of Object.values(s.tables.fighters)){const k=f.ko;if(!k||f.status==='retired')continue;const own=f.promoterCompanyId===cid,p=KOPro(f);
  if(k.state==='learned'&&k.pending&&day-k.since>=75)KOLearn(f,k);
  if(k.state==='gunshy')f.condition.confidence=Math.min(f.condition.confidence??50,42);
  if(k.state==='heart'){f.condition.confidence=Math.min(f.condition.confidence??50,48);
   if(own&&!k.asked&&day-k.since>=40){k.asked=true;ut(s,{category:'fighter',priority:'normal',title:`${f.lastName} is not sure ${p.he} wants it any more`,body:[`${KOTrainer(s,f)?fn(s,f.trainerId):'The gym'} says ${f.firstName} ${f.lastName} has been missing sessions since the defeat. ${p.He} has not said the word, but it is in the air.`,`Time away brings some of them back. A date in the diary brings back others, and finishes the rest.`],refs:{fighterId:f.id},actions:[{key:'time',label:'Give time off, no pressure',command:{type:'AnswerAftermath',payload:{fighterId:f.id,answer:'time'}}},{key:'date',label:'Put a date in the diary',command:{type:'AnswerAftermath',payload:{fighterId:f.id,answer:'date'}}},{key:'open',label:'Open the fighter',route:`/fighter/${f.id}`}]});}
   const due=k.since+(k.rested?170:240);if(day>=due&&!k.resolved){k.resolved=day;const back=PDHash(f.id+':heart:'+k.boutId)<(k.rested?.62:k.pushed==='good'?.75:k.pushed==='bad'?.15:.4)-(Bt(f.dob,day)>=33?.15:0);
    if(back){KORevert(f,k,1);k.state='recovered';k.known=true;try{FRNote(s,f,1.5,'The hunger is back');}catch(e){}if(own){RLNote(ctx,f.id,k.rested?{trust:4,respect:2}:{trust:1},k.rested?`You gave ${p.him} time when ${p.he} needed it`:'Found the hunger again');ut(s,{category:'fighter',priority:'normal',title:`${f.lastName} wants to fight again`,body:[`${f.firstName} ${f.lastName} is back in the gym every day and asking for a date.${k.rested?' '+p.He+' has not forgotten that you did not push.':''}`],refs:{fighterId:f.id}});}}
    else{k.state='faded';k.permanent=true;KOKnown(s,f,k,'Going through the motions',-2);if(own)ut(s,{category:'fighter',priority:'normal',title:`${f.lastName}: the fire has not come back`,body:[`${f.lastName} still boxes, and still takes the money, but the fighter who wanted it more than the other man is gone. Match ${p.him} accordingly.`],refs:{fighterId:f.id}});}}}
  if(k.state==='chin'&&!k.known&&own&&day-k.since>=45&&KORead(s,f)?.label===KOLabel.chin){/* the trainer has seen it; the card shows it */}
 }
}
function KORegister(){
 ke('AnswerAftermath',{validate(s,c){const f=s.tables.fighters[c.fighterId];if(!f||f.promoterCompanyId!==s.player.companyId||f.ko?.state!=='heart'||f.ko.rested||f.ko.pushed)return [SFError('There is nothing to decide here now.')];if(!['time','date'].includes(c.answer))return [SFError('Choose an answer.')];return [];},
  apply(ctx,c){const s=ctx.state,f=s.tables.fighters[c.fighterId],k=f.ko,p=KOPro(f),pr=f.personality??{};
   if(c.answer==='time'){k.rested=true;RLNote(ctx,f.id,{trust:2},'You told '+p.him+' to take all the time '+p.he+' needs');ctx.note?.(`${f.lastName} has gone home. You will hear in a few months.`);return;}
   const good=((pr.assertiveness??50)+(pr.financialSecurityNeed??50)+(f.needs?.money??50))/3>=56;k.pushed=good?'good':'bad';
   if(good)ctx.note?.(`${f.lastName} needed something to aim at. ${p.He} is back in the gym.`);else{RLNote(ctx,f.id,{trust:-3,resentment:2},'You pushed '+p.him+' for a date when '+p.he+' was not ready');ctx.note?.(`${f.lastName} said yes without meaning it.`);}}});
}
// ---- UI ----
function KOCard({fighterId}){
 const s=Se();if(!s)return null;const f=s.tables.fighters[fighterId],k=f?.ko;if(!f||!k)return null;const own=f.promoterCompanyId===s.player.companyId,by=s.tables.fighters[k.by];
 if(!own&&!k.known)return null;const r=KORead(s,f);if(!r||(r.stage==='over'&&s.clock.day-(k.resolved??k.knownDay??k.since)>240))return null;
 return l('section',{class:'ko-card','data-testid':'aftermath-card',children:[l('div',{class:'am-head',children:[l('span',{class:'ci-kicker',children:'SINCE THE KNOCKOUT'}),l('strong',{children:r.label}),l('small',{class:'muted',children:`${by?oe(s,by.id):'Stopped'}, ${Q(k.since,'short')}`})]}),
  l('p',{class:'small',children:r.text}),r.advice&&own&&l('p',{class:'small muted',children:r.advice}),
  own&&r.stage==='read'&&l('p',{class:'small muted',children:r.skill>=70?'Your trainer is good at reading fighters. This is probably right.':r.skill>=55?'Your trainer is usually right about these things, not always.':'Your trainer is guessing. The next fight will tell you more.'}),
  own&&!k.known&&r.stage!=='early'&&l('p',{class:'small muted',children:`Nothing is certain until ${f.sex==='F'?'she':'he'} has fought again. A different trainer would form their own view.`})]});
}
function KOWizardNote({fighterId,opponentId,day}){const s=Se();if(!s||!fighterId)return null;const t=KOPlanNote(s,fighterId,opponentId,day);return t?l(Me,{kind:'warning',children:t}):null;}
