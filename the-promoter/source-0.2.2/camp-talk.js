// THE PROMOTER — having it out in camp.
//
// A camp that is going wrong used to nag you with nothing you could do about it: a drop-in chat "does not create extra
// hours". Real promoters get one proper sit-down. This layer gives you exactly one per camp, with the trainer, the
// fighter or both, and lets you choose how you say it, from apologetic to brutal.
//
// How it lands depends on who you are talking to. A proud trainer digs in when he is shouted at in his own gym; a
// thick-skinned one who has been coasting only moves when he is. A grafter who is already doing the work resents being
// told he is not; an idle fighter shrugs off a quiet word; a fighter short of confidence is lifted by gentleness and
// flattened by a roasting. Trust in you softens all of it. You are shown how you read each of them, not how it will go.
//
// What changes: the trainer can make your fighter his priority (real attention, taken from his other camps), meet you
// halfway, ignore you, work to rule or down tools. The fighter can pick it up, take heart, shrug, sulk, blow up, or
// train like someone with a point to prove. Each way it moves the camp and what they think of you. Once it is said the
// camp stops nagging: you have had your say, and money or a different trainer are what is left.
const CTTones=[
 {id:0,label:'Say nothing',blurb:'Leave them out of it.'},
 {id:1,label:'Tread carefully',blurb:'Hint at it. Apologise for bringing it up.'},
 {id:2,label:'A quiet word',blurb:'Friendly, private, no blame.'},
 {id:3,label:'Straight talk',blurb:'Plain and direct. No heat in it.'},
 {id:4,label:'Lay down the law',blurb:'Hard. Voice raised. Consequences spelled out.'},
 {id:5,label:'Tear into them',blurb:'Brutal, in front of the gym.'}];
const CTPress=[0,.15,.4,.72,.92,1],CTHeat=[0,0,.04,.22,.6,1];
function CTClamp(v,lo,hi){return Math.max(lo,Math.min(hi,v));}
function CTPro(f){const w=f?.sex==='F';return {he:w?'she':'he',him:w?'her':'him',his:w?'her':'his',He:w?'She':'He'};}
function CTTraits(p,conf){const x=p?.personality??{};const g=k=>x[k]??50;return {pride:g('autonomyDesire')*.55+g('assertiveness')*.45,thin:g('embarrassmentSensitivity'),frank:g('candourPreference'),graft:g('discipline'),drive:g('ambition'),loyal:g('loyalty'),bold:g('assertiveness'),conf:conf??60};}
function CTBond(s,id){try{return gi(s,id,s.player.companyId)?.trust??50;}catch(e){return 50;}}
// What is wrong with the camp, in the order a promoter would raise it.
function CTProblem(s,c){const days=Math.max(0,c.endDay-s.clock.day),issue=(c.issues??[]).filter(i=>i.severity>=2&&s.clock.day-i.day<=14).at(-1);
 return c.attentionShare<.75?{kind:'attention',text:`${Math.round(c.attentionShare*100)}% of the trainer’s time is going to this camp.`}:c.reportedReadiness<45&&days<=28?{kind:'behind',text:`Reported preparation is ${Math.round(c.reportedReadiness)}% with ${days} days left.`}:issue?{kind:'issue',text:issue.text}:{kind:'none',text:'Nothing is badly wrong. You can still say your piece.'};}
// How you read them. You know your own people; you do not know how today will go.
function CTHints(t,kind,pro){const out=[];
 if(t.pride>=62)out.push(kind==='trainer'?`Proud. Runs ${pro.his} gym ${pro.his} own way and does not like being told.`:`Proud. Does not take kindly to being told.`);else if(t.pride<=40)out.push('Easy-going. Takes direction without fuss.');
 if(t.thin>=62)out.push('Takes criticism to heart.');else if(t.thin<=38)out.push('Thick-skinned. Hard words bounce off.');
 if(t.frank>=62)out.push('Prefers it said plainly.');else if(t.frank<=38)out.push('Does not respond well to bluntness.');
 if(kind==='trainer'){if(t.graft<=45)out.push('Has been known to coast when nobody is watching.');else if(t.graft>=68)out.push('Conscientious. If it is slipping, there is usually a reason.');}
 else{if(t.graft>=68&&t.drive>=55)out.push(`A grafter. Holds ${pro.him}self to a standard already.`);else if(t.graft<=42)out.push('Does not love the gym. Needs somebody on at '+pro.him+'.');if(t.conf<45)out.push('Low on confidence at the moment.');}
 if(!out.length)out.push('Steady. Hard to rattle, hard to hurry.');return out.slice(0,3);}
function CTSay(s,c,kind,tone){const f=s.tables.fighters[c.fighterId],p=CTPro(f),days=Math.max(0,c.endDay-s.clock.day),prob=CTProblem(s,c).kind,att=Math.round(c.attentionShare*100);
 if(tone===0)return '';
 if(kind==='trainer')return prob==='attention'?[
  '',`I know you have a lot on. If there is any way to find ${f.firstName} a bit more of your time, I would be grateful.`,`Between us: ${f.firstName} is not getting enough of you. What would it take?`,
  `${f.firstName} is getting ${att}% of your time. That is not the arrangement. I need it put right this week.`,`I am not asking. ${f.firstName} comes first until the fight, or we talk about who trains ${p.him} next.`,
  `You are taking the money and giving ${p.him} the scraps. Sort it out today or you are finished with this company.`][tone]:[
  '','I am sure you have it in hand. I only wondered if there was anything you needed from me.','Between us: the camp looks behind to me. What is going on?',
  `The camp is behind and the fight is ${days} days away. Tell me what changes this week.`,'This is not good enough. I want it turned round before the weigh-in, and I will be watching.',
  'This camp is a shambles and that is on you. Fix it, or I find somebody who can.'][tone];
 return ['',`You know your own body. I only want to be sure you are happy with how it is going.`,'Just us. How is it really going? I would rather hear it now than on the night.',
  `You are not where you need to be. I need more from you between now and the fight.`,'I have put money and my name on this. Train like it matters, or do not expect the next one.',
  'You are coasting, and everybody in this gym can see it. Carry on and you will be found out in front of a crowd.'][tone];}
// How one of them takes it. Pure: the same people, tone and day give the same answer.
function CTJudge(s,c,kind,tone,rng){
 const f=s.tables.fighters[c.fighterId],tr=s.tables.people[c.trainerId],who=kind==='trainer'?tr:f;if(!who||!tone)return {out:'unsaid',score:0};
 const t=CTTraits(who,kind==='fighter'?f.condition.confidence:undefined),bond=CTBond(s,who.id),press=CTPress[tone],heat=CTHeat[tone],prob=CTProblem(s,c).kind,noise=(rng.float()-.5)*20;
 let score;
 if(kind==='trainer'){score=press*(34+bond*.3+(100-t.graft)*.12+(prob==='none'?0:10))+(tone===3?(t.frank-50)*.3:0)+(tone<=2?(50-t.frank)*.12:0)-heat*(t.pride*.42+t.thin*.34)+heat*(t.frank-50)*.2+noise;
  const walk=heat>=.6&&t.pride>=62&&score<12&&rng.float()<.45;return {out:walk?'walk':score>=38?'stepped':score>=20?'halfway':score>=4||heat<.2?'nothing':'resent',score,t,bond,weak:tone===1&&t.bold>=62&&prob!=='none'};}
 const soft=tone<=2?CTClamp(t.graft/60,.4,1.2):1;
 score=press*soft*(26+bond*.22+t.drive*.2+(100-t.graft)*.18)+(tone===3?(t.frank-50)*.3:0)-heat*(t.pride*.4+t.thin*.4+Math.max(0,55-t.conf)*.5)+heat*(t.frank-50)*.2+noise;
 const blow=heat>=.6&&t.pride>=62&&score<12&&rng.float()<.5,prove=!blow&&heat>=.6&&t.drive>=65&&t.pride>=55&&rng.float()<.35,lift=tone<=2&&(t.thin>=60||t.conf<45);
 return {out:blow?'blowup':prove?'prove':score>=32?'responds':score>=18?'some':lift?'reassured':score>=4||heat<.2?'nothing':'sulks',score,t,bond};}
function CTReply(s,c,kind,tone,out,prob){const f=s.tables.fighters[c.fighterId],p=CTPro(f);
 if(kind==='trainer'){const a=prob==='attention';return {
  stepped:tone<=2?(a?`“You are right, and I should have said so myself. ${f.firstName} gets my mornings from tomorrow.”`:'“You are right. I have let it drift. You will see a different camp this week.”'):tone===3?(a?`“Fair. I have been spread too thin. ${f.firstName} comes first until the fight.”`:'“Fair. It has not been good enough. Leave it with me.”'):(a?`“All right. You have made your point. ${f.firstName} gets the time.”`:'“All right. You have made your point. It gets fixed.”'),
  halfway:a?`“I cannot conjure hours, but I will move what I can. ${f.firstName} will see more of me.”`:'“There is only so much to be done this close, but I will tighten it up.”',
  nothing:tone===1?'“Of course. I will see what I can do.”':a?'“I hear you. I have a full gym and only so many hours in a day.”':'“I hear you. Camps go like this sometimes.”',
  resent:`“Nobody talks to me like that in my own gym. ${f.firstName} will get what I have always given ${p.him}.”`,
  walk:'“Then find somebody else to hold the pads. I will see this fight out, and not a session more than I am paid for.”'}[out]??'';}
 return {responds:tone<=3?'“You are right. I have been going through the motions. You will see it this week.”':'“Fine. Watch me.”',some:'“I hear you. I will pick it up.”',
  reassured:'“Thanks. I needed to know somebody was behind me.”',nothing:'“I am doing the work. It will be all right on the night.”',
  sulks:'“I do not need that from you. I am the one getting hit.”',blowup:'“Who do you think you are talking to? You sell the tickets. I do the fighting.”',prove:'“Say that again after the fight.”'}[out]??'';}
function CTErrors(s,cmd){const err=FMXCampErrors(s,cmd);if(err.length)return err;const c=s.tables.camps[cmd.campId];if(c.talk)return [FMXError('said','You have had your say in this camp. It cannot be said twice.')];
 const a=Number(cmd.trainerTone??0),b=Number(cmd.fighterTone??0);if(![a,b].every(x=>Number.isInteger(x)&&x>=0&&x<=5))return [FMXError('tone','Choose how you say it.')];if(!a&&!b)return [FMXError('tone','Say something to at least one of them.')];
 if(a&&!s.tables.people[c.trainerId])return [FMXError('target','There is no trainer in this camp to speak to.')];return [];}
function CTTalk(ctx,cmd){const s=ctx.state,c=s.tables.camps[cmd.campId],f=s.tables.fighters[c.fighterId],tr=s.tables.people[c.trainerId],cid=s.player.companyId,p=CTPro(f),tT=Number(cmd.trainerTone??0),tF=Number(cmd.fighterTone??0),prob=CTProblem(s,c);
 const rng=nt(s.meta.seed,`camp-talk:${c.id}:${tT}:${tF}`),day=s.clock.day,scale=Math.min(1,Math.max(.5,(c.endDay-day)/7)/3),talk={day,problem:prob.kind,trainerTone:tT,fighterTone:tF,boost:0,before:{attention:c.attentionShare,quality:c.quality,confidence:f.condition.confidence}};
 const ev=ctx.emit('CampConversationHeld',{actorIds:[cid,f.id],entityIds:[c.id,f.id,c.boutId],payload:{campId:c.id,choice:'have_it_out',trainerTone:tT,fighterTone:tF},visibility:'private',visibleToCompanyIds:[cid]});
 const feel=(who,trust,quote,reply)=>{const d=Math.round(trust);if(d)ye(ctx,who.id,cid,{trust:d,respect:d>0?1:0,resentment:d<0?Math.ceil(-d/2):0},ev.eventId);_e(ctx,{actorId:who.id,subjectId:cid,sourceEventId:ev.eventId,category:d<0?'disrespect':'support_given',interpretation:`You had it out in camp: “${quote}” ${reply}`,intensity:d<0?Math.max(-40,d*3):Math.max(3,d*4),decayRule:'normal'});return d;};
 if(tT&&tr){const j=CTJudge(s,c,'trainer',tT,rng),heat=CTHeat[tT],quote=CTSay(s,c,'trainer',tT),reply=CTReply(s,c,'trainer',tT,j.out,prob.kind),lines=[];let q=0;
  if(prob.kind==='attention'){talk.boost=j.out==='stepped'?Math.max(.25,.8-c.attentionShare):j.out==='halfway'?.12:j.out==='walk'?-.12:0;}
  else q=j.out==='stepped'?Math.round(4*scale)+1:j.out==='halfway'?Math.round(2*scale):j.out==='resent'?-2:j.out==='walk'?-5:0;
  if(j.out==='walk'&&prob.kind!=='attention')talk.boost=-.1;
  let trust=-heat*(4+j.t.thin*.08+j.t.pride*.06)+(tT===3&&j.t.frank>=55?2:0)+(tT===2?1:0)+(j.out==='stepped'&&heat<.5?1:0)-(j.out==='resent'?2:j.out==='walk'?5:0);
  if(j.weak){lines.push(`${tr.lastName} took it as permission. ${CTPro(tr).He} thinks a little less of you as a boss.`);try{ye(ctx,tr.id,cid,{confidenceInCompetence:-2},ev.eventId);}catch(e){}}
  c.quality=O(c.quality+q);talk.trainer={tone:tT,out:j.out,quote,reply,lines,quality:q,trust:feel(tr,trust,quote,reply)};
  // His time is not made: it is taken from somebody.
  if(talk.boost>0){const others=Object.values(s.tables.camps).filter(o=>o.id!==c.id&&o.trainerId===tr.id&&o.status==='active'),load=Wl(s,tr.id);if(load.overloaded||c.attentionShare<.75)for(const o of others){o.squeeze=Math.min(.1,(o.squeeze??0)+(j.out==='stepped'?.06:.03));const was=o.attentionShare;o.attentionShare=xr(s,o);const of=s.tables.fighters[o.fighterId];if(of?.promoterCompanyId===cid&&o.attentionShare<was){o.issues.push({day,text:`${tr.lastName} has less time for this camp since you had it out over ${f.lastName}’s.`,severity:1});lines.push(`The time comes out of ${of.lastName}’s camp, which now gets ${Math.round(o.attentionShare*100)}%.`);}}}
 }
 if(tF){const j=CTJudge(s,c,'fighter',tF,rng),heat=CTHeat[tF],quote=CTSay(s,c,'fighter',tF),reply=CTReply(s,c,'fighter',tF,j.out,prob.kind),lines=[];
  const q={responds:Math.round(6*scale)+1,some:Math.round(3*scale),prove:Math.round(5*scale)+1,sulks:-3,blowup:-5}[j.out]??0,conf={responds:heat<.5?2:0,reassured:4,prove:2,sulks:-Math.round(2+heat*3),blowup:-3,nothing:heat>=.6?-2:0,some:heat>=.6?-1:0}[j.out]??0,ready={responds:Math.round(5*scale),some:2,prove:Math.round(4*scale)}[j.out]??0;
  let trust=-heat*(4+j.t.thin*.09+j.t.pride*.06)+(tF===2?1.5:0)+(tF===3&&j.t.frank>=55?2:0)+(j.out==='reassured'?2:0)-(j.out==='sulks'?2:j.out==='blowup'?5:j.out==='prove'?1:0);
  c.quality=O(c.quality+q);f.condition.confidence=O(f.condition.confidence+conf);c.reportedReadiness=O(c.reportedReadiness+ready);
  if(j.out==='blowup'){try{Sr(ctx,f.id,cid,`talk:${c.id}`,`${f.firstName} ${f.lastName} was torn into in front of the gym before the fight and has not forgotten it.`,32,ev.eventId);}catch(e){}}
  talk.fighter={tone:tF,out:j.out,quote,reply,lines,quality:q,confidence:conf,trust:feel(f,trust,quote,reply)};}
 // What the fighter makes of how you spoke to the trainer.
 if(tT>=4&&tr&&talk.trainer){const lt=CTTraits(f),wanted=!!f.trWish||talk.before.attention<.6;if(wanted){talk.cross=`${f.lastName} is glad somebody finally said it to ${tr.lastName}.`;try{ye(ctx,f.id,cid,{trust:2,respect:1},ev.eventId);}catch(e){}}else if(lt.loyal>=58){talk.cross=`${f.lastName} did not like hearing ${p.his} trainer spoken to like that.`;try{ye(ctx,f.id,cid,{trust:-2,resentment:1},ev.eventId);}catch(e){}}}
 c.talk=talk;const was=c.attentionShare;c.attentionShare=xr(s,c);talk.after={attention:c.attentionShare,quality:c.quality,confidence:f.condition.confidence};
 const sum=[talk.trainer?`${tr.lastName}: ${CTOutLabel('trainer',talk.trainer.out)}`:null,talk.fighter?`${f.lastName}: ${CTOutLabel('fighter',talk.fighter.out)}`:null].filter(Boolean).join('; ');
 c.issues.push({day,text:`You had it out in camp. ${sum}.${c.attentionShare!==was?` Trainer attention ${Math.round(was*100)}% to ${Math.round(c.attentionShare*100)}%.`:''}`,severity:1});
 ctx.created.campId=c.id;ctx.note('Said. You get one of those a camp.');}
function CTOutLabel(kind,out){return (kind==='trainer'?{stepped:'made your fighter the priority',halfway:'met you halfway',nothing:'nodded and changed nothing',resent:'took offence and is working to rule',walk:'has all but downed tools',unsaid:'not spoken to'}:{responds:'picked it up',some:'took it on board',reassured:'took heart from it',nothing:'shrugged it off',sulks:'is sulking',blowup:'blew up at you',prove:'is training to prove you wrong',unsaid:'not spoken to'})[out]??out;}
// In plain words, what came of it.
function CTResultLines(s,c){const k=c.talk;if(!k)return [];const f=s.tables.fighters[c.fighterId],tr=s.tables.people[c.trainerId],p=CTPro(f),out=[],rel=d=>d>=3?'Thinks more of you for it.':d>=1?'A little warmer towards you.':d<=-8?'Badly soured on you.':d<=-4?'Cooler towards you.':d<=-1?'A little put out.':'';
 if(k.trainer&&tr){const t=k.trainer,tp=CTPro(tr),a=Math.round(k.before.attention*100),b=Math.round(k.after.attention*100);
  out.push({who:fn(s,tr.id),role:'Trainer',tone:CTTones[t.tone].label,quote:t.quote,reply:t.reply,lines:[t.out==='stepped'?(b>a?`${tp.He} has made ${f.lastName} ${tp.his} priority. Attention ${a}% to ${b}%.`:`${tp.He} has taken the camp in hand.`):t.out==='halfway'?(b>a?`${tp.He} found some time. Attention ${a}% to ${b}%.`:`${tp.He} has tightened things a little.`):t.out==='nothing'?`Nothing will change.`:t.out==='resent'?`${tp.He} will do the job and no more.`:`${tp.He} has pulled back from the camp.${b<a?` Attention ${a}% to ${b}%.`:''}`,rel(t.trust),...t.lines].filter(Boolean)});}
 if(k.fighter){const t=k.fighter;out.push({who:oe(s,f.id),role:'Fighter',tone:CTTones[t.tone].label,quote:t.quote,reply:t.reply,lines:[t.out==='responds'?`${p.He} has picked the work up. The camp is better for it.`:t.out==='some'?`${p.He} is trying a bit harder.`:t.out==='reassured'?`It did not change the work, but ${p.he} is in a better place.`:t.out==='nothing'?`Nothing will change.`:t.out==='sulks'?`${p.He} is going through the motions and brooding.`:t.out==='blowup'?`It turned into a row. ${p.He} will not forget it.`:`${p.He} is flying in the gym, and has stopped speaking to you.`,t.confidence>=2?'Confidence up.':t.confidence<=-2?'Confidence knocked.':'',rel(t.trust),...t.lines].filter(Boolean)});}
 return out;}
function CTRegister(){ke('CampTalk',{validate:CTErrors,apply:CTTalk});}
// ---- UI ----
function CTDialog({campId,onClose}){const s=Se(),store=Te(),[tT,setTT]=z(2),[tF,setTF]=z(0),[busy,setBusy]=z(false);if(!s)return null;const c=s.tables.camps[campId];if(!c)return null;const f=s.tables.fighters[c.fighterId],tr=s.tables.people[c.trainerId],p=CTPro(f),prob=CTProblem(s,c),done=!!c.talk;
 const say=async()=>{setBusy(true);await store.execute({type:'CampTalk',campId,trainerTone:tr?tT:0,fighterTone:tF},{silent:true});setBusy(false);};
 const col=(kind,who,name,tone,set)=>{const t=CTTraits(who,kind==='fighter'?f.condition.confidence:undefined),bond=CTBond(s,who.id),pro=CTPro(who);
  return l('div',{class:'ct-col','data-testid':'ct-'+kind,children:[l('span',{class:'ci-kicker',children:kind==='trainer'?'THE TRAINER':'THE FIGHTER'}),l('strong',{children:name}),l('ul',{class:'sr-lines',children:[...CTHints(t,kind,pro),bond>=65?'Trusts you. You have room to be direct.':bond<=38?'Does not trust you much. Hard words will cost more.':null].filter(Boolean).map((x,i)=>l('li',{children:x},i))}),
   l('label',{class:'ct-slider',children:[l('span',{children:'How you say it'}),l('input',{type:'range',min:0,max:5,step:1,value:tone,'data-testid':'ct-tone-'+kind,'aria-label':'Tone with '+name,onInput:e=>set(Number(e.target.value))}),l('div',{class:'ct-ends',children:[l('span',{children:'Nothing'}),l('span',{children:'Gentle'}),l('span',{children:'Brutal'})]})]}),
   l('p',{class:'ct-tone','data-tone':tone,children:[l('strong',{children:CTTones[tone].label+'. '}),CTTones[tone].blurb]}),tone>0&&l('blockquote',{children:CTSay(s,c,kind,tone)})]});};
 return l(Yt,{open:true,onClose,title:'Have it out',size:'lg',testid:'camp-talk',footer:l(V,{children:[l('button',{class:'btn',onClick:onClose,children:done?'Back to camp →':'Not today'}),!done&&l('button',{class:'btn btn-primary','data-testid':'ct-say',disabled:busy||store.busy.value||!(tF||tr&&tT),onClick:say,children:'Say it →'})]}),
  children:done?l(CTResult,{campId}):l('div',{class:'ct',children:[l('p',{children:[l('strong',{children:prob.text}),` ${oe(s,f.id)} boxes in ${Math.max(0,c.endDay-s.clock.day)} days.`]}),l('p',{class:'small muted',children:'You get one proper sit-down a camp. Speak to either of them or both. How you say it matters as much as what you say, and you will not know how they have taken it until it is said.'}),
   l('div',{class:'ct-grid',children:[tr?col('trainer',tr,fn(s,tr.id),tT,setTT):l('p',{class:'muted',children:'There is no trainer in this camp.'}),col('fighter',f,oe(s,f.id),tF,setTF)]}),
   tr&&tT>=4&&l('p',{class:'small muted',children:`${f.lastName} will hear how you speak to ${p.his} trainer.`})]})});}
function CTResult({campId}){const s=Se();const c=s?.tables.camps[campId];if(!c?.talk)return null;const rows=CTResultLines(s,c);
 return l('div',{class:'ct-result','data-testid':'ct-result',role:'status',children:[...rows.map(r=>l('div',{class:'ct-said',children:[l('span',{class:'ci-kicker',children:`${r.role.toUpperCase()} · ${r.tone.toUpperCase()}`}),l('strong',{children:r.who}),l('blockquote',{class:'ct-you',children:r.quote}),l('blockquote',{children:r.reply}),l('ul',{class:'sr-lines',children:r.lines.map((x,i)=>l('li',{children:x},i))})]},r.role)),c.talk.cross&&l('p',{class:'small',children:c.talk.cross}),
  l('p',{class:'small muted',children:'That was your say for this camp. If it is still not right, money for the camp or a different trainer are what is left.'})]});}
// The panel on the camp screen: the offer before, the outcome after.
function CTPanel({campId}){const s=Se(),[open,setOpen]=z(false);if(!s)return null;const c=s.tables.camps[campId];if(!c)return null;const can=!FMXCampErrors(s,{campId}).length,prob=CTProblem(s,c);
 if(c.talk){const rows=CTResultLines(s,c);return l('section',{class:'card ct-panel','data-testid':'ct-panel',children:[l('span',{class:'ci-kicker',children:'YOU HAD IT OUT · '+Q(c.talk.day,'short').toUpperCase()}),...rows.map(r=>l('p',{class:'small',children:[l('strong',{children:`${r.who} (${r.tone.toLowerCase()}): `}),r.lines.join(' ')]},r.role)),c.talk.cross&&l('p',{class:'small',children:c.talk.cross}),l('button',{class:'btn btn-sm',onClick:()=>setOpen(true),children:'What was said'}),open&&l(CTDialog,{campId,onClose:()=>setOpen(false)})]});}
 if(!can)return null;
 return l('section',{class:'card ct-panel'+(prob.kind!=='none'?' ct-due':''),'data-testid':'ct-panel',children:[l('span',{class:'ci-kicker',children:'ONE SIT-DOWN A CAMP'}),l('p',{children:prob.kind==='none'?'The camp is running. If you want to say something to the trainer or the fighter, you get one proper go at it.':[l('strong',{children:prob.text}),' A drop-in chat will not change that. Having it out might.']}),l('button',{class:'btn'+(prob.kind!=='none'?' btn-primary':''),'data-testid':'ct-open',onClick:()=>setOpen(true),children:'Have it out →'}),open&&l(CTDialog,{campId,onClose:()=>setOpen(false)})]});}
