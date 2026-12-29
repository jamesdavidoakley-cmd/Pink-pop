// Rival promoters have opinions (0.2.2). They talk about your fighters in public, and to your fighters in private.
// A fighter who changes weight to avoid their champion is "running"; one who blames the scales for a loss is making
// excuses; one who steps up for a second belt gets credit. A prospect kept on soft opposition "would be in an eliminator
// by now with us", and that call to the camp is remembered when his contract comes up.
function RVCompanyOf(s,fid){const f=s.tables.fighters[fid];return f?.promoterCompanyId?s.tables.companies[f.promoterCompanyId]:null;}
function RVPick(s,opts={}){
 const cid=s.player.companyId,prefer=opts.fighterId?RVCompanyOf(s,opts.fighterId):null;if(prefer&&prefer.id!==cid&&prefer.status==='active')return prefer;
 const country=opts.countryId??s.tables.companies[cid]?.countryId,list=Object.values(s.tables.companies).filter(c=>c.id!==cid&&c.status==='active');
 const score=c=>(c.countryId===country?20:0)+(c.standing?.score??30);return list.sort((a,b)=>score(b)-score(a)||(a.id<b.id?-1:1))[0]??null;
}
function RVSpokesman(s,c){const p=c?.principalPersonId?s.tables.people[c.principalPersonId]:null;return p?`${p.firstName} ${p.lastName} of ${c.name}`:(c?.name??'A rival promoter');}
function RVMarkets(f,fn){const m=f.popularity?.byMarket;if(!m)return;for(const k of Object.keys(m))fn(m[k]);}
// kind: ducking | excuse | credit | held_back | rushed | refused_move | special
function RVSay(ctx,kind,d){
 const s=ctx.state,f=d.fighter,cid=s.player.companyId;if(!f)return;const own=f.promoterCompanyId===cid,name=`${f.firstName} ${f.lastName}`,last=f.lastName,he=f.sex==='F'?'she':'he',his=f.sex==='F'?'her':'his',him=f.sex==='F'?'her':'him';
 const rival=d.company??RVPick(s,{fighterId:d.aboutId,countryId:f.nationalityCountryIds?.[0]});if(!rival)return;const who=RVSpokesman(s,rival),about=d.aboutId?oe(s,d.aboutId):'the champion';
 let headline,quote,effect='';const cl=v=>Math.max(0,Math.min(100,Math.round(v)));
 if(kind==='ducking'){headline=`"${last} is running from ${about}"`;quote=`"${last} has seen what ${about} does to people and found a new weight class. Good luck to ${him}."`;RVMarkets(f,m=>{m.approval=cl((m.approval??50)-3);});effect='Some of the public agree. It fades if the move ends with a title.';if(typeof FRNote==='function')FRNote(s,f,-3,`Changed weight rather than face ${about}`);}
 else if(kind==='excuse'){headline=`"${last} lost to the better fighter"`;quote=`"${he[0].toUpperCase()+he.slice(1)} lost to a better fighter on the night. The scales had nothing to do with it, and changing weight will not change that."`;RVMarkets(f,m=>{m.approval=cl((m.approval??50)-2);});effect='A few columnists take the same line.';if(typeof FRNote==='function')FRNote(s,f,-1.5,'Blamed the scales for a defeat');}
 else if(kind==='credit'){headline=`${last} earns respect for stepping up`;quote=`"Fair play. Going up to chase another belt is a real fighter’s move. We would make that fight."`;RVMarkets(f,m=>{m.approval=cl((m.approval??50)+2);m.recognition=cl((m.recognition??10)+1);});effect='It plays well with the hardcore audience.';if(typeof FRNote==='function')FRNote(s,f,2.5,'Stepped up in weight to chase another belt');}
 else if(kind==='held_back'){headline=`"${last} is being held back"`;quote=`"A talent like that should be in an eliminator by now. If ${he} were with us ${he} would be."`;effect=`${rival.name} have made sure the camp heard it.`;}
 else if(kind==='rushed'){headline=`"Too much, too soon" for ${last}`;quote=`"That was too much, too soon, and it is on the promoter, not the kid."`;try{const co=s.tables.companies[f.promoterCompanyId];if(co?.reputation?.byAudience){for(const k of ['fighters','managers'])co.reputation.byAudience[k]=cl((co.reputation.byAudience[k]??40)-1);}}catch(e){}effect='Managers of other prospects have noticed.';}
 else if(kind==='refused_move'){headline=`${rival.name} circle ${last}`;quote=`"A fighter should box where ${he} is comfortable. We would not stand in ${his} way."`;effect=`It was said in public, and repeated to ${his} manager in private.`;}
 else if(kind==='refused_fight'){headline=`"${last} wants no part of ${about}"`;quote=`"We made the offer. ${last}’s side do not want the fight. People can draw their own conclusions."`;effect='It is being called ducking.';}
 else if(kind==='special'){headline=`${last} announces ${f.sex==='F'?'herself':'himself'}`;quote=`"That is a special talent. Everyone in the business saw the same thing tonight."`;RVMarkets(f,m=>{m.recognition=cl((m.recognition??10)+6);m.approval=cl((m.approval??50)+3);});effect='Every promoter with money now has the name written down.';}
 else return;
 try{Ye(ctx,{headline,body:[`${who}: ${quote}`],kind:'announcement',refs:{fighterIds:[f.id]},countryId:f.nationalityCountryIds?.[0]});}catch(e){}
 if(own){ut(s,{category:'press',priority:kind==='held_back'||kind==='refused_move'?'normal':'low',title:headline,body:[`${who}: ${quote}`,effect],refs:{fighterId:f.id}});
  if(kind==='held_back'||kind==='refused_move'){try{const e=APEntry(s,f.id);e.rival={companyId:rival.id,day:s.clock.day,why:kind};RLNote(ctx,f.id,{trust:-1,resentment:1},`${rival.name} have been in the camp’s ear`);}catch(err){}}}
}
// An active rival approach to one of your own fighters: used at renewal and shown on his page.
function RVInterest(s,fid){try{const r=APData(s).fighters?.[fid]?.rival;if(!r||s.clock.day-r.day>240)return null;const c=s.tables.companies[r.companyId];return c?{company:c,day:r.day,why:r.why}:null;}catch(e){return null;}}
function RVInterestNote({fighterId}){const s=Se();if(!s)return null;const f=s.tables.fighters[fighterId];if(!f||f.promoterCompanyId!==s.player.companyId)return null;const r=RVInterest(s,fighterId);if(!r)return null;
 return l(Me,{kind:'warning',children:`${r.company.name} have been in touch with ${f.lastName}’s camp since ${Q(r.day,'short')}. It will show when the contract comes up: expect ${f.sex==='F'?'her':'him'} to ask for more, and to listen to them if things are cool between you.`});}
// A rival who has been in the camp's ear makes the renewal dearer, more so if things are cool between you.
function RVAdjustRenewal(s,n,party,d){try{if(n?.subject?.kind!=='promotional'||party?.kind!=='fighter'||n.initiatorCompanyId!==s.player.companyId)return;const f=s.tables.fighters[party.id];if(!f||f.promoterCompanyId!==s.player.companyId)return;const r=RVInterest(s,f.id);if(!r)return;
 const score=typeof RLScore==='function'?(RLScore(s,f.id)??50):50,mult=score<45?1.22:score<58?1.14:1.07,k=d.reservation;if(k.minPurse)k.minPurse=Math.round(k.minPurse*mult);if(k.signingBonus)k.signingBonus=Math.round(k.signingBonus*mult);if(score<45)d.patience=Math.max(10,Math.round((d.patience??50)*.8));
 d.factors.push(`${r.company.name} have told ${f.lastName}’s camp what they would pay. The asking price reflects it${score<45?', and the camp is in no mood to wait':''}.`);}catch(err){}}
