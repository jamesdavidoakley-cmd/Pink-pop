// Belts (0.2.2). The engine has a full title structure: a national commission in about thirty countries, five
// continental bodies (European, Commonwealth, Pan-American, Asia-Pacific, African) and the world bodies, each with
// rankings, mandatories and sanctioning. Rival promoters fight for all of them. What it lacked:
//  - Any way for you to put a title on the line. No screen passed a title to a fight you made.
//  - The ladder itself. Nothing showed a fighter's route from national to continental to world level, or said what the
//    next rung was and whether he was ranked for it.
//  - What a belt means. Winning a national or continental title did nothing in particular for a fighter's name, and the
//    British title carried none of its tradition: win three title fights and the Lonsdale Belt is yours to keep.
//  - Moving on. A world champion kept his national title for ever. Fighters now give up the lower belt when they have
//    won the higher one, sooner or later according to character, and you are asked about your own.
//  - What the fighter wants. Some want the national title before anything else; some want the belt outright; some
//    have outgrown domestic level and say so.
const BTRung={domestic:1,regional:2,world:3};
const BTRungName={domestic:'National',regional:'Continental',world:'World'};
const BTLonsdale='gb_bbbc';
function BTLevel(body){return body.kind==='commission'?'domestic':body.kind;}
const BTIndex=new WeakMap();
function BTTitle(s,body,divId){const T=s.tables.titles,n=s.seq?.ids?.t??0,k=body.id+'|'+divId;let c=BTIndex.get(T);if(!c||c.n!==n||c.d!==s.clock.day)BTIndex.set(T,c={n,d:s.clock.day,m:new Map()});if(!c.m.has(k))c.m.set(k,BTFindTitle(s,body,divId)??null);return c.m.get(k)??undefined;}
function BTFindTitle(s,body,divId){return s.tables.titles[`t_${body.id}_${divId}`]??Object.values(s.tables.titles).find(t=>t.bodyId===body.id&&t.divisionId===divId&&t.level!=='interim');}
function BTName(s,t){const body=s.tables.bodies[t.bodyId],div=s.tables.divisions[t.divisionId]?.name?.toLowerCase()??'';return body?.id===BTLonsdale?`British ${div} title`:`${t.name} title`;}
function BTActive(s,body,divId){if(!body||body.kind==='media_ranking'||!BTRung[BTLevel(body)]||!body.divisionIds?.includes(divId))return false;try{return !!Wm(s,body);}catch(e){return true;}}
function BTMember(s,f,body){const m=body.memberCountryIds??(body.countryId?[body.countryId]:null);if(!m||BTLevel(body)==='world')return true;const res=s.tables.cities[f.residenceCityId]?.countryId;return m.includes(f.nationalityCountryIds?.[0])||(!!res&&m.includes(res));}
function BTRank(s,body,divId,fid){try{return Ky(s,body.id,divId,fid);}catch(e){return undefined;}}
function BTBooked(s,titleId){return Object.values(s.tables.bouts).some(b=>!['completed','cancelled','no_contest'].includes(b.status)&&b.titleIds?.includes(titleId));}
function BTPro(f){const F=f.sex==='F';return {he:F?'she':'he',him:F?'her':'him',his:F?'her':'his',hers:F?'hers':'his',He:F?'She':'He'};}
// ---- What could be at stake when two fighters meet ----
function BTStakes(s,aId,bId,divId,day){
 const A=s.tables.fighters[aId],B=s.tables.fighters[bId],out=[];if(!A||!B||!divId)return out;const when=day??s.clock.day;
 for(const body of Object.values(s.tables.bodies)){if(!BTActive(s,body,divId))continue;const t=BTTitle(s,body,divId);if(!t)continue;const level=BTLevel(body);let rules={challengerDepth:10,vacantTitleContenderDepth:10};try{rules=pa(body);}catch(e){}const holder=t.holderFighterId;
  if(holder&&holder!==aId&&holder!==bId)continue;
  if(!holder){if(!BTMember(s,A,body)||!BTMember(s,B,body))continue;const ra=BTRank(s,body,divId,aId),rb=BTRank(s,body,divId,bId);if(ra===undefined&&rb===undefined)continue;
   const good=(id,r)=>[t.mandatoryChallengerId,t.vacantContenderId].includes(id)||(r!==undefined&&r>0&&r<=rules.vacantTitleContenderDepth)||(()=>{try{return Wy(s,id,divId,body.id);}catch(e){return false;}})(),okA=good(aId,ra),okB=good(bId,rb),bad=!okA?A:!okB?B:null,br=!okA?ra:rb;
   out.push({title:t,body,level,kind:'vacant',ok:!bad,why:bad?`${bad.lastName} is ${br===undefined?'not ranked':'ranked No. '+br} by ${body.shortName}; the vacant title is contested by the top ${rules.vacantTitleContenderDepth}.`:`Vacant. ${A.lastName} is ranked No. ${ra}, ${B.lastName} No. ${rb}.`});continue;}
  const chId=holder===aId?bId:aId,ch=s.tables.fighters[chId],champ=s.tables.fighters[holder],r=BTRank(s,body,divId,chId),mand=t.mandatoryChallengerId===chId;let unif=false;try{unif=Wy(s,chId,divId,body.id);}catch(e){}
  let ok=mand||unif||(r!==undefined&&r>0&&r<=rules.challengerDepth),why;
  if(!BTMember(s,ch,body)){ok=false;why=`${ch.lastName} is not eligible for ${body.shortName} titles.`;}
  else if(!ok)why=`${ch.lastName} is ${r===undefined?'not ranked':'ranked No. '+r} by ${body.shortName}; a challenger must be in the top ${rules.challengerDepth}.`;
  else if(t.mandatoryChallengerId&&!mand&&!unif&&t.mandatoryDueDay!==undefined&&t.mandatoryDueDay-when<=30){ok=false;why=`${champ.lastName} must make the mandatory defence against ${oe(s,t.mandatoryChallengerId)} first.`;}
  else why=mand?'The mandatory defence.':unif?'A unification.':`${ch.lastName} is ranked No. ${r} by ${body.shortName}.`;
  out.push({title:t,body,level,kind:holder===aId?'defence':'challenge',ok,why});}
 return out.sort((x,y)=>(y.ok?1:0)-(x.ok?1:0)||BTRung[y.level]-BTRung[x.level]||(y.body.prestige??0)-(x.body.prestige??0));
}
function BTStakeLabel(s,x){return `${BTName(s,x.title)} (${x.body.shortName}) · ${x.kind==='defence'?'defence':x.kind==='challenge'?'challenge':'vacant'}`;}
// ---- The ladder for one fighter ----
function BTLadder(s,f){
 const divId=f.condition?.weight?.campaignDivisionId,out=[];if(!divId)return out;
 for(const body of Object.values(s.tables.bodies)){if(!BTActive(s,body,divId)||!BTMember(s,f,body))continue;const t=BTTitle(s,body,divId);if(!t)continue;const level=BTLevel(body);let rules={challengerDepth:10,vacantTitleContenderDepth:10};try{rules=pa(body);}catch(e){}
  const rank=BTRank(s,body,divId,f.id),held=t.holderFighterId===f.id,vacant=!t.holderFighterId,depth=vacant?rules.vacantTitleContenderDepth:rules.challengerDepth,mandatory=t.mandatoryChallengerId===f.id||t.vacantContenderId===f.id;
  out.push({body,title:t,level,rank,held,vacant,depth,mandatory,eligible:held||mandatory||(rank!==undefined&&rank>0&&rank<=depth),holderId:t.holderFighterId});}
 return out.sort((x,y)=>BTRung[x.level]-BTRung[y.level]||(y.body.prestige??0)-(x.body.prestige??0));
}
// The best-placed body at each level, and the sensible next step.
function BTRoute(s,f){
 const ladder=BTLadder(s,f),best={};for(const x of ladder){const cur=best[x.level],score=y=>y.held?-1:y.rank===undefined?999:y.rank;if(!cur||score(x)<score(cur))best[x.level]=x;}
 const held=ladder.filter(x=>x.held),top=held.reduce((m,x)=>Math.max(m,BTRung[x.level]),0),p=BTPro(f),name=f.lastName;let next=null,text;
 const open=ladder.filter(x=>!x.held),up=open.filter(x=>BTRung[x.level]>top).sort((a,b)=>BTRung[a.level]-BTRung[b.level]||(a.rank??999)-(b.rank??999)),side=open.filter(x=>BTRung[x.level]===top&&top>0&&top<3).sort((a,b)=>(a.rank??999)-(b.rank??999));
 next=up.find(x=>x.eligible||x.mandatory)??side.find(x=>x.eligible||x.mandatory)??up.find(x=>x.rank!==undefined)??up[0]??null;
 if(!next)text=held.length?`${name} holds a world title. What is left is defending it, unifying, or another weight.`:`No body ranks ${p.him} at this weight yet.`;
 else{const b=next.body.shortName,belt=BTName(s,next.title),champ=next.holderId?oe(s,next.holderId):null;
  if(next.mandatory)text=`${name} is the ${next.vacant?'ordered contender for the vacant':'mandatory challenger for the'} ${belt}. The fight has to be made.`;
  else if(next.eligible)text=`The ${belt} is the next rung and ${p.he} is ranked for it: No. ${next.rank} with ${b}${champ?`, champion ${champ}`:', and the title is vacant'}.`;
  else if(next.rank!==undefined)text=`The ${belt} is the next rung. ${name} is ranked No. ${next.rank} by ${b} and needs to be in the top ${next.depth} to ${next.vacant?'contest it':'challenge'}.`;
  else text=`The ${belt} is the next rung, but ${b} do not rank ${p.him} yet. Wins over ranked opponents come first.`;}
 return {ladder,best,held,top,next,text};
}
function BTBelts(f){return f.belts??{wins:{},outright:{},keep:{},asked:{}};}
function BTWrite(f){const b=f.belts??(f.belts={wins:{},outright:{},keep:{},asked:{}});b.wins=b.wins??{};b.outright=b.outright??{};b.keep=b.keep??{};b.asked=b.asked??{};return b;}
function BTTraditional(s,f){const p=f.personality??{};let drive='';try{drive=AMDrive(s,f).drive;}catch(e){}return (p.stabilityPreference??50)>=58||(p.loyalty??50)>=62||drive==='security';}
// What he wants from the belts, in a sentence. Used on the card and when a title is won, kept or given up.
function BTAttitude(s,f,route){
 const b=BTBelts(f),p=BTPro(f),name=f.lastName,dom=route.best.domestic,reg=route.best.regional,trad=BTTraditional(s,f);let drive='';try{drive=AMDrive(s,f).drive;}catch(e){}
 const lons=route.held.find(x=>x.body.id===BTLonsdale),wins=b.wins[BTLonsdale]??0;
 if(lons&&wins===2&&!b.outright[BTLonsdale])return {key:'outright',strong:trad||drive!=='money',text:`One more win in a British title fight and the Lonsdale Belt is ${p.hers} to keep. ${trad?p.He+' wants that more than a bigger fight.':p.He+' would like it, if it does not cost '+p.him+' a bigger chance.'}`};
 if(route.top===1&&reg&&reg.eligible&&(b.wins[dom?.body.id]??0)>=2&&!trad)return {key:'outgrown',strong:drive==='legacy'||drive==='money',text:`${name} has done what there is to do at national level and wants the ${BTName(s,reg.title)}.`};
 if(route.top===0&&dom&&dom.rank!==undefined&&dom.rank<=6&&trad)return {key:'national',strong:true,text:`${name} wants the ${BTName(s,dom.title)} before anything else. It means something where ${p.he} comes from.`};
 if(route.top===0&&dom&&dom.eligible&&reg&&reg.eligible&&!trad&&(drive==='legacy'||drive==='money'))return {key:'skip',strong:false,text:`${name} would happily skip the national title for the ${BTName(s,reg.title)} if the chance came.`};
 return null;
}
function BTSeed(ctx){
 const s=ctx.state,w=s.player.belts??(s.player.belts={version:1});if(w.seeded)return;w.seeded=true;w.installedDay=s.clock.day;for(const b of Object.values(s.tables.bouts))if(b.status==='completed')b.btLogged=true;
 for(const t of Object.values(s.tables.titles)){const f=t.holderFighterId?s.tables.fighters[t.holderFighterId]:null;if(!f)continue;const bl=BTWrite(f);bl.wins[t.bodyId]=Math.max(bl.wins[t.bodyId]??0,1+(t.heldSinceDay!==undefined&&s.clock.day-t.heldSinceDay>420&&PDHash(f.id+':bt:'+t.id)<.5?1:0));}
}
// What a title fight does to the two reputations. They are not moved by the same things.
//  - The boxing world asks how the belt was won and whose belt it is: taking it from the champion counts for more than
//    picking up a vacant one against modest opposition; a minor body's belt counts for less than a major one's; doing
//    it the long way round (national, continental, world) is respected; a challenger thrown into a world title fight he
//    had not earned and beaten out of sight is marked down; losing at the first defence, or being stripped, costs.
//  - The public ask whether he is a champion. A national title makes a name at home far more than abroad; a world title
//    makes one everywhere. Defences turn a champion into an established one, then a dominant one.
function BTScale(body){return .7+(body.prestige??50)/100*.6;}
function BTAfterBout(ctx,b){
 const s=ctx.state,cid=s.player.companyId,out=b.result?.outcome;if(!out||out==='no_contest')return;const A=s.tables.fighters[b.fighterAId],B=s.tables.fighters[b.fighterBId];if(!A||!B)return;
 for(const id of b.titleIds??[]){const t=s.tables.titles[id],body=t&&s.tables.bodies[t.bodyId];if(!t||!body)continue;const level=BTLevel(body),belt=BTName(s,t),sc=BTScale(body),last=t.lineage?.at(-1),mine=last?.boutId===b.id?last:null,holder=t.holderFighterId&&[A.id,B.id].includes(t.holderFighterId)?s.tables.fighters[t.holderFighterId]:null;
  if(!holder)continue;const side=holder.id===A.id?'A':'B',other=holder.id===A.id?B:A,won=out===side,fresh=mine?.kind==='won'||(!mine&&won&&!(BTBelts(holder).wins[body.id]>0)),tookIt=fresh&&/from/i.test(String(mine?.note??'')),bl=BTWrite(holder),own=holder.promoterCompanyId===cid,p=BTPro(holder);
  if(won)bl.wins[body.id]=(bl.wins[body.id]??0)+1;const defences=(bl.wins[body.id]??1)-1;
  let vo;try{vo=FRBoutView(s,b,side==='A'?'B':'A');}catch(e){}
  if(fresh){
   let trade=({domestic:2.5,regional:4,world:1}[level]??1)*sc,text=`Won the ${belt}`;let weak=false;try{weak=!tookIt&&FRValue(s,other)<FRValue(s,holder)-12;}catch(e){}
   if(weak){trade*=.5;text=`Picked up the vacant ${belt} against modest opposition`;}else if(tookIt){trade*=1.2;text=`Took the ${belt} from ${other.lastName}`;}
   if(level==='world'){const lv=new Set(Object.entries(bl.wins).filter(([bid,n])=>n>0).map(([bid])=>BTLevel(s.tables.bodies[bid]??{})));if(lv.has('domestic')&&lv.has('regional')){trade+=1.5;text+=', having come up the long way: national, continental, world';}}
   const rec=({domestic:2.5,regional:3,world:5.5}[level]??2)*sc;
   try{FRNote(s,holder,trade,text);FRPublicBump(holder,rec,2,level==='world'?3:1);FRPublicNote(s,holder,true,`${level==='world'?'World champion':level==='regional'?'Continental champion':'National champion'}: ${weak?'picked up':'won'} the ${belt}`);}catch(e){}
   if(tookIt){const ob=BTWrite(other),made=(ob.wins[body.id]??1)-1;try{if(made<=0)FRNote(s,other,-1.5,`Lost the ${belt} at the first defence`);FRPublicBump(other,0,-1.5,-1);FRPublicNote(s,other,false,`Lost the ${belt}`);}catch(e){}}
   if(own){RLNote(ctx,holder.id,{trust:3,respect:3},`Won the ${belt} under you`);const route=BTRoute(s,holder);ut(s,{category:'fighter',priority:'normal',title:`${holder.lastName} is ${level==='world'?'a world':level==='regional'?'a continental':'the national'} champion`,body:[`${holder.firstName} ${holder.lastName} has won the ${belt}.${body.id===BTLonsdale?` Three wins in British title fights and the Lonsdale Belt is ${p.hers} to keep: that is one.`:''}`,weak?'The trade will say it was a vacant belt against modest opposition. A defence against a ranked contender answers that.':tookIt?`Taking it from ${other.lastName} in the ring is the way the trade likes to see it done.`:'',route.text].filter(Boolean),refs:{fighterId:holder.id},actions:[{key:'open',label:'Open the fighter',route:`/fighter/${holder.id}`}]});}}
  else if(won){
   if(defences===3){try{FRNote(s,holder,1.5*sc,`Three defences of the ${belt}: an established champion`);FRPublicBump(holder,1,1,1);FRPublicNote(s,holder,true,`An established champion: three defences of the ${belt}`);}catch(e){}}
   else if(defences===6){try{FRNote(s,holder,2*sc,`Six defences of the ${belt}: a dominant champion`);FRPublicBump(holder,2,2,1);FRPublicNote(s,holder,true,`A dominant champion: six defences of the ${belt}`);}catch(e){}}
   // The challenger who had not earned the shot.
   if(level==='world'&&vo&&(vo.stop||vo.wide)){const ob=BTBelts(other);if(!Object.values(ob.wins??{}).some(n=>n>0)){try{FRNote(s,other,-1.5,`Out of ${BTPro(other).his} depth in a world title fight ${BTPro(other).he} had not earned`);}catch(e){}}}}
  if(body.id===BTLonsdale&&(bl.wins[BTLonsdale]??0)>=3&&!bl.outright[BTLonsdale]){bl.outright[BTLonsdale]=s.clock.day;try{FRNote(s,holder,3,'Won the Lonsdale Belt outright');FRPublicBump(holder,2,3,1);FRPublicNote(s,holder,true,'Won the Lonsdale Belt outright: three British title wins');}catch(e){}
   try{Ye(ctx,{headline:`${holder.lastName} wins the Lonsdale Belt outright`,body:[`${holder.firstName} ${holder.lastName} has won a third British title fight and keeps the Lonsdale Belt for good. Very few do.`],kind:'announcement',refs:{fighterIds:[holder.id]},countryId:'c_gb'});}catch(e){}
   if(own){RLNote(ctx,holder.id,{trust:4,respect:3},'Won the Lonsdale Belt outright with you');ut(s,{category:'fighter',priority:'normal',title:`${holder.lastName} wins the Lonsdale Belt outright`,body:[`A third win in a British title fight, and the belt is ${p.hers} to keep. It is the oldest prize in the British game and ${p.he} will have it on the wall for life.`,'There is nothing left to prove at national level. '+BTRoute(s,holder).text],refs:{fighterId:holder.id}});}}}
}
// Stripped by the body: the trade and the public both take it badly.
function BTWatchLineage(ctx){
 const s=ctx.state;for(const t of Object.values(s.tables.titles)){const n=t.lineage?.length??0;if(t.btSeen===undefined){t.btSeen=n;continue;}if(n<=t.btSeen)continue;for(const x of t.lineage.slice(t.btSeen)){if(x.kind!=='stripped'||!x.fighterId)continue;const f=s.tables.fighters[x.fighterId];if(!f)continue;const belt=BTName(s,t);try{FRNote(s,f,-3,`Stripped of the ${belt}`);FRPublicBump(f,0,-2,-1);FRPublicNote(s,f,false,`Stripped of the ${belt}`);}catch(e){}}t.btSeen=n;}
}
// Giving up the lower belt.
function BTVacate(ctx,f,t,why){const s=ctx.state;try{Zi(ctx,t,'vacated',why);}catch(e){const i=f.titleIds.indexOf(t.id);if(i>=0)f.titleIds.splice(i,1);t.holderFighterId=undefined;t.heldSinceDay=undefined;t.vacantSinceDay=s.clock.day;t.mandatoryChallengerId=undefined;t.mandatoryDueDay=undefined;}}
function BTDaily(ctx){
 const s=ctx.state,cid=s.player.companyId;if(!cid)return;BTSeed(ctx);const day=s.clock.day;
 for(const b of KORecentBouts(s)){if(b.btLogged||b.status!=='completed'||!b.result)continue;b.btLogged=true;if(b.titleIds?.length){try{BTAfterBout(ctx,b);}catch(err){}}}
 if(day%7!==0||FWNow.on)return;
 try{BTWatchLineage(ctx);}catch(err){}
 for(const f of Object.values(s.tables.fighters)){if((f.titleIds?.length??0)<2||f.status==='retired')continue;const held=f.titleIds.map(id=>s.tables.titles[id]).filter(t=>t&&t.holderFighterId===f.id&&t.level!=='interim'),own=f.promoterCompanyId===cid,bl=BTWrite(f),p=BTPro(f);
  for(const t of held){const body=s.tables.bodies[t.bodyId];if(!body)continue;const level=BTLevel(body),higher=held.filter(x=>x.divisionId===t.divisionId&&BTRung[x.level]>BTRung[level]).sort((a,b)=>BTRung[b.level]-BTRung[a.level])[0];if(!higher||BTBooked(s,t.id))continue;
   const since=day-(higher.heldSinceDay??day),belt=BTName(s,t),hb=BTName(s,higher),nearOutright=body.id===BTLonsdale&&(bl.wins[BTLonsdale]??0)===2&&!bl.outright[BTLonsdale];
   if(own){if(bl.keep[t.id]!==undefined&&day-bl.keep[t.id]<240)continue;if(bl.asked[t.id]!==undefined&&day-bl.asked[t.id]<60)continue;bl.asked[t.id]=day;
    ut(s,{category:'fighter',priority:'normal',title:`${f.lastName}: keep the ${belt} or give it up?`,body:[`${f.firstName} ${f.lastName} holds the ${hb} and still holds the ${belt}. Champions at the higher level normally give the lower belt up so others can fight for it.`,nearOutright?`${p.He} is one win from keeping the Lonsdale Belt outright, and ${BTTraditional(s,f)?'badly wants it':'would like it'}.`:`Keeping it means making its mandatory defences against opponents well below ${p.him}, or being stripped.`],refs:{fighterId:f.id},actions:[{key:'vacate',label:`Give up the ${belt}`,command:{type:'AnswerBelt',payload:{fighterId:f.id,titleId:t.id,answer:'vacate'}}},{key:'keep',label:'Keep it and defend it',command:{type:'AnswerBelt',payload:{fighterId:f.id,titleId:t.id,answer:'keep'}}}]});continue;}
   const wait=higher.level==='world'?(level==='domestic'?0:60):nearOutright&&BTTraditional(s,f)?365:120;if(since<wait)continue;if(day-(s.player.belts.installedDay??day)<Math.floor(PDHash(f.id+':btv:'+t.id)*240))continue;
   BTVacate(ctx,f,t,`Gave up the ${belt} after winning the ${hb}`);}
 }
}
function BTRegister(){
 ke('AnswerBelt',{validate(s,c){const f=s.tables.fighters[c.fighterId],t=s.tables.titles[c.titleId];if(!f||f.promoterCompanyId!==s.player.companyId||!t||t.holderFighterId!==f.id)return [SFError('That is not a title your fighter holds.')];if(!['vacate','keep'].includes(c.answer))return [SFError('Choose an answer.')];if(c.answer==='vacate'&&BTBooked(s,t.id))return [SFError('A fight for that title is already being made.')];return [];},
  apply(ctx,c){const s=ctx.state,f=s.tables.fighters[c.fighterId],t=s.tables.titles[c.titleId],bl=BTWrite(f),belt=BTName(s,t),p=BTPro(f),near=t.bodyId===BTLonsdale&&(bl.wins[BTLonsdale]??0)===2&&!bl.outright[BTLonsdale];
   if(c.answer==='keep'){bl.keep[t.id]=s.clock.day;if(near)RLNote(ctx,f.id,{trust:2},`You let ${p.him} keep the British title to win the belt outright`);ctx.note?.(`${f.lastName} keeps the ${belt}. Its mandatory defences still have to be made.`);return;}
   if(near)RLNote(ctx,f.id,BTTraditional(s,f)?{trust:-4,resentment:3}:{trust:-1},`Made to give up the British title one win short of the Lonsdale Belt outright`);
   BTVacate(ctx,f,t,`Gave up the ${belt} to campaign at a higher level`);ctx.note?.(`${f.lastName} has given up the ${belt}.`);}});
}
// ---- UI ----
function BTCard({fighterId}){
 const s=Se(),store=Te();if(!s)return null;const f=s.tables.fighters[fighterId];if(!f||f.status==='retired')return null;const route=BTRoute(s,f);if(!route.ladder.length)return null;const own=f.promoterCompanyId===s.player.companyId,bl=BTBelts(f),att=BTAttitude(s,f,route),busy=store.busy.value;
 const shown=route.ladder.filter(x=>x.held||x.rank!==undefined||x.mandatory||x===route.best[x.level]);if(!shown.some(x=>x.held||x.rank!==undefined)&&!own)return null;
 const head=route.held.length?route.held.sort((a,b)=>BTRung[b.level]-BTRung[a.level]).map(x=>`${x.body.shortName} champion`).join(', '):route.next?.eligible?`In line for the ${BTName(s,route.next.title)}`:'No belt yet';
 const road=own?TSRoad(s,f):null,stop=own?TSStop(s,f,road):'';const lons=bl.wins[BTLonsdale]??0,outright=bl.outright[BTLonsdale];
 return l('section',{class:'bt-card','data-testid':'belts-card',children:[l('div',{class:'am-head',children:[l('span',{class:'ci-kicker',children:'THE BELTS'}),l('strong',{children:head})]}),
  l('table',{class:'bt-table',children:l('tbody',{children:shown.map(x=>l('tr',{class:x.held?'bt-held':'',children:[l('td',{children:l('span',{class:'lg-tag '+(x.level==='world'?'title':x.level==='regional'?'own':''),children:BTRungName[x.level]})}),l('td',{children:[l('strong',{children:x.body.id===BTLonsdale?'British title':x.body.shortName}),' ',l('span',{class:'muted small',children:x.body.id===BTLonsdale?'the Lonsdale Belt · '+x.body.name:x.body.name})]}),
    l('td',{children:x.held?'Held':x.holderId?l('a',{href:J('/fighter/'+x.holderId),children:oe(s,x.holderId)}):l('span',{class:'muted',children:'Vacant'})}),l('td',{class:'num',children:x.held?'C':x.rank!==undefined?'No. '+x.rank:l('span',{class:'muted',children:'unranked'})}),
    l('td',{children:x.held?(own&&route.held.some(y=>y.title.divisionId===x.title.divisionId&&BTRung[y.level]>BTRung[x.level])?l('button',{class:'btn btn-sm btn-ghost','data-testid':'belt-vacate',disabled:busy,onClick:()=>store.execute({type:'AnswerBelt',fighterId,titleId:x.title.id,answer:'vacate'}),children:'Give it up'}):l('span',{class:'rl-up',children:'champion'})):x.mandatory?l('span',{class:'rl-up',children:x.vacant?'ordered to contest it':'mandatory challenger'}):x.eligible?l('span',{class:'rl-up',children:x.vacant?'can contest it':'can challenge'}):x.rank!==undefined?l('span',{class:'muted',children:`needs top ${x.depth}`}):null}),own&&l('td',{children:l(TSButton,{f,row:road.rows.find(r=>r.x.title.id===x.title.id)??{x},stop})})]},x.body.id))})}),
  l('p',{class:'small',children:route.text}),
  (lons>0||outright)&&f.nationalityCountryIds?.[0]==='c_gb'&&l('p',{class:'small muted','data-testid':'lonsdale-line',children:outright?`Won the Lonsdale Belt outright on ${Q(outright,'short')}.`:`Lonsdale Belt: ${lons} of the 3 British title wins needed to keep it for good.`}),
  att&&l('p',{class:'small',children:[l('strong',{children:'What '+f.lastName+' wants: '}),att.text]})]});
}
