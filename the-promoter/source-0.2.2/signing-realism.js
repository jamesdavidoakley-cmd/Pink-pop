// Signing realism (0.2.2). Football-Manager style: a fighter's stature decides who they will even talk to,
// money can change their mind, and the big names carry an authored personality instead of a random one.
// Three parts: (1) authored profiles for notable real fighters, applied once per fighter; (2) a stature gate on
// promotional offers from the player; (3) stature- and personality-aware counter terms and "their position" lines.
// Dates below are public record (suspensions, jail terms, inactivity). Personalities are authored game estimates.
const SRProfiles={
 // Heavyweights
 'muhammad-ali':{bouts:[2,4],money:75,loyalty:55,exclusive:'reluctant',ambition:95,discipline:60,stability:30,media:99,travel:95,note:'Ali goes where the occasion is biggest; his people pick the stage, not the promoter.'},
 'joe-frazier':{bouts:[2,3],money:60,loyalty:80,exclusive:'fine',ambition:85,discipline:90,stability:75,media:50,note:'Frazier is loyal to the people who brought him up and suspicious of newcomers.'},
 'george-foreman':{bouts:[2,4],money:85,loyalty:50,exclusive:'reluctant',ambition:80,discipline:70,stability:60,media:90,note:'Foreman knows exactly what he is worth and sells himself better than any promoter.'},
 'larry-holmes':{bouts:[2,3],money:85,loyalty:40,exclusive:'reluctant',ambition:80,discipline:80,stability:50,media:60,note:'Holmes has fallen out with promoters before over money and will again.'},
 'mike-tyson':{bouts:[1,2],money:95,loyalty:25,exclusive:'reluctant',ambition:70,discipline:25,stability:20,media:65,travel:70,windows:[{from:'1997-07-09',to:'1999-01-16',kind:'suspended',note:'Licence revoked after the Holyfield rematch; reinstated October 1998, back in the ring January 1999.'}],note:'Tyson fights twice a year at most, wants the biggest cheque in the room, and his camp changes hands when the money moves.'},
 'evander-holyfield':{bouts:[1,2],money:80,loyalty:45,exclusive:'reluctant',ambition:95,discipline:95,stability:50,media:60,note:'Holyfield only wants the fights that matter and will not be tied up for long.'},
 'lennox-lewis':{bouts:[1,2],money:75,loyalty:70,exclusive:'reluctant',ambition:90,discipline:85,stability:60,media:55,travel:90,note:'Lewis is patient, well advised and will not sign with anyone who cannot deliver a world-level date.'},
 'riddick-bowe':{bouts:[2,3],money:80,loyalty:65,exclusive:'fine',ambition:70,discipline:30,stability:40,media:70,note:'Bowe is loyal to his own manager and famously hard to keep in shape between fights.'},
 'tyson-fury':{bouts:[1,2],money:90,loyalty:50,exclusive:'reluctant',ambition:85,discipline:40,stability:25,media:95,windows:[{from:'2016-10-12',to:'2018-06-09',kind:'inactive',note:'Licence relinquished and anti-doping suspension; returned June 2018.'}],note:'Fury wants the circus and the cheque; he announces retirement twice a year and means it once.'},
 'anthony-joshua':{bouts:[1,2],money:85,loyalty:90,exclusive:'fine',ambition:85,discipline:85,stability:85,media:75,note:'Joshua is a company man: one promoter, one broadcaster, properly staged stadium nights.'},
 'deontay-wilder':{bouts:[1,2],money:85,loyalty:70,exclusive:'fine',ambition:80,discipline:60,stability:60,media:70,note:'Wilder wants to be paid like a champion and will sit out rather than take less.'},
 'oleksandr-usyk':{bouts:[1,2],money:55,loyalty:85,exclusive:'fine',ambition:95,discipline:99,stability:80,media:50,travel:95,note:'Usyk is loyal to his team, indifferent to noise and will fight anyone, anywhere, for the right title.'},
 'wladimir-klitschko':{bouts:[2,3],money:60,loyalty:95,exclusive:'fine',ambition:90,discipline:99,stability:90,media:60,note:'The Klitschkos promote themselves; an outside promoter gets a co-promotion at best.'},
 'vitali-klitschko':{bouts:[2,3],money:55,loyalty:95,exclusive:'fine',ambition:85,discipline:95,stability:90,media:60,note:'Vitali runs his own affairs and has a political career waiting.'},
 'david-haye':{bouts:[1,2],money:85,loyalty:55,exclusive:'never',ambition:85,discipline:55,stability:40,media:90,note:'Haye promotes himself and treats other promoters as business partners, not bosses.'},
 'andy-ruiz-jr':{bouts:[1,2],money:85,loyalty:50,exclusive:'reluctant',ambition:60,discipline:25,stability:40,media:60,note:'Ruiz takes the big cheque and is hard to get back into the gym afterwards.'},
 'frank-bruno':{bouts:[2,3],money:70,loyalty:85,exclusive:'fine',ambition:75,discipline:85,stability:85,media:90,note:'Bruno is a national treasure who stays with the team that built him.'},
 'oliver-mccall':{bouts:[2,3],money:85,loyalty:40,exclusive:'reluctant',ambition:60,discipline:15,stability:20,media:40,note:'McCall is a gamble on any given night.'},
 'andrew-golota':{bouts:[2,3],money:70,loyalty:60,exclusive:'fine',ambition:70,discipline:30,stability:40,media:30},
 'shannon-briggs':{bouts:[2,4],money:85,loyalty:40,exclusive:'reluctant',ambition:70,discipline:40,stability:30,media:95},
 'dillian-whyte':{bouts:[1,2],money:85,loyalty:50,exclusive:'reluctant',ambition:75,discipline:60,stability:40,media:70},
 'daniel-dubois':{bouts:[2,3],money:70,loyalty:85,exclusive:'fine',ambition:80,discipline:85,stability:70,media:40},
 'joseph-parker':{bouts:[2,3],money:70,loyalty:80,exclusive:'fine',ambition:80,discipline:80,stability:75,media:60,travel:95},
 // Middleweights and super middles
 'sugar-ray-robinson':{bouts:[5,10],money:90,loyalty:20,exclusive:'never',ambition:90,discipline:60,stability:20,media:95,note:'Robinson negotiates his own purses, fight by fight, and no promoter owns him.'},
 'marvin-hagler':{bouts:[2,3],money:70,loyalty:95,exclusive:'fine',ambition:95,discipline:99,stability:85,media:30,note:'Hagler and the Petronellis are a closed shop; he resents being overlooked and remembers it.'},
 'thomas-hearns':{bouts:[2,3],money:75,loyalty:95,exclusive:'fine',ambition:90,discipline:75,stability:70,media:50,note:'Hearns is Kronk through and through; Steward decides.'},
 'nigel-benn':{bouts:[2,4],money:75,loyalty:40,exclusive:'reluctant',ambition:85,discipline:50,stability:30,media:85,note:'Benn changes promoters when he feels disrespected and says so on television.'},
 'chris-eubank':{bouts:[3,5],money:90,loyalty:60,exclusive:'reluctant',ambition:80,discipline:65,stability:50,media:99,note:'Eubank wants the money, the stage and the last word. A regular defence schedule suits him.'},
 'michael-watson':{bouts:[2,3],money:60,loyalty:70,exclusive:'fine',ambition:80,discipline:85,stability:70,media:50},
 'steve-collins':{bouts:[2,3],money:75,loyalty:50,exclusive:'reluctant',ambition:90,discipline:85,stability:50,media:80},
 'joe-calzaghe':{bouts:[1,3],money:60,loyalty:95,exclusive:'fine',ambition:80,discipline:85,stability:90,media:55,travel:25,note:'Calzaghe stays with his promoter and his father; he does not travel for anything short of a career-defining night.'},
 'bernard-hopkins':{bouts:[1,2],money:85,loyalty:15,exclusive:'never',ambition:95,discipline:99,stability:40,media:75,note:'Hopkins reads every clause, sues when he has to and expects to own a piece of the show.'},
 'roy-jones-jr':{bouts:[1,3],money:85,loyalty:30,exclusive:'never',ambition:85,discipline:70,stability:30,media:80,note:'Jones promotes himself; an outside promoter rents him for a night.'},
 'james-toney':{bouts:[2,4],money:85,loyalty:30,exclusive:'reluctant',ambition:75,discipline:20,stability:25,media:75},
 'gerald-mcclellan':{bouts:[2,4],money:70,loyalty:50,exclusive:'reluctant',ambition:85,discipline:50,stability:40,media:40},
 'gennadiy-golovkin':{bouts:[1,2],money:60,loyalty:85,exclusive:'fine',ambition:85,discipline:95,stability:85,media:45,note:'Golovkin is loyal to his team and wants the biggest names, not the biggest circus.'},
 'canelo-alvarez':{bouts:[1,2],money:99,loyalty:55,exclusive:'never',ambition:95,discipline:90,stability:60,media:65,note:'Canelo is the economy. He picks dates, opponents and partners; promoters bid.'},
 'carl-froch':{bouts:[1,2],money:70,loyalty:80,exclusive:'fine',ambition:90,discipline:90,stability:75,media:70},
 'andre-ward':{bouts:[1,2],money:80,loyalty:35,exclusive:'reluctant',ambition:85,discipline:95,stability:60,media:50,note:'Ward will sit out for a year rather than fight under a contract he dislikes.'},
 'george-groves':{bouts:[1,2],money:75,loyalty:40,exclusive:'reluctant',ambition:85,discipline:80,stability:50,media:75},
 'james-degale':{bouts:[1,2],money:80,loyalty:35,exclusive:'reluctant',ambition:80,discipline:65,stability:45,media:70},
 'david-benavidez':{bouts:[1,2],money:70,loyalty:80,exclusive:'fine',ambition:90,discipline:70,stability:70,media:55},
 'chris-eubank-jr':{bouts:[1,2],money:85,loyalty:30,exclusive:'never',ambition:85,discipline:80,stability:35,media:90,note:'Eubank Jr changes promoters often and negotiates like his father talked.'},
 // Welters and light middles
 'sugar-ray-leonard':{bouts:[1,2],money:90,loyalty:60,exclusive:'never',ambition:90,discipline:80,stability:40,media:99,note:'Leonard is his own promotion. He will do a night with you, not a career.'},
 'roberto-duran':{bouts:[2,5],money:95,loyalty:35,exclusive:'reluctant',ambition:85,discipline:25,stability:20,media:80,note:'Duran needs the money, spends it, and fights often; whoever pays this month has him.'},
 'wilfred-benitez':{bouts:[2,4],money:85,loyalty:40,exclusive:'reluctant',ambition:70,discipline:20,stability:25,media:50},
 'pernell-whitaker':{bouts:[1,2],money:75,loyalty:90,exclusive:'fine',ambition:85,discipline:40,stability:60,media:55},
 'oscar-de-la-hoya':{bouts:[1,2],money:95,loyalty:45,exclusive:'never',ambition:95,discipline:70,stability:50,media:95,note:'De La Hoya wants control of his own career and will build a company to get it.'},
 'felix-trinidad':{bouts:[1,3],money:70,loyalty:90,exclusive:'fine',ambition:90,discipline:80,stability:80,media:60,note:'Trinidad goes where his father and his promoter say; the island comes with him.'},
 'shane-mosley':{bouts:[1,2],money:80,loyalty:40,exclusive:'reluctant',ambition:85,discipline:80,stability:50,media:60},
 'floyd-mayweather-jr':{bouts:[1,2],money:99,loyalty:15,exclusive:'never',ambition:95,discipline:99,stability:40,media:90,windows:[{from:'2012-06-01',to:'2012-08-03',kind:'inactive',note:'Served a jail sentence in Clark County.'}],note:'Mayweather does not sign with promoters. He hires them, takes the gate and keeps the belt.'},
 'manny-pacquiao':{bouts:[1,2],money:80,loyalty:90,exclusive:'fine',ambition:90,discipline:75,stability:60,media:85,travel:99,note:'Pacquiao is loyal to the promoter who made him and brings a nation with him.'},
 'miguel-cotto':{bouts:[1,2],money:75,loyalty:70,exclusive:'fine',ambition:85,discipline:85,stability:70,media:50},
 'antonio-margarito':{bouts:[1,2],money:75,loyalty:70,exclusive:'fine',ambition:80,discipline:70,stability:60,media:40,windows:[{from:'2009-01-24',to:'2010-01-24',kind:'suspended',note:'Licence revoked by California over the hand-wrap incident.'}]},
 'terence-crawford':{bouts:[1,1],money:85,loyalty:45,exclusive:'reluctant',ambition:95,discipline:95,stability:60,media:50,note:'Crawford fights once a year, for the fight he wants, and walks if the promoter cannot deliver it.'},
 'errol-spence-jr':{bouts:[1,1],money:80,loyalty:90,exclusive:'fine',ambition:85,discipline:70,stability:70,media:50},
 'jaron-ennis':{bouts:[1,2],money:70,loyalty:85,exclusive:'fine',ambition:85,discipline:85,stability:75,media:45},
 'kell-brook':{bouts:[1,2],money:75,loyalty:70,exclusive:'fine',ambition:80,discipline:40,stability:60,media:65},
 'amir-khan':{bouts:[1,2],money:85,loyalty:30,exclusive:'reluctant',ambition:80,discipline:55,stability:35,media:85,note:'Khan has had more promoters than trainers; he follows the biggest offer and the biggest name.'},
 'keith-thurman':{bouts:[1,1],money:85,loyalty:70,exclusive:'fine',ambition:70,discipline:50,stability:60,media:70},
 'conor-benn':{bouts:[1,2],money:80,loyalty:85,exclusive:'fine',ambition:85,discipline:70,stability:60,media:80,windows:[{from:'2022-10-05',to:'2024-02-01',kind:'suspended',note:'Provisionally suspended over adverse analytical findings; returned abroad in 2023 and in Britain in 2025.'}]},
 'thomas-hearns-lm':null,
 // Light welters and lightweights
 'julio-cesar-chavez':{bouts:[2,4],money:80,loyalty:85,exclusive:'fine',ambition:90,discipline:45,stability:60,media:70,note:'Chávez stays with his promoter and fights often; Mexico expects it.'},
 'aaron-pryor':{bouts:[2,4],money:85,loyalty:40,exclusive:'reluctant',ambition:80,discipline:15,stability:20,media:60},
 'kostya-tszyu':{bouts:[1,2],money:65,loyalty:75,exclusive:'fine',ambition:85,discipline:95,stability:75,media:45,travel:90},
 'ricky-hatton':{bouts:[2,3],money:75,loyalty:70,exclusive:'reluctant',ambition:85,discipline:30,stability:60,media:90,note:'Hatton brings thirty thousand fans and a stone of weight to every camp.'},
 'arturo-gatti':{bouts:[2,3],money:70,loyalty:90,exclusive:'fine',ambition:75,discipline:35,stability:50,media:70},
 'timothy-bradley':{bouts:[1,2],money:75,loyalty:80,exclusive:'fine',ambition:85,discipline:95,stability:75,media:55},
 'josh-taylor':{bouts:[1,2],money:70,loyalty:50,exclusive:'reluctant',ambition:85,discipline:70,stability:55,media:60},
 'adrien-broner':{bouts:[1,2],money:90,loyalty:40,exclusive:'reluctant',ambition:60,discipline:15,stability:20,media:90,note:'Broner is a headline between fights and a question mark in camp.'},
 'roberto-duran-lw':null,
 'alexis-arguello':{bouts:[2,4],money:70,loyalty:70,exclusive:'fine',ambition:85,discipline:90,stability:70,media:60},
 'hector-camacho':{bouts:[2,4],money:90,loyalty:30,exclusive:'reluctant',ambition:70,discipline:15,stability:20,media:99},
 'ray-mancini':{bouts:[2,3],money:70,loyalty:85,exclusive:'fine',ambition:80,discipline:85,stability:75,media:85},
 'juan-manuel-marquez':{bouts:[1,2],money:75,loyalty:70,exclusive:'fine',ambition:90,discipline:95,stability:75,media:45},
 'vasiliy-lomachenko':{bouts:[1,2],money:50,loyalty:95,exclusive:'fine',ambition:90,discipline:99,stability:85,media:35},
 'gervonta-davis':{bouts:[1,2],money:90,loyalty:80,exclusive:'fine',ambition:80,discipline:30,stability:30,media:85,note:'Davis sells out arenas and misses press conferences; the promoter who made him keeps him.'},
 'devin-haney':{bouts:[1,2],money:85,loyalty:95,exclusive:'never',ambition:90,discipline:85,stability:60,media:70,note:'Haney is promoted by his father. Everyone else co-promotes.'},
 'ryan-garcia':{bouts:[1,2],money:90,loyalty:35,exclusive:'reluctant',ambition:75,discipline:25,stability:20,media:99,windows:[{from:'2024-04-20',to:'2025-04-20',kind:'suspended',note:'One-year New York suspension after adverse findings around the Haney fight.'}],note:'García is the most followed fighter on the planet and the least predictable in camp.'},
 'teofimo-lopez':{bouts:[1,2],money:85,loyalty:65,exclusive:'reluctant',ambition:85,discipline:35,stability:30,media:85},
 'shakur-stevenson':{bouts:[1,2],money:80,loyalty:55,exclusive:'reluctant',ambition:85,discipline:85,stability:55,media:65},
 'vinny-paz':{bouts:[2,4],money:80,loyalty:50,exclusive:'reluctant',ambition:80,discipline:20,stability:25,media:95},
 'mikey-garcia':{bouts:[1,2],money:80,loyalty:30,exclusive:'never',ambition:80,discipline:85,stability:50,media:50,note:'García sat out two years rather than fight under a deal he disliked.'},
 // Women
 'katie-taylor':{bouts:[2,3],money:50,loyalty:95,exclusive:'fine',ambition:95,discipline:99,stability:90,media:55,note:'Taylor is loyal, private and only interested in the best available opponent.'},
 'amanda-serrano':{bouts:[2,4],money:70,loyalty:85,exclusive:'fine',ambition:90,discipline:90,stability:70,media:70},
 'claressa-shields':{bouts:[2,3],money:80,loyalty:45,exclusive:'reluctant',ambition:99,discipline:85,stability:50,media:95,note:'Shields promotes herself as the greatest of all time and expects to be paid accordingly.'},
 'christy-martin':{bouts:[3,6],money:70,loyalty:80,exclusive:'fine',ambition:75,discipline:80,stability:60,media:80},
 'laila-ali':{bouts:[2,4],money:80,loyalty:40,exclusive:'reluctant',ambition:80,discipline:75,stability:50,media:95},
 'lucia-rijker':{bouts:[2,3],money:55,loyalty:60,exclusive:'fine',ambition:85,discipline:95,stability:70,media:50},
 'cecilia-brkhus':{bouts:[2,3],money:60,loyalty:75,exclusive:'fine',ambition:90,discipline:95,stability:80,media:55},
 'savannah-marshall':{bouts:[1,2],money:65,loyalty:80,exclusive:'fine',ambition:85,discipline:85,stability:75,media:50},
 'mikaela-mayer':{bouts:[1,2],money:65,loyalty:60,exclusive:'reluctant',ambition:90,discipline:90,stability:60,media:70},
 'chantelle-cameron':{bouts:[1,2],money:65,loyalty:70,exclusive:'fine',ambition:90,discipline:90,stability:70,media:55},
 'holly-holm':{bouts:[2,3],money:60,loyalty:75,exclusive:'fine',ambition:85,discipline:95,stability:75,media:60},
};
for(const k of Object.keys(SRProfiles))if(!SRProfiles[k])delete SRProfiles[k];
const SRTierNeed={world_champion:60,star:60,world_contender:40,regional_champion:20,comeback:20,veteran:0,gatekeeper:0,prospect:0,novice:0,journeyman:0,domestic_contender:20};
const SRTierLabel={world_champion:'a world champion',star:'a star attraction',world_contender:'a world-level contender',regional_champion:'a regional champion',comeback:'a name on the comeback trail',veteran:'a veteran',prospect:'a prospect',novice:'a novice',journeyman:'a journeyman',gatekeeper:'a gatekeeper',domestic_contender:'a domestic contender'};
function SRKey(f){return f?.realKey||f?.archiveBoxer||null;}
function SRProfile(f){const k=SRKey(f);return k?SRProfiles[k]??null:null;}
function SRStanding(s){const c=s.tables.companies[s.player.companyId];if(!c)return {score:0,tier:'local'};try{return Al(s,c);}catch(e){return {score:c.standing?.score??0,tier:c.standing?.tier??'local'};}}
function SRStandingLabel(score){return score>=80?'a global promoter':score>=60?'an international promoter':score>=40?'a national promoter':score>=20?'an area promoter':'a small-hall promoter';}
function SRTier(s,f){let t='prospect';try{t=u0(s,f.id);}catch(e){}const r=Re(f);if(t!=='world_champion'&&t!=='star'&&r>=84)t='star';if(t==='prospect'&&r>=76)t='world_contender';return t;}
function SRMarket(s,f,currency){try{const c=s.tables.companies[s.player.companyId];const m=Ml(s,f.id,{rounds:Re(f)>=70?10:8,titleOnLine:false,away:c?c.countryId!==(s.tables.cities[f.residenceCityId]?.countryId??f.nationalityCountryIds[0]):false,countryId:c?.countryId});return Ue(s,m.expectation,currency??s.reportingCurrency).amount;}catch(e){return 0;}}
function SRMoneyNeed(f){const p=SRProfile(f);return p?.money??f.needs?.money??50;}
function SRLoyalty(f){const p=SRProfile(f);return p?.loyalty??f.personality?.loyalty??50;}
function SRTermAmount(s,terms,key,currency){const v=terms?.[key];if(!v)return 0;if(typeof v==='number')return v;try{return Ue(s,v,currency).amount;}catch(e){return v.amount??0;}}
// What it would take for this fighter to talk to this promoter.
function SRAssess(s,fid,terms){
 const f=s.tables.fighters[fid];if(!f)return null;const c=s.tables.companies[s.player.companyId],currency=s.reportingCurrency,name=f.firstName+' '+f.lastName;
 const tier=SRTier(s,f),need=SRTierNeed[tier]??0,standing=SRStanding(s),prof=SRProfile(f),market=SRMarket(s,f,currency);
 const money=SRMoneyNeed(f),loyalty=SRLoyalty(f);
 let required=need;const foreign=c&&(s.tables.cities[f.residenceCityId]?.countryId??f.nationalityCountryIds[0])!==c.countryId;
 if(foreign&&(f.personality?.travelOpenness??50)<40&&need>0)required=Math.min(80,required+10);
 const tipped=!!f.prodigy&&!f.prodigy.exposed;if(tipped)required=Math.max(required,20);
 const rl=typeof RLEffect==='function'?RLEffect(s,fid):{standing:0,mult:1,line:null};required=Math.max(0,Math.min(100,required+rl.standing));
 const gap=Math.max(0,required-(standing.score??0));
 // Money talks: how much above market would make them take the meeting anyway.
 const greed=money>=80?0.75:money>=60?1:1.3,loyal=loyalty>=80?1.6:loyalty>=60?1.25:1;
 const purseMult=+(1+0.35*(gap/20)*greed*loyal).toFixed(2),bonusMult=+(0.6+0.6*(gap/20)*greed*loyal).toFixed(2);
 const wantPurse=Math.round(market*purseMult*rl.mult),wantBonus=Math.round(market*bonusMult*rl.mult);
 const offerPurse=SRTermAmount(s,terms,'minPurse',currency),offerBonus=SRTermAmount(s,terms,'signingBonus',currency);
 const headTurner=gap>0&&market>0&&offerPurse>=wantPurse&&offerBonus>=wantBonus;
 const suspended=f.status==='suspended'||f.status==='retired';
 const lines=[];
 lines.push(`${name} is ${SRTierLabel[tier]??tier}; you are ${SRStandingLabel(standing.score??0)} (standing ${Math.round(standing.score??0)}).`);
 if(gap>0)lines.push(`A fighter of that stature normally talks to ${SRStandingLabel(required)} or better.`+(market?` Money can open the door: a guaranteed minimum purse around ${U({amount:wantPurse,currency})} per bout and a signing bonus near ${U({amount:wantBonus,currency})} would get a meeting.`:''));
 else lines.push('Your standing is enough to open a conversation. Terms still have to meet the camp’s expectations.');
 if(tipped)lines.push(`${f.lastName} is tipped as a generational talent. Every promoter with money has the name written down, so a small-hall outfit needs more than a handshake.`);
 if(rl.line)lines.push(rl.line);
 if(prof?.note)lines.push(prof.note);
 if(prof?.bouts)lines.push(`Expect ${prof.bouts[0]===prof.bouts[1]?prof.bouts[0]:prof.bouts[0]+'–'+prof.bouts[1]} bout${prof.bouts[1]===1?'':'s'} a year, not a busy schedule.`);
 if(prof?.exclusive==='never')lines.push(`${f.lastName} does not sign exclusive deals; expect a non-exclusive, fight-by-fight arrangement.`);
 else if(prof?.exclusive==='reluctant'&&tier!=='prospect')lines.push(`${f.lastName} would rather not be tied exclusively to one promoter.`);
 if(f.status==='suspended')lines.push(`${f.lastName} is suspended${f.condition?.medicalSuspensionUntil?' until '+Q(f.condition.medicalSuspensionUntil,'short'):''}${f.suspensionNote?': '+f.suspensionNote.replace(/\.$/,''):''}. The camp is not taking promotional calls.`);
 return {fighter:name,tier,need:required,standing:standing.score??0,gap,market,wantPurse,wantBonus,headTurner,ok:!suspended&&(gap===0||headTurner),suspended,lines,profile:prof,currency};
}
function SRGateErrors(s,subject,terms){
 if(!subject||subject.kind!=='promotional'||!subject.fighterId)return [];
 const f=s.tables.fighters[subject.fighterId];if(!f)return [];if(typeof PCGate==='function'){const pc=PCGate(s,f);if(pc)return [fe('rival_offer_pending',pc,'rival offer','terms')];}if(f.promoterCompanyId===s.player.companyId)return [];
 if(typeof APPre==='function'&&APPre(s,f.id))return [];
 const a=SRAssess(s,f.id,terms);if(!a||a.ok)return [];
 if(a.suspended)return [fe('signing_unavailable',`${a.fighter}’s camp is not taking promotional calls: ${f.status==='retired'?'retired.':'suspended'+(f.condition?.medicalSuspensionUntil?' until '+Q(f.condition.medicalSuspensionUntil,'short'):'')+'.'}`,'signing realism','terms')];
 return [fe('signing_stature',`${a.fighter}’s people did not return the call. ${SRTierLabel[a.tier]?a.fighter.split(' ').slice(-1)[0]+' is '+SRTierLabel[a.tier]+' and ':''}you are ${SRStandingLabel(a.standing)}. ${a.market?`To be taken seriously anyway, guarantee at least ${U({amount:a.wantPurse,currency:a.currency})} a bout and a signing bonus of about ${U({amount:a.wantBonus,currency:a.currency})}.`:'Build your standing first.'}`,'signing realism','terms')];
}
// Counter terms and "their position" shaped by stature and authored personality. Runs inside the engine's counterparty builder.
function SRAdjustReservation(s,n,party,d){
 try{
  if(!n||n.subject?.kind!=='promotional'||party?.kind!=='fighter')return;const f=s.tables.fighters[party.id];if(!f)return;const k=d.reservation,prof=SRProfile(f),tier=SRTier(s,f),last=f.lastName;
  const player=n.initiatorCompanyId===s.player.companyId;const offer=n.terms??{};
  const star=tier==='world_champion'||tier==='star',contender=tier==='world_contender';
  // Activity
  let bouts=k.minBoutsPerYear??2;
  if(prof?.bouts){const age=Bt(f.dob,s.clock.day);bouts=age>=36?prof.bouts[0]:Math.round((prof.bouts[0]+prof.bouts[1])/2);}
  else if(star)bouts=Math.min(bouts,Bt(f.dob,s.clock.day)>=36?1:2);else if(contender)bouts=Math.min(bouts,3);
  if(bouts!==k.minBoutsPerYear){k.minBoutsPerYear=Math.max(1,bouts);d.factors=d.factors.filter(x=>!/bouts a year/.test(x));d.factors.push(star||contender?`${last}’s camp plans ${k.minBoutsPerYear} fight${k.minBoutsPerYear===1?'':'s'} a year and will not be rushed into more.`:`${last} wants at least ${k.minBoutsPerYear} bouts a year.`);}
  // Exclusivity
  const excl=prof?.exclusive??(star?'reluctant':null);
  if(excl==='never'){k.exclusive=0;d.weights=d.weights??{};d.weights.exclusive=.35;d.factors.push(`${last} will not sign an exclusive promotional deal with anyone.`);}
  else if(excl==='reluctant'&&(star||contender)){k.exclusive=0;d.weights=d.weights??{};d.weights.exclusive=Math.max(d.weights.exclusive??0,.2);if(!d.factors.some(x=>/tied exclusively/.test(x)))d.factors.push(`${last} would rather not be tied exclusively; a very large signing bonus might change that.`);}
  // Length
  if(star)k.durationDays=Math.min(k.durationDays??730,730);
  if(prof&&prof.stability<=30)k.durationDays=Math.min(k.durationDays??730,365);
  // Money: stars expect a real bonus; a small promoter pays a premium to be taken seriously.
  const market=SRMarket(s,f,s.reportingCurrency),cur=s.reportingCurrency;
  if(market){
   const toRes=v=>{try{return Ue(s,{amount:v,currency:cur},Zs(s,party)).amount;}catch(e){return v;}};
   if(star&&(k.signingBonus??0)<toRes(market*1.0)){k.signingBonus=toRes(Math.round(market*1.0));d.weights=d.weights??{};d.weights.signingBonus=.3;d.factors.push(`A fighter of ${last}’s standing expects a signing bonus worth about a full purse up front.`);}
   else if(contender&&(k.signingBonus??0)<toRes(market*.4)){k.signingBonus=toRes(Math.round(market*.4));}
   if(player){const a=SRAssess(s,f.id,offer);if(a&&a.gap>0){k.minPurse=Math.round((k.minPurse??0)*1.25);d.patience=Math.max(10,Math.round((d.patience??50)*.7));d.factors.push(`${last}’s people are talking to a ${SRStandingLabel(a.standing).replace(/^an? /,'')} only because the money is right; the premium is in the numbers and their patience is short.`);}}
  }
  if(player&&typeof RLEffect==='function'){const rl=RLEffect(s,f.id);if(rl.mult!==1&&k.minPurse){k.minPurse=Math.round(k.minPurse*rl.mult);}if(rl.line)d.factors.push(rl.line);}
  if(prof?.note&&!d.factors.includes(prof.note))d.factors.unshift(prof.note);
  if(star&&!prof)d.factors.push(`${last} is a star attraction and negotiates like one: fewer fights, bigger guarantees, shorter commitments.`);
  if(prof&&prof.money>=85)d.weights=Object.assign(d.weights??{},{minPurse:.55});
 }catch(err){}
}
// Authored personality, needs and status windows, applied once per fighter.
function SRApplyProfile(s,f){
 const prof=SRProfile(f);if(!prof||f.signingProfile?.version===1)return false;
 const p=f.personality=f.personality??{};const set=(k,v)=>{if(v!==undefined)p[k]=O(v);};
 set('loyalty',prof.loyalty);set('ambition',prof.ambition);set('discipline',prof.discipline);set('stabilityPreference',prof.stability);set('mediaComfort',prof.media);set('travelOpenness',prof.travel);
 if(prof.exclusive==='never'){set('autonomyDesire',Math.max(p.autonomyDesire??50,85));set('assertiveness',Math.max(p.assertiveness??50,75));}
 if(prof.money>=85)set('financialSecurityNeed',Math.max(p.financialSecurityNeed??50,80));
 f.needs=f.needs??{};f.needs.money=O(prof.money);if(prof.bouts)f.needs.activity=O(Math.round(prof.bouts[1]*17));
 f.signingProfile={version:1,key:SRKey(f),day:s.clock.day};
 return true;
}
function SRApplyWindows(s,f){
 const prof=SRProfile(f);if(!prof?.windows)return;const day=s.clock.day;
 for(const w of prof.windows){const from=He(w.from),to=He(w.to);
  if(day>=from&&day<to){
   if(f.status==='active'||f.status==='inactive'){f.statusBeforeWindow=f.status;f.status=w.kind==='suspended'?'suspended':'inactive';f.condition=f.condition??{};if(w.kind==='suspended')f.condition.medicalSuspensionUntil=Math.max(f.condition.medicalSuspensionUntil??0,to);f.suspensionNote=w.note;f.windowApplied=w.from;
    ut(s,{category:'fighter',priority:'low',title:`${f.firstName} ${f.lastName}: ${w.kind==='suspended'?'suspended':'out of the ring'} until ${Q(to,'short')}`,body:[w.note,'No promotional approach or bout proposal will be entertained until the return date.'],refs:{fighterId:f.id}});}
  } else if(f.windowApplied===w.from&&day>=to){
   if(f.status==='suspended'||f.status==='inactive')f.status='active';delete f.windowApplied;delete f.suspensionNote;if(f.condition?.medicalSuspensionUntil===to)delete f.condition.medicalSuspensionUntil;
   ut(s,{category:'fighter',priority:'normal',title:`${f.firstName} ${f.lastName} is available again`,body:[`${w.note} The ${w.kind==='suspended'?'suspension':'absence'} has ended; approaches are possible again.`],refs:{fighterId:f.id}});
  }
 }
}
function SRApplyAll(s){let n=0;for(const f of Object.values(s.tables.fighters)){if(!SRKey(f))continue;if(SRApplyProfile(s,f))n++;SRApplyWindows(s,f);}return n;}
function SRDaily(ctx){const s=ctx.state;if(!s.player.companyId)return;SRApplyAll(s);}
// Fighter page card: would they sign with you?
function SRSignCard({fighterId}){
 const s=Se();if(!s)return null;const f=s.tables.fighters[fighterId];if(!f||f.promoterCompanyId===s.player.companyId)return null;
 const a=SRAssess(s,fighterId,{});if(!a)return null;const kind=a.suspended?'danger':a.gap>0?'warning':'success';
 return l('section',{class:'sr-card sr-'+kind,'data-testid':'signing-assessment',children:[l('div',{class:'sr-head',children:[l('span',{class:'ci-kicker',children:'WOULD THEY SIGN WITH YOU?'}),l('strong',{children:a.suspended?'Not available':a.gap>0?'Not at your level, unless the money is serious':'Open to a conversation'})]}),l('ul',{class:'sr-lines',children:a.lines.map((x,i)=>l('li',{children:x},i))})]});
}
