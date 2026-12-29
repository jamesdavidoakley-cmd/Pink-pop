// Make the fight (0.2.2). One decision, then the office runs the paperwork through the real commands:
// show created (or reused), a hall sized for the fighters held, the proposal sent. Negotiation stays yours, exactly as
// before: every counter-offer comes to you in the normal negotiation screen. Once both camps have agreed the same terms
// the office signs both contracts, pays the deposit, announces the show, fills the undercard and confirms the card.
// A step the engine refuses pauses the plan with the reason on your desk. Replies that take days are picked up daily.
function QFData(e){return e?.quickFight;}
function QFOwn(s,fid){const f=s.tables.fighters[fid];return !!f&&f.promoterCompanyId===s.player.companyId;}
function QFOpenShows(s){return Object.values(s.tables.events).filter(e=>SFOwnShow(s,e)&&e.day>s.clock.day+7&&!['cancelled','completed','in_progress','confirmed'].includes(e.status)).sort((a,b)=>a.day-b.day);}
function QFDefaultRounds(s,fid){const f=s.tables.fighters[fid];if(!f)return 6;const n=f.record.wins+f.record.losses+f.record.draws,allowed=FPRounds(s,fid);let r=n>=25?10:n>=12?8:n>=5?6:4;if(f.sex==='F')r=Math.min(r,8);while(r>3&&!allowed.includes(r))r--;return r;}
function QFRoundMoney(m,factor){return m?{amount:Math.round(m.amount*factor/1000)*1000,currency:m.currency}:undefined;}
// Halls in a city for a date, ordered: big enough for the expected crowd and for the fighters' idea of themselves, cheapest first.
function QFPickVenue(s,cityId,day,base,minCap,cash){
 const rows=[];for(const v of Object.values(s.tables.venues)){if(v.cityId!==cityId||v.blockedDays?.includes(day))continue;for(const id of v.configurationIds){const c=s.tables.venueConfigurations[id];if(!c||c.minLeadDays>day-s.clock.day)continue;rows.push({id:c.id,venue:v.name,name:c.name,cap:c.sellableCapacity,fee:Jt(s,c.hireFee)});}}
 const order=need=>{const target=Math.max(base*.9,need*.85),top=Math.max(base*2.5,400,need*2.5);const fit=rows.filter(r=>r.cap>=target&&r.cap<=top).sort((a,b)=>a.fee-b.fee||a.cap-b.cap),small=rows.filter(r=>r.cap<target).sort((a,b)=>b.cap-a.cap||a.fee-b.fee),big=rows.filter(r=>r.cap>top).sort((a,b)=>a.fee-b.fee);return [...fit,...small,...big];};
 let list=order(minCap),compromise=false;
 if(minCap>0&&list[0]&&cash!==undefined&&list[0].fee>cash*.3){const plain=order(0);if(plain[0]&&plain[0].id!==list[0].id){list=plain;compromise=true;}}
 return {list,base,minCap,compromise};
}
// What your last shows in this city tell the office: how many came, and whether people were turned away.
function QFCrowd(s,cityId){
 const list=Object.values(s.tables.events).filter(e=>e.promoterCompanyId===s.player.companyId&&e.cityId===cityId&&e.status==='completed'&&s.clock.day-e.day<400&&e.sales?.attendance>0).sort((a,b)=>b.day-a.day).slice(0,3);if(!list.length)return {base:300,full:false};
 let n=0,full=0;for(const e of list){const cap=s.tables.venueConfigurations[e.venueConfigurationId]?.sellableCapacity??0;n+=e.sales.attendance;if(cap&&e.sales.attendance>=cap*.95)full++;}
 const avg=n/list.length,out=full*2>=list.length;return {base:Math.max(300,Math.round(avg*(out?1.35:.85))),full:out};}
// What a full hall takes at the usual prices, in your money.
function QFFull(s,configId){const cf=s.tables.venueConfigurations[configId];if(!cf)return 0;try{return cu(cf).reduce((n,b)=>n+b.capacity*pe(s,s.player.companyId,b.price),0);}catch(e){return 0;}}
// What the supporting bouts on your recent shows cost.
function QFSupport(s){const cid=s.player.companyId,list=Object.values(s.tables.events).filter(e=>e.promoterCompanyId===cid&&e.status==='completed'&&s.clock.day-e.day<400&&(e.boutIds?.length??0)>2).sort((a,b)=>b.day-a.day).slice(0,3);if(!list.length)return 0;let n=0;for(const e of list){const p=e.boutIds.map(i=>s.tables.bouts[i]).filter(b=>b?.purseA&&b.purseB).map(b=>pe(s,cid,b.purseA)+pe(s,cid,b.purseB)).sort((a,b)=>b-a);n+=p.slice(1).reduce((x,y)=>x+y,0);}return n/list.length*1.1;}
// Every hall that can be had in a city on a date, biggest first.
function QFHalls(s,cityId,day){return QFPickVenue(s,cityId,day,300,0).list.slice().sort((a,b)=>b.cap-a.cap||a.fee-b.fee);}
// What the place means to each fighter: his town, his country, or the road.
function QFPlace(s,f,cityId){const city=s.tables.cities[cityId];if(!f||!city)return 'away';return f.hometownCityId===cityId||f.residenceCityId===cityId?'town':(f.nationalityCountryIds??[]).includes(city.countryId)?'country':'away';}
function QFPlaceLines(s,fid,oid,cityId){const city=s.tables.cities[cityId],co=s.tables.companies[s.player.companyId],home=s.tables.cities[co.homeCityId],lines=[];if(!city)return lines;const cn=s.tables.countries[city.countryId]?.name??'';
 for(const id of [fid,oid]){const f=s.tables.fighters[id];if(!f)continue;const p=QFPlace(s,f,cityId),from=s.tables.cities[f.hometownCityId]?.name;lines.push(p==='town'?`${f.lastName} is at home in ${city.name}. ${f.sex==='F'?'Her':'His'} own people buy the tickets.`:p==='country'?`${f.lastName} boxes in ${f.sex==='F'?'her':'his'} own country, though not ${f.sex==='F'?'her':'his'} own town${from?' ('+from+')':''}.`:`${f.lastName} is the visitor${from?', a long way from '+from:''}. Expect ${f.sex==='F'?'her':'his'} camp to price the travel and the crowd in.`);}
 for(const id of [fid,oid]){try{const x=ADPlaceLine(s,s.tables.fighters[id],cityId);if(x)lines.push(x);}catch(e){}}
 if(cityId!==co.homeCityId)lines.push(city.countryId===home?.countryId?`${city.name} is not your town. You are less known to the local trade than in ${home?.name??'your own city'}.`:`${cn} is abroad for your office: licences, visas and travel take longer, and you are a visiting promoter there.`);
 return lines;}
function QFStageNeed(s,fid,oid,cityId){let n=0;try{n=Math.max(HBStageNeed(s,s.tables.fighters[fid],cityId),oid?HBStageNeed(s,s.tables.fighters[oid],cityId):0);}catch(e){}return n;}
// Suggested hall and opening offers for this pairing, with the camps' human demands priced in.
function QFSuggest(s,fid,oid,rounds,day,eventId,cityPick,hallPick){
 const e=eventId?s.tables.events[eventId]:null,c=s.tables.companies[s.player.companyId],cityId=e?.cityId??(cityPick&&s.tables.cities[cityPick]?cityPick:c.homeCityId),cash=at(s,c.id);
 let base=300;if(e){try{base=Math.max(150,Xp(s,e.id).base);}catch(err){}}
 const crowd=QFCrowd(s,cityId);base=Math.max(base,crowd.base);
 const need=QFStageNeed(s,fid,oid,cityId);let venue=null,held=false,compromise=false;
 if(e?.venueBookingId){const cf=s.tables.venueConfigurations[e.venueConfigurationId],bk=s.tables.bookings[e.venueBookingId],v=s.tables.venues[bk?.venueId];if(cf){venue={id:cf.id,venue:v?.name??'Venue',name:cf.name,cap:cf.sellableCapacity,fee:Jt(s,bk?.hireFee??cf.hireFee)};held=true;}}
 let chosen=false;if(!venue){const pick=QFPickVenue(s,cityId,e?.day??day,base,need,cash),mine=hallPick?pick.list.find(v=>v.id===hallPick):null;venue=mine??pick.list[0]??null;chosen=!!mine;compromise=mine?false:pick.compromise;}
 const boutWeightKg=s.tables.divisions[s.tables.fighters[fid]?.condition?.weight?.campaignDivisionId]?.limitKg;
 const ctx=id=>({event:e,cityId,day:e?.day??day,opponentId:id===fid?oid:fid,cap:venue?.cap,boutWeightKg});
 let hA={mult:1,lines:[]},hB={mult:1,lines:[]};try{hA=HBDemands(s,s.tables.fighters[fid],ctx(fid));hB=HBDemands(s,s.tables.fighters[oid],ctx(oid));}catch(err){}
 const mA=FPMarket(s,fid,oid,eventId,rounds),mB=FPMarket(s,oid,fid,eventId,rounds);
 return {venue,held,chosen,need,compromise,cityId,soldOut:crowd.full,marketA:mA,marketB:mB,multA:hA.mult,multB:hB.mult,purseA:QFRoundMoney(mA,1.1*Math.max(.9,Math.min(1.6,hA.mult))),purseB:QFRoundMoney(mB,1.1*Math.max(.9,Math.min(1.6,hB.mult)))};
}
// Shows that eat into this one's crowd. The same night in the same city costs about 40% each; every show there in the three months
// before costs about 8%, up to 30%. These are the engine's own figures, said before you book.
function QFClash(s,cityId,day,eventId){const own=e=>e.promoterCompanyId===s.player.companyId,on=e=>['completed','confirmed','announced','in_progress'].includes(e.status)||own(e)&&['planning','provisional'].includes(e.status),L=Object.values(s.tables.events).filter(e=>e.id!==eventId&&e.cityId===cityId&&on(e)&&e.day<=day&&e.day>=day-90),same=L.filter(e=>e.day===day).sort((a,b)=>own(b)-own(a)),before=L.length-same.length;
 return same.length||before>=3?{same:same[0]??null,own:!!same[0]&&own(same[0]),sameCut:Math.round(100*(1-Math.pow(.6,Math.min(2,same.length)))),before,beforeCut:Math.round(100*(1-Math.max(.7,Math.pow(.92,before))))}:null;}
function QFClashText(s,c,cityId){const city=s.tables.cities[cityId]?.name??'this city',out=[];
 if(c.same)out.push(`${c.own?'You already have':'There is already'} ${c.own?c.same.name:'another show'} in ${city} that night. Expect about ${c.sameCut}% fewer through the door. ${c.own?'Add this fight to that show, or move it.':'Move the date or the city.'}`);
 if(c.before>=3)out.push(`${city} will have had ${c.before} shows in the three months before this one, so people are spent up: about ${c.beforeCut}% fewer. Leave a gap or try another city.`);
 return out.join(' ');}
// Will the gate cover it? Said before you commit, not after.
function QFPays(est){const m=n=>U({amount:Math.round(n/10000)*10000,currency:est.currency});
 if(est.total>est.full)return `The gate cannot pay for this. A full hall takes about ${m(est.full)} and the show costs about ${m(est.total)}. You need about ${m(est.total-est.full)} from TV or sponsors, a bigger hall, or smaller purses.`;
 const pct=Math.max(1,Math.round(est.total/est.full*100));return `A full hall takes about ${m(est.full)}. You need roughly ${pct}% of the seats sold to break even${pct>80?', which leaves little room':''}.`;}
function QFTitleMoney(m){return m?{amount:Math.round(m.amount*1.25/100)*100,currency:m.currency}:m;}
function QFEstimate(s,fid,oid,rounds,day,eventId,purseA,purseB,titleId,cityPick,hallPick){
 const c=s.tables.companies[s.player.companyId],cur=Vs(s,c.id),conv=m=>m?pe(s,c.id,m):0,sg=QFSuggest(s,fid,oid,rounds,day,eventId,cityPick,hallPick),title=titleId?s.tables.titles[titleId]:null,feePct=title?(s.tables.bodies[title.bodyId]?.sanctionFeePercent??0):0;
 if(title){sg.purseA=QFTitleMoney(sg.purseA);sg.purseB=QFTitleMoney(sg.purseB);}
 const pa=purseA??sg.purseA,pb=purseB??sg.purseB,purses=Math.round(conv(pa)+conv(pb)),venue=sg.venue?.fee??0;
 const support=QFSupport(s),undercard=Math.round(support||Math.max(_l(14000*(s.era?.purseScale??1),cur),purses*.12)),full=sg.venue?QFFull(s,sg.venue.id):0,production=conv(s.tables.venueConfigurations[sg.venue?.id]?.productionCost),officials=Math.round(purses*.08+venue*.15+purses*feePct/100),total=Math.round(purses+venue+undercard+officials+production),cash=at(s,c.id);
 return {...sg,currency:cur,purses,offerA:pa,offerB:pb,venueFee:venue,venueName:sg.venue?`${sg.venue.venue} · ${sg.venue.name} (${sg.venue.cap.toLocaleString()} seats)`:'',undercard,officials:officials+production,full,total,cash,affordable:total<=cash};
}
function QFErrors(s,c){
 const errors=td(s);if(errors.length)return errors;const f=s.tables.fighters[c.fighterId],o=s.tables.fighters[c.opponentId];
 if(!QFOwn(s,c.fighterId))return [SFError('Choose a fighter in your stable.')];if(!o||o.id===f.id)return [SFError('Choose an opponent.')];
 if(f.status!=='active')return [SFError(`${oe(s,f.id)} cannot box at present (${f.status}).`)];
 if(!c.eventId){if(!(c.day>s.clock.day+20))return [SFError('Pick a date at least three weeks away so a venue can be held.')];if(c.day>s.clock.day+365)return [SFError('Pick a date within the next year.')];}
 else if(!QFOpenShows(s).some(e=>e.id===c.eventId))return [SFError('That show is not open for new fights.')];
 if(!FPRounds(s,f.id,c.titleId?[c.titleId]:undefined).includes(c.rounds))return [SFError(c.titleId?'A title fight is boxed over the distance its rules set.':'Choose a legal number of rounds.')];
 if(c.titleId){const stake=BTStakes(s,f.id,o.id,f.condition.weight.campaignDivisionId,c.eventId?s.tables.events[c.eventId]?.day:c.day).find(x=>x.title.id===c.titleId);if(!stake)return [SFError('That title cannot be at stake in this fight.')];if(!stake.ok)return [SFError(stake.why)];}
 if(c.cityId&&!s.tables.cities[c.cityId])return [SFError('Choose a city for the show.')];
 if(c.venueConfigurationId){const ev=c.eventId?s.tables.events[c.eventId]:null;if(ev?.venueBookingId)return [SFError('That show already has its hall.')];const city=ev?.cityId??c.cityId??s.tables.companies[s.player.companyId].homeCityId;if(!QFHalls(s,city,ev?ev.day:c.day).some(v=>v.id===c.venueConfigurationId))return [SFError('That hall cannot be had on that date. Pick another hall or another date.')];}
 // Check the pairing against the real date before anything is created, so a refusal never leaves an empty show behind.
 try{const ev=c.eventId?s.tables.events[c.eventId]:null,day=ev?ev.day:c.day,host=s.tables.cities[ev?.cityId??c.cityId??s.tables.companies[s.player.companyId].homeCityId]?.countryId,div=f.condition.weight.campaignDivisionId;
  for(const x of [f,o]){const el=Ns(s,x.id,day,div,{hostCountryId:host},'fighter');if(el.length)return el.map(y=>SFError(y.message));const bl=fi(s,x.id,day);if(bl.length)return [SFError(`${oe(s,x.id)} is not free for ${Q(day,'short')}: ${bl.join(' ')}`)];}}catch(err){}
 {const w=TYSulk(s,[f.id,o.id]);if(w)return [SFError(w)];}
 {const w=CQBlock(s,f,o,c);if(w)return [SFError(w)];}
 if(typeof MGBlock==='function'&&!c.overrule){const veto=MGBlock(s,f,o,c);if(veto)return [SFError(veto.text+' Tick “Overrule the manager” to make it anyway.')];}
 const est=QFEstimate(s,f.id,o.id,c.rounds,c.day,c.eventId,c.purseA,c.purseB,c.titleId,c.cityId,c.venueConfigurationId);if(!est.affordable&&!c.ignoreCash)return [SFError(`Estimated cost ${U({amount:Math.round(est.total/100)*100,currency:est.currency})} exceeds bank cash ${U({amount:est.cash,currency:est.currency})}. Pick a cheaper opponent or hall, lower your offers, or raise money first.`)];
 return [];
}
function QFLog(e,day,text){const p=e.quickFight;if(p.log.at(-1)?.text===text)return;p.log.push({day,text});if(p.log.length>40)p.log.shift();}
function QFPause(ctx,e,reason){const s=ctx.state,p=e.quickFight;if(!p)return;if(p.status==='paused'&&p.reason===reason)return;p.status='paused';p.reason=reason;p.updatedDay=s.clock.day;QFLog(e,s.clock.day,'Paused: '+reason);
 ut(s,{category:'event',priority:'high',title:`${e.name}: the fight plan needs you`,body:[reason,'Open the show to fix it; the plan resumes when you press Resume there, or finish the steps by hand.'],refs:{eventId:e.id},actions:[{key:'event',label:'Open the show',route:`/event/${e.id}`}]});}
function QFRun(ctx,e,cmd,label){const errs=rA(ctx,cmd);if(errs.length){QFPause(ctx,e,(label?label+': ':'')+errs.map(x=>x.message).join(' '));return false;}QFLog(e,ctx.state.clock.day,label??cmd.type);return true;}
function QFStep(ctx,e){
 const s=ctx.state,p=e.quickFight;if(!p||!['running','waiting'].includes(p.status))return;
 if(!SFOwnShow(s,e)||['cancelled','completed','in_progress'].includes(e.status)){p.status='done';p.reason='Show closed.';return;}
 const b=s.tables.bouts[p.boutId];if(!b||['cancelled','no_contest'].includes(b.status)){p.status='waiting';p.declined=p.opponentId;p.pending=undefined;p.reason='The main event is off. Choose another opponent.';QFLog(e,s.clock.day,p.reason);return;}
 const cur=Vs(s,s.player.companyId);
 // 1. Negotiation is the promoter's job. The office only watches for both camps holding the same agreed terms.
 if(!(b.agreementA&&b.agreementB)){
  const talks=Object.values(s.tables.negotiations).filter(n=>n.subject.kind==='bout'&&n.subject.boutId===b.id&&n.initiatorCompanyId===s.player.companyId);
  p.pending=undefined;p.declined=undefined;let waitingOn=null,closed=null;
  for(const n of talks){
   if(n.status==='executed'||n.status==='agreed')continue;
   if(n.status!=='open'){closed=closed??n;continue;}
   const offer=s.tables.offers[n.currentOfferId],mine=n.parties.findIndex(x=>x.kind==='company'&&x.id===s.player.companyId),theirs=offer&&offer.byPartyIndex!==mine&&!offer.response;
   if(theirs){if(!p.pending)p.pending={negotiationId:n.id,fighterId:n.subject.fighterId,purse:offer.terms?.purse?pe(s,s.player.companyId,offer.terms.purse):0,rounds:Number(offer.terms?.scheduledRounds??b.scheduledRounds)};}
   else waitingOn=waitingOn??n;
  }
  if(closed){p.status='waiting';p.declined=closed.subject.fighterId;p.reason=closed.status==='withdrawn'?`You withdrew the offer to ${oe(s,closed.subject.fighterId)}. Choose another opponent.`:`${oe(s,closed.subject.fighterId)}’s team said no. Choose another opponent, or revise the proposal on the show page.`;QFLog(e,s.clock.day,p.reason);return;}
  if(p.pending){p.status='waiting';p.reason=`${oe(s,p.pending.fighterId)}’s team have countered: ${U({amount:p.pending.purse,currency:cur})} over ${p.pending.rounds} rounds. Your decision.`;QFLog(e,s.clock.day,p.reason);return;}
  if(waitingOn){p.status='waiting';p.reason=`Waiting for ${oe(s,waitingOn.subject.fighterId)}’s team to reply.`;return;}
  // Both camps hold the same agreed terms: sign both together.
  const live=talks.filter(n=>n.status==='agreed');
  for(const n of live){if(!QFRun(ctx,e,{type:'ExecuteContract',negotiationId:n.id},`Signed ${oe(s,n.subject.fighterId)}`))return;}
  const fresh=s.tables.bouts[p.boutId];if(!(fresh.agreementA&&fresh.agreementB)){p.status='waiting';p.reason='Waiting for both camps to agree the same terms.';return;}
 }
 p.status='running';p.pending=undefined;p.declined=undefined;
 // 2. Venue: confirm the hold, pay the deposit.
 const booking=s.tables.bookings[e.venueBookingId];
 if(!booking){QFPause(ctx,e,'No venue is held for this show. Choose a venue on the show page.');return;}
 if(['hold','offer'].includes(booking.status)&&!QFRun(ctx,e,{type:'ConfirmBooking',bookingId:booking.id},'Venue booking confirmed'))return;
 const b2=s.tables.bookings[e.venueBookingId];if(b2?.depositObligationId){const ob=s.tables.obligations[b2.depositObligationId];if(ob&&['pending','due','overdue'].includes(ob.status)&&!QFRun(ctx,e,{type:'PayObligation',obligationId:ob.id},'Deposit paid'))return;}
 // 3. Announce, fill the undercard, confirm.
 if(e.announcedDay===undefined&&C_(s,e.id).length===0&&!QFRun(ctx,e,{type:'AnnounceEvent',eventId:e.id},'Show announced'))return;
 if(!s.meta.setup.autoUndercard){const others=SFActiveBouts(s,e).filter(x=>x.id!==b.id);if(others.length<3){const errs=rA(ctx,{type:'FillUndercard',eventId:e.id});if(errs.length)QFLog(e,s.clock.day,'Undercard: '+errs.map(x=>x.message).join(' '));else QFLog(e,s.clock.day,'Undercard filled with local bouts at market purses');}}
 const ready=Af(s,e.id);
 if(ready.length){const msg=ready.map(x=>x.message).join(' ');if(/already confirmed/.test(msg)){p.status='done';}else{p.status='waiting';p.reason='Waiting to confirm the card: '+msg;QFLog(e,s.clock.day,p.reason);if(e.day-s.clock.day<=10)QFPause(ctx,e,p.reason);}return;}
 if(!QFRun(ctx,e,{type:'CommitEvent',eventId:e.id},s.meta.setup.autoUndercard?'Undercard filled and card confirmed':'Card confirmed'))return;
 p.status='done';p.reason='Signed, sealed and on sale.';p.updatedDay=s.clock.day;
 const bouts=SFActiveBouts(s,e),v=s.tables.venues[s.tables.bookings[e.venueBookingId]?.venueId];
 ut(s,{category:'event',priority:'normal',title:`Fight made: ${oe(s,b.fighterAId)} v ${oe(s,b.fighterBId)}`,body:[`${e.name}, ${Q(e.day,'long')} at ${v?.name??'the venue'}. Both contracts signed, deposit paid, show announced, ${bouts.length} bout${bouts.length===1?'':'s'} on the card, tickets on sale.`,'Camp has started. Your desk will show anything that needs a decision between now and fight night.'],refs:{eventId:e.id},actions:[{key:'event',label:'Open the show',route:`/event/${e.id}`}]});
 ctx.note?.(`Fight made: ${e.name} is signed, sealed and on sale.`);
}
// Called by the engine after you accept terms, or after a camp answers your offer at once.
function QFAfterAgreement(ctx,n){try{if(!n||n.subject?.kind!=='bout'||!n.subject.boutId)return;const s=ctx.state;for(const e of Object.values(s.tables.events)){const p=e.quickFight;if(p&&p.boutId===n.subject.boutId&&['waiting','running'].includes(p.status)){QFStep(ctx,e);return;}}}catch(err){}}
function QFDaily(ctx){const s=ctx.state;for(const e of Object.values(s.tables.events)){const p=e.quickFight;if(p&&['running','waiting'].includes(p.status)&&SFOwnShow(s,e))QFStep(ctx,e);}}
function QFRegister(){
 ke('QuickFight',{validate:QFErrors,apply(ctx,c){
  const s=ctx.state,co=s.tables.companies[s.player.companyId],f=s.tables.fighters[c.fighterId],o=s.tables.fighters[c.opponentId];
  if(c.overrule&&typeof MGOverruled==='function')MGOverruled(ctx,f,o,c);
  let e=c.eventId?s.tables.events[c.eventId]:null;
  if(!e){const name=c.name||SFDefaultEventName(s);const errs=rA(ctx,{type:'CreateEvent',name,day:c.day,cityId:c.cityId??co.homeCityId});if(errs.length)throw new $e(errs[0].code??'quick_fight',errs.map(x=>x.message).join(' '),'make the fight');
   e=Object.values(s.tables.events).filter(x=>SFOwnShow(s,x)&&x.name===name&&x.day===c.day).sort((a,b)=>(b.id>a.id?1:-1))[0];if(!e)throw new $e('quick_fight','The show could not be created.','make the fight');}
  // Replacing a main event that fell through: clear the unsigned bout first.
  const old=e.quickFight?.boutId?s.tables.bouts[e.quickFight.boutId]:null;
  if(old&&!(old.agreementA||old.agreementB)&&!['cancelled','completed','no_contest'].includes(old.status))rA(ctx,{type:'CancelBout',boutId:old.id,reason:'Replaced with a different opponent'});
  const prior=e.quickFight?.log??[];
  e.quickFight={version:2,status:'running',fighterId:f.id,opponentId:o.id,boutId:undefined,log:prior.slice(-12),startedDay:s.clock.day,rematchClause:c.rematchClause?{for:f.id}:undefined};
  QFLog(e,s.clock.day,c.eventId?'Using your show '+e.name:'Show created: '+e.name+' on '+Q(e.day,'short'));
  if(!e.venueBookingId){let base=300;try{base=Math.max(150,Xp(s,e.id).base);}catch(err){}base=Math.max(base,QFCrowd(s,e.cityId).base);
   const need=QFStageNeed(s,f.id,o.id,e.cityId),pick=QFPickVenue(s,e.cityId,e.day,base,need,at(s,co.id)),mine=c.venueConfigurationId?pick.list.find(v=>v.id===c.venueConfigurationId):null,order=mine?[mine,...pick.list.filter(v=>v!==mine)]:pick.list;let held=false;
   for(const v of order){const errs=rA(ctx,{type:'ReserveVenue',venueConfigurationId:v.id,day:e.day,eventId:e.id});if(!errs.length){held=true;QFLog(e,s.clock.day,`Venue held: ${v.venue}, ${v.name} (${v.cap.toLocaleString()} seats, ${U({amount:v.fee,currency:Vs(s,co.id)})})`+(mine&&v===mine?'; your choice of hall':mine?'; the hall you wanted could not be held, so the office took the next best':need&&v.cap>=need*.85?`; sized for a fighter who expects ${need.toLocaleString()}+`:need&&pick.compromise?`; smaller than the ${need.toLocaleString()} one camp expects, because the bigger hall is beyond the budget`:''));break;}}
   if(!held){QFPause(ctx,e,'No venue in '+(s.tables.cities[e.cityId]?.name??'the city')+' could be held for that date. Try another date or choose a venue by hand.');return;}}
  const rounds=c.rounds,sg=QFSuggest(s,f.id,o.id,rounds,e.day,e.id),purseA=c.purseA??(c.titleId?QFTitleMoney(sg.purseA):sg.purseA),purseB=c.purseB??(c.titleId?QFTitleMoney(sg.purseB):sg.purseB);
  const hasHeadline=SFActiveBouts(s,e).some(x=>x.position==='headline'&&x.id!==old?.id),position=c.position??(hasHeadline?'chief_support':'headline');
  const errs=rA(ctx,{type:'ProposeBout',eventId:e.id,fighterAId:f.id,fighterBId:o.id,divisionId:f.condition.weight.campaignDivisionId,scheduledRounds:rounds,position,purseA,purseB,proposalExpenses:'both',titleIds:c.titleId?[c.titleId]:undefined});
  if(errs.length){QFPause(ctx,e,'Proposal refused: '+errs.map(x=>x.message).join(' '));return;}
  const bout=Object.values(s.tables.bouts).filter(x=>x.eventId===e.id&&!['cancelled','no_contest'].includes(x.status)&&[x.fighterAId,x.fighterBId].includes(f.id)&&[x.fighterAId,x.fighterBId].includes(o.id)).sort((a,b)=>(b.id>a.id?1:-1))[0];
  if(!bout){QFPause(ctx,e,'The proposal did not create a bout.');return;}
  e.quickFight.boutId=bout.id;QFLog(e,s.clock.day,`Proposal sent: ${rounds} rounds, ${U(purseA)} / ${U(purseB)}`);
  if(c.titleId){const t=s.tables.titles[c.titleId],body=s.tables.bodies[t.bodyId];const se=rA(ctx,{type:'RequestSanction',boutId:bout.id,bodyId:body.id});QFLog(e,s.clock.day,se.length?`${body.shortName} could not be asked to sanction it: ${se.map(x=>x.message).join(' ')}`:`${body.shortName} asked to sanction it for the ${BTName(s,t)}; their committee rules within three days`);}
  ctx.created.eventId=e.id;ctx.created.boutId=bout.id;
  QFStep(ctx,e);
 }});
 ke('ResumeQuickFight',{validate(s,c){const e=s.tables.events[c.eventId];return e?.quickFight&&SFOwnShow(s,e)?[]:[SFError('No fight plan on this show.')];},apply(ctx,c){const e=ctx.state.tables.events[c.eventId];e.quickFight.status='running';e.quickFight.reason=undefined;QFStep(ctx,e);}});
 ke('StopQuickFight',{validate(s,c){const e=s.tables.events[c.eventId];return e?.quickFight?[]:[SFError('No fight plan on this show.')];},apply(ctx,c){const e=ctx.state.tables.events[c.eventId];e.quickFight.status='stopped';e.quickFight.pending=undefined;e.quickFight.reason='Stopped by you. Existing signed commitments stand.';}});
}
// ---- UI ----
function QFWizard({open,onClose,fighterId,eventId,opponentId}){
 const s=Se(),store=Te();const co=s?.tables.companies[s.player.companyId];
 const roster=co?.rosterFighterIds?.filter(id=>s.tables.fighters[id]?.status==='active')??[];
 const [fid,setFid]=z(fighterId&&roster.includes(fighterId)?fighterId:roster[0]);
 const [step,setStep]=z(typeof window!=='undefined'&&window.__qfStep!==undefined?window.__qfStep:1),[hint]=z(()=>{const h=typeof FWHint!=='undefined'?FWHint.value:null;if(h)FWHint.value=null;return h&&h.fighterId===fighterId?h:null;}),[want,setWant]=z(hint?.titleId??''),[opp,setOpp]=z(hint?.opp??opponentId),[clause,setClause]=z(false),[stake,setStake]=z(''),[pool,setPool]=z(hint?.pool??'recommended'),[search,setSearch]=z(''),[rounds,setRounds]=z(undefined),[weeks,setWeeks]=z(hint?.weeks??5),[show,setShow]=z(eventId??''),[busy,setBusy]=z(false),[result,setResult]=z(null),[pa,setPa]=z(undefined),[pb,setPb]=z(undefined),[city,setCity]=z(''),[hall,setHall]=z('');
 mi(()=>{setHall('');},[city,show,weeks]);
 mi(()=>{setOpp(fid===fighterId?hint?.opp??opponentId:undefined);if(fid!==fighterId){setWant('');setPool(p=>/:/.test(p)?'recommended':p);}setRounds(undefined);setPa(undefined);setPb(undefined);},[fid]);
 mi(()=>{setPa(undefined);setPb(undefined);},[opp,show,weeks,stake,city,hall]);mi(()=>{setStake(want);},[opp,fid,want]);
 if(!s||!open)return null;
 const shows=QFOpenShows(s),useShow=show?s.tables.events[show]:null,day=useShow?useShow.day:s.clock.day+weeks*7;
 const stakes=fid&&opp&&typeof BTStakes==='function'?BTStakes(s,fid,opp,s.tables.fighters[fid]?.condition?.weight?.campaignDivisionId,day):[],stakeOn=stakes.find(x=>x.ok&&x.title.id===stake),r=stakeOn?FPRounds(s,fid,[stakeOn.title.id])[0]:(rounds??QFDefaultRounds(s,fid));
 const cands=fid?FWCands(s,fid,useShow?.id,r,search,pool,day):{options:[]};
 const cityId=useShow?.cityId??(city||co.homeCityId),cityRow=s.tables.cities[cityId],hallFixed=!!useShow?.venueBookingId,halls=hallFixed?[]:QFHalls(s,cityId,day),hallId=halls.some(v=>v.id===hall)?hall:'';
 const est=fid&&opp?QFEstimate(s,fid,opp,r,day,useShow?.id,pa,pb,stakeOn?.title.id,cityId,hallId||undefined):null;
 const tagFor=cid=>{const out=[];if(cid===co.homeCityId)out.push('your home');for(const id of [fid,opp]){const x=s.tables.fighters[id];if(x&&(x.hometownCityId===cid||x.residenceCityId===cid))out.push(x.lastName+'’s town');}return out.length?' ('+out.join(', ')+')':'';};
 const countryTag=k=>{const out=[];if(s.tables.cities[co.homeCityId]?.countryId===k)out.push('home');for(const id of [fid,opp]){const x=s.tables.fighters[id];if(x&&(x.nationalityCountryIds??[])[0]===k)out.push(x.lastName);}return out.length?' ('+out.join(', ')+')':'';};
 const countries=[...new Set(Object.values(s.tables.cities).map(x=>x.countryId))].map(k=>({value:k,label:(s.tables.countries[k]?.name??k)+countryTag(k),tagged:!!countryTag(k)})).sort((a,b)=>(b.tagged-a.tagged)||a.label.localeCompare(b.label));
 const cityOptions=Object.values(s.tables.cities).filter(x=>x.countryId===cityRow?.countryId).sort((a,b)=>(b.populationK??0)-(a.populationK??0)).map(x=>({value:x.id,label:x.name+tagFor(x.id)}));
 const pickCountry=k=>{const list=Object.values(s.tables.cities).filter(x=>x.countryId===k),pref=list.find(x=>x.id===co.homeCityId)??list.find(x=>[fid,opp].some(id=>s.tables.fighters[id]?.hometownCityId===x.id))??list.sort((a,b)=>(b.populationK??0)-(a.populationK??0))[0];if(pref)setCity(pref.id);};
 const go=async()=>{setBusy(true);const res=await store.execute({type:'QuickFight',fighterId:fid,opponentId:opp,rounds:r,day,eventId:useShow?.id,cityId:useShow?undefined:cityId,venueConfigurationId:hallId||undefined,purseA:est?.offerA,purseB:est?.offerB,rematchClause:clause,titleId:stakeOn?.title.id,overrule:typeof MGOver!=='undefined'&&MGOver.value||undefined},{silent:true});setBusy(false);
  if(!res.ok){setResult({ok:false,errors:res.errors});return;}const e=store.state.tables.events[res.created?.eventId],p=e?.quickFight;
  if(p?.pending){store.toast('success',`${e.name} is booked and the terms are out. ${oe(store.state,p.pending.fighterId)}’s team have countered; your decision.`);onClose();Zt('/negotiation/'+p.pending.negotiationId);return;}
  setResult({ok:true,event:e,plan:p});};
 const footer=result?l(V,{children:[l('button',{class:'btn',onClick:()=>{setResult(null);onClose();},children:'Close'}),result.ok&&result.event&&l('a',{class:'btn btn-primary',href:J('/event/'+result.event.id),onClick:onClose,children:'Open the show →'})]})
  :l(V,{children:[l('button',{class:'btn',onClick:onClose,children:'Cancel'}),step>1&&l('button',{class:'btn','data-testid':'qf-back',onClick:()=>setStep(step-1),children:'← Back'}),step>0&&step<3&&l('button',{class:'btn','data-testid':'qf-next',disabled:step===1&&!opp,onClick:()=>setStep(step+1),children:step===1?'Next: where and when →':'Next: the terms →'}),l('button',{class:'btn btn-primary','data-testid':'quick-fight-go',disabled:!fid||!opp||busy||store.busy.value,onClick:go,children:busy?'Making the fight…':step<3?'Make it now →':stakeOn?'Make the title fight →':'Make the fight →'})]});
 return l(Yt,{open:true,onClose,title:'Make the fight',size:'lg',testid:'quick-fight',footer,children:result?l(QFResult,{result}):l('div',{class:'qf','data-step':step,children:[
  l('div',{class:'fx-steps',role:'tablist',children:[[1,'The opponent'],[2,'Where and when'],[3,'The terms']].map(([n,label])=>l('button',{type:'button',role:'tab','aria-selected':step===n,class:'fx-step'+(step===n?' on':''),'data-testid':'qf-step-'+n,disabled:n>1&&!opp,onClick:()=>setStep(n),children:`${n}. ${label}`},n)).concat(l('button',{type:'button',class:'fx-step'+(step===0?' on':''),'data-testid':'qf-step-all',onClick:()=>setStep(0),children:'All on one page'},'all'))}),
  l('p',{class:'small muted',children:'Pick the fight, where it is held and your opening offers. The office books the show and the hall, yours or one that suits the fighters, and sends the terms. Negotiation is still yours: any counter-offer comes to you. Once both camps agree, the office signs both contracts, pays the deposit, announces the show, fills the undercard and confirms the card.'}),
  l('div',{class:'qf-grid',children:[
   l(Oe,{label:'Your fighter',value:fid,onChange:setFid,testid:'qf-fighter',options:roster.map(id=>({value:id,label:`${oe(s,id)} (${s.tables.divisions[s.tables.fighters[id].condition.weight.campaignDivisionId]?.name??''} · ${s.tables.fighters[id].record.wins}-${s.tables.fighters[id].record.losses})`}))}),
   l(Oe,{label:'Rounds',value:String(r),onChange:v=>setRounds(Number(v)),options:FPRounds(s,fid).map(n=>({value:String(n),label:n+' rounds'}))}),
  ]}),
  l('div',{class:'qf-grid qf-s2',children:[
   l(Oe,{label:'Show',value:show,onChange:setShow,testid:'qf-show',options:[{value:'',label:'A new show'},...shows.map(e=>({value:e.id,label:`${e.name} · ${Q(e.day,'short')}${e.boutIds.length?' (adds a bout)':''}`}))]}),
   !useShow&&l(Oe,{label:'When',value:String(weeks),onChange:v=>setWeeks(Number(v)),options:[4,5,6,8,10,12,16].map(w=>({value:String(w),label:`In ${w} weeks · ${Q(s.clock.day+w*7,'short')}`}))}),
  ]}),
  l('div',{class:'qf-where','data-testid':'qf-where',children:[l('span',{class:'ci-kicker',children:'WHERE IT IS HELD'}),
   useShow?l('p',{class:'small',children:[`${useShow.name} is in `,l('strong',{children:cityRow?.name??'its city'}),hallFixed?', and its hall is already held.':'. Choose the hall below, or leave it to the office.']})
   :l('div',{class:'qf-grid',children:[l(Oe,{label:'Country',testid:'qf-country',value:cityRow?.countryId??'',onChange:pickCountry,options:countries}),l(Oe,{label:'City',testid:'qf-city',value:cityId,onChange:setCity,options:cityOptions})]}),
   !hallFixed&&l(Oe,{label:'Hall',testid:'qf-hall',value:hallId,onChange:setHall,options:[{value:'',label:halls.length?'Let the office pick a hall that suits the fight':'No hall free in '+(cityRow?.name??'this city')+' on that date'},...halls.map(v=>({value:v.id,label:`${v.venue} · ${v.name} · ${v.cap.toLocaleString()} seats · ${U({amount:Math.round(v.fee/10)*10,currency:Vs(s,co.id)})}`}))]}),
   fid&&l('ul',{class:'sr-lines',children:QFPlaceLines(s,fid,opp,cityId).map((x,i)=>l('li',{children:x},i))})]}),
  PWBanner(s,fid),cityId===co.homeCityId&&CIMatchNote(s,fid,opp),typeof KOWizardNote==='function'&&l(KOWizardNote,{fighterId:fid,opponentId:opp,day}),l(CHNote,{fighterId:fid,opponentId:opp,day}),typeof GRWizardNote==='function'&&l(GRWizardNote,{fighterId:fid,opponentId:opp}),typeof STWizardNote==='function'&&l(STWizardNote,{fighterId:fid,opponentId:opp,rounds:r}),typeof MGWizardNote==='function'&&l(MGWizardNote,{fighterId:fid,opponentId:opp,purse:pa??est?.offerA,titleId:stakeOn?.title.id}),
  l(TSWizardHint,{fid,want,onPick:x=>{setWant(x.titleId??'');setPool(x.pool);setOpp(x.opp);if(x.weeks)setWeeks(x.weeks);}}),
  l('div',{class:'fmx-opponent-search',children:[l(Ri,{label:'Search the division',testid:'qf-search',value:search,onChange:setSearch}),l(Oe,{label:'Opponent pool',value:pool,onChange:setPool,options:[{value:'recommended',label:'Matchmaker’s shortlist'},{value:'all',label:'All active division fighters'},{value:'ranked',label:'Published ranked fighters & champions'},{value:'same',label:'Same level again'},{value:'step',label:'A step up'},...(TSPoolLabel(s,pool)?[{value:pool,label:TSPoolLabel(s,pool)}]:[])]})]}),
  opp&&!cands.options.some(o=>o.fighterId===opp)&&l('p',{class:'small','data-testid':'qf-pinned',children:['Opponent: ',l('strong',{children:oe(s,opp)}),'. Pick from the list below to change.']}),
  opp&&stakes.length>0&&l('div',{class:'qf-stake','data-testid':'qf-stake',children:[l('span',{class:'ci-kicker',children:stakeOn?'THIS IS A TITLE FIGHT':stakes.some(x=>x.ok)?'THIS CAN BE FOR A TITLE':'NOT A TITLE FIGHT'}),stakes.some(x=>x.ok)?l(Oe,{label:'What is at stake',value:stakeOn?stake:'',testid:'qf-stake-select',onChange:setStake,options:[{value:'',label:'No title: an ordinary fight'},...stakes.filter(x=>x.ok).map(x=>({value:x.title.id,label:BTStakeLabel(s,x)}))]}):null,stakeOn&&l('p',{class:'small',children:[stakeOn.why,` Boxed over ${r} rounds under ${stakeOn.body.shortName} rules. Both camps expect about a quarter more for a title fight${(stakeOn.body.sanctionFeePercent??0)>0?', and '+stakeOn.body.shortName+' take '+stakeOn.body.sanctionFeePercent+'% of the purses as a sanction fee':''}.`]}),stakes.filter(x=>!x.ok).slice(0,3).map(x=>l('p',{class:'small muted',children:[l('strong',{children:BTName(s,x.title)+': '}),'not possible. ',x.why]},x.title.id))]}),
  l('div',{class:'radio-list fp-opponents qf-opponents',role:'radiogroup',children:cands.options.length?cands.options.map(o=>{const m=FPMarket(s,o.fighterId,fid,useShow?.id,r);const free=!/^not free|contracted elsewhere/.test(o.availability||'')||o.availability==='contracted elsewhere';return l('label',{class:'radio-card'+(free?'':' qf-unfree'),'data-checked':opp===o.fighterId,'data-testid':'qf-opponent','data-fighter':o.fighterId,'data-free':free,title:free?undefined:o.reasons?.[0],children:[l('input',{type:'radio',name:'qf-opp',value:o.fighterId,disabled:!free,checked:opp===o.fighterId,onChange:()=>setOpp(o.fighterId)}),l('span',{class:'title',children:[o.name,l('span',{class:'small muted',children:` · ${o.record}`})]}),l(FMXCandidateHint,{s,fighterId:o.fighterId}),l('span',{class:'desc',children:[l(STChance,{fighterId:fid,opponentId:o.fighterId,rounds:r,category:o.category,availability:o.availability,selected:opp===o.fighterId}),m?` · purse ≈ ${U(m)}`:'',PWHint(s,fid,o.category)]})]},o.fighterId);}):l('p',{class:'muted',children:'No opponents match. Try another pool or search.'})}),
  est&&l('div',{class:'qf-estimate','data-testid':'qf-estimate',children:[
   l('span',{class:'ci-kicker',children:'WHAT EACH CAMP WILL WANT'}),
   l(HBPreview,{fighterId:fid,opponentId:opp,eventId:useShow?.id,cityId:est.cityId,day,cap:est.venue?.cap,boutFighterId:fid}),
   l(HBPreview,{fighterId:opp,opponentId:fid,eventId:useShow?.id,cityId:est.cityId,day,cap:est.venue?.cap,boutFighterId:fid}),
   l('label',{class:'lg-toggle qf-clause',children:[l('input',{type:'checkbox','data-testid':'qf-clause',checked:clause,onChange:e=>setClause(e.target.checked)}),` Write in a rematch clause: if ${s.tables.fighters[fid]?.lastName} loses, they must do it again within seven months. Their camp will want about 8% more for agreeing.`]}),
   l('span',{class:'ci-kicker',style:{marginTop:'.8rem'},children:'YOUR OPENING OFFERS'}),
   l('div',{class:'qf-grid',children:[l(Pi,{label:`Purse: ${s.tables.fighters[fid].lastName}`,testid:'qf-purse-a',currency:est.offerA?.currency??est.currency,value:est.offerA,onChange:setPa,help:est.marketA?`Market ${U(est.marketA)}${est.multA>1.02?`; this camp asks about +${Math.round((est.multA-1)*100)}%`:est.multA<.98?`; this camp takes about −${Math.round((1-est.multA)*100)}%`:''}.`:undefined}),l(Pi,{label:`Purse: ${s.tables.fighters[opp].lastName}`,testid:'qf-purse-b',currency:est.offerB?.currency??est.currency,value:est.offerB,onChange:setPb,help:est.marketB?`Market ${U(est.marketB)}${est.multB>1.02?`; this camp asks about +${Math.round((est.multB-1)*100)}%`:est.multB<.98?`; this camp takes about −${Math.round((1-est.multB)*100)}%`:''}.`:undefined})]}),
   l('span',{class:'ci-kicker',style:{marginTop:'.8rem'},children:'WHAT IT COSTS'}),
   l('div',{class:'qf-costs',children:[['Purses',est.purses],['Venue',est.venueFee],['Undercard (est.)',est.undercard],['Officials & extras (est.)',est.officials],['Total',est.total],['Bank cash',est.cash]].map(([k,v])=>l('div',{children:[l('small',{children:k}),l('strong',{class:k==='Total'?(est.affordable?'ok':'bad'):'',children:U({amount:Math.round(v/100)*100,currency:est.currency})})]},k))}),
   est.full>0&&l('p',{class:'qf-pays '+(est.total>est.full?'bad':est.total>est.full*.8?'warn':'ok'),'data-testid':'qf-pays',children:QFPays(est)}),
  (()=>{const e=QFClash(s,est.cityId,day,useShow?.id);return e&&l('p',{class:'qf-pays warn','data-testid':'qf-clash',children:QFClashText(s,e,est.cityId)});})(),
  l('p',{class:'small muted',children:`${est.soldOut&&!est.held&&!est.chosen?'Your recent shows here sold out, so the office went for a bigger hall. ':''}${est.venueName?(est.held?'Hall already held: ':est.chosen?'Your hall: ':'Hall: ')+est.venueName+'. ':''}${est.need?(est.compromise?`One camp expects ${est.need.toLocaleString()}+ seats, but that hall is beyond the budget; expect it to come up in the talks. `:`Sized for a camp that expects ${est.need.toLocaleString()}+ seats. `):''}Offer less if you want to haggle; a counter-offer comes to you as usual. Undercard and officials are estimates until the card is confirmed.`})]})
 ]})});
}
function QFResult({result}){
 const s=Se();if(!result.ok)return l(Me,{kind:'danger',children:result.errors?.map(e=>e.message).join(' ')||'The fight could not be made.'});
 const p=result.plan;if(!p)return l(Me,{kind:'info',children:'Done.'});
 const tone=p.status==='done'?'success':p.status==='paused'||p.declined?'warning':'info';
 return l('div',{class:'qf-result',children:[l(Me,{kind:tone,children:p.status==='done'?'Signed, sealed and on sale.':p.status==='paused'?'Paused: '+p.reason:p.reason??'In progress.'}),l('ol',{class:'qf-log',children:p.log.map((x,i)=>l('li',{children:[l('small',{children:Q(x.day,'short')+' · '}),x.text]},i))}),p.status==='waiting'&&!p.declined&&l('p',{class:'small muted',children:'The office carries on by itself once both camps have agreed. Press Continue on your desk.'})]});
}
function QFEventPanel({eventId}){
 const s=Se(),store=Te(),[again,setAgain]=z(false);if(!s)return null;const e=s.tables.events[eventId],p=e?.quickFight;if(!p)return null;
 const tone=p.status==='done'?'success':p.status==='paused'||p.declined||p.pending?'warning':'info';
 return l('section',{class:'qf-panel qf-'+tone,'data-testid':'quick-fight-panel',children:[l('div',{class:'qf-panel-head',children:[l('div',{children:[l('span',{class:'ci-kicker',children:'MAKE THE FIGHT'}),l('strong',{children:p.status==='done'?'Signed, sealed and on sale':p.status==='paused'?'Needs you: '+p.reason:p.reason??'Working…'})]}),l('div',{class:'btn-row',children:[p.pending&&l('a',{class:'btn btn-sm btn-primary','data-testid':'qf-answer',href:J('/negotiation/'+p.pending.negotiationId),children:`Answer ${s.tables.fighters[p.pending.fighterId]?.lastName??'the'} counter →`}),p.declined&&p.status!=='stopped'&&l('button',{class:'btn btn-sm btn-primary','data-testid':'qf-again',onClick:()=>setAgain(true),children:'Choose another opponent →'}),p.status==='paused'&&l('button',{class:'btn btn-sm btn-primary','data-testid':'qf-resume',disabled:store.busy.value,onClick:()=>store.execute({type:'ResumeQuickFight',eventId}),children:'Resume'}),['paused','waiting','running'].includes(p.status)&&l('button',{class:'btn btn-sm','data-testid':'qf-stop',disabled:store.busy.value,onClick:()=>store.execute({type:'StopQuickFight',eventId}),children:'Stop; I’ll finish by hand'})]})]}),l('details',{children:[l('summary',{class:'small',children:'What the office did'}),l('ol',{class:'qf-log',children:p.log.map((x,i)=>l('li',{children:[l('small',{children:Q(x.day,'short')+' · '}),x.text]},i))})]}),again&&l(QFWizard,{open:true,onClose:()=>setAgain(false),fighterId:p.fighterId,eventId})]});
}
// On the negotiation screen: say what happens after agreement, and move on by itself when it does.
function QFNegotiationBanner({negotiationId}){
 const s=Se();const n=s?.tables.negotiations[negotiationId];const e=n?.subject?.kind==='bout'?Object.values(s.tables.events).find(x=>x.quickFight&&x.quickFight.boutId===n.subject.boutId):null,p=e?.quickFight;
 const [start]=z({neg:n?.status});
 mi(()=>{if(!p||!n||start.neg!=='open'||n.status==='open')return;if(p.status==='done')Zt('/event/'+e.id);else if(p.pending&&p.pending.negotiationId!==n.id)Zt('/negotiation/'+p.pending.negotiationId);},[n?.status,p?.status,p?.pending?.negotiationId]);
 if(!p||!n)return null;
 const other=p.pending&&p.pending.negotiationId!==n.id?p.pending:null;
 return l('section',{class:'qf-panel qf-'+(p.status==='done'?'success':'info'),'data-testid':'quick-fight-negotiation',children:[l('span',{class:'ci-kicker',children:'PART OF YOUR FIGHT PLAN · '+e.name.toUpperCase()}),l('strong',{children:p.status==='done'?'Signed, sealed and on sale.':n.status==='open'?'Your decision. Accept, counter or walk away as usual.':'Agreed.'}),l('p',{class:'small muted',children:p.status==='done'?'Both contracts are signed, the deposit is paid, the show is announced and the card is confirmed.':'Once both camps hold the same agreed terms, the office signs both contracts, pays the deposit, announces the show, fills the undercard and confirms the card. Nothing is signed before that.'}),l('div',{class:'btn-row',children:[other&&l('a',{class:'btn btn-sm btn-primary',href:J('/negotiation/'+other.negotiationId),children:`Next: ${s.tables.fighters[other.fighterId]?.lastName??'the other'} counter →`}),l('a',{class:'btn btn-sm',href:J('/event/'+e.id),children:'Open the show'})]})]});
}
