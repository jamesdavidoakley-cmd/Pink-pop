/* The Promoter 0.2.0 — management by exception.
 * Additive save fields only. Information views are pure. Authority is bounded
 * to the displayed show and its fingerprint; no extra negotiation permission.
 */
function SFData(s){return s.player.streamlined??{version:1,ack:{},objectives:{},reviews:{}};}
function SFWrite(s){return s.player.streamlined??={version:1,ack:{},objectives:{},reviews:{}};}
function SFHash(value){return String(Nt(JSON.stringify(value)));}
function SFMoney(s,amount){return U({amount:Math.round(amount),currency:Vs(s,s.player.companyId)});}
function SFError(message){return {code:'streamlined',message};}
function SFOwnShow(s,e){return !!e&&e.promoterCompanyId===s.player.companyId;}
function SFOpenShow(s,e){return SFOwnShow(s,e)&&e.day>=s.clock.day&&!['completed','cancelled','in_progress'].includes(e.status);}
function SFActiveBouts(s,e){return e.boutIds.map(id=>s.tables.bouts[id]).filter(b=>b&&!['cancelled','no_contest'].includes(b.status));}
function SFShowFingerprint(s,e){
 const booking=s.tables.bookings[e.venueBookingId],config=s.tables.venueConfigurations[e.venueConfigurationId];
 return SFHash([e.day,e.cityId,e.venueBookingId,e.venueConfigurationId,booking?.hireFee,booking?.cancellationTerms,config?.productionCost,
  SFActiveBouts(s,e).map(b=>[b.id,b.fighterAId,b.fighterBId,b.scheduledRounds,b.weightLimitKg,b.position,b.purseA,b.purseB,b.titleIds]),
  e.ticketPlan.bands.map(b=>[b.name,b.capacity,b.price]),e.ticketPlan.complimentary,e.ticketPlan.marketingSpend,
  e.broadcastContractIds,e.sponsorContractIds,e.coPromoterCompanyIds]);
}
function SFEventCosts(s,e){
 const cid=s.player.companyId,convert=m=>m?pe(s,cid,m):0,bouts=SFActiveBouts(s,e),booking=s.tables.bookings[e.venueBookingId],config=s.tables.venueConfigurations[e.venueConfigurationId];
 const obligations=Co(s,e.id).filter(o=>o.from.kind==='company'&&o.from.id===cid&&!['cancelled','written_off'].includes(o.status));
 const byKind=kind=>obligations.filter(o=>kind.includes(o.kind)).reduce((v,o)=>v+convert(o.amount),0);
 const venue=Math.max(convert(booking?.hireFee??config?.hireFee),byKind(['venue_deposit','venue_balance']));
 const purses=Math.max(bouts.reduce((v,b)=>v+convert(b.purseA)+convert(b.purseB),0),byKind(['purse','purse_advance']));
 const supportPurses=bouts.filter(b=>!FNMyBout(s,b)).reduce((v,b)=>v+convert(b.purseA)+convert(b.purseB),0);
 const production=Math.max(convert(config?.productionCost),byKind(['production']));
 const insurance=Math.max(byKind(['insurance']),Math.round(purses*.015)+convert(oh(s,e,25000)));
 const medical=Math.max(byKind(['medical']),convert(oh(s,e,15000))*Math.max(1,bouts.length));
 // Conservative allowance until the commission assigns its actual officials.
 const officials=Math.max(byKind(['officials_fee']),convert(oh(s,e,90000))*Math.max(1,bouts.length));
 const known=new Set(['venue_deposit','venue_balance','purse','purse_advance','production','insurance','medical','officials_fee','marketing']);
 const other=obligations.filter(o=>!known.has(o.kind)).reduce((v,o)=>v+convert(o.amount),0);
 const marketing=Math.max(convert(e.ticketPlan.marketingSpend),byKind(['marketing']));
 const total=Math.round(venue+purses+production+insurance+medical+officials+marketing+other),paid=obligations.filter(o=>o.status==='paid').reduce((v,o)=>v+convert(o.amount),0);
 const open=obligations.filter(o=>o.status!=='paid').reduce((v,o)=>v+convert(o.amount),0);
 const secured=Co(s,e.id).filter(o=>o.to.kind==='company'&&o.to.id===cid&&!['cancelled','written_off'].includes(o.status)).reduce((v,o)=>v+convert(o.amount),0);
 const gate=e.budget.estimated.filter(x=>/gate/i.test(x.label)).reduce((v,x)=>v+convert(x.base),0);
 return {venue,purses,supportPurses,production,insurance,medical,officials,marketing,other,total,paid,open,remaining:Math.max(0,total-paid),secured,gate,obligations};
}
function SFReservedElsewhere(s,eventId){
 const cid=s.player.companyId;
 let amount=Object.values(s.tables.obligations).filter(o=>o.from.kind==='company'&&o.from.id===cid&&o.eventId!==eventId&&!['paid','cancelled','written_off'].includes(o.status)).reduce((v,o)=>v+pe(s,cid,o.amount),0);
 for(const e of Object.values(s.tables.events))if(e.id!==eventId&&SFOpenShow(s,e)&&e.streamlinedPlan?.status==='approved'){
  const c=SFEventCosts(s,e);amount+=Math.max(0,e.streamlinedPlan.totalCeiling-c.paid-c.open);
 }
 return amount;
}
function SFShowQuote(s,e){
 const costs=SFEventCosts(s,e),elsewhere=SFReservedElsewhere(s,e.id),cash=at(s,s.player.companyId),staff=s.tables.companies[s.player.companyId].staffIds.map(id=>s.tables.people[id]).find(p=>p?.status==='active'&&p.roles.some(r=>['operations','executive'].includes(r)));
 return {...costs,elsewhere,cash,freeCash:cash-elsewhere,currency:Vs(s,s.player.companyId),fingerprint:SFShowFingerprint(s,e),staff,defaultCeiling:Math.ceil(Math.max(costs.total*1.1,e.streamlinedPlan?.requiredTotal??0)/100)*100};
}
function SFPlanErrors(s,c){
 const errors=td(s),e=s.tables.events[c.eventId];if(errors.length)return errors;
 if(!SFOpenShow(s,e)||e.status==='postponed')return[SFError('Choose your own forthcoming, non-postponed show.')];
 const q=SFShowQuote(s,e),booking=s.tables.bookings[e.venueBookingId];
 if(!booking||!['hold','offer','deposit_paid','confirmed'].includes(booking.status))errors.push(SFError('Reserve a venue first. Approval never picks an undisclosed substitute.'));
 if(c.fingerprint!==q.fingerprint)errors.push(SFError('The show changed since this plan was prepared. Review the refreshed plan.'));
 if(!q.staff)errors.push(SFError('Hire an operations executive before handing them the show. Manual venue/card controls remain available.'));
 for(const key of ['totalCeiling','supportCeiling'])if(!Number.isSafeInteger(c[key])||c[key]<0)errors.push(SFError('Ceilings must be non-negative whole minor-unit amounts.'));
 if(c.totalCeiling<q.total)errors.push(SFError('The total ceiling is below the current cost allowance.'));
 if(c.supportCeiling<q.supportPurses)errors.push(SFError('The supporting-card ceiling is below the listed purses.'));
 if(c.totalCeiling-q.paid>q.freeCash)errors.push(SFError('Bank cash after other commitments cannot cover this authority. Forecast tickets and unpaid TV fees are not cash.'));
 return errors;
}
function SFPlanPause(ctx,e,text){const p=e.streamlinedPlan;if(!p||p.status==='paused'&&p.reason===text)return;p.status='paused';p.reason=text;p.updatedDay=ctx.state.clock.day;
 ctx.emit('ShowPlanPaused',{entityIds:[e.id],payload:{eventId:e.id,reason:text},visibility:'private',visibleToCompanyIds:[ctx.state.player.companyId]});}
function SFPlanStep(ctx,e){
 const s=ctx.state,p=e.streamlinedPlan;if(!p||p.status!=='approved')return;
 if(!SFOpenShow(s,e)||e.status==='postponed'){SFPlanPause(ctx,e,'The show date or status changed. Review before any further action.');return;}
 if(p.fingerprint!==SFShowFingerprint(s,e)){SFPlanPause(ctx,e,'Card, terms, venue, ticket plan or commercial commitments changed. Review this plan again.');return;}
 const q=SFShowQuote(s,e);if(!q.staff){SFPlanPause(ctx,e,'The operations executive is no longer available.');return;}
 if(q.total>p.totalCeiling||q.supportPurses>p.supportCeiling){SFPlanPause(ctx,e,'Current commitments exceed the approved ceiling.');return;}
 if(p.totalCeiling-q.paid>q.freeCash){SFPlanPause(ctx,e,'Cash headroom has fallen below the authorised cost allowance.');return;}
 const run=cmd=>{const errs=rA(ctx,cmd);if(errs.length){SFPlanPause(ctx,e,errs.map(x=>x.message).join(' '));return false;}p.actions.push({day:s.clock.day,type:cmd.type});return true;};
 const booking=s.tables.bookings[e.venueBookingId];
 if(booking&&['hold','offer'].includes(booking.status)&&!run({type:'ConfirmBooking',bookingId:booking.id}))return;
 if(booking?.status==='deposit_paid'&&booking.depositObligationId&&s.tables.obligations[booking.depositObligationId]?.status!=='paid')if(!run({type:'PayObligation',obligationId:booking.depositObligationId}))return;
 if(p.announce&&e.announcedDay===undefined&&C_(s,e.id).length===0)if(!run({type:'AnnounceEvent',eventId:e.id}))return;
 if(e.status==='confirmed'){p.status='completed';p.reason='Operations complete. Any further change needs fresh authority.';return;}
 if(!p.confirm){p.reason='Venue secured. You retained final card confirmation.';return;}
 const namedBouts=SFActiveBouts(s,e);if(!namedBouts.length||namedBouts.some(b=>!b.agreementA||!b.agreementB)){p.reason='Waiting for both signatures on every named bout. Staff cannot substitute or sign a different card.';return;}
 const readiness=Af(s,e.id);if(readiness.length){p.reason='Waiting for signed bouts / readiness. No fight terms have been signed by staff.';return;}
 // Quote final real obligations on a disposable clone before committing any costs.
 const trial=structuredClone(s),context=new Zv(trial),errors=rA(context,{type:'CommitEvent',eventId:e.id});
 if(errors.length){SFPlanPause(ctx,e,errors.map(x=>x.message).join(' '));return;}
 const trialEvent=trial.tables.events[e.id];
 if(SFShowFingerprint(trial,trialEvent)!==p.fingerprint){SFPlanPause(ctx,e,'Confirmation would change the named card, a title, billing, tickets or commercial commitments. Review manually before authorising a revised plan.');return;}
 const after=SFEventCosts(trial,trialEvent);
 if(after.total>p.totalCeiling){p.requiredTotal=after.total;SFPlanPause(ctx,e,`Final event costs ${SFMoney(s,after.total)} exceed the approved ${SFMoney(s,p.totalCeiling)} ceiling. Review the refreshed allowance before increasing authority.`);return;}
 if(!run({type:'CommitEvent',eventId:e.id}))return;
 p.status='completed';p.reason='Named card confirmed; venue and operational arrangements completed within authority.';p.updatedDay=s.clock.day;
 ctx.emit('ShowPlanCompleted',{entityIds:[e.id],payload:{eventId:e.id},visibility:'private',visibleToCompanyIds:[s.player.companyId]});
}
function SFCampConcerns(s,c,ask=false){
 const f=s.tables.fighters[c.fighterId],b=s.tables.bouts[c.boutId],e=s.tables.events[b?.eventId];if(!f||!b||!FMXIsOwn(s,f)||c.status!=='active'||e?.status==='in_progress'||c.endDay<=s.clock.day)return[];
 const days=c.endDay-s.clock.day,rows=[];
 const said=!!c.talk;
 if(!said&&c.attentionShare<.75)rows.push({key:'attention',severity:'warning',text:`Trainer attention is split (${Math.round(c.attentionShare*100)}%). You can have it out with the trainer once this camp.`,fingerprint:Math.floor(c.attentionShare*4)});
 if(!said&&days<=21&&c.reportedReadiness<45)rows.push({key:'readiness',severity:days<=7?'danger':'warning',text:`Reported preparation is ${Math.round(c.reportedReadiness)}% with ${days} days left. The trainer has work to do.`,fingerprint:[days<=7?'week':'camp',Math.floor(c.reportedReadiness/15)]});
 const issue=(c.issues??[]).filter(i=>i.severity>=2&&s.clock.day-i.day<=14&&!(ask&&CMIsLeft(c,CMKey(i)))).at(-1);if(issue)rows.push({key:'issue',issueKey:CMKey(issue),severity:issue.severity>=3?'danger':'warning',text:issue.text,fingerprint:[issue.day,issue.text]});
 const grievance=Qn(f,s.player.companyId).filter(g=>g.stage!=='private').sort((a,b)=>b.severity-a.severity)[0];if(grievance)rows.push({key:'relationship',grievanceKey:grievance.key,severity:'warning',text:grievance.cause,fingerprint:[grievance.key,grievance.stage]});
 return ask?rows.filter(r=>!CMIsLeft(c,CMConcernKey(r,c))):rows;
}
function SFCampProposal(s,c){const f=s.tables.fighters[c.fighterId],trainer=s.tables.people[c.trainerId],concerns=SFCampConcerns(s,c);
 const focus=c.focus==='weight'?'trainer':f.condition.conditioning<55?'conditioning':f.condition.sharpness<50?'technical':'trainer';
 return {focus,trainer:trainer?fn(s,trainer.id):'The training team',text:c.focus==='weight'?'Keep the weight-management work in place; the trainer owns the daily schedule.':focus==='conditioning'?'Prioritise conditioning in the normal weekly work. No extra hard sparring is required.':focus==='technical'?'Technical work and timing first; do not chase confidence through extra hard rounds.':'Keep the current programme. The trainer can run routine sessions without a promoter visit.',concerns};
}
function SFCampPlanErrors(s,c){let errors=FMXCampErrors(s,c);if(errors.length)return errors;const camp=s.tables.camps[c.campId];
 if(!['trainer','technical','conditioning','sparring'].includes(c.focus))return[SFError('Choose the trainer’s programme or a supported weekly focus.')];
 if(!['none','film','recovery'].includes(c.resource))return[SFError('Choose no extra spending, opponent film or recovery support.')];
 if(c.focus!=='trainer'&&c.focus!==camp.focus)errors.push(...gp.get('SetCampTrainingFocus').validate(s,{campId:camp.id,focus:c.focus}));
 if(c.resource!=='none')errors.push(...FMXBuildErrors(s,{campId:camp.id,action:c.resource}));
 const cost=c.resource==='none'?0:FMXBuildActions(s,camp).find(a=>a.id===c.resource)?.cost.amount;
 if(!Number.isSafeInteger(c.ceiling)||c.ceiling<0||cost>c.ceiling)errors.push(SFError('The displayed extra-support cost exceeds your authorised amount.'));
 return errors;
}
function SFItem(s,row){const prior=SFData(s).ack?.[row.key],stage=row.deadline===undefined?'none':row.deadline-s.clock.day<=0?'due':row.deadline-s.clock.day<=2?'soon':'open';
 row.signature=SFHash([row.key,row.state,stage,row.priority??'normal']);row.acknowledged=!!(row.key.startsWith('camp:')&&s.tables.camps[row.key.slice(5)]?.visit)||!!prior&&!row.blocking&&(prior.signature===row.signature||CMQuiet(prior,row,stage,s.clock.day));row.stage=stage;
 return row;
}
function SFDesk(s){
 const rows=[],seen=new Set(),cid=s.player.companyId,add=r=>{if(!seen.has(r.key)){seen.add(r.key);rows.push(SFItem(s,r));}};
 if(s.liveViewing)add({key:'live:'+s.liveViewing.eventId,lane:'decision',priority:'critical',blocking:true,title:'Your fighter is in the ring',detail:'Continue the current fight before advancing the calendar.',route:'/live/'+s.liveViewing.eventId,state:s.liveViewing.boutId});
 for(const n of Object.values(s.tables.negotiations)){
  const idx=mp(s,n);if(idx<0||!['open','agreed'].includes(n.status))continue;const o=s.tables.offers[n.currentOfferId];if(!o)continue;
  const sign=n.status==='agreed'&&n.initiatorCompanyId===cid,respond=n.status==='open'&&Ai(n,o)===idx&&(!o.response||o.response.kind==='defer');
  add({key:'neg:'+n.id,lane:sign||respond?'decision':'staff',priority:sign||respond?'high':'normal',title:(sign?'Ready for your signature: ':respond?'Your reply needed: ':'Awaiting their reply: ')+Jn(s,n),detail:hi(n.subject.kind,o.terms).slice(0,3).join(' '),route:'/negotiation/'+n.id,deadline:n.status==='open'?o.expiresDay:n.deadlineDay,state:[n.status,o.id,o.response?.kind],negotiationId:n.id,label:sign?'Review & sign':respond?'Review / edit offer':'View negotiations'});
 }
 for(const slot of PRPending(s))add({key:'press:'+slot.id,lane:PRPolicy(s).attendance==='ask'?'decision':'staff',priority:PRPolicy(s).stopOnMedia?'high':'normal',title:slot.outlet?.name??slot.label,detail:`${slot.label} · ${slot.questions.length-slot.answers.length} answer(s) remaining.`,route:'/press?interview='+slot.id,deadline:slot.expiresDay,state:[slot.status,slot.answers.length],label:'Go to interview'});
 for(const f of HMData(s).followups??[])if(f.status==='delivered'&&f.needsReply)add({key:'followup:'+f.id,lane:'decision',priority:'high',title:HMName(s,f.actorId)+' would like a word',detail:f.reply,route:'/press?followup='+f.id,deadline:f.deliveredDay+14,state:[f.status,f.reply],label:'Speak privately'});
 for(const e of Object.values(s.tables.events)){
  if(SFOpenShow(s,e)){
   const p=e.streamlinedPlan;
   if(p?.status==='paused')add({key:'show:'+e.id,lane:'decision',priority:'high',title:e.name+' · plan needs review',detail:p.reason,route:'/event/'+e.id+'?tab=plan',deadline:e.day-1,state:[p.status,p.reason,SFShowFingerprint(s,e)],label:'Review show plan'});
   else if(p?.status==='approved')add({key:'show:'+e.id,lane:e.day-s.clock.day<=7&&e.status!=='confirmed'?'decision':'staff',priority:e.day-s.clock.day<=7?'high':'normal',title:e.name+' · operations',detail:p.reason??'Working within your approved plan.',route:'/event/'+e.id+'?tab=plan',deadline:e.day-1,state:[p.status,p.reason,e.status,e.day-s.clock.day<=7],label:'Open show plan'});
   else if(e.status!=='confirmed')add({key:'show:'+e.id,lane:'decision',priority:e.day-s.clock.day<=7?'high':'normal',title:e.name+' · prepare the show',detail:'Review the venue, named card, spending allowance and operating authority together.',route:'/event/'+e.id+'?tab=plan',deadline:e.day-1,state:[e.status,e.venueBookingId],label:'Prepare show plan'});
  }
 }
 for(const c of Object.values(s.tables.camps))if(c.status==='active'&&FMXIsOwn(s,s.tables.fighters[c.fighterId])&&c.endDay>s.clock.day){
  const open=CVOpen(s,c),raise=open?CVIssues(s,c):[];add({key:'camp:'+c.id,lane:open?'decision':'staff',priority:open?'high':'normal',title:open?`Drop in on ${s.tables.fighters[c.fighterId].lastName}’s camp`:oe(s,c.fighterId)+' · camp',detail:open?(raise.length?raise.map(x=>x.title).join('. ')+'.':'Nothing wrong. A quick look and you are done.'):c.visit?'You have been in. The trainer has it from here.':`You drop in on ${Q(CVDue(c),'short')}. Nothing needs you before then.`,route:'/camps/'+c.id,state:[open||c.visit?'visit':'run'],label:open?'Drop in':'Open the camp'});
 }
 for(const e of Object.values(s.tables.events))if(e.day-s.clock.day<=1&&e.day>=s.clock.day&&!['completed','cancelled'].includes(e.status))for(const id of e.boutIds??[]){const b=s.tables.bouts[id],x=b?.wi?.open&&!b.result?WIOwn(s,b):null;if(x)add({key:'weighin:'+b.id,lane:'decision',priority:'high',title:`Weigh-in: ${x.me.lastName} v ${x.you.lastName}`,detail:'They are face to face at the scales. One word from you first.',route:'/event/'+e.id,state:['weighin'],label:'Go to the weigh-in'});}
 for(const title of Object.values(s.tables.titles))if(title.mandatoryChallengerId&&title.mandatoryDueDay!==undefined&&[title.holderFighterId,title.mandatoryChallengerId,title.vacantContenderId].some(id=>FMXIsOwn(s,s.tables.fighters[id]))){const own=[title.holderFighterId,title.mandatoryChallengerId,title.vacantContenderId].find(id=>FMXIsOwn(s,s.tables.fighters[id]));if(!wc(s,title.id).length)add({key:'title:'+title.id,lane:'decision',priority:'high',title:title.name+' · ordered fight',detail:'The body has ordered '+oe(s,title.mandatoryChallengerId)+(title.holderFighterId?' against '+oe(s,title.holderFighterId):title.vacantContenderId?' against '+oe(s,title.vacantContenderId):'')+'. Any other fight for either of them does not count.',route:'/fighter/'+own+'?tab=pathway',deadline:title.mandatoryDueDay,state:[title.holderFighterId,title.mandatoryChallengerId,title.vacantContenderId,title.mandatoryDueDay],label:'Review title route'});}
 for(const p of Object.values(s.tables.promises))if(p.makerId===cid&&['at_risk','active'].includes(p.status)&&p.deadlineDay!==undefined&&p.deadlineDay-s.clock.day<=14)add({key:'promise:'+p.id,lane:'decision',priority:'high',title:'Commitment to '+We(s,p.recipientId),detail:p.commitment.text,route:'/promises',deadline:p.deadlineDay,state:[p.status,p.commitment],label:'Review commitment'});
 const bills=TYBills(s);
 if(bills.length>1)add({key:'payment:all',lane:'decision',priority:'high',title:`You cannot pay ${bills.length} bills`,detail:TYOwed(s,bills)+' is overdue. Raise the money, or carry on and they are paid as cash comes in.',route:'/company?tab=commitments',state:['bills'],label:'See what you owe'});
 else for(const o of bills)add({key:'payment:'+o.id,lane:'decision',priority:'high',title:'Overdue: '+o.description,detail:SFMoney(s,pe(s,cid,o.amount))+' remains payable. Review the cash position.',route:'/company?tab=commitments',deadline:o.dueDay,state:[o.status,o.amount],label:'Review / pay',obligationId:o.id});
 // Current entity state wins over old correspondence. Never turn "read" into resolved.
 for(const m of Object.values(s.tables.inbox).filter(m=>!m.resolved).sort((a,b)=>b.day-a.day||b.id.localeCompare(a.id))){
  const r=m.refs??{};if(m.bills&&bills.length)continue;if(!m.blocking&&(r.negotiationId||m.pressSlotId||m.mediaFollowupId||r.promiseId&&seen.has('promise:'+r.promiseId)||r.obligationId&&seen.has('payment:'+r.obligationId)))continue;
  const related=!m.blocking?(r.eventId&&['event','staff','finance'].includes(m.category)?rows.find(x=>x.key==='show:'+r.eventId):r.fighterId&&['camp','fighter'].includes(m.category)&&/^Camp report|camp has lost attention/.test(m.title)&&!/^Injury/.test(m.body?.[0]??'')?rows.find(x=>x.key.startsWith('camp:')&&s.tables.camps[x.key.slice(5)]?.fighterId===r.fighterId):null):null;
  if(related){(related.correspondenceIds??=[]).push(m.id);if(!related.key.startsWith('camp:')&&m.priority==='high'&&m.actions?.length&&!related.mergedUrgent){related.lane='decision';related.priority='high';related.detail+=' '+(m.body?.[0]??m.title);related.state=[related.state,m.title,m.expiresDay];related.mergedUrgent=true;}continue;}
  const key=m.blocking?'block:'+m.id:r.eventId?'event-message:'+r.eventId:r.fighterId&&['fighter','camp'].includes(m.category)?'fighter-message:'+r.fighterId:'inbox:'+m.id;
  const action=m.actions?.find(a=>a.route),urgent=m.blocking||m.priority==='critical'||m.priority==='high'&&m.actions?.length>0;
  add({key,lane:urgent?'decision':'info',priority:m.priority,blocking:m.blocking,title:m.title,detail:(m.body??[]).slice(0,2).join(' '),route:action?.route??'/inbox?item='+m.id,state:[m.title,m.body,m.expiresDay],deadline:m.expiresDay,label:'Read / respond',inboxId:m.id});
 }
 for(const row of rows)SFItem(s,row);
 const sort=(a,b)=>(a.acknowledged?1:0)-(b.acknowledged?1:0)||({critical:0,high:1,normal:2,low:3}[a.priority]??2)-({critical:0,high:1,normal:2,low:3}[b.priority]??2)||(a.deadline??Infinity)-(b.deadline??Infinity)||a.title.localeCompare(b.title);
 return {decision:rows.filter(r=>r.lane==='decision').sort(sort),staff:rows.filter(r=>r.lane==='staff').sort(sort),info:rows.filter(r=>r.lane==='info').sort(sort).slice(0,60),all:rows};
}
function SFShouldStop(s,t){
 if(typeof SMOn==='function'&&SMOn(s))return SMShouldStop(s,t);
 if(t.priority==='critical'||s.liveViewing)return true;
 if(t.pressSlotId)return PRPolicy(s).attendance==='ask'&&PRPolicy(s).stopOnMedia;
 if(PRFlow(s)!=='decisions')return K7(t.priority,s.player.interruptions.stopOnPriority);
 if(!['high','critical'].includes(t.priority))return false;
 const desk=SFDesk(s),msgs=(t.inboxItemIds??[]).map(id=>s.tables.inbox[id]).filter(Boolean);
 if(t.streamlinedKey){const row=desk.all.find(r=>r.key===t.streamlinedKey);return !!row&&!row.acknowledged;}
 if(msgs.length){return msgs.some(m=>{
  if(m.blocking||m.priority==='critical')return true;
  if(m.pressSlotId)return PRPolicy(s).stopOnMedia&&PRPolicy(s).attendance==='ask';
  const n=m.refs?.negotiationId,row=n?desk.all.find(r=>r.key==='neg:'+n):desk.all.find(r=>r.inboxId===m.id||r.correspondenceIds?.includes(m.id));
  return row?row.lane==='decision'&&!row.acknowledged&&['high','critical'].includes(row.priority):m.priority==='high'&&!!m.actions?.length;
 });}
 return t.priority==='high'; // Unknown urgent systems are never silently discarded.
}
function SFDaily(ctx){
 const s=ctx.state;if(!s.player.companyId)return;
 for(const e of Object.values(s.tables.events))if(SFOwnShow(s,e)&&e.streamlinedPlan?.status==='approved')SFPlanStep(ctx,e);
 PWDaily(ctx);
 CIDaily(ctx);
 CIStaffDaily(ctx);
 SRDaily(ctx);
 QFDaily(ctx);
 HBDaily(ctx);
 LGDaily(ctx);
 FLDaily(ctx);
 PDDaily(ctx);
 INDaily(ctx);
 FRDaily(ctx);
 PSDaily(ctx);
 KODaily(ctx);
 CHDaily(ctx);
 WIDaily(ctx);
 TRDaily(ctx);
 GRDaily(ctx);CQDaily(ctx);
 BTDaily(ctx);
 RLDaily(ctx);
 AMDaily(ctx);
 APDaily(ctx);
 PCDaily(ctx);
 SMDaily(ctx);
 RSDaily(ctx);
 ADDaily(ctx);
 BZDaily(ctx);
 FXDaily(ctx);
}
function SFRegister(){
 ke('AcknowledgeDeskItem',{validate(s,c){const row=SFDesk(s).all.find(r=>r.key===c.key);if(!row||row.signature!==c.signature)return[SFError('This issue changed. Read its current state first.')];if(row.blocking||row.priority==='critical')return[SFError('Blocking decisions cannot be postponed.')];return [];},apply(ctx,c){const s=ctx.state,row=SFDesk(s).all.find(r=>r.key===c.key),d=SFWrite(s);d.ack[c.key]={signature:row.signature,day:s.clock.day,title:row.title,priority:row.priority,stage:row.stage};if(c.key.startsWith('camp:')&&s.tables.camps[c.key.slice(5)]){const k=s.tables.camps[c.key.slice(5)];CMLeave(s,k);if(!k.visit&&CVLive(s,k))k.visit={day:s.clock.day,last:s.clock.day,fixed:{},notes:[],left:CVIssues(s,k).map(i=>i.key)};}const keys=Object.keys(d.ack);if(keys.length>400)for(const k of keys.slice(0,keys.length-400))delete d.ack[k];ctx.note(c.key.startsWith('camp:')?'Left. It will not be raised again this camp.':'Left. It only comes back if it gets more serious or time is running out.');}});
 ke('ApproveShowPlan',{validate:SFPlanErrors,apply(ctx,c){const s=ctx.state,e=s.tables.events[c.eventId],q=SFShowQuote(s,e);e.streamlinedPlan={version:1,status:'approved',fingerprint:q.fingerprint,totalCeiling:c.totalCeiling,supportCeiling:c.supportCeiling,announce:c.announce===true,confirm:c.confirm===true,approvedDay:s.clock.day,staffId:q.staff.id,boutIds:e.boutIds.slice(),actions:[],reason:'Authorised for this named card and venue only.'};SFPlanStep(ctx,e);ctx.note('Show authority recorded. Fight offers and new commercial deals still need your approval.');}});
 ke('PauseShowPlan',{validate(s,c){return SFOpenShow(s,s.tables.events[c.eventId])?[]:[SFError('This show is not open.')];},apply(ctx,c){SFPlanPause(ctx,ctx.state.tables.events[c.eventId],'You paused the plan. Existing signed commitments still apply.');}});
 ke('RunShowPlan',{validate(s,c){return SFOpenShow(s,s.tables.events[c.eventId])?[]:[SFError('This show is not open.')];},apply(ctx,c){SFPlanStep(ctx,ctx.state.tables.events[c.eventId]);}});
 ke('ApproveCampPlan',{validate:SFCampPlanErrors,apply(ctx,c){const s=ctx.state,camp=s.tables.camps[c.campId];if(c.focus!=='trainer'&&c.focus!==camp.focus)rA(ctx,{type:'SetCampTrainingFocus',campId:camp.id,focus:c.focus});if(c.resource!=='none')FMXBuild(ctx,{campId:camp.id,action:c.resource});camp.streamlinedPlan={day:s.clock.day,focus:c.focus,resource:c.resource,ceiling:c.ceiling};ctx.note('Camp plan agreed. Routine training continues without weekly approvals; no conversation or free performance bonus was added.');}});
 ke('SetNextObjective',{validate(s,c){const f=s.tables.fighters[c.fighterId];if(!FMXIsOwn(s,f))return[SFError('Choose a fighter in your stable.')];if(!['recover','develop','longer','rankings','activity'].includes(c.objective))return[SFError('Choose a displayed career objective.')];if(c.eventId&&s.tables.events[c.eventId]?.status!=='completed')return[SFError('Review the completed show first.')];return [];},apply(ctx,c){const s=ctx.state;SFWrite(s).objectives[c.fighterId]={kind:c.objective,day:s.clock.day,eventId:c.eventId};ctx.note('Provisional objective saved for your next matchmaking review. This is not a promise, booking or title guarantee.');}});
 ke('AcknowledgeShowReview',{validate(s,c){const e=s.tables.events[c.eventId];return e?.status==='completed'&&(SFOwnShow(s,e)||e.boutIds.some(id=>FNMyBout(s,s.tables.bouts[id])))?[]:[SFError('There is no completed stable show to review.')];},apply(ctx,c){SFWrite(ctx.state).reviews[c.eventId]={day:ctx.state.clock.day};}});
 // Saved daily review uses the native calendar, without fast-forwarding the world.
 it('streamlined_review',(ctx)=>{SFDaily(ctx);ae(ctx.state,'streamlined_review',ctx.state.clock.day+1,{});const row=SFDesk(ctx.state).decision.find(r=>!r.acknowledged&&!r.key.startsWith('payment:')&&['high','critical'].includes(r.priority));return row?{priority:row.priority,reason:row.title,streamlinedKey:row.key,inboxItemIds:row.inboxId?[row.inboxId]:[]}:undefined;});
 ke('InitialiseStreamlined',{validate(s){return td(s)},apply(ctx){SFWrite(ctx.state);SRDaily(ctx);if(!ctx.state.queue.some(j=>j.kind==='streamlined_review'))ae(ctx.state,'streamlined_review',ctx.state.clock.day+1,{});}});
}
