// ---- keeping a long career quick ----
// The original engine kept a year or more of every other promoter's paperwork and rewrote the whole save after almost every day,
// because any fight anywhere in the world triggered a checkpoint. Nobody ever sees that paperwork. What the player can look up stays:
// results, scorecards, statistics, titles, and everything to do with their own company and fighters.
const TYDays={bills:60,contracts:60,shows:45,camps:30,rounds:60};
function TYMine(s,f){return f&&f.promoterCompanyId===s.player.companyId;}
function TYOwnBout(s,b){return TYMine(s,s.tables.fighters[b.fighterAId])||TYMine(s,s.tables.fighters[b.fighterBId])||s.tables.events[b.eventId]?.promoterCompanyId===s.player.companyId;}
// Once a month: other people's old fights keep the result, cards and numbers, and lose the round-by-round notes.
function TYMonth(ctx){TYFame(ctx.state);const s=ctx.state,old=s.clock.day-TYDays.rounds;for(const b of Object.values(s.tables.bouts)){const m=b.summary;if(!m||m.slim||b.titleIds?.length||(b.scheduledAt===undefined?b.createdDay:Math.floor(b.scheduledAt/1440))>old||TYOwnBout(s,b))continue;delete m.result;m.roundSummaries=[];m.incidents=[];m.slim=1;}}
// Fights still to come, without walking through every fight ever held. A new fight or a new day rebuilds the list.
const TYComing=new WeakMap();
function TYLive(s){const t=s.tables.bouts,n=s.seq?.ids?.bt??0,d=s.clock.day;let c=TYComing.get(t);if(!c||c.n!==n||c.d!==d){c={n,d,list:Object.values(t).filter(b=>!['completed','cancelled','no_contest'].includes(b.status))};TYComing.set(t,c);}return c.list;}
const TYHalls=new WeakMap();
// ---- when the money runs out ----
// Being short used to bring one message and one stop for every single bill, so a broke promoter could not get past the day.
// Now it is one message with the total, and the calendar stops once.
function TYBills(s){const cid=s.player.companyId;return Object.values(s.tables.obligations).filter(o=>o.from.kind==='company'&&o.from.id===cid&&o.status==='overdue'&&!o.contingentOn);}
function TYOwed(s,list){return U({amount:list.reduce((n,o)=>n+pe(s,s.player.companyId,o.amount),0),currency:Vs(s,s.player.companyId)});}
function TYLate(s,o,first,msg){
 if(o.from.id!==s.player.companyId)return yi(s,o.from.id,msg);
 if(s.tables.companies[s.player.companyId]?.status==='insolvent'){const old=Object.values(s.tables.inbox).filter(x=>x.bills).at(-1);if(old)return old;}
 const day=s.clock.day,m=Object.values(s.tables.inbox).find(x=>x.bills&&!x.resolved&&day-x.day<14)??Object.values(s.tables.inbox).find(x=>x.bills&&x.day===day);
 if(!m){const n=Dn(s,msg);n.bills=[o.id];return n;}
 if(!m.bills.includes(o.id))m.bills.push(o.id);if(m.bills.length<2)return m;
 const all=TYBills(s),list=all.some(x=>x.id===o.id)?all:[...all,o],people=[...new Set(list.map(x=>Tc(s,x.to)))];
 m.title=list.length>1?`You cannot pay ${list.length} bills`:'You still cannot pay a bill';m.priority='high';m.refs={companyId:s.player.companyId};
 m.body=[`${TYOwed(s,list)} is overdue to ${people.slice(0,3).join(', ')}${people.length>3?` and ${people.length-3} more`:''}.`,'They will not wait for ever. Late pay costs you trust with fighters, officials and halls, and fighters who are owed money can walk.','Borrow, sell something or put on a show that pays. You can carry on in the meantime, and bills are paid as cash comes in.'];
 m.actions=[{key:'finance',label:'Open what you owe',route:'/company?tab=commitments'}];return m;}
// Stop the calendar for the first missed bill in a fortnight, not for each one.
function TYStop(s){const p=s.player,d=s.clock.day;if(s.tables.companies[p.companyId]?.status==='insolvent')return false;if(p.billStop!==undefined&&d-p.billStop<14)return false;p.billStop=d;return true;}
// ---- rest ----
// Wear only ever went up, so within two years half the sport was worn out. A month without a fight now takes a little of it away: less
// for an older man, and never the last part of what a career has cost.
function TYHeal(f,age,day){const c=f.condition,last=c.lastBoutDay;if(!c.wear||last!==undefined&&day-last<21)return;const floor=Math.min(45,(f.record.wins+f.record.losses+f.record.draws)*.7+f.record.lossesByStoppage*2);if(c.wear>floor)c.wear=Math.max(floor,Math.round((c.wear-(age<28?1:age<32?.75:age<36?.45:.2))*100)/100);}
// A fighter who has stopped dealing with you says so before anything is set up. It used to break the action half-way and reload the game.
function TYSulk(s,ids){const cid=s.player.companyId;for(const id of ids){const f=s.tables.fighters[id];if(!f?.declinesOffersFromCompanyIds?.includes(cid))continue;const p=BZPro(f);return TYMine(s,f)?`${oe(s,id)} is refusing fights from you until you sort out ${p.his} grievance. Open ${p.his} page and talk to ${p.him} first.`:`${oe(s,id)} will not do business with you at the moment. ${p.He} has a grievance with you from before.`;}return '';}
// A defeat costs a confident fighter most. A man who loses for a living knows the job, and one more hardly touches him.
function TYDent(c){return Math.max(.2,Math.min(1,((c??50)-20)/30));}
// How long a faded, minor memory is kept. Anything about you, or your fighters keeps the full five years.
function TYKeep(s,m){const c=s.player.companyId,F=s.tables.fighters;return m.actorId===c||m.subjectId===c||TYMine(s,F[m.actorId])||TYMine(s,F[m.subjectId])?NS:365;}
// ---- how famous people are ----
// Fame only ever rose, so after three years a journeyman was as well known as a contender had been, and purses, which are priced off
// fame, rose with it until every promoter struggled to pay. Now a fighter has a level of fame his ability and belts will hold up. Below it,
// every fight counts in full. Above it each fight adds less, and what he cannot sustain slowly fades. Real stars keep most of it for life.
const TYFameAt=[30,45,55,65,78,92],TYFameBy={city:[11,23,32,47,80,95],country:[3,8,12,20,38,62],hardcore:[4,9,13,20,34,55],casual:[1,2,3,4,12,38],crossover:[1,1,1,1,3,12],other:[1,3,5,9,20,40]};
function TYBelts(f){return f.titleIds?.length?1:0;}
function TYNatural(f,key,r){const k=key==='city:'+f.hometownCityId?'city':key==='country:'+f.nationalityCountryIds?.[0]?'country':key.startsWith('global:')?key.slice(7):'other',t=TYFameBy[k]??TYFameBy.other;let i=1;while(i<TYFameAt.length-1&&r>TYFameAt[i])i++;const p=Math.max(0,Math.min(1,(r-TYFameAt[i-1])/(TYFameAt[i]-TYFameAt[i-1])));return (t[i-1]+(t[i]-t[i-1])*p)*(TYBelts(f)?1.25:1);}
function TYReach(f,key,now){const over=now-TYNatural(f,key,Re(f));return over<=0?1:Math.exp(-over/10);}
function TYFame(s){
 for(const f of Object.values(s.tables.fighters)){if(f.status==='retired')continue;const m=f.popularity?.byMarket;if(!m)continue;const r=Re(f);
  for(const k of Object.keys(m)){const x=m[k];if(!k.startsWith('city:')&&x.recognition>=55&&x.recognition>(x.top??0))x.top=Math.round(x.recognition);const hold=Math.max(TYNatural(f,k,r),(x.top??0)*.75);if(x.recognition>hold)x.recognition=Math.round((x.recognition-(x.recognition-hold)*.07)*10)/10;}}
 // A company's name needs keeping up too.
 for(const c of Object.values(s.tables.companies)){const a=c.reputation?.byAudience;if(!a||c.status!=='active')continue;for(const k of Object.keys(a))if(k!=='regulators'&&a[k]>55)a[k]=Math.round((a[k]-(a[k]-55)*.015)*10)/10;}}
// The insolvency notice says real money can rescue the company. It could not: nothing ever put it back in business. Now it does.
function TYRescue(s){const c=s.tables.companies[s.player.companyId];if(c?.status!=='insolvent'||at(s,c.id)<0||TYBills(s).length)return false;c.status='active';
 ut(s,{category:'finance',priority:'high',title:`${c.name} is back in business`,body:['The debts are settled and there is money in the bank. You can sign fighters and make fights again.','People have long memories about unpaid bills. Expect to be asked for money up front, and go carefully.'],refs:{companyId:c.id},actions:[{key:'finance',label:'Open finances',route:'/finance'}]});return true;}
// Money in one currency, as an amount in another. Camp support was worked out in the fighter's own currency and taken from the bank as if
// it were yours, so helping a man who lives in Mexico cost twenty-five times what it should have.
function TYInto(s,m,cur){return !m?0:m.currency===cur?m.amount:xe(m.amount/xi(m.currency)*No(s,m.currency,cur)*xi(cur));}
