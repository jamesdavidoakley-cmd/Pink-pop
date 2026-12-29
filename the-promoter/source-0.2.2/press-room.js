/* The Promoter 0.1.6 — Media room and decision-first calendar.
 * Outlet names/format inspiration researched in docs/MEDIA_SOURCES.md.
 * All dialogue, thresholds, coverage weights and consequences are authored
 * simulation mechanics, not real quotes, outlet policies or endorsements.
 * All persistent changes go through engine commands/scheduled handlers.
 */
function PRData(s){return s.player.mediaDesk??{version:1,policy:{},slots:{},history:[]};}
function PRWrite(s){return s.player.mediaDesk??= {version:1,policy:{attendance:'ask',stopOnMedia:true,frequency:'key'},slots:{},history:[]};}
function PRPolicy(s){return {attendance:'ask',stopOnMedia:true,frequency:'key',...PRData(s).policy};}
function PRFlow(s){return s.player.flow?.pace??'decisions';}
function PRFail(message){return {code:'media_invalid',message,blockedBy:'media room'};}
function PRDerivedRules(s,b,rounds){
  if(!Number.isInteger(rounds)||!FPRounds(s,b.fighterAId,b.titleIds??[]).includes(rounds))return undefined;
  const minutes=s.tables.fighters[b.fighterAId]?.sex==='F'?2:3;
  const template=Object.values(s.tables.rulesets).filter(r=>r.roundMinutes===minutes&&r.id.startsWith('rs_dev_')).sort((a,b)=>Math.abs(a.scheduledRounds-rounds)-Math.abs(b.scheduledRounds-rounds))[0]
    ??Object.values(s.tables.rulesets).find(r=>r.roundMinutes===minutes);
  return template?{...structuredClone(template),id:`rs_proposed_${rounds}_${minutes}`,name:`${rounds} rounds × ${minutes} minutes (game proposal)`,scheduledRounds:rounds}:undefined;
}
function PRInstallRules(s,b,rounds){const r=FPRules(s,b,rounds);if(!r)throw new $e('rounds','This distance is unavailable.');s.tables.rulesets[r.id]??=r;return r;}
function PROutlets(){return [
 {id:'press_local',name:'Local sports desk',kind:'Local press',start:1960,weight:.55,fictional:true},
 {id:'press_tv',name:'Television sports desk',kind:'TV interview',start:1960,weight:.9,fictional:true},
 {id:'press_ifl',name:'iFL TV',kind:'Digital boxing interview',start:2010,weight:1.05,url:'https://www.ifltv.com/'},
 {id:'press_secondsout',name:'Seconds Out',kind:'Boxing media',start:2006,weight:.95,url:'https://www.secondsout.com/interviews/'},
 {id:'press_sky',name:'Sky Sports',kind:'TV interview',start:1991,weight:1.25,url:'https://www.skysports.com/boxing/video/30998/13112341/the-best-of-tyson-furys-epic-press-conference-these-are-facts'},
 {id:'press_dazn',name:'DAZN Boxing',kind:'Streaming interview',start:2018,weight:1.25,url:'https://www.dazn.com/'}
];}
function PRHeadliner(s,e){
 const candidates=e.boutIds.map(id=>s.tables.bouts[id]).filter(b=>b&&['contracted','scheduled'].includes(b.status)&&(s.tables.fighters[b.fighterAId]?.promoterCompanyId===s.player.companyId||s.tables.fighters[b.fighterBId]?.promoterCompanyId===s.player.companyId));
 return candidates.sort((a,b)=>(['headline','co_headline','chief_support','undercard','preliminary'].indexOf(a.position??'undercard')-['headline','co_headline','chief_support','undercard','preliminary'].indexOf(b.position??'undercard'))||a.id.localeCompare(b.id))[0];
}
function PROwnUpcoming(s,e){return e&&e.promoterCompanyId===s.player.companyId&&e.day>=s.clock.day&&!['cancelled','completed','in_progress'].includes(e.status);}
function PRPublic(e){return e.announcedDay!==undefined||e.ticketPlan?.onSaleDay!==undefined||e.status==='confirmed';}
function PRStageList(s){return [{key:'preview',label:'Fight-week preview',offset:7,questions:2},{key:'conference',label:'Final press conference',offset:2,questions:2},...(PRPolicy(s).frequency==='full'?[{key:'weighin',label:'Weigh-in flash interview',offset:1,questions:1}]:[])];}
function PRSlotValid(s,slot){
 const e=s.tables.events[slot.eventId],b=s.tables.bouts[slot.boutId];
 return !!(PROwnUpcoming(s,e)&&e.day===slot.eventDay&&PRPublic(e)&&b&&['contracted','scheduled'].includes(b.status)&&[b.fighterAId,b.fighterBId].includes(slot.fighterId)&&[b.fighterAId,b.fighterBId].includes(slot.opponentId)&&PRHeadliner(s,e)?.id===b.id);
}
function PRCancelSlot(s,slot,reason){slot.status='cancelled';slot.note=reason;slot.closedDay=s.clock.day;Rr(s,m=>m.pressSlotId===slot.id);Ve(s,'eventId',slot.eventId,x=>['press_invitation','press_deadline'].includes(x.kind)&&x.payload.pressSlotId===slot.id);}
function PRSync(ctx){
 const s=ctx.state,d=PRWrite(s),policy=PRPolicy(s);HMInitialise(ctx);let created=0;
 for(const slot of Object.values(d.slots))if(['scheduled','invited','partial'].includes(slot.status)&&(!PRSlotValid(s,slot)||slot.stage==='weighin'&&policy.frequency!=='full'))PRCancelSlot(s,slot,'The card/date or media plan changed. This invitation is no longer current.');
 for(const e of Object.values(s.tables.events).filter(e=>PROwnUpcoming(s,e)&&PRPublic(e))){
  const b=PRHeadliner(s,e);if(!b)continue;
  const fighterId=s.tables.fighters[b.fighterAId]?.promoterCompanyId===s.player.companyId?b.fighterAId:b.fighterBId,opponentId=fighterId===b.fighterAId?b.fighterBId:b.fighterAId;
  for(const stage of PRStageList(s)){
   const day=e.day-stage.offset;if(day<s.clock.day)continue;
   const key=`${e.id}|${e.day}|${stage.key}`;
   // A changed headliner can replace an unstarted invitation, never replay an answered stage.
   const existing=Object.values(d.slots).find(x=>x.key===key&&!(x.status==='cancelled'&&!x.answers?.length));if(existing)continue;
   const slot={id:W(s,'press'),key,eventId:e.id,eventDay:e.day,boutId:b.id,fighterId,opponentId,stage:stage.key,label:stage.label,day,questionCount:stage.questions,status:'scheduled',answers:[]};d.slots[slot.id]=slot;
   const at=Math.max(Qt(day,660),s.clock.now+1);Bo(s,'press_invitation',at,{eventId:e.id,pressSlotId:slot.id});created++;
  }
 }
 const closed=Object.values(d.slots).filter(x=>!['scheduled','invited','partial'].includes(x.status)&&!(x.answers??[]).some(a=>a.prediction&&!a.reviewed)).sort((a,b)=>(b.closedDay??b.day)-(a.closedDay??a.day)||b.id.localeCompare(a.id));
 for(const slot of closed.slice(180))delete d.slots[slot.id];
 if(d.history.length>300)d.history.splice(0,d.history.length-300);
 return created;
}
function PRChooseOutlet(s,slot){
 const all=PROutlets(),year=zt(slot.day),c=s.tables.companies[s.player.companyId],f=s.tables.fighters[slot.fighterId],score=c.standing?.score??30;
 const recognition=Math.max(0,...Object.values(f?.popularity.byMarket??{}).map(x=>x.recognition||0)),press=c.reputation.byAudience.press??50;
 const british=s.tables.countries[c.countryId]?.iso2==='GB';
 let pool=all.filter(x=>x.start<=year&&(!['press_sky','press_dazn','press_tv'].includes(x.id)||score>=35||recognition>=55));
 if(slot.stage==='preview')pool=pool.filter(x=>!['press_sky','press_dazn','press_tv'].includes(x.id));
 if(slot.stage==='weighin'){const tv=pool.filter(x=>['press_sky','press_dazn','press_tv'].includes(x.id));if(tv.length)pool=tv;}
 if(score<18&&recognition<30)pool=pool.filter(x=>x.id==='press_local'||(british&&x.id==='press_ifl'));
 const rng=nt(s.meta.seed,`press-outlet:${slot.key}`);
 const chosen=rng.weighted(pool.length?pool:[all[0]],(pool.length?pool:[all[0]]).map(x=>{
  const trust=gi(s,x.id,c.id)?.trust??50;return Math.max(.1,(trust/50)*(x.id==='press_ifl'&&british?3:1)*(x.id==='press_local'&&score>40?.5:1));
 }));
 const rapport=gi(s,chosen.id,c.id)?.trust??50;
 return {...chosen,coverageWeight:chosen.weight*F(.55+rapport/100,.55,1.4)*F(.65+press/150,.55,1.3)};
}
function PRQuestionsLegacy(s,slot){
 const f=oe(s,slot.fighterId),o=oe(s,slot.opponentId),e=s.tables.events[slot.eventId],sold=e.sales.sold??0,cap=ur(s,e),ratio=cap?sold/cap:0;
 const question=(key,text,choices)=>({key,text,choices});
 const choice=(id,tone,quote,trade,effects,extra={})=>({id,tone,quote,trade,effects,...extra});
 const respect=choice('respect','Respectful',`${o} deserves respect. We have prepared ${f} for a proper fight, not a foregone conclusion.`,'Builds trust with the other camp; creates less excitement.',{press:2,own:1,opponent:4,manager:2,buzz:1}, {safe:true});
 const belief=choice('belief','Confident',`${f} belongs at this level. We expect to win, but the performance has to justify the talk.`,'Backs your fighter and sells the contest without a knockout guarantee.',{press:1,own:3,opponent:-1,buzz:2});
 const insult=choice('dismiss','Provocative',`${o} is being given a chance, not an even fight. There are levels to this and we will show them.`,'More attention; risks lasting resentment from the opposing fighter and manager.',{press:-1,own:2,opponent:-10,manager:-5,buzz:5,sponsors:-2});
 const prediction=choice('stoppage','Big prediction',`I am putting my name to it: ${f} wins by stoppage. We are not planning for the judges.`,'Bigger publicity now. The press will revisit this claim after the result.',{press:1,own:3,opponent:-4,manager:-1,buzz:4},{prediction:'stoppage'});
 const pre=question('contest',`What should people expect from ${f} against ${o}?`,[respect,belief,prediction,insult]);
 const final=question('pressure',`With fight night close, are you willing to put a prediction on the record?`,[
  choice('professional','Measured',`We have done the work. I will back ${f}, but I will not make promises on their behalf.`,'Protects your fighter from extra pressure; a quieter headline.',{press:1,own:2,opponent:1,buzz:.5},{safe:true}),prediction,insult,
  choice('no_prediction','Keep it private',`Predictions are not my job. You will get your answers when the bell goes.`,'Keeps the camps out of an argument, but gives the interviewer little to use.',{press:-2,own:1,buzz:0})]);
 const second=ratio<.4&&cap>0?question('tickets',`You have sold ${sold.toLocaleString('en-GB')} tickets for ${e.name}. Is the show connecting with fans?`,[
  choice('honest','Candid',`There is work to do. We need to earn the audience, and the fighters deserve our effort to bring people in.`,'Earns press trust; may cool the impression that this is a must-see sell-out.',{press:4,own:1,buzz:-1},{safe:true}),
  choice('sell','Sell the card',`Come for ${f}, stay for the whole card. We have priced it for people who want a real night of boxing.`,'A constructive sales pitch; modest publicity without inventing ticket numbers.',{press:1,own:2,buzz:3}),
  choice('attack_press','Challenge the press',`Perhaps cover the fights rather than looking for an empty seat. Your questions are becoming the story.`,'Creates a confrontational headline and damages your relationship with this outlet.',{press:-12,own:1,buzz:2,sponsors:-3})
 ]):question('coverage',`How will you work with the media through fight week?`,[
  choice('access','Open access',`Ask the difficult questions. We will give you proper answers and let the fighters have their say.`,'Improves press access and rapport; little immediate hype.',{press:4,own:0,buzz:1},{safe:true}),
  choice('protect','Protect the camp',`I will handle the interviews. ${f} needs to concentrate on the fight, not answer the same question all day.`,'Your fighter values the protection; the outlet gets less access.',{press:-2,own:4,buzz:0}),
  choice('attack_press','Confrontational',`Too much of the coverage is about clicks. Get the story right before asking us for more access.`,'May generate attention, but this outlet will remember the public criticism.',{press:-12,own:1,buzz:2,sponsors:-3})
 ]);
 return slot.questionCount===1?[final]:[slot.stage==='preview'?pre:final,second];
}
function PRBuzzFactor(s,e){const m=e?.mediaBuzz;if(!m)return 1;return 1+F(m.score*Math.pow(.965,Math.max(0,s.clock.day-m.day)),-12,18)/100;}
function PRAddBuzz(s,e,delta){const current=(PRBuzzFactor(s,e)-1)*100;e.mediaBuzz={score:Math.round(F(current+delta,-12,18)*100)/100,day:s.clock.day};delete e.sales.demandDay;delete e.sales.demandBase;}
function PRRapport(s,slot){return gi(s,slot.outlet?.id,s.player.companyId)?.trust??50;}
function PRInvite(ctx,slot){
 const s=ctx.state;if(slot.status!=='scheduled')return;
 if(!PRSlotValid(s,slot)){PRCancelSlot(s,slot,'The show is no longer available for this interview.');return;}
 slot.status='invited';slot.invitedDay=s.clock.day;slot.expiresDay=Math.min(slot.eventDay-1,s.clock.day+(slot.stage==='preview'?2:0));slot.outlet=PRChooseOutlet(s,slot);HMPrepare(ctx,slot);slot.questions=PRQuestions(s,slot);
 const p=PRPolicy(s);
 if(p.attendance==='delegate'){PRDelegate(ctx,slot);return;}
 if(p.attendance==='decline'){PRDecline(ctx,slot,false);return;}
 const item=ut(s,{category:'press',priority:'high',title:`${slot.outlet.name}: ${slot.label.toLowerCase()}`,body:[`${slot.outlet.kind} for ${s.tables.events[slot.eventId].name}. ${slot.questions.length} short question${slot.questions.length===1?'':'s'}; your own quotes can change press and fighter relationships.`,slot.questions[0].text,`Reply by ${Q(slot.expiresDay,'short')}, delegate a measured statement, or decline. Skipping without replying may cost press rapport.`],refs:{eventId:slot.eventId,fighterId:slot.fighterId},actions:[{key:'interview',label:'Enter interview',route:`/press?interview=${slot.id}`}],expiresDay:slot.expiresDay});
 item.pressSlotId=slot.id;slot.inboxId=item.id;ae(s,'press_deadline',slot.expiresDay+1,{eventId:slot.eventId,pressSlotId:slot.id},false,60);
 return {reason:`${slot.outlet.name} wants a ${slot.label.toLowerCase()}`,priority:'high',inboxItemIds:[item.id],pressSlotId:slot.id};
}
function PRChangeRelationship(ctx,actor,change,eventId){
 const s=ctx.state;if(!actor||!change)return 0;const before=gi(s,actor,s.player.companyId)?.trust??50;
 ye(ctx,actor,s.player.companyId,{trust:change,respect:change<0?Math.round(change/2):Math.round(change/3),resentment:change<0?Math.abs(change):change>1?-1:0},eventId);
 return (gi(s,actor,s.player.companyId)?.trust??50)-before;
}
function PRAnswerLegacy(ctx,slot,choice,delegated=false){
 const s=ctx.state,e=s.tables.events[slot.eventId],c=s.tables.companies[s.player.companyId],f=s.tables.fighters[slot.fighterId],opponent=s.tables.fighters[slot.opponentId];
 const q=slot.questions[slot.answers.length],effects=choice.effects,scale=delegated?.6:1,seed=nt(s.meta.seed,`media-reaction:${slot.key}:${q.key}:${choice.id}`);
 const sensitive=(opponent?.personality.embarrassmentSensitivity??50)>=65?1.3:1;
 const outlet=slot.outlet,mediaDelta=Math.round((effects.press??0)*scale),ownDelta=(effects.own??0)>0&&f.personality.mediaComfort<30&&['stoppage','dismiss'].includes(choice.id)?-2:Math.round((effects.own??0)*scale);
 const opponentDelta=Math.round((effects.opponent??0)*((effects.opponent??0)<0?sensitive:1)*scale),managerDelta=Math.round((effects.manager??0)*scale);
 const coverage=outlet.coverageWeight*(.85+seed.float()*.3),buzz=Math.round((effects.buzz??0)*coverage*scale*100)/100;
 const ev=ctx.emit('MediaQuotePublished',{actorIds:[c.id],entityIds:[e.id,f.id,opponent.id,outlet.id],payload:{pressSlotId:slot.id,question:q.key,quote:choice.quote,simulated:true},visibility:'public'});
 const actual={press:PRChangeRelationship(ctx,outlet.id,mediaDelta,ev.eventId),own:PRChangeRelationship(ctx,f.id,ownDelta,ev.eventId),opponent:PRChangeRelationship(ctx,opponent.id,opponentDelta,ev.eventId),manager:PRChangeRelationship(ctx,opponent.managerId,managerDelta,ev.eventId),buzz};
 c.reputation.byAudience.press=O((c.reputation.byAudience.press??50)+Math.round(mediaDelta*.35));
 if(effects.sponsors)c.reputation.byAudience.sponsors=O((c.reputation.byAudience.sponsors??50)+Math.round(effects.sponsors*scale));
 PRAddBuzz(s,e,buzz);
 for(const [actor,delta] of [[outlet.id,actual.press],[f.id,actual.own],[opponent.id,actual.opponent],[opponent.managerId,actual.manager]])if(actor&&delta){
  _e(ctx,{actorId:actor,subjectId:c.id,sourceEventId:ev.eventId,category:delta<0?'public_embarrassment':'support_given',interpretation:`Simulated ${outlet.name} interview: ${c.name} said “${choice.quote}”`,intensity:Math.round(F(delta*3,-70,40)),decayRule:delta<=-5?'slow':'normal'});
 }
 const answer={question:q.text,questionKey:q.key,choiceId:choice.id,quote:choice.quote,tone:choice.tone,effects:actual,day:s.clock.day,delegated,prediction:choice.prediction,eventId:ev.eventId};slot.answers.push(answer);slot.status=slot.answers.length>=slot.questions.length?'completed':'partial';
 if(slot.status==='completed'){
  slot.closedDay=s.clock.day;slot.delegated=delegated;Rr(s,m=>m.pressSlotId===slot.id);Ve(s,'eventId',e.id,x=>x.kind==='press_deadline'&&x.payload.pressSlotId===slot.id);
  const last=slot.answers[slot.answers.length-1];const strongest=slot.answers.find(a=>['stoppage','dismiss','attack_press'].includes(a.choiceId))??slot.answers[0];
  const news=Ye(ctx,{headline:`${outlet.name} / simulated: “${strongest.quote}”`,body:[`${c.name} · ${e.name} · ${slot.label}. Fictional game interview, not an actual report.`,...slot.answers.map(a=>`Your quote: “${a.quote}”`)],kind:'announcement',refs:{eventId:e.id,fighterIds:[f.id,opponent.id]},countryId:c.countryId});slot.newsId=news.id;
  PRWrite(s).history.push({slotId:slot.id,eventId:e.id,day:s.clock.day,outlet:outlet.name});
  const report=ut(s,{category:'press',priority:'low',title:`Media reaction: ${outlet.name}`,body:[`${slot.answers.length} quote${slot.answers.length===1?'':'s'} published for ${e.name}.`,...PRImpactLines(s,slot),`Media buzz adjusts the demand forecast, not guaranteed ticket sales or bank cash.`],refs:{eventId:e.id,fighterId:f.id},actions:[{key:'transcript',label:'Read transcript & reaction',route:`/press?interview=${slot.id}`}]});report.pressReportId=slot.id;
 }
 return answer;
}
function PRImpactLinesLegacy(s,slot){const total={press:0,own:0,opponent:0,manager:0,buzz:0};for(const a of slot.answers??[])for(const k of Object.keys(total))total[k]+=a.effects[k]??0;const sign=n=>`${n>0?'+':''}${Math.round(n*10)/10}`;return [`${slot.outlet?.name??'Media'} rapport ${sign(total.press)}; ${oe(s,slot.fighterId)} trust ${sign(total.own)}.`,`${oe(s,slot.opponentId)} trust ${sign(total.opponent)}${s.tables.fighters[slot.opponentId]?.managerId?`; their manager ${sign(total.manager)}`:''}.`,`Show media buzz ${sign(total.buzz)} points (decays over time).`];}
function PRDelegate(ctx,slot){const s=ctx.state,c=s.tables.companies[s.player.companyId];const staff=c.staffIds.map(id=>s.tables.people[id]).find(p=>p?.status==='active'&&p.roles.includes('press'));
 slot.handledBy=staff?`${staff.firstName} ${staff.lastName}`:'A measured company statement';
 while(slot.answers.length<slot.questions.length){const q=slot.questions[slot.answers.length];PRAnswer(ctx,slot,q.choices.find(c=>c.safe)??q.choices[0],true);}
 slot.delegated=true;ctx.note(`${slot.handledBy} handled ${slot.outlet.name}. The quotes and reactions are in the media room.`);
}
function PRDecline(ctx,slot,missed=false){const s=ctx.state;slot.status=missed?'expired':'declined';slot.closedDay=s.clock.day;slot.note=missed?'The interview window passed without a response.':'You declined this appearance.';
 const ev=ctx.emit('MediaInvitationClosed',{actorIds:[s.player.companyId],entityIds:[slot.eventId,slot.outlet.id],payload:{pressSlotId:slot.id,missed},visibility:'private'});
 PRChangeRelationship(ctx,slot.outlet.id,missed?-3:-1,ev.eventId);Rr(s,m=>m.pressSlotId===slot.id);Ve(s,'eventId',slot.eventId,x=>x.kind==='press_deadline'&&x.payload.pressSlotId===slot.id);
 // Earlier published quotes remain real, even if the follow-up was declined.
 if(slot.answers.length)slot.note+=' Your earlier quote remains on the record.';
 if(missed){const i=ut(s,{category:'press',priority:'low',title:`Missed interview: ${slot.outlet.name}`,body:[`${slot.note} Outlet rapport fell by up to 3 points.`, 'Turn on press stops or delegate interviews in the media room to avoid missing future windows.'],refs:{eventId:slot.eventId},actions:[{key:'media',label:'Open media room',route:'/press'}]});i.pressReportId=slot.id;}
}
function PRReviewPredictionsLegacy(ctx){
 const s=ctx.state,c=s.tables.companies[s.player.companyId];if(!c)return;
 for(const slot of Object.values(PRData(s).slots))for(const a of slot.answers??[]){
  if(!a.prediction||a.reviewed)continue;const b=s.tables.bouts[slot.boutId];
  if(!b||b.status==='cancelled'){a.reviewed=true;a.review='Fight cancelled; prediction not scored.';continue;}
  if(!b.result||!['completed','no_contest'].includes(b.status))continue;
  a.reviewed=true;if(b.result.outcome==='no_contest'){a.review='No contest; prediction not scored.';continue;}
  const won=b.result.outcome===(slot.fighterId===b.fighterAId?'A':'B'),correct=won&&['KO','TKO','RTD'].includes(b.result.method);
  const delta=correct?3:-6,ev=ctx.emit('MediaPredictionReviewed',{actorIds:[c.id],entityIds:[b.id,slot.outlet.id],payload:{pressSlotId:slot.id,correct},visibility:'public'});
  const actual=PRChangeRelationship(ctx,slot.outlet.id,delta,ev.eventId);c.reputation.byAudience.press=O((c.reputation.byAudience.press??50)+(correct?1:-2));
  a.review=`${correct?'Stoppage prediction delivered':'Stoppage prediction did not happen'}: ${b.result.method}. ${slot.outlet.name} rapport ${actual>0?'+':''}${actual}.`;
  _e(ctx,{actorId:slot.outlet.id,subjectId:c.id,sourceEventId:ev.eventId,category:correct?'promise_kept':'public_embarrassment',interpretation:`Simulated interview prediction revisited: ${a.review}`,intensity:correct?10:-18,decayRule:'slow'});
  const item=ut(s,{category:'press',priority:'normal',title:`On the record: ${slot.outlet.name} revisits your prediction`,body:[`You said: “${a.quote}”`,a.review],refs:{eventId:slot.eventId,fighterId:slot.fighterId},actions:[{key:'record',label:'Review your interview',route:`/press?interview=${slot.id}`}]});item.pressReportId=slot.id;
 }
}
function PRDaily(ctx){HMMaintain(ctx);const s=ctx.state;if(!s.player.companyId)return;PRSync(ctx);for(const slot of Object.values(PRData(s).slots))if(['invited','partial'].includes(slot.status)&&slot.expiresDay<s.clock.day)PRDecline(ctx,slot,true);PRReviewPredictions(ctx);}
function PRHooks(ctx,events){if(!ctx.state.player.companyId)return;if(events.some(e=>/^(Event|Bout|Venue|Booking)/.test(e.type)||e.type==='ContractExecuted')){PRSync(ctx);PRReviewPredictions(ctx);}}
function PRPending(s){return Object.values(PRData(s).slots).filter(x=>['invited','partial'].includes(x.status)&&x.expiresDay>=s.clock.day&&PRSlotValid(s,x)).sort((a,b)=>a.expiresDay-b.expiresDay||a.id.localeCompare(b.id));}
function PRSlotErrors(s,id){const slot=PRData(s).slots[id];if(!slot)return[PRFail('That interview was not found.')];if(!['invited','partial'].includes(slot.status))return[PRFail('This appearance is already closed or has not started.')];if(!PRSlotValid(s,slot))return[PRFail('The fight, date or headliner changed. This invitation is no longer current.')];if(slot.expiresDay<s.clock.day)return[PRFail('This interview’s reply window has closed.')];return td(s);}
function PRRegister(){
 HMRegister();Gd(PRHooks);
 ke('InitialiseMediaDesk',{validate(s){return td(s)},apply(ctx){PRWrite(ctx.state);PRSync(ctx);ctx.note('Media room ready. Future fight-week appearances will appear on your calendar.');}});
 ke('SetMediaPolicy',{validate(s,c){const errors=td(s);if(c.attendance!==undefined&&!['ask','delegate','decline'].includes(c.attendance))errors.push(PRFail('Choose ask, delegate or decline.'));if(c.frequency!==undefined&&!['key','full'].includes(c.frequency))errors.push(PRFail('Choose key appearances or full fight week.'));if(c.stopOnMedia!==undefined&&typeof c.stopOnMedia!=='boolean')errors.push(PRFail('Press stops must be on or off.'));return errors;},apply(ctx,c){const d=PRWrite(ctx.state);for(const k of ['attendance','frequency','stopOnMedia'])if(c[k]!==undefined)d.policy[k]=c[k];PRSync(ctx);if(c.attendance&&c.attendance!=='ask')for(const slot of PRPending(ctx.state))c.attendance==='delegate'?PRDelegate(ctx,slot):PRDecline(ctx,slot);}});
 ke('SetFlowPolicy',{validate(s,c){return ['decisions','custom'].includes(c.pace)?td(s):[PRFail('Choose a valid calendar pace.')]},apply(ctx,c){ctx.state.player.flow={...ctx.state.player.flow,pace:c.pace};}});
 ke('AnswerPress',{validate(s,c){const errors=PRSlotErrors(s,c.pressSlotId);if(errors.length)return errors;const slot=PRData(s).slots[c.pressSlotId];if(c.questionIndex!==slot.answers.length||!slot.questions[slot.answers.length]?.choices.some(x=>x.id===c.choiceId))return[PRFail('That answer is not a current choice. Review the next question.')];return [];},apply(ctx,c){const slot=PRData(ctx.state).slots[c.pressSlotId];PRAnswer(ctx,slot,slot.questions[slot.answers.length].choices.find(x=>x.id===c.choiceId));}});
 for(const [type,handler] of [['DelegatePress',PRDelegate],['DeclinePress',PRDecline]])ke(type,{validate(s,c){return PRSlotErrors(s,c.pressSlotId)},apply(ctx,c){handler(ctx,PRData(ctx.state).slots[c.pressSlotId]);}});
 it('press_invitation',(ctx,job)=>{const slot=PRData(ctx.state).slots[job.payload.pressSlotId];if(slot)return PRInvite(ctx,slot);});
 it('press_deadline',(ctx,job)=>{const slot=PRData(ctx.state).slots[job.payload.pressSlotId];if(slot&&['invited','partial'].includes(slot.status)){if(!PRSlotValid(ctx.state,slot))PRCancelSlot(ctx.state,slot,'The show changed.');else PRDecline(ctx,slot,true);}});
}

/* Continue and navigation never mutate simulation state outside commands. */
function PRFutureShows(s){return Object.values(s.tables.events).filter(e=>PROwnUpcoming(s,e)).sort((a,b)=>a.day-b.day||a.id.localeCompare(b.id));}
function PRRouteAfter(store,result){const s=store.state;if(!s)return;if(s.liveViewing){Zt('/live/'+s.liveViewing.eventId);return;}
 const stop=result?.interruption;if(!stop)return;
 if(stop.streamlinedKey){if(FWAskRow(s,stop.streamlinedKey))FWAsk.value={key:stop.streamlinedKey};Zt('/hub');return;}if(stop.pressSlotId){Zt('/press?interview='+stop.pressSlotId);return;}
 const msgs=(stop.inboxItemIds??[]).map(id=>s.tables.inbox[id]).filter(Boolean),m=msgs[0];
 if(m?.pressSlotId){Zt('/press?interview='+m.pressSlotId);return;}
 if(m?.refs.negotiationId){Zt('/negotiation/'+m.refs.negotiationId);return;}
 if(stop.eventId){Zt('/event/'+stop.eventId);return;}
 Zt(m?'/inbox?item='+m.id:'/inbox');
}
function PRStartJump(s,kind,date){
 if(kind==='ownfight'){const show=FNOwnFuture(s)[0];return show?{mode:'until',untilDay:Math.max(s.clock.day+1,show.day),maxDays:730}:undefined;}
 if(kind==='day')return{mode:'day'};
 if(kind==='week')return{mode:'until',untilDay:s.clock.day+7,maxDays:7};
 if(kind==='date')return Number.isInteger(date)&&date>s.clock.day&&date<=s.clock.day+365?{mode:'until',untilDay:date,maxDays:365}:undefined;
 const upcoming=PRFutureShows(s);
 if(kind==='show'){const show=upcoming[0];return show?{mode:'until',untilDay:Math.max(s.clock.day+1,show.day),maxDays:730}:undefined;}
 if(kind==='fightweek'){const show=upcoming.find(e=>e.day-7>s.clock.day);return show?{mode:'until',untilDay:show.day-7,maxDays:730}:undefined;}
 return{mode:'next_decision',maxDays:60};
}
async function PRContinue(kind='decision',date){
 const store=Te(),s=store.state;if(!s)return;
 if(store.busy.value||store.advancing.value||GMLocked()||store.readOnlyReason.value)return;
 if(s.liveViewing){store.continueOpen.value=false;return FNGlobalContinue();}
 if(kind==='decision'&&SMOn(s))return SMContinue();
 const blocks=Nh(s);if(blocks.length){store.continueOpen.value=false;Zt('/inbox?item='+blocks[0].id);store.toast('warning','Deal with the blocking item before advancing.');return;}
 const interview=PRPolicy(s).stopOnMedia&&PRPolicy(s).attendance==='ask'?PRPending(s)[0]:undefined;
 if(interview){store.continueOpen.value=false;Zt('/press?interview='+interview.id);store.toast('info','Answer, delegate or decline this interview before continuing.');return;}
 const deskItem=PRFlow(s)==='decisions'&&!SMOn(s)?SFDesk(s).decision.find(r=>!r.acknowledged&&['high','critical'].includes(r.priority)&&!r.key.startsWith('press:')):undefined;if(deskItem){store.continueOpen.value=false;FWAsk.value={key:deskItem.key};return;}const request=PRStartJump(s,kind,date);if(!request){store.toast('info',kind==='fightweek'?'No future fight-week start to jump to. Use +7 days or choose a date.':kind==='ownfight'?'No upcoming fight involving your stable is scheduled.':kind==='show'?'Plan a show first, or use +7 days.':'Choose a future date within the next year.');return;}
 store.continueOpen.value=false;
 const result=await store.advance(request);PRRouteAfter(store,result);return result;
}
function PRContinueButton({testid='continue',fab=false}){
 const store=Te(),s=Se(),advancing=store.advancing.value,progress=store.advanceProgress.value,locked=store.busy.value||!!store.readOnlyReason.value||GMLocked();
 return l('div',{class:`pr-continue-group${fab?' pr-floating':''}`,children:[l('button',{type:'button',class:'btn btn-primary',disabled:locked&&!advancing,'data-testid':testid,'data-advancing':advancing,onClick:()=>advancing?store.cancelAdvance():PRContinue('decision'),title:advancing?'Stop at the next safe checkpoint':'Continue to the next important decision · Space',children:advancing?`Stop${progress?' · '+progress.daysDone+'d':''}`:s?.liveViewing?(s.pendingTraces[s.liveViewing.boutId]?.rounds.length<=s.liveViewing.publishedRound?FNNextLabel(s,s.liveViewing.boutId):'Fight night →'):s&&SMOn(s)?SMLabel(s):'Continue →'}),l('button',{type:'button',class:'btn pr-skip-menu','aria-label':'Skip ahead options','aria-haspopup':'dialog','aria-expanded':store.continueOpen.value,'data-testid':testid+'-options',disabled:locked&&!advancing,onClick:()=>{store.continueOpen.value=true},children:'▾'})]});
}
function PRContinueSheet(){const store=Te(),s=Se(),[date,setDate]=z(undefined);if(!s)return null;const close=()=>{store.continueOpen.value=false},busy=store.advancing.value,progress=store.advanceProgress.value,show=PRFutureShows(s)[0];
 return l(Yt,{open:store.continueOpen.value,onClose:close,title:'Continue / skip ahead',testid:'continue-sheet',size:'sm',children:l('div',{class:'pr-skip-sheet',children:[l('p',{class:'muted',children:`${Q(s.clock.day,'long')} · Move through routine days, stop for decisions.`}),busy?l('div',{class:'stack',children:[l(Vp,{value:progress?.daysDone??0,max:progress?.daysTotal??1,label:'Advancing',indeterminate:!progress}),l('p',{children:progress?`${Q(progress.day)} · ${progress.daysDone} / ${progress.daysTotal} days`:'Starting…'}),l('button',{class:'btn',onClick:()=>store.cancelAdvance(),'data-testid':'continue-cancel',children:'Stop at the next safe checkpoint'})]}):l('div',{class:'pr-jump-grid',children:[['decision','Next decision','continue-next'],['day','One day','continue-day'],['week','Skip 7 days','continue-week'],['fightweek','Next fight week','continue-fightweek'],['show','Next own show','continue-show'],['ownfight','Next fight involving my stable','continue-ownfight']].map(([key,label,id])=>l('button',{class:`btn${key==='decision'?' btn-primary':''}`,'data-testid':id,onClick:()=>PRContinue(key),children:label},key))}),!busy&&l('div',{class:'card card-tight',children:[l(ha,{label:'Advance to date',value:date,onChange:setDate,min:s.clock.day+1,max:s.clock.day+365,around:s.clock.day}),l('button',{class:'btn btn-block',disabled:!date,onClick:()=>PRContinue('date',date),'data-testid':'continue-until',children:date?`Continue to ${Q(date,'short')}`:'Choose a date'})]}),l('div',{class:'pr-stop-note',children:[l('strong',{children:'Important stops remain active'}),l('p',{children:'Critical decisions, important offers and your own live fight nights still interrupt a jump. Routine reports collect in your inbox. Press stops are optional; missed invitations can affect rapport.'}),l('a',{href:J('/press'),onClick:close,children:'Media attendance and calendar settings →'})]}),show&&l('p',{class:'small muted',children:`Next show: ${show.name} · ${Q(show.day)}`})]})});}
function PRBriefingStrip(){
 const s=Se(),store=Te();if(!s)return null;
 const pending=PRPending(s),show=PRFutureShows(s)[0],slots=Object.values(PRData(s).slots).filter(x=>['scheduled','invited','partial'].includes(x.status)).sort((a,b)=>a.day-b.day),busy=store.busy.value||store.advancing.value||GMLocked();
 const next=slots[0],day=s.clock.day;
 return l('section',{class:'pr-flow-strip','data-testid':'flow-strip',children:[
  l('div',{class:'pr-flow-title',children:[l('div',{children:[l('span',{class:'ux-eyebrow',children:'THE WEEK AHEAD'}),l('h2',{children:pending.length?'The media are waiting':next?'Your next appearance':show?'Build towards fight night':'Your next move'}),l('p',{children:pending.length?`${pending[0].outlet.name} · ${pending[0].questions.length-pending[0].answers.length} short answer${pending[0].questions.length-pending[0].answers.length===1?'':'s'} left`:next?`${Q(next.day,'short')} · ${next.label}`:show?`${show.name} · ${Q(show.day,'short')}`:'Make the next decision or move through routine days.'})]}),l('div',{class:'pr-flow-actions',children:[pending.length?l('a',{class:'btn btn-primary',href:J('/press?interview='+pending[0].id),children:'Enter interview →'}):l('button',{class:'btn btn-primary',disabled:busy,onClick:()=>PRContinue('decision'),'data-testid':'flow-next',children:'Next decision →'}),l('button',{class:'btn btn-sm',disabled:busy,onClick:()=>PRContinue('week'),'data-testid':'flow-week',children:'+7 days'}),l('a',{class:'btn btn-sm btn-ghost',href:J('/press'),children:'Media room'})]})]}),
  l('div',{class:'pr-week-grid',role:'list','aria-label':'Next seven days',children:Array.from({length:7},(_,i)=>{const d=day+i,media=slots.filter(x=>x.day===d),events=PRFutureShows(s).filter(e=>e.day===d);return l('div',{class:`pr-week-day${i===0?' today':''}${media.length||events.length?' has-item':''}`,role:'listitem',children:[l('span',{children:Q(d,'medium').split(' ').slice(0,2).join(' ')}),media.length?l('a',{href:J('/press'+(media[0].status!=='scheduled'?'?interview='+media[0].id:'')),children:media[0].label}):events.length?l('a',{href:J('/event/'+events[0].id),children:'Fight night'}):l('small',{class:'muted',children:i===0?'Today':'Routine day'})]},d);})}),
  store.advancing.value&&l('div',{class:'pr-advance-inline',role:'status',children:[l('span',{children:store.advanceProgress.value?`Advancing · ${Q(store.advanceProgress.value.day)} · ${store.advanceProgress.value.daysDone} days`:'Advancing…'}),l('button',{class:'btn btn-sm',onClick:()=>store.cancelAdvance(),children:'Stop'})]})
 ]});
}
function PRDelta({value,label}){return l('span',{class:`pr-impact ${value>0?'positive':value<0?'negative':'neutral'}`,children:`${label} ${value>0?'+':''}${Math.round(value*10)/10}`});}
function PRReactionLegacy({s,slot,answer}){const a=answer.effects;return l('div',{class:'pr-reaction','data-testid':'press-reaction',children:[l('span',{class:'ux-eyebrow',children:'THE REACTION'}),l('div',{class:'pr-impact-row',children:[l(PRDelta,{label:slot.outlet.name+' rapport',value:a.press}),l(PRDelta,{label:s.tables.fighters[slot.fighterId]?.lastName+' trust',value:a.own}),l(PRDelta,{label:s.tables.fighters[slot.opponentId]?.lastName+' trust',value:a.opponent}),a.manager!==0&&l(PRDelta,{label:'Their manager',value:a.manager}),l(PRDelta,{label:'Media buzz',value:a.buzz})]}),answer.prediction&&l('p',{class:'small warning-text',children:answer.review??'On the record: your stoppage prediction will be checked against the actual fight result.'})]});}
function PRTranscript({s,slot}){return l('div',{class:'pr-transcript',children:(slot.answers??[]).map((a,i)=>l('section',{children:[l('p',{class:'small muted',children:a.question}),l('blockquote',{children:`“${a.quote}”`}),l('p',{class:'small muted',children:`Your ${a.delegated?'delegated ':''}statement · ${Q(a.day,'short')}`}),l(PRReaction,{s,slot,answer:a})]},i))});}
function PRInterviewLegacy({s,slot}){
 const store=Te(),[pending,setPending]=z(false),[selected,setSelected]=z(null),[confirmDecline,setConfirmDecline]=z(false),question=slot.questions?.[slot.answers.length],active=PRSlotValid(s,slot)&&['invited','partial'].includes(slot.status)&&slot.expiresDay>=s.clock.day,busy=store.busy.value||store.advancing.value||pending||!!store.readOnlyReason.value;
 mi(()=>{setSelected(null);setConfirmDecline(false);},[slot.id,slot.answers.length]);
 const execute=async(command)=>{setPending(true);try{await store.execute(command,{silent:true});}finally{setPending(false);}};
 const e=s.tables.events[slot.eventId],f=s.tables.fighters[slot.fighterId],o=s.tables.fighters[slot.opponentId];
 return l('article',{class:'pr-interview','data-testid':'press-interview',children:[l('div',{class:'pr-studio-head',children:[l('div',{class:'pr-outlet-mark','aria-hidden':'true',children:slot.outlet.name==='iFL TV'?'iFL':slot.outlet.name==='Sky Sports'?'SKY':slot.outlet.name==='DAZN Boxing'?'DAZN':'PRESS'}),l('div',{children:[l('span',{class:'pr-sim-tag',children:'SIMULATED INTERVIEW'}),l('h2',{children:slot.outlet.name}),l('p',{children:`${slot.label} · ${e?.name??'Archived show'}`})]}),l('span',{class:'pr-live-tag',children:active?'ON THE RECORD':slot.delegated?'DELEGATED':he(slot.status)})]}),
 l('div',{class:'pr-fight-strip',children:[l('span',{children:f?`${f.firstName} ${f.lastName}`:'Your fighter'}),l('b',{children:'v'}),l('span',{children:o?`${o.firstName} ${o.lastName}`:'Opponent'}),l('small',{children:Q(slot.eventDay,'short')})]}),
 slot.answers.length>0&&l(PRTranscript,{s,slot}),
 active&&question?l('section',{class:'pr-question',children:[l('div',{class:'pr-question-meta',children:[l('span',{class:'ux-eyebrow',children:`QUESTION ${slot.answers.length+1} OF ${slot.questions.length}`}),l('span',{class:'small muted',children:`Reply by ${Q(slot.expiresDay,'short')}`})]}),l('h3',{children:question.text}),l('p',{class:'small muted',children:'Choose your words. Nothing is said until you press Publish quote.'}),l('div',{class:'pr-quote-options',role:'radiogroup','aria-label':'Your quote',children:question.choices.map(choice=>l('button',{type:'button',role:'radio','aria-checked':selected===choice.id,class:`pr-quote${selected===choice.id?' selected':''}`,disabled:busy,onClick:()=>setSelected(choice.id),'data-testid':'press-quote-'+choice.id,children:[l('span',{class:'pr-tone',children:choice.tone}),l('span',{class:'pr-quote-text',children:`“${choice.quote}”`}),l('small',{children:choice.trade})]},choice.id))}),l('div',{class:'pr-answer-footer',children:[l('button',{class:'btn btn-primary',disabled:busy||!selected,onClick:()=>execute({type:'AnswerPress',pressSlotId:slot.id,questionIndex:slot.answers.length,choiceId:selected}),'data-testid':'press-publish',children:pending?'Publishing…':'Publish quote →'}),l('button',{class:'btn',disabled:busy,onClick:()=>execute({type:'DelegatePress',pressSlotId:slot.id}),'data-testid':'press-delegate',children:slot.answers.length?'Delegate remaining answer':'Delegate a measured statement'}),l('button',{class:'btn btn-ghost',disabled:busy,onClick:()=>setConfirmDecline(!confirmDecline),'data-testid':'press-decline',children:'Decline interview…'})]}),confirmDecline&&l('div',{class:'pr-decline-confirm',children:[l('p',{children:'Declining costs up to 1 point of outlet rapport. Quotes already published stay on the record.'}),l('button',{class:'btn btn-danger btn-sm',disabled:busy,onClick:()=>execute({type:'DeclinePress',pressSlotId:slot.id}),'data-testid':'press-confirm-decline',children:'Confirm decline'}),l('button',{class:'btn btn-sm',onClick:()=>setConfirmDecline(false),children:'Keep interview'})]})]}):l('div',{class:'pr-interview-end',children:[l('h3',{children:slot.status==='completed'?'Interview complete':he(slot.status)}),l('p',{class:'muted',children:slot.note??(slot.delegated?`${slot.handledBy} dealt with this appearance.`:'Your statements and the actual relationship changes are recorded above.')}),l('div',{class:'pr-flow-actions',children:[l('button',{class:'btn btn-primary',disabled:busy,onClick:()=>PRContinue('decision'),'data-testid':'press-continue',children:'Continue to next decision →'}),l('a',{class:'btn',href:J('/press'),children:'Back to media room'}),e&&l('a',{class:'btn btn-ghost',href:J('/event/'+e.id+'?tab=tickets'),children:'Check ticket demand'})]})]}),
 l('p',{class:'pr-disclaimer',children:'Fictional questions, your chosen in-game quotes and simulated reactions. Real outlet names are used for atmosphere only; no affiliation or endorsement. These are not quotes from real journalists.'})]});
}
function PRMediaRoom(){
 const store=Te(),s=Se(),[view,setView]=z('desk');if(!s)return l(kn,{what:'the media room'});
 const d=PRData(s),policy=PRPolicy(s),pending=PRPending(s),slots=Object.values(d.slots),upcoming=slots.filter(x=>x.status==='scheduled').sort((a,b)=>a.day-b.day),archive=slots.filter(x=>!['scheduled','invited','partial'].includes(x.status)).sort((a,b)=>(b.closedDay??b.day)-(a.closedDay??a.day)||b.id.localeCompare(a.id)),id=vs.value.interview,selected=id?d.slots[id]:undefined,busy=store.busy.value||store.advancing.value||!!store.readOnlyReason.value;
 return l('section',{class:'screen pr-room','data-testid':'screen-press',children:[l('div',{class:'pr-room-heading',children:[l('div',{children:[l('span',{class:'ux-eyebrow',children:'THE PROMOTER / MEDIA & CALENDAR'}),l('h1',{children:'Make the headlines.'}),l('p',{class:'muted',children:'Short interviews. Long memories. You decide what goes on the record.'})]}),l('a',{class:'btn btn-sm',href:J('/inbox'),children:'Back to your office'})]}),
 vs.value.followup?l(HMFollowupDetail,{s,id:vs.value.followup}):selected?.outlet?l(PRInterview,{s,slot:selected},selected.id):l(V,{children:[id&&l(Me,{kind:'info',children:selected?'This appearance has not started. Continue to its scheduled date.':'This interview is no longer in the retained archive.'}),
 l('div',{class:'pr-room-summary',children:[l('div',{children:[l('strong',{children:pending.length}),l('span',{children:'Waiting for you'})]}),l('div',{children:[l('strong',{children:upcoming.length}),l('span',{children:'On the calendar'})]}),l('div',{children:[l('strong',{children:PRFlow(s)==='decisions'?'Decision-first':'Custom'}),l('span',{children:'Calendar pace'})]}),l('div',{children:[l('strong',{children:policy.attendance==='ask'?'You speak':policy.attendance==='delegate'?'Delegated':'Declined'}),l('span',{children:'New invitations'})]})]}),
 l('div',{class:'pr-desk-tabs',role:'group','aria-label':'Media room sections',children:[['desk','Press diary'],['relationships','Media relationships'],['voices','Around the microphones'],['archive','Interview archive'],['settings','Attendance & pace']].map(([k,label])=>l('button',{class:'btn btn-sm'+(view===k?' btn-primary':' btn-ghost'),'aria-pressed':view===k,onClick:()=>setView(k),'data-testid':'press-tab-'+k,children:label},k))}),
 view==='desk'&&l('div',{class:'pr-diary',children:[pending.length>0&&l('section',{children:[l('h2',{children:'Your next media decision'}),...pending.map(slot=>l('a',{class:'pr-invitation',href:J('/press?interview='+slot.id),'data-testid':'press-invite-'+slot.id,children:[l('span',{class:'pr-invite-indicator','aria-hidden':'true',children:'◉'}),l('div',{children:[l('span',{class:'ux-eyebrow',children:slot.outlet.kind}),l('h3',{children:slot.outlet.name}),l('p',{children:`${s.tables.events[slot.eventId]?.name} · ${slot.label}`}),l('small',{children:`${slot.questions.length-slot.answers.length} answer${slot.questions.length-slot.answers.length===1?'':'s'} left · by ${Q(slot.expiresDay,'short')}`})]}),l('span',{class:'pr-invite-enter',children:'Enter interview →'})]},slot.id))]}),
 !pending.length&&l('div',{class:'pr-empty',children:[l('h2',{children:'No microphone waiting.'}),l('p',{children:upcoming.length?'Your appearances are booked below. Continue to the next decision or skip a week.':'Secure a venue, open ticket sales and get a fight signed. The next available fight-week slots will then appear here.'}),l('div',{class:'pr-flow-actions',children:[l('button',{class:'btn btn-primary',disabled:busy,onClick:()=>PRContinue('decision'),children:'Continue →'}),l('a',{class:'btn',href:J('/events'),children:'Open your shows'})]})]}),
 upcoming.length>0&&l('section',{class:'pr-upcoming',children:[l('div',{class:'pr-section-heading',children:[l('h2',{children:'Scheduled appearances'}),l('button',{class:'btn btn-sm',disabled:busy,onClick:()=>upcoming[0].day<=s.clock.day?PRContinue('day'):PRContinue('date',upcoming[0].day),children:'Go to next appearance'})]}),...upcoming.slice(0,12).map(slot=>l('div',{class:'pr-diary-row',children:[l('div',{class:'pr-date-tile',children:[l('strong',{children:gt(slot.day).day}),l('small',{children:Id(gt(slot.day).month,true)})]}),l('div',{children:[l('strong',{children:slot.label}),l('p',{class:'small muted',children:`${s.tables.events[slot.eventId]?.name} · ${slot.questionCount} question${slot.questionCount===1?'':'s'}`})]}),l('span',{class:'pr-day-away',children:slot.day===s.clock.day?'Today':`${slot.day-s.clock.day}d`})]},slot.id))]}),
 l('div',{class:'pr-explainer',children:[l('strong',{children:'Publicity is not a magic money button.'}),l('p',{children:'Strong quotes can lift or damage the demand forecast. Sales still depend on the card, prices, local audience and capacity. Rival fighters and their managers remember slights; press trust affects future coverage and your broader reputation. A stoppage prediction is checked after the fight.'})]})]}),
 view==='voices'&&l(HMVoices,{s}),view==='relationships'&&l(HMJournalists,{s}),view==='relationships'&&l('div',{class:'pr-outlet-grid',children:PROutlets().filter(o=>o.start<=zt(s.clock.day)).map(outlet=>{const r=gi(s,outlet.id,s.player.companyId),trust=r?.trust??50,count=slots.filter(x=>x.outlet?.id===outlet.id&&x.answers.length).length;return l('article',{class:'card pr-outlet',children:[l('span',{class:'ux-eyebrow',children:outlet.kind}),l('h2',{children:outlet.name}),l('div',{class:'pr-rapport',children:[l('strong',{children:`${trust}/100`}),l('span',{children:trust>=65?'Good working relationship':trust<35?'Relationship strained':'Neutral / professional'})]}),l('progress',{value:trust,max:100,'aria-label':outlet.name+' rapport'}),l('p',{class:'small muted',children:`${r?.interactions??0} relationship interactions · ${count} retained interviews. Rapport and company standing affect simulated coverage.`}),l('small',{class:'muted',children:outlet.fictional?'Fictional outlet':'Real outlet name; all game interactions are fictional.'})]},outlet.id);})}),
 view==='archive'&&l('div',{class:'pr-archive',children:archive.length?archive.slice(0,60).map(slot=>l('article',{class:'pr-archive-row',children:[l('span',{class:'ux-eyebrow',children:`${Q(slot.closedDay??slot.day,'short')} · ${he(slot.status)}`}),l('h3',{children:slot.outlet?.name??slot.label}),l('p',{class:'muted',children:s.tables.events[slot.eventId]?.name??'Past show'}),slot.answers[0]&&l('blockquote',{children:`“${slot.answers[0].quote}”`}),slot.answers.some(a=>a.prediction)&&l('p',{class:'small warning-text',children:slot.answers.find(a=>a.prediction).review??'Prediction awaiting the result.'}),slot.outlet&&l('a',{class:'btn btn-sm',href:J('/press?interview='+slot.id),children:'Read transcript & reactions'}),slot.note&&l('small',{class:'muted',children:slot.note})]},slot.id)):l(Ce,{title:'No interviews yet',children:'Your quotes and the reactions will be kept here.'})}),
 view==='settings'&&l('div',{class:'pr-settings-grid',children:[l('section',{class:'card',children:[l('h2',{children:'Media attendance'}),l(Oe,{label:'New interview invitations',testid:'press-attendance',value:policy.attendance,onChange:attendance=>store.execute({type:'SetMediaPolicy',attendance},{silent:true}),options:[{value:'ask',label:'Ask me — I choose my quotes'},{value:'delegate',label:'Delegate measured statements'},{value:'decline',label:'Politely decline all appearances'}],help:'Changing to delegate or decline also handles invitations waiting now. Delegation uses safe statements and less publicity, not provocative quotes.'}),l(Oe,{label:'Fight-week diary',testid:'press-frequency',value:policy.frequency,onChange:frequency=>store.execute({type:'SetMediaPolicy',frequency},{silent:true}),options:[{value:'key',label:'Key appearances — preview + final press conference'},{value:'full',label:'Full week — also include weigh-in flash interviews'}]}),l(Un,{label:'Stop the calendar for my interviews',value:policy.stopOnMedia,onChange:stopOnMedia=>store.execute({type:'SetMediaPolicy',stopOnMedia},{silent:true}),help:'With this off, interviews can pass unanswered. A missed window costs more rapport than a polite decline.'})]}),l('section',{class:'card',children:[l('h2',{children:'Calendar pace'}),l(Oe,{label:'Continue behaviour',testid:'flow-pace',value:PRFlow(s),onChange:pace=>store.execute({type:'SetFlowPolicy',pace},{silent:true}),options:[{value:'decisions',label:'Decision-first — important stops, routine reports collected'},{value:'custom',label:'Use my detailed interruption settings'}],help:'Critical items and live fight nights always stop. No calendar mode silently signs contracts or pays optional bills.'}),l('p',{children:'Space continues to the next important decision. The arrow beside Continue opens one-day, seven-day, show and date jumps.'}),l('a',{class:'btn btn-sm',href:J('/settings'),children:'Detailed interruptions →'})]})]}),
 l('details',{class:'pr-research-note',children:[l('summary',{children:'Real boxing media / fictional game dialogue'}),l('p',{children:'Formats draw on iFL TV interviews, Seconds Out coverage, television boxing interviews and published fight-week diaries: previews, press conferences and weigh-ins. Invitations, questions, quotes, numeric effects and availability thresholds here are invented game mechanics, not reports of actual conduct.'}),l('p',{children:'Journalists are fictional characters with authored personalities and memories. Their dialogue runs offline, not through a live language model. The game does not imply any broadcast contract or endorsement. Contemporary outlet names are gated by game date; earlier careers use local press or period television desks.'})]})]})]});
}
