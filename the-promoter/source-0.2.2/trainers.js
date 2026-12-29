// Corners (0.2.2). Fighters and trainers part company, and the reasons are rarely one thing.
// A defeat on its own changes nothing: most fighters lose and stay exactly where they are. What moves a fighter is a
// defeat he cannot explain on top of something else: a gym he has outgrown, a trainer with too many fighters, methods
// that never suited him, a knockout he is still looking for answers to, a partnership that was already fraying. Against
// that stand trust, years together, family, his own loyalty and dislike of upheaval, and a winning run nobody would
// break up. Even when it all lines up it is a matter of chance, as it is in life.
// When it happens the result is open too. A new voice can lift a fighter or confuse him. The old trainer can wish him
// well or tell the papers who made him. Some go back.
// The engine already lets you recommend a trainer and models what a trainer does for development and camps. This layer
// adds the fighter's own mind, the outcome of a change, and the same life for every other fighter in the world.
const TRArea={technical:['jab','straight','accuracy'],tactical:['punchSelection','tacticalDiscipline','readingOpponents'],conditioning:['endurance','workRate','recovery'],teaching:['guard','defensiveReactions','footwork'],motivation:['composure','workRate','adaptability']};
const TRAreaText={technical:'technique',tactical:'tactics',conditioning:'conditioning',teaching:'the fundamentals',motivation:'belief'};
function TRPerson(s,f){const p=f.trainerId?s.tables.people[f.trainerId]:null;return p?.trainer?p:null;}
function TRFit(t,f){try{return cB(t.trainer.preferredMethod,f);}catch(e){return 1;}}
function TRSince(s,f){return f.trSince??f.debutDay??s.clock.day-365;}
function TRFamily(f,t){return !!t&&t.lastName===f.lastName;}
function TRLoad(s,t){try{return Wl(s,t.id);}catch(e){return {fighters:t.clientFighterIds?.length??0,capacity:t.trainer?.capacity??4,loadUnits:t.clientFighterIds?.length??0,overloaded:false};}}
function TRBest(t){const x=t.trainer;return Object.keys(TRArea).sort((a,b)=>(x[b]??0)-(x[a]??0))[0];}
function TRPro(f){const F=f.sex==='F';return {he:F?'she':'he',him:F?'her':'him',his:F?'her':'his',He:F?'She':'He'};}
// What is in his mind about his corner. Positive parts push him away, negative parts hold him.
function TRThinking(s,f,last){
 const t=TRPerson(s,f);if(!t)return null;const p=f.personality??{},pr=TRPro(f),day=s.clock.day,parts=[],tn=t.lastName,add=(k,v,text,neg)=>{if(Math.abs(v)<1)return;const two=neg!==undefined;parts.push({k,v:+v.toFixed(1),t:two?(Math.abs(v)<2.5?'':(v>0?text:neg)):text});};
 const log=f.record?.formLog??[],recent=log.slice(-3),losses=recent.filter(x=>x.r==='L').length;let streak=0;for(let i=log.length-1;i>=0&&log[i].r==='W';i--)streak++;
 const q=Xr(t),rating=Re(f),fit=TRFit(t,f),load=TRLoad(s,t),years=Math.max(0,(day-TRSince(s,f))/365),family=TRFamily(f,t);let rel;try{rel=gi(s,f.id,t.id);}catch(e){}
 if(last?.lost){add('lost',10,'the defeat');if((last.exp??50)>=65)add('fav',10,`${pr.he} was expected to win`);if(last.stop)add('ko',6,'the manner of it');else if(last.perf<35)add('flat',6,`${pr.he} looked flat and short of ideas`);}
 if(losses>=2)add('run',12,'two defeats in the last three');
 if(rating>=62&&q<rating-12)add('outgrown',Math.min(18,8+(rating-12-q)*.9),`${pr.he} has outgrown the gym`);
 if(load.overloaded)add('crowded',10,`${tn} has too many fighters to give ${pr.him} the time`);
 if(fit<1)add('style',8,`${tn}’s methods have never suited the way ${pr.he} boxes`);
 if(f.ko&&['gunshy','heart'].includes(f.ko.state))add('answers',8,`${pr.he} is looking for answers after the knockout`);
 if(f.tr&&f.tr.kind==='failed')add('clash',18,'the new partnership has not worked');
 add('trust',-((rel?.trust??55)-50)*.5,'the trust between them has gone',`${pr.he} trusts ${tn}`);
 add('years',-Math.min(14,years*2.5),`${Math.max(1,Math.round(years))} year${Math.round(years)>1?'s':''} together`);
 if(family)add('family',-25,`${tn} is family`);
 add('loyal',-((p.loyalty??50)-50)*.45,`${pr.he} has never been sentimental`,`${pr.he} is loyal by nature`);
 add('settled',-((p.stabilityPreference??50)-50)*.25,`${pr.he} is restless by nature`,`${pr.he} dislikes upheaval`);
 if(last?.lost)add('pride',((p.embarrassmentSensitivity??50)-50)*.25+((p.assertiveness??50)-50)*.15,`${pr.he} needs someone to blame`,`${pr.he} takes defeat on the chin`);
 if(streak>=3)add('winning',-30,'nobody breaks up a winning corner');
 if(f.tr&&day-f.tr.since<365&&f.tr.kind!=='failed')add('recent',-25,`${pr.he} has only just changed`);
 const score=parts.reduce((a,x)=>a+x.v,0),fair=parts.some(x=>x.v>0&&['outgrown','crowded','style','clash'].includes(x.k));
 return {score:+score.toFixed(1),parts,fair,trainer:t,quality:Math.round(q),fit,years,family,load,push:parts.filter(x=>x.v>0&&x.t).sort((a,b)=>b.v-a.v),hold:parts.filter(x=>x.v<0&&x.t).sort((a,b)=>a.v-b.v)};
}
function TRWants(s,f,th,seed){if(!th||th.score<30)return false;if(f.trCool!==undefined&&s.clock.day<f.trCool)return false;return PDHash(f.id+':trwant:'+seed)<Math.min(.85,(th.score-18)/40);}
function TRCandidates(s,f,n=4){
 const cur=TRPerson(s,f),fc=s.tables.cities[f.residenceCityId]?.countryId,list=[],unit=typeof Ap!=='undefined'?Ap:.5;
 for(const p of Object.values(s.tables.people)){if(!p.trainer||p.status!=='active'||!p.roles?.includes('trainer')||p.id===cur?.id)continue;if(f.tr?.bitter&&p.id===f.tr.from)continue;const load=TRLoad(s,p);if(load.loadUnits+unit>load.capacity)continue;
  const q=Xr(p),fit=TRFit(p,f),pc=s.tables.cities[p.residenceCityId]?.countryId,home=pc===fc,city=p.residenceCityId===f.residenceCityId,back=f.tr?.from===p.id;
  list.push({p,q:Math.round(q),fit,home,city,back,best:TRBest(p),score:q*fit+(p.reputation??40)*.2+(home?6:0)+(city?4:0)+(back?5:0)});}
 list.sort((a,b)=>b.score-a.score||(a.p.id<b.p.id?-1:1));const top=list.filter(x=>x.home).slice(0,Math.max(1,n-1)),name=list.filter(x=>!top.includes(x)).sort((a,b)=>(b.p.reputation??0)-(a.p.reputation??0)||(a.p.id<b.p.id?-1:1))[0];
 return name?[...top,name]:(top.length?top:list.slice(0,n));
}
// Left to himself: the proud go to the biggest name, the home-loving stay near home, the rest take the best fit.
function TROwnPick(s,f,cands){if(!cands.length)return null;const p=f.personality??{};let home=50;try{home=HBTraits(s,f).home;}catch(e){}
 const back=cands.find(x=>x.back);if(back&&f.tr?.kind==='failed')return back;
 if((p.ambition??50)>=72&&(p.assertiveness??50)>=55)return cands.slice().sort((a,b)=>(b.p.reputation??0)-(a.p.reputation??0))[0];
 if(home>=60)return cands.filter(x=>x.home).sort((a,b)=>(b.city?1:0)-(a.city?1:0)||b.score-a.score)[0]??cands[0];
 return cands[0];}
function TRDelta(f,key,amount){const tr=f.tr;if(f.attributes[key]===undefined)return;const before=f.attributes[key],after=Math.max(1,Math.min(99,Math.round((before+amount)*100)/100));f.attributes[key]=after;(tr.deltas??(tr.deltas=[])).push({key,d:+(after-before).toFixed(2)});}
function TRUndo(f){for(const x of f.tr?.deltas??[])if(f.attributes[x.key]!==undefined)f.attributes[x.key]=Math.max(1,Math.min(99,Math.round((f.attributes[x.key]-x.d)*100)/100));if(f.tr)f.tr.deltas=[];}
function TRGain(f,area,amount){const cap=f.potential?.ceiling??99;if(Re(f)>=cap)return;for(const key of TRArea[area]??[])if(f.attributes[key]!==undefined)f.attributes[key]=Math.max(1,Math.min(99,Math.round((f.attributes[key]+amount)*100)/100));}
// How the new partnership starts: decided the day it begins, seen later.
function TROutcome(ctx,f,old,t,opts={}){
 const s=ctx.state,day=s.clock.day,p=f.personality??{},age=Bt(f.dob,day),fit=TRFit(t,f),qgain=Xr(t)-(old?Xr(old):45),years=Math.max(0,(day-TRSince(s,f))/365),family=TRFamily(f,old),pr=TRPro(f),name=`${f.firstName} ${f.lastName}`;
 const sc=(fit-1)*60+qgain*.4+((f.attributes.adaptability??50)-50)*.25-Math.max(0,age-29)*1.5-((p.autonomyDesire??50)-50)*.2-(years>=5?4:0)+(PDHash(f.id+':trout:'+t.id+':'+day)-.5)*44,kind=sc>=14?'bounce':sc<=-4?'clash':'steady';
 const bitter=!!old&&!opts.amicable&&(years>=4||family)&&(((old.personality?.assertiveness??50)>=62)||PDHash(old.id+':bitter:'+f.id)<.2);
 f.tr={since:day,from:old?.id,to:t.id,kind,fights:0,wins:0,known:false,area:TRBest(t),bitter,deltas:[],count:(f.tr?.count??0)+1,years:+years.toFixed(1)};f.trSince=day;f.trKnown=t.id;f.trWish=undefined;f.trCool=day+300;
 if(kind==='bounce'){f.condition.confidence=Math.min(95,(f.condition.confidence??50)+8);if(f.ko?.state==='gunshy')f.ko.rec=(f.ko.rec??0)+1;}
 else if(kind==='clash'){TRDelta(f,'tacticalDiscipline',-2);TRDelta(f,'punchSelection',-2);f.condition.confidence=Math.max(15,(f.condition.confidence??50)-5);}
 if(f.tr.count>=3&&typeof FRNote==='function')FRNote(s,f,-1.5,'A third trainer in quick succession: the trade wonders who is in charge');
 const own=f.promoterCompanyId===s.player.companyId;let notable=own;try{notable=notable||FRValue(s,f)>=45||FRPublic(s,f).score>=45;}catch(e){}
 if(old&&notable){const oldName=fn(s,old.id),newName=fn(s,t.id),quote=bitter?(family?`${oldName}: "I taught ${pr.him} to walk and I taught ${pr.him} to box. I hope ${pr.he} remembers that."`:`${oldName}: "I took ${pr.him} from nothing. ${pr.He} loses one fight and suddenly I know nothing. Good luck to ${pr.him}."`):`${oldName}: "No hard feelings. ${pr.He} has to do what is right for ${pr.his} career."`;
  try{Ye(ctx,{headline:`${name} leaves ${oldName} for ${newName}`,body:[`${name} has ended ${years>=1.5?`${Math.round(years)} years`:'a short spell'} with ${oldName}${opts.why?' '+opts.why:''} and will now train with ${newName}.`,quote],kind:'announcement',refs:{fighterIds:[f.id]},countryId:f.nationalityCountryIds?.[0]});}catch(e){}
  if(bitter){try{FRPublicBump(f,0,family?-3:-1.5,0);FRPublicNote(s,f,false,`Split from ${family?'family':'long-time trainer'} ${old.lastName}: some of the public sided with the old corner`);}catch(e){}}
  if(own)ut(s,{category:'fighter',priority:'normal',title:`${f.lastName} is now with ${newName}`,body:[`${name} has left ${oldName} and joined ${newName}, whose strength is ${TRAreaText[TRBest(t)]}.`,quote,'Whether a new voice lifts a fighter or confuses them shows over the first camp and the first fight or two.'],refs:{fighterId:f.id},actions:[{key:'open',label:'Open the fighter',route:`/fighter/${f.id}`}]});}
 return f.tr;
}
// The mechanics of the move, the same as when you recommend a trainer yourself.
function TRSwitch(ctx,f,t,opts={}){
 const s=ctx.state,old=TRPerson(s,f),day=s.clock.day;if(!t||old?.id===t.id)return null;
 if(old)old.clientFighterIds=(old.clientFighterIds??[]).filter(x=>x!==f.id);if(!t.clientFighterIds.includes(f.id))t.clientFighterIds.push(f.id);f.trainerId=t.id;
 try{ctx.emit('TrainerChanged',{actorIds:[f.id],entityIds:[f.id,t.id,old?.id??''].filter(Boolean),payload:{fighterId:f.id,fromTrainerId:old?.id??null,toTrainerId:t.id,recommendedByCompanyId:opts.backed?s.player.companyId:null},visibility:'public'});}catch(e){}
 if(t.gymId&&t.gymId!==f.gymId){const g0=f.gymId?s.tables.gyms[f.gymId]:null;if(g0)g0.fighterIds=g0.fighterIds.filter(x=>x!==f.id);const g1=s.tables.gyms[t.gymId];if(g1&&!g1.fighterIds.includes(f.id))g1.fighterIds.push(f.id);f.gymId=t.gymId;}
 try{Fe(s,f.id,t.id,{trust:45,dependency:25});}catch(e){}
 try{for(const k of vl(s,f.id).filter(x=>x.status==='active')){k.trainerId=t.id;k.gymId=f.gymId;Iy(s,k);k.quality=O(k.quality-8);k.issues.push({day,text:`Changed trainer mid-camp to ${fn(s,t.id)}; some preparation lost.`,severity:1});}}catch(e){}
 try{if(old)dr(ctx,old.id,void 0,`${f.lastName} left for another trainer`,void 0);dr(ctx,t.id,t.gymId,`${fn(s,t.id)} took on ${f.lastName}`,void 0);}catch(e){}
 return TROutcome(ctx,f,old,t,opts);
}
function TRWishText(s,f,th,cands){
 const pr=TRPro(f),tn=fn(s,th.trainer.id),name=f.lastName,push=th.push.slice(0,3).map(x=>x.t),hold=th.hold.filter(x=>x.t).slice(0,2).map(x=>x.t);
 const fair=th.fair?`Your people think ${pr.he} has a point: ${th.push.filter(x=>['outgrown','crowded','style','clash'].includes(x.k)).map(x=>x.t)[0]}.`:`Your people think this is the defeat talking. ${th.trainer.lastName} did little wrong, and a change for its own sake is as likely to cost ${pr.him} as help.`;
 return [`${f.firstName} ${name} is asking whether ${tn} is still the right corner. Behind it: ${push.join('; ')}.`,hold.length?`What holds ${pr.him}: ${hold.join('; ')}.`:`Nothing much holds ${pr.him}.`,fair,cands.length?`If ${pr.he} goes: ${cands.slice(0,3).map(c=>`${fn(s,c.p.id)} (${TRAreaText[c.best]}${c.fit>1?', suits '+pr.him:c.fit<1?', an awkward fit':''}${c.back?', the old corner':c.home?'':', abroad'})`).join('; ')}.`:'There is nobody obvious with room to take '+pr.him+'.'];
}
function TRAsk(ctx,f,th,trigger){
 const s=ctx.state,cands=TRCandidates(s,f),pr=TRPro(f);f.trWish={day:s.clock.day,score:th.score,fair:th.fair,trigger,cands:cands.map(c=>c.p.id)};
 ut(s,{category:'fighter',priority:'normal',title:`${f.firstName} ${f.lastName} is thinking about changing trainer`,body:TRWishText(s,f,th,cands),refs:{fighterId:f.id},actions:[...(cands[0]?[{key:'back',label:`Back a move to ${fn(s,cands[0].p.id)}`,command:{type:'AnswerTrainerWish',payload:{fighterId:f.id,answer:'back',trainerPersonId:cands[0].p.id}}}]:[]),{key:'stay',label:`Advise ${pr.him} to stay`,command:{type:'AnswerTrainerWish',payload:{fighterId:f.id,answer:'stay'}}},{key:'leave',label:`Leave it to ${pr.him}`,command:{type:'AnswerTrainerWish',payload:{fighterId:f.id,answer:'leave'}}},{key:'open',label:'Choose a trainer yourself',route:`/fighter/${f.id}`}]});
}
function TRDecideAlone(ctx,f,th){const s=ctx.state,cands=TRCandidates(s,f),pick=TROwnPick(s,f,cands);f.trWish=undefined;if(!pick||th.score<36){f.trCool=s.clock.day+180;return null;}return TRSwitch(ctx,f,pick.p,{why:th.push[0]?.k==='lost'||th.push[0]?.k==='fav'?'after the defeat':''});}
function TRAfterBout(ctx,f,o,b,v){
 const s=ctx.state,cid=s.player.companyId,own=f.promoterCompanyId===cid,tr=f.tr,pr=TRPro(f),day=s.clock.day;
 if(tr&&['bounce','clash','steady'].includes(tr.kind)&&day-tr.since<=540){tr.fights++;if(v.won)tr.wins++;const tn=s.tables.people[tr.to]?fn(s,tr.to):'the new trainer';
  if(tr.kind==='bounce'&&!tr.known){tr.known=true;if(own)ut(s,{category:'fighter',priority:'low',title:`${f.lastName} and ${tn}: the early signs are good`,body:[`${f.lastName} looked sharper and more sure of ${pr.him}self. The change of corner has given ${pr.him} a lift.`],refs:{fighterId:f.id}});}
  if(tr.kind==='clash'){if(!tr.known){tr.known=true;if(own)ut(s,{category:'fighter',priority:'normal',title:`${f.lastName} and ${tn} are not on the same page`,body:[`${f.lastName} looked caught between two ways of boxing. ${tn} is asking for things that do not come naturally to ${pr.him} yet.`,'It can click with time, or it can fall apart. One more fight should settle it.'],refs:{fighterId:f.id}});}
   if(tr.fights>=2){const clicked=tr.wins>=1&&PDHash(f.id+':trclick:'+tr.to)<.45+((f.attributes.adaptability??50)-50)/200;TRUndo(f);
    if(clicked){tr.kind='clicked';TRGain(f,tr.area,2.5);if(own)ut(s,{category:'fighter',priority:'low',title:`${f.lastName} and ${tn}: it has clicked`,body:[`It took two fights, but ${f.lastName} is now doing what ${tn} asked for without thinking about it. ${pr.He} is a better fighter for the struggle.`],refs:{fighterId:f.id}});}
    else{tr.kind='failed';f.trCool=undefined;if(own)ut(s,{category:'fighter',priority:'normal',title:`${f.lastName} and ${tn}: it is not working`,body:[`Two fights in, ${f.lastName} looks no better and less sure of ${pr.him}self. Expect ${pr.him} to want another change, or to go back to what ${pr.he} knew.`],refs:{fighterId:f.id}});}}}}
 if(!v.lost&&!(tr?.kind==='failed'))return;if(f.trWish)return;const th=TRThinking(s,f,v);if(!TRWants(s,f,th,b.id))return;
 if(own)TRAsk(ctx,f,th,'defeat');else TRDecideAlone(ctx,f,th);
}
function TRDaily(ctx){
 const s=ctx.state,cid=s.player.companyId;if(!cid)return;const w=s.player.corners??(s.player.corners={version:1}),day=s.clock.day;
 if(!w.seeded){w.seeded=true;for(const b of Object.values(s.tables.bouts))if(b.status==='completed')b.trLogged=true;}
 for(const b of KORecentBouts(s)){if(b.trLogged||b.status!=='completed'||!b.result)continue;b.trLogged=true;const out=b.result.outcome;if(!out||out==='no_contest')continue;
  for(const [fid,oid,side] of [[b.fighterAId,b.fighterBId,'A'],[b.fighterBId,b.fighterAId,'B']]){const f=s.tables.fighters[fid],o=s.tables.fighters[oid];if(!f||!o||f.status==='retired')continue;try{TRAfterBout(ctx,f,o,b,FRBoutView(s,b,side));}catch(err){}}}
 const co=s.tables.companies[cid];
 for(const fid of co?.rosterFighterIds??[]){const f=s.tables.fighters[fid];if(!f)continue;
  // You recommended a trainer through the gym screen and he agreed: the same uncertainty applies.
  if(f.trKnown===undefined)f.trKnown=f.trainerId;else if(f.trKnown!==f.trainerId){const t=TRPerson(s,f),old=f.trKnown?s.tables.people[f.trKnown]:null;f.trKnown=f.trainerId;if(t)try{TROutcome(ctx,f,old?.trainer?old:null,t,{amicable:true,backed:true});}catch(err){}}
  const tr=f.tr;if(tr&&tr.kind==='bounce'&&!tr.gained&&day-tr.since>=90){tr.gained=true;TRGain(f,tr.area,1.5);}
  if(f.trWish&&day-f.trWish.day>=30){const th=TRThinking(s,f);if(th){const r=TRDecideAlone(ctx,f,th);if(!r)ut(s,{category:'fighter',priority:'low',title:`${f.lastName} is staying with ${fn(s,th.trainer.id)}`,body:['You said nothing either way, and the mood passed.'],refs:{fighterId:fid}});else RLNote(ctx,fid,{trust:-1},'Changed trainer without hearing a word from you');}else f.trWish=undefined;}
  // Without a defeat: a gym he has outgrown or a trainer with no time for him, slowly.
  if(!f.trWish&&(day+Math.floor(PDHash(fid+':trm')*30))%30===0){const th=TRThinking(s,f);if(th&&th.fair&&th.score>=34&&TRWants(s,f,th,'m'+Math.floor(day/30)))TRAsk(ctx,f,th,'drift');}
 }
 if(day%7===0&&!FWNow.on)for(const f of Object.values(s.tables.fighters)){const tr=f.tr;if(tr&&tr.kind==='bounce'&&!tr.gained&&day-tr.since>=90){tr.gained=true;TRGain(f,tr.area,1.5);}}
}
function TRRegister(){
 ke('AnswerTrainerWish',{validate(s,c){const f=s.tables.fighters[c.fighterId];if(!f||f.promoterCompanyId!==s.player.companyId)return [SFError('This is not your fighter.')];if(!['back','stay','leave'].includes(c.answer))return [SFError('Choose an answer.')];if(c.answer!=='back'&&!f.trWish)return [SFError(`${f.lastName} is not thinking about a change.`)];
   if(c.answer==='back'){const t=s.tables.people[c.trainerPersonId];if(!t?.trainer||t.status!=='active')return [SFError('Choose a trainer.')];if(t.id===f.trainerId)return [SFError('That is the current trainer.')];if(!TRCandidates(s,f,12).some(x=>x.p.id===t.id)&&!(f.trWish?.cands??[]).includes(t.id))return [SFError(`${fn(s,t.id)} has no room.`)];if(!f.trWish){const th=TRThinking(s,f);if(th&&th.score<12)return [SFError(`${f.lastName} sees no reason to leave ${fn(s,f.trainerId)}. Use the gym screen to make a recommendation and argue the case.`)];}}return [];},
  apply(ctx,c){const s=ctx.state,f=s.tables.fighters[c.fighterId],pr=TRPro(f),th=TRThinking(s,f),cur=TRPerson(s,f),day=s.clock.day;
   if(c.answer==='back'){const t=s.tables.people[c.trainerPersonId];RLNote(ctx,f.id,{trust:3,respect:1},'You backed the change of trainer');TRSwitch(ctx,f,t,{backed:true,why:f.trWish?.trigger==='defeat'?'after the defeat':''});ctx.note?.(`${f.lastName} joins ${fn(s,t.id)}.`);return;}
   if(c.answer==='leave'){const r=TRDecideAlone(ctx,f,th);if(r)ctx.note?.(`${f.lastName} made ${pr.his} own choice: ${fn(s,r.to)}.`);else{ut(s,{category:'fighter',priority:'low',title:`${f.lastName} is staying put`,body:[`Left to think it over, ${f.lastName} has decided ${cur?fn(s,cur.id):'the corner'} is not the problem.`],refs:{fighterId:f.id}});ctx.note?.(`${f.lastName} is staying where ${pr.he} is.`);}return;}
   const score=typeof RLScore==='function'?(RLScore(s,f.id)??50):50,pStay=Math.max(.08,Math.min(.92,.5+(score-50)/100+(th.fair?-.25:.2)-(th.score-30)/100)),stays=PDHash(f.id+':trstay:'+f.trWish.day)<pStay;
   if(stays){f.trWish=undefined;f.trCool=day+(th.fair?120:240);try{if(cur)ye(ctx,f.id,cur.id,{trust:4});}catch(e){}RLNote(ctx,f.id,th.fair?{trust:0}:{trust:2,respect:1},th.fair?'You asked '+pr.him+' to give the corner more time':'You talked '+pr.him+' out of a rash decision');
    ut(s,{category:'fighter',priority:'low',title:`${f.lastName} is staying with ${cur?fn(s,cur.id):'the corner'}`,body:[th.fair?`${f.lastName} has agreed to give it more time. The reasons have not gone away, and it will come up again.`:`${f.lastName} has slept on it and agrees: the defeat was not ${cur?cur.lastName+'’s':'the corner’s'} doing.`],refs:{fighterId:f.id}});ctx.note?.(`${f.lastName} is staying.`);return;}
   RLNote(ctx,f.id,{trust:-2,resentment:1},'Changed trainer against your advice');const r=TRDecideAlone(ctx,f,{...th,score:Math.max(th.score,40)});ctx.note?.(r?`${f.lastName} heard you out and went anyway: ${fn(s,r.to)}.`:`${f.lastName} wanted to go, but nobody suitable had room.`);}});
}
// ---- UI ----
function TRCard({fighterId}){
 const s=Se(),store=Te(),[pick,setPick]=z('');if(!s)return null;const f=s.tables.fighters[fighterId];if(!f||f.status==='retired')return null;const own=f.promoterCompanyId===s.player.companyId,t=TRPerson(s,f),tr=f.tr,recent=tr&&s.clock.day-tr.since<=400;
 if(!own&&!recent)return null;if(!t)return null;const th=TRThinking(s,f),pr=TRPro(f),tn=fn(s,t.id),wish=own?f.trWish:null,busy=store.busy.value;
 const state=tr&&recent?(tr.kind==='bounce'&&tr.known?'The change has given '+pr.him+' a lift.':tr.kind==='clash'&&tr.known?'Not on the same page yet: caught between two ways of boxing.':tr.kind==='clicked'?'It took time, but the partnership has clicked.':tr.kind==='failed'?'The partnership has not worked.':`Joined ${Q(tr.since,'short')}. Too early to say how it is going.`):null;
 const cands=own?TRCandidates(s,f,6):[],chosen=pick||cands[0]?.p.id;
 return l('section',{class:'tr-card','data-testid':'corner-card',children:[l('div',{class:'am-head',children:[l('span',{class:'ci-kicker',children:'THE CORNER'}),l('strong',{children:tn}),l('small',{class:'muted',children:`${th.family?'family · ':''}${th.years>=1?Math.round(th.years)+' years together':'under a year together'} · strongest on ${TRAreaText[TRBest(t)]}${th.fit>1?' · methods suit '+pr.him:th.fit<1?' · methods do not suit '+pr.him:''}${th.load.overloaded?' · stretched across '+th.load.fighters+' fighters':''}`})]}),
  state&&l('p',{class:'small',children:state}),
  wish?l(V,{children:[l(Me,{kind:'warning',children:`${f.lastName} is thinking about leaving ${t.lastName}. ${th.fair?'Your people think '+pr.he+' has a point.':'Your people think it is the defeat talking.'}`}),l('ul',{class:'sr-lines',children:[l('li',{children:['Pushing ',pr.him,' away: ',th.push.slice(0,3).map(x=>x.t).join('; ')||'nothing in particular','.']}),l('li',{children:['Holding ',pr.him,': ',th.hold.filter(x=>x.t).slice(0,3).map(x=>x.t).join('; ')||'very little','.']})]}),
   cands.length>0&&l(Oe,{label:'If there is a change, to whom',value:chosen,testid:'corner-pick',onChange:setPick,options:cands.map(c=>({value:c.p.id,label:`${fn(s,c.p.id)} · ${TRAreaText[c.best]}${c.fit>1?' · suits '+pr.him:c.fit<1?' · awkward fit':''}${c.back?' · the old corner':c.home?'':' · abroad'}`}))}),
   l('div',{class:'btn-row',children:[cands.length>0&&l('button',{class:'btn btn-sm btn-primary','data-testid':'corner-back',disabled:busy,onClick:()=>store.execute({type:'AnswerTrainerWish',fighterId,answer:'back',trainerPersonId:chosen}),children:'Back the change'}),l('button',{class:'btn btn-sm','data-testid':'corner-stay',disabled:busy,onClick:()=>store.execute({type:'AnswerTrainerWish',fighterId,answer:'stay'}),children:`Advise ${pr.him} to stay`}),l('button',{class:'btn btn-sm btn-ghost','data-testid':'corner-leave',disabled:busy,onClick:()=>store.execute({type:'AnswerTrainerWish',fighterId,answer:'leave'}),children:`Leave it to ${pr.him}`})]})]}):
  own&&l('p',{class:'small muted',children:th.score>=22?`${f.lastName} is not entirely settled with ${t.lastName}: ${th.push.slice(0,2).map(x=>x.t).join('; ')||'small things'}. It would take a bad night to bring it to a head.`:`${f.lastName} is settled with ${t.lastName}${th.hold[0]?.t?': '+th.hold[0].t:''}.`})]});
}
