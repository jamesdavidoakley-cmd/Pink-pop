// Styles (0.2.2). The fight engine already boxes every fight punch by punch, and in it styles do decide fights. Three
// hundred runs of the same pairings showed it: a crude big puncher beats a clearly better boxer about three times in
// ten, and the boxer goes down in four fights in ten; give that boxer a weak chin and he loses three in four, half by
// stoppage, although the pre-fight number still calls him a 70% favourite; give the weak-chinned boxer great recovery
// and heart and the stoppages fall from 45% to 13%. A pressure fighter beats a mover of equal ability unless the mover
// has much the better feet. What the game did not do:
//  - Tell you. The win chance shown before a fight comes from overall ability and ignores the matchup. This layer gives
//    your matchmaker's opinion of the fight: who controls it, who he fancies, who is in danger from whom. It is an
//    opinion built on what you know. An opponent is judged at the level your scouting puts him, not his true level,
//    so it agrees with the win chance beside his name and is only as good as the scouting and the matchmaker.
//  - Make styles matter to the crowd. Excitement was scored almost entirely on knockdowns and close cards, so two
//    cautious boxers rated the same as two pressure fighters trading. Style now moves it, and a fighter earns a name
//    as a crowd-pleaser or as hard to watch, which sells or costs tickets.
const STTech=['jab','straight','hook','uppercut','combinations','accuracy','punchSelection'],STDef=['guard','slipping','parrying','distanceManagement','positionRecovery','defensiveReactions'],STFeet=['footwork','balance','exits','pivoting'];
function STAvg(f,keys){let v=0,n=0;for(const k of keys){if(f.attributes?.[k]!==undefined){v+=f.attributes[k];n++;}}return n?v/n:50;}
function STMine(s,f){return f.promoterCompanyId===s.player.companyId;}
// What can be seen of a fighter. Punch resistance and heart are judged from the record unless he is yours.
// How good your matchmaker thinks a fighter is. Your own fighter he knows. Anyone else he judges from what there is to
// go on: a scout's report, a public reputation, or just a record. His opinion sits somewhere near the truth and can be
// out either way. How far out depends on how much there was to go on and how good a judge he is. He does not know
// which way he is wrong, and nor do you. The shape of a fighter (puncher, mover, how he likes to fight) anybody can see.
function STClamp(v,lo,hi){return Math.max(lo,Math.min(hi,v));}
function STKnown(s,f){
 const real=Math.max(1,Re(f));if(STMine(s,f))return {r:real,u:0,k:1,kLow:1,kHigh:1,basis:'own',width:0,lean:0};
 let lv=null;try{lv=na(s,f);}catch(e){}const mm=STMatchmaker(s),g=mm.skill/100,basis=lv?.basis??'unscouted',W=lv&&lv.low!==undefined?Math.max(0,lv.high-lv.low):8;
 const base=basis==='full'?1:basis==='scouted'?1.5+W*.5:basis==='known'?2+W*.9:9,u=Math.min(11,base*(1.25-.75*g)),id=mm.person?.id??'office';
 const n=PDHash(`${id}:lv:${f.id}:${basis}:${W}`)+PDHash(`${id}:lv2:${f.id}:${basis}`)-1,r=STClamp(real+n*u,5,99),mid=lv&&lv.low!==undefined?(lv.low+lv.high)/2:null;
 return {r,u,k:r/real,kLow:Math.max(.3,(r-u)/real),kHigh:(r+u)/real,basis,width:W,low:lv?.low,high:lv?.high,lean:mid===null?0:(1+r/100*19)-mid};
}
// Whose opinion it is. A matchmaker if you employ one; failing that your best scout, who is less used to judging a
// fight than a fighter; failing that the office, which is you and whoever answers the phone.
function STMatchmaker(s){const c=s.tables.companies[s.player.companyId];let best=null,skill=35,role='office';for(const id of c?.staffIds??[]){const p=s.tables.people[id];if(p?.status!=='active')continue;const mmk=p.roles?.includes('matchmaker'),sc=p.roles?.includes('scout');if(!mmk&&!sc)continue;const v=(p.staff?.primary??50)*(mmk?1:.85);if(v>skill){best=p;skill=v;role=mmk?'matchmaker':'scout';}}return {person:best,skill,role};}
function STScaled(attrs,k){if(k===1)return attrs;const out={};for(const key of Object.keys(attrs))out[key]=STClamp(Math.round(attrs[key]*k*10)/10,1,99);return out;}
function STProfile(s,f,kOverride){
 const own=STMine(s,f),kk=kOverride??(s?.tables?STKnown(s,f).k:1),a=STScaled(f.attributes??{},kk),st=f.style??{},ko=f.record?.lossesByStoppage??0,bouts=(f.record?.wins??0)+(f.record?.losses??0)+(f.record?.draws??0);
 const guess=Math.max(25,Math.min(85,62-9*Math.min(3,ko)+(bouts>=15&&ko===0?7:0)-(f.ko?.known&&f.ko.state==='chin'?12:0))),know=own?1:Math.min(.85,bouts/22),chin=Math.round((f.hidden?.chin??60)*know+guess*(1-know)),heart=Math.round((f.hidden?.heart??60)*know+60*(1-know));
 const fa={attributes:a},p={tech:STAvg(fa,STTech),def:STAvg(fa,STDef),feet:STAvg(fa,STFeet),power:a.power??50,cut:a.ringCutting??50,timing:a.timing??50,recovery:a.recovery??55,chin,heart,chinKnown:own,pressure:st.pressure??50,range:st.preferredRange??50,trade:st.tradeWillingness??50,pace:st.pace??50,clinch:st.clinching??40,stopped:ko};
 p.known=know;p.action=p.trade*.4+p.pressure*.3+p.pace*.3;
 p.label=p.power>=76&&p.tech<60?'Big puncher':p.power>=74&&p.tech>=66?'Boxer-puncher':p.clinch>=66&&p.trade<=45?'Spoiler':p.pressure>=64&&p.trade>=58?'Pressure fighter':p.range>=62&&p.trade<=38?'Boxer who moves':p.timing>=66&&p.pressure<=42?'Counter-puncher':p.pressure>=60?'Come-forward fighter':'All-rounder';
 return p;
}
function STLogit(x){return 1/(1+Math.exp(-x));}
// The chance x stops y on the night, from x's power against y's punch resistance, recovery and heart. Fitted to the
// engine's own results.
function STDanger(x,y){const edge=x.power-y.chin-(y.recovery+y.heart-120)*.12,land=Math.max(.6,Math.min(1.5,1+(x.tech-y.def+18)/60));return Math.max(.005,Math.min(.9,STLogit((edge-56)/9)*land));}
// How style moves the excitement of a fight, before anything dramatic happens in it.
function STStyleDelta(a,b){
 let d=0;const both=Math.min(a.action,b.action),hi=Math.max(a.action,b.action);
 if(both>=62)d+=6+(both-62)*.35;else if(hi<=42)d-=8+(42-hi)*.4;else if(both<=40&&hi>=60){const chaser=a.action>=b.action?a:b,mover=chaser===a?b:a;d+=chaser.cut>=mover.feet-4?2:-6;}
 if((a.clinch+b.clinch)/2>=62)d-=5;if(a.power>=72&&b.power>=72)d+=3;
 return Math.max(-18,Math.min(16,d));
}
// Applied when a fight is scored, before the result reaches the public.
function STExcite(s,A,B,sum){try{if(!sum||sum.styleAdjusted)return;const d=STStyleDelta(STProfile({player:{companyId:'-'}},A),STProfile({player:{companyId:'-'}},B)),wide=sum.expectationA!==undefined&&(sum.expectationA>=88||sum.expectationA<=12)&&!/^(KO|TKO|RTD)/.test(String(sum.result?.method??''));
 sum.entertainment=Math.max(0,Math.min(100,Math.round(sum.entertainment+d-(wide?5:0))));sum.styleAdjusted=true;}catch(e){}}
// A fighter's name for excitement: the last five fights.
function STShow(f){const h=f.pub?.shows??[];if(h.length<2)return null;const avg=h.reduce((a,b)=>a+b,0)/h.length;return {avg:Math.round(avg),n:h.length,label:avg>=78?'A crowd-pleaser':avg>=68?'Good value':avg<=48?'Hard to watch':avg<=56?'Safety first':null};}
function STRecord(f,ent){const p=f.pub??(f.pub={log:[]});p.shows=p.shows??[];p.shows.push(Math.round(ent));if(p.shows.length>5)p.shows.shift();}
// Tickets: people pay to see fighters who are worth watching.
function STGate(s,ids,explain){try{const top=ids.slice(0,2).map(id=>s.tables.fighters[id]).filter(Boolean).map(STShow).filter(Boolean);if(!top.length)return 1;const avg=top.reduce((a,x)=>a+x.avg,0)/top.length,m=Math.max(.92,Math.min(1.1,1+(avg-63)/220));if(explain&&Math.abs(m-1)>=.02)explain.push(m>1?`The main event fighters are known for exciting fights: about ${Math.round((m-1)*100)}% more demand.`:`The main event fighters are not known for exciting fights: about ${Math.round((1-m)*100)}% less demand.`);return m;}catch(e){return 1;}}
// The forecast boxes the fight in the real engine, but with both men as you believe them to be, not as they are.
let STCache=new Map();
function STKey(s,aId,bId,rounds,level){const c=s.tables.companies[s.player.companyId];return `${s.meta?.seed??''}:${s.clock.day}:${aId}:${bId}:${rounds??0}:${level}:${(c?.staffIds??[]).length}`;}
function STPeek(s,aId,bId,rounds,level='mid'){return STCache.get(STKey(s,aId,bId,rounds,level));}
function STForecast(s,aId,bId,rounds,level='mid',n=60){
 const A=s.tables.fighters[aId],B=s.tables.fighters[bId];if(!A||!B)return null;const key=STKey(s,aId,bId,rounds,level),had=STCache.get(key);if(had===null||had&&had.n>=n)return had;
 let out=null;try{
  const want=rounds??10,rs=Object.values(s.tables.rulesets).filter(r=>r.judges>0).sort((x,y)=>Math.abs(x.scheduledRounds-want)-Math.abs(y.scheduledRounds-want)||(x.id<y.id?-1:1))[0]??Object.values(s.tables.rulesets)[0],bid='bt_style_read';
  const fake={id:bid,fighterAId:aId,fighterBId:bId,divisionId:A.condition.weight.campaignDivisionId,rulesetId:rs.id,scheduledRounds:rs.scheduledRounds,titleIds:[],sanctioning:[],judgeIds:[],status:'scheduled',purseA:{amount:1,currency:s.reportingCurrency},purseB:{amount:1,currency:s.reportingCurrency},createdDay:s.clock.day};
  const base=g_({...s,tables:{...s.tables,bouts:{...s.tables.bouts,[bid]:fake}}},bid);
  const seen=(f,prof,lvl)=>{if(STMine(s,f))return prof;const kn=STKnown(s,f),k=lvl==='high'?kn.kHigh:lvl==='low'?kn.kLow:kn.k,p2=STProfile(s,f,k);return {...prof,attributes:STScaled(prof.attributes,k),hidden:{...prof.hidden,chin:p2.chin,heart:p2.heart}};};
  base.a=seen(A,base.a,'mid');base.b=seen(B,base.b,level);const sched=base.rules?.scheduledRounds??rs.scheduledRounds,r={n,aWin:0,bWin:0,draw:0,aStop:0,bStop:0,aDown:0,aDownWon:0,bDown:0,bDownWon:0,early:0,mid:0,late:0,close:0,ent:0};
  for(let i=0;i<n;i++){const t=VF({...base,seed:`read|${aId}|${bId}|${i}`,boutId:'read'+i}),res=t.result,stop=/^(KO|TKO|RTD)/.test(String(res.method));
   if(res.outcome==='A'){r.aWin++;if(stop)r.aStop++;}else if(res.outcome==='B'){r.bWin++;if(stop)r.bStop++;}else r.draw++;
   if((res.knockdowns?.byB??0)>0){r.aDown++;if(res.outcome==='A')r.aDownWon++;}if((res.knockdowns?.byA??0)>0){r.bDown++;if(res.outcome==='B')r.bDownWon++;}
   if(stop){if(res.round<=Math.ceil(sched/3))r.early++;else if(res.round<=Math.ceil(sched*2/3))r.mid++;else r.late++;}
   else{const cards=(res.cards??[]).filter(c=>(c.totalA??0)+(c.totalB??0)>0);if(cards.length&&Math.abs(cards.reduce((v,c)=>v+c.totalA-c.totalB,0)/cards.length)<=2)r.close++;}
   try{const sum=JF(t,{a:'A',b:'B'});STExcite(s,A,B,sum);r.ent+=sum.entertainment;}catch(e){r.ent+=60;}}
  out={...r,rounds:sched,pA:(r.aWin+r.draw/2)/n,pB:(r.bWin+r.draw/2)/n,stopA:r.bStop/n,stopB:r.aStop/n,downA:r.aDown/n,downB:r.bDown/n,closeShare:r.close/n,excitement:Math.round(r.ent/n)};
 }catch(err){out=null;}
 if(STCache.size>600)STCache=new Map();STCache.set(key,out);return out;
}
// The figure on an opponent's card is the same opinion, as a range. The wider the range, the less he has to go on.
function STRange(fc,u){const p=fc.pA*100,m=10+Math.min(10,u*1.2),r5=x=>Math.round(x/5)*5,low=STClamp(r5(p-m),5,80),high=STClamp(r5(p+m),low+15,95);return {low,high};}
let STQueue=[],STPumping=false;
function STPump(){if(STPumping)return;STPumping=true;const step=()=>{const job=STQueue.shift();if(!job){STPumping=false;return;}try{job();}catch(e){}setTimeout(step,0);};setTimeout(step,0);}
// An opinion, in the words a matchmaker would use. No percentages: he is judging a fight, not pricing one.
function STVerdict(p,A,B){const a=A.lastName,b=B.lastName,him=A.sex==='F'?'her':'him';
 return p>=.88?`I would expect ${a} to win this comfortably.`:p>=.72?`I make ${a} a clear favourite.`:p>=.58?`I fancy ${a}, but not by much.`:p>=.42?`I cannot split them. A genuine fifty-fifty.`:p>=.28?`I make ${a} the underdog here. ${b} should edge it.`:p>=.12?`I do not think ${a} wins this.`:`This is a bad fight for ${a}. I cannot see ${him} winning it.`;}
function STIf(p,A){const a=A.lastName;return p>=.88?`${a} wins comfortably`:p>=.72?`${a} is a clear favourite`:p>=.58?`${a} is a slight favourite`:p>=.42?`it is a fifty-fifty`:p>=.28?`${a} is the underdog`:p>=.12?`I do not think ${a} wins it`:`it is a bad fight for ${a}`;}
function STRead(s,aId,bId,rounds){
 const A=s.tables.fighters[aId],B=s.tables.fighters[bId];if(!A||!B)return null;const a=STProfile(s,A),b=STProfile(s,B),na2=A.lastName,nb=B.lastName,lines=[],pr=f=>({he:f.sex==='F'?'she':'he',him:f.sex==='F'?'her':'him',his:f.sex==='F'?'her':'his',He:f.sex==='F'?'She':'He'}),pa=pr(A),pb=pr(B),fc=STForecast(s,aId,bId,rounds),kn=STKnown(s,B),mm=STMatchmaker(s);
 // Who controls it.
 const fwd=a.pressure>=b.pressure+12?A:b.pressure>=a.pressure+12?B:null;
 if(fwd){const x=fwd===A?a:b,y=fwd===A?b:a,fn2=fwd.lastName,on=(fwd===A?B:A).lastName;lines.push(y.range>=58?(x.cut>=y.feet-4?`${fn2} comes forward and has the ring-craft to cut ${on} off. ${on} will have to fight more than ${(fwd===A?pb:pa).he} wants to.`:`${fn2} will come forward; ${on} has the feet to stay off ${(fwd===A?pa:pb).him} and box.`):`${fn2} sets the pace and ${on} meets ${(fwd===A?pa:pb).him}. It gets fought at close quarters.`);}
 else if(a.action>=62&&b.action>=62)lines.push('Neither takes a backward step. They meet in the middle and trade.');
 else if(a.action<=42&&b.action<=42)lines.push('Two careful boxers. Long spells of feinting and single shots.');
 else lines.push('No real clash of styles. It comes down to who is better on the night.');
 if(!fc)return {lines,styleA:a.label,styleB:b.label,basis:kn.basis,excitement:null,matchmaker:mm};
 // The verdict, and the route.
 const p=fc.pA,fav=p>=.5?A:B,favP=fav===A?p:1-p,favStops=(fav===A?fc.stopB:fc.stopA)/Math.max(.01,fav===A?fc.aWin/fc.n:fc.bWin/fc.n),allStops=(fc.early+fc.mid+fc.late)/fc.n;
 lines.push(`${STVerdict(p,A,B)} ${allStops>=.6?'I do not see it going the distance.':allStops<=.15?'I would expect it to go to the cards.':favStops>=.55?`If ${fav.lastName} wins, it is more likely inside the distance.`:`More likely on points than by stoppage.`}`);
 // The danger to your fighter, then to the other man.
 const danger=(x,y,X,Y,stopP,downP,gotUp,py)=>{const power=x.power-y.chin>=18,classy=(x.tech+x.def)/2-(y.tech+y.def)/2>=8,why=power&&!classy?`${X.lastName} is not the better boxer but ${x.power>=80?'hits very hard':'carries real power'}`:power?`${X.lastName} has the power and the skill to land it`:classy?`${X.lastName} looks the better fighter, and over the rounds that tells`:`${X.lastName} can wear ${py.him} down`;
  if(stopP>=.45)lines.push(`There is every chance ${Y.lastName} gets stopped: ${why}.`);else if(stopP>=.22)lines.push(`There is a real danger of ${Y.lastName} being stopped: ${why}.`);else if(stopP>=.1)lines.push(`Some danger for ${Y.lastName}: ${why}.`);else if(stopP>=.04&&power)lines.push(`${X.lastName} has a puncher’s chance and no more.`);
  if(stopP<.45&&downP>=.22){const sure2=downP>=.5,head=sure2?`I would expect ${Y.lastName} to be on the floor at some stage`:`${Y.lastName} may well touch down`,tail=gotUp>=.6?(sure2?`, and to get up and win.`:`, but I would expect ${py.him} to get up and win.`):gotUp>=.3?`. Whether ${py.he} gets up to win is another matter.`:`, and I am not sure ${py.he} comes back from it.`,extra=y.recovery+y.heart>=140?` ${py.He} recovers well.`:y.recovery+y.heart<=100?` ${py.He} does not clear ${py.his} head quickly.`:'';lines.push(head+tail+extra);}};
 danger(b,a,B,A,fc.stopA,fc.downA,fc.aDown?fc.aDownWon/fc.aDown:0,pa);danger(a,b,A,B,fc.stopB,fc.downB,fc.bDown?fc.bDownWon/fc.bDown:0,pb);
 const stops=fc.early+fc.mid+fc.late;if(stops/fc.n>=.3){const top=fc.early>=fc.mid&&fc.early>=fc.late?'early':fc.late>fc.mid?'late, when legs and chins have gone':'in the middle rounds';lines.push(`If it ends inside the distance, I would guess ${top}.`);}
 if(fc.closeShare>=.3&&p>.25&&p<.75)lines.push('It could easily be close on the cards. Expect an argument about the decision.');
 // How sure he is, which depends on how much there was to go on.
 let sure=null;
 if(kn.basis!=='own'){const unseen=kn.basis==='unscouted'||kn.basis==='hidden';
  sure=kn.basis==='scouted'?`We have had ${nb} watched, so I am fairly sure of ${pb.his} level.`:unseen?`We have not had ${nb} watched. I am going on ${pb.his} record and who ${pb.he} has boxed.`:kn.u>=4.5?`We only have a rough picture of ${nb}.`:`${nb} is a known quantity.`;
  if(unseen||kn.width>=5)sure+=kn.lean>=2?` My feeling is ${pb.he} is better than ${pb.his} standing suggests.`:kn.lean<=-2?` My feeling is ${pb.he} is not as good as ${pb.his} standing suggests.`:'';
  if(kn.u>=3){const hi=STForecast(s,aId,bId,rounds,'high',30),lo=STForecast(s,aId,bId,rounds,'low',30),worse=hi&&hi.pA<=p-.15&&STIf(hi.pA,A)!==STIf(p,A),better=lo&&lo.pA>=p+.15&&STIf(lo.pA,A)!==STIf(p,A);
   if(worse)sure+=` If ${pb.he} is better than I think, ${STIf(hi.pA,A)}.`;if(better)sure+=` If ${pb.he} is not as good as I think, ${STIf(lo.pA,A)}.`;
   if(unseen&&(worse||better))sure+=` Have ${pb.him} scouted before you sign.`;}}
 if(b.known<.6)sure=(sure?sure+' ':'')+`Nobody yet knows how ${nb} takes a punch.`;
 const ex=fc.excitement,exLabel=ex>=84?'Fireworks: somebody is likely to be hurt':ex>=74?'A crowd-pleaser':ex>=62?'Watchable':ex>=52?'One for the purists':'Hard to sell as entertainment';
 lines.push(`For the crowd: ${exLabel.toLowerCase()}.${ex>=74?' Fights like this make names with the public, for the loser as well if it is close.':ex<52?' A win here impresses the trade more than the paying public.':''}`);
 return {lines,sure,forecast:fc,pA:p,range:STRange(fc,kn.u),dangerToA:fc.stopA,dangerToB:fc.stopB,excitement:ex,exLabel,styleA:a.label,styleB:b.label,basis:kn.basis,matchmaker:mm};
}
// ---- UI ----
function STWizardNote({fighterId,opponentId,rounds}){const s=Se();if(!s||!fighterId||!opponentId)return null;const r=STRead(s,fighterId,opponentId,rounds);if(!r)return null;const A=s.tables.fighters[fighterId],B=s.tables.fighters[opponentId],mm=r.matchmaker,who=mm.person?fn(s,mm.person.id):null;
 return l('div',{class:'st-read','data-testid':'style-read',children:[l('span',{class:'ci-kicker',children:who?`${who.toUpperCase()}, YOUR ${mm.role==='scout'?'SCOUT':'MATCHMAKER'}, ON THIS FIGHT`:'THE OFFICE VIEW OF THIS FIGHT'}),l('p',{class:'small muted',children:`${A.lastName}: ${r.styleA.toLowerCase()}. ${B.lastName}: ${r.styleB.toLowerCase()}.`}),l('ul',{class:'sr-lines',children:r.lines.concat(SGSig(B)&&SGKnown(B)>=.6?[`Everybody knows about ${B.lastName}’s ${SGPunchName(B,SGSig(B).punch)}. The corner needs a plan for it.`]:[]).map((x,i)=>l('li',{children:x},i))}),r.sure&&l('p',{class:'small',children:r.sure}),
  l('p',{class:'small muted',children:who?(mm.skill>=72?`${mm.person.lastName} is a good judge of a fight. It is still an opinion, and there is only one fight on the night.`:mm.skill>=55?`${mm.person.lastName} is right more often than not. It is an opinion, not a promise.`:`${mm.person.lastName} has been wrong before. Treat it as one view.`)+(mm.role==='scout'?' A scout judges fighters for a living, not fights; a matchmaker would read this better.':''):'You have no matchmaker or scout on the staff. This is the office’s best guess and should be treated as one. A good matchmaker reads a fight far better.'})]});}
// The line on an opponent's card. Worked out a card at a time so a long list does not hold the screen up.
function STChance({fighterId,opponentId,rounds,category,availability,selected}){const s=Se(),[,bump]=z(0);if(!s)return null;
 let fc=STPeek(s,fighterId,opponentId,rounds);if(selected&&(fc===undefined||fc&&fc.n<60))fc=STForecast(s,fighterId,opponentId,rounds,'mid',60);const pending=fc===undefined;
 mi(()=>{if(!pending)return;let live=true;STQueue.push(()=>{if(!live)return;STForecast(Se()??s,fighterId,opponentId,rounds,'mid',24);bump(x=>x+1);});STPump();return()=>{live=false;};},[fighterId,opponentId,rounds,s.clock.day,pending]);
 const B=s.tables.fighters[opponentId],plain=/^(step up|stay busy|competitive range)$/.test(category||''),cat=fc&&plain?(fc.pA>=.8?'stay busy':fc.pA>=.4?'competitive range':'step up'):category,rg=fc&&B?STRange(fc,STKnown(s,B).u):null;
 return l('span',{'data-testid':'qf-chance','data-low':rg?.low,'data-high':rg?.high,children:[`${cat} · ${availability}`,rg?` · win chance ${rg.low}–${rg.high}%`:pending?' · win chance being assessed':'']});}
function STLine({fighterId}){const s=Se();const f=s?.tables.fighters[fighterId];if(!f)return null;const p=STProfile(s,f),show=STShow(f);return l('p',{class:'small','data-testid':'style-line',children:[l('strong',{children:'Style: '}),p.label,show?.label?` · ${show.label.toLowerCase()} (${show.avg} for excitement over ${show.n} fights)`:show?` · ${show.avg} for excitement over ${show.n} fights`:'']});}
