/* The Promoter 0.1.7 — Living media, entirely offline.
 * Fictional journalists and generated in-game quotations. Not an LLM.
 * Persistence only in commands/hooks. Facts are taken from the public bout
 * record or immutable, attributed statements; private replies never become
 * journalist evidence. All choices remain explicit, short and skippable.
 */
function HMData(s){return PRData(s).human??{version:0,journalists:{},statements:[],followups:[]};}
function HMWrite(s){const d=PRWrite(s);return d.human??={version:1,journalists:{},statements:[],followups:[],createdDay:s.clock.day};}
function HMPick(s,key,values){return nt(s.meta.seed,`living-media:${key}`).pick(values);}
function HMName(s,id){return s.tables.fighters[id]?oe(s,id):s.tables.people[id]?fn(s,id):HMData(s).journalists[id]?.name??s.tables.companies[id]?.name??'The team';}
function HMTrait(f,k,fallback=50){return F(Number(f?.personality?.[k]??fallback),0,100);}
function HMFighterVoice(s,f){
 const p=f.personality??{};
 if(HMTrait(f,'mediaComfort')<35)return {kind:'reserved',label:'Prefers doing the talking in the ring'};
 if(HMTrait(f,'autonomyDesire')>=68&&HMTrait(f,'ambition')>=55)return {kind:'independent',label:'Likes to speak for themself'};
 if(HMTrait(f,'assertiveness')>=66&&HMTrait(f,'mediaComfort')>=55)return {kind:'showman',label:'Comfortable trading words on camera'};
 if(HMTrait(f,'candourPreference')>=67)return {kind:'candid',label:'Usually gives a straight answer'};
 if(HMTrait(f,'discipline')>=62)return {kind:'measured',label:'Keeps the focus on preparation'};
 return {kind:'competitive',label:'Confident without needing a row'};
}
function HMJournalist(s,outlet){
 const list=[
  {name:'Alex Mercer',style:'probing',description:'Patient, direct; follows up an unanswered question.',candour:78,persistence:78,heat:42},
  {name:'Rory Ellis',style:'technical',description:'Interested in the distance, the opponent and the boxing.',candour:72,persistence:55,heat:24},
  {name:'Nia Collins',style:'ringside',description:'Lets fighters speak; notices when their stories differ.',candour:70,persistence:65,heat:55},
  {name:'Sam Ridley',style:'headline',description:'Looks for a clear position and a quote worth following.',candour:58,persistence:72,heat:79},
  {name:'Leah Grant',style:'access',description:'Builds trust over time; remembers access and broken assurances.',candour:68,persistence:52,heat:35},
  {name:'Ben Hart',style:'technical',description:'Asks plain questions and expects a boxing answer.',candour:80,persistence:64,heat:30}
 ];
 const ids=PROutlets().map(x=>x.id),i=Math.max(0,ids.indexOf(outlet.id)),offset=nt(s.meta.seed,'journalist-roster').int(0,list.length-1),base=list[(i+offset)%list.length];
 return {id:`journalist_${outlet.id}`,outletId:outlet.id,outletName:outlet.name,...base,fictional:true};
}
function HMPublicStatements(s,filter={}){
 return HMData(s).statements.filter(x=>x.visibility==='public'&&x.day<=s.clock.day&&(x.at??Qt(x.day))<=s.clock.now&&(!filter.boutId||x.boutId===filter.boutId)&&(!filter.speakerId||x.speakerId===filter.speakerId)&&(!filter.beforeAt||x.at<=filter.beforeAt))
 .sort((a,b)=>b.at-a.at||b.id.localeCompare(a.id));
}
function HMRecord(ctx,data){
 const s=ctx.state,d=HMWrite(s);
 if(data.key){const old=d.statements.find(x=>x.key===data.key);if(old)return old;}
 const q={...data,id:W(s,'mq'),day:s.clock.day,at:s.clock.now,visibility:data.visibility??'public',simulated:true};
 q.speakerName??=HMName(s,q.speakerId);d.statements.push(q);return q;
}
function HMCopyQuote(q){if(!q)return undefined;return {id:q.id,speakerId:q.speakerId,speakerName:q.speakerName,role:q.role,boutId:q.boutId,day:q.day,at:q.at,outletName:q.outletName,question:q.question,quote:q.quote,stance:q.stance,intent:q.intent,targetId:q.targetId,claim:q.claim,qualification:q.qualification,replyToId:q.replyToId,visibility:q.visibility,review:q.review,reviewed:q.reviewed,simulated:true};}
function HMInitialise(ctx){
 const s=ctx.state;if(!s.player.companyId||HMData(s).version===1)return;
 HMWrite(s);
 // Old transcripts, their consequences and partially answered interviews are
 // preserved. Upgrade only still-current, unanswered invitations, at TODAY.
 for(const slot of Object.values(PRData(s).slots))if(slot.status==='invited'&&!slot.answers.length&&slot.outlet&&PRSlotValid(s,slot)&&slot.expiresDay>=s.clock.day){HMPrepare(ctx,slot);slot.questions=PRQuestions(s,slot);slot.upgradedDay=s.clock.day;}
}
function HMNextStatement(s,slot,f,other,reply){
 const name=oe(s,f.id),opp=oe(s,other.id),voice=HMFighterVoice(s,f),b=s.tables.bouts[slot.boutId],rounds=b.scheduledRounds;
 const key=`${slot.key}:${f.id}:${reply?.id??'opening'}`,choose=arr=>HMPick(s,key,arr),prior=HMRelevantPromoter(s,b.id,f.id);
 let question=`What do you make of ${opp} and the fight?`,quote,stance,claim,replyToId,memory;
 // Real previous promoter statements take precedence over generic colour.
 if(prior&&prior.intent==='insult'&&prior.targetId===f.id){
  question=`The promoter said, “${prior.quote}” What is your response?`;replyToId=prior.id;stance='pushback';
  quote=choose([`That is a convenient story. ${opp} still has to get in there with me. I signed to fight, not to make up the numbers.`,`Let them talk. I have the same number of rounds to win this as ${opp} does. Nobody has bought the result.`]);
 }else if(prior&&prior.intent==='correct'&&prior.targetId===f.id){
  question='The promoter has put a different view on what you said. Are you comfortable with that?';replyToId=prior.id;
  if(HMTrait(f,'autonomyDesire')>=55){stance='independent';quote=`I know what I said. I am happy to discuss it privately, but I do not need someone to answer for me.`;}
  else{stance='aligned';quote=`We can have different views without falling out. The fight is agreed and that is where my attention is.`;}
 }else if(prior&&prior.intent==='predict'&&prior.targetId===f.id){
  question=`Your promoter is predicting a stoppage. Does that put pressure on you?`;replyToId=prior.id;
  if(voice.kind==='reserved'||HMTrait(f,'discipline')>=65){stance='no_prediction';quote=`That is their prediction, not mine. I have prepared for all ${rounds} rounds. I am not going to force a finish because of an interview.`;}
  else{stance='stoppage';claim='stoppage';quote=`I like that belief. I think I can stop ${opp}, too. But I still have to do it when the bell goes.`;}
 }else if(reply?.stance==='stoppage'){
  question=`${reply.speakerName} thinks this ends inside the distance. Your response?`;replyToId=reply.id;
  stance=voice.kind==='measured'||voice.kind==='reserved'?'measured':'pushback';
  quote=choose([`A prediction is not a result. I have prepared for ${rounds} rounds. We will see who is still comfortable when it gets difficult.`,`Good. Let them spend the week talking about a finish. I am concentrating on winning each round.`]);
 }else if(reply?.stance==='longer'&&voice.kind!=='reserved'){
  question=`${reply.speakerName} says they would have taken a longer fight. Would you?`;replyToId=reply.id;stance='agreed_distance';
  quote=`We agreed ${rounds}. That is what I have trained for. Talking about a different distance now does not change the bout we signed.`;
 }else if(reply?.stance==='no_prediction'&&voice.kind==='showman'){
  question=`${reply.speakerName} will not make a prediction. Will you?`;replyToId=reply.id;stance='stoppage';claim='stoppage';
  quote=`I will say it: I think I stop ${opp}. Nobody has to agree with me. That is what I believe I can do.`;
 }else if((memory=PMVoice(s,slot,f,other,voice,reply))){
  question=memory.question;quote=memory.quote;stance='memory';
 }else if(voice.kind==='independent'&&rounds<Math.max(...FPRounds(s,f.id,b.titleIds??[]))){
  const longer=FPRounds(s,f.id,b.titleIds??[]).filter(n=>n>rounds)[0];
  question=`Are you happy with the agreed ${rounds}-round distance?`;stance='longer';claim={kind:'preferred_distance',rounds:longer,agreed:rounds};
  quote=`${rounds} rounds is agreed and I will honour that. Personally, I would have taken ${longer}. I want to find out how far I can go.`;
 }else if(voice.kind==='showman'){
  question='Are you making a prediction?';stance='stoppage';claim='stoppage';
  quote=choose([`I think I stop ${opp}. That is not the same as thinking it will be easy. I just believe I can get to them.`,`People can talk about the full ${rounds}. I do not think we need them all. I am going in there to force the finish.`]);
 }else if(voice.kind==='reserved'){
  question='How much are you enjoying all the attention this week?';stance='no_prediction';
  quote=choose([`Honestly, I would rather get on with the fight. I have nothing personal against ${opp}. I just do not want to spend the week making predictions.`,`I am ready for ${rounds} rounds. I am not making a prediction. You will get a better answer from watching me box than from another interview.`]);
 }else if(voice.kind==='candid'){
  question=`What do you need to prove against ${opp}?`;stance='candid';
  quote=choose([`Being confident does not mean I know the result. I need to show I can make the right decisions when ${opp} makes it awkward.`,`It is a test. I would not be honest if I told you I had already answered every question. That is why we take the fight.`]);
 }else if(voice.kind==='measured'){
  question=`What is your approach to the agreed ${rounds} rounds?`;stance='measured';
  quote=choose([`I have trained for every one of them. If an opening comes, I will take it. I am not going to chase a headline and forget the plan.`,`${opp} signed for the same fight I did. I respect that. I need to box well before I start talking about what comes next.`]);
 }else{
  stance='belief';
  quote=choose([`I believe I win. But I am not looking past ${opp}. There is a difference between being confident and acting as if it has happened.`,`This is where I wanted to be. I will back myself over ${rounds} rounds and let the performance tell the rest.`]);
 }
 return {question,quote,stance,claim,replyToId,voice:voice.kind};
}
function HMPrepare(ctx,slot){
 if(slot.dialogueVersion===2)return;
 const s=ctx.state,d=HMWrite(s),j=HMJournalist(s,slot.outlet);d.journalists[j.id]??={...j,meetings:0,evasions:0,contradictions:0,memory:[]};
 const persistent=d.journalists[j.id];slot.journalist={id:j.id,name:persistent.name,style:persistent.style,description:persistent.description};slot.dialogueVersion=2;
 slot.contextEvidence=[];let previous;
 for(const [id,otherId,role] of [[slot.fighterId,slot.opponentId,'Your fighter'],[slot.opponentId,slot.fighterId,'Opponent']]){
  const f=s.tables.fighters[id],o=s.tables.fighters[otherId];if(!f||!o)continue;
  const data=HMNextStatement(s,slot,f,o,previous);
  const q=HMRecord(ctx,{key:`${slot.id}:${id}:arrival`,...data,speakerId:id,role,boutId:slot.boutId,eventId:slot.eventId,slotId:slot.id,outletId:slot.outlet.id,outletName:slot.outlet.name,journalistId:j.id});
  const ev=ctx.emit('FighterMediaStatement',{actorIds:[id],entityIds:[slot.eventId,slot.boutId,j.id],payload:{statementId:q.id,quote:q.quote,simulated:true},visibility:'public'});q.domainEventId=ev.eventId;
  slot.contextEvidence.push(HMCopyQuote(q));previous=q;
 }
 const prior=HMRelevantPromoter(s,slot.boutId);if(prior)slot.contextEvidence.push(HMCopyQuote(prior));
 else{const past=HMPublicStatements(s).find(q=>q.boutId!==slot.boutId&&[slot.fighterId,slot.opponentId].includes(q.speakerId)&&q.reviewed&&q.review&&!q.reviewNotScored);if(past)slot.contextEvidence.push(HMCopyQuote(past));}
 slot.contextEvidence=slot.contextEvidence.slice(0,3);FMXBuildEvidence(s,slot);
}
function HMChoice(id,label,quote,intent,extra={}){return {id,tone:label,quote,intent,...extra};}
function HMQuestion(s,slot){
 const own=slot.contextEvidence.find(q=>q.speakerId===slot.fighterId),opp=slot.contextEvidence.find(q=>q.speakerId===slot.opponentId),prior=slot.contextEvidence.find(q=>q.speakerId===s.player.companyId),j=HMData(s).journalists[slot.journalist.id]??HMJournalist(s,slot.outlet);
 const f=oe(s,slot.fighterId),o=oe(s,slot.opponentId),b=s.tables.bouts[slot.boutId],r=b.scheduledRounds;
 const past=slot.contextEvidence.find(x=>x.boutId!==slot.boutId&&x.reviewed);
 const q={key:`opening:${slot.id}`,kind:'contest',text:'',choices:[],evidence:undefined,targetId:slot.fighterId};let memory;
 if(past&&slot.stage==='preview'&&(j.style==='technical'||j.style==='probing')){
  q.kind='past_prediction';q.evidence=past;q.targetId=past.speakerId;q.text=`${past.speakerName} made a stoppage prediction before a previous fight. ${past.review} How much weight should we put on the talk this time?`;
 }else if(prior&&prior.intent==='predict'&&own?.stance==='no_prediction'){
  q.kind='contradiction';q.evidence=own;q.secondaryEvidence=prior;q.text=prior.qualification?`You said the stoppage prediction was your opinion, not an instruction. ${f} still prefers not to make it. Are you comfortable leaving that difference on the record?`:`${f} has just distanced themself from your stoppage prediction. Are you putting words in their mouth?`;
 }else if((memory=PMQuestion(s,slot,q,j))){
  return memory;
 }else if(own?.stance==='longer'&&(j.style==='technical'||j.style==='probing'||slot.stage==='preview')){
  q.kind='rounds';q.evidence=own;q.text=`${f} says they would have taken ${own.claim.rounds} rounds. You have agreed ${r}. Why that distance?`;
 }else if(opp?.stance==='stoppage'||opp?.stance==='pushback'){
  q.kind='opponent';q.evidence=opp;q.targetId=slot.opponentId;q.text=opp.stance==='stoppage'?`${o} is predicting a stoppage. Is that confidence justified, or are they trying to get a reaction?`:`${o} has pushed back on what was said. Do they have a point?`;
 }else if(own?.stance==='stoppage'){
  q.kind='prediction';q.evidence=own;q.text=`${f} thinks this ends inside the distance. Do you share that view, or would you rather they kept that to themself?`;
 }else if(own?.stance==='no_prediction'){
  q.kind='exposure';q.evidence=own;q.text=`${f} would rather avoid the predictions. Can you sell the fight without speaking for them?`;
 }else if(opp?.replyToId===own?.id){
  q.kind='distance_agreed';q.evidence=opp;q.secondaryEvidence=own;q.text=`${o} is keeping the focus on the agreed ${r} rounds. Is there anything to this debate beyond the interviews?`;
 }else{
  q.kind='belief';q.evidence=own;q.text=`You have heard ${f}'s answer. What would make you say this was the right match, rather than just the right result?`;
 }
 q.choices=HMOpeningChoices(s,slot,q);return q;
}
function HMOpeningChoices(s,slot,q){
 const f=HMSpokenName(s,slot.fighterId,slot.opponentId),o=HMSpokenName(s,slot.opponentId,slot.fighterId),r=s.tables.bouts[slot.boutId].scheduledRounds;
 const C=(id,label,quote,intent,extra={})=>HMChoice(id,label,quote,intent,{targetId:q.targetId,...extra});
 const back=C('back','Back the fighter',`I am not going to tell ${f} what to think. I back them to deliver, but they are entitled to speak for themself.`,'support',{targetId:slot.fighterId,safe:true});
 const respect=C('respect','Keep it about the boxing',`${o} has every right to back themself. We prepared for a contest, not a favour. Let us judge both of them in the ring.`,'respect',{targetId:slot.opponentId,safe:true});
 const draw=C('boundary','Draw a line',`They have answered for themself. I will answer for the promotion, not conduct a second interview on their behalf.`,'boundary',{safe:true});
 const prediction=C('stoppage','Make your own prediction',`My prediction is that ${f} wins by stoppage. That is my opinion, not something I am asking them to promise.`,'predict',{targetId:slot.fighterId,prediction:'stoppage'});
 const challenge=C('dismiss','Challenge the other camp',`${o} is good at talking. I do not believe they can deal with ${f} when it matters. They are getting a chance, not my approval.`,'insult',{targetId:slot.opponentId});
 if(q.kind==='past_prediction')return [
  C('judge_boxing','Judge the boxing',`The result is the result. A prediction is an opinion, not evidence about the next opponent. Judge this fight on its own terms.`,'explain',{safe:true}),
  C('own_record','Keep the record honest',`Keep the old quote and the result together. Nobody should pretend an interview proves something that only a fight can prove.`,'candour',{safe:true}),
  C('fresh_start','Look at this matchup',`That was a different fight. We should talk about ${f} against ${o}, not treat one old prediction as the whole story.`,'boundary'), {...prediction,secondary:true}
 ];
 if(q.kind==='rounds')return [
  C('explain','Explain the decision',`We agreed ${r} rounds because that is the contest I chose to make. ${f} wanting more is healthy. We can discuss the next step after this one.`,'explain',{safe:true,claim:{kind:'distance',value:r}}),
  C('own_decision','Own the disagreement',`That is their view, and I respect it. Mine was ${r}. I do not need everyone in the team to have an identical opinion.`,'candour',{safe:true,claim:{kind:'distance',value:r}}),
  C('correct','Put your foot down',`${f} should make the most of the ${r} rounds we agreed before asking for more. Career planning is not decided in front of a microphone.`,'correct',{targetId:slot.fighterId}),
  {...draw,secondary:true}, {...prediction,secondary:true}
 ];
 if(q.kind==='contradiction')return [
  C('clarify','Separate your view from theirs',`Fair question. I gave my prediction, not ${f}'s instructions. They are entitled to disagree, and nobody has to chase a finish for me.`,'clarify',{safe:true,targetId:slot.fighterId}),
  C('retract','Take it back',`I got carried away with the prediction. ${f} is right to focus on the fight. I should not have made the week about my words.`,'retract',{safe:true,targetId:slot.fighterId}),
  C('double_down','Stand by what you said',`I stand by my prediction. Believing in ${f} is not a criticism. They have their answer and I have mine.`,'double_down',{targetId:slot.fighterId,prediction:'stoppage'}), {...draw,secondary:true}
 ];
 if(q.kind==='opponent')return [respect,challenge,C('give_credit','Give the opponent credit',`I understand why ${o} believes it. I would be concerned if they did not. This is exactly why ${f} has to take the fight seriously.`,'candour',{safe:true,targetId:slot.opponentId}),{...back,secondary:true},{...prediction,secondary:true}];
 if(q.kind==='prediction')return [
  C('own_voice','Let the fighter own it',`${f} said it, and they can explain it. I like the belief. My job is to support the preparation, not guarantee how the fight ends.`,'support',{safe:true,targetId:slot.fighterId}),prediction,
  C('take_pressure_off','Take the pressure off',`I do not need a stoppage. I need ${f} to box intelligently. Win the fight first; the manner of it is not a promotional obligation.`,'protect',{safe:true,targetId:slot.fighterId}), {...challenge,secondary:true}
 ];
 if(q.kind==='exposure')return [
  C('protect','Respect their preference',`Yes. Sell the matchup and let ${f} concentrate. They do not owe us a different prediction every time a camera turns up.`,'protect',{safe:true,targetId:slot.fighterId}),
  C('share_load','Do your share of the work',`I will do my part. ${f} can answer when they have something to say. We can promote a show without pretending they love every interview.`,'candour',{safe:true,targetId:slot.fighterId}),
  C('demand_access','Expect them to play a part',`There is a public side to this job. I need ${f} to help us sell the show as well as prepare for it. I do not think that is unreasonable.`,'correct',{targetId:slot.fighterId}),{...prediction,secondary:true}, {...draw,secondary:true}
 ];
 return [C('performance','Talk about the performance',`I want ${f} to make good decisions when the plan gets tested. Winning matters, but I am not treating ${o} as a prop in someone else's career.`,'explain',{safe:true}),back,respect,{...prediction,secondary:true},{...challenge,secondary:true}];
}
function PRQuestions(s,slot){if(slot.dialogueVersion!==2)return PRQuestionsLegacy(s,slot);return [HMQuestion(s,slot),...(slot.questionCount>1?[{key:'waiting-followup',text:'The follow-up will depend on your answer.',choices:[],pendingFollowup:true}]:[])];}
function HMFollowup(s,slot,answer){
 const f=oe(s,slot.fighterId),o=oe(s,slot.opponentId),j=HMData(s).journalists[slot.journalist.id],evidence={id:answer.statementId,speakerId:s.player.companyId,speakerName:s.tables.companies[s.player.companyId].name,day:answer.day,quote:answer.quote,outletName:slot.outlet.name,visibility:'public',simulated:true},r=s.tables.bouts[slot.boutId].scheduledRounds;
 const C=(id,label,quote,intent,extra={})=>HMChoice(id,label,quote,intent,{targetId:slot.fighterId,...extra});
 const q={key:`followup:${answer.statementId}`,kind:'followup',targetId:slot.fighterId,evidence,follows:answer.statementId},pressed=PMFollow(s,slot,answer,q);
 if(pressed)return pressed;
 if(['insult'].includes(answer.intent)){
  q.kind='accountability';q.targetId=slot.opponentId;q.text=`You have just questioned ${o}'s ability. If the fight is as one-sided as you say, why should anyone pay to watch it?`;
  q.choices=[C('recognise','Acknowledge the challenge',`That came out too dismissively. ${o} is here to win and ${f} has to earn it. I am backing our fighter, not saying there is no contest.`,'repair',{targetId:slot.opponentId,safe:true}),C('stand_by','Stand by your judgement',`Because I believe ${f} can make a statement against someone who thinks they can win. ${o} does not have to agree with my assessment.`,'stand_by',{targetId:slot.opponentId}),C('boxing_answer','Explain it in boxing terms',`We are preparing for all ${r} rounds. My confidence is an opinion, not a result. ${o} will get the opportunity we agreed.`,'explain',{safe:true,targetId:slot.opponentId}),C('attack_press','Challenge the question',`You asked for an opinion and I gave one. Do not ask me to promote the fight and then act surprised when I back my fighter.`,'attack_press',{secondary:true,targetId:slot.journalist.id})];
 }else if(['predict','double_down'].includes(answer.intent)){
  const own=slot.contextEvidence.find(x=>x.speakerId===slot.fighterId),contrary=own?.stance==='no_prediction';q.kind='prediction_check';
  q.text=contrary?`${f} has explicitly avoided that prediction. What happens if they win on points—will they have let you down?`:`You are putting a stoppage on the record. Would a points win disappoint you?`;
  q.secondaryEvidence=contrary?own:undefined;
  q.choices=[C('no_pressure','Keep pressure off the fighter',`No. A points win is a win. That is my prediction to answer for, not a standard ${f} has to meet to keep my support.`,'clarify',{safe:true}),C('expect_finish','Keep the expectation high',`I expect the finish. I will back ${f} afterwards either way, but I am not going to pretend I have no expectation now.`,'double_down'),C('retract','Withdraw the guarantee',`I should leave it as confidence, not a guarantee. I back ${f} to win; I am withdrawing the stoppage prediction.`,'retract',{safe:true}),C('no_answer','Leave it there',`I have given you my prediction. I am not going to run through every possible result before the fight.`,'evade',{secondary:true})];
 }else if(['boundary','evade'].includes(answer.intent)){
  q.kind='press_boundary';q.targetId=slot.journalist.id;
  q.text=j?.persistence>=65?`I am asking for your view, not asking you to speak for them. What are you personally prepared to stand behind?`:`Understood. Then, as the promoter, what do you want people to judge you on this week?`;
  q.choices=[C('answer_directly','Give your own answer',`Judge me on the contest we put together. Both fighters agreed the terms and both have a chance to show their work. I take responsibility for that.`,'candour',{safe:true}),C('hold_boundary','Keep the boundary',`My position is that the fighters speak for themselves. You can question my decisions without asking me to rewrite their answers.`,'boundary',{safe:true}),C('attack_press','Make it confrontational',`You have asked and I have answered. Trying a different wording does not turn it into a better question.`,'attack_press',{targetId:slot.journalist.id})];
 }else if(answer.intent==='correct'){
  q.kind='public_disagreement';q.text=`Why tell ${f} that through us rather than in a private conversation?`;
  q.choices=[C('private','Take it back inside the camp',`You are right about the setting. That conversation belongs between us. I can disagree without putting ${f} on the spot publicly.`,'repair',{safe:true}),C('plain','Stand by being direct',`Because I was asked directly. I am not withdrawing the point, but I will discuss it with ${f} personally as well.`,'candour'),C('authority','Assert your authority',`I am responsible for the promotion. I should be able to say what I expect without every difference of opinion becoming a crisis.`,'stand_by'),C('back_them','Restate your support',`The disagreement does not change my support. I want ${f} to succeed. I should have made that clearer in the first answer.`,'clarify',{safe:true,secondary:true})];
 }else if(answer.intent==='retract'){
  q.kind='retraction';q.text=`So the earlier prediction should no longer be presented as your position?`;
  q.choices=[C('confirm_retract','Confirm the correction',`Correct. Keep both answers on the record. I changed my mind, and I do not want ${f} carrying a promise I should not have made.`,'candour',{safe:true}),C('move_on','Move on to the fight',`You have the correction. Let us give the fight itself some space now.`,'boundary',{safe:true}),C('own_mistake','Own the mistake',`Yes. I would rather correct myself than keep repeating something just to appear consistent.`,'repair',{safe:true})];
 }else if(['protect','support','clarify'].includes(answer.intent)){
  const other=slot.contextEvidence.find(x=>x.speakerId===slot.opponentId);q.kind='other_camp';q.evidence=other??evidence;
  q.text=other?.stance==='stoppage'?`${o} has been much more definite. They are predicting a stoppage. Do you see that as pressure on them or a warning to you?`:`And ${o} has had their say as well. Is there any part of their answer you agree with?`;
  q.choices=[C('acknowledge','Acknowledge the other camp',`I agree that they are entitled to their belief. Neither camp should confuse an interview with a result. We still have to earn everything.`,'respect',{safe:true,targetId:slot.opponentId}),C('back_work','Back the preparation',`I am not using their words as a scouting report. We prepared for ${o} as a boxer. What they say this week does not change that.`,'explain',{safe:true}),C('dismiss','Challenge their claim',`${o} is making a lot of the microphone. I think ${f} will make much more of the ring.`,'insult',{targetId:slot.opponentId}),C('no_comment','Avoid a back-and-forth',`They can keep their answer. I do not need the last word in every exchange.`,'boundary',{safe:true,secondary:true})];
 }else{
  q.kind='assessment';q.text=j?.style==='technical'?`What would make you reconsider the next step after these ${r} rounds?`:`That sounds measured. Are you leaving yourself room to change the plan if the performance is not what you expect?`;
  q.choices=[C('review','Leave room to learn',`Of course. We should learn from the actual fight. I would rather adapt than defend a plan just because I announced it confidently.`,'candour',{safe:true}),C('back_plan','Back your judgement',`I believe in the plan. That does not mean ignoring what happens, but I am not going into the week looking for reasons to lose confidence.`,'support',{safe:true}),C('fighter_view','Include the fighter',`${f} should be part of that discussion. We will watch the performance and talk before I announce another step for them.`,'explain',{safe:true}),C('ask_press','Turn the question around',`You will have a view afterwards too. Ask me then, when we both have something more useful than predictions.`,'boundary',{secondary:true})];
 }
 return q;
}
function HMInterpret(s,slot,q,choice){
 const f=s.tables.fighters[slot.fighterId],o=s.tables.fighters[slot.opponentId],j=HMData(s).journalists[slot.journalist.id],ownVoice=slot.contextEvidence.find(x=>x.speakerId===f.id),history=(j.memory??[]).slice(-10);
 const trust=gi(s,j.id,s.player.companyId)?.trust??50,autonomy=HMTrait(f,'autonomyDesire'),media=HMTrait(f,'mediaComfort'),sensitive=HMTrait(o,'embarrassmentSensitivity');
 let press=0,own=0,opponent=0,manager=0,ownManager=0,buzz=0;const notes=[];
 switch(choice.intent){
 case 'respect':press=j.style==='headline'?0:2;opponent=2+sensitive/45;manager=2;own=HMTrait(f,'assertiveness')>=80?0:1;buzz=.5;notes.push('You treated the opposing camp as a serious participant, not a prop.');break;
 case 'explain':press=1+j.candour/55;own=1+autonomy/70;opponent=1;buzz=.8;notes.push('You gave the interviewer a boxing or planning answer to work with.');break;
 case 'candour':press=2+j.candour/50;own=autonomy>=60?3:1;opponent=q.targetId===o.id?2:0;buzz=.5;notes.push('You owned your position rather than pretending everyone had agreed privately.');break;
 case 'support':press=j.style==='headline'?1:2;own=2+autonomy/65;buzz=1.5;notes.push('You left your fighter room to have a voice of their own.');break;
 case 'protect':own=media<40?5:autonomy>=70?0:2;press=j.style==='access'?-2:j.style==='headline'?-1:1;buzz=0;notes.push(media<40?'The public approach fits a fighter who dislikes the media circuit.':'Protection and speaking for someone are not always the same thing.');break;
 case 'predict':own=ownVoice?.stance==='no_prediction'?-3-HMTrait(f,'embarrassmentSensitivity')/40:media<35?-2:2+HMTrait(f,'assertiveness')/65;opponent=-2;manager=-1;press=history.some(m=>m.intent==='predict'&&m.disputed)?-1:j.style==='headline'?2:1;buzz=3.5;notes.push(ownVoice?.stance==='no_prediction'?'Your fighter explicitly avoided this prediction; that disagreement stays on the record.':'This is your prediction, not a guarantee the fighter has signed up to.');break;
 case 'double_down':own=ownVoice?.stance==='no_prediction'?-5:media<35?-3:2;opponent=-1;press=q.kind==='contradiction'||q.kind==='prediction_check'?-2:1;buzz=2;notes.push('You stood by the earlier position; people can compare it with the fighter’s own words.');break;
 case 'insult':own=media>=60&&HMTrait(f,'assertiveness')>=60?2:media<35?-2:0;opponent=-4-sensitive/24;manager=-2-HMTrait(s.tables.people[o.managerId],'loyalty')/40;press=j.style==='headline'?1:-2;buzz=3+j.heat/45;notes.push('The attack supplies a headline, but the opposing camp has been personally dismissed.');break;
 case 'correct':own=-2-autonomy/20-HMTrait(f,'embarrassmentSensitivity')/50;ownManager=-2;press=j.style==='ringside'?-1:1;buzz=1.5;notes.push('The disagreement is now public; an independent fighter may mind how you handled it more than the decision itself.');break;
 case 'clarify':press=1+j.candour/60;own=2+autonomy/70;opponent=.5;buzz=0;notes.push('You separated your opinion from what your fighter is being asked to deliver.');break;
 case 'retract':press=j.candour>=70?2:0;own=3;opponent=1;buzz=-1;notes.push('The correction is recorded alongside the original quote, rather than erasing it.');break;
 case 'repair':press=2;own=q.targetId===o.id?0:2;opponent=q.targetId===o.id?2:0;manager=q.targetId===o.id?1:0;ownManager=q.targetId===o.id?0:1;buzz=-.5;notes.push('The clarification can soften the reaction. It does not make the original remark disappear.');break;
 case 'boundary':press=j.style==='access'?0:-1;own=media<40?2:1;buzz=-.2;notes.push('You set a boundary; the interviewer may still ask you to answer for your own decisions.');break;
 case 'evade':press=-2-j.persistence/60;own=0;buzz=-.5;notes.push('The question remains unanswered in the transcript.');break;
 case 'stand_by':press=j.candour>=70?1:0;own=q.targetId===o.id?0:-2-autonomy/60;opponent=q.targetId===o.id?-2:0;manager=opponent<0?-1:0;buzz=1;notes.push('You have not withdrawn the earlier judgement.');break;
 case 'attack_press':press=-5-j.persistence/30;own=media<40?-1:0;opponent=0;buzz=j.heat>=60?2:0;notes.push('The exchange has become a story about your relationship with the interviewer.');break;
 }
 const evasions=history.filter(x=>['boundary','evade'].includes(x.intent)).length;
 if(['boundary','evade'].includes(choice.intent)&&evasions>=2){press-=Math.min(3,evasions);notes.push(`${j.name} remembers similar answers from you; this is no longer a first refusal.`);}
 if(choice.intent==='insult'&&history.filter(x=>x.intent==='insult').length>=2){buzz*=.45;press-=1;notes.push('Repeated provocation is getting less fresh attention.');}
 if(['repair','retract'].includes(choice.intent)&&history.filter(x=>['repair','retract'].includes(x.intent)).length>=3){press-=2;notes.push('Repeated corrections are beginning to look like a pattern.');}
 if(trust<35&&['explain','support'].includes(choice.intent)){press=Math.max(0,press-1);notes.push('A strained existing relationship makes a routine assurance less persuasive.');}
 if(choice.nudge){own+=choice.nudge.own??0;opponent+=choice.nudge.opponent??0;notes.push(choice.nudge.note);}
 const round=n=>Math.round(F(n,-10,6));
 return {press:round(press),own:round(own),opponent:round(opponent),manager:round(manager),ownManager:round(ownManager),buzz:Math.round(buzz*100)/100,notes};
}
function HMJournalistReply(s,slot,q,answer){
 const j=HMData(s).journalists[slot.journalist.id],n=slot.answers.length;
 const choices={
 insult:['That is a strong judgement. Let us examine what you mean.','You are entitled to that view. The other camp will have a response.'],
 correct:['That is a public disagreement, then—not necessarily a falling-out.','I understand your position. I will not present that as their answer.'],
 attack_press:['I am asking about what you said. You are free to disagree with the question.','I will keep the question and your answer together. People can judge the exchange.'],
 retract:['That correction is on the record. So is the original answer.','Understood. I will make clear you have changed that position.'],
 repair:['That is a distinction worth making. The earlier remark will still be part of the story.','All right. I will include the clarification, not just the first line.'],
 predict:['That is your prediction. I will ask you about it after the fight.','On the record, then. The result will give us something to come back to.'],
 boundary:j.persistence>=65?['I hear the boundary. The part about your own decision is still fair to ask.','All right, but declining the question is different from answering it.']:['Understood. We do not need to make them repeat an answer.','I will leave their answer as their answer.'],
 candour:['That is a clear answer. It leaves room for the people involved to disagree.','Fair enough. That is more useful than pretending there is no decision to explain.'],
 support:['I understand. You are backing the fighter, not rewriting their words.','All right. We have your view and theirs on the record.'],
 explain:['That gives us the reasoning, rather than just the headline.','Fair point. The fight will give people something to judge it against.']
 };
 return HMPick(s,`${slot.id}:${answer.statementId}:journalist`,choices[answer.intent]??['Understood. That is your position on the record.','All right. We will keep the answer in its context.']);
}
function HMQueueReply(ctx,slot,answer){
 const s=ctx.state,d=HMWrite(s),f=s.tables.fighters[slot.fighterId],o=s.tables.fighters[slot.opponentId],a=answer.effects;
 let fighter=a.opponent<=-3?o:a.own<=-3?f:null;
 if(!fighter)return;
 // One response from each camp per appearance; no chain-reaction spam.
 if(d.followups.some(x=>x.slotId===slot.id&&x.fighterId===fighter.id))return;
 const isPublic=fighter.id===o.id&&(HMTrait(fighter,'assertiveness')>=50||HMTrait(fighter,'mediaComfort')>=55);
 const actor=isPublic?fighter.id:fighter.managerId&&s.tables.people[fighter.managerId]?fighter.managerId:fighter.id;
 const item={id:W(s,'mf'),slotId:slot.id,eventId:slot.eventId,boutId:slot.boutId,fighterId:fighter.id,actorId:actor,kind:isPublic?'public_reply':'private_conversation',status:'scheduled',day:s.clock.day+1,source:HMCopyQuote(HMData(s).statements.find(x=>x.id===answer.statementId)),intent:answer.intent,outletId:slot.outlet.id,outletName:slot.outlet.name};
 d.followups.push(item);Bo(s,'human_media_followup',Qt(item.day,560),{eventId:slot.eventId,mediaFollowupId:item.id});
 answer.followupId=item.id;
}
function HMClose(ctx,slot,note){
 if(slot.status==='completed')return;
 const s=ctx.state,e=s.tables.events[slot.eventId],c=s.tables.companies[s.player.companyId];
 slot.status='completed';slot.closedDay=s.clock.day;slot.note=note??'The interview is on the record. Reactions and later replies remain attached to it.';
 Rr(s,m=>m.pressSlotId===slot.id);Ve(s,'eventId',slot.eventId,x=>x.kind==='press_deadline'&&x.payload.pressSlotId===slot.id);
 const strongest=slot.answers.find(a=>['insult','predict','correct','attack_press'].includes(a.intent))??slot.answers[0];
 if(strongest){
  const news=Ye(ctx,{headline:`${slot.outlet.name} / simulated: ${slot.journalist.name} speaks to ${c.shortName||c.name}`,body:[`${e?.name??'The show'} · ${slot.label}. All dialogue is fictional game content.`,...slot.contextEvidence.filter(x=>x.speakerId!==c.id).map(x=>`${x.speakerName}, earlier: “${x.quote}”`),...slot.answers.flatMap(a=>[`${slot.journalist.name}: ${a.question}`,`${c.name}: “${a.quote}”`])],kind:'announcement',refs:{eventId:slot.eventId,fighterIds:[slot.fighterId,slot.opponentId]},countryId:c.countryId});slot.newsId=news.id;
 }
 PRWrite(s).history.push({slotId:slot.id,eventId:slot.eventId,day:s.clock.day,outlet:slot.outlet.name});
 const report=ut(s,{category:'press',priority:'low',title:`The conversation: ${slot.outlet.name}`,body:[`${slot.journalist.name} spoke to you after both camps had their say.`,...PRImpactLines(s,slot)],refs:{eventId:slot.eventId,fighterId:slot.fighterId},actions:[{key:'transcript',label:'Read the full exchange',route:`/press?interview=${slot.id}`}]});report.pressReportId=slot.id;
 const j=HMWrite(s).journalists[slot.journalist.id];j.meetings=(j.meetings??0)+1;
}
function PRAnswer(ctx,slot,choice,delegated=false){
 if(slot.dialogueVersion!==2)return PRAnswerLegacy(ctx,slot,choice,delegated);
 const s=ctx.state,e=s.tables.events[slot.eventId],c=s.tables.companies[s.player.companyId],q=slot.questions[slot.answers.length],j=HMWrite(s).journalists[slot.journalist.id];
 const raw=HMInterpret(s,slot,q,choice),scale=delegated?.55:1;
 const ev=ctx.emit('MediaQuotePublished',{actorIds:[c.id],entityIds:[e.id,slot.fighterId,slot.opponentId,slot.outlet.id,j.id],payload:{pressSlotId:slot.id,question:q.key,quote:choice.quote,basedOn:q.evidence?.id,intent:choice.intent,simulated:true},visibility:'public'});
 const statement=HMRecord(ctx,{speakerId:c.id,role:'Promoter',quote:choice.quote,question:q.text,intent:choice.intent,stance:choice.intent,claim:choice.claim,prediction:choice.prediction,targetId:choice.targetId,replyToId:q.evidence?.id,slotId:slot.id,boutId:slot.boutId,eventId:e.id,outletId:slot.outlet.id,outletName:slot.outlet.name,journalistId:j.id,domainEventId:ev.eventId});
 const actual={press:0,own:0,opponent:0,manager:0,ownManager:0,journalist:0,buzz:0};
 // Independent journalist and outlet relationships; shared managers get one
 // combined reaction, not two unnoticed applications of the same penalty.
 const actors=new Map(),add=(key,id,delta)=>{if(!id)return;const entry=actors.get(id)??{keys:[],delta:0};entry.keys.push(key);entry.delta+=delta;actors.set(id,entry);};
 add('journalist',j.id,raw.press);add('press',slot.outlet.id,raw.press*.65);add('own',slot.fighterId,raw.own);add('opponent',slot.opponentId,raw.opponent);
 add('manager',s.tables.fighters[slot.opponentId]?.managerId,raw.manager);add('ownManager',s.tables.fighters[slot.fighterId]?.managerId,raw.ownManager);
 for(const [actor,data] of actors){const change=PRChangeRelationship(ctx,actor,Math.round(F(data.delta*scale,-10,6)),ev.eventId);actual[data.keys[0]]=change;
  if(change)_e(ctx,{actorId:actor,subjectId:c.id,sourceEventId:ev.eventId,category:change<0?'public_embarrassment':choice.intent==='candour'?'honest_disclosure':'support_given',interpretation:`Simulated ${slot.outlet.name} interview, after ${q.evidence?.speakerName??'a question'}: “${choice.quote}”`,intensity:Math.round(F(change*3,-35,25)),decayRule:change<=-5?'slow':'normal'});
 }
 const rng=nt(s.meta.seed,`living-coverage:${slot.key}:${q.key}:${choice.id}`);actual.buzz=Math.round(raw.buzz*slot.outlet.coverageWeight*(.9+rng.float()*.2)*scale*100)/100;
 c.reputation.byAudience.press=O((c.reputation.byAudience.press??50)+Math.round(actual.press*.3));PRAddBuzz(s,e,actual.buzz);
 const answer={question:q.text,questionKey:q.key,choiceId:choice.id,quote:choice.quote,intent:choice.intent,targetId:choice.targetId,tone:choice.tone,effects:actual,notes:raw.notes,day:s.clock.day,delegated,prediction:choice.prediction,eventId:ev.eventId,statementId:statement.id,evidence:q.evidence?structuredClone(q.evidence):undefined,secondaryEvidence:q.secondaryEvidence?structuredClone(q.secondaryEvidence):undefined};
 // A second endorsement is not another payable reputation bet on the same
 // outcome. Corrections keep the old statement and mark its prediction retired.
 if(answer.prediction&&Object.values(PRData(s).slots).some(x=>x.boutId===slot.boutId&&(x.answers??[]).some(a=>a.prediction&&!a.reviewed))){answer.predictionRepeated=true;answer.prediction=undefined;}
 if(choice.intent==='retract')for(const old of Object.values(PRData(s).slots))if(old.boutId===slot.boutId)for(const a of old.answers??[])if(a.prediction&&!a.reviewed){a.reviewed=true;a.predictionWithdrawn=true;a.review=`Withdrawn publicly on ${Q(s.clock.day,'short')}; the original quote remains in the transcript.`;}
 answer.journalistReply=HMJournalistReply(s,slot,q,answer);
 j.memory.push({day:s.clock.day,slotId:slot.id,statementId:statement.id,quote:answer.quote,intent:answer.intent,boutId:slot.boutId,disputed:q.kind==='contradiction'||(choice.intent==='predict'&&slot.contextEvidence.some(x=>x.speakerId===slot.fighterId&&x.stance==='no_prediction'))});j.memory=j.memory.slice(-32);
 if(['boundary','evade'].includes(choice.intent))j.evasions=(j.evasions??0)+1;
 slot.answers.push(answer);slot.status='partial';HMQueueReply(ctx,slot,answer);
 if(slot.answers.length===1&&slot.questionCount>1){slot.questions[1]=HMFollowup(s,slot,answer);}
 else HMClose(ctx,slot);
 return answer;
}
function PRImpactLines(s,slot){if(slot.dialogueVersion!==2)return PRImpactLinesLegacy(s,slot);const last=slot.answers.at(-1);return [...new Set(slot.answers.flatMap(a=>a.notes??[]))].slice(0,3).concat(last?`${slot.journalist.name}: “${last.journalistReply}”`:[]);}
function HMApplyReply(ctx,item){
 if(item.status!=='scheduled')return;
 const s=ctx.state,slot=PRData(s).slots[item.slotId],b=s.tables.bouts[item.boutId],f=s.tables.fighters[item.fighterId];
 if(!slot||!b||!f||b.status==='cancelled'||s.tables.events[item.eventId]?.status==='cancelled'){item.status='cancelled';return;}
 const source=item.source,fname=oe(s,f.id),actorName=HMName(s,item.actorId),manager=item.actorId!==item.fighterId;
 let quote;
 if(item.kind==='public_reply')quote=HMPick(s,item.id,[`I heard what was said. I signed to compete, not to be talked about as if the result had been arranged. Keep that quote on the record.`,`That is their opinion. I do not need their approval, but I do expect to be treated as someone who is here to win.`]);
 else if(item.intent==='correct')quote=manager?`${fname} understands you make the promotional decisions. The problem is being corrected in public. Could you explain disagreements to us privately first?`:`We can disagree about a plan. I would rather you spoke to me before correcting me in an interview. Can we keep that conversation between us?`;
 else if(['predict','double_down'].includes(item.intent))quote=manager?`${fname} has already said they do not want the stoppage pressure. Please make clear that a points win is not letting you down.`:`I said I did not want to chase a prediction. I need to know a points win is not going to be treated as a disappointment.`;
 else quote=manager?`${fname} heard the interview. Confidence is one thing; dismissing someone publicly is another. Please keep it professional.`:`I heard the interview. I do not want preparation turning into a row about what we said to a camera.`;
 const record=HMRecord(ctx,{key:`followup:${item.id}`,speakerId:item.actorId,speakerName:actorName,role:manager?'Manager':item.fighterId===slot.fighterId?'Your fighter':'Opponent',question:item.kind==='public_reply'?`What is your response to the promoter saying “${source.quote}”?`:'Private message about the interview',quote,stance:item.kind==='public_reply'?'pushback':'private_concern',replyToId:source.id,boutId:item.boutId,eventId:item.eventId,slotId:slot.id,outletId:slot.outlet.id,outletName:slot.outlet.name,visibility:item.kind==='public_reply'?'public':'private'});
 item.status='delivered';item.deliveredDay=s.clock.day;item.statementId=record.id;item.reply=quote;item.needsReply=item.kind==='private_conversation';
 const report=ut(s,{category:'press',priority:'normal',title:item.kind==='public_reply'?`${fname} responds to your interview`:`Private: ${actorName} wants a word`,body:[`Your quote: “${source.quote}”`,`${actorName}: “${quote}”`,item.kind==='public_reply'?'This is a public in-game reply. A later interviewer can ask you about it.':'This message is private. Journalists cannot use it as a public statement.'],refs:{eventId:item.eventId,fighterId:item.fighterId,personId:manager?item.actorId:undefined},actions:[{key:'reply',label:item.needsReply?'Read & reply privately':'Read the exchange',route:`/press?followup=${item.id}`}]});item.inboxId=report.id;report.mediaFollowupId=item.id;
 if(item.kind==='public_reply')Ye(ctx,{headline:`Simulated / ${slot.outlet.name}: ${fname} answers back`,body:[`Fictional game exchange. Promoter: “${source.quote}”`,`${fname}: “${quote}”`],kind:'announcement',refs:{eventId:item.eventId,fighterIds:[item.fighterId]}});
}
function HMReplyErrors(s,id){const item=HMData(s).followups.find(x=>x.id===id);if(!item||item.status!=='delivered'||!item.needsReply)return [PRFail('That private conversation is not waiting for a reply.')];return td(s);}
function HMMaintain(ctx){
 const s=ctx.state;if(!s.player.companyId)return;HMInitialise(ctx);HMReviewFighterClaims(ctx);const d=HMWrite(s);if(d.lastMaintenanceDay===s.clock.day)return;d.lastMaintenanceDay=s.clock.day;
 for(const item of d.followups)if(item.status==='delivered'&&item.needsReply&&s.clock.day-item.deliveredDay>14){item.needsReply=false;item.status='filed';item.note='No private reply was sent. The original concern remains in memory.';if(item.inboxId)Rr(s,m=>m.id===item.inboxId);}
 // Keep compact snapshots in slots/followups so bounded global retention does
 // not erase the evidence under an old question.
 if(d.statements.length>600)d.statements.splice(0,d.statements.length-600);
 if(d.followups.length>120){const keep=d.followups.filter(x=>x.status==='scheduled'||x.needsReply),closed=d.followups.filter(x=>!keep.includes(x)).slice(-Math.max(0,120-keep.length));d.followups=[...closed,...keep];}
}
function HMRegister(){
 it('human_media_followup',(ctx,job)=>{const item=HMData(ctx.state).followups.find(x=>x.id===job.payload.mediaFollowupId);if(item)HMApplyReply(ctx,item);});
 ke('EndPressInterview',{validate(s,c){const errors=PRSlotErrors(s,c.pressSlotId);if(errors.length)return errors;const slot=PRData(s).slots[c.pressSlotId];return slot.dialogueVersion===2&&slot.answers.length>0?[]:[PRFail('Give an answer first, or decline the interview.')];},apply(ctx,c){const slot=PRData(ctx.state).slots[c.pressSlotId],j=HMData(ctx.state).journalists[slot.journalist.id];slot.endedEarly=true;PRChangeRelationship(ctx,j.id,j.persistence>=70?-2:-1);HMClose(ctx,slot,'You ended the interview after your first answer. The unanswered follow-up stays in the transcript.');ctx.note('Interview wrapped up. Your published answer stays on the record.');}});
 ke('ReplyMediaFollowup',{validate(s,c){const errors=HMReplyErrors(s,c.followupId);if(!['acknowledge','clarify','stand'].includes(c.reply))errors.push(PRFail('Choose one of the displayed private replies.'));return errors;},apply(ctx,c){const s=ctx.state,item=HMData(s).followups.find(x=>x.id===c.followupId),quotes={acknowledge:'I hear the concern. I should have spoken to you privately rather than leaving you to answer for an interview.',clarify:'My opinion was not an instruction or a condition of my support. Let us discuss it directly rather than through the coverage.',stand:'I understand you disagree. I stand by what I said, but I am prepared to hear your view privately.'};item.playerReply=quotes[c.reply];item.playerReplyDay=s.clock.day;item.needsReply=false;item.status='answered';
  const ev=ctx.emit('PrivateMediaConversation',{actorIds:[s.player.companyId,item.actorId],entityIds:[item.boutId],payload:{followupId:item.id,reply:c.reply},visibility:'private',visibleToCompanyIds:[s.player.companyId]});
  const f=s.tables.fighters[item.fighterId],recovery=c.reply==='acknowledge'?2:c.reply==='clarify'?(HMTrait(f,'candourPreference')>=60?2:1):HMTrait(f,'autonomyDesire')>=70?-1:0;
  for(const id of new Set([item.actorId,item.fighterId]))PRChangeRelationship(ctx,id,recovery,ev.eventId);
  _e(ctx,{actorId:item.actorId,subjectId:s.player.companyId,sourceEventId:ev.eventId,category:recovery>=0?'honest_disclosure':'support_withheld',interpretation:`Private discussion of the interview: “${item.playerReply}”`,intensity:recovery*4,decayRule:'normal'});
  item.response=recovery>0?'They appreciate being addressed directly. The public remark is not forgotten.':recovery<0?'They heard you out but remain unhappy with how the disagreement was handled.':'You have heard each other’s position; there is no immediate change of mind.';
  Rr(s,m=>m.mediaFollowupId===item.id);ctx.note('Private reply sent. No public statement or contract was created.');}});
}
function HMNotes(s,slot){return HMData(s).followups.filter(x=>x.slotId===slot.id&&['delivered','answered','filed'].includes(x.status));}
function HMQuoteSource({s,quote,compact=false}){
 if(!quote)return null;
 return l('aside',{class:`hm-source${compact?' compact':''}`,'data-testid':'media-source-'+quote.id,children:[
 l('div',{class:'hm-source-meta',children:[l('span',{class:'hm-source-role',children:quote.role??(quote.speakerId===s.player.companyId?'Promoter':'On the record')}),l('strong',{children:quote.speakerName}),l('small',{children:`${Q(quote.day,'short')} · ${quote.outletName??'Media'}`})]}),
 l('blockquote',{children:`“${quote.quote}”`}),quote.review&&l('p',{class:'small muted',children:quote.review}),
 quote.qualification&&l('details',{children:[l('summary',{children:'Subsequent clarification — keep both answers in context'}),l(HMQuoteSource,{s,quote:quote.qualification,compact:true})]}),
 quote.question&&l('details',{children:[l('summary',{children:'What they were asked'}),l('p',{class:'small',children:quote.question})]})]});
}
function HMNotesPanel({s,slot}){const notes=HMNotes(s,slot);return notes.length?l('section',{class:'hm-aftermath','data-testid':'media-aftermath',children:[l('h3',{children:'After the interview'}),...notes.map(x=>l('a',{class:'hm-aftermath-row',href:J('/press?followup='+x.id),children:[l('span',{class:'hm-privacy',children:x.kind==='public_reply'?'PUBLIC REPLY':'PRIVATE MESSAGE'}),l('strong',{children:HMName(s,x.actorId)}),l('p',{children:x.reply}),l('small',{children:x.needsReply?'Read & reply privately →':'Read the exchange →'})]},x.id))]}):null;}
function PRReaction({s,slot,answer}){
 if(slot.dialogueVersion!==2||!answer.intent)return PRReactionLegacy({s,slot,answer});
 return l('div',{class:'hm-reaction','data-testid':'press-reaction',children:[l('p',{class:'hm-journalist-line',children:[l('strong',{children:`${slot.journalist.name}: `}),`“${answer.journalistReply}”`]}),
 answer.notes?.length>0&&l('p',{class:'small muted',children:answer.notes[0]}),answer.prediction&&l('p',{class:'hm-on-record',children:answer.review??'Your stoppage prediction is on the record. It will be checked against the actual result.'})]});
}
function HMTranscript({s,slot}){return l('div',{class:'hm-transcript',children:[
 ...slot.answers.map((a,i)=>l('section',{class:'hm-transcript-turn',children:[l('small',{class:'ux-eyebrow',children:`${slot.journalist.name} · Question ${i+1}`}),l('h4',{children:a.question}),a.evidence&&l('details',{children:[l('summary',{children:`Source: ${a.evidence.speakerName}`}),l(HMQuoteSource,{s,quote:a.evidence})]}),l('p',{class:'hm-you-label',children:'You'}),l('blockquote',{children:`“${a.quote}”`}),l(PRReaction,{s,slot,answer:a})]},i)),
 slot.endedEarly&&slot.questions[slot.answers.length]&&l('div',{class:'hm-unanswered',children:[l('small',{children:'Follow-up not answered'}),l('p',{children:slot.questions[slot.answers.length].text})]})]});}
function PRInterview(props){return props.slot.dialogueVersion===2?l(HMInterview,props):l(PRInterviewLegacy,props);}
function HMInterview({s,slot}){
 const store=Te(),[selected,setSelected]=z(null),[more,setMore]=z(false),[pending,setPending]=z(false),[confirm,setConfirm]=z(false),question=slot.questions?.[slot.answers.length];
 const active=PRSlotValid(s,slot)&&['invited','partial'].includes(slot.status)&&slot.expiresDay>=s.clock.day,busy=store.busy.value||store.advancing.value||pending||!!store.readOnlyReason.value;
 const heading=Zo(null),previousCount=Zo(slot.answers.length);mi(()=>{setSelected(null);setMore(false);setConfirm(false);if(slot.answers.length>previousCount.current&&active){heading.current?.focus({preventScroll:true});heading.current?.scrollIntoView({block:'start',behavior:'auto'});}previousCount.current=slot.answers.length;},[slot.id,slot.answers.length,active]);
 const execute=async command=>{setPending(true);try{return await store.execute(command,{silent:true});}finally{setPending(false);}};
 const shown=question?.choices.filter(c=>!c.secondary||more)??[],j=HMData(s).journalists[slot.journalist.id]??slot.journalist,e=s.tables.events[slot.eventId],otherQuotes=(slot.contextEvidence??[]).filter(x=>x.id!==question?.evidence?.id);
 const keys=(ev,i)=>{if(!['ArrowDown','ArrowUp','ArrowRight','ArrowLeft'].includes(ev.key))return;ev.preventDefault();const step=['ArrowDown','ArrowRight'].includes(ev.key)?1:-1,n=(i+step+shown.length)%shown.length;setSelected(shown[n].id);ev.currentTarget.parentElement.querySelectorAll('[role=radio]')[n]?.focus();};
 return l('article',{class:'pr-interview hm-interview','data-testid':'press-interview',children:[
 l('header',{class:'hm-header',children:[l('div',{class:'hm-avatar','aria-hidden':'true',children:j.name.split(' ').map(x=>x[0]).join('')}),l('div',{class:'hm-reporter',children:[l('div',{class:'hm-kicker',children:[l('span',{children:slot.outlet.name}),l('span',{class:active?'hm-recording':'hm-recorded',children:active?'ON THE RECORD':slot.delegated?'DELEGATED':'TRANSCRIPT'})]}),l('h2',{children:j.name}),l('p',{children:j.description}),l('small',{class:'muted',children:'Fictional correspondent · '+slot.label})]})]}),
 l('div',{class:'hm-match',children:[l('a',{href:J('/fighter/'+slot.fighterId),children:oe(s,slot.fighterId)}),l('span',{children:'v'}),l('a',{href:J('/fighter/'+slot.opponentId),children:oe(s,slot.opponentId)}),l('small',{children:`${s.tables.bouts[slot.boutId]?.scheduledRounds??''} rounds · ${Q(slot.eventDay,'short')}`})]}),
 active&&question?l(V,{children:[
 l('div',{class:'hm-progress',children:[l('span',{children:slot.answers.length?'ONE FOLLOW-UP':'ONE QUESTION + A FOLLOW-UP'}),l('small',{children:`By ${Q(slot.expiresDay,'short')} · no contracts or promises signed here`})]}),
 slot.answers.length>0&&l('details',{class:'hm-last-answer',children:[l('summary',{children:'Your previous answer & the reaction'}),l('blockquote',{children:`“${slot.answers.at(-1).quote}”`}),l(PRReaction,{s,slot,answer:slot.answers.at(-1)})]}),
 l('section',{class:'hm-current',children:[
 question.evidence&&l(HMQuoteSource,{s,quote:question.evidence}),question.fact&&l('p',{class:'hm-fact','data-testid':'media-fact',children:[l('small',{children:'FROM THE RECORD'}),l('span',{children:question.fact})]}),
 otherQuotes.length>0&&l('details',{class:'hm-other-voices','data-testid':'media-context',children:[l('summary',{children:`Also on the record · ${otherQuotes.map(x=>x.speakerName).join(' / ')}`}),l('div',{class:'hm-context-grid',children:otherQuotes.map(q=>l(HMQuoteSource,{s,quote:q,compact:true},q.id))})]}),
 l('div',{class:'hm-question-title',children:[l('span',{class:'ux-eyebrow',children:slot.answers.length?`${j.name} follows up`:`${j.name} asks`}),l('h3',{tabIndex:-1,ref:heading,'data-testid':'media-question',children:question.text})]}),
 l('div',{class:'hm-choices',role:'radiogroup','aria-label':'Your answer',children:shown.map((choice,i)=>l('button',{type:'button',role:'radio','aria-checked':selected===choice.id,class:`hm-choice${selected===choice.id?' selected':''}`,disabled:busy,onClick:()=>setSelected(choice.id),onKeyDown:ev=>keys(ev,i),'data-testid':'press-quote-'+choice.id,children:[l('span',{class:'hm-choice-mark','aria-hidden':'true',children:selected===choice.id?'●':'○'}),l('span',{class:'hm-choice-body',children:[l('strong',{children:choice.tone}),l('span',{children:`“${choice.quote}”`})]})]},choice.id))}),
 question.choices.some(x=>x.secondary)&&l('button',{class:'btn btn-ghost btn-sm hm-more',disabled:busy,onClick:()=>{setMore(!more);if(more&&question.choices.find(x=>x.id===selected)?.secondary)setSelected(null);},'data-testid':'media-more',children:more?'Fewer answers ↑':'Other ways to answer ↓'}),
 l('p',{class:'hm-selection-note',role:'status',children:selected?'Ready to say this on the record.':'Choose your words. Nothing is said until you publish.'})]}),
 l('footer',{class:'hm-controls',children:[l(HMNotices,{}),l('button',{class:'btn btn-primary',disabled:busy||!selected,onClick:()=>execute({type:'AnswerPress',pressSlotId:slot.id,questionIndex:slot.answers.length,choiceId:selected}),'data-testid':'press-publish',children:pending?'Publishing…':'Say it on the record →'}),l('button',{class:'btn btn-sm',disabled:busy,onClick:()=>execute({type:'DelegatePress',pressSlotId:slot.id}),'data-testid':'press-delegate',children:slot.answers.length?'Delegate the rest':'Delegate'}),slot.answers.length>0?l('button',{class:'btn btn-ghost btn-sm',disabled:busy,onClick:()=>execute({type:'EndPressInterview',pressSlotId:slot.id}),'data-testid':'media-wrap',children:'Wrap up now'}):l('button',{class:'btn btn-ghost btn-sm',disabled:busy,onClick:()=>setConfirm(!confirm),'data-testid':'press-decline',children:'Decline…'})]}),
 confirm&&l('div',{class:'hm-confirm',children:[l('p',{children:'Decline this appearance? The outlet may be disappointed. The fight itself is unchanged.'}),l('button',{class:'btn btn-danger btn-sm',disabled:busy,onClick:()=>execute({type:'DeclinePress',pressSlotId:slot.id}),'data-testid':'press-confirm-decline',children:'Decline interview'}),l('button',{class:'btn btn-ghost btn-sm',onClick:()=>setConfirm(false),children:'Keep interview'})]})
 ]}):l(V,{children:[
 l(HMNotices,{}),l('div',{class:'hm-complete',children:[l('div',{children:[l('h3',{children:slot.delegated?'Handled for you':slot.status==='completed'?'You are off the microphone.':he(slot.status)}),l('p',{class:'muted',children:slot.note??'The exchange is saved below. New replies will arrive in your inbox, not as compulsory interviews.'})]}),l('button',{class:'btn btn-primary',disabled:busy,onClick:()=>PRContinue('decision'),'data-testid':'press-continue',children:'Continue →'})]}),
 l('details',{class:'hm-earlier',children:[l('summary',{children:'Both camps before the interview'}),l('div',{class:'hm-context-grid',children:(slot.contextEvidence??[]).map(q=>l(HMQuoteSource,{s,quote:q},q.id))})]}),
 l(HMTranscript,{s,slot}),l(HMNotesPanel,{s,slot}),l('div',{class:'hm-end-links',children:[l('a',{class:'btn btn-sm',href:J('/press'),children:'Media room'}),e&&l('a',{class:'btn btn-ghost btn-sm',href:J('/event/'+e.id+'?tab=tickets'),children:'Box office'})]})
 ]}),
 l('p',{class:'hm-disclaimer',children:'All dialogue is simulated. Journalists have authored personalities and memories, not a live AI connection. Publicity affects demand—not invented ticket sales or fight results.'})]});
}
function HMVoices({s}){
 const [search,setSearch]=z(''),query=search.trim().toLowerCase(),all=HMPublicStatements(s),items=all.filter(q=>!query||`${q.speakerName} ${q.quote} ${q.outletName}`.toLowerCase().includes(query)).slice(0,24);
 return l('section',{class:'hm-voices','data-testid':'media-voices',children:[l('div',{class:'hm-voices-head',children:[l('div',{children:[l('h2',{children:'Around the microphones'}),l('p',{class:'muted',children:'What fighters, opponents and you have actually said in this career. Private messages stay private.'})]}),l('label',{class:'hm-search',children:[l('span',{class:'sr-only',children:'Search public statements'}),l('input',{type:'search',placeholder:'Search names or quotes',value:search,onInput:ev=>setSearch(ev.currentTarget.value)})]})]}),
 items.length?l('div',{class:'hm-voice-list',children:items.map(q=>l('article',{class:'hm-voice-card',children:[l(HMQuoteSource,{s,quote:q}),l('div',{class:'hm-voice-links',children:[q.replyToId&&l('span',{class:'small muted',children:'Replying to an earlier recorded statement'}),q.slotId&&PRData(s).slots[q.slotId]&&l('a',{href:J('/press?interview='+q.slotId),children:'Full interview →'})]})]},q.id))}):l('div',{class:'pr-empty',children:[l('h3',{children:query?'No matching public statements.':'No public comments yet.'}),l('p',{children:'Fighters and opponents speak when an eligible fight-week appearance begins. Earlier quotes are not invented on import.'})]})]});
}
function HMJournalists({s}){const people=Object.values(HMData(s).journalists);return people.length?l('section',{class:'hm-journalists','data-testid':'media-journalists',children:[l('h2',{children:'People you deal with'}),l('div',{class:'hm-journalist-grid',children:people.map(j=>{const r=gi(s,j.id,s.player.companyId)?.trust??50;return l('article',{class:'card hm-journalist-card',children:[l('small',{class:'ux-eyebrow',children:j.outletName}),l('h3',{children:j.name}),l('p',{children:j.description}),l('span',{class:'hm-relationship-label',children:r>=65?'Good working relationship':r<=35?'A strained relationship':'Still forming a view'}),l('small',{class:'muted',children:`${j.meetings??0} completed interviews · fictional correspondent`}),j.memory?.length>0&&l('details',{children:[l('summary',{children:'What they remember'}),...j.memory.slice(-3).reverse().map(m=>l('div',{class:'hm-memory',children:[l('small',{children:Q(m.day,'short')}),l('blockquote',{children:`“${m.quote}”`}),PRData(s).slots[m.slotId]&&l('a',{href:J('/press?interview='+m.slotId),children:'Read the exchange'})]},m.statementId))]})]},j.id);})})]}):null;}
function HMFollowupDetail({s,id}){
 const store=Te(),item=HMData(s).followups.find(x=>x.id===id),[pending,setPending]=z(false);if(!item||item.status==='scheduled')return l('div',{class:'pr-empty',children:'That follow-up has not arrived or is no longer retained.'});
 const busy=pending||store.busy.value||store.advancing.value||!!store.readOnlyReason.value,send=async reply=>{setPending(true);try{await store.execute({type:'ReplyMediaFollowup',followupId:id,reply},{silent:true});}finally{setPending(false);}};
 return l('article',{class:'hm-followup card','data-testid':'media-followup',children:[l(HMNotices,{}),l('div',{class:'hm-followup-head',children:[l('span',{class:'hm-privacy',children:item.kind==='public_reply'?'PUBLIC RESPONSE':'PRIVATE · NOT FOR THE PRESS'}),l('h2',{children:HMName(s,item.actorId)}),l('small',{class:'muted',children:Q(item.deliveredDay??item.day,'short')})]}),item.source&&l(HMQuoteSource,{s,quote:item.source}),l('blockquote',{class:'hm-reply-quote',children:`“${item.reply??item.note??'This conversation is closed.'}”`}),
 item.needsReply?l('div',{class:'hm-private-choices',children:[l('p',{class:'muted',children:'Reply privately. This does not publish a quote, change a contract or erase the original interview.'}),...[['acknowledge','Acknowledge the concern','I should have spoken to you privately.'],['clarify','Clarify your meaning','My opinion is not an instruction or a condition of support.'],['stand','Stand by your view','I disagree, but I am prepared to hear you out.']].map(([key,label,quote])=>l('button',{class:'hm-choice',disabled:busy,onClick:()=>send(key),'data-testid':'media-private-'+key,children:[l('span',{class:'hm-choice-body',children:[l('strong',{children:label}),l('span',{children:quote})]})]},key))]}):item.playerReply&&l('div',{class:'hm-private-sent',children:[l('h3',{children:'Your private reply'}),l('blockquote',{children:`“${item.playerReply}”`}),l('p',{children:item.response})]}),
 l('div',{class:'hm-end-links',children:[l('a',{class:'btn btn-sm',href:J('/press?interview='+item.slotId),children:'Original interview'}),l('a',{class:'btn btn-sm',href:J('/inbox'),children:'Back to inbox'}),l('button',{class:'btn btn-primary btn-sm',disabled:busy,onClick:()=>PRContinue('decision'),children:'Continue →'})]})]});
}
function HMReviewFighterClaims(ctx){
 const s=ctx.state;for(const q of HMData(s).statements){
  if(q.claim!=='stoppage'||q.reviewed||!s.tables.fighters[q.speakerId])continue;
  const b=s.tables.bouts[q.boutId];if(!b||b.status==='cancelled'){q.reviewed=true;q.reviewNotScored=true;q.review='Fight cancelled; prediction not scored.';continue;}
  if(!b.result||!['completed','no_contest'].includes(b.status))continue;
  q.reviewed=true;if(b.result.outcome==='no_contest'){q.reviewNotScored=true;q.review='No contest; prediction not scored.';continue;}
  const ownSide=b.fighterAId===q.speakerId?'A':'B',won=b.result.outcome===ownSide,stopped=won&&['KO','TKO','RTD'].includes(b.result.method);
  q.review=stopped?`The prediction was delivered with a ${b.result.method} win.`:won?`The fight was won by ${b.result.method}, not by stoppage.`:b.result.outcome==='draw'?`The fight ended in a draw (${b.result.method}).`:`The fight was lost by ${b.result.method}.`;
  q.predictionCorrect=stopped;
 }
}
function PRReviewPredictions(ctx){
 PRReviewPredictionsLegacy(ctx);HMReviewFighterClaims(ctx);
 const s=ctx.state;
 for(const slot of Object.values(PRData(s).slots))if(slot.dialogueVersion===2){const j=HMData(s).journalists[slot.journalist?.id];if(!j)continue;
  for(const a of slot.answers??[]){if(!a.prediction||!a.reviewed||a.humanPredictionReviewed)continue;a.humanPredictionReviewed=true;
   const b=s.tables.bouts[slot.boutId];if(a.predictionWithdrawn||!b?.result||b.result.outcome==='no_contest')continue;
   const won=b.result.outcome===(b.fighterAId===slot.fighterId?'A':'B'),correct=won&&['KO','TKO','RTD'].includes(b.result.method);
   PRChangeRelationship(ctx,j.id,correct?2:-3,a.eventId);
   j.memory.push({day:s.clock.day,slotId:slot.id,statementId:a.statementId,quote:a.quote,intent:'result_review',boutId:slot.boutId,disputed:!correct,resultReview:a.review});j.memory=j.memory.slice(-32);
  }
 }
}
function HMRelevantPromoter(s,boutId,fighterId){
 const records=HMPublicStatements(s,{boutId,speakerId:s.player.companyId}),relevant=records.filter(x=>!fighterId||x.targetId===fighterId),latest=relevant[0];
 const active=Object.values(PRData(s).slots).filter(x=>x.boutId===boutId).flatMap(x=>(x.answers??[]).filter(a=>a.prediction&&!a.reviewed).map(a=>({...a,fighterId:x.fighterId}))).find(x=>!fighterId||x.fighterId===fighterId);
 // New corrections qualify the old position; they never vanish merely
 // because another comment was made. Private replies are deliberately absent.
 if(latest&&['insult','correct'].includes(latest.intent))return latest;
 if(active){const original=records.find(x=>x.id===active.statementId);if(original){const clarification=records.find(x=>x.at>=original.at&&['clarify','repair'].includes(x.intent));return clarification?{...original,qualification:HMCopyQuote(clarification)}:original;}}
 return latest??records[0];
}
function HMConversationRoute(){
 const t=Te(),s=t.state,r=vs.value;if(!s||r.name!=='press'||t.gameControls?.open.value||t.continueOpen.value||t.menuOpen.value)return false;
 return !!(r.followup||r.interview&&PRData(s).slots[r.interview]?.dialogueVersion===2);
}
function HMNotices(){
 const t=Te(),items=t.toasts.value.filter(x=>['error','warning'].includes(x.kind)&&!x.text.startsWith('Stopped:'));
 return items.length?l('div',{class:'hm-notices','aria-live':'polite','data-testid':'media-inline-notices',children:items.slice(-3).map(x=>{
 const storage=/[Ss]torage|IndexedDB/.test(x.text);
 return l('details',{class:`hm-notice ${x.kind}`,open:!storage,children:[l('summary',{children:storage?'Storage reminder — keep an exported backup':x.text.length>85?x.text.slice(0,82)+'…':x.text}),l('p',{children:x.text}),l('div',{children:[x.action&&l('button',{class:'btn btn-sm',onClick:()=>{x.action.run();t.dismissToast(x.id)},children:x.action.label}),storage&&l('a',{class:'btn btn-sm',href:J('/saves'),children:'Back up career'}),l('button',{class:'btn btn-ghost btn-sm',onClick:()=>t.dismissToast(x.id),'aria-label':'Dismiss notice',children:'Dismiss'})]})]},x.id);
 })}):null;
}

function HMSpokenName(s,id,otherId){const f=s.tables.fighters[id],o=s.tables.fighters[otherId];return f&&f.firstName!==o?.firstName?f.firstName:oe(s,id);}
