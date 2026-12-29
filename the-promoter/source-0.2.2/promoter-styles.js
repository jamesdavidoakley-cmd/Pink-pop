// Promoter styles (0.2.2). Every rival promoter has a way of moving young fighters, and it used to be the same way:
// the engine put every prospect in with opposition a dozen points below him, whoever held the contract.
//  - Builds slowly: safe opposition for a long time, stepped up late.
//  - Step by step: each opponent a little better than the last.
//  - Throws them in: fast-tracks and lives with the losses.
//  - Sells the name: matches for the box office. Protects a ticket-seller, cashes in on a hot one.
// The style comes from the company's own strategy and appetite for risk, so a promoter who loses his backing gets more
// careful. The style is a habit, not a rule. A careful promoter will take the brakes off for a fighter the whole trade
// says is special; a bold one will wrap a ticket-seller in cotton wool. Whether the exception comes off is decided in
// the ring: a step-up win teaches, a defeat that came too early sets a young fighter back.
const PSText={careful:['Builds slowly','Keeps prospects on safe opposition for a long time and steps them up late.'],steady:['Step by step','Gives each prospect an opponent a little better than the last.'],bold:['Throws them in','Fast-tracks prospects and lives with the losses.'],showman:['Sells the name','Matches for the box office: protects a ticket-seller and cashes in on a hot one.']};
const PSDefault={careful:'slow',steady:'steady',bold:'fast',showman:'steady'};
function PSStyle(s,c){
 if(!c)return 'steady';const risk=c.ai?.riskAppetite??Iu(c).riskAppetite??45,h=PDHash(c.id+':style');let st=risk<36?'careful':risk<58?'steady':'bold';
 if((c.strategy==='name_acquisition'||c.strategy==='major_events')&&h<.45)st='showman';if(c.strategy==='talent_development'&&st==='bold'&&h<.6)st='steady';return st;
}
function PSDeveloping(s,f){const age=Bt(f.dob,s.clock.day),n=f.record.wins+f.record.losses+f.record.draws;if(f.prodigy&&!f.prodigy.exposed&&!f.prodigy.proven)return true;if((f.titleIds??[]).some(id=>s.tables.titles[id]?.level==='world'))return false;return age<=27&&n<=18;}
// What the promoter privately thinks he has got. He sees the kid in the gym; everybody else sees the record.
// cash: unbeaten and rated above what he is, with not much more to come. Sell him while the 0 is still there.
// special: a long way still to go. Not to be wasted on the wrong night.
function PSView(s,c,f){try{const r=f.record??{},age=Bt(f.dob,s.clock.day);if(!c||age>26||(r.losses??0)>0||(r.wins??0)<6)return null;const now=Re(f),seen=Math.max(now,(f.potential?.ceiling??now)+(PDHash(c.id+f.id+':seen')-.5)*8),rated=30+Math.max(FRValue(s,f),FRPublic(s,f).score-6)/1.25;
 if(seen>=PSSpecial&&now<=seen-6)return 'special';if(seen<=PSLimited&&rated-now>=PSHype)return 'cash';}catch(e){}return null;}
const PSSpecial=81,PSLimited=71,PSHype=6;
// How this promoter is moving this fighter, and whether that is out of character.
function PSPlan(s,c,f){
 if(!c||!f||!PSDeveloping(s,f))return null;const style=PSStyle(s,c),age=Bt(f.dob,s.clock.day),t=FRValue(s,f),p=FRPublic(s,f).score,tipped=!!(f.prodigy&&!f.prodigy.exposed),h=PDHash(f.id+':'+c.id+':exc'),last=(f.record?.formLog??[]).at(-1),lostLast=last?.r==='L'&&s.clock.day-last.d<=240,name=f.lastName;
 let pace=PSDefault[style],why='';
 if(style==='showman'){if(p>=40&&p-t>=10){pace='slow';why='a ticket-seller they will not risk';}else if(p>=45&&t>=58){pace='fast';why='hot, and they are cashing in';}}
 const special=t>=68&&age<=24&&(tipped||p>=35);
 if(special&&pace!=='fast'&&h<(style==='careful'?.55:.75)){pace='fast';why=`the trade’s opinion of ${name} has forced their hand`;}
 else if(style==='bold'&&pace==='fast'&&p>=50&&p-t>=15){pace='slow';why='too valuable at the box office to risk';}
 const view=PSView(s,c,f);if(view==='cash'){pace='fast';why='unbeaten, and they are cashing in while it lasts';}else if(view==='special'&&pace==='fast'&&h>=.35){pace='steady';why='they think there is a much bigger fight in it later';}
 if(lostLast&&pace!=='slow'){pace=pace==='fast'?'steady':'slow';why='rebuilding after a defeat';}
 if(age>=28&&pace==='slow'){pace='steady';why='no time to waste at that age';}
 return {style,pace,view,exception:pace!==PSDefault[style]&&!/rebuilding|no time/.test(why),why,special};
}
function PSMine(e){return e.company.id===e.s.player.companyId;}
// Hooks in the engine's opponent picker: the window of acceptable opponents, the level aimed at, and the novice cap.
function PSWindow(e,t,u,a,base){
 try{if(a.house||a.opportunity?.kind==='title'||PSMine(e))return base;const plan=PSPlan(e.s,e.company,t);if(!plan)return base;const top=u>=75?20:0;
  if(a.developmental)return plan.pace==='fast'?[u-8,u+3]:plan.pace==='steady'?[u-13,u-2]:base;
  return plan.pace==='fast'?[u-6-top,u+6]:plan.pace==='steady'?[u-10-top,u+2]:[u-14-top,u-4];}catch(err){return base;}
}
function PSTarget(e,t,u,a,lo,hi){
 const def=a.developmental?Math.min((lo+hi)/2,u-12):(lo+hi)/2;try{if(!a.developmental||a.house||PSMine(e))return def;const plan=PSPlan(e.s,e.company,t);if(!plan)return def;return plan.pace==='fast'?u-3:plan.pace==='steady'?u-8:def;}catch(err){return def;}
}
// The club circuit matches near-equals. A careful promoter does not let his prospect take a fifty-fifty on somebody
// else's small-hall show; a bold one is glad of the work. hi is the higher-rated of the pair, lo the lower.
function PSCircuitVeto(s,hi,lo,levels){
 try{const gap=(levels.get(hi.id)??0)-(levels.get(lo.id)??0),cid=s.player.companyId;
  for(const [f,top] of [[hi,true],[lo,false]]){if(!f.promoterCompanyId||f.promoterCompanyId===cid)continue;const c=s.tables.companies[f.promoterCompanyId],plan=c?PSPlan(s,c,f):null;if(!plan||plan.pace==='fast')continue;
   if(top?(plan.pace==='slow'?gap<5:gap<2):(plan.pace==='slow'?true:gap>3))return true;}
  return false;}catch(err){return false;}
}
function PSFast(e,t){try{return !PSMine(e)&&PSPlan(e.s,e.company,t)?.pace==='fast';}catch(err){return false;}}
// What the handling does to a fighter's mood with his own promoter. Read when you sound out another stable's fighter.
function PSMood(s,holder,f){
 const plan=PSPlan(s,holder,f);if(!plan)return null;const him=f.sex==='F'?'her':'him',hn=holder.shortName??holder.name,amb=f.personality?.ambition??50,last=(f.record?.formLog??[]).at(-1);
 if(plan.pace==='slow'&&(amb>=70||FRValue(s,f)>=60)&&PDPace(s,f).pace==='held')return {h:-9,line:`${f.lastName} thinks ${hn} are holding ${him} back.`};
 if(last?.r==='L'&&s.clock.day-last.d<=240&&PSDefault[plan.style]==='fast'){const o=s.tables.fighters[last.o];if(o&&Re(o)-Re(f)>=6)return {h:-7,line:`${f.lastName} was thrown in too early and blames ${hn} for the defeat.`};}
 return null;
}
function PSNoteFor(s,f){
 const c=f.promoterCompanyId?s.tables.companies[f.promoterCompanyId]:null;if(!c||c.id===s.player.companyId)return null;const st=PSStyle(s,c),plan=PSPlan(s,c,f),cn=c.shortName??c.name,F=f.sex==='F',head=`${cn}: ${PSText[st][0].toLowerCase()}.`;
 if(!plan)return {head,text:PSText[st][1]};
 const paceText={slow:`being built slowly, on opposition well below ${F?'her':'him'}`,steady:'being moved a step at a time',fast:`being fast-tracked against opposition at ${F?'her':'his'} own level`}[plan.pace];
 return {head,text:`${f.lastName} is ${paceText}${plan.exception?', an exception to how they usually work':''}${plan.why?': '+plan.why:''}.`};
}
// The trade notices when a promoter breaks his own habit for one fighter.
function PSDaily(ctx){
 const s=ctx.state,cid=s.player.companyId;if(!cid||s.clock.day%7!==0)return;const w=s.player.styles??(s.player.styles={version:1}),day=s.clock.day;let said=0;
 for(const f of Object.values(s.tables.fighters)){if(f.status!=='active'||!f.promoterCompanyId||f.promoterCompanyId===cid)continue;if(!(f.prodigy&&!f.prodigy.exposed)&&!(FRValue(s,f)>=68&&Bt(f.dob,day)<=24))continue;
  const c=s.tables.companies[f.promoterCompanyId];if(!c||c.status!=='active')continue;const plan=PSPlan(s,c,f),key=plan?(plan.exception?plan.pace:'usual'):'none';if(f.psNoted===key)continue;const first=f.psNoted===undefined;f.psNoted=key;
  if(!plan||!plan.exception||said>=1||(first&&w.installedDay===undefined))continue;said++;
  const name=`${f.firstName} ${f.lastName}`,who=typeof RVSpokesman==='function'?RVSpokesman(s,c):c.name,F=f.sex==='F',he=F?'she':'he',cn=c.shortName??c.name;
  try{if(plan.pace==='fast')Ye(ctx,{headline:`${cn} take the brakes off ${name}`,body:[`${who}: "We do not normally move them this quickly. ${f.lastName} is different, and everybody who has seen ${F?'her':'him'} knows it."`,`${c.name} are known for building slowly. The next opponents will tell whether the exception was right.`],kind:'announcement',refs:{fighterIds:[f.id],companyIds:[c.id]},countryId:c.countryId});
   else if(plan.pace==='slow')Ye(ctx,{headline:`${cn} in no hurry with ${name}`,body:[`${who}: "${he[0].toUpperCase()+he.slice(1)} sells out wherever ${he} boxes. There is no need to rush."`,'Not everyone in the trade is convinced that is the only reason.'],kind:'announcement',refs:{fighterIds:[f.id],companyIds:[c.id]},countryId:c.countryId});}catch(err){}
 }
 if(w.installedDay===undefined)w.installedDay=day;
}
