// Ambitions (0.2.2). What a fighter is in the sport for, and what that means for weight classes and unifications.
// Four drives, derived from personality, needs, age and standing (authored profiles feed in for notable real fighters):
// chasing greatness, prizefighter, keeps what he has, and working professional. The drive decides who wants to move
// up or down, who wants the other belts, who would rather defend at home, and what each of those costs you in talks.
const AMDriveText={legacy:['Chasing greatness','Wants titles, the best opponents and the other belts. Takes less money for the right fight and resents wasted time.'],money:['Prizefighter','In it for the biggest cheque and the biggest names. Divisions and belts are a means to that.'],security:['Protecting what is won','Wants regular, winnable work close to home. Big risks have to be paid for.'],journeyman:['Working professional','Takes the work that is offered, at the weight it is offered, if the money is fair.']};
function AMData(s){return s.player.ambitions??{version:1,fighters:{}};}
function AMWrite(s){return s.player.ambitions??(s.player.ambitions={version:1,fighters:{}});}
function AMDivisions(s,f){const cur=s.tables.divisions[f.condition?.weight?.campaignDivisionId];if(!cur)return {cur:null,up:null,down:null};const list=Object.values(s.tables.divisions).filter(d=>d.sex===cur.sex).sort((a,b)=>(a.limitKg??0)-(b.limitKg??0)),i=list.findIndex(d=>d.id===cur.id);return {cur,up:list[i+1]??null,down:list[i-1]??null};}
function AMDrive(s,f){
 const p=f.personality??{},n=f.needs??{},prof=typeof SRProfile==='function'?SRProfile(f):null,amb=prof?.ambition??p.ambition??50,money=prof?.money??Math.round(.6*(n.money??50)+.4*(p.financialSecurityNeed??50)),risk=p.riskAppetite??50,stab=prof?.stability??p.stabilityPreference??50,age=Bt(f.dob,s.clock.day),rating=Re(f);
 const scores={legacy:amb+risk*.25-money*.3+(rating-58)*.7+(age<=25?4:0),money:money+((p.assertiveness??50)-50)*.2+(prof?.exclusive==='never'?8:0)+2,security:stab*.55+(100-risk)*.45+(age>=32?12:0)-amb*.25+10,journeyman:rating<52&&age>=27&&amb<80?120:0};
 const drive=Object.entries(scores).sort((a,b)=>b[1]-a[1])[0][0];return {drive,label:AMDriveText[drive][0],text:AMDriveText[drive][1],ambition:amb,money,risk,stability:stab,age};
}
function AMWorldBelts(s,f){return (f.titleIds??[]).map(id=>s.tables.titles[id]).filter(t=>t&&t.holderFighterId===f.id&&t.level==='world');}
function AMRivalChampions(s,f){const div=f.condition?.weight?.campaignDivisionId,seen=new Set(),out=[];for(const t of Object.values(s.tables.titles)){if(t.level!=='world'||t.divisionId!==div||!t.holderFighterId||t.holderFighterId===f.id||seen.has(t.holderFighterId))continue;seen.add(t.holderFighterId);out.push({fighterId:t.holderFighterId,title:t});}return out;}
function AMStarPower(s,divisionId){let best=0;for(const x of Object.values(s.tables.fighters)){if(x.status!=='active'||x.condition?.weight?.campaignDivisionId!==divisionId)continue;const r=x.popularity?.byMarket?.['global:casual']?.recognition??0;if(r>best)best=r;}return best;}
// Does he want to change weight, and why.
function AMChampStrength(s,divisionId){let best;for(const t of Object.values(s.tables.titles)){if(t.level!=='world'||t.divisionId!==divisionId||!t.holderFighterId)continue;const h=s.tables.fighters[t.holderFighterId];if(!h)continue;const r=Re(h);if(!best||r>best.rating)best={rating:r,fighterId:h.id};}return best;}
// Does he want to change weight, why, is the reasoning sound, and will he do it whatever you say.
function AMWeight(s,f){
 const {cur,up,down}=AMDivisions(s,f);if(!cur)return {attitude:'settled',strength:0,text:''};const w=f.condition?.weight??{},cut=w.cutDifficulty??35,d=AMDrive(s,f),p=f.personality??{},prof=typeof SRProfile==='function'?SRProfile(f):null,disc=prof?.discipline??p.discipline??50,name=f.lastName,he=f.sex==='F'?'she':'he',his=f.sex==='F'?'her':'his',him=f.sex==='F'?'her':'him',day=s.clock.day;
 const belts=AMWorldBelts(s,f).length,log=f.record?.formLog??[],form=typeof LGForm==='function'?LGForm(s,f).slice(-4):[],losses=form.filter(x=>x.r==='L').length,rating=Re(f);
 let upScore=(cut-45)*1.4+Math.max(0,d.age-28)*3+(50-disc)*.3,why='',reason='cut',sound=true,insists=false,about;
 if(cut>=60)why=`making ${cur.name.toLowerCase()} is hurting ${him}`;
 if(d.drive==='legacy'&&belts>0&&up){upScore+=22;if(!why){why=`${he} wants a title in a second division`;reason='second_title';}}
 if(d.drive==='money'&&up&&AMStarPower(s,up.id)>AMStarPower(s,cur.id)+12){upScore+=18;if(!why){why=`the bigger names and the bigger money are at ${up.name.toLowerCase()}`;reason='money';}}
 let downScore=0,whyDown='',reasonDown='size',soundDown=true,insistsDown=false,aboutDown;
 if(down&&cut<=20&&losses>=2){downScore=45;whyDown=`${he} is small for the division and has been beaten by bigger ${f.sex==='F'?'women':'men'}`;}
 if(d.drive==='money'&&down&&cut<=25&&AMStarPower(s,down.id)>AMStarPower(s,cur.id)+15){downScore=Math.max(downScore,42);if(!whyDown){whyDown=`the money fights are at ${down.name.toLowerCase()}`;reasonDown='money';}}
 // A first defeat, and the weight gets the blame. Whether it deserves it is another matter.
 const lastL=log.at(-1);if(lastL&&lastL.r==='L'&&f.record.losses===1&&day-lastL.d<=150){const blame=(p.embarrassmentSensitivity??50)*.5+(100-(p.candourPreference??50))*.3+(p.assertiveness??50)*.2,beat=lastL.o?oe(s,lastL.o):'the other man';
  if(blame>=46){const stubborn=blame>=60||(p.assertiveness??50)>=70;
   if(cut>=30&&up){upScore+=45;why=`${he} lost for the first time, to ${beat}, and blames the weight, saying that making ${cur.name.toLowerCase()} left ${him} with nothing`;reason='blame';sound=cut>=50;insists=stubborn;about=lastL.o;}
   else if(down&&cut<=28){downScore+=48;whyDown=`${he} lost for the first time, to ${beat}, and says ${he} was simply the smaller ${f.sex==='F'?'woman':'man'}`;reasonDown='blame';soundDown=cut<=15;insistsDown=stubborn;aboutDown=lastL.o;}}}
 // A monster holds the belt here; the champion next door looks beatable.
 const here=AMChampStrength(s,cur.id);if(here&&here.fighterId!==f.id&&!belts&&rating>=60){const proud=d.drive==='legacy'&&d.ambition>=85&&d.risk>=55;
  for(const [div,dir] of [[up,'up'],[down,'down']]){if(!div)continue;const there=AMChampStrength(s,div.id);if(!there)continue;const easier=here.rating-there.rating;if(easier<7||rating<there.rating-14)continue;if(dir==='down'&&cut>35)continue;
   if(proud){if(!why)why='';continue;}
   const add=41+(easier-7)*2,txt=`${oe(s,here.fighterId)} is a monster at ${cur.name.toLowerCase()}; ${oe(s,there.fighterId)}, the champion at ${div.name.toLowerCase()}, looks beatable. ${name} wants the easier road to a belt`;
   if(dir==='up'&&add+Math.max(0,upScore)*.3>upScore){upScore=Math.max(upScore,0)*.3+add+(d.drive==='money'?8:0);why=txt;reason='easier';sound=true;about=here.fighterId;}
   else if(dir==='down'&&add>downScore){downScore=add+(d.drive==='money'?8:0);whyDown=txt;reasonDown='easier';soundDown=true;aboutDown=here.fighterId;}}}
 if(d.drive==='security'&&reason!=='blame'&&reason!=='easier'){upScore-=18;}if(d.drive==='security'&&reasonDown!=='blame'&&reasonDown!=='easier'){downScore-=18;}
 if(upScore>=45&&up&&upScore>=downScore)return {attitude:'wants_up',strength:Math.round(Math.min(100,upScore)),target:up,reason,sound,insists,about,text:`${name} wants to move up to ${up.name.toLowerCase()}: ${why||'the time feels right'}.`};
 if(downScore>=40&&down)return {attitude:'wants_down',strength:Math.round(Math.min(100,downScore)),target:down,reason:reasonDown,sound:soundDown,insists:insistsDown,about:aboutDown,text:`${name} wants to drop to ${down.name.toLowerCase()}: ${whyDown}.`};
 if(d.drive==='security'||(d.stability>=65&&d.risk<45))return {attitude:'settled',strength:0,text:`${name} is settled at ${cur.name.toLowerCase()} and does not want to change weight.`};
 return {attitude:'open',strength:Math.round(Math.max(upScore,downScore,0)),text:`${name} would listen to a move if it made sense for ${his} career${d.drive==='money'?' or '+his+' bank balance':''}.`};
}
// What your own people make of the request.
function AMAdvice(s,f,w){const cut=f.condition?.weight?.cutDifficulty??35,name=f.lastName,he=f.sex==='F'?'she':'he';
 if(w.reason==='blame')return w.sound?`Your trainer agrees the weight is a real problem for ${name}. The move makes sense.`:`Your trainer does not think the weight was the problem. ${name} lost to a better fighter on the night, and ${w.attitude==='wants_up'?'will be giving away size at the higher weight':'will have to boil down for nothing'}.`;
 if(w.reason==='easier')return `Your matchmaker sees the logic, and also what rival promoters will say: that ${he} is running from the champion.`;
 if(w.reason==='second_title')return `Your matchmaker likes it: a second belt is the kind of move that builds a name.`;
 if(w.reason==='money')return `Your commercial people like it; the bigger names are there.`;
 return cut>=60?`Your trainer has been saying for months that the cut is too hard.`:`Your trainer thinks ${name} could make either weight; it is a judgement call.`;}
function AMUnify(s,f){const belts=AMWorldBelts(s,f);if(!belts.length)return null;const rivals=AMRivalChampions(s,f),d=AMDrive(s,f),name=f.lastName;if(!rivals.length)return {stance:'none',text:`${name} holds the only world title that matters at the weight.`,rivals};
 const names=rivals.slice(0,3).map(r=>oe(s,r.fighterId)).join(', ');
 if(d.drive==='legacy')return {stance:'wants',rivals,text:`${name} wants to unify. The other champions are ${names}; a voluntary defence against a lesser name will feel like wasted time.`};
 if(d.drive==='money')return {stance:'price',rivals,text:`${name} will unify if it is the biggest money available. The other champions are ${names}.`};
 return {stance:'avoids',rivals,text:`${name} would rather keep the belt and take defences ${f.sex==='F'?'she':'he'} is confident of winning. A unification has to be paid for.`};}
function AMWishes(s,f){const out=[],d=AMDrive(s,f),w=AMWeight(s,f),u=AMUnify(s,f);
 if(w.attitude==='wants_up'||w.attitude==='wants_down')out.push({key:w.attitude==='wants_up'?'move_up':'move_down',strength:w.strength,text:w.text,target:w.target});
 if(u&&u.stance==='wants')out.push({key:'unify',strength:75,text:u.text});
 if(!AMWorldBelts(s,f).length&&d.drive==='legacy'&&Re(f)>=70)out.push({key:'title_shot',strength:65,text:`${f.lastName} wants a title shot and will take less money to get one.`});
 if(d.drive==='money')out.push({key:'big_name',strength:55,text:`${f.lastName} wants the biggest name and the biggest purse available, in that order.`});
 if(d.drive==='security')out.push({key:'steady',strength:45,text:`${f.lastName} wants regular dates near home and no surprises.`});
 return out;}
// What a particular fight means to him, priced. Called from the human-demands layer.
function AMBoutEffect(s,f,ctx){
 const o=ctx.opponentId?s.tables.fighters[ctx.opponentId]:null;if(!o)return {mult:1,lines:[]};const d=AMDrive(s,f),name=f.lastName,he=f.sex==='F'?'she':'he',div=f.condition?.weight?.campaignDivisionId;let mult=1;const lines=[];
 const fChamp=AMWorldBelts(s,f).some(t=>t.divisionId===div),oChamp=AMWorldBelts(s,o).length>0,gap=Re(o)-Re(f),oName=o.lastName,oRec=o.popularity?.byMarket?.['global:casual']?.recognition??0,fRec=f.popularity?.byMarket?.['global:casual']?.recognition??0;
 if(fChamp&&oChamp){if(d.drive==='legacy'){mult*=.9;lines.push(`${name} wants the other belt. A unification is the fight ${he} has been asking for.`);}else if(d.drive==='security'){mult*=1.2;lines.push(`${name} sees no reason to risk the title against another champion. It has to be made worth it.`);}else if(d.drive==='money'){mult*=oRec>=fRec?.97:1.06;lines.push(`${name} will unify for the right number${oRec>=fRec?', and '+oName+' is a name that sells':''}.`);}}
 else if(oChamp&&!fChamp){if(d.drive==='legacy'){mult*=.88;lines.push(`${name} would take a title shot for half the money. This is what ${he} is in the sport for.`);}else if(d.drive==='security'&&gap>=8){mult*=1.08;lines.push(`${name} knows what a title shot against ${oName} is likely to cost ${f.sex==='F'?'her':'him'}.`);}}
 else if(fChamp&&!oChamp&&gap<=-12&&d.drive==='legacy'){mult*=1.06;lines.push(`A soft defence against ${oName} does nothing for ${name}’s legacy.`);}
 if(d.drive==='money'&&oRec>=fRec+25){mult*=.96;lines.push(`A name like ${oName} is exactly what ${name} wants on the poster.`);}
 if(d.drive==='security'&&gap>=10&&!oChamp){mult*=1.08;lines.push(`${name} does not go looking for hard nights.`);}
 return {mult,lines,drive:d.drive};}
function AMMove(ctx,f,target,why){
 const s=ctx.state,from=s.tables.divisions[f.condition.weight.campaignDivisionId],up=(target.limitKg??0)>(from?.limitKg??0),name=oe(s,f.id);
 for(const id of (f.titleIds??[]).slice()){const t=s.tables.titles[id];if(t&&t.divisionId!==target.id&&t.holderFighterId===f.id){try{Zi(ctx,t,'vacated',`${name} moved ${up?'up':'down'} to ${target.name.toLowerCase()}.`);}catch(err){}}}
 f.condition.weight.campaignDivisionId=target.id;if(!f.eligibleDivisionIds.includes(target.id))f.eligibleDivisionIds.push(target.id);
 const cut=f.condition.weight.cutDifficulty??35;f.condition.weight.cutDifficulty=up?Math.max(5,cut-28):Math.min(92,cut+25);
 f.bio=f.bio??[];f.bio.push(`Moved ${up?'up':'down'} from ${from?.name.toLowerCase()??'another division'} to ${target.name.toLowerCase()} in ${Q(s.clock.day,'short')}.`);
 f.weightMoves=f.weightMoves??[];f.weightMoves.push({day:s.clock.day,from:from?.id,to:target.id});
 try{Ye(ctx,{headline:`${name} moves ${up?'up':'down'} to ${target.name.toLowerCase()}`,body:[`${name} will campaign at ${target.name.toLowerCase()} from now on${why?': '+why:''}.`],kind:'announcement',refs:{fighterIds:[f.id]},countryId:f.nationalityCountryIds?.[0]});}catch(err){}
}
function AMBooked(s,fid){return Object.values(s.tables.bouts).some(b=>[b.fighterAId,b.fighterBId].includes(fid)&&!['completed','cancelled','no_contest'].includes(b.status));}
function AMAfterBout(ctx,f,o,b,won){const s=ctx.state,d=AMDrive(s,f),e=AMData(s).fighters?.[f.id];
 if(won&&d.drive==='legacy'&&AMWorldBelts(s,f).length&&Re(f)-Re(o)>=12&&AMRivalChampions(s,f).length)RLNote(ctx,f.id,{trust:-2,resentment:2},'A soft defence while the other belts are out there');
 if(e?.againstAdvice&&!e.againstAdvice.resolved&&b.result?.outcome!=='draw'&&b.result?.outcome!=='no_contest'){e.againstAdvice.resolved=true;const to=s.tables.divisions[e.againstAdvice.to]?.name.toLowerCase()??'the new weight';
  if(won){RLNote(ctx,f.id,{trust:1,respect:-1},`Won at ${to} after moving against your advice, and feels vindicated`);ut(s,{category:'fighter',priority:'low',title:`${f.lastName} wins at the new weight`,body:[`${f.lastName} moved to ${to} against your advice and won. ${f.sex==='F'?'She':'He'} has not forgotten that you doubted it, but winning makes people generous.`],refs:{fighterId:f.id}});}
  else{RLNote(ctx,f.id,{trust:3,respect:4,resentment:-2},`Lost at ${to}: you called it right about the weight`);ut(s,{category:'fighter',priority:'normal',title:`${f.lastName} loses at the new weight`,body:[`${f.lastName} moved to ${to} against your advice and lost. The weight was not the answer. ${f.sex==='F'?'She':'He'} knows who told ${f.sex==='F'?'her':'him'} so, and listens more closely now.`],refs:{fighterId:f.id},actions:[{key:'open',label:'Open the fighter',route:`/fighter/${f.id}`}]});}}
}
function AMDaily(ctx){
 const s=ctx.state,cid=s.player.companyId;if(!cid)return;const w=AMWrite(s),day=s.clock.day,company=s.tables.companies[cid];
 for(const fid of company?.rosterFighterIds??[]){const f=s.tables.fighters[fid];if(!f||f.status==='retired')continue;const e=w.fighters[fid]??(w.fighters[fid]={});
  if(e.checkDay!==undefined&&day-e.checkDay<30)continue;e.checkDay=day;const wt=AMWeight(s,f);
  if((wt.attitude==='wants_up'||wt.attitude==='wants_down')&&wt.strength>=(wt.reason==='easier'||wt.reason==='blame'?45:55)&&!AMBooked(s,fid)&&(e.askDay===undefined||day-e.askDay>=75)){e.askDay=day;const key=wt.attitude==='wants_up'?'move_up':'move_down';
   ut(s,{category:'fighter',priority:'normal',title:`${f.firstName} ${f.lastName} wants to move ${key==='move_up'?'up':'down'} in weight`,body:[wt.text,AMAdvice(s,f,wt),wt.insists?`${f.lastName} has made up ${f.sex==='F'?'her':'his'} mind. Advise against it and ${f.sex==='F'?'she':'he'} is likely to go anyway, with the relationship worse for it.`:`Back it and ${f.lastName} campaigns at ${wt.target.name.toLowerCase()} from now on; any title at the old weight is vacated. Advise against it and it costs you goodwill, more each time.`],refs:{fighterId:fid},actions:[{key:'agree',label:`Back the move to ${wt.target.name.toLowerCase()}`,command:{type:'AnswerWish',payload:{fighterId:fid,wish:key,answer:'agree'}}},{key:'refuse',label:'Advise against it',command:{type:'AnswerWish',payload:{fighterId:fid,wish:key,answer:'refuse'}}},{key:'open',label:'Open the fighter',route:`/fighter/${fid}`}]});continue;}
  const u=AMUnify(s,f);if(u&&u.stance==='wants'&&(e.unifyDay===undefined||day-e.unifyDay>=150)){e.unifyDay=day;ut(s,{category:'fighter',priority:'low',title:`${f.lastName} wants the other belts`,body:[u.text,'Make it and the purse talks are easier. Keep defending against lesser names and the relationship cools.'],refs:{fighterId:fid}});}
 }
}
function AMRegister(){
 ke('AnswerWish',{validate(s,c){const f=s.tables.fighters[c.fighterId];if(!f||f.promoterCompanyId!==s.player.companyId)return [SFError('Choose a fighter in your stable.')];if(!['move_up','move_down'].includes(c.wish)||!['agree','refuse'].includes(c.answer))return [SFError('Unknown answer.')];if(c.answer==='agree'){const d=AMDivisions(s,f),t=c.wish==='move_up'?d.up:d.down;if(!t)return [SFError('There is no division to move to.')];if(AMBooked(s,f.id))return [SFError(`${f.lastName} has a fight booked at the current weight. Move after it.`)];}return [];},
  apply(ctx,c){const s=ctx.state,f=s.tables.fighters[c.fighterId],d=AMDivisions(s,f),t=c.wish==='move_up'?d.up:d.down,e=AMWrite(s).fighters[f.id]??(AMWrite(s).fighters[f.id]={});
   const w=AMWeight(s,f),from=d.cur,voice=(kind)=>{try{if(typeof RVSay==='function')RVSay(ctx,kind,{fighter:f,aboutId:w.about});}catch(err){}};
   if(c.answer==='agree'){AMMove(ctx,f,t,'the camp asked for it and the promoter agreed');RLNote(ctx,f.id,{trust:4,respect:2,resentment:-2},`You backed the move to ${t.name.toLowerCase()}`);e.refusals=0;e.againstAdvice=undefined;if(w.reason==='easier')voice('ducking');else if(w.reason==='blame'&&!w.sound)voice('excuse');else if(w.reason==='second_title')voice('credit');ctx.note(`${oe(s,f.id)} now campaigns at ${t.name.toLowerCase()}.`);return;}
   e.refusals=(e.refusals??0)+1;
   if((w.insists||e.refusals>=2)&&!AMBooked(s,f.id)){AMMove(ctx,f,t,'the fighter insisted, against the promoter’s advice');e.againstAdvice={day:s.clock.day,from:from?.id,to:t.id,reason:w.reason};e.refusals=0;RLNote(ctx,f.id,{trust:-3,resentment:3},`Moved to ${t.name.toLowerCase()} against your advice`);
    ut(s,{category:'fighter',priority:'normal',title:`${f.lastName} moves ${c.wish==='move_up'?'up':'down'} anyway`,body:[`You advised against it. ${oe(s,f.id)} listened, thanked you, and has told the board ${f.sex==='F'?'she':'he'} campaigns at ${t.name.toLowerCase()} from now on. It is ${f.sex==='F'?'her':'his'} body and ${f.sex==='F'?'her':'his'} career.`,'How the next fight goes will decide which of you was right, and both of you will remember.'],refs:{fighterId:f.id},actions:[{key:'open',label:'Open the fighter',route:`/fighter/${f.id}`}]});
    if(w.reason==='easier')voice('ducking');else if(w.reason==='blame')voice('excuse');ctx.note(`${oe(s,f.id)} has moved to ${t.name.toLowerCase()} against your advice.`);return;}
   RLNote(ctx,f.id,{trust:-3,resentment:3},`You advised against the move ${c.wish==='move_up'?'up':'down'} in weight`);voice('refused_move');ctx.note(`${oe(s,f.id)} stays where ${f.sex==='F'?'she':'he'} is for now, and is not happy about it.`);}});
 ke('ProposeDivisionMove',{validate(s,c){const f=s.tables.fighters[c.fighterId];if(!f||f.promoterCompanyId!==s.player.companyId)return [SFError('Choose a fighter in your stable.')];const d=AMDivisions(s,f),t=c.direction==='up'?d.up:d.down;if(!t)return [SFError('There is no division to move to.')];if(AMBooked(s,f.id))return [SFError(`${f.lastName} has a fight booked at the current weight. Raise it after that.`)];const e=AMData(s).fighters[f.id];if(e?.proposeDay!==undefined&&s.clock.day-e.proposeDay<60)return [SFError('You raised a change of weight recently. Give it two months.')];return [];},
  apply(ctx,c){const s=ctx.state,f=s.tables.fighters[c.fighterId],d=AMDivisions(s,f),t=c.direction==='up'?d.up:d.down,w=AMWeight(s,f),e=AMWrite(s).fighters[f.id]??(AMWrite(s).fighters[f.id]={}),rel=RLScore(s,f.id)??50,name=oe(s,f.id);e.proposeDay=s.clock.day;
   const wants=(c.direction==='up'&&w.attitude==='wants_up')||(c.direction==='down'&&w.attitude==='wants_down'),against=(c.direction==='up'&&w.attitude==='wants_down')||(c.direction==='down'&&w.attitude==='wants_up');
   const hardDown=c.direction==='down'&&(f.condition.weight.cutDifficulty??35)>=45;
   if(wants){AMMove(ctx,f,t,'it is what the fighter wanted');RLNote(ctx,f.id,{trust:3,respect:1},`You suggested the move to ${t.name.toLowerCase()} ${f.sex==='F'?'she':'he'} already wanted`);e.lastResult='agreed';ctx.note(`${name} agrees at once: ${t.name.toLowerCase()} it is.`);}
   else if(!against&&!hardDown&&w.attitude==='open'){AMMove(ctx,f,t,'the promoter proposed it and the camp agreed');RLNote(ctx,f.id,{trust:1},`Agreed to your plan to move to ${t.name.toLowerCase()}`);e.lastResult='agreed';ctx.note(`${name} thinks it over and agrees to move to ${t.name.toLowerCase()}.`);}
   else if(!hardDown&&rel>=75&&!against){AMMove(ctx,f,t,'the fighter trusted the promoter’s judgement');RLNote(ctx,f.id,{trust:-1},`Changed weight because you asked, against ${f.sex==='F'?'her':'his'} own instinct`);e.lastResult='reluctant';ctx.note(`${name} does not like it, but trusts you: ${t.name.toLowerCase()}.`);}
   else{RLNote(ctx,f.id,{trust:-2,resentment:2},`You pushed a change of weight ${f.sex==='F'?'she':'he'} does not want`);e.lastResult='refused';ctx.note(hardDown?`${name} says the cut would finish ${f.sex==='F'?'her':'him'}. The answer is no.`:`${name} says no. ${w.text}`);}}});
}
// ---- UI ----
function AMCard({fighterId}){
 const s=Se(),store=Te();if(!s)return null;const f=s.tables.fighters[fighterId];if(!f||f.status==='retired')return null;const own=f.promoterCompanyId===s.player.companyId,d=AMDrive(s,f),w=AMWeight(s,f),u=AMUnify(s,f),divs=AMDivisions(s,f),e=AMData(s).fighters[fighterId];
 const known=own||(f.popularity?.byMarket?.['global:casual']?.recognition??0)>=25||(typeof na==='function'&&na(s,f)?.basis!=='unscouted')||!!(typeof APData==='function'&&APData(s).fighters?.[fighterId]?.sounded);
 if(!known)return l('section',{class:'am-card','data-testid':'ambition-card',children:[l('span',{class:'ci-kicker',children:'AMBITIONS'}),l('p',{class:'small muted',children:`Not enough is known about ${f.lastName} to say what drives ${f.sex==='F'?'her':'him'}. Scout the fighter or sound out the camp.`})]});
 const cut=f.condition?.weight?.cutDifficulty??35,cutText=cut>=70?'a hard cut':cut>=50?'a real cut':cut>=25?'a comfortable cut':'no cut to speak of';
 return l('section',{class:'am-card','data-testid':'ambition-card',children:[l('div',{class:'am-head',children:[l('span',{class:'ci-kicker',children:'AMBITIONS'}),l('strong',{children:d.label}),l('span',{class:'ci-tag',children:w.attitude==='wants_up'?'wants to move up':w.attitude==='wants_down'?'wants to move down':w.attitude==='settled'?'settled at the weight':'open to a move'})]}),
  l('p',{class:'small',children:d.text}),
  l('ul',{class:'sr-lines',children:[l('li',{children:[w.text,own?` Making ${divs.cur?.name.toLowerCase()} is ${cutText} for ${f.sex==='F'?'her':'him'}.`:'']}),own&&(w.attitude==='wants_up'||w.attitude==='wants_down')&&l('li',{children:AMAdvice(s,f,w)}),u&&l('li',{children:u.text}),...AMWishes(s,f).filter(x=>!['move_up','move_down','unify'].includes(x.key)).map(x=>l('li',{children:x.text},x.key))]}),
  own&&l('div',{class:'btn-row',children:[divs.up&&l('button',{class:'btn btn-sm','data-testid':'am-move-up',disabled:store.busy.value,onClick:()=>store.execute({type:'ProposeDivisionMove',fighterId,direction:'up'}),children:`Suggest ${divs.up.name.toLowerCase()} (up)`}),divs.down&&l('button',{class:'btn btn-sm','data-testid':'am-move-down',disabled:store.busy.value,onClick:()=>store.execute({type:'ProposeDivisionMove',fighterId,direction:'down'}),children:`Suggest ${divs.down.name.toLowerCase()} (down)`}),e?.lastResult&&l('span',{class:'small muted',children:`Last time you raised it: ${e.lastResult}.`})]})]});
}
