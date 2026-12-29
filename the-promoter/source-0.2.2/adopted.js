// THE PROMOTER — adopted countries.
//
// A fighter can be taken to heart somewhere he was not born. A Mexican who boxes five times running on British shows
// becomes somebody the British crowd knows, then somebody it turns out for. The engine already gives a visiting fighter
// a little recognition where he boxes. This layer makes it a thing you can build on purpose, and a thing that can fail.
//
// How fast it grows depends on which shows: the size of the crowd, whether it was on television, where he was on the
// bill, whether he won and how, whether the fight was any good, and above all whether he keeps coming back. A run of
// fights in one country counts for far more than the same fights spread around. Living there counts for most. Stay
// away and it fades, unless he lives there.
//
// You can advise a fighter to move. Some will: the young, the restless, the ambitious, the ones who trust you and have
// already been cheered there. Some will say not yet and tell you what would change their mind. Some will not leave
// home for anybody. A fighter who moves may leave his trainer behind, and one who never settles may want to go home.
function ADCountryOf(s,cityId){return s.tables.cities[cityId]?.countryId;}
function ADHome(s,f){return f.nationalityCountryIds?.[0];}
function ADLives(s,f){return ADCountryOf(s,f.residenceCityId);}
function ADForeign(s,f,countryId){return !!countryId&&!(f.nationalityCountryIds??[]).includes(countryId);}
function ADEntry(f,countryId,make){const a=f.abroad??(make?(f.abroad={}):null);if(!a)return null;return a[countryId]??(make?(a[countryId]={fights:0,wins:0,streak:0,warmth:0,last:0}):null);}
function ADWord(w){return w>=70?'one of their own':w>=45?'a real following':w>=22?'a familiar face':w>=8?'starting to be known':'a stranger';}
function ADName(s,countryId){return s.tables.countries[countryId]?.name??'there';}
// One fight, in one country that is not his own.
function ADGain(s,f,b,e,ent){
 const host=ADCountryOf(s,e.cityId),side=b.fighterAId===f.id?'A':'B',out=b.result?.outcome,won=out===side,lost=(out==='A'||out==='B')&&!won,stop=/^(KO|TKO|RTD)/.test(String(b.result?.method)),cl=(v,a,c)=>Math.max(a,Math.min(c,v));
 const cfg=s.tables.venueConfigurations?.[e.venueConfigurationId],crowd=e.sales?.sold||Math.round((cfg?.sellableCapacity??800)*.6),tv=(e.broadcastContractIds??[]).length>0;
 const parts={show:cl(.6+crowd/3000,.6,2.2),tv:tv?1.35:1,bill:b.position==='headline'?1.5:b.position==='chief_support'?1.2:.8,result:won?(stop?1.45:1.2):lost?.55:.9,fight:cl(.7+((ent??60)-50)/80,.6,1.5)};
 const en=ADEntry(f,host,true),streak=en.streak+1;parts.run=1+Math.min(.6,.15*(streak-1));
 parts.lives=f.residenceCityId===e.cityId?1.9:ADLives(s,f)===host?1.6:1;
 const langs=s.tables.countries[host]?.languages??[];parts.tongue=(f.languages??[]).some(x=>langs.includes(x))?1.2:1;
 let g=4.2;for(const v of Object.values(parts))g*=v;g=Math.min(22,g);return {g,parts,streak,won,lost,stop,crowd,tv,host};}
function ADAfterBout(ctx,b,e){
 const s=ctx.state,host=ADCountryOf(s,e.cityId);if(!host)return;
 for(const id of [b.fighterAId,b.fighterBId]){const f=s.tables.fighters[id];if(!f)continue;
  // A fight anywhere else breaks the run everywhere but where he lives.
  for(const [k,en] of Object.entries(f.abroad??{}))if(k!==host)en.streak=0;
  if(!ADForeign(s,f,host))continue;
  const ent=f.pub?.shows?.at(-1),x=ADGain(s,f,b,e,ent),en=ADEntry(f,host,true),was=en.warmth,gain=x.g*(1-en.warmth/110);
  en.fights++;if(x.won)en.wins++;en.streak=x.streak;en.last=s.clock.day;en.city=e.cityId;en.warmth=Math.min(100,+(en.warmth+gain).toFixed(1));en.lastGain=+gain.toFixed(1);en.why=x.parts;
  // It shows where it matters: the people there know him, like him and will pay to see him.
  const m=f.popularity?.byMarket;if(m){for(const [key,w] of [[`country:${host}`,1],[`city:${e.cityId}`,1.2]]){const row=m[key]??(m[key]={recognition:0,approval:50,loyalty:0,purchaseIntent:0});row.recognition=O(row.recognition+gain*.5*w);row.approval=F(Math.round(row.approval+(x.won?1.2:x.lost?-.4:.3)*w),5,95);row.loyalty=O(row.loyalty+gain*.12*w);row.purchaseIntent=F(Math.round(row.purchaseIntent+gain*.3*w),1,100);}}
  const own=f.promoterCompanyId===s.player.companyId,cn=ADName(s,host),pro=f.sex==='F'?{he:'she',him:'her',his:'her',He:'She'}:{he:'he',him:'him',his:'his',He:'He'};
  for(const [mark,title,body] of [[35,`${cn} is starting to take to ${f.lastName}`,`${en.fights} fights there now${en.streak>=2?`, ${en.streak} of them in a row`:''}. People are beginning to know the name and come back for it. Keep ${pro.him} on shows there and it builds; go elsewhere and it fades.`],[70,`${cn} has adopted ${f.lastName}`,`${pro.He} is not from there and it no longer matters. ${en.fights} fights, and the crowd treats ${pro.him} as one of its own. ${pro.He} will sell tickets there like a home fighter.`]]){
   if(was<mark&&en.warmth>=mark&&!(en.told??={})[mark]){en.told[mark]=s.clock.day;
    if(own)ut(s,{category:'fighter',priority:'normal',title,body:[body],refs:{fighterId:f.id},actions:[{key:'open',label:'Open the fighter',route:`/fighter/${f.id}`}]});
    else if(mark===70){try{Ye(ctx,{headline:title,body:[body],kind:'announcement',refs:{fighterIds:[f.id]},countryId:host});}catch(err){}}
    try{FRPublicNote(s,f,true,mark===70?`Adopted by ${cn}`:`Building a following in ${cn}`);}catch(err){}}}
 }}
// Would he go?
function ADWilling(s,f,cityId){
 const p=f.personality??{},city=s.tables.cities[cityId],to=city?.countryId,cid=s.player.companyId,co=s.tables.companies[cid],age=Bt(f.dob,s.clock.day),en=ADEntry(f,to,false),homeC=ADHome(s,f),g=k=>p[k]??50,For=[],Against=[],pro=f.sex==='F'?{he:'she',him:'her',his:'her',He:'She'}:{he:'he',him:'him',his:'his',He:'He'};
 let trust=50;try{trust=gi(s,f.id,cid)?.trust??50;}catch(e){}
 const add=(list,v,t)=>{if(Math.abs(v)>=1)list.push({v:Math.abs(v),t});return v;};let score=0;
 score+=add(g('travelOpenness')>=50?For:Against,(g('travelOpenness')-50)*.5,g('travelOpenness')>=50?`${pro.he} likes the idea of somewhere new`:`${pro.he} does not like being away`);
 score+=add(For,(en?.warmth??0)*.28,`the crowd there has taken to ${pro.him}`);
 if(!en?.fights)score+=add(Against,-12,`${pro.he} has never boxed there`);
 score+=add(age<24?For:Against,age<24?8:age>30?-6:0,age<24?`${pro.he} is young enough to start again`:`${pro.he} is settled at ${age}`);
 score+=add(trust>=50?For:Against,(trust-50)*.3,trust>=50?`${pro.he} trusts you`:`${pro.he} does not trust you enough`);
 if(cityId===co?.homeCityId)score+=add(For,8,'your office and your shows are there');
 const mk=c=>s.tables.countries[c]?.market?.purseIndex??100;score+=add(mk(to)>=mk(homeC)?For:Against,Math.max(-10,Math.min(12,(mk(to)-mk(homeC))*.06)),mk(to)>=mk(homeC)?'the money is better there':'the money is no better there');
 const langs=s.tables.countries[to]?.languages??[];if((f.languages??[]).some(x=>langs.includes(x)))score+=add(For,8,`${pro.he} speaks the language`);else score+=add(Against,-6,`${pro.he} does not speak the language`);
 score+=add(g('ambition')>=50?For:Against,(g('ambition')-50)*.2,g('ambition')>=50?`${pro.he} will do what it takes`:`${pro.he} is not that driven`);
 score+=add(Against,-(g('stabilityPreference')-50)*.45,`${pro.he} likes ${pro.his} life the way it is`);
 score+=add(Against,-((f.needs?.homeLife??30)-30)*.4,`${pro.his} family and home life are where ${pro.he} is now`);
 score+=add(Against,-(g('loyalty')-50)*.15,`${pro.he} is loyal to where ${pro.he} comes from`);
 const tr=f.trainerId?s.tables.people[f.trainerId]:null;let bond=50;if(tr){try{bond=gi(s,f.id,tr.id)?.trust??55;}catch(e){bond=55;}if(ADCountryOf(s,tr.residenceCityId)!==to)score+=add(Against,-(4+(bond-50)*.25),`${pro.he} would be leaving ${tr.lastName}`);}
 if(f.moved&&s.clock.day-f.moved.day<540)score+=add(Against,-25,`${pro.he} has only just moved`);
 score+=(PDHash(`${f.id}:move:${cityId}:${Math.floor(s.clock.day/120)}`)-.5)*16;
 For.sort((a,b)=>b.v-a.v);Against.sort((a,b)=>b.v-a.v);
 return {score,answer:score>=12?'yes':score>=-8?'later':'no',For,Against,trainer:tr,bond,keepsTrainer:!!tr&&(ADCountryOf(s,tr.residenceCityId)===to||bond>=60),city,to,pro,age};}
function ADMoveErrors(s,c){const f=s.tables.fighters[c.fighterId];if(!FMXIsOwn(s,f))return [SFError('Choose a fighter in your stable.')];if(!s.tables.cities[c.cityId])return [SFError('Choose a city.')];if(f.residenceCityId===c.cityId)return [SFError(`${f.lastName} already lives there.`)];if(f.status==='retired')return [SFError('Retired.')];const last=f.moveAsked?.day;if(last!==undefined&&s.clock.day-last<120)return [SFError(`You raised this on ${Q(last,'short')}. Leave it until ${Q(last+120,'short')}.`)];return td(s);}
function ADDoMove(ctx,f,cityId,w,backed){const s=ctx.state,day=s.clock.day,from=f.residenceCityId,city=s.tables.cities[cityId],lines=[];f.residenceCityId=cityId;f.moved={day,from,to:cityId,unsettled:(f.needs?.homeLife??30)>=50||(f.personality?.stabilityPreference??50)>=62};
 if(w.trainer&&!w.keepsTrainer){let cands=[];try{cands=TRCandidates(s,f,4).filter(x=>x.home);}catch(e){}const pick=cands[0]?.p;if(pick){try{TRSwitch(ctx,f,pick,{backed:false});lines.push(`${w.pro.He} has left ${w.trainer.lastName} and joined ${fn(s,pick.id)} in ${city.name}.`);}catch(e){}}else lines.push(`${w.pro.He} has not found a trainer there yet and is still working with ${w.trainer.lastName}.`);}
 else if(w.trainer&&ADCountryOf(s,w.trainer.residenceCityId)!==w.to)lines.push(`${w.pro.He} is keeping ${w.trainer.lastName} and will go back for camps.`);
 if(f.moved.unsettled)f.condition.confidence=Math.max(15,(f.condition.confidence??55)-4);
 const en=ADEntry(f,w.to,true);en.warmth=Math.min(100,en.warmth+6);
 try{Ye(ctx,{headline:`${f.firstName} ${f.lastName} moves to ${city.name}`,body:[`${f.firstName} ${f.lastName} has moved to ${city.name} and will be based there from now on.`],kind:'announcement',refs:{fighterIds:[f.id]},countryId:w.to});}catch(e){}
 return lines;}
function ADRegister(){
 ke('AdviseMove',{validate:ADMoveErrors,apply(ctx,c){const s=ctx.state,f=s.tables.fighters[c.fighterId],w=ADWilling(s,f,c.cityId),cid=s.player.companyId,city=w.city,asked=(f.moveAsked?.count??0)+1,p=w.pro;f.moveAsked={day:s.clock.day,cityId:c.cityId,count:asked};
  let reply,lines=[];
  if(w.answer==='yes'){lines=ADDoMove(ctx,f,c.cityId,w,true);reply='“All right. I will go.”';try{RLNote(ctx,f.id,{trust:1},`Moved to ${city.name} on your advice`);}catch(e){}}
  else if(w.answer==='later'){const need=!ADEntry(f,w.to,false)?.fights?`Let me box there first.`:(ADEntry(f,w.to,false)?.warmth??0)<35?`Give me a couple more fights there and ask me again.`:`Not now. Ask me again in a few months.`;reply=`“Maybe. ${need}”`;}
  else{reply=`“No. I am not leaving.”`;if(asked>=3){try{RLNote(ctx,f.id,{trust:-1,resentment:1},`You keep asking ${p.him} to leave home`);}catch(e){}}}
  f.moveAsked.answer=w.answer;f.moveAsked.reply=reply;f.moveAsked.lines=lines;f.moveAsked.why=(w.answer==='yes'?w.For:w.Against).slice(0,3).map(x=>x.t);ctx.created.moveAnswer=w.answer;}});
 ke('AnswerHomesick',{validate(s,c){const f=s.tables.fighters[c.fighterId];return FMXIsOwn(s,f)&&f.moved?.wantsHome&&['home','stay'].includes(c.choice)?td(s):[SFError('Nothing to answer.')];},apply(ctx,c){const s=ctx.state,f=s.tables.fighters[c.fighterId],m=f.moved,p=f.sex==='F'?{he:'she',him:'her',He:'She'}:{he:'he',him:'him',He:'He'};m.wantsHome=false;m.answered=s.clock.day;
  if(c.choice==='home'){f.residenceCityId=m.from;m.wentHome=s.clock.day;m.unsettled=false;f.condition.confidence=Math.min(95,(f.condition.confidence??50)+5);try{RLNote(ctx,f.id,{trust:3},`You let ${p.him} go home when ${p.he} asked`);}catch(e){}m.result=`${p.He} has gone home.`;}
  else{const pers=f.personality??{};let trust=50;try{trust=gi(s,f.id,s.player.companyId)?.trust??50;}catch(e){}const sticks=((pers.discipline??50)+(pers.ambition??50))/2+(trust-50)*.5>=52;if(sticks){m.unsettled=false;m.result=`${p.He} has agreed to stick it out.`;try{RLNote(ctx,f.id,{respect:1},'Stuck it out abroad when you asked');}catch(e){}}else{m.result=`${p.He} is staying because you asked, and is not happy about it.`;f.condition.confidence=Math.max(15,(f.condition.confidence??50)-5);try{RLNote(ctx,f.id,{trust:-3,resentment:3},`Wanted to go home and you would not hear of it`);}catch(e){}}}}});
}
function ADDaily(ctx){
 const s=ctx.state;if(!s.player.companyId)return;const day=s.clock.day,cid=s.player.companyId,w=s.player.adopted??(s.player.adopted={version:1});
 if(!w.seeded){w.seeded=true;for(const b of Object.values(s.tables.bouts))if(b.status==='completed')b.adLogged=true;}
 for(const e of Object.values(s.tables.events)){if(e.day>day||e.day<day-10)continue;for(const id of e.boutIds??[]){const b=s.tables.bouts[id];if(!b||b.adLogged||b.status!=='completed'||!b.result)continue;b.adLogged=true;try{ADAfterBout(ctx,b,e);}catch(err){}}}
 // Out of sight: it fades unless he lives there. And one who never settled may want to go home.
 if(day%30===0&&!FWNow.on){for(const f of Object.values(s.tables.fighters)){if(!f.abroad)continue;const lives=ADLives(s,f);for(const [k,en] of Object.entries(f.abroad)){if(k===lives||!en.warmth||day-en.last<150)continue;en.warmth=Math.max(0,+(en.warmth-1.5).toFixed(1));const row=f.popularity?.byMarket?.[`country:${k}`];if(row)row.loyalty=Math.max(0,row.loyalty-1);}}}
 for(const id of s.tables.companies[cid]?.rosterFighterIds??[]){const f=s.tables.fighters[id],m=f?.moved;if(!m)continue;
  if(m.unsettled&&!m.wantsHome&&!m.answered&&day-m.day>=60&&day-m.day<=420){const lastLoss=(f.record?.formLog??[]).at(-1),lost=f.condition?.lastBoutDay>m.day&&f.record.losses>0&&PDHash(f.id+':home:'+Math.floor(day/30))<.2&&(f.condition.confidence??50)<50;const p=f.sex==='F'?{he:'she',him:'her',his:'her',He:'She'}:{he:'he',him:'him',his:'his',He:'He'};
   if(lost||PDHash(f.id+':homesick:'+Math.floor(day/45))<.05){m.wantsHome=true;ut(s,{category:'fighter',priority:'high',title:`${f.lastName} wants to go home`,body:[`${f.firstName} ${f.lastName} has not settled in ${s.tables.cities[m.to]?.name??'the new place'}. ${p.He} misses home and wants to go back to ${s.tables.cities[m.from]?.name??'where '+p.he+' came from'}.`,`Let ${p.him} go and ${p.he} will thank you for it, and what ${p.he} has built with the crowd here will fade. Ask ${p.him} to stick it out and ${p.he} may settle, or may hold it against you.`],refs:{fighterId:f.id},actions:[{key:'home',label:'Let them go home',command:{type:'AnswerHomesick',payload:{fighterId:f.id,choice:'home'}}},{key:'stay',label:'Ask them to stick it out',command:{type:'AnswerHomesick',payload:{fighterId:f.id,choice:'stay'}}}]});}}
  if(m.unsettled&&day-m.day>420)m.unsettled=false;}
}
// For the wizard: what a place already means to a fighter who is not from there.
function ADPlaceLine(s,f,cityId){const host=ADCountryOf(s,cityId);if(!f||!ADForeign(s,f,host))return null;const en=ADEntry(f,host,false);if(!en?.fights)return `${f.lastName} has never boxed in ${ADName(s,host)}. Each fight there makes ${f.sex==='F'?'her':'him'} better known, and a run of them counts for most.`;return `${f.lastName} has boxed ${en.fights} time${en.fights===1?'':'s'} in ${ADName(s,host)}${en.streak>=2?`, ${en.streak} in a row`:''}: ${ADWord(en.warmth)} there.`;}
// ---- UI ----
function ADCard({fighterId}){const s=Se(),store=Te(),[city,setCity]=z('');const f=s?.tables.fighters[fighterId];if(!s||!f||f.status==='retired')return null;
 const own=f.promoterCompanyId===s.player.companyId,entries=Object.entries(f.abroad??{}).filter(([k,en])=>en.fights>0||en.warmth>0).sort((a,b)=>b[1].warmth-a[1].warmth),lives=ADLives(s,f),home=ADHome(s,f),abroadResident=lives&&lives!==home;
 if(!own&&!entries.length&&!abroadResident)return null;const co=s.tables.companies[s.player.companyId],pro=f.sex==='F'?{he:'she',him:'her',his:'her',He:'She'}:{he:'he',him:'him',his:'his',He:'He'};
 const big=k=>Object.values(s.tables.cities).filter(c=>c.countryId===k).sort((a,b)=>(b.populationK??0)-(a.populationK??0))[0],opts=[];const seen=new Set([f.residenceCityId]);
 const push=(c,why)=>{if(c&&!seen.has(c.id)){seen.add(c.id);opts.push({value:c.id,label:`${c.name}, ${ADName(s,c.countryId)}${why?' · '+why:''}`});}};
 if(own){push(s.tables.cities[co?.homeCityId],'your home city');for(const [k,en] of entries){push(s.tables.cities[en.city],`${en.fights} fight${en.fights===1?'':'s'} there`);push(big(k),'');}push(s.tables.cities[f.hometownCityId],'home');}
 const asked=f.moveAsked,errs=own&&city?ADMoveErrors(s,{fighterId,cityId:city}):[],cool=own&&asked&&s.clock.day-asked.day<120;
 return l('section',{class:'card ad-card','data-testid':'adopted-card',children:[l('span',{class:'ci-kicker',children:'WHERE '+pro.he.toUpperCase()+' IS KNOWN'}),
  l('p',{class:'small',children:[`From ${ADName(s,home)}, lives in ${s.tables.cities[f.residenceCityId]?.name??'—'}${abroadResident?', '+ADName(s,lives):''}.`,f.moved?.wentHome?` Went home from ${s.tables.cities[f.moved.to]?.name??'abroad'}.`:f.moved?` Moved there on ${Q(f.moved.day,'short')}${f.moved.unsettled?' and has not fully settled':''}.`:'']}),
  entries.length?l('div',{class:'ad-rows',children:entries.map(([k,en])=>l('div',{class:'ad-row','data-country':k,children:[l('div',{class:'ad-top',children:[l('strong',{children:ADName(s,k)}),l('span',{children:ADWord(en.warmth)})]}),l('div',{class:'rs-bar '+(en.warmth>=45?'good':en.warmth>=22?'mid':'bad'),role:'img','aria-label':`${ADName(s,k)}: ${ADWord(en.warmth)}`,children:l('i',{style:{width:Math.max(3,Math.round(en.warmth))+'%'}})}),l('small',{class:'muted',children:`${en.fights} fight${en.fights===1?'':'s'} there, ${en.wins} won${en.streak>=2?` · ${en.streak} in a row`:en.streak===0&&en.fights?' · the run is broken':''}${k===lives?' · lives there':''}${s.clock.day-en.last>150&&k!==lives?' · fading':''}`})]},k))}):l('p',{class:'muted small',children:`${pro.He} has not boxed outside ${pro.his} own country since you began. Put ${pro.him} on shows somewhere else, keep ${pro.him} going back, and the crowd there will come to know ${pro.him}.`}),
  l('p',{class:'muted small',children:'A bigger crowd, television, topping the bill, winning well and a good fight all count. A run in one country counts for more than the same fights spread around. Living there counts for most.'}),
  own&&opts.length>0&&l('div',{class:'ad-move',children:[l(Oe,{label:`Advise ${f.firstName} to move`,testid:'ad-city',value:city,onChange:setCity,options:[{value:'',label:'Choose where'},...opts]}),l('button',{class:'btn btn-sm',disabled:!city||!!errs.length||store.busy.value,'data-testid':'ad-advise',onClick:()=>store.execute({type:'AdviseMove',fighterId,cityId:city},{silent:true}),children:'Put it to '+pro.him})]}),
  own&&cool&&asked.reply&&l('div',{class:'ad-answer','data-testid':'ad-answer','data-answer':asked.answer,children:[l('blockquote',{children:asked.reply}),asked.why?.length>0&&l('p',{class:'small muted',children:(asked.answer==='yes'?'Why: ':'What is in the way: ')+asked.why.join('; ')+'.'}),...(asked.lines??[]).map((x,i)=>l('p',{class:'small',children:x},i)),asked.answer!=='yes'&&l('p',{class:'small muted',children:`You can raise it again after ${Q(asked.day+120,'short')}.`})]}),
  own&&f.moved?.result&&l('p',{class:'small',children:f.moved.result})]});}
