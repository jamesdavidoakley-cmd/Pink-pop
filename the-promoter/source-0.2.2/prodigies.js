// Prodigies (0.2.2). The engine gives every fighter a ceiling and a development rate, but independently, so a talent
// with both is about one in two thousand, nothing marks him, and who he fights makes no difference to how he grows.
// This layer makes the rare fast-riser a real thing, and makes the pace a real choice:
//  - A handful of teenagers and 20-year-olds in each world are tipped as generational talents. Some are: very high
//    ceiling, very fast development, world level inside about three years. Some only look it: the same unbeaten record
//    and the same noise, with an ordinary ceiling or a flaw that only shows against real opposition.
//  - You cannot see which is which. Your scouts give a read whose reliability depends on how good they are.
//  - Experience matters. A young fighter who wins a genuine step-up learns from it. One who is rushed and loses is set
//    back for months, and a pretender is exposed. One kept on soft touches treads water and grows restless.
//  - Rival promoters and the press have a view either way: "held back" or "too much, too soon".
// New talents appear rarely: at most a couple a year across the whole world.
function PDData(s){return s.player.prodigies??{version:1};}
function PDWrite(s){return s.player.prodigies??(s.player.prodigies={version:1});}
function PDAge(s,f){return Bt(f.dob,s.clock.day);}
function PDHash(str){let h=2166136261;for(let i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,16777619);}return ((h>>>0)%10000)/10000;}
function PDReal(f){return !!(f.realKey||f.archiveBoxer);}
function PDNatural(s,f){return !f.intake&&f.status==='active'&&PDAge(s,f)<=22&&f.potential?.ceiling>=86&&f.potential?.developmentRate>=72&&(f.hidden?.learning??50)>=55&&f.record.losses<=1;}
function PDPool(s){return Object.values(s.tables.fighters).filter(f=>f.status==='active'&&!f.prodigy&&!f.intake&&!PDReal(f)&&PDAge(s,f)>=17&&PDAge(s,f)<=21&&f.record.losses===0&&f.record.wins>=2&&f.record.wins<=12).sort((a,b)=>PDHash(a.id+':pd')-PDHash(b.id+':pd'));}
function PDMark(ctx,f,kind,quiet){
 const s=ctx.state,r=PDHash(f.id+':kind'),cl=v=>Math.max(1,Math.min(99,Math.round(v)));
 if(kind==='genuine'&&!PDReal(f)){f.potential.ceiling=Math.max(f.potential.ceiling,cl(89+r*8));f.potential.developmentRate=Math.max(f.potential.developmentRate,cl(86+r*11));f.hidden.learning=Math.max(f.hidden.learning??50,cl(78+r*14));f.potential.peakAgeFrom=Math.min(f.potential.peakAgeFrom??26,24);}
 let flaw;if(kind==='hype'){flaw=r<.4?'chin':r<.75?'ceiling':'heart';if(flaw==='chin')f.hidden.chin=Math.min(f.hidden.chin??50,cl(34+r*20));else if(flaw==='heart')f.hidden.heart=Math.min(f.hidden.heart??50,cl(32+r*20));f.potential.ceiling=Math.min(f.potential.ceiling,cl(70+r*9));f.potential.developmentRate=Math.min(f.potential.developmentRate,cl(48+r*20));}
 f.prodigy={kind,since:s.clock.day,flaw};
 const m=f.popularity?.byMarket;if(m){for(const k of Object.keys(m)){const x=m[k];x.recognition=cl((x.recognition??5)+(k.startsWith('city')?14:k.startsWith('country')?10:6));x.approval=cl((x.approval??50)+4);}}
 if(f.personality){f.personality.ambition=cl(Math.max(f.personality.ambition??50,70+r*20));}
 if(!quiet){try{Ye(ctx,{headline:`The trade is talking about ${f.firstName} ${f.lastName}`,body:[`${f.record.wins}-0 at ${PDAge(s,f)}, and the people who watch sparring for a living say ${f.lastName} is the best young ${s.tables.divisions[f.condition.weight.campaignDivisionId]?.name.toLowerCase()??'fighter'} they have seen in years. Whether that survives real opposition is another question.`],kind:'announcement',refs:{fighterIds:[f.id]},countryId:f.nationalityCountryIds?.[0]});}catch(e){}}
}
function PDTarget(s){const n=Object.values(s.tables.fighters).filter(f=>f.status==='active').length;return Math.max(2,Math.min(8,Math.round(n/800)));}
function PDSeed(ctx){
 const s=ctx.state,w=PDWrite(s);if(w.seeded)return;w.seeded=true;w.intakeDay=s.clock.day;
 for(const f of Object.values(s.tables.fighters))if(!f.prodigy&&PDNatural(s,f))PDMark(ctx,f,'genuine',true);
 const target=PDTarget(s);let have=Object.values(s.tables.fighters).filter(f=>f.prodigy?.kind==='genuine'&&f.status==='active').length;const pool=PDPool(s);
 while(have<target&&pool.length){PDMark(ctx,pool.shift(),'genuine',true);have++;}
 for(let i=0;i<target&&pool.length;i++)PDMark(ctx,pool.shift(),'hype',true);
 // Fights before this point are history, not lessons.
 for(const b of Object.values(s.tables.bouts))if(b.status==='completed')b.pdLogged=true;
 // The trade knows the names. Which of them are real is the part nobody knows.
 const list=PDList(s);if(list.length){const line=f=>{const co=f.promoterCompanyId?s.tables.companies[f.promoterCompanyId]:null;return `${f.firstName} ${f.lastName}, ${PDAge(s,f)}, ${f.record.wins}-${f.record.losses}, ${s.tables.divisions[f.condition.weight.campaignDivisionId]?.name.toLowerCase()??''}: ${co?(co.id===s.player.companyId?'yours':'with '+co.name+PDHandled(s,f,co)):'unsigned'}.`;};
  ut(s,{category:'press',priority:'normal',title:'The young names the trade is talking about',body:[`There are ${list.length} fighters in the world right now being tipped as generational talents. History says about half of them are. The rest only look it until somebody good hits them back.`,...list.slice(0,10).map(line),'Each has a marker in the division tables and a scouting read on the fighter page. A new name comes along about once a year.'],actions:[{key:'open',label:'Open the tables',route:'/rankings'}]});}
}
// How a rival is moving him, in a few words.
function PDHandled(s,f,co){try{if(typeof PSPlan!=='function'||co.id===s.player.companyId)return '';const plan=PSPlan(s,co,f);if(!plan)return '';const habit=PSText[plan.style][0].toLowerCase(),now={slow:'being built slowly',steady:'being moved a step at a time',fast:'being fast-tracked'}[plan.pace];return plan.exception?`, who usually ${habit==='builds slowly'?'build slowly':habit==='throws them in'?'throw them in':habit==='sells the name'?'sell the name':'go step by step'} but have made an exception: ${now}`:`, ${now}`;}catch(e){return '';}}
// Everyone currently tipped, best known first.
function PDList(s,divisionId){return Object.values(s.tables.fighters).filter(f=>f.prodigy&&f.status==='active'&&!f.prodigy.exposed&&(!divisionId||f.condition?.weight?.campaignDivisionId===divisionId)).sort((a,b)=>(b.record.wins-a.record.wins)||(a.id<b.id?-1:1));}
function PDPanel({divisionId}){const s=Se();if(!s)return null;const here=PDList(s,divisionId),all=PDList(s),rest=all.filter(f=>!here.includes(f)).slice(0,6);if(!all.length)return null;
 const row=(f,withDiv)=>{const co=f.promoterCompanyId?s.tables.companies[f.promoterCompanyId]:null;return l('li',{class:'pd-row',children:[l('div',{class:'pd-row-top',children:[l('a',{href:J('/fighter/'+f.id),children:oe(s,f.id)}),l(PDTag,{fighterId:f.id})]}),l('div',{class:'muted small',children:`${PDAge(s,f)} · ${f.record.wins}-${f.record.losses}${withDiv?' · '+(s.tables.divisions[f.condition.weight.campaignDivisionId]?.name??''):''} · ${co?(co.id===s.player.companyId?'yours':(co.shortName??co.name)):'unsigned'}${co&&co.id!==s.player.companyId&&typeof PSPlan==='function'&&PSPlan(s,co,f)?' · '+({slow:'built slowly',steady:'step by step',fast:'fast-tracked'}[PSPlan(s,co,f).pace]):''}`})]},f.id);};
 return l('section',{class:'card lg-card','data-testid':'prodigy-panel',children:[l('h3',{children:'Tipped for the top'}),here.length?l('ul',{class:'lg-list',children:here.map(f=>row(f,false))}):l('p',{class:'muted small',children:'Nobody at this weight is being talked about that way.'}),rest.length>0&&l(V,{children:[l('p',{class:'muted small',style:{margin:'.6rem 0 .3rem'},children:'Elsewhere'}),l('ul',{class:'lg-list',children:rest.map(f=>row(f,true))})]}),l('p',{class:'muted small',style:{marginTop:'.5rem'},children:'About half of these turn out to be real. Open one for your scouts’ read.'})]});}
function PDIntake(ctx){
 const s=ctx.state,w=PDWrite(s);if(s.clock.day-(w.intakeDay??s.clock.day)<365)return;w.intakeDay=s.clock.day;const year=Math.floor(s.clock.day/365),pool=PDPool(s).filter(f=>f.record.wins<=6);
 if(pool.length&&PDHash('g'+year+s.meta.seed)<.55)PDMark(ctx,pool.shift(),'genuine');
 if(pool.length&&PDHash('h'+year+s.meta.seed)<.6)PDMark(ctx,pool.shift(),'hype');
}
// How fast he is really travelling, and how fast everyone thinks he is.
function PDPerYear(dev,learning){return 3+dev*.05+learning*.03;}
function PDProject(s,f,perceived){const rating=Re(f),dev=perceived?92:f.potential.developmentRate,learn=perceived?85:(f.hidden?.learning??50),ceiling=perceived?93:f.potential.ceiling,world=78;
 if(ceiling<world)return {reachable:false,rating};const years=Math.max(0,(world-rating)/PDPerYear(dev,learn));return {reachable:true,years:+years.toFixed(1),rating,day:s.clock.day+Math.round(years*365)};}
function PDScoutSkill(s){const c=s.tables.companies[s.player.companyId];let best=42;for(const id of c?.staffIds??[]){const p=s.tables.people[id];if(p?.status==='active'&&p.roles.includes('scout'))best=Math.max(best,p.staff?.primary??50);}return best;}
// What your people think. Good scouts are right more often; nobody is right every time.
function PDRead(s,f){
 if(!f.prodigy)return null;const skill=PDScoutSkill(s),pCorrect=Math.min(.86,.5+(skill-40)/100*.65),roll=PDHash(f.id+':read:'+Math.floor(skill/10)),name=f.lastName,he=f.sex==='F'?'she':'he',genuine=f.prodigy.kind==='genuine';
 if(f.prodigy.exposed)return {belief:'exposed',text:`The step up showed what the doubters saw. ${name} is a decent professional, not a generational one.`,skill};
 if(f.prodigy.proven)return {belief:'proven',text:`${name} has done it against real opposition. Nobody is arguing any more.`,skill};
 let belief;if(roll<pCorrect)belief=genuine?'convinced':'doubts';else belief=roll<pCorrect+(1-pCorrect)*.65?'unsure':(genuine?'doubts':'convinced');
 const proj=PDProject(s,f,belief!=='doubts'),when=proj.reachable?(proj.years<=.5?'now':`in about ${Math.max(1,Math.round(proj.years))} year${Math.round(proj.years)>1?'s':''}`):null;
 const text=belief==='convinced'?`Your people are convinced. They think ${name} could be boxing for world titles ${when??'before long'}.`:belief==='unsure'?`Your people are split. The talent is obvious; whether ${he} has the rest is not. If it is real, world level ${when??'is a few years off'}.`:`Your people have doubts. They see something in sparring, a question about ${f.prodigy.flaw==='chin'||!genuine&&f.prodigy.flaw!=='ceiling'?'how '+he+' takes a shot':'how much better '+he+' can get'}, that the record does not show.`;
 return {belief,text,skill,reliability:skill>=70?'Your scouting is good; reads like this are usually right.':skill>=55?'Your scouting is fair; reads like this are right more often than not.':'You have no scout worth the name; this is little better than a coin toss.'};
}
function PDPace(s,f){const log=(f.record?.formLog??[]).slice(-3),own=Re(f),F=f.sex==='F',him=F?'her':'him',his=F?'her':'his';if(!log.length)return {pace:'untested',text:'Nothing in this career to judge the pace by yet.'};
 const gaps=log.map(x=>s.tables.fighters[x.o]?Re(s.tables.fighters[x.o])-own:-15),avg=gaps.reduce((a,b)=>a+b,0)/gaps.length;
 if(avg>=-3)return {pace:'pushed',avg,text:`Being pushed hard: recent opponents have been close to ${his} own level or above it.`};
 if(avg<=-12)return {pace:'held',avg,text:`Being held back: recent opponents have been a long way below ${him}.`};
 return {pace:'steady',avg,text:'A steady build: each opponent a little better than the last.'};}
function PDLearn(f,amount){const groups=typeof Qi!=='undefined'?[...(Qi.technical??[]),...(Qi.tactical??[]),...(Qi.defence??[])]:Object.keys(f.attributes),ceiling=f.potential?.ceiling??80;if(Re(f)>=ceiling)return;for(const k of groups){if(f.attributes[k]===undefined)continue;f.attributes[k]=Math.min(99,Math.round((f.attributes[k]+amount)*100)/100);}}
function PDAfterBout(ctx,f,o,b){
 const s=ctx.state,out=b.result?.outcome;if(!out||out==='no_contest')return;const side=b.fighterAId===f.id?'A':'B',won=out===side,lost=out!=='draw'&&!won,gap=Re(o)-Re(f),age=PDAge(s,f),own=f.promoterCompanyId===s.player.companyId,pd=f.prodigy,learn=(f.hidden?.learning??50)/100+.5,scale=pd?1:.5;
 if(age>24&&!pd)return;
 if(won&&gap>=-4){PDLearn(f,.55*learn*scale*(gap>=4?1.4:1));
  if(pd&&!pd.proven&&!pd.exposed&&Re(o)>=66){pd.proven=true;try{RVSay(ctx,'special',{fighter:f});}catch(e){}if(own)RLNote(ctx,f.id,{trust:3,respect:3},`You gave ${f.sex==='F'?'her':'him'} the test and ${f.sex==='F'?'she':'he'} passed it`);}
  else if(own&&pd)RLNote(ctx,f.id,{trust:1,respect:1},'A proper test, and a win');}
 else if(lost&&gap>=6){
  if(pd?.kind==='genuine'&&(f.hidden?.heart??50)>=55&&gap<12){PDLearn(f,.25*learn);if(own)RLNote(ctx,f.id,{trust:-1},'Lost a hard fight early, and learned from it');}
  else{f.condition.confidence=Math.max(15,(f.condition.confidence??55)-(pd?.kind==='genuine'?10:pd||own?18:8));f.condition.form=Math.max(20,(f.condition.form??50)-(pd||own?10:5));
   if(pd&&!pd.setback){pd.setback={day:s.clock.day,until:s.clock.day+180,orig:f.potential.developmentRate};f.potential.developmentRate=Math.max(10,Math.round(f.potential.developmentRate*.7));}
   if(pd?.kind==='hype'&&!pd.exposed){pd.exposed=true;}
   if(pd||own){try{RVSay(ctx,'rushed',{fighter:f,aboutId:o.id});}catch(e){}}
   if(own)RLNote(ctx,f.id,{trust:-4,resentment:3},'Put in too deep, too early');}}
}
function PDDaily(ctx){
 const s=ctx.state;if(!s.player.companyId)return;const w=PDWrite(s),day=s.clock.day,cid=s.player.companyId;PDSeed(ctx);PDIntake(ctx);
 for(const b of Object.values(s.tables.bouts)){if(b.pdLogged||b.status!=='completed'||!b.result)continue;b.pdLogged=true;
  const A=s.tables.fighters[b.fighterAId],B=s.tables.fighters[b.fighterBId];if(!A||!B)continue;for(const [f,o] of [[A,B],[B,A]]){if(f.prodigy||f.promoterCompanyId){try{PDAfterBout(ctx,f,o,b);}catch(e){}}}}
 for(const f of Object.values(s.tables.fighters)){const pd=f.prodigy;if(!pd)continue;
  if(pd.setback&&day>=pd.setback.until){f.potential.developmentRate=Math.max(f.potential.developmentRate,Math.round(pd.setback.orig*.92));pd.setback=undefined;pd.recovered=day;}
  if(f.promoterCompanyId!==cid||pd.exposed)continue;
  if(pd.heldDay!==undefined&&day-pd.heldDay<75)continue;const pace=PDPace(s,f),log=f.record?.formLog??[];
  if(pace.pace==='held'&&log.length>=3&&pd.kind==='genuine'&&!pd.proven){pd.heldDay=day;RLNote(ctx,f.id,{trust:-2,resentment:2},'Wants to be tested, and is being kept on soft touches');try{RVSay(ctx,'held_back',{fighter:f});}catch(e){}
   ut(s,{category:'fighter',priority:'normal',title:`${f.lastName} wants a real test`,body:[`${f.firstName} ${f.lastName} has won three in a row without being asked a question. ${f.sex==='F'?'She':'He'} is bored, the camp is restless, and other promoters are saying so in public.`,'A competitive opponent next time settles it. So would being honest with the camp about why you are waiting.'],refs:{fighterId:f.id},actions:[{key:'open',label:'Open the fighter',route:`/fighter/${f.id}`}]});}
 }
}
// ---- UI ----
function PDTag({fighterId}){const s=Se();const f=s?.tables.fighters[fighterId];if(!f?.prodigy)return null;const pd=f.prodigy;return l('span',{class:'lg-tag '+(pd.exposed?'inj':'title'),title:pd.exposed?'Tipped as a generational talent; the step up said otherwise':pd.proven?'A generational talent who has proved it':'Tipped as a generational talent',children:pd.exposed?'exposed':pd.proven?'the real thing':'tipped'});}
function PDCard({fighterId}){
 const s=Se();if(!s)return null;const f=s.tables.fighters[fighterId];if(!f?.prodigy)return null;const pd=f.prodigy,own=f.promoterCompanyId===s.player.companyId,read=PDRead(s,f),pace=PDPace(s,f),age=PDAge(s,f);
 return l('section',{class:'pd-card','data-testid':'prodigy-card',children:[l('div',{class:'am-head',children:[l('span',{class:'ci-kicker',children:'TIPPED AS A GENERATIONAL TALENT'}),l('strong',{children:`${f.record.wins}-${f.record.losses} at ${age}`}),l(PDTag,{fighterId})]}),
  l('p',{class:'small',children:pd.exposed?'The noise has died down.':'The trade has been talking about this one since '+Q(pd.since,'short')+'. Talk is cheap: some of these are the real thing and some only look it until they meet real opposition.'}),
  l('ul',{class:'sr-lines',children:[l('li',{children:[l('strong',{children:'Your read: '}),read.text]}),read.reliability&&l('li',{class:'muted',children:read.reliability}),l('li',{children:[l('strong',{children:'The pace: '}),pace.text]}),pd.setback&&l('li',{children:`Set back by a defeat that came too early. Development is slowed until about ${Q(pd.setback.until,'short')}.`}),
   own&&!pd.exposed&&!pd.proven&&l('li',{children:'Your choice. Go quickly and a real talent learns from every hard night and arrives years early; a pretender, or one not yet ready, is found out and set back for months. Go slowly and nothing is risked, but nothing is learned either, and the camp and rival promoters will say you are holding '+(f.sex==='F'?'her':'him')+' back.'})]})]});
}
