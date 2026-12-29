// What is this fight for? (0.2.4) The first thing you settle when you make a fight: defend a belt, go for another one,
// or box with nothing on the line. Only what the fighter can really do now is offered; the rest says what is in the way.
const DCCache={key:null,m:new Map()};
function DCFree(o){return !/^not free/.test(o.availability||'');}
function DCCount(s,f,pool,day){try{return FWCands(s,f.id,undefined,FPRounds(s,f.id,[pool.slice(5)])[0],'',pool,day).options.filter(DCFree).length;}catch(e){return 0;}}
// The first date in the list on which he can box and at least one challenger can too.
function DCWhen(s,f,pool,day){const ok=d=>{try{return !TSBusy(s,f,f.id,d).length;}catch(e){return true;}},now=ok(day)?DCCount(s,f,pool,day):0;if(now)return {n:now,day};
 for(const w of [5,6,8,10,12,16]){const d=s.clock.day+w*7;if(d===day||!ok(d))continue;const n=DCCount(s,f,pool,d);if(n)return {n,day:d,weeks:w};}return {n:0,day};}
function DCShort(s,x){return x.body.id===BTLonsdale?'British':x.body.shortName;}
function DCChoices(s,f,day){
 if(!s||!f)return null;const key=`${s.meta?.seed??''}:${s.revision??''}:${s.clock.now??s.clock.day}`,k=f.id+':'+day;if(DCCache.key!==key){DCCache.key=key;DCCache.m=new Map();}if(DCCache.m.has(k))return DCCache.m.get(k);
 const v=TSRoad(s,f),out={items:[],later:[],top:v.route.top};DCCache.m.set(k,out);if(TSStop(s,f,v))return out;
 const p=BTPro(f),top=v.route.top,rung=r=>BTRung[r.x.level],worldHeld=v.route.held.some(x=>x.level==='world');
 const team=(tid,opp)=>{try{return RDView(s,f,[tid],FPRounds(s,f.id,[tid])[0],opp)?.band??'yes';}catch(e){return 'yes';}};
 for(const r of v.rows){
  const x=r.x,t=x.title,pool='belt:'+t.id,body=x.body.shortName,item={key:t.id,titleId:t.id,pool,level:x.level,rung:rung(r),rank:x.rank??99,tags:[]};
  if(x.held){
   const m=t.mandatoryChallengerId,at=DCWhen(s,f,pool,day),n=at.n;item.held=true;item.label=`Defend the ${r.belt}`;item.opp=r.action?.opp;item.weeks=r.action?.weeks??at.weeks;
   item.sub=n?`${n===25?'25 or more':n} challenger${n===1?'':'s'} ${body} would accept ${n===1?'is':'are'} free on ${Q(at.day,'short')}${at.weeks?', the first date that works':''}.`:`Nobody ${body} would accept is free in the next sixteen weeks.`;
   if(m){item.tags.push(['Ordered','warn']);item.sub=`${body} have ordered ${oe(s,m)}${t.mandatoryDueDay!==undefined?', by '+Q(t.mandatoryDueDay,'short'):''}. ${r.action?.opp?`Miss it and ${p.he} can lose the belt.`:r.text.split('. ').slice(-1)[0]}`;}
   out.items.push(item);continue;}
  // A world champion meeting another one is not ranked by the other body, but the fight can still be made.
  const unify=worldHeld&&x.level==='world'&&x.holderId&&BTStakes(s,f.id,x.holderId,t.divisionId,day).find(y=>y.title.id===t.id&&y.ok);
  if(unify&&['climb','wait','open'].includes(r.kind)){const free=TSFree(s,f,x.holderId,t.id);if(!free.ok){out.later.push({key:t.id,belt:`Unify with ${oe(s,x.holderId)}`,why:free.why});continue;}
   out.items.push({...item,opp:x.holderId,weeks:free.weeks,unify:true,label:`Unify: go for the ${r.belt}`,sub:`${oe(s,x.holderId)} holds it.${TSWith(s,x.holderId)}`});continue;}
  if(rung(r)<top&&r.kind!=='ordered'||r.kind==='climb')continue;
  if(r.kind==='wait'||!r.action){out.later.push({key:t.id,belt:r.belt,why:r.text});continue;}
  const band=team(t.id,r.action.opp);
  if(r.kind!=='ordered'&&['notyet','never'].includes(band)){out.later.push({key:t.id,belt:r.belt,why:`${p.He} is No. ${x.rank} with ${body}, but ${p.his} team think it is too soon.`});continue;}
  item.opp=r.action.opp;item.weeks=r.action.weeks;item.label=x.vacant?`Fight for the vacant ${r.belt}`:`Challenge for the ${r.belt}`;
  if(r.kind==='ordered')item.tags.push(['Ordered','warn']);if(['notyet','never'].includes(band))item.tags.push([`${SGCap(p.his)} team think it is too soon`,'bad']);else if(band==='price')item.tags.push([`${SGCap(p.his)} team will want extra`,'warn']);if(r.dear)item.tags.push(['More than you can afford now','bad']);
  item.sub=x.vacant?(r.kind==='ordered'&&item.opp?`${body} have ordered ${p.him} to box ${oe(s,item.opp)} for it.`:`Nobody holds it. ${p.He} is No. ${x.rank} with ${body}.`):`${oe(s,x.holderId)} is champion. ${r.kind==='ordered'?`${p.He} is next in line.`:`${p.He} is No. ${x.rank} with ${body}.`}`;
  out.items.push(item);}
 const place=i=>i.held?0:i.tags.some(t=>t[0]==='Ordered')?1:2;
 out.items.sort((a,b)=>place(a)-place(b)||(place(a)===0?b.rung-a.rung:a.rung-b.rung)||a.rank-b.rank);return out;}
// Where the screen starts. A champion starts on the defence, with the challengers listed; anybody else on an ordinary fight.
function DCStart(s,fid,hint,opponentId){
 if(hint||opponentId)return {want:hint?.titleId??'',pool:hint?.pool??'recommended',opp:hint?.opp??opponentId,weeks:hint?.weeks};
 const f=s?.tables.fighters[fid];let c=null;try{c=f&&f.titleIds?.length?DCChoices(s,f,s.clock.day+35)?.items.find(x=>x.held):null;}catch(e){}
 return c?{want:c.titleId,pool:c.pool,opp:c.opp,weeks:c.weeks}:{want:'',pool:'recommended',opp:undefined};}
function DCPick({fid,want,day,onPick}){
 const s=Se(),f=s?.tables.fighters[fid];if(!f)return null;const c=DCChoices(s,f,day);if(!c||!c.items.length)return l(DCNote,{fid});const p=BTPro(f),held=c.items.some(x=>x.held);
 const rows=[...c.items,{key:'',titleId:'',pool:'recommended',label:'An ordinary fight',tags:[],sub:held?`No belt on the line. ${p.He} stays champion whatever happens.`:'No belt on the line.'}];
 return l('div',{class:'dc','data-testid':'dc',children:[l('span',{class:'ci-kicker',children:'WHAT IS THIS FIGHT FOR?'}),l(DCNote,{fid}),
  l('div',{class:'dc-list',role:'radiogroup','aria-label':'What is this fight for?',children:rows.map(x=>l('label',{class:'radio-card','data-checked':want===x.titleId,'data-testid':'dc-choice','data-title':x.titleId,'data-held':!!x.held,children:[l('input',{type:'radio',name:'dc-choice',checked:want===x.titleId,onChange:()=>onPick(x)}),l('span',{class:'title',children:x.label}),l('span',{class:'desc',children:x.sub}),x.tags.length?l('span',{class:'dc-tags',children:x.tags.map(([t,k])=>l('em',{class:k,children:t},t))}):null]},x.key||'none'))}),
  c.later.length?l('details',{class:'dc-later','data-testid':'dc-later',children:[l('summary',{children:`Not yet: ${c.later.length} other${c.later.length===1?'':'s'}, and what is in the way`}),l('ul',{children:c.later.map(x=>l('li',{children:[l('strong',{children:SGCap(x.belt)+'. '}),x.why]},x.key))})]}):null]});}
// Beside each name in a belt list: why the body would accept them.
function DCRank({pool,fighterId}){
 if(!pool?.startsWith('belt:'))return null;const s=Se(),t=s?.tables.titles[pool.slice(5)],o=s?.tables.fighters[fighterId];if(!t||!o)return null;const body=s.tables.bodies[t.bodyId],r=BTRank(s,body,t.divisionId,fighterId),by=body.shortName;
 const text=t.holderFighterId===fighterId?`${by} champion`:[t.mandatoryChallengerId,t.vacantContenderId].includes(fighterId)?`Ordered by ${by}`:r>0?`No. ${r} with ${by}`:'';
 return text?l('span',{class:'lg-tag '+(/^No/.test(text)?'own':'title'),'data-testid':'dc-rank',children:text}):null;}
// Why he is not a champion, when you might expect him to be: what happened to the belt, or to the last fight.
function DCStatus(s,f){
 if(!s||!f)return null;const p=BTPro(f),day=s.clock.day,div=f.condition?.weight?.campaignDivisionId;let v=null;try{v=BTRoute(s,f);}catch(e){return null;}if(v.held.length)return null;
 const other=(f.titleIds??[]).map(id=>s.tables.titles[id]).find(t=>t&&t.holderFighterId===f.id&&t.divisionId!==div);
 if(other)return `${f.lastName} holds the ${BTName(s,other)}, but is campaigning at ${s.tables.divisions[div]?.name?.toLowerCase()??'another weight'}. The belt can only be defended at its own weight.`;
 let last=null,lastDay=-1;for(const b of Object.values(s.tables.bouts)){if(b.status!=='completed'||!b.result||b.fighterAId!==f.id&&b.fighterBId!==f.id)continue;const d=s.tables.events[b.eventId]?.day??Math.floor((b.scheduledAt??0)/1440);if(d>lastDay&&d<=day){last=b;lastDay=d;}}
 // The belt was his and went without a fight.
 let gone=null;for(const t of Object.values(s.tables.titles)){const x=(t.lineage??[]).filter(z=>z.fighterId===f.id&&['vacated','stripped'].includes(z.kind)).at(-1);if(x&&t.holderFighterId!==f.id&&day-x.day<540&&x.day>=lastDay&&(!gone||x.day>gone.x.day))gone={t,x};}
 if(gone)return `${f.lastName} no longer has the ${BTName(s,gone.t)}. ${gone.x.kind==='stripped'?'Stripped of it':'It was given up'} on ${Q(gone.x.day,'short')}${gone.x.note?': '+gone.x.note.replace(/\.$/,''):''}.`;
 if(!last||day-lastDay>120)return null;
 const side=last.fighterAId===f.id?'A':'B',oid=side==='A'?last.fighterBId:last.fighterAId,opp=oe(s,oid),won=last.result.outcome===side,drew=last.result.outcome==='draw',when=Q(lastDay,'short');
 const on=(last.titleIds??[]).map(id=>s.tables.titles[id]).filter(Boolean),belt=on[0]&&BTName(s,on[0]),made=last.weighIn?(side==='A'?last.weighIn.aMadeWeight:last.weighIn.bMadeWeight):true;
 if(on.length){
  if(won&&!made)return `${f.lastName} beat ${opp} on ${when} but missed the weight, so ${p.he} could not take the ${belt}.`;
  if(won)return DCOwed(s,last)?`${f.lastName} beat ${opp} for the ${belt} on ${when}, but the belt was never handed over. Press Continue and it will be put right.`:null;
  return `${f.lastName} boxed ${opp} for the ${belt} on ${when} and ${drew?'drew':last.result.outcome==='no_contest'?'it was a no contest':'lost'}, so ${p.he} is not champion.`;}
 const no=last.titleDropped??Object.values(s.tables.inbox??{}).filter(m=>m.refs?.boutId===last.id&&/refused to sanction/.test(m.title??'')).map(m=>({by:m.title.split(' refused')[0],why:(m.body??[]).slice(1).find(x=>!/still goes ahead/.test(x))??''})).at(-1);
 if(no)return `${f.lastName} ${won?'beat':'boxed'} ${opp} on ${when}, but no belt was on the line: ${no.by} refused to approve it as a title fight${no.why?'. '+no.why:'.'}`;
 const theirs=(s.tables.fighters[oid]?.titleIds??[]).map(id=>s.tables.titles[id]).find(t=>t&&t.divisionId===div);
 if(((last.scheduledRounds??0)<10||day-lastDay>90)&&!theirs)return null;
 return `${f.lastName}’s last fight, against ${opp} on ${when}, was booked as an ordinary fight over ${last.scheduledRounds} rounds. No belt was on the line${theirs?`, so ${s.tables.fighters[oid].lastName} is still ${DCShort(s,{body:s.tables.bodies[theirs.bodyId]})} champion`:''}.`;}
function DCNote({fid}){const s=Se(),f=s?.tables.fighters[fid],t=f&&FMXIsOwn(s,f)?DCStatus(s,f):null;return t?l('p',{class:'dc-status','data-testid':'dc-status',children:t}):null;}
// Twelve rounds on its own is only a long fight.
function DCRounds({fid,rounds,day,titled}){const s=Se(),f=s?.tables.fighters[fid];if(!f||titled)return null;const c=DCChoices(s,f,day),x=c?.items.find(i=>i.titleId);if(!x)return null;let need=12;try{need=FPRounds(s,fid,[x.titleId])[0];}catch(e){}
 return rounds>=need?l('p',{class:'dc-status','data-testid':'dc-rounds',children:`${rounds} rounds does not make this a title fight. To put a belt on the line, choose it under “What is this fight for?”`}):null;}
// One belt, one fight. A body that has approved a fight for a belt will not approve another for it unless the champion is
// in both, and a fight for a belt somebody else has since won is told so before the night, not after it.
const DCLive=new Set(['in_negotiation','agreed','contracted','scheduled','in_progress']);
function DCBoutDay(s,b){return s.tables.events[b.eventId]?.day??(b.scheduledAt!==undefined?Math.floor(b.scheduledAt/1440):b.createdDay??0);}
function DCClaim(s,titleId,pair){
 const t=s.tables.titles[titleId];if(!t)return null;const h=t.holderFighterId;
 for(const b of t5(s,titleId)){if(!DCLive.has(b.status)||b.result||DCBoutDay(s,b)<s.clock.day||!b.sanctioning?.some(x=>x.bodyId===t.bodyId&&x.status==='approved'))continue;
  const two=[b.fighterAId,b.fighterBId];if(pair&&two.every(id=>pair.includes(id)))continue;if(h&&two.includes(h)&&(!pair||pair.includes(h)))continue;if(h&&!two.includes(h))continue;return b;}
 return null;}
function DCClaimText(s,b){return `${oe(s,b.fighterAId)} v ${oe(s,b.fighterBId)} on ${Q(DCBoutDay(s,b),'short')} is already approved for this title.`;}
function DCDrop(s,b,t){
 const by=s.tables.bodies[t.bodyId]?.shortName,why=`${oe(s,t.holderFighterId)} became champion before the night.`;b.titleIds=b.titleIds.filter(id=>id!==t.id);b.sanctioning=(b.sanctioning??[]).filter(x=>x.bodyId!==t.bodyId);b.titleDropped={ids:[t.id],by,why};return why;}
function DCStale(ctx){
 const s=ctx.state,cid=s.player.companyId;
 for(const b of Object.values(s.tables.bouts)){if(!b.titleIds?.length||b.result||!DCLive.has(b.status))continue;
  for(const t of b.titleIds.map(id=>s.tables.titles[id])){if(!t?.holderFighterId||[b.fighterAId,b.fighterBId].includes(t.holderFighterId))continue;const belt=BTName(s,t);DCDrop(s,b,t);
   const mine=[b.fighterAId,b.fighterBId].map(id=>s.tables.fighters[id]).find(f=>f?.promoterCompanyId===cid);if(!mine)continue;
   ut(s,{category:'event',priority:'critical',title:`${mine.lastName}’s fight is no longer for the title`,body:[`${oe(s,t.holderFighterId)} is now champion, so ${oe(s,b.fighterAId)} v ${oe(s,b.fighterBId)} cannot be for the ${belt}.`,`The fight goes ahead without the belt unless you call it off. A win still puts ${mine.lastName} in line to challenge the champion.`],refs:{fighterId:mine.id,boutId:b.id,eventId:b.eventId},actions:[{key:'event',label:'Open the show',route:`/event/${b.eventId}`}]});}}}
// A title fight one of yours won before this was put right, where the belt stayed with somebody who was not in the ring.
function DCOwed(s,b){
 if(b.titleFixed||b.status!=='completed'||!b.result||!b.titleIds?.length)return null;const side=b.result.outcome;if(side!=='A'&&side!=='B')return null;
 const f=s.tables.fighters[side==='A'?b.fighterAId:b.fighterBId],day=DCBoutDay(s,b);if(!f||f.promoterCompanyId!==s.player.companyId||f.status==='retired'||s.clock.day-day>540)return null;
 if(b.weighIn&&!(side==='A'?b.weighIn.aMadeWeight:b.weighIn.bMadeWeight))return null;if(b.sanctioning?.some(x=>x.status==='refused'))return null;
 const later=Object.values(s.tables.bouts).some(x=>x.id!==b.id&&x.status==='completed'&&x.result&&[x.fighterAId,x.fighterBId].includes(f.id)&&DCBoutDay(s,x)>day&&x.result.outcome===(x.fighterAId===f.id?'B':'A'));if(later)return null;
 for(const id of b.titleIds){const t=s.tables.titles[id];if(!t||t.holderFighterId===f.id||t.divisionId!==f.condition?.weight?.campaignDivisionId)continue;const own=(t.lineage??[]).filter(x=>x.boutId===b.id);
  if(own.some(x=>[b.fighterAId,b.fighterBId].includes(x.fighterId)))continue;return {t,f,day,had:t.holderFighterId};}
 return null;}
function DCRepair(ctx){
 const s=ctx.state;for(const b of Object.values(s.tables.bouts)){const o=DCOwed(s,b);if(!o)continue;b.titleFixed=true;const {t,f,had}=o,belt=BTName(s,t),opp=b.fighterAId===f.id?b.fighterBId:b.fighterAId,p=BTPro(f);
  t.lineage=t.lineage.filter(x=>x.boutId!==b.id);Gm(ctx,t,f.id,'won',`Won the title against ${oe(s,opp)}. The belt had wrongly stayed with ${had?oe(s,had):'nobody'}.`,b.id);
  try{BTAfterBout(ctx,b);}catch(e){}b.btLogged=true;if(b.fl)b.fl.t=FLTitles(s,b);
  ut(s,{category:'fighter',priority:'critical',title:`${f.lastName} is given the ${belt}`,body:[`${f.firstName} ${f.lastName} beat ${oe(s,opp)} for the ${belt} on ${Q(o.day,'long')}, but the belt stayed with ${had?`${oe(s,had)}, who had been made champion while your fight was already booked`:'nobody'}.`,`That was wrong and it has been put right. ${p.He} is champion, and can defend it from “Make a fight”.`],refs:{fighterId:f.id},actions:[{key:'open',label:'Open the fighter',route:`/fighter/${f.id}`}]});}}
function DCDaily(ctx){if(!ctx.state.player.companyId)return;DCRepair(ctx);DCStale(ctx);}
