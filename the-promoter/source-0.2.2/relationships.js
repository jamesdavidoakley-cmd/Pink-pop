// Relationships (0.2.2). One visible status for every fighter you deal with, built on the engine's own trust, respect
// and resentment. It moves with what happens between you: signing, talks that collapse because you offered too little,
// walking away, results under your promotion, months without a fight, being thrown in too deep. It feeds back into
// who will take your call and what they ask for. Writes happen only in the daily review and in explicit commands.
const RLBands=[[20,'Hostile'],[35,'Cold'],[45,'Wary'],[58,'Neutral'],[72,'Warm'],[86,'Close'],[101,'Devoted']];
function RLData(s){return s.player.relations??{version:1,fighters:{}};}
function RLWrite(s){return s.player.relations??(s.player.relations={version:1,installedDay:s.clock.day,fighters:{}});}
function RLRel(s,fid){try{return gi(s,fid,s.player.companyId);}catch(e){return undefined;}}
function RLScore(s,fid){const r=RLRel(s,fid);if(!r)return null;return HBClamp(Math.round(50+((r.trust??50)-50)*.6+((r.respect??50)-50)*.2-(r.resentment??0)*.45));}
function RLLabel(score){if(score===null||score===undefined)return 'No history';for(const [max,label] of RLBands)if(score<max)return label;return 'Devoted';}
function RLStatus(s,fid){
 const f=s.tables.fighters[fid],score=RLScore(s,fid),e=RLData(s).fighters[fid],log=e?.log??[],recent=log.filter(x=>s.clock.day-x.d<=75),trend=+recent.reduce((v,x)=>v+x.v,0).toFixed(1);
 let grievances=[];try{grievances=Qn(f,s.player.companyId);}catch(err){}
 return {score,label:RLLabel(score),trend,log:log.slice(-6).reverse(),grievances,own:f?.promoterCompanyId===s.player.companyId};
}
// Apply a change and remember why. delta: {trust, respect, resentment}
function RLNote(ctx,fid,delta,text){
 const s=ctx.state,cid=s.player.companyId,f=s.tables.fighters[fid];if(!f||!cid)return;
 try{ye(ctx,fid,cid,delta);}catch(err){}
 const w=RLWrite(s),e=w.fighters[fid]??(w.fighters[fid]={log:[]}),v=+(((delta.trust??0)*.6)+((delta.respect??0)*.2)-((delta.resentment??0)*.45)).toFixed(1);
 e.log.push({d:s.clock.day,v,t:text});if(e.log.length>14)e.log.splice(0,e.log.length-14);
}
function RLOfferRatio(s,n){
 const mine=n.parties.findIndex(x=>x.kind==='company'&&x.id===s.player.companyId),offers=n.offerIds.map(id=>s.tables.offers[id]).filter(o=>o&&o.byPartyIndex===mine),last=offers.at(-1);if(!last)return null;
 const key=n.subject.kind==='promotional'?'minPurse':'purse',res=n.counterparty?.reservation?.[key],off=last.terms?.[key];if(!res||!off)return null;
 let amount=off.amount;try{amount=Ue(s,off,Zs(s,n.parties.find(x=>x.kind==='fighter'))).amount;}catch(err){}
 return {ratio:amount/res,offered:off,wanted:res};
}
function RLDaily(ctx){
 const s=ctx.state,cid=s.player.companyId;if(!cid)return;const w=RLWrite(s),day=s.clock.day;
 // 1. How talks ended.
 for(const n of Object.values(s.tables.negotiations)){
  if(n.relLogged||n.initiatorCompanyId!==cid||!['promotional','bout','release'].includes(n.subject?.kind)||n.status==='open'||n.status==='agreed')continue;
  n.relLogged=true;const fid=n.subject.fighterId??n.parties.find(x=>x.kind==='fighter')?.id;if(!fid||!s.tables.fighters[fid])continue;
  if((n.closedDay??day)<(w.installedDay??0))continue;
  const name=s.tables.fighters[fid].lastName;
  if(n.subject.kind==='release'){if(n.status==='executed'){const wanted=typeof APData==='function'?APData(s).fighters?.[fid]?.sounded?.stance:undefined;if(wanted==='settled')RLNote(ctx,fid,{trust:-2,resentment:2},`Bought out of a deal ${s.tables.fighters[fid].sex==='F'?'she':'he'} was happy in, without being asked`);else RLNote(ctx,fid,{trust:4,respect:2},`You paid to get ${s.tables.fighters[fid].sex==='F'?'her out of her':'him out of his'} contract`);}continue;}
  if(n.status==='executed'){if(n.subject.kind==='promotional'){RLNote(ctx,fid,{trust:7,respect:3,resentment:-3},'Signed with you');(w.fighters[fid]??(w.fighters[fid]={log:[]})).joinedDay=day;}else RLNote(ctx,fid,{trust:1},'Terms agreed and signed for a fight');continue;}
  const r=RLOfferRatio(s,n);
  if(n.status==='withdrawn'){RLNote(ctx,fid,r&&r.ratio<.75?{trust:-4,respect:-2,resentment:4}:{trust:-2,resentment:2},r&&r.ratio<.75?'You made a low offer, then walked away':'You walked away from the talks');continue;}
  if(r&&r.ratio<.7)RLNote(ctx,fid,{trust:-6,respect:-3,resentment:7},`Insulted by your offer: about ${Math.round(r.ratio*100)}% of what ${name} was looking for`);
  else if(r&&r.ratio<.92)RLNote(ctx,fid,{trust:-3,resentment:3},'Talks fell apart over money');
  else if(n.status==='lapsed'||n.status==='expired')RLNote(ctx,fid,{trust:-2,resentment:2},'Left waiting: you let the deadline pass');
  else RLNote(ctx,fid,{trust:-1,resentment:1},'Talks came to nothing');
 }
 // 2. Results under your promotion.
 const company=s.tables.companies[cid];
 for(const b of Object.values(s.tables.bouts)){
  if(b.relLogged||b.status!=='completed'||!b.result)continue;b.relLogged=true;const bd=s.tables.events[b.eventId]?.day??day;if(bd<(w.installedDay??0))continue;
  for(const [fid,oid,side] of [[b.fighterAId,b.fighterBId,'A'],[b.fighterBId,b.fighterAId,'B']]){const f=s.tables.fighters[fid],o=s.tables.fighters[oid];if(!f||!o||f.promoterCompanyId!==cid)continue;
   const out=b.result.outcome,won=out===side,lost=out!=='draw'&&out!=='no_contest'&&!won,title=(b.titleIds?.length??0)>0,gap=Re(o)-Re(f);
   if(won)RLNote(ctx,fid,title?{trust:5,respect:4,resentment:-2}:{trust:2,respect:1},title?'Won a title on your show':'Won under your promotion');
   else if(lost&&gap>=10)RLNote(ctx,fid,{trust:-4,resentment:4},`Thrown in too deep against ${o.lastName}`);
   else if(lost)RLNote(ctx,fid,{trust:-1},'Lost a fair fight; no hard feelings, but it is noted');
   try{if(typeof AMAfterBout==='function')AMAfterBout(ctx,f,o,b,won);}catch(err){}
  }
 }
 // 3. Idle fighters want dates.
 const booked=typeof LGNextMap==='function'?LGNextMap(s):new Map();
 for(const fid of company?.rosterFighterIds??[]){const f=s.tables.fighters[fid];if(!f||f.status!=='active'||booked.has(fid))continue;const e=w.fighters[fid]??(w.fighters[fid]={log:[]});
  const last=Math.max(f.condition?.lastBoutDay??0,e.joinedDay??0,(w.installedDay??day)-90),idle=day-last;if(idle<150)continue;if(e.idleDay!==undefined&&day-e.idleDay<30)continue;e.idleDay=day;
  RLNote(ctx,fid,{trust:-2,resentment:2},`${Math.round(idle/30)} months without a fight and nothing booked`);
  if(idle>=240){try{Sr(ctx,fid,cid,'inactivity',`${f.firstName} ${f.lastName} has not boxed for ${Math.round(idle/30)} months and has nothing booked.`,idle>=330?55:35);}catch(err){}}
 }
}
// How the relationship bends a negotiation. Used by signing and bout demands.
function RLEffect(s,fid){const score=RLScore(s,fid);if(score===null)return {score,standing:0,mult:1,line:null};const f=s.tables.fighters[fid],name=f?.lastName??'The fighter';
 if(score<=20)return {score,standing:20,mult:1.2,line:`${name} wants nothing to do with you after how things went before. It would take a lot of money and time.`};
 if(score<=35)return {score,standing:10,mult:1.1,line:`${name} has not forgotten how the last dealings went. Expect a colder reception and a higher price.`};
 if(score<=45)return {score,standing:5,mult:1.05,line:`${name} is wary of you after the last dealings. It will cost a little more to be heard.`};
 if(score>=86)return {score,standing:-15,mult:.93,line:`${name} trusts you completely. That is worth more than a tier of reputation.`};
 if(score>=72)return {score,standing:-10,mult:.96,line:`${name} likes dealing with you; the camp picks up the phone.`};
 return {score,standing:0,mult:1,line:null};}
// ---- UI ----
function RLBadge({fighterId,compact}){const s=Se();if(!s)return null;const st=RLStatus(s,fighterId),cls=st.score===null?'none':st.score<=35?'cold':st.score<=45?'wary':st.score<=58?'neutral':'warm';
 return l('span',{class:'rl-badge rl-'+cls,title:st.score===null?'You have had no dealings yet':`Relationship ${st.score}/100${st.log[0]?' · latest: '+st.log[0].t:''}`,children:[st.label,st.trend>=1?l('i',{class:'rl-up',children:' ▲'}):st.trend<=-1?l('i',{class:'rl-down',children:' ▼'}):null,!compact&&st.grievances.length?l('i',{class:'rl-down',children:' !'}):null]});}
function RLPanel({fighterId}){
 const s=Se();if(!s)return null;const f=s.tables.fighters[fighterId];if(!f)return null;const st=RLStatus(s,fighterId);if(st.score===null&&!st.log.length)return null;const score=st.score??50;
 return l('section',{class:'rl-panel','data-testid':'relationship-panel',children:[l('div',{class:'rl-head',children:[l('span',{class:'ci-kicker',children:st.own?'YOUR RELATIONSHIP':'HOW THEY SEE YOU'}),l('strong',{children:[st.label,' ',l('small',{class:'muted',children:`${score}/100`}),st.trend>=1?l('span',{class:'rl-up',children:' ▲ improving'}):st.trend<=-1?l('span',{class:'rl-down',children:' ▼ cooling'}):null]})]}),
  l('div',{class:'rl-meter','aria-hidden':'true',children:l('i',{style:{width:score+'%'},class:score<=35?'cold':score<=58?'mid':'warm'})}),
  st.grievances.length>0&&l('p',{class:'small rl-down',children:['Open grievance: ',st.grievances.map(g=>g.cause).join(' ')]}),
  st.log.length?l('ul',{class:'rl-log',children:st.log.map((x,i)=>l('li',{children:[l('span',{class:x.v>=0?'rl-up':'rl-down',children:(x.v>=0?'+':'')+x.v}),l('span',{children:x.t}),l('small',{class:'muted',children:Q(x.d,'short')})]},i))}):l('p',{class:'small muted',children:'Nothing has happened between you yet that either side would remember.'}),
  l('p',{class:'small muted',children:st.own?(f.sex==='F'?'Keep her busy, pay her fairly and match her honestly and it rises.':'Keep him busy, pay him fairly and match him honestly and it rises.')+' Idle months, mismatches and broken talks bring it down.':'It rises when talks end in a signature and falls when they collapse, most of all over a low offer. A warm camp takes your call a tier early; a cold one makes you pay.'})]});}
