// THE PROMOTER — the class of the year, and the making of a fighter.
//
// Two gaps. In a real-roster world every invented fighter in a division that has real names is capped below world
// class, so nobody you find yourself can ever be more than a domestic champion. And everywhere, a fighter's ceiling is
// fixed the day he is created: good or bad handling changes how fast he gets there, never how far he can go.
//
// The class. Every career opens with a crop of young invented professionals in every division, in every roster mode:
// eight to ten at the men's weights, fewer where a division is thin. Each crop runs the whole range. One could go all
// the way. One or two are world class. A couple could win a title at home. A couple will make a living. The rest will
// never get past six-rounders. They are not capped, they are unsigned, and nothing on the surface tells them apart:
// where each is today and what his record says have almost nothing to do with where he could end up. A smaller class
// turns professional every year after that.
//
// The making. For those fighters, and for any young fighter you promote, the ceiling moves. Four times a year the game
// looks at who trains him and whether the trainer suits him, the gym, how often he boxes, whether his fights are
// teaching him anything or he is being fed or thrown in, how he lives, whether anybody is promoting him at all, his
// camps, and whether he has been badly hurt. A fighter handled well ends up better than he was ever meant to be. One
// left idle, badly trained, protected for ever or ruined early ends up well short. The swing is big enough to turn a
// domestic-level talent into a world-class fighter, or a world beater into a nearly man.
const INTiers={
 great:{ceil:[90,97],dev:[74,94],learn:[70,92],loss:.03},
 world:{ceil:[82,89],dev:[60,86],learn:[58,85],loss:.04},
 champion:{ceil:[73,81],dev:[45,78],learn:[45,75],loss:.07},
 pro:{ceil:[62,72],dev:[35,70],learn:[35,70],loss:.12},
 limited:{ceil:[45,61],dev:[25,65],learn:[25,65],loss:.22}};
const INMax=12,INMin=-14;
function INData(s){return s.player.intake;}
function INWrite(s){return s.player.intake??(s.player.intake={version:1});}
function INAge(s,f){return Bt(f.dob,s.clock.day);}
function INYear(day){return zt(day);}
// The mix for a class of n. Thin divisions still get somebody worth finding.
function INPlan(n,rng){
 if(n>=8){const out=['great','world','champion','champion','pro','pro','limited','limited'];if(n>=9)out.push('limited');if(n>=10)out.push('world');return out;}
 if(n>=4)return [rng.chance(.5)?'great':'world','champion','pro','limited',...Array(n-4).fill('pro')];
 if(n===3)return [rng.chance(.35)?'great':rng.chance(.5)?'world':'champion','pro','limited'];
 return [rng.weighted(['great','world','champion','pro'],[12,20,34,34]),'limited'].slice(0,n);}
function INRandomTier(rng){return rng.weighted(['great','world','champion','pro','limited'],[6,12,24,30,28]);}
function INDivisions(s){const year=INYear(s.clock.day),women=!!(s.era?.womensBoxing&&s.meta.setup.includeWomen);return Object.values(s.tables.divisions).filter(d=>d.activeFromYear<=year&&(d.activeToYear===undefined||d.activeToYear>=year)&&(d.sex==='M'||women)).sort((a,b)=>a.id<b.id?-1:1);}
function INCountries(s){const map=new Map();for(const c of Object.values(s.tables.countries))map.set(c.id,{country:c,cityIds:[],active:0});for(const c of Object.values(s.tables.cities))map.get(c.countryId)?.cityIds.push(c.id);return map;}
// One new professional, made by the engine's own entrant code and then given his place in the class.
function INMake(ctx,rng,div,entry,tierId,year){
 const s=ctx.state,day=s.clock.day;let f=null;for(let i=0;i<4&&!f;i++){try{f=zB(ctx,rng,entry.country,entry.cityIds,div.sex,[div]);}catch(e){f=null;}}if(!f)return null;
 const t=INTiers[tierId],rr=(a)=>Math.round(a[0]+rng.float()*(a[1]-a[0])),elite=!!f.amateur?.elite,age=elite?rng.int(21,24):Math.round(rng.triangular(18,24,20));
 f.dob=day-Math.round(age*365.25)-rng.int(0,330);
 f.potential.ceiling=rr(t.ceil);f.potential.developmentRate=rr(t.dev);f.hidden.learning=rr(t.learn);if(tierId==='great')f.potential.peakAgeFrom=Math.min(f.potential.peakAgeFrom,rng.int(24,26));f.potential.peakAgeTo=Math.max(f.potential.peakAgeTo,f.potential.peakAgeFrom+4);
 // Where he is today says very little about where he could get to.
 const start=Math.max(24,Math.min(f.potential.ceiling-8,30+rng.float()*14+(f.potential.ceiling-70)*.12+(elite?7:0)+rng.gaussian(0,3)));try{Zm(f,Math.round(start*10)/10);}catch(e){}
 // Most have had a few fights. At this level almost everybody wins.
 const fights=rng.weighted([0,1,2,3,4,5,6,8],[18,10,14,16,14,12,10,6]);
 if(fights>0){let losses=0,draws=0;for(let i=0;i<fights;i++){if(rng.chance(t.loss))losses++;else if(rng.chance(.04))draws++;}const wins=fights-losses-draws,kos=Math.min(wins,Math.round(wins*Math.max(.15,Math.min(.85,(f.attributes.power-20)/70+rng.gaussian(0,.12))))),lko=losses&&rng.chance(.3)?1:0;
  const rec={wins,losses,draws,noContests:0,winsByStoppage:kos,lossesByStoppage:lko};f.record={...rec,preStartSummary:{...rec,note:'Generated pre-start totals; bout-by-bout detail unavailable.',detailAvailable:false},boutIds:[]};
  f.debutDay=day-fights*rng.int(45,85)-rng.int(20,70);f.condition.lastBoutDay=day-rng.int(18,110);
  const pm=f.popularity?.byMarket;if(pm)for(const k of Object.keys(pm)){if(k.startsWith('city'))pm[k].recognition=Math.min(60,pm[k].recognition+wins*2);else if(k.startsWith('country'))pm[k].recognition=Math.min(30,pm[k].recognition+Math.round(wins*.6));}}
 f.provenance={origin:'generated',note:`Class of ${year}`};f.intake={year,tier:tierId,day};f.making={base:f.potential.ceiling,bonus:0,last:day+rng.int(0,90),bouts:INHistory(f,day),log:[]};
 const city=s.tables.cities[f.hometownCityId];f.bio=[`One of the class of ${year}: turned professional${fights?'':' this season'} out of ${city?.name??'his home town'}${f.amateur?` after ${f.amateur.bouts} amateur bouts`:''}${elite?' with an elite amateur pedigree':''}.`];
 try{f.situation=x0(s,f.id);}catch(e){}
 return f;}
// A whole class: `full` at the start of a career, a smaller one each year after.
function INClass(ctx,full){
 const s=ctx.state,day=s.clock.day,year=INYear(day),w=INWrite(s),countries=INCountries(s),home=s.tables.companies[s.player.companyId]?.countryId,made=[];
 const actives=Object.values(s.tables.fighters).filter(f=>f.status==='active'||f.status==='injured');
 for(const div of INDivisions(s)){
  const rng=nt(s.meta.seed,`class:${year}:${div.id}`),here=actives.filter(f=>f.condition?.weight?.campaignDivisionId===div.id),thin=here.length<40;
  const n=full?(thin?(here.length<8?2:here.length<16?3:4):8+rng.int(0,2)):(thin?(rng.chance(.5)?1:0):2+rng.int(0,1));if(!n)continue;
  const tiers=full?INPlan(n,rng):Array.from({length:n},()=>INRandomTier(rng));for(let i=tiers.length-1;i>0;i--){const j=rng.int(0,i);[tiers[i],tiers[j]]=[tiers[j],tiers[i]];}
  // Where they come from: where the division's fighters come from, with a couple from your own country.
  const count=new Map();for(const f of here){const k=f.nationalityCountryIds?.[0];if(k)count.set(k,(count.get(k)??0)+1);}
  const pool=[...countries.values()].filter(x=>x.cityIds.length&&(count.get(x.country.id)??0)>0);if(!pool.length)for(const x of countries.values())if(x.cityIds.length&&x.country.id===home)pool.push(x);if(!pool.length)continue;
  const weights=pool.map(x=>1+(count.get(x.country.id)??0)),homeEntry=countries.get(home),homeN=homeEntry?.cityIds.length?(full?(thin?1:2):(rng.chance(.3)?1:0)):0;
  for(let i=0;i<tiers.length;i++){const entry=i<homeN?homeEntry:rng.weighted(pool,weights),f=INMake(ctx,rng,div,entry,tiers[i],year);if(f)made.push(f);}
 }
 w.lastClassDay=day;w.classes=(w.classes??0)+1;return made;}
function INList(s,divisionId,year){return Object.values(s.tables.fighters).filter(f=>f.intake&&f.status!=='retired'&&(!divisionId||f.condition?.weight?.campaignDivisionId===divisionId)&&(!year||f.intake.year===year)).sort((a,b)=>(b.intake.year-a.intake.year)||(b.record.wins-a.record.wins)||(a.id<b.id?-1:1));}
function INBrief(ctx,made,full){const s=ctx.state,year=INYear(s.clock.day),home=s.tables.companies[s.player.companyId]?.countryId,mine=made.filter(f=>f.nationalityCountryIds?.[0]===home).sort((a,b)=>b.record.wins-a.record.wins),divs=new Set(made.map(f=>f.condition.weight.campaignDivisionId)).size;if(!made.length)return;
 const line=f=>`${f.firstName} ${f.lastName}, ${INAge(s,f)}, ${f.record.wins}-${f.record.losses}${f.record.draws?'-'+f.record.draws:''}, ${s.tables.divisions[f.condition.weight.campaignDivisionId]?.name.toLowerCase()??''}, ${s.tables.cities[f.hometownCityId]?.name??''}.`;
 ut(s,{category:'staff',priority:'normal',title:`The class of ${year}: ${made.length} young professionals`,body:[full?`${made.length} young fighters across ${divs} divisions are starting out, and none of them has a promoter. Somewhere among them is a future world champion at most weights. There are also plenty who will never get past six-rounders.`:`${made.length} more young fighters have turned professional this year.`,'Nobody can tell you which is which. At this level almost everyone is unbeaten, and where a fighter is today says little about where he could get to. Your scouts’ view of potential is the best you will get, and it is a range.',...(mine.length?['From your own country:',...mine.slice(0,10).map(line)]:[]),'How good each becomes is not settled. Who trains him, how often he boxes, whether his fights teach him anything and how he lives will take him past what he was meant to be, or leave him short of it.'],actions:[{key:'open',label:'Open the tables',route:'/rankings'},{key:'recruit',label:'Recruitment',route:'/recruit'}]});}
// ---- rivals ----
// Other promoters have scouts too, and their scouts are no better than yours: they see a fighter's promise through fog.
// Week by week they sign from the class on what they think they see. Most of the real talents go inside a year, some
// are missed by everybody, and plenty of ordinary fighters get contracts on a good record and a hunch.
function INSeen(f){return f.potential.ceiling+(PDHash(f.id+':seen')*2-1)*14+Math.min(8,f.record.wins)*.8-f.record.losses*4;}
function INRivals(ctx){
 const s=ctx.state,day=s.clock.day,cid=s.player.companyId,week=Math.floor(day/7),home=s.tables.companies[cid]?.countryId;
 const firms=Object.values(s.tables.companies).filter(c=>c.id!==cid&&!c.isPlayer&&c.status==='active');if(!firms.length)return 0;
 const talking=new Set();for(const n of Object.values(s.tables.negotiations??{})){if(n.subject?.kind==='promotional'&&n.initiatorCompanyId===cid&&!['agreed','rejected','withdrawn','expired','cancelled','closed'].includes(n.status))talking.add(n.subject.fighterId);}
 let signed=0,told=0;
 for(const f of Object.values(s.tables.fighters)){
  if(!f.intake||f.status!=='active'||f.promoterCompanyId||talking.has(f.id)||INAge(s,f)>25)continue;try{if(Ft(s,f.id))continue;}catch(e){continue;}
  const seen=INSeen(f),p=Math.max(.002,Math.min(.028,.002+Math.max(0,seen-58)*.0006));if(PDHash(`${f.id}:sign:${week}`)>=p)continue;
  const fc=s.tables.cities[f.residenceCityId]?.countryId??f.nationalityCountryIds?.[0],region=s.tables.countries[fc]?.region,cur=f.economy.monthlyLivingCost.currency,living=f.economy.monthlyLivingCost.amount,bonus=seen>=85?living*3:seen>=72?living:0;
  const score=c=>(c.countryId===fc?30:s.tables.countries[c.countryId]?.region===region?10:0)+PDHash(c.id+':in:'+f.id)*30+(seen>=85?APStanding(s,c)*.4:-Math.abs(APStanding(s,c)-40)*.2);
  const able=firms.filter(c=>{try{return at(s,c.id)>=pe(s,c.id,{amount:bonus+living,currency:cur});}catch(e){return true;}}).sort((a,b)=>score(b)-score(a)||(a.id<b.id?-1:1)),co=able[0];if(!co)continue;
  try{cK(ctx,co,f,{durationDays:(seen>=80?3:2)*365,minBoutsPerYear:seen>=80?4:3,minPurse:{amount:Math.round(living*.8/10)*10,currency:cur},signingBonus:{amount:Math.round(bonus/10)*10,currency:cur},exclusive:true});}catch(e){continue;}
  signed++;f.intake.signedDay=day;
  if(fc===home&&told<2){told++;try{Ye(ctx,{headline:`${co.shortName??co.name} sign ${f.firstName} ${f.lastName}`,body:[`${f.firstName} ${f.lastName}, ${INAge(s,f)} and ${f.record.wins}-${f.record.losses}, one of the class of ${f.intake.year}, has signed with ${co.name}. ${seen>=85?'They think they have found one.':'A record like that gets a contract from somebody.'}`],kind:'announcement',refs:{fighterIds:[f.id],companyIds:[co.id]},countryId:fc});}catch(e){}}
 }
 return signed;}
// ---- the making ----
function INPro(f){const w=f?.sex==='F';return {he:w?'she':'he',his:w?'her':'his',him:w?'her':'him',He:w?'She':'He',His:w?'Her':'His'};}
// Fights from before the making began: they count as having been busy, and teach nothing either way.
function INHistory(f,day){const out=[],last=f.condition?.lastBoutDay,n=f.record.wins+f.record.losses+f.record.draws;if(last===undefined||!n)return out;for(let i=0;i<Math.min(n,4);i++){const d=last-i*75;if(day-d<=365)out.unshift({day:d,kind:'early',ko:false});}return out;}
function INReal(f){return !!(f.realKey||f.archiveBoxer);}
function INEnsure(s,f){if(f.making||INReal(f)||f.status!=='active')return f.making;const age=INAge(s,f),n=f.record.wins+f.record.losses+f.record.draws;if(age>24||n>15)return null;f.making={base:f.potential.ceiling,bonus:0,last:s.clock.day+Math.floor(PDHash(f.id+':mk')*90),bouts:INHistory(f,s.clock.day),log:[],adopted:true};return f.making;}
// What a fight taught him.
function INAfterBout(s,f,o,b){const m=f.making;if(!m||m.done)return;const out=b.result?.outcome;if(out!=='A'&&out!=='B'&&out!=='draw'&&out!=='DRAW')return;const side=b.fighterAId===f.id?'A':'B',won=out===side,lost=(out==='A'||out==='B')&&!won,gap=Re(o)-Re(f),stop=/^(KO|TKO|RTD)/.test(String(b.result.method));
 const kind=won?(gap>=-3?'step':gap>=-9?'test':'soft'):lost?(gap>=6?'rushed':'beaten'):'test';m.bouts.push({day:s.clock.day,kind,ko:lost&&stop});if(m.bouts.length>10)m.bouts.shift();}
function INFactors(s,f){
 const m=f.making,day=s.clock.day,cid=s.player.companyId,tr=f.trainerId?s.tables.people[f.trainerId]:null,cl=(v,a,b)=>Math.max(a,Math.min(b,v));
 const tq=tr&&tr.status==='active'?Xr(tr):null,fit=tr?.trainer?cB(tr.trainer.preferredMethod,f):1,load=tr?.trainer?tr.clientFighterIds.length/Math.max(1,tr.trainer.capacity):1;
 const T=tq===null?-1.2:cl((tq-55)/28,-1,1.2)+(fit-1)*2-(load>1?Math.min(.6,load-1):0);
 const gym=f.gymId?s.tables.gyms[f.gymId]:null,G=gym?cl(((gym.facilities+gym.sparringNetwork)/2-50)/40,-1,1):-.5;
 const recent=(m.bouts??[]).filter(x=>day-x.day<=365),n12=recent.length,A=n12===0?-1:n12===1?-.4:n12===2?0:n12<=5?.6:.3;
 const cnt=k=>recent.filter(x=>x.kind===k).length,O=cl(cnt('step')*.5+cnt('test')*.2-Math.max(0,cnt('soft')-1)*.3-cnt('rushed')*.6-recent.filter(x=>x.ko).length*.4,-1.2,1.2);
 const D=cl(((f.personality?.discipline??50)-50)/50*.7+(tr?.trainer?((tr.trainer.motivation??50)-50)/50*.3:-.2),-1,1);
 let P=f.promoterCompanyId?0:-.6;if(f.promoterCompanyId===cid){try{const rel=gi(s,f.id,cid);P=cl(((rel?.trust??50)-50)/50*.5-Math.min(.5,Qn(f,cid).length*.25),-1,1);}catch(e){}}
 let C=0;const camps=Object.values(s.tables.camps??{}).filter(c=>c.fighterId===f.id&&c.status!=='planned'&&c.endDay>day-365&&c.endDay<=day+1).slice(-2);if(camps.length)C=cl((camps.reduce((a,c)=>a+(c.quality??40),0)/camps.length-42)/35,-1,1);
 const K=f.ko?.state&&['gunshy','chin','heart','reckless'].includes(f.ko.state)&&!f.ko.faded?-1:0;
 const raw=.3*T+.1*G+.22*A+.3*O+.18*D+.12*P+.08*C+.2*K;
 return {T,G,A,O,D,P,C,K,raw,n12,soft:cnt('soft'),step:cnt('step'),rushed:cnt('rushed'),trainer:tr,tq,fit,load};}
function INReview(ctx,f){
 const s=ctx.state,m=f.making,day=s.clock.day;if(!m||m.done)return null;const age=INAge(s,f);if(f.status==='retired'||age>=27){m.done=true;return null;}
 // Something else moved his ceiling (a real talent confirmed, a pretender found out): keep the handling, move the base.
 const expect=Math.round(m.base+m.bonus);if(Math.abs(f.potential.ceiling-expect)>=1.5)m.base=f.potential.ceiling-m.bonus;
 const x=INFactors(s,f),scale=age<=23?1:age<=25?.6:.3,noise=(PDHash(`${f.id}:mk:${day}`)-.5)*.3,delta=(x.raw+noise)*1.5*scale,was=m.bonus;
 m.bonus=Math.max(INMin,Math.min(INMax,m.bonus+delta));m.last=day;m.read={T:+x.T.toFixed(2),G:+x.G.toFixed(2),A:+x.A.toFixed(2),O:+x.O.toFixed(2),D:+x.D.toFixed(2),P:+x.P.toFixed(2),C:+x.C.toFixed(2),K:x.K,raw:+x.raw.toFixed(2),day};
 m.log.push(+(m.bonus-was).toFixed(2));if(m.log.length>8)m.log.shift();
 f.potential.ceiling=Math.max(30,Math.min(99,Math.round(m.base+m.bonus)));
 // You hear about it when your own fighter is clearly going one way or the other.
 if(f.promoterCompanyId===s.player.companyId){const p=INPro(f),why=INWhy(s,f,x,p);
  if(m.bonus>=4&&!m.toldUp){m.toldUp=day;ut(s,{category:'fighter',priority:'normal',title:`${f.lastName} is turning into more than anyone expected`,body:[`The people who see ${f.firstName} ${f.lastName} in the gym every day say ${p.he} is getting more out of ${p.him}self than the early reports ever suggested.`,...why.up.slice(0,3),'Keep doing what you are doing.'],refs:{fighterId:f.id},actions:[{key:'open',label:'Open the fighter',route:`/fighter/${f.id}`}]});}
  if(m.bonus<=-4&&!m.toldDown){m.toldDown=day;ut(s,{category:'fighter',priority:'high',title:`${f.lastName} is not kicking on`,body:[`${f.firstName} ${f.lastName} is not developing the way ${p.he} should. If nothing changes, ${p.he} will end up short of what ${p.he} could have been.`,...why.down.slice(0,3),'Each of those is something you can change.'],refs:{fighterId:f.id},actions:[{key:'open',label:'Open the fighter',route:`/fighter/${f.id}`}]});}}
 return {delta:m.bonus-was,bonus:m.bonus,x};}
// The reasons, in a promoter's words.
function INWhy(s,f,x,p){const up=[],down=[],tn=x.trainer?fn(s,x.trainer.id):null,own=f.promoterCompanyId===s.player.companyId;
 if(x.tq===null)down.push(`${p.He} has no trainer.`);else if(x.T>=.45)up.push(`${tn} is a good teacher${x.fit>1?' and the way '+(x.trainer.sex==='F'?'she':'he')+' works suits '+p.him:''}.`);else if(x.T<=-.35)down.push(x.load>1.05?`${tn} has too many fighters to give ${p.him} proper time.`:x.fit<1?`${tn}’s way of working does not suit ${p.him}.`:`${tn} is not good enough to bring ${p.him} on.`);
 if(x.A>=.5)up.push(`${p.He} is boxing regularly.`);else if(x.A<=-.9)down.push(`${p.He} has not boxed in a year.`);else if(x.A<0)down.push(`${p.He} has boxed once in a year. ${p.He} is going stale.`);
 if(x.rushed>0)down.push(`${p.He} was put in too deep and took a beating for it.`);else if(x.step>0&&x.O>0)up.push(`${p.He} has been asked real questions and answered them.`);else if(x.soft>=3)down.push(`${p.He} is being fed opponents who teach ${p.him} nothing.`);
 if(x.D>=.4)up.push(`${p.He} lives the life.`);else if(x.D<=-.35)down.push(`${p.He} cuts corners away from the gym${x.trainer&&(x.trainer.trainer?.motivation??50)<50?', and '+(x.trainer.lastName)+' cannot get through to '+p.him:''}.`);
 if(!f.promoterCompanyId)down.push(`Nobody is promoting ${p.him}.`);else if(own&&x.P>=.25)up.push(`${p.He} trusts you.`);else if(own&&x.P<=-.25)down.push(`${p.He} is unsettled with you.`);
 if(x.C>=.4)up.push(`${p.His} camps have been good.`);else if(x.C<=-.4)down.push(`${p.His} camps have been poor.`);
 if(x.G>=.5)up.push(`${p.He} is in a proper gym.`);else if(x.G<=-.5)down.push(`${p.His} gym is not up to much.`);
 if(x.K<0)down.push(`${p.He} has not been the same since ${p.he} was stopped.`);
 return {up,down};}
function INDaily(ctx){
 const s=ctx.state;if(!s.player.companyId)return;const w=INWrite(s),day=s.clock.day,cid=s.player.companyId;
 if(!w.seeded){w.seeded=true;w.startDay=day;let made=[];try{made=INClass(ctx,true);}catch(e){w.error=String(e).slice(0,200);}w.firstClass=made.length;try{INBrief(ctx,made,true);}catch(e){}for(const b of Object.values(s.tables.bouts))if(b.status==='completed')b.inLogged=true;}
 else if(day-(w.lastClassDay??day)>=365){let made=[];try{made=INClass(ctx,false);}catch(e){}try{INBrief(ctx,made,false);}catch(e){}}
 for(const b of KORecentBouts(s)){if(b.inLogged||b.status!=='completed'||!b.result)continue;b.inLogged=true;const A=s.tables.fighters[b.fighterAId],B=s.tables.fighters[b.fighterBId];if(!A||!B)continue;
  for(const [f,o] of [[A,B],[B,A]]){if(f.promoterCompanyId===cid)INEnsure(s,f);if(f.making){try{INAfterBout(s,f,o,b);}catch(e){}}}}
 if(FWNow.on)return;
 if(day%7===3&&day-(w.startDay??day)>=14){try{INRivals(ctx);}catch(e){}}
 // A share of the fighters each day, so nobody waits more than a quarter.
 if(day%7===0){for(const id of s.tables.companies[cid]?.rosterFighterIds??[]){const f=s.tables.fighters[id];if(f)INEnsure(s,f);}}
 for(const f of Object.values(s.tables.fighters)){const m=f.making;if(!m||m.done||f.status==='retired'||day-m.last<91)continue;try{INReview(ctx,f);}catch(e){m.last=day;}}
}
// ---- UI ----
function INTag({fighterId}){const s=Se();const f=s?.tables.fighters[fighterId];if(!f?.intake)return null;return l('span',{class:'lg-tag',title:`Turned professional in the class of ${f.intake.year}. How good any of them becomes is not settled.`,children:'’'+String(f.intake.year).slice(2)});}
function INPanel({divisionId}){const s=Se();if(!s)return null;const list=INList(s,divisionId).filter(f=>f.status==='active'&&INAge(s,f)<=25).slice(0,12);if(!list.length)return null;
 return l('section',{class:'card lg-card','data-testid':'intake-panel',children:[l('h3',{children:'The young ones coming through'}),l('ul',{class:'lg-list',children:list.map(f=>{const co=f.promoterCompanyId?s.tables.companies[f.promoterCompanyId]:null;return l('li',{class:'pd-row',children:[l('div',{class:'pd-row-top',children:[l('a',{href:J('/fighter/'+f.id),children:oe(s,f.id)}),l(INTag,{fighterId:f.id})]}),l('div',{class:'muted small',children:`${INAge(s,f)} · ${f.record.wins}-${f.record.losses}${f.record.draws?'-'+f.record.draws:''} · ${s.tables.countries[f.nationalityCountryIds?.[0]]?.name??''} · ${co?(co.id===s.player.companyId?'yours':(co.shortName??co.name)):'unsigned'}`})]},f.id);})}),l('p',{class:'muted small',style:{marginTop:'.5rem'},children:'One of every class could go all the way and some will never get past six-rounders. Records at this level do not tell you which.'})]});}
function INCard({fighterId}){const s=Se();const f=s?.tables.fighters[fighterId];if(!s||!f||!f.making||f.status==='retired')return null;const m=f.making,own=f.promoterCompanyId===s.player.companyId,p=INPro(f);
 const x=INFactors(s,f),why=INWhy(s,f,x,p),age=INAge(s,f),b=m.bonus,trend=(m.log??[]).slice(-2).reduce((a,v)=>a+v,0);
 const verdict=m.done?`${p.He} is the fighter ${p.he} is going to be. The making of ${p.him} is done.`:b>=6?`Turning into far more than anyone expected.`:b>=2.5?`Getting more out of ${p.him}self than the early reports suggested.`:b>-2.5?`Developing about as expected.`:b>-6?`Not kicking on the way ${p.he} should.`:`Wasting what ${p.he} was given.`;
 const going=m.done?'':trend>=.6?' And still improving on it.':trend<=-.6?' And it is getting worse.':x.raw>=.2?' The way things are now will take '+p.him+' further.':x.raw<=-.2?' The way things are now will hold '+p.him+' back.':'';
 return l('section',{class:'card in-card','data-testid':'making-card','data-bonus':b.toFixed(1),children:[l('span',{class:'ci-kicker',children:f.intake?`THE MAKING OF A FIGHTER · CLASS OF ${f.intake.year}`:'THE MAKING OF A FIGHTER'}),
  own?l('p',{children:[l('strong',{children:verdict}),going]}):l('p',{children:[l('strong',{children:f.promoterCompanyId?`${age}, and still being made.`:`${age}, unsigned, and still being made.`}),' How far a young fighter goes is not fixed. This is what is shaping '+p.him+' from the outside.'] }),
  (why.up.length||why.down.length)?l('ul',{class:'in-lines',children:[...why.up.map((t,i)=>l('li',{class:'up',children:['▲ ',t]},'u'+i)),...why.down.map((t,i)=>l('li',{class:'down',children:['▼ ',t]},'d'+i))]}):l('p',{class:'muted small',children:'Nothing is pushing '+p.him+' on or holding '+p.him+' back just now.'}),
  l('p',{class:'muted small',children:m.done?'Looked at for the last time when '+p.he+' turned 27.':age>=24?`${p.He} is ${age}. What can still change gets smaller every year.`:`Looked at four times a year until ${p.he} is 27. The early years count most.`})]});}
