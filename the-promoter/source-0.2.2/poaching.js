// Poaching (0.2.2). Rival promoters come for your fighters, the way they do.
//  - Late in a contract a rival puts terms to the camp. Nearly always the camp comes back to you first: match it,
//    beat it, or offer a little less with the fights he actually wants. Then the fighter decides. Money counts, but so
//    do how he feels about you, how big each promoter is, promises you can be trusted to keep, and whether he wants
//    to move at all. Now and then a camp that has gone cold on you does not come back to you at all.
//  - In the middle of a contract a rival cannot take him, so they bid for him. You can sell, refuse, ask for more,
//    or refuse and improve his deal. He has a view on that too.
//  - Promises made to keep him are real engine promises: they appear on the Promises screen and breaking them costs.
// The engine's own late-contract approaches (several rivals opening talks at once) are replaced by this one process.
const PCPromises={
 title_shot:{label:'A title fight within 12 months',kind:'title_shot_effort',days:365,short:'a title fight inside a year'},
 step_up:{label:'A real step-up opponent within 6 months',kind:'opponent_level',days:183,short:'a real step-up fight inside six months'},
 headline:{label:'Top of the bill within 8 months',kind:'headline_slot',days:243,short:'top of the bill'},
 home:{label:'A show in the home city within 9 months',kind:'hometown_show',days:274,short:'a home-city show'},
 active:{label:'Three fights in the next 12 months',kind:'activity_level',days:365,short:'three fights in a year',params:{minBouts:3}},
 tv:{label:'A televised card within 9 months',kind:'broadcast_exposure',days:274,short:'a televised card'}
};
const PCWorth={title_shot:{legacy:17,money:6,security:3,journeyman:4},step_up:{legacy:10,money:4,security:0,journeyman:1},headline:{legacy:6,money:6,security:3,journeyman:3},home:{legacy:3,money:3,security:8,journeyman:5},active:{legacy:4,money:6,security:9,journeyman:9},tv:{legacy:6,money:8,security:3,journeyman:3}};
function PCData(s){return s.player.poaching??{version:1,fighters:{}};}
function PCWrite(s){return s.player.poaching??(s.player.poaching={version:1,installedDay:s.clock.day,fighters:{}});}
function PCEntry(s,fid){const w=PCWrite(s);return w.fighters[fid]??(w.fighters[fid]={});}
function PCLive(s,fid){return PCData(s).fighters?.[fid]?.live;}
function PCLeaving(s,fid){return PCData(s).fighters?.[fid]?.leaving;}
function PCRound(v){const step=v>=5e6?100000:v>=5e5?10000:5000;return Math.max(step,Math.round(v/step)*step);}
function PCMoney(s,v){return U({amount:Math.round(v),currency:s.reportingCurrency});}
function PCPro(f){const F=f.sex==='F';return {he:F?'she':'he',him:F?'her':'him',his:F?'her':'his',He:F?'She':'He'};}
function PCCountry(s,f){return s.tables.cities[f.residenceCityId]?.countryId??f.nationalityCountryIds?.[0];}
function PCCurrent(s,f,k){const d=k.terms.data,cur=s.reportingCurrency;let purse=0;try{purse=Ue(s,d.minPurse,cur).amount;}catch(e){purse=d.minPurse?.amount??0;}return {purse,bonus:0,bouts:Math.max(1,d.minBoutsPerYear??2),years:Math.max(.25,((k.endDay??s.clock.day)-s.clock.day)/365)};}
function PCAnnual(p){return p.purse*Math.max(1,p.bouts)+(p.bonus??0)/Math.max(1,p.years);}
function PCCtx(s,f){
 const cid=s.player.companyId,d=AMDrive(s,f),prof=typeof SRProfile==='function'?SRProfile(f):null,tr=HBTraits(s,f);let rel,griev=[];try{rel=gi(s,f.id,cid);}catch(e){}try{griev=Qn(f,cid);}catch(e){}
 return {d,prof,tr,trust:rel?.trust??50,score:RLScore(s,f.id)??50,loyalty:prof?.loyalty??f.personality?.loyalty??50,griev,mw:({money:1,journeyman:.9,security:.75,legacy:.55}[d.drive]??.8)*((prof?.money??0)>=85?1.1:1)};
}
function PCWorthOf(key,c){if(!key||!PCPromises[key])return 0;let v=PCWorth[key][c.d.drive]??3;if(key==='headline')v+=((c.tr.ego??50)-50)*.08;if(key==='home')v+=((c.tr.home??50)-50)*.12;return Math.max(0,v);}
// How far he believes you. Trust earns it; a broken promise still on the books nearly kills it.
function PCCredYou(s,f,key,c){let v=Math.max(.35,Math.min(1.15,c.trust/60));if(c.griev.some(g=>String(g.key).startsWith('promise:')))v*=.4;if(key==='title_shot'){const st=APStanding(s,s.tables.companies[s.player.companyId]);let ranked=false;try{ranked=!!LGBestRank(s,f.id);}catch(e){}if(!ranked&&st<40)v*=.65;}return v;}
function PCCredThem(s,rival){return Math.max(.55,Math.min(1.1,.45+APStanding(s,rival)/100))*.9;}
// The decision. Positive means he stays. Every part is kept so the outcome can be explained in plain words.
function PCDecide(s,f,rival,theirs,yours,seedDay,noNoise){
 const c=PCCtx(s,f),cid=s.player.companyId,me=s.tables.companies[cid],parts=[],add=(k,v)=>{if(Math.abs(v)>=.05)parts.push({k,v});};
 const ratio=Math.max(1,PCAnnual(yours))/Math.max(1,PCAnnual(theirs));
 add('money',Math.max(-60,Math.min(60,c.mw*100*Math.log(ratio))));
 add('rel',(c.score-50)*.42);
 add('loyal',(c.loyalty-50)*.14+4);
 if(c.griev.length)add('griev',-Math.min(18,c.griev.length*6));
 add('stand',Math.max(-14,Math.min(14,(APStanding(s,me)-APStanding(s,rival))*.22*(c.d.drive==='legacy'?1.3:1))));
 if(yours.promise)add('promise',PCWorthOf(yours.promise,c)*PCCredYou(s,f,yours.promise,c));
 if(theirs.pitch)add('pitch',-PCWorthOf(theirs.pitch,c)*PCCredThem(s,rival));
 const fc=PCCountry(s,f);if(rival.countryId!==fc&&me.countryId===fc&&(c.tr.home??50)>=60)add('home',5);else if(rival.countryId===fc&&me.countryId!==fc)add('home',-4);
 try{const r=RVInterest(s,f.id);if(r&&r.company.id===rival.id)add('ear',-3);}catch(e){}
 const kk=Ft(s,f.id),idle=s.clock.day-Math.max(f.condition?.lastBoutDay??0,kk?.startDay??0,PCData(s).installedDay??s.clock.day);if(idle>=180)add('idle',-Math.min(8,(idle-150)/30));
 const base=parts.reduce((a,p)=>a+p.v,0),noise=noNoise?0:(PDHash(f.id+':pcn:'+seedDay)-.5)*10;if(!noNoise)add('feel',noise);
 return {D:base+noise,base,stay:base+noise>=0,ratio,parts,ctx:c};
}
// The same decision in words.
function PCWhy(s,f,rival,theirs,yours,res){
 const p=PCPro(f),last=f.lastName,rn=rival.shortName??rival.name,pct=Math.round(Math.abs(res.ratio-1)*100),stay=res.stay,T={
  money:v=>v>0?(pct>=3?`You offered about ${pct}% more than ${rn}.`:'The money was as good as theirs.'):(pct>=3?`${rn} offered about ${pct}% more money.`:'The money was close.'),
  rel:v=>v>=5?`${last} likes working with you.`:v>0?`${last} gets on well enough with you.`:v<=-5?`Things have been cool between you and ${last}.`:`There is no great warmth between you and ${last}.`,
  loyal:v=>v>0?`${last} is not the type to move for the sake of it.`:`Loyalty has never been ${last}’s strong suit.`,
  griev:()=>`The open grievance with you was not forgotten.`,
  stand:v=>v>0?`You are the bigger promoter, and ${p.he} knows it.`:`${rival.name} are the bigger outfit and offered the bigger stage.`,
  promise:()=>`Your promise of ${PCPromises[yours.promise]?.short??'better fights'} counted for a lot.`,
  pitch:()=>`${rn} promised ${PCPromises[theirs.pitch]?.short??'bigger fights'}.`,
  home:v=>v>0?`${last} did not want to uproot.`:`${rn} are on ${p.his} doorstep.`,
  ear:()=>`${rn} had been working on the camp for months.`,
  idle:()=>`${p.He} has been sitting idle and blames you for it.`,
  feel:v=>v>0?'In the end it came down to a feeling, and it went your way.':'In the end it came down to a feeling, and it went against you.'};
 const flipped=(res.base>=0)!==(res.D>=0),sorted=res.parts.filter(x=>x.k!=='feel'||flipped).sort((a,b)=>Math.abs(b.v)-Math.abs(a.v)),fav=sorted.filter(x=>stay?x.v>0:x.v<0).slice(0,2),against=sorted.filter(x=>stay?x.v<0:x.v>0).slice(0,1);
 const lines=fav.map(x=>T[x.k]?.(x.v)).filter(Boolean);if(against.length&&T[against[0].k])lines.push((stay?'It nearly went the other way: ':'In your favour: ')+T[against[0].k](against[0].v));
 return lines;
}
// What the camp lets slip before you answer, and what your people think it will take.
function PCRead(s,f,rival,theirs){
 const c=PCCtx(s,f),p=PCPro(f),last=f.lastName,lines=[];
 lines.push({money:`For ${last} this is about the money. Fall short and ${p.he} goes.`,legacy:`${last} cares more about the fights than the cheque. The right promise would count for a lot.`,security:`${last} would rather not move. Regular work and familiar surroundings matter more than a headline number.`,journeyman:`${last} goes where the work is. Guaranteed fights matter most.`}[c.d.drive]);
 lines.push(c.score>=72?`${p.He} likes you, and would rather stay if it is close.`:c.score>=58?`${p.He} gets on well with you, which helps a little if it is close.`:c.score<=45?`${p.He} has no reason to do you a favour.`:`${p.He} has no strong feelings about you either way.`);
 const cur=PCDecide(s,f,rival,theirs,{...theirs,pitch:undefined,promise:undefined},0,true),nonMoney=cur.base-(cur.parts.find(x=>x.k==='money')?.v??0),need=Math.exp(-nonMoney/(c.mw*100));
 const est=need<=.9?`Your people think ${p.he} would stay for a little less than their money, perhaps ${Math.round(need*100)}% of it.`:need<=1.03?'Your people think matching it should be enough.':need<=1.2?`Your people think you would have to beat it by about ${Math.ceil((need-1)*100/5)*5}%, or put the right fights on the table.`:`Your people think money alone would have to be ${Math.ceil((need-1)*100/5)*5}% over theirs. The right promise would close some of that.`;
 return {lines,est,need,drive:c.d.drive,best:Object.keys(PCPromises).sort((a,b)=>PCWorthOf(b,c)-PCWorthOf(a,c))[0]};
}
function PCPreview(s,fid,yours){const live=PCLive(s,fid),f=s.tables.fighters[fid],rival=live&&s.tables.companies[live.companyId];if(!live||!f||!rival)return null;const r=PCDecide(s,f,rival,live.terms,yours,live.day,true);return {D:r.base,verdict:r.base>=6?'likely':r.base>-6?'close':'unlikely'};}
// ---- The rival's side ----
function PCPickRival(s,f,need){
 const cid=s.player.companyId,fc=PCCountry(s,f),day=s.clock.day;try{const r=RVInterest(s,f.id);if(r&&r.company.status==='active')return r.company;}catch(e){}
 const list=Object.values(s.tables.companies).filter(c=>c.id!==cid&&!c.isPlayer&&c.status==='active'&&at(s,c.id)>=need);if(!list.length)return null;
 const score=c=>(c.countryId===fc?24:0)+APStanding(s,c)*.6+PDHash(c.id+':pc:'+f.id+':'+Math.floor(day/30))*30;return list.sort((a,b)=>score(b)-score(a)||(a.id<b.id?-1:1))[0];
}
function PCKeen(s,f){let v=Math.max(.15,Math.min(1.3,(Re(f)-45)/35));if(f.prodigy&&!f.prodigy.exposed)v*=1.8;if((f.titleIds?.length??0)>0)v*=1.3;const age=Bt(f.dob,s.clock.day);if(age>=34)v*=.5;const form=(f.record?.formLog??[]).slice(-3);if(form.length>=2&&form.every(x=>x.r==='L'))v*=.5;if(typeof FRKeen==='function')v*=FRKeen(s,f);if(typeof MGShop==='function')v*=MGShop(s,f);if(typeof RTRivalEdge==='function')v*=RTRivalEdge(s);return Math.min(2.4,v);}
function PCBuildOffer(s,f,k,rival){
 const cur=s.reportingCurrency,now=PCCurrent(s,f,k),market=SRMarket(s,f,cur)||now.purse,keen=Math.min(1,PCKeen(s,f)/1.5),h=PDHash(f.id+':pco:'+rival.id+':'+s.clock.day),c=PCCtx(s,f),st=APStanding(s,rival),fc=PCCountry(s,f);
 const purse=PCRound(Math.max(now.purse*(1.1+keen*.35+h*.15),market*(.8+keen*.45+h*.1))),bonus=PCRound(Math.max(market*(.2+keen*.5)*(0.7+st/140),now.purse*.25));
 let pitch;const roll=PDHash(f.id+':pcp:'+rival.id);if(roll>.22){pitch={legacy:st>=40?'title_shot':'step_up',money:roll>.6?'tv':undefined,security:rival.countryId===fc?'home':'active',journeyman:'active'}[c.d.drive];}
 return {purse,bonus,bouts:c.d.drive==='security'||c.d.drive==='journeyman'?Math.max(3,now.bouts):Math.max(2,Math.min(3,now.bouts)),years:h>.5?3:2,pitch};
}
function PCValue(s,f){let v={value:0,star:false};try{v=CS(s,f.id,s.reportingCurrency);}catch(e){}return Math.round(v.value*.5*(v.star?1.5:1));}
function PCChance(s,f,k){
 const day=s.clock.day,left=(k.endDay??day+999)-day,score=RLScore(s,f.id)??50;let p=left<=60?.35:left<=180?.12:left<=365?.02:.012;p*=PCKeen(s,f);
 p*=score<=35?1.9:score<=45?1.4:score>=86?.45:score>=72?.7:1;try{if(RVInterest(s,f.id))p*=2.2;}catch(e){}try{if(Qn(f,s.player.companyId).length)p*=1.4;}catch(e){}return Math.min(.8,p);
}
function PCTermsLine(s,t){return `${PCMoney(s,t.purse)} minimum a fight, ${PCMoney(s,t.bonus)} on signing, ${t.bouts} fight${t.bouts===1?'':'s'} a year for ${Math.round(t.years)} year${Math.round(t.years)===1?'':'s'}`;}
// Start an approach. Returns the kind started, for tests.
function PCStart(ctx,f,k,rival,opts={}){
 const s=ctx.state,cid=s.player.companyId,day=s.clock.day,e=PCEntry(s,f.id),left=(k.endDay??day+999)-day,name=oe(s,f.id),last=f.lastName,p=PCPro(f),terms=opts.terms??PCBuildOffer(s,f,k,rival),who=RVSpokesman(s,rival),w=PCWrite(s);w.lastStart=day;
 const kind=opts.kind??(left<=180?'offer':'bid');
 if(kind==='offer'){
  const score=RLScore(s,f.id)??50,secret=opts.secret??((score<=38&&PDHash(f.id+':pcs:'+day)<.6)||PDHash(f.id+':pcs2:'+day)<.06);
  if(secret){const now=PCCurrent(s,f,k),res=PCDecide(s,f,rival,terms,now,day);
   if(res.stay){e.last={day,outcome:'turned_down',companyId:rival.id};RLNote(ctx,f.id,{trust:1},`Turned down ${rival.shortName??rival.name} without asking you for anything`);ut(s,{category:'contract',priority:'normal',title:`${name} turned down ${rival.shortName??rival.name}`,body:[`${rival.name} made an approach: ${PCTermsLine(s,terms)}. ${last} said no without coming to you.`,...PCWhy(s,f,rival,terms,now,res),`The contract still ends on ${Q(k.endDay,'short')}. They will be back.`],refs:{fighterId:f.id},actions:[{key:'open',label:'Open the fighter',route:`/fighter/${f.id}`}]});return 'turned_down';}
   PCAgreeLeave(ctx,f,k,rival,terms,[`The camp did not come back to you first. That says how things stand between you.`,...PCWhy(s,f,rival,terms,now,res)]);return 'secret';}
  const deadline=Math.max(day+3,Math.min(day+14,(k.endDay??day+30)-2));e.live={kind:'offer',companyId:rival.id,terms,day,deadline};const read=PCRead(s,f,rival,terms);
  ut(s,{category:'contract',priority:'high',title:`${rival.shortName??rival.name} have made ${name} an offer`,body:[`${who} has put terms to the camp: ${PCTermsLine(s,terms)}${terms.pitch?', with '+PCPromises[terms.pitch].short+' promised':''}. ${last}’s deal with you ends on ${Q(k.endDay,'short')}.`,`The camp has come to you first. You have until ${Q(deadline,'short')} to match it, beat it, or offer something they cannot.`,...read.lines,read.est],refs:{fighterId:f.id},actions:[{key:'match',label:'Match it',command:{type:'RespondToPoach',payload:{fighterId:f.id,mode:'match'}}},{key:'beat',label:'Beat it by 10%',command:{type:'RespondToPoach',payload:{fighterId:f.id,mode:'beat'}}},{key:'open',label:'Make your own offer',route:`/fighter/${f.id}?poach=1`},{key:'none',label:'Offer nothing',command:{type:'RespondToPoach',payload:{fighterId:f.id,mode:'none'}}}]});
  return 'offer';}
 // A bid for a fighter in mid-contract.
 const base=Math.max(PCValue(s,f),Math.round(PCCurrent(s,f,k).purse*.5)),keen=Math.min(1,PCKeen(s,f)/1.5),fee=opts.fee??PCRound(base*(.75+keen*.6)),max=PCRound(fee*(1.1+PDHash(f.id+':pcm:'+day)*.3)),view=PCBidView(s,f,k,rival,terms,day);
 e.live={kind:'bid',companyId:rival.id,terms,fee,max,day,deadline:day+10,view:view.key};
 ut(s,{category:'contract',priority:'high',title:`${rival.shortName??rival.name} bid ${PCMoney(s,fee)} for ${name}`,body:[`${who} wants to buy ${last} out of the ${Math.round(left/30)} months left on the contract and has offered you ${PCMoney(s,fee)}. They have told the camp what they would pay: ${PCTermsLine(s,terms)}${terms.pitch?', with '+PCPromises[terms.pitch].short+' promised':''}.`,view.text,`You have until ${Q(day+10,'short')}. The contract is yours: ${p.he} cannot go unless you agree.`],refs:{fighterId:f.id},actions:[{key:'accept',label:`Sell for ${PCMoney(s,fee)}`,command:{type:'AnswerBid',payload:{fighterId:f.id,answer:'accept'}}},{key:'more',label:'Ask for more',command:{type:'AnswerBid',payload:{fighterId:f.id,answer:'more'}}},{key:'reject',label:'Turn it down',command:{type:'AnswerBid',payload:{fighterId:f.id,answer:'reject'}}},{key:'raise',label:'Turn it down and improve the deal',command:{type:'AnswerBid',payload:{fighterId:f.id,answer:'reject_raise'}}}]});
 return 'bid';
}
function PCBidView(s,f,k,rival,terms,day){const res=PCDecide(s,f,rival,terms,PCCurrent(s,f,k),day,true),p=PCPro(f),last=f.lastName;res.base+=8;
 if(res.base<-10)return {key:'wants',text:`${last} wants the move. ${p.He} has seen the numbers and will take it badly if you stand in the way.`};
 if(res.base>2)return {key:'happy',text:`${last} is happy where ${p.he} is and has not asked to go. Selling would hurt.`};
 return {key:'torn',text:`${last} is torn. ${p.He} will go along with whatever you decide, and remember how you handled it.`};}
function PCAgreeLeave(ctx,f,k,rival,terms,why){
 const s=ctx.state,e=PCEntry(s,f.id),day=s.clock.day,left=(k.endDay??day)-day,name=oe(s,f.id),booked=AMBooked(s,f.id),fee=left>=30?PCRound(Math.max(PCValue(s,f)*.35,PCCurrent(s,f,k).purse*.25)):0;
 e.live=undefined;e.leaving={companyId:rival.id,terms,agreedDay:day,endDay:k.endDay,fee:fee>0&&at(s,rival.id)>=fee*2?fee:0};e.last={day,outcome:'leaving',companyId:rival.id};
 try{Ye(ctx,{headline:`${name} to join ${rival.shortName??rival.name}`,body:[`${name} has agreed terms with ${rival.name} and will leave ${s.tables.companies[s.player.companyId].name} when the current contract ends on ${Q(k.endDay,'short')}.`],kind:'announcement',refs:{fighterIds:[f.id],companyIds:[rival.id]},countryId:rival.countryId});}catch(err){}
 ut(s,{category:'contract',priority:'high',title:`${name} is leaving for ${rival.shortName??rival.name}`,body:[`${f.lastName} has agreed to join ${rival.name} when the contract ends on ${Q(k.endDay,'short')}: ${PCTermsLine(s,terms)}.`,...why,e.leaving.fee?`${rival.shortName??rival.name} will pay ${PCMoney(s,e.leaving.fee)} to take ${PCPro(f).him} now instead of waiting.${booked?' That can happen once the fight already booked is out of the way.':''}`:`Until then the contract stands and ${PCPro(f).he} fights for you.`],refs:{fighterId:f.id},actions:[...(e.leaving.fee&&!booked?[{key:'sell',label:`Let ${PCPro(f).him} go now for ${PCMoney(s,e.leaving.fee)}`,command:{type:'SellNow',payload:{fighterId:f.id}}}]:[]),{key:'open',label:'Open the fighter',route:`/fighter/${f.id}`}]});
}
// Hand a fighter over to the rival: end your contract, sign theirs.
function PCTransfer(ctx,f,rival,terms,reason){
 const s=ctx.state,k=Ft(s,f.id);if(k&&k.parties.some(x=>x.kind==='company'&&x.id===s.player.companyId))Nl(ctx,k,reason,k.endDay!==undefined&&k.endDay<=s.clock.day+1?'expiry':'release');
 if(Ft(s,f.id))return false;
 for(const pr of Object.values(s.tables.promises)){if(pr.makerId!==s.player.companyId||pr.recipientId!==f.id||!['proposed','active','acknowledged','at_risk'].includes(pr.status))continue;pr.status='withdrawn';pr.resolvedDay=s.clock.day;pr.history.push({day:s.clock.day,status:'withdrawn',note:`Lapsed when ${f.lastName} left for ${rival.name}.`});try{Ve(s,'promiseId',pr.id,v=>v.kind==='promise_deadline');}catch(err){}}
 const rc=rival.reportingCurrency??s.reportingCurrency,conv=v=>({amount:Math.max(0,Math.round(Ue(s,{amount:Math.round(v),currency:s.reportingCurrency},rc).amount)),currency:rc});
 cK(ctx,rival,f,{durationDays:Math.round(terms.years)*365,minBoutsPerYear:terms.bouts,minPurse:conv(terms.purse),signingBonus:conv(terms.bonus),exclusive:true});
 if(terms.pitch&&PCPromises[terms.pitch]){const pr=PCPromises[terms.pitch];try{Fl(ctx,{makerId:rival.id,recipientId:f.id,commitment:{kind:pr.kind,params:{fighterId:f.id,...(pr.params??{}),...(terms.pitch==='home'?{cityId:f.hometownCityId??f.residenceCityId}:{})},text:pr.label},firm:true,deadlineDay:s.clock.day+pr.days,consent:true});}catch(err){}}
 return true;
}
function PCKeep(ctx,f,k,rival,yours){
 const s=ctx.state,cid=s.player.companyId,day=s.clock.day,cur=s.reportingCurrency,d=k.terms.data,kc=d.minPurse?.currency??cur,name=oe(s,f.id),years=Math.max(1,Math.round(yours.years));
 d.minPurse={amount:Math.round(Ue(s,{amount:Math.round(yours.purse),currency:cur},kc).amount),currency:kc};d.minBoutsPerYear=yours.bouts;d.durationDays=Math.max(d.durationDays??0,(k.endDay??day)-(k.startDay??day)+years*365);d.minBouts=Math.max(1,Math.round(yours.bouts*years));
 k.endDay=Math.max(k.endDay??0,day+years*365);k.history.push({day,kind:'amended',note:`Renewed for ${years} year${years===1?'':'s'} after an approach from ${rival.name}.`});
 ae(s,'contract_expiry',k.endDay,{contractId:k.id,phase:'expiry'});if(k.endDay-60>day)ae(s,'contract_expiry',k.endDay-60,{contractId:k.id,phase:'renewal_window'});
 if(yours.bonus>0){const ob=qn(s,{kind:'signing_bonus',from:{kind:'company',id:cid},to:{kind:'fighter',id:f.id},amount:{amount:Math.round(yours.bonus),currency:cur},dueDay:day+30,description:`Renewal bonus for ${name}`,contractId:k.id});k.obligationIds.push(ob.id);}
 try{ctx.emit('ContractExecuted',{actorIds:[cid,f.id],entityIds:[k.id,f.id,cid],payload:{contractId:k.id,renewal:true,endDay:k.endDay},visibility:'private',visibleToCompanyIds:[cid]});}catch(err){}
 if(yours.promise&&PCPromises[yours.promise]){const pr=PCPromises[yours.promise];try{const made=Fl(ctx,{makerId:cid,recipientId:f.id,commitment:{kind:pr.kind,params:{fighterId:f.id,...(pr.params??{}),...(yours.promise==='home'?{cityId:f.hometownCityId??f.residenceCityId}:{})},text:`${pr.label} for ${name}`},firm:true,deadlineDay:day+pr.days,contractId:k.id,consent:true});d.promiseIds=[...(d.promiseIds??[]),made.id];}catch(err){}}
}
function PCResolveOffer(ctx,f,k,rival,yours,mode){
 const s=ctx.state,e=PCEntry(s,f.id),live=e.live,day=s.clock.day,name=oe(s,f.id),last=f.lastName,p=PCPro(f),res=PCDecide(s,f,rival,live.terms,yours,live.day),why=PCWhy(s,f,rival,live.terms,yours,res),active=mode!=='none';
 if(res.stay){e.live=undefined;e.last={day,outcome:'stayed',companyId:rival.id};
  if(active){PCKeep(ctx,f,k,rival,yours);RLNote(ctx,f.id,{trust:4,respect:2,resentment:-2},`Stayed with you and turned down ${rival.shortName??rival.name}`);
   ut(s,{category:'contract',priority:'normal',title:`${name} is staying`,body:[`${last} has turned down ${rival.name} and signed your terms: ${PCTermsLine(s,yours)}${yours.promise?', and your promise of '+PCPromises[yours.promise].short:''}. The contract now runs to ${Q(k.endDay,'short')}.`,...why,yours.promise?'The promise is on the Promises screen with its deadline. Keep it.':''].filter(Boolean),refs:{fighterId:f.id},actions:[{key:'open',label:'Open the fighter',route:`/fighter/${f.id}`}]});ctx.note?.(`${name} stays.`);}
  else{RLNote(ctx,f.id,{trust:1},`Turned down ${rival.shortName??rival.name} though you offered nothing new`);ut(s,{category:'contract',priority:'normal',title:`${name} turned down ${rival.shortName??rival.name}`,body:[`You offered nothing new and ${last} stayed anyway.`,...why,`The contract still ends on ${Q(k.endDay,'short')}. Renew it before somebody comes back.`],refs:{fighterId:f.id},actions:[{key:'open',label:'Open the fighter',route:`/fighter/${f.id}`}]});ctx.note?.(`${name} turned them down.`);}
  return 'stayed';}
 // Close enough that the camp gives you one more say.
 if(active&&res.D>=-5&&!live.lastChance){live.lastChance=true;live.deadline=Math.max(live.deadline,Math.min(day+5,(k.endDay??day+30)-1));const c=res.ctx,tip=c.d.drive==='money'?'A little more money would do it.':c.d.drive==='legacy'?`It is not about the money for ${p.him}. The right fight would do it.`:'A little more of either would do it.';
  ut(s,{category:'contract',priority:'high',title:`${name}: it is close`,body:[`${last} is leaning towards ${rival.name}, but only just. The camp will hear one more offer from you before ${Q(live.deadline,'short')}.`,tip,...why],refs:{fighterId:f.id},actions:[{key:'open',label:'Make a final offer',route:`/fighter/${f.id}?poach=1`}]});ctx.note?.(`${name} is leaning towards ${rival.shortName??rival.name}. You have one more say.`);return 'last_chance';}
 if(active&&res.ratio<.85&&!yours.promise)RLNote(ctx,f.id,{trust:-3,resentment:2},`Felt undervalued: you offered well short of ${rival.shortName??rival.name}`);
 PCAgreeLeave(ctx,f,k,rival,live.terms,why);ctx.note?.(`${name} has chosen ${rival.shortName??rival.name}.`);return 'leaving';
}
function PCYours(s,f,k,live,c){
 const t=live.terms,cur=s.reportingCurrency,amt=m=>m?Math.round(Ue(s,m,cur).amount):0;
 if(c.mode==='match')return {purse:t.purse,bonus:t.bonus,bouts:t.bouts,years:t.years};
 if(c.mode==='beat')return {purse:PCRound(t.purse*1.1),bonus:PCRound(t.bonus*1.1),bouts:t.bouts,years:t.years};
 if(c.mode==='custom')return {purse:amt(c.minPurse),bonus:amt(c.signingBonus),bouts:Number(c.minBoutsPerYear)||t.bouts,years:Number(c.years)||t.years,promise:PCPromises[c.promise]?c.promise:undefined};
 return PCCurrent(s,f,k);
}
function PCDaily(ctx){
 const s=ctx.state,cid=s.player.companyId;if(!cid)return;const w=PCWrite(s),day=s.clock.day,company=s.tables.companies[cid];
 // Fighters who have agreed to go.
 for(const [fid,e] of Object.entries(w.fighters)){const f=s.tables.fighters[fid];if(!f){delete w.fighters[fid];continue;}
  if(e.leaving){const rival=s.tables.companies[e.leaving.companyId],k=Ft(s,fid),mine=k?.parties.some(x=>x.kind==='company'&&x.id===cid);
   if(!rival||rival.status!=='active'||f.status==='retired'||(f.promoterCompanyId&&f.promoterCompanyId!==cid)){e.leaving=undefined;continue;}
   if(mine&&(k.endDay??0)>e.leaving.endDay+1){e.leaving=undefined;continue;}
   if(!mine||day>=(k.endDay??day)-1){let ok=false;try{ok=PCTransfer(ctx,f,rival,e.leaving.terms,`Joined ${rival.name} at the end of the contract`);}catch(err){}e.leaving=undefined;e.last={day,outcome:'left',companyId:rival.id};if(ok)ut(s,{category:'contract',priority:'normal',title:`${oe(s,fid)} has joined ${rival.shortName??rival.name}`,body:[`The contract ended and ${f.lastName} is now with ${rival.name}.`],refs:{fighterId:fid}});}
   continue;}
  const live=e.live;if(!live)continue;const rival=s.tables.companies[live.companyId],k=Ft(s,fid),mine=k?.parties.some(x=>x.kind==='company'&&x.id===cid);
  if(!rival||!mine||f.status==='retired'){e.live=undefined;continue;}
  if(day<live.deadline)continue;
  if(live.kind==='offer'){try{PCResolveOffer(ctx,f,k,rival,PCCurrent(s,f,k),'none');}catch(err){e.live=undefined;}if(e.live){e.live.deadline=day;try{PCAgreeLeave(ctx,f,k,rival,live.terms,['You did not come back in time.']);}catch(err){e.live=undefined;}}}
  else{e.live=undefined;e.last={day,outcome:'lapsed',companyId:rival.id};if(live.view==='wants'){RLNote(ctx,f.id,{trust:-3,resentment:3},`You let the bid from ${rival.shortName??rival.name} lapse without a word`);try{APEntry(s,fid).rival={companyId:rival.id,day,why:'bid'};}catch(err){}}
   ut(s,{category:'contract',priority:'low',title:`${rival.shortName??rival.name} have withdrawn their bid for ${oe(s,fid)}`,body:['You did not answer in time and they have moved on.'],refs:{fighterId:fid}});}
 }
 // New approaches: one fighter in turn, never two in a fortnight.
 if(w.lastStart!==undefined&&day-w.lastStart<14)return;
 for(const fid of company?.rosterFighterIds??[]){const f=s.tables.fighters[fid];if(!f||f.status!=='active')continue;if((day+Math.floor(PDHash(fid+':pcd')*14))%14!==0)continue;
  const k=Ft(s,fid);if(!k||k.endDay===undefined||!k.parties.some(x=>x.kind==='company'&&x.id===cid))continue;const e=w.fighters[fid]??{},left=k.endDay-day;
  if(e.live||e.leaving||left<4)continue;if(day-(k.startDay??0)<120||day-(w.installedDay??0)<21)continue;
  if(e.last&&day-e.last.day<(left<=60?45:left<=180?90:180))continue;
  if(left>180&&AMBooked(s,fid))continue;
  if(PDHash(fid+':pc:'+day)>=PCChance(s,f,k))continue;
  const now=PCCurrent(s,f,k),rival=PCPickRival(s,f,Math.round(now.purse*2+PCValue(s,f)));if(!rival)continue;
  try{PCStart(ctx,f,k,rival);}catch(err){}
  break;}
}
// Ordinary renewal talks wait while a rival's offer is on the table.
function PCGate(s,f){const e=PCData(s).fighters?.[f.id];if(!e||f.promoterCompanyId!==s.player.companyId)return null;
 if(e.leaving){const c=s.tables.companies[e.leaving.companyId];return `${f.lastName} has agreed to join ${c?.name??'another promoter'} when the contract ends and will not reopen talks.`;}
 if(e.live){const c=s.tables.companies[e.live.companyId];return e.live.kind==='offer'?`${f.lastName}’s camp is weighing an offer from ${c?.name??'a rival'}. Answer that from the fighter page first.`:`${c?.name??'A rival'} have a bid on the table for ${f.lastName}. Answer that first.`;}
 return null;}
function PCRegister(){
 ke('RespondToPoach',{validate(s,c){const f=s.tables.fighters[c.fighterId],live=f&&PCLive(s,f.id);if(!f||!live||live.kind!=='offer')return [SFError('There is no rival offer to answer.')];const k=Ft(s,f.id);if(!k)return [SFError('The contract has already ended.')];
   if(!['match','beat','custom','none'].includes(c.mode))return [SFError('Choose how to respond.')];
   if(c.mode==='custom'){for(const key of ['minPurse','signingBonus'])if(!c[key]||!Number.isSafeInteger(c[key].amount)||c[key].amount<0)return [SFError('Enter whole amounts for the purse and the bonus.')];if(!(c.minBoutsPerYear>=1&&c.minBoutsPerYear<=6)||!(c.years>=1&&c.years<=4))return [SFError('Choose one to six fights a year for one to four years.')];}
   if(c.mode!=='none'){const y=PCYours(s,f,k,live,c);if(y.bonus>at(s,s.player.companyId))return [SFError(`You do not have ${PCMoney(s,y.bonus)} for the bonus.`)];}
   return [];},
  apply(ctx,c){const s=ctx.state,f=s.tables.fighters[c.fighterId],live=PCLive(s,f.id),k=Ft(s,f.id),rival=s.tables.companies[live.companyId];PCResolveOffer(ctx,f,k,rival,PCYours(s,f,k,live,c),c.mode);}});
 ke('AnswerBid',{validate(s,c){const f=s.tables.fighters[c.fighterId],live=f&&PCLive(s,f.id);if(!f||!live||live.kind!=='bid')return [SFError('There is no bid to answer.')];if(!['accept','reject','more','reject_raise'].includes(c.answer))return [SFError('Choose an answer.')];
   if(c.answer==='accept'&&AMBooked(s,f.id))return [SFError(`${f.lastName} is booked to fight. The sale can go through once that is out of the way.`)];if(c.answer==='more'&&live.asked)return [SFError('You have already asked for more. This is their final figure.')];return [];},
  apply(ctx,c){const s=ctx.state,cid=s.player.companyId,f=s.tables.fighters[c.fighterId],e=PCEntry(s,f.id),live=e.live,rival=s.tables.companies[live.companyId],day=s.clock.day,name=oe(s,f.id),last=f.lastName,p=PCPro(f),rn=rival.shortName??rival.name,k=Ft(s,f.id);
   if(c.answer==='more'){live.asked=true;const ask=PCRound(live.fee*1.25);
    if(ask<=live.max){live.fee=ask;ut(s,{category:'contract',priority:'high',title:`${rn} raise their bid for ${name} to ${PCMoney(s,ask)}`,body:[`They have met your number. It will not go higher.`],refs:{fighterId:f.id},actions:[{key:'accept',label:`Sell for ${PCMoney(s,ask)}`,command:{type:'AnswerBid',payload:{fighterId:f.id,answer:'accept'}}},{key:'reject',label:'Turn it down',command:{type:'AnswerBid',payload:{fighterId:f.id,answer:'reject'}}}]});ctx.note?.(`${rn} have raised the bid to ${PCMoney(s,ask)}.`);return;}
    if(PDHash(f.id+':pcw:'+day)<.55&&live.max>live.fee){live.fee=live.max;ut(s,{category:'contract',priority:'high',title:`${rn}: final bid of ${PCMoney(s,live.max)} for ${name}`,body:['They will not meet your number. This is as far as they go.'],refs:{fighterId:f.id},actions:[{key:'accept',label:`Sell for ${PCMoney(s,live.max)}`,command:{type:'AnswerBid',payload:{fighterId:f.id,answer:'accept'}}},{key:'reject',label:'Turn it down',command:{type:'AnswerBid',payload:{fighterId:f.id,answer:'reject'}}}]});ctx.note?.(`${rn} came up to ${PCMoney(s,live.max)} and no further.`);return;}
    e.live=undefined;e.last={day,outcome:'withdrawn',companyId:rival.id};if(live.view==='wants')RLNote(ctx,f.id,{trust:-3,resentment:3},`You priced ${p.him} out of the move to ${rn}`);ut(s,{category:'contract',priority:'normal',title:`${rn} walk away from ${name}`,body:['They would not pay more and have withdrawn.',live.view==='wants'?`${last} wanted the move and knows why it fell through.`:''].filter(Boolean),refs:{fighterId:f.id}});ctx.note?.(`${rn} have walked away.`);return;}
   if(c.answer==='accept'){const fee=live.fee;e.live=undefined;e.last={day,outcome:'sold',companyId:rival.id};
    if(live.view==='happy'){RLNote(ctx,f.id,{trust:-6,respect:-2,resentment:5},`Sold to ${rn} when ${p.he} wanted to stay`);try{const co=s.tables.companies[cid];if(co?.reputation?.byAudience)co.reputation.byAudience.fighters=Math.max(0,Math.round((co.reputation.byAudience.fighters??40)-1));}catch(err){}}else if(live.view==='wants')RLNote(ctx,f.id,{trust:3,respect:2},`You did not stand in the way of the move to ${rn}`);
    if(PCTransfer(ctx,f,rival,live.terms,`Sold to ${rival.name}`)){qn(s,{kind:'buyout',from:{kind:'company',id:rival.id},to:{kind:'company',id:cid},amount:{amount:Math.round(fee),currency:s.reportingCurrency},dueDay:day+7,description:`Buy-out of ${name}’s contract`});
     ut(s,{category:'contract',priority:'normal',title:`${name} sold to ${rn} for ${PCMoney(s,fee)}`,body:[`${last} is now with ${rival.name}. The ${PCMoney(s,fee)} is due within a week.`,live.view==='happy'?`${p.He} did not want to go. Other fighters notice how a promoter treats the ones who are happy.`:''].filter(Boolean),refs:{fighterId:f.id}});ctx.note?.(`${name} sold for ${PCMoney(s,fee)}.`);}
    return;}
   e.live=undefined;e.last={day,outcome:'rejected',companyId:rival.id};const raise=c.answer==='reject_raise';
   if(raise&&k){const d=k.terms.data;d.minPurse={amount:Math.round(d.minPurse.amount*1.15),currency:d.minPurse.currency};k.history.push({day,kind:'amended',note:`Minimum purse raised 15% after turning down a bid from ${rival.name}.`});}
   if(live.view==='wants'){if(raise)RLNote(ctx,f.id,{trust:-1,resentment:1},`You blocked the move to ${rn}, but put ${p.his} money up`);else{RLNote(ctx,f.id,{trust:-5,resentment:5},`You blocked the move to ${rn}`);try{Sr(ctx,f.id,cid,'blocked_move',`${name} wanted the move to ${rival.name} and was refused.`,40);}catch(err){}}try{APEntry(s,f.id).rival={companyId:rival.id,day,why:'bid'};}catch(err){}}
   else if(live.view==='happy')RLNote(ctx,f.id,raise?{trust:5,respect:3}:{trust:2,respect:1},raise?`You turned down ${rn}’s money and improved ${p.his} deal`:`You turned down ${rn}’s money to keep ${p.him}`);
   else RLNote(ctx,f.id,raise?{trust:4,respect:2}:{trust:-1},raise?`You kept ${p.him} and improved the deal`:`You turned down ${rn} without asking what ${p.he} wanted`);
   ut(s,{category:'contract',priority:'normal',title:`Bid for ${name} turned down`,body:[raise?`${rn} have been told no, and ${last}’s minimum purse goes up by 15%.`:`${rn} have been told no.`,live.view==='wants'?(raise?`${last} wanted the move, but the pay rise took most of the sting out of it.`:`${last} wanted the move and is not happy. Expect it to come up again when the contract does.`):live.view==='happy'?`${last} is pleased you did not sell.`:`${last} has taken it without complaint.`],refs:{fighterId:f.id}});ctx.note?.('Bid turned down.');}});
 ke('SellNow',{validate(s,c){const f=s.tables.fighters[c.fighterId],lv=f&&PCLeaving(s,f.id);if(!f||!lv||!lv.fee)return [SFError('There is no offer to take the fighter early.')];if(AMBooked(s,f.id))return [SFError(`${f.lastName} is booked to fight. The move can happen once that is out of the way.`)];return [];},
  apply(ctx,c){const s=ctx.state,cid=s.player.companyId,f=s.tables.fighters[c.fighterId],e=PCEntry(s,f.id),lv=e.leaving,rival=s.tables.companies[lv.companyId],name=oe(s,f.id);e.leaving=undefined;e.last={day:s.clock.day,outcome:'sold',companyId:rival.id};
   if(PCTransfer(ctx,f,rival,lv.terms,`Released early to ${rival.name}`)){qn(s,{kind:'buyout',from:{kind:'company',id:rival.id},to:{kind:'company',id:cid},amount:{amount:Math.round(lv.fee),currency:s.reportingCurrency},dueDay:s.clock.day+7,description:`Early release of ${name}`});ut(s,{category:'contract',priority:'normal',title:`${name} released early to ${rival.shortName??rival.name}`,body:[`${PCMoney(s,lv.fee)} is due within a week.`],refs:{fighterId:f.id}});ctx.note?.(`${name} released for ${PCMoney(s,lv.fee)}.`);}}});
}
// ---- UI ----
function PCDialog({fighterId,onClose}){
 const s=Se(),store=Te(),live=s?PCLive(s,fighterId):null,f=s?.tables.fighters[fighterId],cur=s?.reportingCurrency,t=live?.terms??{purse:0,bonus:0,bouts:2,years:2};
 const [purse,setPurse]=z({amount:t.purse,currency:cur}),[bonus,setBonus]=z({amount:t.bonus,currency:cur}),[bouts,setBouts]=z(String(t.bouts)),[years,setYears]=z(String(Math.round(t.years))),[promise,setPromise]=z('');if(!s||!f||!live||live.kind!=='offer')return null;
 const rival=s.tables.companies[live.companyId],yours={purse:Number(purse?.amount)||0,bonus:Number(bonus?.amount)||0,bouts:Number(bouts),years:Number(years),promise:promise||undefined},pv=PCPreview(s,fighterId,yours),c=PCCtx(s,f),pct=Math.round((PCAnnual(yours)/Math.max(1,PCAnnual(t))-1)*100);
 const go=async()=>{const r=await store.execute({type:'RespondToPoach',fighterId,mode:'custom',minPurse:purse,signingBonus:bonus,minBoutsPerYear:Number(bouts),years:Number(years),promise:promise||undefined});if(r.ok)onClose();};
 return l(Yt,{open:true,onClose,title:`Your offer to ${oe(s,fighterId)}`,size:'sm',testid:'poach-dialog',footer:l(V,{children:[l('button',{class:'btn',onClick:onClose,children:'Cancel'}),l('button',{class:'btn btn-primary','data-testid':'poach-send',disabled:store.busy.value,onClick:go,children:'Put it to the camp'})]}),children:[
  l('p',{class:'small muted',children:`${rival.name} have offered ${PCTermsLine(s,t)}${t.pitch?', with '+PCPromises[t.pitch].short+' promised':''}.`}),
  l(Pi,{label:'Minimum purse per fight',currency:cur,value:purse,onChange:setPurse,testid:'poach-purse'}),l(Pi,{label:'Bonus for re-signing, due in 30 days',currency:cur,value:bonus,onChange:setBonus,testid:'poach-bonus'}),
  l(Oe,{label:'Fights a year guaranteed',value:bouts,onChange:setBouts,options:[1,2,3,4,5,6].map(n=>({value:String(n),label:String(n)}))}),l(Oe,{label:'Length',value:years,onChange:setYears,options:[1,2,3,4].map(n=>({value:String(n),label:n+(n===1?' year':' years')}))}),
  l(Oe,{label:'A promise, on the record',value:promise,testid:'poach-promise',onChange:setPromise,options:[{value:'',label:'No promise: money only'},...Object.entries(PCPromises).map(([k,v])=>({value:k,label:v.label+(PCWorthOf(k,c)>=9?' (matters to this fighter)':'')}))]}),
  promise&&l('p',{class:'small muted',children:'A promise is binding in the way that matters: it goes on the Promises screen with a deadline, and breaking it costs you far more than keeping it would have.'}),
  l('div',{class:'pc-read pc-'+(pv?.verdict??'close'),'data-testid':'poach-read',children:[l('strong',{children:pv?.verdict==='likely'?'Should be enough':pv?.verdict==='close'?'Touch and go':'Unlikely to be enough'}),l('span',{children:` · ${pct===0?'the same money as theirs':pct>0?pct+'% more money than theirs':Math.abs(pct)+'% less money than theirs'}${promise?', plus the promise':''}. Your people’s read, not a guarantee.`})]})]});
}
function PCCard({fighterId,route}){
 const s=Se(),store=Te(),[dlg,setDlg]=z(()=>typeof location!=='undefined'&&/poach=1/.test(location.hash));if(!s)return null;const f=s.tables.fighters[fighterId];if(!f||f.promoterCompanyId!==s.player.companyId)return null;const e=PCData(s).fighters?.[fighterId];if(!e)return null;const p=PCPro(f),busy=store.busy.value;
 if(e.leaving){const rival=s.tables.companies[e.leaving.companyId],booked=AMBooked(s,fighterId);return l('section',{class:'pc-card pc-leaving','data-testid':'poach-card',children:[l('div',{class:'am-head',children:[l('span',{class:'ci-kicker',children:'LEAVING'}),l('strong',{children:`Joins ${rival?.name??'another promoter'} on ${Q(e.leaving.endDay,'short')}`})]}),l('p',{class:'small',children:`Terms agreed with them: ${PCTermsLine(s,e.leaving.terms)}. Until then the contract stands and ${p.he} fights for you.`}),e.leaving.fee>0&&l('div',{class:'btn-row',children:[l('button',{class:'btn btn-sm','data-testid':'poach-sell-now',disabled:busy||booked,title:booked?'Booked to fight: after that':undefined,onClick:()=>store.execute({type:'SellNow',fighterId}),children:`Let ${p.him} go now for ${PCMoney(s,e.leaving.fee)}`})]})]});}
 const live=e.live;if(!live)return null;const rival=s.tables.companies[live.companyId],t=live.terms,k=Ft(s,fighterId);if(!rival||!k)return null;const now=PCCurrent(s,f,k);
 const table=l('table',{class:'pc-table',children:[l('thead',{children:l('tr',{children:[l('th',{}),l('th',{children:rival.shortName??rival.name}),l('th',{children:'With you now'})]})}),l('tbody',{children:[l('tr',{children:[l('th',{children:'Minimum purse'}),l('td',{children:PCMoney(s,t.purse)}),l('td',{children:PCMoney(s,now.purse)})]}),l('tr',{children:[l('th',{children:'On signing'}),l('td',{children:PCMoney(s,t.bonus)}),l('td',{children:'—'})]}),l('tr',{children:[l('th',{children:'Fights a year'}),l('td',{children:t.bouts}),l('td',{children:now.bouts})]}),l('tr',{children:[l('th',{children:'Length'}),l('td',{children:`${Math.round(t.years)} years`}),l('td',{children:`ends ${Q(k.endDay,'short')}`})]}),l('tr',{children:[l('th',{children:'Promised'}),l('td',{children:t.pitch?PCPromises[t.pitch].short:'money only'}),l('td',{children:'—'})]})]})]});
 if(live.kind==='offer'){const read=PCRead(s,f,rival,t),send=mode=>store.execute({type:'RespondToPoach',fighterId,mode});
  return l('section',{class:'pc-card','data-testid':'poach-card',children:[l('div',{class:'am-head',children:[l('span',{class:'ci-kicker',children:live.lastChance?'RIVAL OFFER · YOUR FINAL SAY':'RIVAL OFFER'}),l('strong',{children:`${rival.name} want ${f.lastName}`}),l('span',{class:'lg-tag inj',children:`answer by ${Q(live.deadline,'short').replace(/ \d{4}$/,'')}`})]}),table,
   l('ul',{class:'sr-lines',children:[...read.lines.map((x,i)=>l('li',{children:x},i)),l('li',{children:l('strong',{children:read.est})})]}),
   l('div',{class:'btn-row',children:[l('button',{class:'btn btn-sm btn-primary','data-testid':'poach-match',disabled:busy,onClick:()=>send('match'),children:'Match it'}),l('button',{class:'btn btn-sm','data-testid':'poach-beat',disabled:busy,onClick:()=>send('beat'),children:'Beat it by 10%'}),l('button',{class:'btn btn-sm','data-testid':'poach-custom',disabled:busy,onClick:()=>setDlg(true),children:'Your own offer, or a promise…'}),l('button',{class:'btn btn-sm btn-ghost','data-testid':'poach-none',disabled:busy,onClick:()=>send('none'),children:'Offer nothing'})]}),
   dlg&&l(PCDialog,{fighterId,onClose:()=>setDlg(false)})]});}
 const view=live.view==='wants'?`${f.lastName} wants the move.`:live.view==='happy'?`${f.lastName} is happy here and has not asked to go.`:`${f.lastName} is torn and will remember how you handle it.`,ans=answer=>store.execute({type:'AnswerBid',fighterId,answer});
 return l('section',{class:'pc-card','data-testid':'poach-card',children:[l('div',{class:'am-head',children:[l('span',{class:'ci-kicker',children:'BID RECEIVED'}),l('strong',{children:`${rival.name} offer you ${PCMoney(s,live.fee)} for ${f.lastName}`}),l('span',{class:'lg-tag inj',children:`answer by ${Q(live.deadline,'short').replace(/ \d{4}$/,'')}`})]}),l('p',{class:'small',children:[l('strong',{children:view}),` The contract is yours: ${p.he} cannot go unless you agree. What they have told the camp they would pay:`]}),table,
  l('div',{class:'btn-row',children:[l('button',{class:'btn btn-sm','data-testid':'bid-accept',disabled:busy||AMBooked(s,fighterId),title:AMBooked(s,fighterId)?'Booked to fight: after that':undefined,onClick:()=>ans('accept'),children:`Sell for ${PCMoney(s,live.fee)}`}),l('button',{class:'btn btn-sm','data-testid':'bid-more',disabled:busy||live.asked,title:live.asked?'This is their final figure':undefined,onClick:()=>ans('more'),children:'Ask for more'}),l('button',{class:'btn btn-sm','data-testid':'bid-reject',disabled:busy,onClick:()=>ans('reject'),children:'Turn it down'}),l('button',{class:'btn btn-sm btn-primary','data-testid':'bid-raise',disabled:busy,onClick:()=>ans('reject_raise'),children:'Turn it down and raise the purse 15%'})]})]});
}
function PCTag({fighterId}){const s=Se();const e=s?PCData(s).fighters?.[fighterId]:null;if(!e)return null;if(e.leaving)return l('span',{class:'lg-tag inj',title:'Has agreed to join another promoter when the contract ends',children:'leaving'});if(e.live)return l('span',{class:'lg-tag inj',title:e.live.kind==='offer'?'A rival has made an offer: answer it':'A rival has bid for this fighter: answer it',children:e.live.kind==='offer'?'rival offer':'bid in'});return null;}
