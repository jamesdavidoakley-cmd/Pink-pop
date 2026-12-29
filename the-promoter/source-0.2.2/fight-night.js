/* The Promoter 0.1.8 — Fight Night.
   Authored simulation, not coaching/medical advice. One optional interaction per
   natural break. Original action/scorecards are immutable; future rounds are
   regenerated from the saved setup and identical seed with bounded plan changes.
   This layer never edits permanent fighter attributes or overrides a stoppage. */
function FNPolicy(s){return {view:'own',cornerPrompts:true,...s?.player?.fightNight};}
function FNMyBout(s,b){return !!b&&[b.fighterAId,b.fighterBId].some(id=>s.tables.fighters[id]?.promoterCompanyId===s.player.companyId);}
function FNTrace(s,b,setup,live){const t=VF(setup);if(live&&FNMyBout(s,b)){t.ringsideSetup=structuredClone(setup);t.ringsideAdvice=[];t.ringsideVersion=1;t.ringsideRevision=0;}return t;}
function FNWatchEvent(s,e){
 const p=s.player,i=p.interruptions,bouts=Ht(s,e),own=bouts.some(b=>FNMyBout(s,b));
 const followed=bouts.some(b=>p.watchedFighterIds.includes(b.fighterAId)||p.watchedFighterIds.includes(b.fighterBId));
 if(FNPolicy(s).view==='own')return !!(own&&i.stopOnOwnBouts || i.stopOnWatchedEvents&&(e.watched||followed));
 return !!(i.stopOnOwnBouts&&(own||Fo(e,p.companyId))||i.stopOnWatchedEvents&&(e.watched||followed));
}
function FNSkipUnowned(ctx,force=false){
 const s=ctx.state;if(!force&&FNPolicy(s).view!=='own')return;
 let count=0;
 // Finite queue. Finish normally, retaining purses, records and settlement.
 while(s.liveViewing){const id=s.liveViewing.boutId,b=s.tables.bouts[id];if(FNMyBout(s,b))break;
  const errors=q_(s,id);if(errors.length){ctx.note('Could not skip this bout: '+errors[0].message);break;}
  Z_(ctx,id);count++;if(count>200)throw Error('Invalid fight-night queue');
 }
 if(count)ctx.note(`${count} supporting bout${count===1?'':'s'} ran in the background. Results and payments still count.`);
}
function FNOpportunity(s,b,trace,round){
 if(!b||!trace||!FNMyBout(s,b)||!Number.isInteger(round)||round<=0||round>=b.scheduledRounds||round>=trace.result.round)return undefined;
 const row=trace.rounds.find(x=>x.round===round);if(!row)return undefined;
 const wide=(row.unofficial?.a===10&&row.unofficial?.b<=8)||(row.unofficial?.b===10&&row.unofficial?.a<=8);
 if(round%4!==0&&!wide)return undefined;
 return {round,wide,score:wide?`${row.unofficial.a}–${row.unofficial.b}`:undefined,
   label:wide?`An apparent ${row.unofficial.a}–${row.unofficial.b} round`:`Round ${round} interval`,
   reason:wide?'Your ringside assessment, not the judges’ private cards.':'A chance to check in after four more rounds.'};
}
function FNHandled(b,round){return (b?.ringsideMoments??[]).some(x=>x.round===round);}
function FNShouldPause(s,boutId,trace,round){const b=s?.tables.bouts[boutId];return !!(s?.liveViewing?.boutId===boutId&&FNPolicy(s).cornerPrompts&&!FNHandled(b,round)&&FNOpportunity(s,b,trace,round));}
function FNOptions(s,b,side,target){
 const f=s.tables.fighters[side==='A'?b.fighterAId:b.fighterBId],trainer=f?.trainerId?s.tables.people[f.trainerId]:undefined;
 const first=f?.firstName??'your fighter',coach=trainer?to(trainer):'the corner';
 const fighter=target==='fighter';
 return [
  {id:'calm',label:'Reassure',quote:fighter?`Take a breath, ${first}. Listen to ${trainer?trainer.firstName:'your corner'}. There is time to do this properly.`:`Can you settle ${first} down? No panic — give them one clear instruction.`},
  {id:'trust',label:'Back the corner',quote:fighter?`Trust ${coach}. Stick with the plan you prepared together.`:`You know ${first} better than I do. I am backing your judgement.`},
  {id:'pace',label:'Ask for more urgency',quote:fighter?`Can you lift the work rate next round? Make them work for every minute.`:`Can we raise the tempo next round, without throwing the plan away?`},
  {id:'smart',label:'Ask for a reset',quote:fighter?`Make them reset. You do not have to answer every exchange.`:`Can you get ${first} boxing with a bit more space, rather than trading?`},
  {id:'challenge',label:'Challenge them',quote:fighter?`This is your opportunity, ${first}. Do not let it drift away from you.`:`We need a response. I need to see something different next round.`}
 ];
}
function FNAdviceErrors(s,c){
 const e=[],live=s.liveViewing,b=s.tables.bouts[c.boutId],t=s.pendingTraces[c.boutId];
 if(!live||live.boutId!==c.boutId)return[fe('ringside_not_live','This is not the live fight. Replays cannot change a career.')];
 if(!Number.isInteger(c.round)||live.publishedRound!==c.round||!FNOpportunity(s,b,t,c.round))return[fe('ringside_interval','Speak only at the current eligible interval, while the fight is still in progress.')];
 if(FNHandled(b,c.round))return[fe('ringside_done','You have already used or passed this interval.')];
 if(c.choice==='leave')return e;
 if(!['A','B'].includes(c.side)||s.tables.fighters[c.side==='A'?b.fighterAId:b.fighterBId]?.promoterCompanyId!==s.player.companyId)e.push(fe('ringside_fighter','Choose a fighter you promote.'));
 if(!['corner','fighter'].includes(c.target))e.push(fe('ringside_target','Choose the corner or your fighter.'));
 if(!FNOptions(s,b,c.side,c.target).some(x=>x.id===c.choice))e.push(fe('ringside_choice','Choose one of the available remarks.'));
 return e;
}
function FNMakeAdvice(s,b,c){
 const f=s.tables.fighters[c.side==='A'?b.fighterAId:b.fighterBId],coach=f.trainerId?s.tables.people[f.trainerId]:undefined;
 const p=f.personality,trust=gi(s,f.id,s.player.companyId)?.trust??50;
 const rng=nt(s.meta.seed,`ringside:${b.id}:${c.round}:${c.side}:${c.target}:${c.choice}`);
 const receptive=F(.46+(trust-50)/220+(p.discipline-50)/380-(p.autonomyDesire-50)/260+(c.target==='corner'?.1:0),.12,.83);
 let response=rng.float()<receptive?'heard':'ignored';
 const blunt=c.choice==='challenge',overstep=c.target==='fighter'&&p.autonomyDesire>65;
 if(blunt&&rng.float()<.23+p.embarrassmentSensitivity/250||overstep&&rng.float()<.22)response='unsettled';
 const effect={side:c.side,round:c.round,plan:{},momentum:0},deltas={},coachDeltas={};
 if(response==='heard'){
  if(c.choice==='calm'){effect.momentum=.025;effect.plan={risk:-3,pace:-2};deltas.trust=1;}
  if(c.choice==='trust'){effect.momentum=.01;coachDeltas.trust=1;}
  if(c.choice==='pace')effect.plan={pace:6,pressure:4,risk:3};
  if(c.choice==='smart')effect.plan={range:6,risk:-5,pressure:-3};
  if(blunt){effect.plan={pace:4,risk:3};effect.momentum=.015;if(p.embarrassmentSensitivity<45)deltas.respect=1;}
 }else if(response==='unsettled'){
  effect.momentum=-.03;effect.plan={risk:blunt?4:1};deltas.trust=-2;deltas.resentment=2;
 }else if(blunt&&p.embarrassmentSensitivity>65){deltas.respect=-1;deltas.resentment=1;}
 if(overstep&&coach&&c.choice!=='trust'&&response!=='ignored'){coachDeltas.trust=-1;coachDeltas.resentment=1;}
 const name=f.firstName,coachName=coach?coach.firstName:'The trainer';
 const reply=response==='heard'?(c.target==='corner'?`${coachName} acknowledges the point and works it into the next instruction. The fighter still has to carry it out.`:`${name} acknowledges you, then turns back to the corner. Whether it works will depend on the next round.`):response==='ignored'?(c.target==='corner'?`${coachName} hears you, but stays with the plan. There is no clear change.`:`${name} is concentrating on the corner. You cannot tell whether the remark registered.`):(c.target==='corner'?`The exchange interrupts the corner’s rhythm. ${name} looks between you and the trainer, unsure whose instruction to follow.`:`${name} looks irritated by the interruption. It has not landed as intended.`);
 return {id:`${b.id}:${c.round}`,round:c.round,side:c.side,target:c.target,choice:c.choice,fighterId:f.id,trainerId:coach?.id,
   day:s.clock.day,quote:FNOptions(s,b,c.side,c.target).find(x=>x.id===c.choice).quote,response,reply,effect,deltas,coachDeltas};
}
function FNApplyRoundAdvice(sim){
 if(sim.end)return;
 for(const a of sim.setup.ringsideAdvice??[]){if(a.round!==sim.round)continue;const boxer=a.side==='A'?sim.A:sim.B;
  for(const [key,delta] of Object.entries(a.plan??{}))if(['pace','pressure','range','risk','bodyFocus'].includes(key))boxer.plan[key]=F(boxer.plan[key]+F(delta,-8,8),0,100);
  boxer.momentum=F(boxer.momentum+F(a.momentum??0,-.04,.04),-.3,.3);
 }
}
function FNRecordAdvice(ctx,c){
 const s=ctx.state,b=s.tables.bouts[c.boutId],old=s.pendingTraces[b.id];b.ringsideMoments??=[];
 if(c.choice==='leave'){b.ringsideMoments.push({id:`${b.id}:${c.round}`,round:c.round,choice:'leave',day:s.clock.day,reply:'You leave the corner to work.'});return;}
 const a=FNMakeAdvice(s,b,c),history=[...(old.ringsideAdvice??[]),a.effect];
 // Verify the visible prefix before replacing ANY hidden action. Older live
 // saves have no setup snapshot; reconstruct once and verify, or limit to rapport.
 const setup=structuredClone(old.ringsideSetup??g_(s,b.id));setup.ringsideAdvice=history;setup.ringsideShouts=old.ringsideShouts??[];
 let next=VF(setup);
 const prefix=t=>JSON.stringify(t.rounds.filter(r=>r.round<=c.round));
 if(prefix(next)!==prefix(old)){
   next=old;a.performanceApplied=false;a.reply+=' This older live save cannot safely resume from the same setup, so only the personal reaction is recorded.';
 }else{
   next.rounds=old.rounds.filter(r=>r.round<=c.round).concat(next.rounds.filter(r=>r.round>c.round));
   next.ringsideSetup=structuredClone(old.ringsideSetup??g_(s,b.id));next.ringsideAdvice=history;next.ringsideShouts=old.ringsideShouts??[];next.ringsideVersion=1;next.ringsideRevision=(old.ringsideRevision??0)+1;
   a.performanceApplied=true;s.pendingTraces[b.id]=next;
 }
 b.ringsideMoments.push(a);
 const ev=ctx.emit('RingsideRemark',{actorIds:[s.player.companyId],entityIds:[b.id,a.fighterId,...a.trainerId?[a.trainerId]:[]],payload:{boutId:b.id,round:c.round,quote:a.quote,target:a.target},visibility:'private',visibleToCompanyIds:[s.player.companyId]});
 if(Object.keys(a.deltas).length){ye(ctx,a.fighterId,s.player.companyId,a.deltas,ev.eventId);_e(ctx,{actorId:a.fighterId,subjectId:s.player.companyId,sourceEventId:ev.eventId,category:a.response==='unsettled'?'public_embarrassment':'support_given',interpretation:`At the round ${c.round} interval against ${oe(s,a.fighterId===b.fighterAId?b.fighterBId:b.fighterAId)}, my promoter said: “${a.quote}” ${a.response==='unsettled'?'It unsettled me.':'I appreciated the support.'}`,intensity:a.response==='unsettled'?-12:7,decayRule:'normal'});}
 if(a.trainerId&&Object.keys(a.coachDeltas).length){ye(ctx,a.trainerId,s.player.companyId,a.coachDeltas,ev.eventId);_e(ctx,{actorId:a.trainerId,subjectId:s.player.companyId,sourceEventId:ev.eventId,category:a.coachDeltas.trust<0?'support_withheld':'support_given',interpretation:`At the round ${c.round} break, the promoter ${a.coachDeltas.trust<0?'went past me with another instruction':'backed my judgement'} in ${oe(s,a.fighterId)}’s corner.`,intensity:a.coachDeltas.trust<0?-8:6,decayRule:'normal'});}
}
function FNNextLabel(s,boutId){const live=s.liveViewing;if(!live)return 'Continue →';
 const ids=live.pendingBoutIds.filter(id=>id!==boutId),next=FNPolicy(s).view==='own'?ids.find(id=>FNMyBout(s,s.tables.bouts[id])):ids[0];
 return next?FNPolicy(s).view==='own'?'Continue to my next fight →':'Continue to next fight →':'Finish fight night →';
}
async function FNNext(boutId){const st=Te();if(st.busy.value||st.advancing.value)return;const r=await st.execute({type:'FinishLiveViewing',boutId},{silent:true});if(r.ok){const s=st.state;Zt(s.liveViewing?'/live/'+s.liveViewing.eventId:'/review/'+s.tables.bouts[boutId]?.eventId);if(typeof window!=='undefined')window.scrollTo({top:0,behavior:'auto'});}return r;}
async function FNGlobalContinue(){const st=Te(),s=st.state,live=s?.liveViewing;if(!live)return;const trace=s.pendingTraces[live.boutId];if(trace&&live.publishedRound>=trace.rounds.length)return FNNext(live.boutId);Zt('/live/'+live.eventId);}
function FNOwnFuture(s){return Object.values(s.tables.events).filter(e=>e.day>=s.clock.day&&!['cancelled','completed'].includes(e.status)&&e.boutIds.some(id=>{const b=s.tables.bouts[id];return b&&!['cancelled','completed','no_contest'].includes(b.status)&&FNMyBout(s,b);})).sort((a,b)=>a.day-b.day||a.id.localeCompare(b.id));}
/* Opponent negotiations: accepted is not signed. Edits are explicit new offers. */
function FNLatestTalk(s,b,id){return Gv(s,id).filter(n=>n.subject.kind==='bout'&&n.subject.boutId===b.id&&n.initiatorCompanyId===s.player.companyId).at(-1);}
function FNEditErrors(s,c){
 const n=s.tables.negotiations[c.negotiationId],b=n?s.tables.bouts[n.subject.boutId]:undefined;
 if(!n||n.subject.kind!=='bout'||n.initiatorCompanyId!==s.player.companyId||!b)return[fe('fight_offer_owner','This is not one of your fight negotiations.')];
 const e=s.tables.events[b.eventId],signed=n.subject.fighterId===b.fighterAId?b.agreementA:b.agreementB;
 if(signed||n.status==='executed')return[fe('fight_offer_signed','This team has already signed. Its contract cannot be edited as an offer.')];
 if(['in_progress','completed','cancelled','no_contest'].includes(b.status)||e&&(['cancelled','completed','in_progress'].includes(e.status)||e.day<=s.clock.day))return[fe('fight_offer_closed','There is no future fight left to negotiate.')];
 const errors=[...td(s),...FPWeightTermsErrors('bout',c.terms??{},s.clock.day).map(message=>fe('fight_offer_terms',message)),...FPSharedErrors(s,n,c.terms??{})];
 if(!FPBout(s,n)&&(!FPSame(b,c.terms)||c.terms.weightLimitKg!==b.weightLimitKg))errors.push(fe('fight_offer_legacy','An older fight keeps its shared rounds, weight and billing. Purses and expenses can still be negotiated.'));
 for(const message of fi(s,n.subject.fighterId,e?.day??kl(b.scheduledAt),s.player.companyId,b.id))errors.push(fe('fight_offer_unavailable',message));
 return errors;
}
function FNCanOpen(s,b){const e=b&&s.tables.events[b.eventId];return !!(b&&e&&e.promoterCompanyId===s.player.companyId&&e.day>s.clock.day&&!['completed','cancelled','in_progress'].includes(e.status)&&!['cancelled','in_progress','completed','no_contest'].includes(b.status));}
function FNOpenTalks(ctx,boutId){
 const s=ctx.state,b=s.tables.bouts[boutId],e=s.tables.events[b.eventId];if(!FPHasSignature(b)){b.fightProposalVersion=1;b.rulesetId=PRInstallRules(s,b,b.scheduledRounds).id;}
 for(const side of ['A','B']){const id=side==='A'?b.fighterAId:b.fighterBId;if(side==='A'?b.agreementA:b.agreementB)continue;
  if(FNLatestTalk(s,b,id))continue;
  const subject={kind:'bout',boutId:b.id,fighterId:id,eventId:e.id};
  pp(ctx,{subject,parties:yp(s,subject,s.player.companyId),initiatorCompanyId:s.player.companyId,terms:YO(s,b,side,e),deadlineDay:Math.min(e.day-1,s.clock.day+21)});
 }
 const ours=s.tables.fighters[b.fighterAId]?.promoterCompanyId===s.player.companyId?b.fighterAId:b.fighterBId;
 ctx.created.negotiationId=FNLatestTalk(s,b,ours===b.fighterAId?b.fighterBId:b.fighterAId)?.id??FNLatestTalk(s,b,ours)?.id;
}
function FNRegister(){
 ke('SetFightNightPolicy',{validate(s,c){return !['own','all',undefined].includes(c.view)||![true,false,undefined].includes(c.cornerPrompts)?[fe('fight_night_policy','Choose a valid viewing preference.')]:[]},apply(ctx,c){ctx.state.player.fightNight={...FNPolicy(ctx.state),...c.view!==undefined?{view:c.view}:{},...c.cornerPrompts!==undefined?{cornerPrompts:c.cornerPrompts}:{}};}});
 ke('SkipToMyFight',{validate(s){return s.liveViewing?[]:[fe('no_live_viewing','No fight night is currently active.')]},apply(ctx){ctx.state.player.fightNight={...FNPolicy(ctx.state),view:'own'};FNSkipUnowned(ctx,true);}});
 ke('RingsideRemark',{validate:FNAdviceErrors,apply:FNRecordAdvice});
 ke('ReviseOpponentOffer',{validate:FNEditErrors,apply(ctx,c){const s=ctx.state,n=s.tables.negotiations[c.negotiationId],b=s.tables.bouts[n.subject.boutId];
   FPReoffer(ctx,n,c.terms,'You have submitted new terms. Any earlier acceptance by this team no longer applies.');ctx.created.negotiationId=n.id;
   if(!FPHasSignature(b))b.status='in_negotiation';ctx.note('Revised offer sent. No contract has been signed.');
 }});
 ke('OpenFightNegotiations',{validate(s,c){const b=s.tables.bouts[c.boutId];if(!FNCanOpen(s,b)||b.agreementA&&b.agreementB)return[fe('fight_talks_closed','Only an unsigned future fight can have new negotiations.')];const errors=td(s),e=s.tables.events[b.eventId];for(const side of ['A','B']){const id=side==='A'?b.fighterAId:b.fighterBId;if((side==='A'?b.agreementA:b.agreementB)||FNLatestTalk(s,b,id))continue;for(const message of fi(s,id,e.day,s.player.companyId,b.id))errors.push(fe('fight_unavailable',message));if(hk(s,id,s.player.companyId))errors.push(fe('offers_declined',`${oe(s,id)} is not currently entertaining offers from your company.`));}return errors;},apply(ctx,c){FNOpenTalks(ctx,c.boutId);}});
}
/* View components. No state mutation during rendering. */
class FNPlayback extends yL{
 constructor(trace,lines,options){super(trace,lines,options);this.canPause=options.canPause;this.breakRound=ft(options.startRound>0&&this.canPause?.(options.startRound)?options.startRound:0);}
 completeRound(round){super.completeRound(round);if(!this.skipCorners&&this.canPause?.(round)){this.pause();this.breakRound.value=round;}}
 play(){if(!this.breakRound?.value)super.play();}
 step(){if(!this.breakRound?.value)super.step();}
 skipRound(){if(!this.breakRound?.value)super.skipRound();}
 jumpToResult(){if(this.breakRound?.value)return;this.skipCorners=true;super.jumpToResult();this.skipCorners=false;}
 keyMoment(){if(this.breakRound?.value)return;this.pause();let guard=0;while(!this.finished.value&&!this.breakRound.value&&guard++<20)this.skipRound();}
}
function FNViewer({info,trace,live,startRound=0,card}){
 const store=Te(),s=Se(),[panel,setPanel]=z('commentary'),[started,setStarted]=z(startRound>0),[submitting,setSubmitting]=z(false),[feedback,setFeedback]=z(null),last=Zo(startRound);
 const names=Ji(()=>({nameA:info.aName,nameB:info.bName,shortA:info.aShort,shortB:info.bShort}),[info.id]);
 const rev=trace?.ringsideRevision??0,comment=Ji(()=>trace?mL(trace,names):undefined,[info.id,trace?.seed,rev]);
 const playback=Ji(()=>trace&&comment?new FNPlayback(trace,comment.lines,{
  startRound,mode:live?s?.liveViewing?.mode==='instant'?'instant':s?.liveViewing?.mode==='highlights'?'highlights':'full':'full',speed:cn.value.playbackSpeed,
  canPause:r=>live&&FNShouldPause(Te().state,info.id,trace,r),
  onRoundComplete:r=>{if(live&&r>last.current){last.current=r;store.execute({type:'PublishLiveRound',boutId:info.id,round:r},{silent:true});}},onFinished:()=>{}
 }):undefined,[info.id,trace?.seed,rev,live]);
 mi(()=>()=>playback?.dispose(),[playback]);
 mi(()=>{RSSeekApply(playback,info.id);},[playback]);
 mi(()=>{if(feedback){const el=document.querySelector('[data-testid=corner-feedback]');el?.focus({preventScroll:true});el?.scrollIntoView({block:'nearest',behavior:'auto'});}},[feedback?.id]);
 mi(()=>{if(playback&&!FNPolicy(s).cornerPrompts)playback.breakRound.value=0;},[FNPolicy(s).cornerPrompts,playback]);
 mi(()=>{const box=document.getElementById('commentary-list');if(box)box.scrollTop=box.scrollHeight;},[playback?.cursor.value.round,playback?.cursor.value.line]);
 if(!trace||!playback||!comment)return l(Me,{kind:'warning',children:'No fight trace is available yet.'});
 const finished=playback.finished.value,playing=playback.playing.value,round=playback.completedRounds(),time=playback.currentTime(),cursor=playback.cursor.value;
 const breakRound=playback.breakRound.value,opp=live&&breakRound?FNOpportunity(s,info.bout,trace,breakRound):undefined;
 const blocked=store.busy.value||!!store.readOnlyReason.value||submitting,lines=playback.revealed();
 const act=async choice=>{
   setSubmitting(true);try{const result=await store.execute({type:'RingsideRemark',boutId:info.id,round:breakRound,...choice},{silent:true});
    if(result.ok){const m=store.state.tables.bouts[info.id].ringsideMoments.at(-1);playback.breakRound.value=0;setFeedback(m.choice==='leave'?null:m);if(m.choice==='leave'){setStarted(true);playback.play();}}
   }finally{setSubmitting(false);}
 };
 const leave=()=>act({choice:'leave'}),resume=()=>{setFeedback(null);setStarted(true);playback.play();};
 const header=l('div',{class:'fn-scoreboard',children:[
   l('div',{class:'fn-side',children:[l('small',{children:info.aOwn?'YOUR FIGHTER · RED CORNER':'RED CORNER'}),l('a',{href:J('/fighter/'+info.aId),children:info.aName}),l('span',{children:info.aRecord})]}),
   l('div',{class:'fn-clock','data-testid':'live-round','aria-live':'polite',children:[l('span',{children:finished?'FINAL':opp?'INTERVAL':started?'LIVE':'RINGSIDE'}),l('strong',{children:finished?`Round ${trace.result.round}`:opp?`After round ${breakRound}`:started?`${cursor.round||1} / ${info.rounds}`:`${info.rounds} rounds`}),l('small',{children:hs(finished?trace.result.time:time.t)})]}),
   l('div',{class:'fn-side fn-blue',children:[l('small',{children:info.bOwn?'YOUR FIGHTER · BLUE CORNER':'BLUE CORNER'}),l('a',{href:J('/fighter/'+info.bId),children:info.bName}),l('span',{children:info.bRecord})]})
 ]});
 const controls=l('div',{class:'fn-playback',children:[
   !finished&&l('button',{class:'btn btn-primary',disabled:!!opp||!!feedback||blocked,onClick:()=>{setStarted(true);playing?playback.pause():playback.play();},'data-testid':!started?'live-start':playing?'live-pause':'live-play',children:!started?'Watch fight →':playing?'Pause':'Resume →'}),
   !finished&&l('button',{class:'btn btn-sm',disabled:!!opp||!!feedback||blocked,onClick:()=>{setStarted(true);playback.skipRound();},'data-testid':'live-next-round',children:'Next round'}),
   !finished&&l('button',{class:'btn btn-sm',disabled:!!opp||!!feedback||blocked,onClick:()=>{setStarted(true);playback.keyMoment();},'data-testid':'live-key-moment',children:'Next key moment'}),
   !finished&&l('button',{class:'btn btn-sm',disabled:!!opp||!!feedback||blocked,onClick:()=>{setStarted(true);playback.jumpToResult();},'data-testid':'live-jump',title:'Simulate the remaining rounds without stopping for optional corner conversations.',children:'Result · no corner stops'}),
   l('label',{class:'fn-speed',children:['Speed ',l('select',{'aria-label':'Playback speed',value:String(playback.speed.value),onChange:e=>{const v=Number(e.currentTarget.value);playback.setSpeed(v);Vn({playbackSpeed:v});},children:[1,2,4,8].map(v=>l('option',{value:String(v),children:v+'×'},v))})]})
 ]});
 const commentary=l('div',{class:'fn-commentary-card',children:[
   !started&&!finished?l('div',{class:'fn-prefight',children:[l(FXBriefing,{info,live}),l('p',{class:'fn-kicker',children:'NEXT IN THE RING'}),l('h2',{children:`${info.aShort} v ${info.bShort}`}),l('p',{children:`${info.division} · ${info.rounds} rounds · ${FPLabel(info.bout.position)}`}),l('p',{class:'muted',children:live?'Watch, move round by round, or skip straight to the result. Corner opportunities appear only for your fighters.':'A retained replay. No action here changes the career.'})]}):
   l('ul',{class:'commentary',id:'commentary-list','aria-live':playing?'off':'polite','data-testid':'commentary',children:[
    ...lines.flatMap(group=>[l('li',{class:'round-mark',children:`Round ${group.round}`},'round-'+group.round),...group.lines.map((line,index)=>l('li',{class:`w${line.weight} ${line.by?.toLowerCase()??''}`,children:[l('span',{class:'t',children:hs(line.t)}),l('span',{children:line.text})]},group.round+'-'+index)),group.complete&&l('li',{class:'fn-round-note',children:[l('strong',{children:'Unofficial: '}),trace.rounds[group.round-1]?.unofficial.note]},'assessment-'+group.round)]),
    finished&&l('li',{class:'round-mark',children:wL(info,trace)})
   ]}),
   finished&&l('div',{'data-testid':'live-report',class:'fn-result',children:[l(_L,{info,trace}),l(FNMoments,{bout:s.tables.bouts[info.id]??info.bout})]})
 ]});
 return l('div',{class:'fn-viewer','data-corner':opp?'open':'closed',children:[header,l(RSHud,{info,trace,time,rounds:round,finished,started}),controls,
   !opp&&!feedback&&l(RSShoutBar,{info,trace,live,started,finished,playback,blocked}),
   opp&&l(FNCornerPanel,{s,bout:s.tables.bouts[info.id],opportunity:opp,busy:blocked,onSay:act,onLeave:leave}),
   feedback&&l('div',{class:'fn-feedback','data-testid':'corner-feedback',role:'status',tabIndex:-1,children:[l('span',{class:'fn-kicker',children:'AT RINGSIDE'}),l('p',{children:feedback.reply}),l('button',{class:'btn btn-primary',disabled:blocked,onClick:resume,'data-testid':'corner-resume',children:'Back to the fight →'})]}),
   l(bi,{label:'Fight view',tabs:[{key:'commentary',label:'Match centre'},{key:'stats',label:'Statistics'},{key:'assessment',label:'Assessment'},{key:'card',label:'Fight card'}],value:panel,onChange:setPanel}),
   panel==='commentary'&&l(V,{children:[l(FMXRoundRail,{info,trace,rounds:round}),l('div',{class:'fmx-live-grid',children:[commentary,l(FMXLiveStats,{info,trace,rounds:round,finished})]})]}),panel==='stats'&&l(pb,{info,trace,rounds:round,finished}),panel==='assessment'&&l(fb,{info,trace,rounds:round,finished}),panel==='card'&&l(yb,{card,current:info.id}),
   finished&&l('div',{class:live?'fn-next-dock fn-live-next':'fn-next-dock fn-replay-next',children:[l('div',{children:[l('span',{class:'fn-kicker',children:live?'FIGHT COMPLETE':'REPLAY COMPLETE'}),l('strong',{children:info.aShort+' v '+info.bShort})]}),live?l('button',{class:'btn btn-primary',disabled:blocked,'data-testid':'live-finish',onClick:()=>FNNext(info.id),children:FNNextLabel(s,info.id)}):l('a',{class:'btn',href:J('/event/'+card.event.id),children:'Event report →'})]})
 ]});
}
function FNCornerPanel({s,bout,opportunity,busy,onSay,onLeave}){
 const sides=['A','B'].filter(side=>s.tables.fighters[side==='A'?bout.fighterAId:bout.fighterBId]?.promoterCompanyId===s.player.companyId);
 const [side,setSide]=z(sides[0]),[target,setTarget]=z('corner'),[chosen,setChosen]=z(null);
 const f=s.tables.fighters[side==='A'?bout.fighterAId:bout.fighterBId],coach=f?.trainerId?s.tables.people[f.trainerId]:undefined;
 const options=FNOptions(s,bout,side,target);
 mi(()=>{const el=document.querySelector('[data-testid=corner-heading]');if(el){el.focus({preventScroll:true});el.scrollIntoView({block:'nearest',behavior:'auto'});}},[bout.id,opportunity.round]);
 return l('section',{class:'fn-corner','data-testid':'corner-panel','aria-label':'Optional ringside conversation',children:[
  l('div',{class:'fn-corner-head',children:[l('div',{children:[l('span',{class:'fn-kicker',children:'BETWEEN ROUNDS · OPTIONAL'}),l('h2',{tabIndex:-1,'data-testid':'corner-heading',children:opportunity.label}),l('p',{class:'small muted',children:opportunity.reason})]}),l('button',{class:'btn btn-sm',disabled:busy,onClick:onLeave,'data-testid':'corner-leave',children:'Let the corner work →'})]}),
  l('p',{children:`${oe(s,f.id)} is back on the stool. ${coach?to(coach):'The trainer'} is giving instructions. You can offer a brief word — or stay out of it.`}),
  l('div',{class:'fn-address',children:[sides.length>1&&l(Oe,{label:'Your fighter',value:side,onChange:v=>{setSide(v);setChosen(null);},options:sides.map(value=>({value,label:oe(s,value==='A'?bout.fighterAId:bout.fighterBId)}))}),l(Oe,{label:'Speak to',value:target,testid:'corner-target',onChange:v=>{setTarget(v);setChosen(null);},options:[{value:'corner',label:coach?`The corner · ${to(coach)}`:'The corner'},{value:'fighter',label:`The fighter · ${f.firstName}`} ]})]}),
  l('div',{class:'fn-quotes',role:'radiogroup','aria-label':'Your ringside remark',children:options.map(o=>l('button',{type:'button',role:'radio','aria-checked':chosen===o.id,disabled:busy,class:`fn-quote ${chosen===o.id?'selected':''}`,onClick:()=>setChosen(o.id),onKeyDown:e=>{if(['ArrowDown','ArrowRight','ArrowUp','ArrowLeft'].includes(e.key)){e.preventDefault();const index=options.findIndex(x=>x.id===o.id),next=options[(index+(['ArrowDown','ArrowRight'].includes(e.key)?1:options.length-1))%options.length];setChosen(next.id);document.querySelector('[data-testid=corner-choice-'+next.id+']')?.focus();}},'data-testid':'corner-choice-'+o.id,children:[l('small',{children:o.label}),l('span',{children:'“'+o.quote+'”'})]},o.id))}),
  l('div',{class:'fn-corner-footer',children:[l('small',{class:'muted',children:'They may take it on board, ignore it or feel undermined. You do not control the corner.'}),l('button',{class:'btn btn-primary',disabled:busy||!chosen,onClick:()=>onSay({side,target,choice:chosen}),'data-testid':'corner-say',children:'Say it →'})]})
 ]});
}
function FNMoments({bout}){const moments=(bout.ringsideMoments??[]).filter(m=>m.choice!=='leave');return moments.length?l('details',{class:'fn-moments',children:[l('summary',{children:`Your ringside conversations (${moments.length})`}),...moments.map(m=>l('article',{children:[l('strong',{children:`After round ${m.round} · ${m.target}`}),l('blockquote',{children:m.quote}),l('p',{children:m.reply})]},m.id))]}):null;}
function FNNightBar({card}){
 const st=Te(),s=Se(),p=FNPolicy(s),live=s.liveViewing?.eventId===card.event.id,current=live?s.tables.bouts[s.liveViewing.boutId]:undefined;
 const remaining=live?s.liveViewing.pendingBoutIds.filter(id=>FNMyBout(s,s.tables.bouts[id])).length:0;
 return l('div',{class:'fn-nightbar','data-testid':'fight-night-bar',children:[
  l('div',{class:'fn-nightbar-top',children:[l('div',{children:[l('span',{class:'fn-kicker',children:'FIGHT NIGHT'}),l('strong',{children:live?`${remaining} fight${remaining===1?'':'s'} involving your stable remaining`:'Results & reports'})]}),
   l('div',{class:'fn-view-switch','aria-label':'Fight-night viewing',children:[['own','My fighters only'],['all','Whole card']].map(([value,label])=>l('button',{type:'button',class:`btn btn-sm ${p.view===value?'btn-primary':''}`,'aria-pressed':p.view===value,disabled:!!st.busy.value,'data-testid':'fight-view-'+value,onClick:async()=>{const r=await st.execute({type:'SetFightNightPolicy',view:value},{silent:true});if(r.ok&&value==='own'&&st.state.liveViewing&&!FNMyBout(st.state,st.state.tables.bouts[st.state.liveViewing.boutId]))await st.execute({type:'SkipToMyFight'},{silent:true});},children:label},value))})]}),
  l('div',{class:'fn-nightbar-bottom',children:[l('label',{class:'fn-check',children:[l('input',{type:'checkbox',checked:p.cornerPrompts,disabled:!!st.busy.value,'data-testid':'corner-prompts',onChange:e=>st.execute({type:'SetFightNightPolicy',cornerPrompts:e.currentTarget.checked},{silent:true})}),'Offer corner conversations']}),live&&current&&!FNMyBout(s,current)&&l('button',{class:'btn btn-sm',disabled:!!st.busy.value,'data-testid':'skip-to-my-fight',onClick:()=>st.execute({type:'SkipToMyFight'},{silent:true}),children:'Skip supporting fights →'}),l('span',{class:'small muted',children:'Skipped fights still take place. Purses, results and ticket income are retained.'})]}),
  !live&&card.event.status==='completed'&&l('div',{class:'fn-next-dock fn-night-end',children:[l('strong',{children:'Fight night complete'}),l('button',{class:'btn btn-primary','data-testid':'night-continue',disabled:!!st.busy.value||st.advancing.value,onClick:()=>Zt('/review/'+card.event.id),children:'Show review & next steps →'})]})
 ]});
}
function FNSettings(){const st=Te(),s=Se();if(!s)return null;const p=FNPolicy(s);return l(we,{title:'Fight-night pace',children:[l(Oe,{label:'Watch on fight night',value:p.view,onChange:view=>st.execute({type:'SetFightNightPolicy',view},{silent:true}),options:[{value:'own',label:'My fighters only — simulate supporting fights'},{value:'all',label:'Whole card — watch every bout'}]}),l(Un,{label:'Offer optional corner conversations',value:p.cornerPrompts,onChange:cornerPrompts=>st.execute({type:'SetFightNightPolicy',cornerPrompts},{silent:true}),help:'At four-round intervals or an apparent 10–8 round while your fighter is still boxing. You can always leave the corner to work.'})]});}
function FNDealActions({view,onEdit,onAccept,onSign,onWithdraw}){
 const st=Te(),s=Se(),n=view.negotiation;if(n.subject.kind!=='bout')return null;
 const b=s.tables.bouts[n.subject.boutId],closed=!b||!FNCanOpen(s,b),signed=n.status==='executed'||(n.subject.fighterId===b?.fighterAId?b.agreementA:b?.agreementB);
 return l('section',{class:'fn-deal-actions','data-testid':'fight-deal-actions',children:[
  l('div',{children:[l('span',{class:'fn-kicker',children:signed?'SIGNED CONTRACT':'YOUR NEXT ACTION'}),l('strong',{children:FPStatus(s,n)}),l('p',{class:'small muted',children:signed?'This team has signed; its terms are binding.':n.status==='agreed'?'Accepted is not signed. Sign when both teams agree, or explicitly send revised terms.':'Edit the rounds, purse, card position or expenses, then send the actual proposal.'})]}),
  l('div',{class:'btn-row',children:[!signed&&!closed&&l('button',{class:'btn btn-primary',disabled:!!st.busy.value,onClick:onEdit,'data-testid':'deal-edit',children:n.status==='open'?'Edit offer / counter…':'Revise & reopen talks…'}),view.canAccept&&l('button',{class:'btn',disabled:!!st.busy.value,onClick:onAccept,'data-testid':'deal-accept',children:'Accept current terms'}),view.canExecute&&l('button',{class:'btn btn-primary',disabled:!!st.busy.value,onClick:onSign,'data-testid':'deal-sign',children:'Sign this team’s contract'}),view.canWithdraw&&l('button',{class:'btn btn-sm',disabled:!!st.busy.value,onClick:onWithdraw,children:'Withdraw…'})]})
 ]});
}
function FNOpponentDesk({eventId,fighterId,compact=false}){
 const st=Te(),s=Se(),[edit,setEdit]=z(null);if(!s)return null;
 const bouts=(eventId?Pm(s,eventId):so(s,fighterId)).filter(b=>(eventId?b.eventId===eventId:[b.fighterAId,b.fighterBId].includes(fighterId))&&FNCanOpen(s,b)&&FNMyBout(s,b));
 if(!bouts.length)return null;
 const open=async b=>{const r=await st.execute({type:'OpenFightNegotiations',boutId:b.id});if(r.ok&&r.created.negotiationId)Zt('/negotiation/'+r.created.negotiationId);};
 return l('section',{class:'fn-opponents','data-testid':'opponent-negotiations',children:[l('div',{class:'fn-opponents-head',children:[l('h3',{children:'Opponent negotiations'}),l('span',{class:'small muted',children:'Offers → both teams agree → you sign'})]}),
  ...bouts.map(b=>{const own=s.tables.fighters[b.fighterAId]?.promoterCompanyId===s.player.companyId?b.fighterAId:b.fighterBId,opp=own===b.fighterAId?b.fighterBId:b.fighterAId,n=FNLatestTalk(s,b,opp),ourN=FNLatestTalk(s,b,own),signed=!!(b.agreementA&&b.agreementB);
   return l('div',{class:'fn-opponent-row',children:[l('div',{children:[l('strong',{children:`${oe(s,own)} v ${oe(s,opp)}`}),l('span',{class:'small muted',children:`${b.scheduledRounds} rounds · ${signed?'Both contracts signed':n?FPStatus(s,n):'No opponent offer opened'}`})]}),l('div',{class:'btn-row',children:[n&&l('a',{class:'btn btn-sm',href:J('/negotiation/'+n.id),'data-testid':'opponent-review-'+b.id,children:signed?'View signed terms':'Review opponent'}),n&&n.status!=='executed'&&!(n.subject.fighterId===b.fighterAId?b.agreementA:b.agreementB)&&l('button',{class:'btn btn-sm btn-primary','data-testid':'opponent-edit-'+b.id,disabled:!!st.busy.value,onClick:()=>setEdit(n.id),children:'Edit opponent offer…'}),!n&&!signed&&l('button',{class:'btn btn-sm btn-primary',disabled:!!st.busy.value,onClick:()=>open(b),children:'Open fight negotiations…'}),ourN&&!signed&&l('a',{class:'btn btn-sm',href:J('/negotiation/'+ourN.id),children:'Your fighter’s terms'})]})]},b.id);
  }),edit&&s.tables.negotiations[edit]&&l(FPContractEditor,{open:true,subject:s.tables.negotiations[edit].subject,negotiationId:edit,initial:s.tables.offers[s.tables.negotiations[edit].currentOfferId]?.terms,onClose:()=>setEdit(null)})
 ]});
}
function FNFighterDeals({fighterId}){return l(FNOpponentDesk,{fighterId,compact:true});}
function FNQuietRoute(){const t=Te();return !!(t.state&&['live','negotiation'].includes(vs.value.name)&&!t.gameControls?.open.value&&!t.continueOpen.value&&!t.menuOpen.value);}
