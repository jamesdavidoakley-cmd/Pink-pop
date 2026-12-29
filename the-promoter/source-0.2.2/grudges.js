// Rivalries (0.2.2). Some fights have to happen twice, and some pairs of fighters cannot leave each other alone.
// A rivalry starts in different ways and each kind behaves differently:
//  - Disputed decision: a close fight one side thinks he won. He wants it again badly; the winner sees nothing to gain.
//  - A war: a fight so good the public want another whoever won. Both know what it is worth.
//  - The upset: the favourite was stopped and calls it a fluke. The winner has his win and wants paying to risk it.
//  - Revenge: a fighter knocked out who came back reckless and wants the same man again, tomorrow.
//  - Bad blood: fouls, deductions, a disqualification. It is personal and it sells.
//  - Local rivals and old amateur scores: there before either was anybody.
//  - Called out: one of them will not stop saying the other's name.
// Each rivalry has heat, a series score, and what each man wants. Heat builds while both keep winning and the fight is
// left to marinate; it drains when one of them loses to somebody else, or when it is left too long. A rematch won clearly
// by the same man settles it. One win each makes a decider the public really want.
// It matters: a rivalry on the bill sells more tickets, the man who wants it takes less money and the man who does not
// wants more, turning down a fight the public want reads as ducking, and your own fighter remembers whether you got it.
const GRKind={disputed:['Disputed decision','wants to put the decision right'],war:['A war','the public want it again'],upset:['The upset','calls it a fluke'],revenge:['Revenge','wants the same opponent again, now'],bad_blood:['Bad blood','it is personal'],derby:['Local rivals','one town, one weight'],history:['Old scores','they met as amateurs'],callout:['Called out','will not stop saying the name'],clause:['Rematch clause','the contract says they do it again']};
const GRRank={bad_blood:6,revenge:5,upset:5,disputed:4,clause:4,war:3,derby:2,history:2,callout:1};
function GRData(s){return s.player.grudges??{version:1,pairs:{}};}
function GRWrite(s){return s.player.grudges??(s.player.grudges={version:1,pairs:{}});}
function GRKey(a,b){return a<b?a+'|'+b:b+'|'+a;}
function GRGet(s,a,b){return GRData(s).pairs[GRKey(a,b)];}
function GRIsLive(g){return !!g&&g.status==='live'&&g.heat>=12;}
function GROf(s,fid){return Object.values(GRData(s).pairs).filter(g=>(g.a===fid||g.b===fid)&&GRIsLive(g)).sort((x,y)=>y.heat-x.heat);}
function GROther(g,fid){return g.a===fid?g.b:g.a;}
function GRPub(s,fid){try{return FRPublic(s,s.tables.fighters[fid]).score;}catch(e){return 20;}}
function GRTrade(s,fid){try{return FRValue(s,s.tables.fighters[fid]);}catch(e){return 30;}}
function GRSeries(g){const a=g.score[g.a]??0,b=g.score[g.b]??0;return {a,b,d:g.score.d??0,total:a+b+(g.score.d??0),leader:a>b?g.a:b>a?g.b:null};}
function GRStory(s,g,text){g.story=g.story??[];g.story.push({d:s.clock.day,t:text});if(g.story.length>6)g.story.splice(0,g.story.length-6);}
function GROpen(s,a,b,kind,heat,wants,text){
 const w=GRWrite(s),key=GRKey(a,b),day=s.clock.day;let g=w.pairs[key];
 if(!g){g=w.pairs[key]={a:a<b?a:b,b:a<b?b:a,kind,heat:0,since:day,last:day,score:{[a]:0,[b]:0,d:0},bouts:[],wants:{[a]:50,[b]:50},status:'live',story:[]};}
 else if((GRRank[kind]??0)>=(GRRank[g.kind]??0))g.kind=kind;
 g.status='live';g.heat=Math.max(0,Math.min(100,Math.round(Math.max(g.heat+heat*.4,heat))));for(const [id,v] of Object.entries(wants??{}))g.wants[id]=Math.max(0,Math.min(100,Math.round(v)));if(text)GRStory(s,g,text);return g;
}
// How much the public want it. Peaks a few months after the last meeting, fades if left for years or if one of them slips.
function GRAppetite(s,g){
 const day=s.clock.day,months=(day-g.last)/30,ser=GRSeries(g),bonus={war:10,bad_blood:8,disputed:6,upset:5,revenge:5,clause:4,derby:4,history:0,callout:-6}[g.kind]??0;
 let v=g.heat*.6+(GRPub(s,g.a)+GRPub(s,g.b))/2*.45+bonus+(ser.total>=2&&ser.a===ser.b?12:0);
 v*=ser.total===0?1:months<2?.85:months<=14?1:months<=24?.8:.5;v*=Math.max(.35,Math.pow(.7,g.dented??0));return Math.max(0,Math.min(100,Math.round(v)));
}
function GRBooked(s,a,b){for(const x of TYLive(s)){if(['completed','cancelled','no_contest'].includes(x.status))continue;if((x.fighterAId===a&&x.fighterBId===b)||(x.fighterAId===b&&x.fighterBId===a)){const e=s.tables.events[x.eventId];return {bout:x,day:e?.day};}}return null;}
function GRStatus(s,g){
 const bk=GRBooked(s,g.a,g.b),na=s.tables.fighters[g.a]?.lastName,nb=s.tables.fighters[g.b]?.lastName,wa=g.wants[g.a]??50,wb=g.wants[g.b]??50;
 if(g.status==='settled')return 'Settled';if(bk)return bk.day!==undefined?`Signed for ${Q(bk.day,'short')}`:'Being made';if(g.stance==='build')return 'Being left to build';if(g.stance==='no')return 'Turned down';
 if(wa>=60&&wb>=60)return 'Both sides want it';if(wa<45&&wb>=60)return `${na}’s side in no hurry`;if(wb<45&&wa>=60)return `${nb}’s side in no hurry`;return 'Simmering';
}
// ---- What a fight does to a rivalry, or starts one ----
function GRAfterBout(ctx,b){
 const s=ctx.state,A=s.tables.fighters[b.fighterAId],B=s.tables.fighters[b.fighterBId],out=b.result?.outcome;if(!A||!B||!out||out==='no_contest')return;
 const cid=s.player.companyId,vA=FRBoutView(s,b,'A'),vB=FRBoutView(s,b,'B'),own=A.promoterCompanyId===cid||B.promoterCompanyId===cid,ta=GRTrade(s,A.id),tb=GRTrade(s,B.id),famousEnough=GRPub(s,A.id)+GRPub(s,B.id)>=55,notable=own||vA.title||(ta>=40&&tb>=40&&famousEnough);
 const W=vA.won?A:vB.won?B:null,L=vA.won?B:vB.won?A:null,vW=vA.won?vA:vB,vL=vA.won?vB:vA,decisive=!!W&&(vW.stop||vW.wide);
 // Everybody else's rivalries with these two move as well.
 for(const [f,v,other] of [[A,vA,B],[B,vB,A]])for(const g of GROf(s,f.id)){if(GROther(g,f.id)===other.id)continue;const rival=s.tables.fighters[GROther(g,f.id)];
  if(v.won){g.heat=Math.min(100,g.heat+3);}else if(v.lost){g.heat=Math.max(0,g.heat-(v.stop||v.wide?12:7));g.dented=(g.dented??0)+1;GRStory(s,g,`${f.lastName}’s defeat by ${other.lastName} took some of the shine off a fight with ${rival?.lastName??'the rival'}`);}}
 let g=GRGet(s,A.id,B.id);const foul=((b.result.pointDeductions?.a??0)+(b.result.pointDeductions?.b??0))>0||/^DQ/i.test(String(b.result.method??''))||(b.summary?.incidents??[]).some(x=>/low blow|butt|after the bell|deduct|foul|rabbit/i.test(String(x)));
 if(g){
  g.bouts.push(b.id);g.last=s.clock.day;g.stance=undefined;g.asked=undefined;g.dented=0;if(W)g.score[W.id]=(g.score[W.id]??0)+1;else g.score.d=(g.score.d??0)+1;const ser=GRSeries(g),wa=g.score[g.a]??0,wb=g.score[g.b]??0;
  if(W&&ser.total>=2&&Math.max(wa,wb)>=2&&(Math.max(wa,wb)-Math.min(wa,wb)>=2||ser.total>=3)){
   if(decisive||ser.total>=3){g.status='settled';g.heat=8;GRStory(s,g,`${W.lastName} settled it ${Math.max(wa,wb)}-${Math.min(wa,wb)}: there is no argument left`);}
   else{g.heat=Math.max(15,g.heat-12);g.wants[W.id]=25;g.wants[L.id]=70;GRStory(s,g,`${W.lastName} won again, narrowly. ${L.lastName} still does not accept it`);}}
  else if(W&&wa===wb){g.heat=Math.min(100,g.heat+18);g.wants[g.a]=75;g.wants[g.b]=75;GRStory(s,g,`${W.lastName} levelled it at ${wa}-${wb}: now there has to be a decider`);}
  else if(!W){g.heat=Math.min(100,g.heat+10);GRStory(s,g,'A draw settled nothing');}
  else{g.wants[L.id]=Math.max(g.wants[L.id]??50,decisive?55:85);g.wants[W.id]=decisive?30:45;GRStory(s,g,`${W.lastName} won the first one${decisive?' clearly':''}`);}
  if(foul&&g.status==='live'){g.kind='bad_blood';g.heat=Math.min(100,g.heat+15);g.status='live';GRStory(s,g,'It turned ugly: the fouls have made it personal');}
  if(vA.ent>=84&&g.status!=='settled')g.heat=Math.min(100,g.heat+8);if(g.status==='cold'&&g.heat>=12)g.status='live';
  // The winner's standing rises a little more for winning a fight that mattered.
  if(W){try{FRPublicBump(W,Math.min(2,g.heat/40),1,0);FRPublicNote(s,W,true,`Won the grudge match with ${L.lastName}`);}catch(e){}}
  return g;}
 if(!notable||!W&&vA.ent<95)return null;const famous=Math.min(15,(GRPub(s,A.id)+GRPub(s,B.id))/10),first=x=>{if(x&&!x.bouts.includes(b.id)){x.bouts.push(b.id);x.last=s.clock.day;if(W)GRWinner(x,W.id,L.id);else x.score.d=(x.score.d??0)+1;}return x;};
 if(foul)return first(GROpen(s,A.id,B.id,'bad_blood',50+famous,{[A.id]:78,[B.id]:78},`${W?W.lastName+' beat '+L.lastName:A.lastName+' and '+B.lastName+' fought'} in a foul-filled fight. It is personal now`));
 if(W&&(vW.exp??50)<=25&&vW.stop){const reckless=L.ko?.state==='reckless'&&L.ko.boutId===b.id;return first(GROpen(s,A.id,B.id,reckless?'revenge':'upset',(reckless?56:46)+famous,{[L.id]:reckless?96:88,[W.id]:42},`${W.lastName} stopped ${L.lastName} as a ${Math.round(vW.exp)}% outsider. ${L.lastName} calls it a fluke`));}
 const pride=L?((L.personality?.embarrassmentSensitivity??50)+(L.personality?.assertiveness??50))/2:50;
 if(W&&/^(SD|MD)/i.test(String(b.result.method))&&(vL.perf>=vW.perf-6||(vL.exp??50)>=60)&&PDHash(L.id+':disp:'+b.id)<.45+(pride-50)/90)return first(GROpen(s,A.id,B.id,'disputed',38+famous+(vA.title?14:0)+Math.max(0,vA.ent-60)/4,{[L.id]:86,[W.id]:GRPub(s,W.id)>GRPub(s,L.id)+12?32:50},`${W.lastName} got a ${/^SD/i.test(String(b.result.method))?'split':'close'} decision over ${L.lastName}. ${L.lastName} thinks ${L.sex==='F'?'she':'he'} won`));
 if(vA.ent>=95&&((b.result.round??0)>=7||!vW.stop)&&((vA.kdFor>=1&&vA.kdAgainst>=1)||vA.close)&&PDHash(A.id+':war:'+b.id)<.5)return first(GROpen(s,A.id,B.id,'war',42+famous+(vA.ent-95)*2,{[A.id]:66,[B.id]:66},`${A.lastName} and ${B.lastName} produced a fight people are still talking about`));
 return null;
}
function GRWinner(g,wid,lid){g.score[wid]=(g.score[wid]??0)+1;g.score[lid]=g.score[lid]??0;}
// A fighter with a microphone and a name in his mouth.
function GRCallOuts(ctx,b){
 const s=ctx.state,cid=s.player.companyId,out=b.result?.outcome;if(out!=='A'&&out!=='B')return;const f=s.tables.fighters[out==='A'?b.fighterAId:b.fighterBId];if(!f||f.status!=='active')return;const p=f.personality??{},t=GRTrade(s,f.id);
 if(t<40||(p.assertiveness??50)<58||PDHash(f.id+':call:'+b.id)>.14+((p.mediaComfort??50)-50)/400)return;
 const live=GROf(s,f.id).filter(g=>!GRBooked(s,g.a,g.b)&&(g.wants[f.id]??50)>=60)[0];
 let target,g;if(live){target=s.tables.fighters[GROther(live,f.id)];g=live;g.heat=Math.min(100,g.heat+6);}
 else{const div=f.condition?.weight?.campaignDivisionId,c=Object.values(s.tables.fighters).filter(x=>x.id!==f.id&&x.status==='active'&&x.sex===f.sex&&x.condition?.weight?.campaignDivisionId===div&&GRTrade(s,x.id)>=t-4&&GRTrade(s,x.id)<=t+16&&GRPub(s,x.id)>=GRPub(s,f.id)).sort((x,y)=>GRPub(s,y.id)-GRPub(s,x.id)||(x.id<y.id?-1:1));target=c[Math.floor(PDHash(f.id+':callt:'+b.id)*Math.min(3,c.length))];if(!target)return;
  const tp=target.personality??{},answer=(tp.assertiveness??50)>=60?62:(tp.riskAppetite??50)>=55?52:30;g=GROpen(s,f.id,target.id,'callout',22+Math.min(12,(GRPub(s,f.id)+GRPub(s,target.id))/12),{[f.id]:82,[target.id]:answer});}
 if(!target)return;GRStory(s,g,`${f.lastName} called out ${target.lastName} from the ring`);const he=f.sex==='F'?'she':'he';
 try{Ye(ctx,{headline:`${f.lastName} calls out ${target.lastName}`,body:[`${f.firstName} ${f.lastName}: "${target.lastName} knows where I am. I have asked for the fight and I am asking again."`],kind:'announcement',refs:{fighterIds:[f.id,target.id]},countryId:f.nationalityCountryIds?.[0]});}catch(e){}
 if(target.promoterCompanyId===cid&&f.promoterCompanyId!==cid){const ap=GRAppetite(s,g),dangerous=t>=GRTrade(s,target.id)-5;g.asked=s.clock.day;
  ut(s,{category:'press',priority:ap>=50?'normal':'low',title:`${f.lastName} calls out ${target.lastName}`,body:[`${f.firstName} ${f.lastName} used ${f.sex==='F'?'her':'his'} winner’s interview to ask for ${target.firstName} ${target.lastName}${live?' again':''}. Public appetite for the fight: ${ap}/100.`,dangerous?`${f.lastName} is a real opponent. Turn it down and it will be called ducking.`:`${f.lastName} is not at ${target.lastName}’s level yet. You can ignore it without anyone thinking less of ${target.lastName}.`,`${target.lastName} ${((g.wants[target.id]??50)>=60)?'wants to shut '+(f.sex==='F'?'her':'him')+' up':(g.wants[target.id]??50)<45?'sees nothing in it':'will do what you think best'}.`],refs:{fighterId:target.id},actions:GRActions(s,g,target.id)});}
}
function GRActions(s,g,mine){const other=GROther(g,mine),on=s.tables.fighters[other]?.lastName??'the rival';return [{key:'make',label:`Make the fight with ${on}`,route:`/fighter/${mine}?rival=${other}`},{key:'build',label:'Let it build',command:{type:'AnswerRivalry',payload:{fighterId:mine,rivalId:other,answer:'build'}}},{key:'no',label:'Not interested',command:{type:'AnswerRivalry',payload:{fighterId:mine,rivalId:other,answer:'no'}}}];}
// ---- Where a rivalry bites ----
// Tickets: both names on one bill, with a reason to care.
function GRGate(s,ids,explain){
 try{let best=null;for(let i=0;i+1<ids.length;i+=2){const g=GRGet(s,ids[i],ids[i+1]);if(GRIsLive(g)&&(!best||g.heat>best.heat))best=g;}if(!best)return 1;
  const ap=GRAppetite(s,best),m=1+ap/100*.38*Math.min(1,(GRPub(s,best.a)+GRPub(s,best.b))/90+.25);if(m>1.02&&explain)explain.push(`${s.tables.fighters[best.a]?.lastName} v ${s.tables.fighters[best.b]?.lastName} is a fight people want (${GRKind[best.kind][0].toLowerCase()}): about ${Math.round((m-1)*100)}% more demand.`);return m;}catch(e){return 1;}
}
// Rival matchmakers like a fight with a story.
function GRScore(s,t,x){try{const g=GRGet(s,t.id,x.id);let v=GRIsLive(g)?Math.min(6,g.heat/12):0;const c=t.promoterCompanyId?s.tables.companies[t.promoterCompanyId]:null;if(c&&c.id!==s.player.companyId&&PSView(s,c,t)==='cash'){if((x.titleIds??[]).length&&Re(x)<=Re(t)+4)v+=6;else if(GRPub(s,x.id)>=GRPub(s,t.id)+8)v+=3;}return v;}catch(e){return 0;}}
// Money: the one who wants it takes less; the one with nothing to gain wants paying.
function GRBoutEffect(s,asked,other){
 if(!asked||!other)return {mult:1,line:null};{const q=CQPrice(s,asked,other);if(q)return q;}const g=GRGet(s,asked.id,other.id);if(!GRIsLive(g))return {mult:1,line:null};const want=g.wants[asked.id]??50,ap=GRAppetite(s,g),n=asked.lastName,o=other.lastName,he=asked.sex==='F'?'she':'he',him=asked.sex==='F'?'her':'him';
 if(g.clause&&g.clause.holder===other.id&&s.clock.day<=g.clause.until)return {mult:.92,line:`${n} is bound by the rematch clause ${he} signed. The camp cannot price ${him} out of it.`};
 if(g.kind==='war')return {mult:1.08,line:`${n} and ${o} both know what the first fight was worth. Neither comes cheap for the second.`};
 if(want>=80)return {mult:.86,line:`${n} wants ${o} badly and will take less to get ${he==='she'?'her':'him'} in the ring.`};
 if(want>=65)return {mult:.93,line:`${n} wants this fight. That is in the price.`};
 if(want<45)return ap>=60?{mult:1.08,line:`${n} sees little to gain against ${o}, but the public want it and the camp knows there is money in that.`}:{mult:Math.min(1.3,1.15+(45-want)/100),line:`${n} has nothing to gain from fighting ${o}${GRSeries(g).leader===asked.id?' again':''}. It will take money to change that.`};
 return {mult:1,line:null};
}
function GRSeed(ctx){
 const s=ctx.state,w=GRWrite(s);if(w.seeded)return;w.seeded=true;w.installedDay=s.clock.day;for(const b of Object.values(s.tables.bouts))if(b.status==='completed')b.grLogged=true;
 const by={};for(const f of Object.values(s.tables.fighters)){if(f.status!=='active'||GRTrade(s,f.id)<38)continue;const k=`${f.sex}|${f.condition?.weight?.campaignDivisionId}|${f.residenceCityId}`;(by[k]??(by[k]=[])).push(f);}
 const derbies=[];for(const list of Object.values(by)){if(list.length<2)continue;list.sort((a,b)=>GRTrade(s,b.id)-GRTrade(s,a.id));const [a,b]=list;if(Math.abs(GRTrade(s,a.id)-GRTrade(s,b.id))<=14)derbies.push({a,b,v:GRTrade(s,a.id)+GRTrade(s,b.id)+PDHash(a.id+b.id)*20});}
 derbies.sort((x,y)=>y.v-x.v);for(const d of derbies.slice(0,14))GROpen(s,d.a.id,d.b.id,'derby',26+Math.min(16,(GRPub(s,d.a.id)+GRPub(s,d.b.id))/10),{[d.a.id]:58,[d.b.id]:58},`${d.a.lastName} and ${d.b.lastName}: the same city, the same weight, and they have never met`);
 const young={};for(const f of Object.values(s.tables.fighters)){if(f.status!=='active'||Bt(f.dob,s.clock.day)>23||f.record.losses>0||f.record.wins<3)continue;const k=`${f.sex}|${f.condition?.weight?.campaignDivisionId}|${f.nationalityCountryIds?.[0]}`;(young[k]??(young[k]=[])).push(f);}
 const hist=[];for(const list of Object.values(young)){if(list.length<2)continue;list.sort((a,b)=>PDHash(a.id+':h')-PDHash(b.id+':h'));hist.push({a:list[0],b:list[1],v:PDHash(list[0].id+list[1].id)});}
 hist.sort((x,y)=>x.v-y.v);for(const d of hist.slice(0,8))GROpen(s,d.a.id,d.b.id,'history',22,{[d.a.id]:55,[d.b.id]:55},`${d.a.lastName} and ${d.b.lastName} boxed each other twice as amateurs, one win each`);
}
function GRDaily(ctx){
 const s=ctx.state,cid=s.player.companyId;if(!cid)return;GRSeed(ctx);const w=GRWrite(s),day=s.clock.day;
 for(const b of KORecentBouts(s)){if(b.grLogged||b.status!=='completed'||!b.result)continue;b.grLogged=true;try{const g=GRAfterBout(ctx,b);GRNotify(ctx,g,b);GRClauseAfter(ctx,b);GRCallOuts(ctx,b);}catch(err){}}
 // Your fighter got the fight he asked for.
 for(const g of Object.values(w.pairs)){if(!GRIsLive(g)||g.thanked)continue;const bk=GRBooked(s,g.a,g.b);if(!bk)continue;g.thanked=bk.bout.id;for(const id of [g.a,g.b]){const f=s.tables.fighters[id];if(f?.promoterCompanyId===cid&&(g.wants[id]??50)>=65)RLNote(ctx,id,{trust:3,respect:2},`You got ${f.sex==='F'?'her':'him'} the ${s.tables.fighters[GROther(g,id)]?.lastName} fight`);}}
 if(day%7!==0||FWNow.on)return;
 for(const [key,g] of Object.entries(w.pairs)){
  if(g.status!=='live'){if(day-g.last>720)delete w.pairs[key];continue;}const A=s.tables.fighters[g.a],B=s.tables.fighters[g.b];if(!A||!B||A.status==='retired'||B.status==='retired'){g.status='settled';continue;}
  if(g.thanked&&!GRBooked(s,g.a,g.b)&&!g.bouts.includes(g.thanked))g.thanked=undefined;
  const idle=day-Math.max(g.last,g.since);g.heat=Math.max(0,+(g.heat-(g.stance==='build'?-.35:idle>540?.8:.25)).toFixed(2));if(g.stance==='build'&&day-g.stanceDay>240){g.stance=undefined;g.heat=Math.max(0,g.heat-15);GRStory(s,g,'Left too long: the public have started to lose interest');}
  if(g.heat<12){g.status='cold';continue;}if(GRBooked(s,g.a,g.b))continue;
  const mine=A.promoterCompanyId===cid?A:B.promoterCompanyId===cid?B:null;if(!mine)continue;const other=mine===A?B:A,ap=GRAppetite(s,g),myWant=g.wants[mine.id]??50,theirWant=g.wants[other.id]??50,he=mine.sex==='F'?'she':'he',him=mine.sex==='F'?'her':'him';
  if(other.promoterCompanyId===cid)continue;if(g.asked!==undefined&&day-g.asked<120)continue;if(day-g.last<90&&GRSeries(g).total>0)continue;
  if(mine&&CQNo(CQAnswer(s,mine.id,other.id)))continue;
  if(myWant>=70){g.asked=day;if(g.stance==='no'){RLNote(ctx,mine.id,{trust:-2,resentment:2},`Still waiting for the ${other.lastName} fight`);continue;}
   ut(s,{category:'fighter',priority:'normal',title:`${mine.lastName} wants ${other.lastName}${GRSeries(g).total?' again':''}`,body:[`${mine.firstName} ${mine.lastName} ${GRKind[g.kind][1]}. ${he[0].toUpperCase()+he.slice(1)} would take less money to get it. Public appetite: ${ap}/100.`,theirWant<45?`${other.lastName}’s side see nothing in it for them and will want paying.`:`${other.lastName}’s side are willing.`,`Get ${him} the fight and ${he} will not forget it. Leave it and ${he} will keep asking.`],refs:{fighterId:mine.id},actions:GRActions(s,g,mine.id)});}
  else if(ap>=55&&theirWant>=60){g.asked=day;ut(s,{category:'press',priority:'normal',title:`The public want ${mine.lastName} v ${other.lastName}${GRSeries(g).total?' again':''}`,body:[`${other.lastName}’s side are asking for it and the public agree. Appetite: ${ap}/100. ${mine.lastName} ${myWant<45?'would rather not, and will want paying':'will do it'}.`,'Make it now, let it build while both keep winning, or turn it down and take what comes with that.'],refs:{fighterId:mine.id},actions:GRActions(s,g,mine.id)});}
 }
}
function GRNotify(ctx,g,b){
 const s=ctx.state,cid=s.player.companyId;if(!g||g.told===b.id)return;const A=s.tables.fighters[g.a],B=s.tables.fighters[g.b],mine=A?.promoterCompanyId===cid?A:B?.promoterCompanyId===cid?B:null;if(!mine)return;g.told=b.id;const other=mine===A?B:A,ser=GRSeries(g),last=g.story?.at(-1)?.t,ap=GRAppetite(s,g);
 if(g.status==='settled'){ut(s,{category:'press',priority:'low',title:`${mine.lastName} and ${other.lastName}: settled`,body:[last??'It is over.'],refs:{fighterId:mine.id}});return;}
 ut(s,{category:'press',priority:'normal',title:ser.total>=2?`${mine.lastName} v ${other.lastName}: ${ser.a===ser.b?'one each, and a decider to make':'not finished yet'}`:`A rivalry: ${mine.lastName} and ${other.lastName}`,body:[`${GRKind[g.kind][0]}. ${last??''}.`.replace('..','.'),`Public appetite for ${ser.total?'another':'the fight'}: ${ap}/100. ${mine.lastName} ${(g.wants[mine.id]??50)>=65?'wants it':(g.wants[mine.id]??50)<45?'sees nothing to gain':'is open to it'}; ${other.lastName} ${(g.wants[other.id]??50)>=65?'wants it':(g.wants[other.id]??50)<45?'sees nothing to gain':'is open to it'}.`,'It sells more tickets the longer both keep winning, and less the moment either of them loses.'],refs:{fighterId:mine.id},actions:GRActions(s,g,mine.id)});
}
// A rematch clause you wrote into the first fight.
function GRClauseAfter(ctx,b){
 const s=ctx.state,e=s.tables.events[b.eventId],c=e?.quickFight?.rematchClause;if(!c||c.used||![b.fighterAId,b.fighterBId].includes(c.for))return;c.used=true;const out=b.result?.outcome,side=b.fighterAId===c.for?'A':'B';if(out===side||out==='draw'||out==='no_contest')return;
 const f=s.tables.fighters[c.for],o=s.tables.fighters[side==='A'?b.fighterBId:b.fighterAId];if(!f||!o)return;const g=GROpen(s,f.id,o.id,'clause',40,{[f.id]:80},`${f.lastName} lost, and has the right to do it again`);g.clause={holder:f.id,until:s.clock.day+210};
 ut(s,{category:'contract',priority:'normal',title:`Rematch clause: ${f.lastName} v ${o.lastName}`,body:[`${f.lastName} lost, and the contract gives ${f.sex==='F'?'her':'him'} an immediate rematch. ${o.lastName}’s side are bound by it until ${Q(g.clause.until,'short')} and cannot price themselves out.`,'Whether it is the right fight is a different question.'],refs:{fighterId:f.id},actions:GRActions(s,g,f.id)});
}
function GRRegister(){
 ke('AnswerRivalry',{validate(s,c){const f=s.tables.fighters[c.fighterId],g=f&&GRGet(s,c.fighterId,c.rivalId);if(!f||f.promoterCompanyId!==s.player.companyId||!GRIsLive(g))return [SFError('There is no live rivalry there.')];if(!['build','no','callout'].includes(c.answer))return [SFError('Choose an answer.')];if(c.answer==='callout'&&g.calledDay!==undefined&&s.clock.day-g.calledDay<60)return [SFError('You have said it recently. Let it land.')];return [];},
  apply(ctx,c){const s=ctx.state,f=s.tables.fighters[c.fighterId],o=s.tables.fighters[c.rivalId],g=GRGet(s,f.id,o.id),day=s.clock.day,want=g.wants[f.id]??50,ap=GRAppetite(s,g),he=f.sex==='F'?'she':'he',him=f.sex==='F'?'her':'him';g.asked=day;
   if(c.answer==='callout'){g.calledDay=day;g.heat=Math.min(100,g.heat+8);const op=o.personality??{};g.wants[o.id]=Math.max(0,Math.min(100,(g.wants[o.id]??50)+((op.assertiveness??50)>=60?12:(op.embarrassmentSensitivity??50)>=60?8:-4)));g.wants[f.id]=Math.max(want,70);GRStory(s,g,`${f.lastName} called out ${o.lastName}`);
    try{Ye(ctx,{headline:`${f.lastName} calls out ${o.lastName}`,body:[`${f.firstName} ${f.lastName}: "Everybody knows the fight I want. ${o.lastName} can have it whenever ${o.sex==='F'?'she':'he'} likes."`],kind:'announcement',refs:{fighterIds:[f.id,o.id]},countryId:f.nationalityCountryIds?.[0]});}catch(e){}ctx.note?.(`${f.lastName} has called ${o.lastName} out. ${(g.wants[o.id]??50)>=60?o.lastName+' has bitten.':o.lastName+' has not answered yet.'}`);return;}
   if(c.answer==='build'){g.stance='build';g.stanceDay=day;g.heat=Math.min(100,g.heat+4);GRStory(s,g,'Both sides are letting it build');ctx.note?.(`Left to build. It grows while both keep winning; one defeat for either and most of it is gone.`);return;}
   g.stance='no';g.stanceDay=day;const real=GRTrade(s,o.id)>=GRTrade(s,f.id)-5&&ap>=40;
   if(real){try{FRNote(s,f,-2.5,`Turned down the ${o.lastName} fight`);FRPublicBump(f,0,-2,0);FRPublicNote(s,f,false,`Would not fight ${o.lastName}: the public noticed`);if(typeof RVSay==='function')RVSay(ctx,'refused_fight',{fighter:f,aboutId:o.id});}catch(e){}}
   if(want>=65)RLNote(ctx,f.id,{trust:-4,resentment:3},`You would not make the ${o.lastName} fight`);else if(want<45)RLNote(ctx,f.id,{trust:1},`You kept ${him} away from a fight ${he} did not want`);
   g.heat=Math.max(0,g.heat-(real?4:12));ctx.note?.(real?`Turned down. It will be called ducking, and ${o.lastName}’s side will say so.`:`Turned down. Nobody will think less of ${f.lastName} for it.`);}});
}
// ---- UI ----
function GRWants(v){return v>=80?'wants it badly':v>=65?'wants it':v>=45?'open to it':'sees nothing to gain';}
function GRCard({fighterId}){
 const s=Se(),store=Te(),[wiz,setWiz]=z(()=>{try{const m=/rival=([\w_]+)/.exec(location.hash);return m?m[1]:null;}catch(e){return null;}});if(!s)return null;const f=s.tables.fighters[fighterId];if(!f)return null;const list=GROf(s,fighterId).slice(0,4);if(!list.length)return null;const own=f.promoterCompanyId===s.player.companyId,busy=store.busy.value;
 return l('section',{class:'gr-card','data-testid':'rivalry-card',children:[l('div',{class:'am-head',children:[l('span',{class:'ci-kicker',children:list.length>1?'RIVALRIES':'RIVALRY'}),l('strong',{children:list.map(g=>s.tables.fighters[GROther(g,fighterId)]?.lastName).join(', ')})]}),
  list.map(g=>{const oid=GROther(g,fighterId),o=s.tables.fighters[oid],ser=GRSeries(g),ap=GRAppetite(s,g),mineW=ser.total?(g.score[fighterId]??0):0,theirW=ser.total?(g.score[oid]??0):0,cool=g.calledDay!==undefined&&s.clock.day-g.calledDay<60;
   return l('div',{class:'gr-row','data-rival':oid,children:[l('div',{class:'gr-row-head',children:[l('a',{href:J('/fighter/'+oid),children:oe(s,oid)}),l('span',{class:'lg-tag title',children:GRKind[g.kind][0]}),ser.total>0&&l('span',{class:'muted small',children:`series ${mineW}-${theirW}${ser.d?' ('+ser.d+' drawn)':''}`}),l('span',{class:'muted small',children:GRStatus(s,g)})]}),
    l('div',{class:'gr-bars',children:[l('span',{class:'muted small',children:`Heat ${Math.round(g.heat)}`}),l('div',{class:'rl-meter',children:l('i',{class:'mid',style:{width:Math.round(g.heat)+'%'}})}),l('span',{class:'muted small',children:`Public want it ${ap}`}),l('div',{class:'rl-meter',children:l('i',{class:'warm',style:{width:ap+'%'}})})]}),
    l('p',{class:'small',children:[`${f.lastName} ${GRWants(g.wants[fighterId]??50)}; ${o?.lastName} ${GRWants(g.wants[oid]??50)}. `,g.story?.at(-1)?l('span',{class:'muted',children:g.story.at(-1).t+'.'}):null]}),
    own&&o?.promoterCompanyId!==s.player.companyId&&!GRBooked(s,g.a,g.b)&&l('div',{class:'btn-row',children:[l('button',{class:'btn btn-sm btn-primary','data-testid':'rivalry-make',disabled:busy,onClick:()=>setWiz(oid),children:`Make the fight`}),l('button',{class:'btn btn-sm','data-testid':'rivalry-callout',disabled:busy||cool,title:cool?'Said recently':undefined,onClick:()=>{CQOpen.value={fighterId,rivalId:oid};},children:'Call out'}),l('button',{class:'btn btn-sm','data-testid':'rivalry-build',disabled:busy||g.stance==='build',onClick:()=>store.execute({type:'AnswerRivalry',fighterId,rivalId:oid,answer:'build'}),children:'Let it build'}),l('button',{class:'btn btn-sm btn-ghost','data-testid':'rivalry-no',disabled:busy||g.stance==='no',onClick:()=>store.execute({type:'AnswerRivalry',fighterId,rivalId:oid,answer:'no'}),children:'Not interested'})]})]},oid);}),
  wiz&&own&&l(QFWizard,{open:true,onClose:()=>setWiz(null),fighterId,opponentId:wiz})]});
}
function GRWizardNote({fighterId,opponentId}){const s=Se();if(!s||!fighterId||!opponentId)return null;const g=GRGet(s,fighterId,opponentId);if(!GRIsLive(g))return null;const ap=GRAppetite(s,g),o=s.tables.fighters[opponentId],f=s.tables.fighters[fighterId],m=GRGate(s,[fighterId,opponentId]);
 return l(Me,{kind:'info',children:`${GRKind[g.kind][0]}: ${f.lastName} ${GRWants(g.wants[fighterId]??50)}, ${o.lastName} ${GRWants(g.wants[opponentId]??50)}. Public appetite ${ap}/100${m>1.02?', worth about '+Math.round((m-1)*100)+'% more ticket demand':''}.`});}
function GRTable(){
 const s=Se(),[sort,setSort]=z({key:'heat',dir:'desc'});if(!s)return null;const cid=s.player.companyId;
 let rows=Object.values(GRData(s).pairs).filter(GRIsLive).map(g=>{const A=s.tables.fighters[g.a],B=s.tables.fighters[g.b];if(!A||!B)return null;const ser=GRSeries(g),div=s.tables.divisions[A.condition?.weight?.campaignDivisionId];return {g,id:g.a+g.b,a:A,b:B,name:`${A.lastName} v ${B.lastName}`,division:div?.name??'',kind:GRKind[g.kind][0],series:ser.total?`${ser.a}-${ser.b}${ser.d?' ('+ser.d+'D)':''}`:'yet to meet',heat:Math.round(g.heat),appetite:GRAppetite(s,g),status:GRStatus(s,g),own:A.promoterCompanyId===cid||B.promoterCompanyId===cid,story:g.story?.at(-1)?.t??''};}).filter(Boolean);
 const k=sort.key,dir=sort.dir==='asc'?1:-1;rows.sort((x,y)=>(typeof x[k]==='string'?x[k].localeCompare(y[k]):x[k]-y[k])*dir);rows=rows.slice(0,60);
 const cols=[{key:'name',label:'Rivalry',cls:'lg-name',sort:true},{key:'division',label:'Division',sort:true},{key:'kind',label:'Story',sort:true},{key:'series',label:'Series'},{key:'heat',label:'Heat',cls:'num',sort:true},{key:'appetite',label:'Public want it',cls:'num',sort:true,title:'How much the public want the fight, out of 100'},{key:'status',label:'Where it stands',sort:true}];
 if(!rows.length)return l(Ce,{title:'No live rivalries',children:'They start in the ring: a disputed decision, a war, an upset. Give it a few months.'});
 return l('div',{class:'table-wrap lg-wrap',children:l('table',{class:'data lg-table','data-testid':'rivalry-table',children:[l(LGHeader,{cols,sort,setSort}),l('tbody',{children:rows.map(r=>l('tr',{class:'lg-row'+(r.own?' lg-own':''),title:r.story,children:[l('td',{class:'lg-name',children:[l('a',{href:J('/fighter/'+r.a.id),children:oe(s,r.a.id)}),' v ',l('a',{href:J('/fighter/'+r.b.id),children:oe(s,r.b.id)}),r.own&&l('span',{class:'lg-tag own',children:'yours'})]}),l('td',{children:r.division}),l('td',{children:r.kind}),l('td',{children:r.series}),l('td',{class:'num',children:r.heat}),l('td',{class:'num',children:r.appetite}),l('td',{children:r.status})]},r.id))})]})});
}
