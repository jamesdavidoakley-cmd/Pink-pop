// Reputation (0.2.2). A fighter has two, and they are not the same thing.
//  - With the public: how big a name he is. Built on the engine's own popularity figures (home country, casual and
//    crossover audiences). It sells tickets. Nothing new is stored for it; it is read from what the engine tracks.
//  - In the boxing world: what the trade thinks he is worth as a fighter. New. It is earned by who he beats and how,
//    lost by who beats him, and worn away by soft opposition. Matchmakers, rival promoters and other camps act on it.
// The two pull apart all the time: the ticket-seller the trade doubts, and the avoided fighter nobody has heard of.
// Who will fight him, what they charge, how rivals move their own prospects and who they try to poach all read both.
const FRPublicBands=[[15,'Unknown'],[30,'Known locally'],[45,'A name at home'],[62,'Well known'],[80,'A star'],[101,'A household name']];
const FRTradeBands=[[20,'Unproven'],[35,'One to watch'],[50,'Solid professional'],[65,'Respected'],[80,'Highly rated'],[101,'Feared']];
function FRClamp(v){return Math.max(0,Math.min(100,v));}
function FRBand(b,v){for(const [m,label] of b)if(v<m)return label;return b[b.length-1][1];}
function FRPublicRaw(f){const m=f.popularity?.byMarket??{},co=m['country:'+f.nationalityCountryIds?.[0]],ca=m['global:casual'],cx=m['global:crossover'],city=m['city:'+(f.hometownCityId??f.residenceCityId)];return Math.max(co?.recognition??0,(ca?.recognition??0)*1.6,(city?.recognition??0)*.5)+(cx?.recognition??0)*.25;}
// Fame is relative. The score is where he stands among every active fighter in the world, on the same scale as the
// trade score, so the two can be set side by side. Recomputed once a day.
const FRCurve=[[0,2],[.1,6],[.5,24],[.8,41],[.95,60],[.99,80],[1,97]];
let FRCache={key:'',sorted:[]};
function FRWorld(s){const key=`${s.meta?.seed??''}:${s.clock.day}`;if(FRCache.key!==key){const arr=[];for(const x of Object.values(s.tables.fighters))if(x.status==='active')arr.push(FRPublicRaw(x));arr.sort((a,b)=>a-b);FRCache={key,sorted:arr};}return FRCache.sorted;}
function FRPercentile(sorted,v){let lo=0,hi=sorted.length;while(lo<hi){const mid=(lo+hi)>>1;if(sorted[mid]<v)lo=mid+1;else hi=mid;}let up=lo;while(up<sorted.length&&sorted[up]===v)up++;return sorted.length?((lo+up)/2)/sorted.length:.5;}
function FRPublic(s,f){
 const m=f.popularity?.byMarket??{},co=m['country:'+f.nationalityCountryIds?.[0]],ca=m['global:casual'],raw=FRPublicRaw(f),pct=FRPercentile(FRWorld(s),raw);let score=97;for(let i=1;i<FRCurve.length;i++){if(pct<=FRCurve[i][0]){const [p0,v0]=FRCurve[i-1],[p1,v1]=FRCurve[i];score=v0+(v1-v0)*(pct-p0)/Math.max(1e-9,p1-p0);break;}}
 score=Math.round(raw<=0?Math.min(score,3):score);const approval=Math.round(((co?.approval??50)*2+(ca?.approval??50))/3);
 return {score,approval,label:FRBand(FRPublicBands,score),mood:approval>=63?'well liked':approval<=42?'divides opinion':null};
}
// Where the trade starts from: ability, blurred until there is a record to judge, and discounted until it is proven.
function FRTradeSeed(s,f){
 const n=f.record.wins+f.record.losses+f.record.draws,conf=Math.min(1,n/16),rating=Re(f)+(PDHash(f.id+':trade')-.5)*20*(1-conf);
 let v=(rating-30)*1.25*(.5+.5*Math.min(1,n/12));v+=((f.record.wins/Math.max(1,n))-.6)*12*Math.min(1,n/8);
 const titles=(f.titleIds??[]).map(id=>s.tables.titles[id]).filter(Boolean);if(titles.some(t=>t.level==='world'))v+=10;else if(titles.length)v+=4;
 if(f.prodigy&&!f.prodigy.exposed)v=Math.max(v,62+PDHash(f.id+':tip')*12);
 return Math.round(FRClamp(Math.max(2,v))*10)/10;
}
function FRValue(s,f){return f.trade?.v??FRTradeSeed(s,f);}
function FRTrade(s,f){const v=FRValue(s,f),log=f.trade?.log??[],trend=+log.filter(x=>s.clock.day-x.d<=240).reduce((a,x)=>a+x.v,0).toFixed(1);return {score:Math.round(v),label:FRBand(FRTradeBands,v),trend,log:log.slice(-5).reverse()};}
function FRNote(s,f,delta,text){
 const t=f.trade??(f.trade={v:FRTradeSeed(s,f),log:[]}),before=t.v;t.v=Math.round(FRClamp(Math.max(1,t.v+delta))*10)/10;
 if(text&&Math.abs(t.v-before)>=1){t.log.push({d:s.clock.day,v:+(t.v-before).toFixed(1),t:text});if(t.log.length>10)t.log.splice(0,t.log.length-10);}
}
// How the fight went, seen from one corner: expected or not, close or wide, early or late, dull or a war.
function FRBoutView(s,b,side){
 const A=side==='A',r=b.result,sum=b.summary??{},out=r.outcome,won=out===side,lost=(out==='A'||out==='B')&&!won,method=String(r.method??''),stop=/^(KO|TKO|RTD)/i.test(method),rounds=b.scheduledRounds??10;
 const cards=(r.cards??[]).filter(c=>(c.totalA??0)+(c.totalB??0)>0),margin=cards.length?cards.reduce((v,c)=>v+(A?c.totalA-c.totalB:c.totalB-c.totalA),0)/cards.length:0;
 const close=!stop&&(/^(SD|MD|DRAW)/i.test(method)||(!won&&!lost)||Math.abs(margin)<=Math.max(2,rounds*.2)),wide=!stop&&Math.abs(margin)>=rounds*.5,expA=sum.expectationA;
 return {won,lost,draw:!won&&!lost,stop,early:stop&&(r.round??9)<=3,late:stop&&(r.round??0)>=Math.ceil(rounds*.75),close,wide,exp:expA===undefined?undefined:(A?expA:100-expA),kdFor:(A?r.knockdowns?.byA:r.knockdowns?.byB)??0,kdAgainst:(A?r.knockdowns?.byB:r.knockdowns?.byA)??0,ent:sum.entertainment??55,perf:(A?sum.performanceA:sum.performanceB)??50,round:r.round,title:(b.titleIds?.length??0)>0,world:(b.titleIds??[]).some(id=>s.tables.titles[id]?.level==='world')};
}
// The boxing world judges on merit, against what it expected. Who he fought, whether he was supposed to win, and how
// it actually went. A close defeat to a far better man is worth more than a routine win.
function FRTradeDelta(f,o,tf,to,v){
 const F=f.sex==='F',he=F?'she':'he',him=F?'her':'him',on=o.lastName,exp=v.exp??Math.max(5,Math.min(95,50+(tf-to)*2.2));
 if(v.won){
  let g=Math.max(.3,Math.min(9,(to-tf+14)*.2)),text=to>=tf?`Beat ${on}, a fighter the trade rated above ${him}`:to>=tf-8?`Beat ${on}, a credible opponent`:`Beat ${on}`;
  if(exp<=15){g+=3.5;text=`Upset ${on}: the trade had ${him} a heavy underdog`;}else if(exp<=30){g+=2;text=`Beat ${on} against expectations`;}
  else if(to>=tf-12&&(v.stop||v.wide||v.kdFor>=2)){g+=1;text=v.stop?`Stopped ${on}, a credible opponent`:`Dominated ${on}, a credible opponent`;}
  if(v.close&&exp>=70){g=g*.4-1.5;text=`Laboured past ${on} in a fight ${he} was expected to win easily`;}
  if(v.title)g*=g>0?1.3:1;if(v.world){g+=2;text=`Won a world title fight against ${on}`;}
  return [g,text];}
 if(v.lost){
  if(exp<=25||to>=tf+12){
   if(v.close)return [2+(25-Math.min(25,exp))/10,`Ran ${on} close when nobody gave ${him} a chance`];
   if(!v.stop)return exp<=15?[1,`Went the distance with ${on}, who was expected to stop ${him}`]:[-.4,null];
   if(v.late&&v.perf>=35)return [-.3,null];
   return v.early?[-1.5,`Blown away early by ${on}`]:[-1,null];}
  let d=Math.max(1,Math.min(12,(tf-to+10)*.28));if(v.close)d=Math.max(.5,d*.45);if(v.stop)d+=v.early?2:1.2;if(exp>=70)d+=1.5;
  return [-Math.min(13,d),exp>=70?(v.stop?`Stopped by ${on} in a fight ${he} was expected to win`:`Beaten by ${on} in a fight ${he} was expected to win`):v.close?`Edged out by ${on}`:v.stop?`Stopped by ${on}`:`Lost to ${on}`];}
 if(exp<=35)return [Math.min(2.5,1+(35-exp)/15),`Held ${on} to a draw as the underdog`];if(exp>=65)return [-2,`Held to a draw by ${on}`];return [0,null];
}
// The public judge on what they saw. Knockouts, drama and names move them; the quality of the opposition mostly does
// not. This sits on top of the engine's own popularity update, which already counts the result and the entertainment.
function FRPublicBump(f,rec,appr,intent){
 const m=f.popularity?.byMarket;if(!m)return;const city='city:'+(f.hometownCityId??f.residenceCityId),country='country:'+f.nationalityCountryIds?.[0];
 for(const k of Object.keys(m)){const x=m[k],w=k===city?1.4:k===country?1.2:k.startsWith('global:')?.6:.8;
  if(rec)x.recognition=Math.round(FRClamp(x.recognition+rec*w*(rec>0?1-x.recognition/120:1))*10)/10;if(appr)x.approval=Math.max(5,Math.min(95,Math.round((x.approval+appr*w)*10)/10));if(intent)x.purchaseIntent=Math.max(1,Math.min(100,Math.round(((x.purchaseIntent??5)+intent*w)*10)/10));}
}
function FRPublicNote(s,f,up,text){const p=f.pub??(f.pub={log:[]});p.log=p.log??[];p.log.push({d:s.clock.day,up,t:text});if(p.log.length>8)p.log.splice(0,p.log.length-8);}
function FRPublicAfter(s,f,o,v,oppPublic){
 const F=f.sex==='F',he=F?'she':'he',on=o.lastName,p=f.pub??(f.pub={log:[]});let rec=0,appr=0,intent=0,text=null,up=true;
 if(v.won){
  if(v.stop){rec+=v.early?1.8:1.2;appr+=1;intent+=1;p.koRun=(p.koRun??0)+1;text=p.koRun>=3?`${p.koRun} stoppages in a row: getting a name as a puncher`:v.early?`Knocked out ${on} inside three rounds: the clip went round`:`Stopped ${on}: the public like a finisher`;if(p.koRun>=3){rec+=.8;intent+=1;}}
  else{p.koRun=0;if(v.kdFor>=2)rec+=.8;
   if(v.close&&(v.exp??50)>=65&&v.perf<50){appr-=1.5;up=false;text=`A disputed decision over ${on}: not everyone thought ${he} won`;}
   else if(v.ent<45){appr-=1;up=false;text=`A dull points win over ${on} did nothing for the box office`;}}
  if(oppPublic>=62&&(v.exp??50)<=35){rec+=1.5;appr+=1;text=v.stop?`Knocked out ${on}, a name everybody knows: an overnight story`:`Beat ${on}, a name everybody knows, against the odds`;}else if(!text&&oppPublic>=62)text=`Beat ${on}, a name the public know`;
 }else if(v.lost){p.koRun=0;
  if((v.exp??50)<=25&&v.close&&(v.ent>=55||oppPublic>=55)){rec+=1.6;appr+=3;intent+=1;text=`Won fans in defeat against ${on}`;}
  else if((v.exp??50)<=25&&!v.stop&&v.ent>=70){appr+=1.5;text=`A brave losing effort against ${on}`;}
  else if(v.stop){appr-=1.5;intent-=(v.exp??50)>=60?3:1.5;if((v.exp??50)>=60){up=false;text=`Knocked out by ${on}: some of the shine has gone`;}}
 }else{p.koRun=0;if(v.ent>=75){rec+=.6;appr+=1;}}
 if(v.ent>=85&&!v.lost&&!v.stop){rec+=.6;if(!text)text=`A war with ${on} that people are still talking about`;}
 if(rec||appr||intent)FRPublicBump(f,rec,appr,intent);if(text)FRPublicNote(s,f,up,text);
}
function FRAfterBout(s,b){
 const A=s.tables.fighters[b.fighterAId],B=s.tables.fighters[b.fighterBId],out=b.result?.outcome;if(!A||!B||!out||out==='no_contest')return;
 const ta=FRValue(s,A),tb=FRValue(s,B),pa=FRPublic(s,A).score,pb=FRPublic(s,B).score;
 const one=(f,o,tf,to,side,oppPublic)=>{const t=f.trade??(f.trade={v:tf,log:[]}),v=FRBoutView(s,b,side),him=f.sex==='F'?'her':'him';
  if(v.won&&to<tf-18&&!v.title&&!(v.close&&(v.exp??80)>=70)){t.soft=(t.soft??0)+1;FRNote(s,f,t.soft>=3?-1.2:.2,t.soft>=3?`Another soft touch: ${o.lastName} was never going to trouble ${him}`:null);}
  else{t.soft=0;const [d,text]=FRTradeDelta(f,o,tf,to,v);if(d)FRNote(s,f,d,text);}
  try{FRPublicAfter(s,f,o,v,oppPublic);if(typeof STRecord==='function')STRecord(f,v.ent);}catch(err){}};
 one(A,B,ta,tb,'A',pb);one(B,A,tb,ta,'B',pa);
}
function FRDaily(ctx){
 const s=ctx.state;if(!s.player.companyId)return;const w=s.player.reputation??(s.player.reputation={version:1}),day=s.clock.day;
 if(!w.seeded){w.seeded=true;for(const f of Object.values(s.tables.fighters))if(!f.trade&&f.status!=='retired')f.trade={v:FRTradeSeed(s,f),log:[]};for(const b of Object.values(s.tables.bouts))if(b.status==='completed')b.frLogged=true;}
 for(const b of (typeof KORecentBouts==='function'?KORecentBouts(s):Object.values(s.tables.bouts))){if(b.frLogged||b.status!=='completed'||!b.result)continue;b.frLogged=true;try{FRAfterBout(s,b);}catch(err){}}
 // The tipped, the found out and the proven.
 for(const f of Object.values(s.tables.fighters)){const pd=f.prodigy;if(!pd)continue;const t=f.trade??(f.trade={v:FRTradeSeed(s,f),log:[]});
  if(!pd.exposed&&!t.tipped){t.tipped=true;const want=62+PDHash(f.id+':tip')*12;if(t.v<want)FRNote(s,f,want-t.v,'The trade is talking about a generational talent');}
  if(pd.exposed&&!t.exposed){t.exposed=true;FRNote(s,f,-12,'Found out at the first real test');}
  if(pd.proven&&!t.proven){t.proven=true;FRNote(s,f,6,'Proved it against real opposition');}}
 // Out of sight, out of mind.
 if(day%30===0&&!FWNow.on)for(const f of Object.values(s.tables.fighters)){if(f.status!=='active'||!f.trade||f.trade.v<=30)continue;const last=f.condition?.lastBoutDay;if(last!==undefined&&day-last>420)FRNote(s,f,-1,day-last>600?'Long out of the ring: the trade has moved on':null);}
}
// How one camp weighs fighting another man: the risk is his standing in the trade, the reward is his name.
function FRBoutEffect(s,asked,other){
 if(!asked||!other)return {mult:1,line:null};const t=FRValue(s,other),p=FRPublic(s,other).score,to=FRValue(s,asked),name=other.lastName,o=asked.lastName;
 if(t>=to-3&&t>=50&&t-p>=22&&p<40)return {mult:+Math.min(1.25,1.08+(t-p-22)*.006).toFixed(3),line:`${name} is the fight nobody wants: dangerous, and not enough of a name to make the risk worth it. ${o}’s camp want paying for it.`};
 if(p>=45&&p-t>=18&&to>=t-6)return {mult:.92,line:`${o}’s camp fancy this one: in the trade ${name} is thought a bigger name than a fighter.`};
 if(p>=62&&p>=FRPublic(s,asked).score+20)return {mult:.96,line:`Sharing a bill with ${name} is worth something to ${o} in itself.`};
 return {mult:1,line:null};
}
// Rival matchmakers steer round the dangerous unknown and towards the beatable name.
function FRAvoid(s,x){const t=FRValue(s,x),p=FRPublic(s,x).score;return t>=50&&t-p>=22&&p<40?-Math.min(6,2+(t-p-22)*.2):p-t>=20&&p>=45?2:0;}
function FRKeen(s,f){return Math.max(.6,Math.min(1.6,1+(FRValue(s,f)-50)/110+(FRPublic(s,f).score-35)/160));}
function FRProfile(s,f){
 const p=FRPublic(s,f).score,t=FRValue(s,f),F=f.sex==='F',he=F?'she':'he',him=F?'her':'him',last=f.lastName,lines=[];let title;
 if(p>=60&&t>=65){title='The real thing';lines.push(`A star the trade respects. ${last} sells tickets and nobody questions the record.`);}
 else if(p>=45&&p-t>=18){title='A name the trade doubts';lines.push(`The public know ${him}; the trade is not convinced. Opponents fancy the job and will take the fight for less. A real win would change the conversation.`);}
 else if(t>=50&&t-p>=22&&p<40){title='Avoided';lines.push(`Rated in the trade and unknown outside it: all risk and no reward for an opponent. Expect camps to ask for more money to face ${him}, and rival matchmakers to look elsewhere.`);}
 else if(t>=65){title='Respected';lines.push(`${last}’s standing in the trade is ahead of ${F?'her':'his'} name with the public. Exposure is what is missing.`);}
 else if(p>=45){title='A ticket-seller';lines.push(`${last} brings a crowd. The trade sees a decent fighter, no more yet.`);}
 else if(p<20&&t<30){title='Unknown quantity';lines.push(`Neither the public nor the trade has a firm view of ${him} yet.`);}
 else{title='A working professional';lines.push(`Known for what ${he} is, by the people who need to know.`);}
 return {title,lines,public:p,trade:Math.round(t)};
}
// ---- UI ----
function FRMeter({label,score,band,note,cls,trend}){return l('div',{class:'fr-meter',children:[l('div',{class:'fr-meter-head',children:[l('span',{class:'muted small',children:label}),l('strong',{children:[band,' ',l('small',{class:'muted',children:`${score}/100`}),trend>=1?l('span',{class:'rl-up',children:' ▲'}):trend<=-1?l('span',{class:'rl-down',children:' ▼'}):null]})]}),l('div',{class:'rl-meter','aria-hidden':'true',children:l('i',{style:{width:score+'%'},class:cls})}),note&&l('small',{class:'muted',children:note})]});}
function FRCard({fighterId}){
 const s=Se();if(!s)return null;const f=s.tables.fighters[fighterId];if(!f||f.status==='retired')return null;const pub=FRPublic(s,f),tr=FRTrade(s,f),prof=FRProfile(s,f),plan=typeof PSNoteFor==='function'?PSNoteFor(s,f):null,plog=(f.pub?.log??[]).slice(-3).reverse();
 return l('section',{class:'fr-card','data-testid':'reputation-card',children:[l('div',{class:'am-head',children:[l('span',{class:'ci-kicker',children:'REPUTATION'}),l('strong',{children:prof.title})]}),
  l('div',{class:'fr-meters',children:[
   l('div',{children:[l(FRMeter,{label:'With the public',score:pub.score,band:pub.label,cls:'warm',note:`Sells tickets${pub.mood?'; '+pub.mood:''}. Moved by knockouts, drama and names.`}),plog.length>0&&l('ul',{class:'rl-log fr-log','data-testid':'public-log',children:plog.map((x,i)=>l('li',{children:[l('span',{class:x.up?'rl-up':'rl-down',children:x.up?'▲':'▼'}),l('span',{children:x.t}),l('small',{class:'muted',children:Q(x.d,'short')})]},i))})]}),
   l('div',{children:[l(FRMeter,{label:'In the boxing world',score:tr.score,band:tr.label,cls:tr.score>=50?'warm':'mid',trend:tr.trend,note:'Acted on by matchmakers, rivals and other camps. Moved by who he fights and how it goes against expectations.'.replace(' he ',f.sex==='F'?' she ':' he ')}),tr.log.length>0&&l('ul',{class:'rl-log fr-log','data-testid':'trade-log',children:tr.log.slice(0,3).map((x,i)=>l('li',{children:[l('span',{class:x.v>=0?'rl-up':'rl-down',children:(x.v>=0?'+':'')+x.v}),l('span',{children:x.t}),l('small',{class:'muted',children:Q(x.d,'short')})]},i))})]})]}),
  l('p',{class:'small',children:prof.lines[0]}),typeof STLine==='function'&&l(STLine,{fighterId}),
  plan&&l('p',{class:'small fr-plan','data-testid':'style-note',children:[l('strong',{children:plan.head+' '}),plan.text]})]});
}
function FRCell({fighterId,kind}){const s=Se();const f=s?.tables.fighters[fighterId];if(!f)return null;const v=kind==='public'?FRPublic(s,f).score:Math.round(FRValue(s,f));return l('span',{title:kind==='public'?FRPublic(s,f).label:FRBand(FRTradeBands,v),children:v});}
