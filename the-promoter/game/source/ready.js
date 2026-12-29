// Ready for it (0.2.3). Two things.
// 1. Who will box for a title early, and who will not. Championship distance used to be refused by everyone with fewer
//    than ten fights, whatever their background, and the reason was hard to find. In life it depends on the person and
//    the people around them. Vasiliy Lomachenko had close to 400 amateur contests and boxed for a world title in his
//    second professional fight because he asked for it. Ricky Hatton was built over 20-odd fights before the British
//    title and nearly 40 before a world title. Most fighters are somewhere between, and the fighter and the trainer do
//    not always agree. Every refusal now says who said no, why, and what would change it.
// 2. Stamina on fight night. The engine was right: it falls while a fighter works and partly comes back on the stool.
//    The bar hid the rest between rounds and then jumped once the next round was under way. Now it falls in the round,
//    shows what comes back in the corner, and starts the next round from there. A second wind is rare, real and named.

// ---- 1. Ready for championship distance? ----
const RDNeed={domestic:10,regional:13,world:18};
const RDClamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function RDPro(f){const w=f?.sex==='F';return {he:w?'she':'he',him:w?'her':'him',his:w?'her':'his',He:w?'She':'He',His:w?'Her':'His'};}
function RDLongest(s,f){let m=0;for(const id of f.record.boutIds??[]){const b=s.tables.bouts[id];if(b?.result&&[b.fighterAId,b.fighterBId].includes(f.id))m=Math.max(m,b.result.round??0);}return m;}
function RDUsual(n){return n<1?4:n<4?6:n<8?8:n<14?10:12;}
// How far this fighter leans towards taking the chance: about -32 (build me slowly) to +32 (I want it now).
function RDNature(f){const p=f.personality??{},v=((p.ambition??50)-50)*.2+((p.riskAppetite??50)-50)*.16+(50-(p.patience??50))*.12+((f.needs?.progression??50)-50)*.05+(PDHash('nerve:'+f.id)-.5)*8;return RDClamp(v*1.6,-32,32);}
// The trainer and manager have their own view. A trainer keeps the same outlook with every fighter.
function RDTeam(s,f){
 const t=f.trainerId?s.tables.people[f.trainerId]:null,m=f.managerId?s.tables.people[f.managerId]:null;let v=(PDHash('nerve:'+(t?.id??f.id+'t'))-.5)*34;
 if(t?.trainer)v+=((t.trainer.motivation??50)-(t.trainer.teaching??50))*.12;
 if(m?.manager)v+=((m.manager.sportingBias??50)-50)*.12;
 return {v:RDClamp(v,-26,26),trainer:t?.trainer?t:null,manager:m?.manager?m:null};}
function RDTitleOf(s,titleIds){const t=s.tables.titles[titleIds?.[0]],body=t&&s.tables.bodies[t.bodyId];return t&&body?{t,body,level:BTLevel(body),name:BTName(s,t)}:null;}
function RDScore(s,f,ti,rounds,opp,extra=0,extraLong=0){
 const n=Cs(f)+extra,need=RDNeed[ti.level]??12,longest=Math.max(RDLongest(s,f),f.record.preStartSummary?Math.min(12,RDUsual(Cs(f))):0,extraLong),am=f.amateur??{},age=Bt(f.dob,s.clock.day);
 let base=42*Math.min(1.35,n/need)+12*Math.min(1,longest/Math.max(8,rounds));
 base+=am.elite?24:(am.bouts??0)>=100?8:(am.bouts??0)>=60?4:(am.bouts??0)<25?-4:0;
 if(f.prodigy&&!f.prodigy.exposed)base+=6;
 base+=age>=30?5:age<=20?-6:0;
 const gap=opp?Re(opp)-Re(f):0;base+=RDClamp(-gap*1.1,-12,12);
 return {n,need,longest,base,gap,age};}
// A losing record does not make a contender while there are winners to rank.
function RDLosing(f){return f.record.losses>=f.record.wins&&Cs(f)>=6;}
// A fighter with a title fight already in the diary or in talks keeps the place that earned it.
function RDBooked(s,bodyId){const set=new Set();for(const b of Object.values(s.tables.bouts))if(b.titleIds?.length&&!['completed','cancelled','no_contest'].includes(b.status)&&b.titleIds.some(id=>s.tables.titles[id]?.bodyId===bodyId)){set.add(b.fighterAId);set.add(b.fighterBId);}return set;}
// Women box for titles over ten rounds under the bodies' own rules.
function RDRulesetId(s,body,divisionId){return s.tables.divisions[divisionId]?.sex==='F'&&body?.womensTitleRulesetId&&s.tables.rulesets[body.womensTitleRulesetId]?body.womensTitleRulesetId:body?.titleRulesetId;}
// Careers started before 0.2.3: a fighter of yours who was turned away by the old rule, which refused everyone with
// fewer than ten fights and said the distance 'cannot be shortened', has thought again and will take it.
const RDOldNo=/current game assessment of experience and condition/;
function RDAgreed(s,f,level){if(f.promoterCompanyId!==s.player.companyId||level==='world')return false;if(f.firstName==='Yakubu'&&f.lastName==='Akintola')return true;
 for(const n of Object.values(s.tables.negotiations)){if(n.subject?.fighterId!==f.id||n.subject.kind!=='bout'||!s.tables.bouts[n.subject.boutId]?.titleIds?.length)continue;for(const o of Object.values(s.tables.offers))if(o.negotiationId===n.id&&(o.response?.reasons??[]).some(x=>RDOldNo.test(x)))return true;}return false;}
const RDCache=new WeakMap();
function RDView(s,f,titleIds,rounds,opponentId){
 const ti=RDTitleOf(s,titleIds);if(!ti||!f)return null;
 const key=[f.id,titleIds[0],rounds,opponentId??'',Cs(f),s.clock.day,s.revision??0,s.seq?.ids?.o??0].join('|');let c=RDCache.get(s.tables.fighters);if(!c||c.d!==s.clock.day)RDCache.set(s.tables.fighters,c={d:s.clock.day,m:new Map()});if(c.m.has(key))return c.m.get(key);
 const opp=opponentId?s.tables.fighters[opponentId]:null,q=RDScore(s,f,ti,rounds,opp),nature=RDNature(f),team=RDTeam(s,f),auto=(f.personality?.autonomyDesire??50)/100,w=.4+.3*auto;
 const own=q.base+nature,camp=q.base+team.v,score=w*own+(1-w)*camp,fit=(f.condition?.conditioning??60)>=35;
 const agreed=RDAgreed(s,f,ti.level);
 const known=q.n>=q.need*1.8||RDLongest(s,f)>=rounds-2&&q.n>=8;
 let band=agreed?'yes':!fit?'notyet':known||score>=50?'yes':score>=40?'price':score>=22?'notyet':'never';
 const keen=score>=62&&q.n<q.need*1.2;let more=0;
 if(band==='notyet'||band==='never'){while(more<24){more++;const z=RDScore(s,f,ti,rounds,opp,more,Math.min(10,RDUsual(q.n+more)));const sc=w*(z.base+nature)+(1-w)*(z.base+team.v);if(sc>=50||z.n>=z.need*1.8)break;}}
 const v={ti,band,score,own,camp,n:q.n,need:q.need,longest:q.longest,gap:q.gap,fit,known,keen,agreed,nature,team,more,premium:band==='price'?Math.round((50-score)*2.5+5):0,rounds,elite:!!f.amateur?.elite};
 v.lines=RDLines(s,f,v,opp);c.m.set(key,v);return v;}
function RDSay(id,list){return list[Math.floor(PDHash('say:'+id)*list.length)%list.length];}
function RDFights(n){return n===1?'one fight':n+' fights';}
function RDLines(s,f,v,opp){
 const p=RDPro(f),name=f.lastName,tr=v.team.trainer,tn=tr?fn(s,tr.id):null,out=[],belt=v.ti.name,D=v.rounds,want=v.own>=50,campWant=v.camp>=50;
 const past=v.n===0?`${name} has not boxed as a professional yet`:`${name} has had ${RDFights(v.n)}${!f.record.preStartSummary&&v.longest?`, and the furthest ${p.he} has been is ${v.longest} rounds`:''}`;
 if(v.agreed&&!v.known)return [`${name} has thought about it and wants it. ${D} rounds for the ${belt} is fine.`];
 if(v.band==='yes'){
  if(v.known)out.push(`${name} is ready for ${D} rounds.`);
  else if(v.keen)out.push(RDSay(f.id,[`${name} has been asking for this. “Why wait? Give me the title fight now.”`,`${name} wants it now. “I did not turn over to box ${RDUsual(v.n)}-rounders.”`,`${name} said yes before you finished the sentence.`]));
  else out.push(`${name}’s team are happy to go ${D} rounds for the ${belt}.`);
  if(!v.known&&v.elite)out.push(`${v.n<=6?'It is early, but ':''}${name} was an elite amateur and has seen every style there is.`);
  if(!v.known&&!campWant&&tn)out.push(`${tn} thinks it is too soon, but ${name} makes ${p.his} own decisions.`);
  else if(!v.known&&!want)out.push(`${name} is less sure than ${tn??'the team'}, but trusts the corner.`);
  return out;}
 if(v.band==='price'){
  out.push(`${name}’s team will take ${D} rounds for the ${belt}, but it is sooner than they planned. They want about ${v.premium}% more for the risk.`);
  out.push(`${past}.`);if(want&&!campWant&&tn)out.push(`${name} wants it. ${tn} needs persuading.`);else if(!want&&campWant&&tn)out.push(`${tn} fancies it more than ${name} does.`);
  return out;}
 if(!v.fit)return [`${name}’s team say no to ${D} rounds. ${p.He} is in no condition to box that far.`,`Get ${p.him} fit first, then ask again.`];
 out.push(v.band==='never'?`${name}’s team will not hear of ${D} rounds for the ${belt}.`:`${name}’s team say not yet to ${D} rounds for the ${belt}.`);
 out.push(`${past}.`);
 if(want&&tn)out.push(`${name} would take it tomorrow. ${tn} will not: ${RDSay(tr.id,['“You only get one chance to do this properly.”','“I have seen good kids ruined by a title fight a year early.”','“When I say so. Not before.”'])}`);
 else if(campWant&&tn)out.push(`${tn} would let ${p.him} go for it, but ${name} does not feel ready.`);
 else out.push(RDSay(f.id,v.band==='never'?['“We are building a career here, not cashing one in.”',`“Ask us when ${p.he} has been ten rounds a few times.”`,'“Belts will come. There is no rush, and you should know that.”']:['“Give us a couple of ten-rounders first.”','“Right fight, wrong time.”',`“Close. But ${p.he} needs the rounds.”`]));
 if(opp&&v.gap>=5)out.push(`${opp.lastName} is a hard fight on top of the distance.`);
 out.push(`What would change it: ${v.more>=24?'a different corner, or a lot more fights':`about ${v.more===1?'one more fight':v.more+' more fights'}, including one over ${v.n+v.more>=14?10:v.n+v.more>=8?'8 or 10':8} rounds`}. The title is always ${D} rounds, so it cannot be made shorter.`);
 return out;}
function RDAnswer(s,n,b,offer,result){
 const fid=n.subject.fighterId,f=s.tables.fighters[fid],opp=b.fighterAId===fid?b.fighterBId:b.fighterAId,v=RDView(s,f,b.titleIds,Number(offer.terms.scheduledRounds),opp);if(!v)return null;
 if(v.band==='yes')return v.known?result:{...result,response:{...result.response,reasons:[...v.lines,...(result.response.reasons??[])]}};
 if(v.band==='price'){
  const m=FPMarket(s,fid,opp,b.eventId,v.rounds),off=offer.terms.purse;if(!m||!off||off.currency!==m.currency)return result;
  const ask=Math.round(m.amount*(1+v.premium/100)/5000)*5000;
  if(off.amount>=ask)return {...result,response:{...result.response,reasons:[`${f.lastName}’s team think it is early, but the money is right.`,...(result.response.reasons??[])]}};
  const cur=result.counterTerms?.purse?.amount??0,terms={...(result.counterTerms??offer.terms),purse:{amount:Math.max(ask,cur),currency:off.currency}};
  return {...result,acceptedKeys:(result.acceptedKeys??[]).filter(k=>k!=='purse'),counterTerms:terms,response:{kind:'counter',day:s.clock.day,reasons:[...v.lines,...(result.response.kind==='counter'?result.response.reasons:[])],openIssues:[...new Set(['purse',...(result.response.openIssues??[])])]}};}
 return {...result,insulting:false,counterTerms:undefined,response:{kind:'reject',day:s.clock.day,reasons:v.lines,openIssues:['scheduledRounds']}};}
// Ordinary fights: the bolder ones will go two rounds further than their record says.
function RDStretch(s,f){const n=Cs(f);return n>=3&&n<14&&(RDNature(f)*.5+RDTeam(s,f).v*.5+(f.amateur?.elite?12:0))>=9?2:0;}
function RDRoundsWhy(s,f,max,wanted){const n=Cs(f),p=RDPro(f),t=RDTeam(s,f).trainer;if((f.condition?.conditioning??60)<35)return `${f.lastName} is in no condition to go past ${max} rounds.`;return `${f.lastName}’s team will go ${max} rounds, not ${wanted}. ${n===0?p.He+' has not boxed as a professional yet':p.He+' has had '+RDFights(n)}${t?`, and ${fn(s,t.id)} wants to move ${p.him} up in steps`:', and they want to move up in steps'}.`;}

// ---- where the player sees the answer ----
function RDLastWord(s,n){if(!n)return null;const os=Object.values(s.tables.offers).filter(o=>o.negotiationId===n.id&&o.response).sort((a,b)=>(a.version??0)-(b.version??0)),o=os.at(-1);return o?{kind:o.response.kind,reasons:o.response.reasons??[],issues:o.response.openIssues??[],offer:o}:null;}
function RDShort(s,n){const w=RDLastWord(s,n);if(!w||n.status!=='rejected'||w.kind!=='reject')return '';return w.issues.includes('scheduledRounds')?`: too soon for ${w.offer.terms.scheduledRounds} rounds`:w.issues.includes('purse')?': not enough money':'';}
function RDWhy({negotiation,counters}){const s=Se();if(!s||!negotiation)return null;const n=s.tables.negotiations[negotiation.id]??negotiation,w=RDLastWord(s,n);if(!w||!w.reasons.length||!(n.status==='rejected'&&w.kind==='reject'||counters&&n.status==='open'&&w.kind==='counter'))return null;
 const no=w.kind==='reject';return l('div',{class:'rd-why'+(no?' no':''),'data-testid':'rd-why','data-fighter':n.subject.fighterId,children:[l('strong',{children:no?`Why ${oe(s,n.subject.fighterId)}’s team said no`:`What ${oe(s,n.subject.fighterId)}’s team said`}),l('ul',{children:w.reasons.slice(0,5).map((x,i)=>l('li',{children:x},i))})]});}
function RDTalks(s,boutId){const b=s.tables.bouts[boutId];if(!b)return [];return [b.fighterAId,b.fighterBId].map(fid=>Object.values(s.tables.negotiations).filter(n=>n.subject.kind==='bout'&&n.subject.boutId===boutId&&n.subject.fighterId===fid&&n.initiatorCompanyId===s.player.companyId).at(-1)).filter(Boolean);}
function RDBoutWhy({boutId}){const s=Se();if(!s||['completed','cancelled','no_contest'].includes(s.tables.bouts[boutId]?.status))return null;return l(V,{children:RDTalks(s,boutId).filter(n=>n.status==='rejected').map(n=>l(RDWhy,{negotiation:n},n.id))});}
// In the booking steps, before anything is sent.
function RDWizardNote({fighterId,opponentId,rounds,titleId}){const s=Se();if(!s||!titleId||!fighterId||!opponentId)return null;
 const rows=[fighterId,opponentId].map((id,i)=>{const f=s.tables.fighters[id],v=f&&RDView(s,f,[titleId],rounds,i?fighterId:opponentId);return v&&{f,v};}).filter(Boolean);if(!rows.length)return null;
 const no=rows.some(r=>['never','notyet'].includes(r.v.band)),price=rows.some(r=>r.v.band==='price');
 return l('div',{class:'rd-note '+(no?'bad':price?'warn':'ok'),'data-testid':'rd-note','data-band':no?'no':price?'price':'yes',children:[l('span',{class:'ci-kicker',children:`WILL THEY GO ${rounds} ROUNDS?`}),
  ...rows.map(({f,v})=>l('div',{class:'rd-row','data-band':v.band,'data-fighter':f.id,children:[l('strong',{children:[f.lastName,l('em',{children:{yes:v.keen?'Wants it now':'Yes',price:'Yes, at a price',notyet:'Not yet',never:'No'}[v.band]})]}),...v.lines.map((x,i)=>l('p',{class:'small',children:x},i))]},f.id)),
  no&&l('p',{class:'small muted',children:'If you make it anyway they will turn it down, and you will be holding a hall for a fight that is not on. Box them without the title first, or pick a fighter who is ready.'})]});}

// ---- 2. stamina on fight night ----
function RDRest(e,c,rec){
 const side=c.side==='A'?0:1;
 if(!c.rdWind&&e.round>=5&&e.scheduled-e.round>=1&&c.energy<58&&c.hurt<.3){const h=c.p?.hidden?.heart??55,q=(h+(c.d.endurance??55)+(c.d.recovery??55))/300;
  if(e.rng.chance(.028*q*q)){const cap=c.d.pool-c.bodyDamage*.25-c.headDamage*.1,up=Math.max(0,Math.min(cap-c.energy,9+e.rng.float()*4));if(up>=4){c.energy+=up;c.momentum=Math.min(1,c.momentum+.15);c.rdWind=e.round;c.rdSay=true;rec.wind=(rec.wind??'')+c.side;}}}
 (rec.rest??=[0,0])[side]=Math.round(Math.max(0,Math.min(100,c.energy)));}
function RDOpen(e){for(const c of [e.A,e.B])if(c.rdSay){c.rdSay=false;Ke(e,'second_wind',c.side,{},2);}}
// What a fighter starts round r with: the bell, plus what came back on the stool.
function RDStart(trace,r,side){const cur=trace.rounds[r-1],before=trace.rounds[r-2];if(before?.rest)return before.rest[side];const first=cur?.events?.find(x=>x.s);return first?first.s[side][0]:before?.[side?'statsB':'statsA']?.energy;}
function RDLiveEnergy(trace,time,side){const r=trace.rounds[time.round-1];let v=RDStart(trace,time.round,side);for(const ev of r?.events??[]){if(ev.t>time.t)break;if(!ev.s)continue;const x=ev.s[side][0];if(v===undefined||x<v||x-v>=3)v=x;}return v;}
function RDGain(trace,done,side){if(!done||done>=trace.rounds.length)return null;const bell=trace.rounds[done-1]?.[side?'statsB':'statsA']?.energy,next=RDStart(trace,done+1,side);if(bell===undefined||next===undefined||next<=bell)return null;return {to:next,up:next-bell,wind:(trace.rounds[done-1].wind??'').includes(side?'B':'A')};}
function RDWindNow(trace,round,side){return round>1&&(trace.rounds[round-2]?.wind??'').includes(side?'B':'A');}
