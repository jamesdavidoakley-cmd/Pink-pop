// Human demands (0.2.2). Fighters, real and fictional, negotiate bouts like people: ego wants a proper hall and the
// top of the bill, money-first camps start high, homebodies charge to travel and take less at home, ambition discounts
// a real step up, a man brought in to lose prices it in, and an undisciplined fighter charges for short notice.
// Everything derives from the fighter's own personality, needs, stature and (for notable real fighters) authored profile.
// It shapes the camp's reservation in talks you open; it never signs or refuses anything by itself.
function HBClamp(v,lo=0,hi=100){return Math.max(lo,Math.min(hi,v));}
function HBTraits(s,f){
 const p=f.personality??{},n=f.needs??{},prof=typeof SRProfile==='function'?SRProfile(f):null;let tier='prospect';try{tier=SRTier(s,f);}catch(e){}
 const stature={world_champion:1,star:1,world_contender:.7,regional_champion:.45,domestic_contender:.35,comeback:.4,veteran:.25,gatekeeper:.2}[tier]??.1;
 const ego=HBClamp(Math.round(.35*(p.assertiveness??50)+.25*(p.embarrassmentSensitivity??50)+.2*(prof?.media??p.mediaComfort??50)+.2*(prof?.ambition??p.ambition??50)+stature*18-8));
 const money=HBClamp(Math.round(prof?.money??(.6*(n.money??50)+.4*(p.financialSecurityNeed??50))));
 const home=HBClamp(Math.round(55-((prof?.travel??p.travelOpenness??50)-50)*.9+((n.hometownExposure??35)-35)*.4+((n.homeLife??30)-30)*.4));
 return {tier,stature,ego,money,home,ambition:prof?.ambition??p.ambition??50,discipline:prof?.discipline??p.discipline??50,risk:p.riskAppetite??50,progression:n.progression??50,confidence:f.condition?.confidence??55,wins:f.record?.wins??0,losses:f.record?.losses??0};
}
function HBCityMaxCap(s,cityId){let c=TYHalls.get(s.tables.venues);if(!c||c.d!==s.clock.day)TYHalls.set(s.tables.venues,c={d:s.clock.day,m:{}});return c.m[cityId]??=HBCityMaxCap0(s,cityId);}
function HBCityMaxCap0(s,cityId){let m=0;for(const v of Object.values(s.tables.venues)){if(v.cityId!==cityId)continue;for(const id of v.configurationIds){const c=s.tables.venueConfigurations[id];if(c&&c.sellableCapacity>m)m=c.sellableCapacity;}}return m;}
// The smallest hall this fighter thinks is worthy of them in this city.
function HBStageNeed(s,f,cityId){
 const t=HBTraits(s,f);let need={world_champion:4000,star:5000,world_contender:1800,regional_champion:900,domestic_contender:700,comeback:800}[t.tier]??0;
 if(need)need*=.6+t.ego/100*.8;else if(t.ego>=85&&t.wins>=8)need=700;else if(t.ego>=75&&t.wins>=10&&t.losses<=1)need=450;
 const rec=f.popularity?.byMarket?.[`city:${cityId}`]?.recognition??0;if(rec>=50)need=Math.max(need,rec*20);
 const max=cityId?HBCityMaxCap(s,cityId):0;if(max)need=Math.min(need,Math.round(max*.9));
 return Math.round(need/50)*50;
}
function HBEventCap(s,event){const c=event?s.tables.venueConfigurations[event.venueConfigurationId]:null;return c?.sellableCapacity;}
// ctx: {event?, cityId, day, opponentId, cap?} -> {mult, lines[], need, billingMin, travel, advance, tags[]}
function HBDemands(s,f,ctx){
 const t=HBTraits(s,f),name=f.lastName||f.firstName,he=f.sex==='F'?'she':'he',his=f.sex==='F'?'her':'his',him=f.sex==='F'?'her':'him',lines=[],tags=[];let mult=1;
 const cityId=ctx.event?.cityId??ctx.cityId,cap=ctx.cap??HBEventCap(s,ctx.event),need=HBStageNeed(s,f,cityId);
 // 1. The stage
 if(need>0){
  tags.push(`wants a ${need.toLocaleString()}+ hall`);
  if(cap===undefined)lines.push(`${name} expects a hall of at least ${need.toLocaleString()} seats. Book smaller and it will cost you, in the purse or in the relationship.`);
  else if(cap<need*.5){const m=1.25+.25*t.ego/100;mult*=m;lines.push(`${name} does not box in ${cap.toLocaleString()}-seat halls. ${he[0].toUpperCase()+he.slice(1)} thinks ${need.toLocaleString()} is the least a fighter of ${his} standing deserves, and wants paying for the indignity.`);}
  else if(cap<need*.85){mult*=1.1;lines.push(`${name} thinks a ${cap.toLocaleString()}-seat hall is small for ${him}; ${he} had ${need.toLocaleString()} in mind.`);}
  else if(cap>=need*1.5&&t.ego>=60){mult*=.97;lines.push(`${name} likes the size of the stage.`);}
 }
 // 2. Money
 if(t.money>=80){mult*=1.12;tags.push('money first');lines.push(`${name} is in this for the money and ${his} camp starts every negotiation high.`);}
 else if(t.money>=65)mult*=1.05;
 else if(t.money<=30){mult*=.95;tags.push('not about the money');lines.push(`${name} is not chasing the last pound; the fight matters more than the fee.`);}
 // 3. Home and away
 const eventCity=cityId,eventCountry=s.tables.cities[eventCity]?.countryId,homeCountry=s.tables.cities[f.residenceCityId]?.countryId??f.nationalityCountryIds?.[0];
 const atHome=eventCity&&(eventCity===f.hometownCityId||eventCity===f.residenceCityId),abroad=eventCountry&&homeCountry&&eventCountry!==homeCountry;let travel=false;
 if(atHome&&(t.home>=60||(f.needs?.hometownExposure??0)>=50)){mult*=.92;lines.push(`${name} is boxing in front of ${his} own people and will take a little less for it.`);}
 else if(abroad&&t.home>=65){mult*=1.15;travel=true;tags.push('hates to travel');lines.push(`${name} does not like to travel. Getting ${him} on a plane costs extra, with flights and hotel for the whole team.`);}
 else if(!atHome&&!abroad&&t.home>=75){mult*=1.05;lines.push(`${name} would rather box at home; a few hours up the motorway is still an away day to ${him}.`);}
 // 4. What the opponent means to them
 const o=ctx.opponentId?s.tables.fighters[ctx.opponentId]:null;
 if(o){const diff=Re(o)-Re(f);
  if(diff>=12&&(t.risk<=40||t.confidence<45)){mult*=1.2;tags.push('opponent money');lines.push(`${name} knows ${he} is being brought in to lose and prices it accordingly.`);}
  else if(diff>=6&&t.ambition>=75){mult*=.92;lines.push(`${name} wants this fight. Ambition is doing some of your negotiating for you.`);}
  else if(diff<=-10&&t.ambition>=80&&t.progression>=55){mult*=1.08;lines.push(`${name} sees nothing to gain from this opponent. A pointless fight costs more.`);}
 }
 // 5. Nerves
 if(t.confidence<40){mult*=1.05;lines.push(`${name}’s camp is nervous at the moment and wants to be paid to take the risk.`);}
 // 6. Notice
 const days=(ctx.day??ctx.event?.day??s.clock.day+60)-s.clock.day;
 if(days<28&&t.discipline<45){mult*=1.15;tags.push('poor in short camps');lines.push(`${name} is not a fighter who lives in the gym. ${days} days’ notice costs extra.`);}
 else if(days<21&&t.discipline<80){mult*=1.1;lines.push(`${days} days is short notice; the camp wants a premium.`);}
 else if(days<28&&t.discipline>=80)lines.push(`${name} is always in shape; short notice does not worry ${him}.`);
 // 6b. The scales: boxing outside the usual division
 if(ctx.boutWeightKg&&ctx.boutWeightKg<900){const own=s.tables.divisions[f.condition?.weight?.campaignDivisionId]?.limitKg;if(own&&own<900){
  const att=typeof AMWeight==='function'?AMWeight(s,f).attitude:'open';
  if(ctx.boutWeightKg-own>1.5){if(att==='wants_up'){mult*=.97;tags.push('wants the higher weight');lines.push(`${name} has wanted to box at the higher weight; this suits ${him}.`);}else if(att==='settled'){mult*=1.12;tags.push('moving up');lines.push(`${name} is settled in ${his} own division and does not want to give away size. It costs more.`);}else{mult*=1.05;tags.push('moving up');lines.push(`${name} is coming up in weight to face a bigger ${f.sex==='F'?'woman':'man'} and wants a little more for it.`);}}
  else if(own-ctx.boutWeightKg>1.5){const m=att==='wants_up'?1.2:att==='wants_down'?1:t.discipline<50?1.12:1.08;mult*=m;if(att==='wants_down'){tags.push('wants the lower weight');lines.push(`${name} wants to box at the lower weight anyway.`);}else{tags.push('boiling down');lines.push(att==='wants_up'?`${name} is already struggling to make ${his} own weight. Boiling down further costs a lot more, if the camp agrees at all.`:`${name} has to boil down to make this weight${t.discipline<50?', and '+he+' is not a disciplined dieter':''}. It costs extra.`);}}
 }}
 // 6c. What the fight means for the career, and how the two of you get on
 try{if(typeof AMBoutEffect==='function'){const am=AMBoutEffect(s,f,ctx);mult*=am.mult;lines.push(...am.lines);}}catch(err){}
 try{if(typeof RLEffect==='function'&&f.promoterCompanyId!==s.player.companyId){const rl=RLEffect(s,f.id);if(rl.mult!==1){mult*=rl.mult;if(rl.line)lines.push(rl.line);}}}catch(err){}
 // 7. The bill
 let billingMin=0;
 if(t.ego>=85&&t.stature>=.35){billingMin=3;tags.push('top of the bill only');lines.push(`${name} goes on last or next to last. ${he[0].toUpperCase()+he.slice(1)} will not be anyone’s supporting act.`);}
 else if(t.ego>=70&&t.wins>=10&&t.losses===0){billingMin=2;lines.push(`${name} is unbeaten and knows it; ${he} will not open the show.`);}
 // 8. Cash up front
 let advance=0;if(t.money>=75||t.discipline<=30){advance=t.discipline<=30?25:20;lines.push(`${name} wants ${advance}% of the purse on signing${t.discipline<=30?'; money does not stay long in '+his+' pocket':''}.`);}
 if(t.ego>=80&&!tags.includes('top of the bill only'))tags.push('big ego');
 return {mult:+HBClamp(mult,.8,1.8).toFixed(3),lines,need,cap,billingMin,travel,advance,tags,traits:t};
}
// Engine hook: called from the counterparty builder for bout talks the player opened.
function HBAdjustBout(s,n,party,d){
 try{
  if(!n||n.subject?.kind!=='bout'||party?.kind!=='fighter'||n.initiatorCompanyId!==s.player.companyId)return;
  const f=s.tables.fighters[party.id];if(!f)return;const v=V0(s,n.subject,f.id,n.initiatorCompanyId);
  const h=HBDemands(s,f,{event:v.event,cityId:v.event?.cityId??s.tables.companies[n.initiatorCompanyId]?.homeCityId,day:v.day,opponentId:v.opponentId,boutWeightKg:v.bout?.weightLimitKg});
  const k=d.reservation;
  // The contracted weight belongs to the bout. A fighter from a neighbouring division used to counter with his own
  // division's limit, which the proposal rules then refused to let anyone accept: a dead end. He prices the weight instead.
  if(v.bout?.weightLimitKg!==undefined)k.weightLimitKg=v.bout.weightLimitKg;
  if(h.mult!==1&&k.purse){k.purse=Math.round(k.purse*h.mult);if(d.alternativeValue)d.alternativeValue=Math.round(d.alternativeValue*Math.max(1,h.mult));}
  if(h.billingMin>(k.billing??0)){k.billing=h.billingMin;}
  if(h.travel){k.travelCovered=1;k.accommodationCovered=1;}
  if(h.advance>(k.advancePercent??0))k.advancePercent=h.advance;
  if(h.traits.ego>=80)d.patience=Math.max(10,Math.round((d.patience??50)*.8));
  // Risk and reward: what the other fighter's two reputations do to the price.
  if(typeof FRBoutEffect==='function'&&v.opponentId){const fr=FRBoutEffect(s,f,s.tables.fighters[v.opponentId]);if(fr.mult!==1&&k.purse){k.purse=Math.round(k.purse*fr.mult);if(fr.mult>1&&d.alternativeValue)d.alternativeValue=Math.round(d.alternativeValue*fr.mult);}if(fr.line)d.factors.push(fr.line);}
  // A rivalry between the two, and any rematch clause being asked of this fighter.
  if(typeof GRBoutEffect==='function'&&v.opponentId){const gr=GRBoutEffect(s,f,s.tables.fighters[v.opponentId]);if(gr.mult!==1&&k.purse){k.purse=Math.round(k.purse*gr.mult);if(gr.mult>1&&d.alternativeValue)d.alternativeValue=Math.round(d.alternativeValue*gr.mult);}if(gr.line)d.factors.push(gr.line);
   if(v.event?.quickFight?.rematchClause?.for===v.opponentId&&k.purse){k.purse=Math.round(k.purse*1.08);d.factors.push(`${f.lastName}’s camp want a little more for agreeing to a rematch clause.`);}}
  if(h.lines.length){if(h.mult>1.02)d.factors.push(`All told, ${f.lastName}’s camp is asking about ${Math.round((h.mult-1)*100)}% more than the plain market figure.`);else if(h.mult<.98)d.factors.push(`All told, ${f.lastName}’s camp will take about ${Math.round((1-h.mult)*100)}% less than the plain market figure.`);d.factors.push(...h.lines);}
 }catch(err){}
}
// A fighter who signed without knowing the hall, then finds it is half the size he expected, takes it personally.
function HBDaily(ctx){
 const s=ctx.state;if(!s.player.companyId)return;const cid=s.player.companyId;
 for(const e of Object.values(s.tables.events)){
  if(e.promoterCompanyId!==cid||e.day<=s.clock.day||['cancelled','completed','in_progress'].includes(e.status))continue;const cap=HBEventCap(s,e);if(cap===undefined)continue;
  for(const id of e.boutIds){const b=s.tables.bouts[id];if(!b||!(b.agreementA&&b.agreementB)||['cancelled','no_contest'].includes(b.status))continue;b.humanStage=b.humanStage??{};
   for(const [fid,purse,oid] of [[b.fighterAId,b.purseA,b.fighterBId],[b.fighterBId,b.purseB,b.fighterAId]]){
    if(b.humanStage[fid])continue;const f=s.tables.fighters[fid];if(!f)continue;const need=HBStageNeed(s,f,e.cityId);if(!need||cap>=need*.5){continue;}
    b.humanStage[fid]={day:s.clock.day,need,cap};
    let paid=false;try{const m=FPMarket(s,fid,oid,e.id,b.scheduledRounds);paid=!!(m&&purse&&pe(s,cid,purse)>=pe(s,cid,m)*1.2);}catch(err){}
    if(paid)continue;
    try{ye(ctx,fid,cid,{trust:-4,resentment:4});if(f.managerId)ye(ctx,f.managerId,cid,{trust:-2,resentment:2});}catch(err){}
    ut(s,{category:'fighter',priority:'normal',title:`${f.firstName} ${f.lastName} is unhappy with the hall`,body:[`${f.lastName} signed for ${e.name} expecting at least ${need.toLocaleString()} seats. The hall you booked holds ${cap.toLocaleString()}, and ${f.sex==='F'?'she':'he'} has let people know.`,'It is not a breach, but it is remembered: expect a cooler relationship and a harder next negotiation. A bigger hall, or a better purse next time, mends it.'],refs:{fighterId:f.id,eventId:e.id},actions:[{key:'event',label:'Open the show',route:`/event/${e.id}?tab=venue`}]});
   }
  }
 }
}
// UI: what a camp will want, before you pick up the phone.
function HBPreview({fighterId,opponentId,eventId,cityId,day,cap,boutFighterId}){
 const s=Se();if(!s)return null;const f=s.tables.fighters[fighterId];if(!f)return null;const event=eventId?s.tables.events[eventId]:null;
 const boutWeightKg=boutFighterId?s.tables.divisions[s.tables.fighters[boutFighterId]?.condition?.weight?.campaignDivisionId]?.limitKg:undefined;
 const h=HBDemands(s,f,{event,cityId,day,opponentId,cap,boutWeightKg});if(!h.lines.length)return l('div',{class:'hb-preview',children:[l('strong',{children:oe(s,f.id)}),l('span',{class:'muted small',children:' · no special demands; a straightforward camp.'})]});
 return l('div',{class:'hb-preview','data-testid':'human-demands','data-fighter':f.id,children:[l('div',{class:'hb-head',children:[l('strong',{children:oe(s,f.id)}),h.mult>1.02?l('span',{class:'hb-mult up',children:`asks about +${Math.round((h.mult-1)*100)}%`}):h.mult<.98?l('span',{class:'hb-mult down',children:`takes about −${Math.round((1-h.mult)*100)}%`}):null,...h.tags.slice(0,3).map(t=>l('span',{class:'ci-tag',children:t},t))]}),l('ul',{class:'sr-lines',children:h.lines.map((x,i)=>l('li',{children:x},i))})]});
}
