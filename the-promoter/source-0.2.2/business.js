// The Promoter - the business around the fighter (0.2.2)
// Managers with opinions, sealed purse bids, a television deal that wants
// dates, opponents who pull out and fighters who box hurt, and the end of
// a career and what a fighter does afterwards.
function BZPro(f){const w=f?.sex==='F';return {he:w?'she':'he',him:w?'her':'him',his:w?'her':'his',He:w?'She':'He',His:w?'Her':'His'};}
function BZRng(s,key){return nt(s.meta.seed,key+':'+s.clock.day);}
function BZMoney(a,cur){return {amount:Math.max(0,Math.round(a/100)*100),currency:cur};}
function BZPay(s,amount,code,text,refs){if(amount<=0)return;const cid=s.player.companyId;ot(s,cid,{day:s.clock.day,description:text,lines:[{accountCode:code,debit:amount,credit:0},{accountCode:'cash',debit:0,credit:amount}],refs:refs??{}});}
function BZTake(s,amount,code,text,refs){if(amount<=0)return;const cid=s.player.companyId;ot(s,cid,{day:s.clock.day,description:text,lines:[{accountCode:'cash',debit:amount,credit:0},{accountCode:code,debit:0,credit:amount}],refs:refs??{}});}
function BZSide(s,b){const cid=s.player.companyId,A=s.tables.fighters[b.fighterAId],B=s.tables.fighters[b.fighterBId];if(!A||!B)return null;const aMine=A.promoterCompanyId===cid,bMine=B.promoterCompanyId===cid;if(aMine===bMine)return aMine?{both:true,mine:A,opp:B,side:'A'}:null;return aMine?{mine:A,opp:B,side:'A'}:{mine:B,opp:A,side:'B'};}

// ================= 6. the manager =================
const MGOver=ft(false);
function MGOf(s,f){const p=f?.managerId?s.tables.people[f.managerId]:null;return p?.manager?p:null;}
function MGState(f){return f.mgr??{mood:60,wins:0};}
function MGWrite(f){const m=f.mgr??(f.mgr={mood:60,wins:0});m.wins??=0;return m;}
function MGMove(f,d){const m=MGWrite(f);m.mood=Math.max(0,Math.min(100,m.mood+d));return m;}
function MGMoodWord(v){return v>=75?'Onside':v>=55?'Content':v>=40?'Watchful':v>=25?'Unhappy':'Touting him around';}
function MGTrait(v,hi,mid,lo){return v>=67?hi:v>=40?mid:lo;}
function MGShop(s,f){if(f.promoterCompanyId!==s.player.companyId||!MGOf(s,f))return 1;const v=MGState(f).mood;return v<25?1.8:v<40?1.35:v>=75?.8:1;}
// How the manager sees the gap. A poor judge gets it wrong, always the same way for the same pair.
function MGGap(s,m,f,o){const j=m.manager.judgement??50,err=(PDHash(m.id+':'+o.id)*2-1)*(100-j)/9;return Re(o)-Re(f)+err;}
function MGBlock(s,f,o,c){
 const m=MGOf(s,f);if(!m||c.titleId||!o)return null;const name=fn(s,m.id),p=BZPro(f),gap=MGGap(s,m,f,o),limit=6+(m.manager.sportingBias??50)/100*7+((f.personality?.riskAppetite??50)-50)/25;
 if(gap>limit)return {kind:'level',text:`${name}, ${f.lastName}’s manager, will not take this fight. “${o.lastName} is too much, too soon. Not for my fighter.”`};
 if(f.ko&&['heart','gunshy'].includes(f.ko.state)&&gap>-3&&(m.manager.judgement??50)>=50)return {kind:'timing',text:`${name} will not take this fight so soon after the knockout. “Find ${p.him} a softer one first.”`};
 if(c.purseA){let exp=null;try{exp=FPMarket(s,f.id,o.id,c.eventId,c.rounds);}catch(e){}if(exp&&c.purseA.currency===exp.currency&&c.purseA.amount<exp.amount*(.78+(m.manager.negotiation??50)/500))return {kind:'money',text:`${name} will not sign for that money. “You know what ${p.he} is worth.”`};}
 return null;}
function MGOverruled(ctx,f,o,c){const s=ctx.state,m=MGOf(s,f);if(!m)return;const veto=MGBlock(s,f,o,{...c,overrule:false});if(!veto)return;const w=MGMove(f,-14);w.over={day:s.clock.day,oppId:o.id,kind:veto.kind};
 try{RLNote(ctx,f.id,{trust:-1},`You went over ${fn(s,m.id)}’s head to make the ${o.lastName} fight`);}catch(e){}}
function MGAfterBouts(ctx){
 const s=ctx.state,cid=s.player.companyId;if(!cid)return;const day=s.clock.day;
 for(const b of KORecentBouts(s)){if(b.mgLogged||b.status!=='completed'||!b.result)continue;b.mgLogged=true;
  for(const [fid,side] of [[b.fighterAId,'A'],[b.fighterBId,'B']]){const f=s.tables.fighters[fid];if(!f||f.promoterCompanyId!==cid)continue;const m=MGOf(s,f);if(!m)continue;
   const out=b.result.outcome,won=out===side,lost=(out==='A'||out==='B')&&!won,stop=/^(KO|TKO|RTD)/.test(b.result.method??''),w=MGWrite(f),name=fn(s,m.id),p=BZPro(f),purse=side==='A'?b.purseA:b.purseB;
   MGMove(f,won?3:lost?-2:0);if(won)w.wins++;
   if(w.over&&day-w.over.day<240){
    if(lost){MGMove(f,stop?-16:-9);ut(s,{category:'fighter',priority:'high',title:`${name}: “I told you not to take it”`,body:[`You overruled ${f.lastName}’s manager to make this fight and ${p.he} lost${stop?' inside the distance':''}.`,`${name} will not forget it, and other promoters are easier to listen to when a manager feels like this.`],refs:{fighterId:f.id},actions:[{key:'open',label:'Open the fighter',route:`/fighter/${f.id}`}]});if(stop){try{Sr(ctx,f.id,cid,'matchmaking',`Matched against ${p.his} manager’s advice and stopped`,45);}catch(e){}}}
    else if(won){MGMove(f,9);ut(s,{category:'fighter',priority:'low',title:`${name} admits you called it`,body:[`${f.lastName} won the fight ${p.his} manager did not want. “All right. You were right about that one.”`],refs:{fighterId:f.id}});}
    w.over=undefined;}
   // Winners cost more. Every third win the manager comes back for money.
   if(won&&w.wins>0&&w.wins%3===0&&!w.ask&&day-(w.askDay??-999)>150&&purse?.amount>0){const greed=(m.manager.negotiation??50)/100,amt=Math.max(50000,Math.round(purse.amount*(.15+greed*.2)/10000)*10000);w.ask={day,amount:amt,currency:purse.currency};w.askDay=day;
    ut(s,{category:'contract',priority:'high',title:`${name} wants more for ${f.lastName}`,body:[`“Three wins. ${p.He} is not the fighter you signed. I want ${U({amount:amt,currency:purse.currency})} now, as a mark of good faith, or I start taking calls.”`,'Pay it and the manager is onside. Refuse and the manager remembers, and listens harder to rivals.'],refs:{fighterId:f.id},actions:[{key:'pay',label:`Pay ${U({amount:amt,currency:purse.currency})}`,command:{type:'AnswerManager',payload:{fighterId:f.id,answer:'pay'}}},{key:'no',label:'Refuse',command:{type:'AnswerManager',payload:{fighterId:f.id,answer:'no'}}}]});}}}}
function MGDaily(ctx){
 const s=ctx.state,cid=s.player.companyId;if(!cid)return;const day=s.clock.day;MGAfterBouts(ctx);
 if(day%7!==2)return;
 for(const id of s.tables.companies[cid]?.rosterFighterIds??[]){const f=s.tables.fighters[id];if(!f||f.status==='retired')continue;const m=MGOf(s,f);if(!m)continue;const w=MGWrite(f),name=fn(s,m.id),p=BZPro(f);
  if(w.ask&&day-w.ask.day>=21){w.ask=undefined;MGMove(f,-8);}
  const idle=day-(f.condition.lastBoutDay??day);let nb=null;try{nb=SMNextBout(s,f.id);}catch(e){}
  if(f.status==='active'&&!nb&&idle>150)MGMove(f,-2);else if(w.mood<55&&(nb||idle<90)){let tr=50;try{tr=gi(s,f.id,cid)?.trust??50;}catch(e){}if(tr>=55)MGMove(f,1);}
  if(w.mood<25&&day-(w.shopDay??-999)>90){w.shopDay=day;
   try{Ye(ctx,{headline:`${f.lastName}’s manager seen with rival promoters`,body:[`${name} has been talking to other promoters about ${oe(s,f.id)}. Nobody is saying anything on the record.`],kind:'rumour',refs:{fighterIds:[f.id]},countryId:f.nationalityCountryIds?.[0]});}catch(e){}
   ut(s,{category:'contract',priority:'high',title:`${name} is touting ${f.lastName} around`,body:[`${f.lastName}’s manager is unhappy with you and is taking calls. Rival promoters are far more likely to come in for ${p.him} while this lasts.`,'A lunch with the manager helps. So does a fight and a fair purse.'],refs:{fighterId:f.id},actions:[{key:'open',label:'Open the fighter',route:`/fighter/${f.id}`}]});}}}
function MGErrors(s,c){const f=s.tables.fighters[c.fighterId];if(!f||f.promoterCompanyId!==s.player.companyId||!MGOf(s,f))return [SFError('That fighter has no manager to deal with.')];return td(s);}
function MGRegister(){
 ke('AnswerManager',{validate(s,c){const e=MGErrors(s,c);if(e.length)return e;const f=s.tables.fighters[c.fighterId];if(!f.mgr?.ask)return [SFError('There is nothing to answer.')];if(!['pay','no'].includes(c.answer))return [SFError('Choose an answer.')];if(c.answer==='pay'){const cash=at(s,s.player.companyId);if(cash<f.mgr.ask.amount)return [SFError('You do not have that money in the bank.')];}return [];},
  apply(ctx,c){const s=ctx.state,f=s.tables.fighters[c.fighterId],w=f.mgr,m=MGOf(s,f),ask=w.ask;w.ask=undefined;
   if(c.answer==='pay'){BZPay(s,ask.amount,'exp_signing',`Good-faith payment: ${oe(s,f.id)}`,{fighterId:f.id});MGMove(f,14);try{RLNote(ctx,f.id,{trust:2},'You paid up when the manager asked');}catch(e){}ctx.note(`${fn(s,m.id)} is onside.`);}
   else{MGMove(f,-12);ctx.note(`${fn(s,m.id)} takes it badly.`);}}});
 ke('ManagerLunch',{validate(s,c){const e=MGErrors(s,c);if(e.length)return e;const f=s.tables.fighters[c.fighterId];if(s.clock.day-(f.mgr?.lunchDay??-999)<60)return [SFError('You saw the manager recently. Give it a couple of months.')];return [];},
  apply(ctx,c){const s=ctx.state,f=s.tables.fighters[c.fighterId],m=MGOf(s,f),w=MGWrite(f);let st=30;try{st=APStanding(s,s.tables.companies[s.player.companyId]);}catch(e){}w.lunchDay=s.clock.day;const gain=4+Math.round(st/18)+((m.manager.negotiation??50)<50?3:0);MGMove(f,gain);ctx.note(`Lunch with ${fn(s,m.id)}. ${gain>=8?'It went well.':'It helped a little.'}`);}});
}
function MGCard({fighterId}){const s=Se(),st=Te();const f=s?.tables.fighters[fighterId];if(!s||!f||!FMXIsOwn(s,f))return null;const m=MGOf(s,f),p=BZPro(f);
 if(!m)return l('section',{class:'card mg-card','data-testid':'mg-card',children:[l('span',{class:'ci-kicker',children:'THE MANAGER'}),l('p',{class:'muted',children:`${f.lastName} has no manager. ${p.He} speaks for ${p.him}self, so nobody blocks a fight and nobody shops ${p.him} around.`})]});
 const w=MGState(f),busy=st.busy.value||st.advancing.value,mg=m.manager,can=s.clock.day-(w.lunchDay??-999)>=60,cur=w.ask?.currency;
 return l('section',{class:'card mg-card','data-testid':'mg-card','data-mood':Math.round(w.mood),children:[l('span',{class:'ci-kicker',children:'THE MANAGER'}),l('h3',{children:fn(s,m.id)}),
  l('div',{class:'fx-strip',children:[['With you',MGMoodWord(w.mood)],['At the table',MGTrait(mg.negotiation??50,'Hard','Fair','Soft')],['Judge of a fight',MGTrait(mg.judgement??50,'Sharp','Decent','Poor')],['Cares most about',(mg.sportingBias??50)>=55?'The career':'The money'],['Takes',`${m.feePercent??10}% of purses`]].map(([k,v])=>l('div',{class:'fx-fact',children:[l('small',{children:k}),l('strong',{children:v})]},k))}),
  l('p',{class:'small','data-testid':'mg-line',children:w.mood<25?`Taking calls from rival promoters about ${f.lastName}. Expect approaches.`:w.mood<40?`Not happy. One more slight and the calls to rivals start.`:w.mood>=75?`Onside. Rival promoters get short answers.`:`Does the job and watches how you treat ${p.his} fighter.`}),
  w.over?l('p',{class:'small muted',children:`You overruled the manager on the ${oe(s,w.over.oppId)} fight. The result will be remembered either way.`}):null,
  w.ask?l('div',{class:'mg-ask','data-testid':'mg-ask',children:[l('p',{children:`Wants ${U({amount:w.ask.amount,currency:cur})} now as a mark of good faith after the run of wins.`}),l('div',{class:'btn-row',children:[l('button',{class:'btn btn-primary btn-sm',disabled:busy,'data-testid':'mg-pay',onClick:()=>st.execute({type:'AnswerManager',fighterId,answer:'pay'}),children:`Pay ${U({amount:w.ask.amount,currency:cur})}`}),l('button',{class:'btn btn-sm',disabled:busy,'data-testid':'mg-no',onClick:()=>st.execute({type:'AnswerManager',fighterId,answer:'no'}),children:'Refuse'})]})]}):null,
  l('button',{class:'btn btn-sm btn-ghost',disabled:busy||!can,'data-testid':'mg-lunch',title:can?undefined:'You saw the manager recently.',onClick:()=>st.execute({type:'ManagerLunch',fighterId}),children:'Take the manager to lunch'})]});}
function MGWizardNote({fighterId,opponentId,purse,titleId}){const s=Se(),over=MGOver.value;mi(()=>{MGOver.value=false;},[fighterId,opponentId]);const f=s?.tables.fighters[fighterId],o=s?.tables.fighters[opponentId];if(!f||!o)return null;
 const veto=MGBlock(s,f,o,{purseA:purse,titleId});if(!veto)return null;
 return l('div',{class:'mg-veto','data-testid':'mg-veto','data-kind':veto.kind,children:[l('p',{children:veto.text}),l('label',{class:'mg-over',children:[l('input',{type:'checkbox','data-testid':'mg-overrule',checked:over,onChange:e=>{MGOver.value=!!e.currentTarget.checked;}}),' Overrule the manager. It costs you with the manager now, and more if the fight goes wrong.']})]});}

// ================= 7. purse bids =================
function PBData(s){return s?.player?.bids??{live:{},seen:{},away:{},closed:{}};}
function PBWrite(s){const w=s.player.bids??(s.player.bids={version:1,live:{},seen:{},away:{},closed:{}});w.live??={};w.seen??={};w.away??={};w.closed??={};return w;}
function PBLive(s,fid){return Object.values(PBData(s).live).find(x=>x.mineId===fid&&!x.resolved)??null;}
function PBBooked(s,a,b){return Object.values(s.tables.bouts).some(x=>!['cancelled','completed','no_contest'].includes(x.status)&&[x.fighterAId,x.fighterBId].includes(a)&&[x.fighterAId,x.fighterBId].includes(b));}
function PBRounds(s,fid,titleId){try{return FPRounds(s,fid,[titleId])[0]??12;}catch(e){return 12;}}
function PBBase(s,mineId,oppId,titleId){const day=s.clock.day+56,cur=Vs(s,s.player.companyId);let sum=0;try{const sg=QFSuggest(s,mineId,oppId,PBRounds(s,mineId,titleId),day);sum=(sg.purseA?.amount??0)+(sg.purseB?.amount??0);}catch(e){}return {sum:Math.max(500000,Math.round(sum*1.25/50000)*50000),currency:cur};}
function PBMake(ctx,x,total,lost){
 const s=ctx.state,t=s.tables.titles[x.titleId],cur=x.currency,champ=Math.round(total*.7/10000)*10000,chall=Math.max(0,total-champ),mineP=x.champIsMine?champ:chall,oppP=x.champIsMine?chall:champ;
 let errs=[],boutId=null;for(const ahead of [49,63,77,98,119]){errs=rA(ctx,{type:'QuickFight',fighterId:x.mineId,opponentId:x.oppId,day:s.clock.day+ahead,rounds:PBRounds(s,x.mineId,x.titleId),titleId:x.titleId,purseA:{amount:mineP,currency:cur},purseB:{amount:oppP,currency:cur},ignoreCash:true,overrule:true});if(!errs.length){boutId=ctx.created.boutId??null;break;}}
 return {errs,boutId,mineP,oppP,title:t};}
function PBResolve(ctx,x){
 const s=ctx.state,w=PBWrite(s),day=s.clock.day,mine=s.tables.fighters[x.mineId],opp=s.tables.fighters[x.oppId],rival=s.tables.companies[x.rivalCid],t=s.tables.titles[x.titleId];x.resolved=day;w.closed[x.titleId]=x.oppId+':'+x.mineId;
 if(!mine||!opp||!t||mine.promoterCompanyId!==s.player.companyId||PBBooked(s,x.mineId,x.oppId)){delete w.live[x.titleId];return;}
 const rng=BZRng(s,'bid:'+x.titleId);let mineSt=30,rivSt=30;try{mineSt=APStanding(s,s.tables.companies[s.player.companyId]);rivSt=APStanding(s,rival);}catch(e){}
 const rivalBid=Math.round(x.base*(.72+rng.float()*.62+(rivSt>mineSt+10?.12:0))/10000)*10000,rn=rival?.shortName??rival?.name??'the rival promoter',u=a=>U({amount:a,currency:x.currency}),belt=typeof BTName==='function'?BTName(s,t):t.name;
 x.rivalBid=rivalBid;const won=(x.bid??0)>=rivalBid&&(x.bid??0)>0;x.won=won;
 const r=PBMake(ctx,x,won?x.bid:rivalBid,!won);
 if(won){ut(s,{category:'event',priority:'high',title:`You won the purse bid: ${mine.lastName} v ${opp.lastName}`,body:[`The envelopes are open. You bid ${u(x.bid)}; ${rn} bid ${u(rivalBid)}.`,`The ${belt} fight is yours to stage. The bid is the purse money: ${u(r.mineP)} to ${mine.lastName}, ${u(r.oppP)} to ${opp.lastName}.`,r.errs.length?`The office could not put the show together: ${r.errs.map(e=>e.message).join(' ')} Make the fight by hand at those purses before the order runs out.`:'The office has started on the show and the contracts.'],refs:{fighterId:mine.id},actions:[{key:'open',label:'Open the fighter',route:`/fighter/${mine.id}`}]});}
 else{if(r.boutId)w.away[r.boutId]={rivalCid:x.rivalCid,bid:rivalBid,currency:x.currency,share:.7,titleId:x.titleId,mineId:x.mineId};
  ut(s,{category:'event',priority:'high',title:`${rn} won the purse bid: ${mine.lastName} v ${opp.lastName}`,body:[x.bid?`The envelopes are open. You bid ${u(x.bid)}; ${rn} bid ${u(rivalBid)}.`:`You did not bid. ${rn} bid ${u(rivalBid)} and take the fight.`,`They control the ${belt} fight. They pay both purses (${u(r.mineP)} to ${mine.lastName}) and take 70% of the gate. Your office still runs the night, and it sits on your calendar.`,r.errs.length?`The fight could not be scheduled: ${r.errs.map(e=>e.message).join(' ')}`:'A date is being fixed.'],refs:{fighterId:mine.id},actions:[{key:'open',label:'Open the fighter',route:`/fighter/${mine.id}`}]});}
 try{Ye(ctx,{headline:`${won?(s.tables.companies[s.player.companyId].shortName??s.tables.companies[s.player.companyId].name):rn} win purse bid for ${mine.lastName} v ${opp.lastName}`,body:[`Sealed bids for the ${belt} fight were opened today. The winning bid was ${u(won?x.bid:rivalBid)}.`],kind:'announcement',refs:{fighterIds:[mine.id,opp.id]},countryId:mine.nationalityCountryIds?.[0]});}catch(e){}
 delete w.live[x.titleId];}
function PBDaily(ctx){
 const s=ctx.state,cid=s.player.companyId;if(!cid)return;const w=PBWrite(s),day=s.clock.day;
 for(const t of Object.values(s.tables.titles)){const a=t.holderFighterId,b=t.mandatoryChallengerId;if(!a||!b||t.mandatoryDueDay===undefined){if(w.seen[t.id]!==undefined)delete w.seen[t.id];continue;}
  const A=s.tables.fighters[a],B=s.tables.fighters[b];if(!A||!B)continue;const aMine=A.promoterCompanyId===cid,bMine=B.promoterCompanyId===cid;if(aMine===bMine)continue;const mine=aMine?A:B,opp=aMine?B:A;if(!opp.promoterCompanyId||mine.status!=='active'||opp.status!=='active')continue;
  if(PBBooked(s,a,b)||w.live[t.id]||w.closed[t.id]===opp.id+':'+mine.id)continue;const rival=s.tables.companies[opp.promoterCompanyId],rn=rival?.shortName??rival?.name??'their promoter',belt=typeof BTName==='function'?BTName(s,t):t.name;
  if(w.seen[t.id]===undefined){w.seen[t.id]=day;ut(s,{category:'event',priority:'normal',title:`Ordered: ${mine.lastName} v ${opp.lastName}`,body:[`The ${belt} fight has been ordered. You and ${rn} have three weeks to agree it between you. Make the fight yourself in that time and it is yours.`,'If nobody does, it goes to sealed purse bids: highest bid stages the fight and the bid is the purse money.'],refs:{fighterId:mine.id},actions:[{key:'open',label:'Open the fighter',route:`/fighter/${mine.id}`}]});continue;}
  if(day-w.seen[t.id]<21)continue;
  const base=PBBase(s,mine.id,opp.id,t.id);w.live[t.id]={titleId:t.id,mineId:mine.id,oppId:opp.id,rivalCid:opp.promoterCompanyId,openDay:day,dueDay:day+10,base:base.sum,min:Math.round(base.sum*.5/50000)*50000,currency:base.currency,champIsMine:aMine};
  ut(s,{category:'event',priority:'critical',title:`Purse bids called: ${mine.lastName} v ${opp.lastName}`,body:[`No agreement with ${rn}, so the ${belt} fight goes to sealed bids. Envelopes are opened on ${Q(day+10,'long')}.`,`Bid high and you stage it, at a price. Bid low or not at all and ${rn} control it: their date, their gate.`,`The champion takes 70% of the winning bid, the challenger 30%.`],refs:{fighterId:mine.id},actions:[{key:'open',label:'Open the fighter',route:`/fighter/${mine.id}`}]});}
 for(const x of Object.values(w.live)){if(!x.resolved&&day>=x.dueDay){try{PBResolve(ctx,x);}catch(e){delete w.live[x.titleId];}}}
 // A fight you lost the bid for: they pay the purses and take the gate.
 for(const [boutId,a] of Object.entries(w.away)){const b=s.tables.bouts[boutId];if(!b||['cancelled','no_contest'].includes(b.status)){delete w.away[boutId];continue;}if(b.status!=='completed')continue;const e=s.tables.events[b.eventId];let gate=0;if(e)try{gate=FWMoney(s,e).gate;}catch(err){}
  const cut=Math.round(gate*a.share),rn=s.tables.companies[a.rivalCid]?.shortName??s.tables.companies[a.rivalCid]?.name??'The bid winner';
  try{BZTake(s,a.bid,'exp_purses',`${rn} pay the purses as bid winner`,{eventId:b.eventId,boutId});BZPay(s,cut,'exp_production',`${rn} take ${Math.round(a.share*100)}% of the gate as bid winner`,{eventId:b.eventId,boutId});}catch(err){}
  ut(s,{category:'finance',priority:'normal',title:`Purse bid settled with ${rn}`,body:[`${rn} won the bid, so they have paid the purses (${U({amount:a.bid,currency:a.currency})}) and taken ${U({amount:cut,currency:a.currency})}, which is 70% of the gate.`]});delete w.away[boutId];}
 for(const k of Object.keys(w.closed)){const t=s.tables.titles[k];if(!t||!t.mandatoryChallengerId)delete w.closed[k];}}
function PBErrors(s,c){const f=s.tables.fighters[c.fighterId],x=f&&PBLive(s,f.id);if(!x)return [SFError('No purse bid is open for that fighter.')];if(!Number.isInteger(c.amount)||c.amount<0)return [SFError('Enter a whole amount.')];if(c.amount>0&&c.amount<x.min)return [SFError(`The lowest bid the body will accept is ${U({amount:x.min,currency:x.currency})}.`)];if(c.amount>0&&at(s,s.player.companyId)<c.amount*.2)return [SFError('The body wants to see a fifth of the bid in your bank before it will take the envelope.')];return td(s);}
function PBRegister(){ke('SubmitPurseBid',{validate:PBErrors,apply(ctx,c){const s=ctx.state,x=PBLive(s,c.fighterId);x.bid=c.amount||undefined;x.bidDay=s.clock.day;ctx.note(c.amount?'Your bid is sealed.':'You will not bid.');}});}
function PBCard({fighterId}){const s=Se(),st=Te(),x=s?PBLive(s,fighterId):null,[v,setV]=z('');if(!s||!x)return null;const f=s.tables.fighters[fighterId],o=s.tables.fighters[x.oppId],rival=s.tables.companies[x.rivalCid],rn=rival?.shortName??rival?.name??'the rival',u=a=>U({amount:a,currency:x.currency}),busy=st.busy.value||st.advancing.value,n=Math.round(Number(v)||0)*100,cash=at(s,s.player.companyId),t=s.tables.titles[x.titleId];
 return l('section',{class:'card pb-card','data-testid':'pb-card',children:[l('span',{class:'ci-kicker',children:'SEALED PURSE BIDS'}),l('h3',{children:`${f.lastName} v ${o?.lastName??'?'} · ${typeof BTName==='function'?BTName(s,t):t?.name}`}),
  l('p',{children:`Envelopes are opened on ${Q(x.dueDay,'long')}. The highest bid stages the fight, and the bid is the purse money: 70% to the champion, 30% to the challenger. ${f.lastName} is the ${x.champIsMine?'champion':'challenger'}.`}),
  l('p',{class:'small muted',children:`Lowest bid allowed: ${u(x.min)}. Your matchmaker thinks ${rn} will come in somewhere between ${u(Math.round(x.base*.75/50000)*50000)} and ${u(Math.round(x.base*1.3/50000)*50000)}. That is a guess. You have ${u(cash)} in the bank, and the body wants to see a fifth of any bid there.`}),
  x.bid?l('p',{'data-testid':'pb-sealed',children:[l('strong',{children:`Your sealed bid: ${u(x.bid)}.`}),' You can change it until the envelopes are opened.']}):null,
  l('div',{class:'pb-row',children:[l('label',{class:'small muted',children:`Your bid, in whole ${x.currency}`}),l('input',{type:'number',class:'input','data-testid':'pb-amount',min:x.min/100,step:500,value:v,placeholder:String(Math.round(x.base/100)),onInput:e=>setV(e.currentTarget.value)}),l('button',{class:'btn btn-primary btn-sm',disabled:busy||n<x.min,'data-testid':'pb-submit',onClick:()=>st.execute({type:'SubmitPurseBid',fighterId,amount:n}),children:x.bid?'Change the bid':'Seal the bid'}),l('button',{class:'btn btn-sm btn-ghost',disabled:busy,'data-testid':'pb-none',onClick:()=>st.execute({type:'SubmitPurseBid',fighterId,amount:0}),children:'Do not bid'})]})]});}
function PBCalItems(s){return Object.values(PBData(s).live).filter(x=>!x.resolved).map(x=>({day:x.dueDay,text:`Purse bids opened: ${s.tables.fighters[x.mineId]?.lastName}`,route:'/fighter/'+x.mineId}));}

// ================= 8. television =================
const TVNames=['Ringside Network','Crown Sport','Northern Television','Canal Uno','Apex Fight Night','Meridian Sport'];
function TVName(s,n){return TVNames[Math.floor(PDHash(s.meta.seed+':tv:'+n)*TVNames.length)];}
// Older careers have broadcasters with no name.
function TVRepair(s,w){for(const [x,n] of [...(w.history??[]).map((h,i)=>[h,i]),[w.deal,w.history?.length??0],[w.offer,w.history?.length??0]])if(x&&!x.name){x.name=TVName(s,n);for(const m of Object.values(s.tables.inbox))if(/^undefined[ :]/.test(m.title))m.title=m.title.replace('undefined',x.name);}}
function TVData(s){return s?.player?.tv??{};}
function TVWrite(s){return s.player.tv??(s.player.tv={version:1,deal:null,offer:null,history:[]});}
function TVShows(s,from,to){const cid=s.player.companyId;return Object.values(s.tables.events).filter(e=>e.promoterCompanyId===cid&&e.status==='completed'&&e.day>=from&&e.day<=to).sort((a,b)=>a.day-b.day);}
function TVHead(s,e){const bouts=(e.boutIds??[]).map(id=>s.tables.bouts[id]).filter(b=>b&&b.status==='completed'),head=bouts.find(b=>b.position==='headline')??bouts[0];if(!head)return {pub:0,name:'nobody'};let best=0,name='';for(const id of [head.fighterAId,head.fighterBId]){const f=s.tables.fighters[id];let v=0;try{v=FRPublic(s,f).score;}catch(err){}if(v>=best){best=v;name=f?oe(s,f.id):'';}}return {pub:Math.round(best),name,bout:head};}
function TVTerms(s,again){const day=s.clock.day,shows=TVShows(s,day-540,day).slice(-3),cur=Vs(s,s.player.companyId);let purses=0,pub=0;for(const e of shows){for(const id of e.boutIds??[]){const b=s.tables.bouts[id];if(b&&b.status==='completed')purses+=(b.purseA?.amount??0)+(b.purseB?.amount??0);}pub+=TVHead(s,e).pub;}
 const n=Math.max(1,shows.length),per=Math.max(300000,Math.round(purses/n*.35/50000)*50000),avg=pub/n;
 return {shows:again?Math.min(6,again.shows+1):4,per:again?Math.round(again.per*1.3/50000)*50000:per,minPub:Math.max(25,Math.min(80,Math.round(again?again.minPub+5:avg*.85))),currency:cur,months:12};}
function TVCheckpoints(d){const out=[];for(let k=1;k<=d.shows;k++)out.push({k,day:Math.round(d.start+k*365/d.shows)+(k===d.shows?0:30)});return out;}
function TVEnd(ctx,why,cool){const s=ctx.state,w=TVWrite(s),d=w.deal;if(!d)return;w.history.push({name:d.name,start:d.start,end:s.clock.day,delivered:d.delivered,shows:d.shows,why});if(w.history.length>8)w.history.shift();w.deal=null;w.nextOfferDay=s.clock.day+cool;}
function TVDaily(ctx){TYRescue(ctx.state);
 const s=ctx.state,cid=s.player.companyId;if(!cid)return;const w=TVWrite(s),day=s.clock.day,u=(a,c)=>U({amount:a,currency:c});w.startDay??=day;TVRepair(s,w);
 if(w.offer&&day>w.offer.expires){w.offer=null;w.nextOfferDay=day+180;}
 const d=w.deal;
 if(d){
  for(const e of TVShows(s,d.start,d.end)){if(d.seen.includes(e.id))continue;d.seen.push(e.id);const h=TVHead(s,e);
   if(h.pub>=d.minPub){d.delivered++;BZTake(s,d.per,'rev_broadcast',`${d.name}: fee for ${e.name}`,{eventId:e.id});d.paid+=d.per;ut(s,{category:'finance',priority:'low',title:`${d.name} paid for ${e.name}`,body:[`${u(d.per,d.currency)} under the television deal. That is ${d.delivered} of ${d.shows} shows delivered.`]});}
   else{d.weak++;ut(s,{category:'finance',priority:'normal',title:`${d.name} would not pay for ${e.name}`,body:[`The deal calls for a main event with a name the public knows (${d.minPub}/100 or better). ${h.name||'The headliner'} is at ${h.pub}. They showed it and paid nothing, and it does not count as one of your ${d.shows}.`]});}}
  for(const c of TVCheckpoints(d)){if(day<c.day||d.warned.includes(c.k)||d.delivered>=c.k)continue;d.warned.push(c.k);d.strikes++;
   if(d.strikes>=2||c.k===d.shows){TVEnd(ctx,'walked',365);try{Ye(ctx,{headline:`${d.name} end deal with ${s.tables.companies[cid].name}`,body:['The broadcaster says the dates it was promised were not delivered.'],kind:'announcement',refs:{},countryId:s.tables.companies[cid].countryId});}catch(e){}ut(s,{category:'finance',priority:'high',title:`${d.name} have walked away`,body:[`You delivered ${d.delivered} of the ${d.shows} shows the deal called for. They have ended it and nobody in television will talk to you for a year.`]});return;}
   ut(s,{category:'finance',priority:'high',title:`${d.name}: you are behind on dates`,body:[`By now the deal called for ${c.k} show${c.k===1?'':'s'} with a proper main event. You have delivered ${d.delivered}. Miss the next date too and they walk.`],actions:[{key:'open',label:'Open the season',route:'/hub?view=season'}]});}
  if(w.deal&&day>=d.end){const ok=d.delivered>=d.shows;TVEnd(ctx,ok?'completed':'walked',ok?0:365);if(ok){const t=TVTerms(s,d);w.offer={...t,name:d.name,day,expires:day+21,renewal:true};ut(s,{category:'finance',priority:'high',title:`${d.name} want another year`,body:[`You delivered every date. They offer ${u(t.per,t.currency)} a show for ${t.shows} shows over the next twelve months, with a main-event name at ${t.minPub}/100 or better.`],actions:[{key:'yes',label:'Sign it',command:{type:'AnswerTV',payload:{answer:'accept'}}},{key:'no',label:'Turn it down',command:{type:'AnswerTV',payload:{answer:'decline'}}}]});}}
  return;}
 if(w.offer||day<(w.nextOfferDay??w.startDay+150)||day%7!==5)return;
 if(TVShows(s,day-365,day).length<2)return;
 const t=TVTerms(s,null),name=TVName(s,w.history.length);w.offer={...t,name,day,expires:day+21};
 ut(s,{category:'finance',priority:'high',title:`${name} offer a television deal`,body:[`${t.shows} shows over twelve months at ${u(t.per,t.currency)} a show, paid when each one is delivered.`,`Each needs a main event with a name the public knows: ${t.minPub}/100 or better. The dates are spread through the year, and they check.`,'Deliver them all and they come back with more money. Fall two dates behind and they walk, and television stays away for a year.'],actions:[{key:'yes',label:'Sign it',command:{type:'AnswerTV',payload:{answer:'accept'}}},{key:'no',label:'Turn it down',command:{type:'AnswerTV',payload:{answer:'decline'}}}]});}
function TVRegister(){ke('AnswerTV',{validate(s,c){if(!TVData(s).offer)return [SFError('There is no television offer on the table.')];return ['accept','decline'].includes(c.answer)?td(s):[SFError('Choose an answer.')];},
 apply(ctx,c){const s=ctx.state,w=TVWrite(s),o=w.offer,day=s.clock.day;w.offer=null;if(c.answer==='decline'){w.nextOfferDay=day+240;ctx.note('You turned television down.');return;}
  w.deal={name:o.name,shows:o.shows,per:o.per,minPub:o.minPub,currency:o.currency,start:day,end:day+365,delivered:0,weak:0,paid:0,strikes:0,seen:TVShows(s,day,day).map(e=>e.id),warned:[]};ctx.note(`Signed with ${o.name}.`);}});}
function TVCalItems(s){const d=TVData(s).deal;if(!d)return [];return TVCheckpoints(d).filter(c=>d.delivered<c.k).map(c=>({day:c.day,text:`${d.name}: show ${c.k} of ${d.shows} due`}));}
function TVPanel(){const s=Se(),st=Te();if(!s)return null;const w=TVData(s),d=w.deal,o=w.offer,busy=st.busy.value||st.advancing.value,u=(a,c)=>U({amount:a,currency:c});
 if(!d&&!o)return l('div',{class:'tv-panel','data-testid':'tv-panel',children:[l('h4',{children:'Television'}),l('p',{class:'small muted',children:w.history?.at(-1)?.why==='walked'?'No deal. The last broadcaster walked, and the others heard about it.':'No deal. Put on a couple of shows with names the public knows and the broadcasters come to you.'})]});
 if(o&&!d)return l('div',{class:'tv-panel','data-testid':'tv-panel',children:[l('h4',{children:`Television · offer from ${o.name}`}),l('p',{children:`${o.shows} shows in twelve months at ${u(o.per,o.currency)} each. Main event at ${o.minPub}/100 with the public or better. Offer stands until ${Q(o.expires,'short')}.`}),l('div',{class:'btn-row',children:[l('button',{class:'btn btn-primary btn-sm',disabled:busy,'data-testid':'tv-accept',onClick:()=>st.execute({type:'AnswerTV',answer:'accept'}),children:'Sign it'}),l('button',{class:'btn btn-sm',disabled:busy,'data-testid':'tv-decline',onClick:()=>st.execute({type:'AnswerTV',answer:'decline'}),children:'Turn it down'})]})]});
 const next=TVCheckpoints(d).find(c=>d.delivered<c.k);
 return l('div',{class:'tv-panel','data-testid':'tv-panel',children:[l('h4',{children:`Television · ${d.name}`}),l('div',{class:'fx-strip',children:[['Delivered',`${d.delivered} of ${d.shows}`],['Per show',u(d.per,d.currency)],['Paid so far',u(d.paid,d.currency)],['Main event needs',`${d.minPub}/100 public`],['Next date due',next?Q(next.day,'short'):'All delivered'],['Runs to',Q(d.end,'short')]].map(([k,v])=>l('div',{class:'fx-fact',children:[l('small',{children:k}),l('strong',{children:v})]},k))}),d.strikes?l('p',{class:'small fx-inj',children:'You have missed a date. Miss another and they walk.'}):null]});}

// ================= 9. pull-outs and boxing hurt =================
const POReasons=['a cut in sparring','a hand injury in camp','flu','a row with his own promoter','trouble making the weight'],POParts=['right hand','left hand','ribs','back','knee','shoulder'];
function POFind(ctx,b,withdrawnId){
 const s=ctx.state,e=s.tables.events[b.eventId],side=b.fighterAId===withdrawnId?'A':'B',stayId=side==='A'?b.fighterBId:b.fighterAId;let list=[];
 try{list=FMXOpponentList(s,stayId,e?.id,b.scheduledRounds,'','all',e?.day).options??[];}catch(err){}
 const rank={'competitive range':0,'stay busy':1,'step up':2};list=list.filter(o=>o.fighterId!==withdrawnId&&o.availability==='available').sort((x,y)=>(rank[x.category]??1)-(rank[y.category]??1)).slice(0,10);
 for(const o of list){let purse;try{purse=vf(s,o.fighterId,{day:e?.day,opponentId:stayId,boutId:b.id,eventId:b.eventId});}catch(err){continue;}
  const errs=rA(ctx,{type:'ArrangeReplacement',boutId:b.id,withdrawnFighterId:withdrawnId,replacementFighterId:o.fighterId,purse});if(!errs.length)return o.fighterId;}
 return null;}
function POReplace(ctx,b){
 const s=ctx.state,po=b.po,e=s.tables.events[b.eventId];if(!po||po.resolved)return false;const got=POFind(ctx,b,po.fighterId);
 if(got){po.resolved=s.clock.day;po.replacement=got;if(e?.quickFight?.boutId===b.id){e.quickFight.status='running';e.quickFight.opponentId=got;e.quickFight.reason=undefined;try{QFStep(ctx,e);}catch(err){}}
  ut(s,{category:'event',priority:'normal',title:`Late replacement: ${oe(s,got)} steps in`,body:[`${oe(s,po.fighterId)} is out. ${oe(s,got)} has taken the fight at short notice. Short-notice opponents cost more and sell fewer tickets, and the contract still has to be signed.`],refs:{eventId:b.eventId},actions:[{key:'open',label:'Open the show',route:`/event/${b.eventId}`}]});return true;}
 return false;}
function POCancel(ctx,b,reason){const errs=rA(ctx,{type:'CancelBout',boutId:b.id,reason});if(b.po)b.po.resolved=ctx.state.clock.day;return errs;}
function POAfterBouts(ctx){
 const s=ctx.state,cid=s.player.companyId;if(!cid)return;const day=s.clock.day;
 for(const b of KORecentBouts(s)){if(b.poLogged||b.status!=='completed'||!b.result)continue;b.poLogged=true;
  for(const fid of [b.fighterAId,b.fighterBId]){const f=s.tables.fighters[fid],h=f?.hurt;if(!h||h.boutId!==b.id)continue;f.hurt=undefined;if(h.answer!=='box'||f.promoterCompanyId!==cid)continue;
   const inj=f.inj??(f.inj={part:h.part,count:0}),p=BZPro(f),bad=BZRng(s,'hurt:'+f.id).chance(Math.min(.85,.4+.15*inj.count));
   if(bad){inj.part=h.part;inj.count++;inj.last=day;const off=60+30*inj.count;f.condition.medicalSuspensionUntil=Math.max(f.condition.medicalSuspensionUntil??0,day+off);const amb=(f.personality?.ambition??50)>=60;
    try{RLNote(ctx,f.id,amb?{trust:-1}:{trust:-3,resentment:2},`Boxed with a bad ${h.part} and made it worse`);}catch(e){}
    ut(s,{category:'fighter',priority:'high',title:`${f.lastName} made the ${h.part} worse`,body:[`${p.He} boxed hurt and the ${h.part} has gone properly this time. ${p.He} is out for about ${Math.round(off/30)} months.`,inj.count>=2?`That is ${inj.count} times now. It will keep coming back, and each time is longer.`:`It is a weakness now. It is more likely to go again in a future camp.`],refs:{fighterId:f.id},actions:[{key:'open',label:'Open the fighter',route:`/fighter/${f.id}`}]});}
   else ut(s,{category:'fighter',priority:'low',title:`${f.lastName} got through it`,body:[`${p.He} boxed with the bad ${h.part} and it held up.`],refs:{fighterId:f.id}});}}}
function PODaily(ctx){
 const s=ctx.state,cid=s.player.companyId;if(!cid)return;const day=s.clock.day;POAfterBouts(ctx);
 for(const e of Object.values(s.tables.events)){if(e.promoterCompanyId!==cid||e.day<=day||e.day-day>18||['cancelled','completed'].includes(e.status))continue;const left=e.day-day;
  for(const id of e.boutIds??[]){const b=s.tables.bouts[id];if(!b||['cancelled','completed','no_contest','proposed'].includes(b.status))continue;const sd=BZSide(s,b);if(!sd)continue;
   // an answer that never came
   if(b.po&&!b.po.resolved&&day>=b.po.deadline){if(!POReplace(ctx,b)){POCancel(ctx,b,`${oe(s,b.po.fighterId)} withdrew and no replacement could be found`);ut(s,{category:'event',priority:'high',title:`Fight off: no replacement for ${oe(s,b.po.fighterId)}`,body:['Nobody suitable would take it at that notice. The fight is off the card.'],refs:{eventId:e.id},actions:[{key:'open',label:'Open the show',route:`/event/${e.id}`}]});}continue;}
   if(b.po)continue;
   // the opponent pulls out
   if(!sd.both&&left>=4&&!(b.titleIds?.length)&&b.agreementA&&b.agreementB){const o=sd.opp,age=Bt(o.dob,day),rng=nt(s.meta.seed,`po:${b.id}:${day}`);
    if(rng.chance(.006*(age>=34?1.4:1)*((o.condition?.wear??0)>=60?1.3:1))){const reason=POReasons[rng.int?rng.int(0,POReasons.length-1):Math.floor(rng.float()*POReasons.length)];b.po={fighterId:o.id,day,reason,deadline:Math.min(day+3,e.day-2)};
     ut(s,{category:'event',priority:'critical',title:`${oe(s,o.id)} has pulled out`,body:[`${oe(s,o.id)} is out of the ${sd.mine.lastName} fight on ${Q(e.day,'long')}: ${reason}. ${left} days to go.`,'The office can find a late replacement: he will cost more than he should, and the gate will suffer. Or call the fight off.',`If you do nothing by ${Q(b.po.deadline,'short')} the office will look for a replacement.`],refs:{eventId:e.id,boutId:b.id},actions:[{key:'replace',label:'Find a late replacement',command:{type:'LateReplacement',payload:{boutId:b.id}}},{key:'off',label:'Call the fight off',command:{type:'CallOffBout',payload:{boutId:b.id}}},{key:'open',label:'Open the show',route:`/event/${e.id}`}]});continue;}}
   // your own man carries something into the fight
   for(const f of sd.both?[sd.mine,sd.opp]:[sd.mine]){if(f.hurt||left>14||left<5)continue;b.niggle??={};if(b.niggle[f.id])continue;b.niggle[f.id]=day;const inj=f.inj,rng=nt(s.meta.seed,`ng:${b.id}:${f.id}`);
    if(!rng.chance(Math.min(.5,.07*(1+(inj?.count??0)*.9)*((f.condition?.wear??0)>=60?1.3:1))))continue;const part=inj&&rng.chance(.65)?inj.part:POParts[Math.floor(rng.float()*POParts.length)],p=BZPro(f);
    f.hurt={boutId:b.id,part,day,deadline:e.day-3,again:!!(inj&&inj.part===part)};
    ut(s,{category:'fighter',priority:'critical',title:`${f.lastName} has hurt ${p.his} ${part}`,body:[`${left} days out and ${f.lastName} has ${f.hurt.again?'the same '+part+' trouble again':'a problem with '+p.his+' '+part}. Nobody outside the gym knows.`,`${p.He} can box with it: ${p.he} will not be at ${p.his} best, and there is a real chance it goes properly and costs ${p.him} months. Or you pull ${p.him} out and lose the fight.`,(f.personality?.ambition??50)>=60?`${p.He} wants to fight.`:`${p.He} will do what you say.`],refs:{fighterId:f.id},actions:[{key:'box',label:`Let ${p.him} box`,command:{type:'BoxHurt',payload:{fighterId:f.id,choice:'box'}}},{key:'pull',label:`Pull ${p.him} out`,command:{type:'BoxHurt',payload:{fighterId:f.id,choice:'pull'}}}]});}}}
 for(const id of s.tables.companies[cid]?.rosterFighterIds??[]){const f=s.tables.fighters[id],h=f?.hurt;if(!h)continue;const b=s.tables.bouts[h.boutId];if(!b||['cancelled','no_contest'].includes(b.status)){f.hurt=undefined;continue;}
  if(!h.answer&&day>=h.deadline){try{POHurtApply(ctx,f,(f.personality?.ambition??50)>=55?'box':'pull',true);}catch(e){h.answer='box';}}}}
function POHurtApply(ctx,f,choice,auto){
 const s=ctx.state,h=f.hurt,p=BZPro(f),amb=(f.personality?.ambition??50)>=60,m=MGOf(s,f);for(const x of Object.values(s.tables.inbox))if(!x.resolved&&x.refs?.fighterId===f.id&&/ has hurt (his|her) /.test(x.title))x.resolved=true;
 if(choice==='box'){h.answer='box';f.condition.sharpness=Math.max(20,(f.condition.sharpness??50)-10);f.condition.conditioning=Math.max(25,(f.condition.conditioning??50)-6);
  if(!auto){try{RLNote(ctx,f.id,amb?{trust:1}:{trust:-1},amb?`You let ${p.him} box with the bad ${h.part}`:`You sent ${p.him} out with a bad ${h.part}`);}catch(e){}if(m&&(m.manager.judgement??50)>=60)MGMove(f,-5);}
  ctx.note?.(`${f.lastName} boxes with the bad ${h.part}.`);return;}
 h.answer='pull';const b=s.tables.bouts[h.boutId],errs=b?rA(ctx,{type:'CancelBout',boutId:b.id,reason:`${oe(s,f.id)} injured in camp (${h.part})`}):[];
 if(errs.length){h.answer='box';ctx.note?.('The fight could not be called off: '+errs.map(e=>e.message).join(' '));return;}
 f.inj=f.inj??{part:h.part,count:0};f.inj.part=h.part;f.inj.last=s.clock.day;f.condition.medicalSuspensionUntil=Math.max(f.condition.medicalSuspensionUntil??0,s.clock.day+21);f.hurt=undefined;
 if(!auto){try{RLNote(ctx,f.id,amb?{trust:-1}:{trust:2},amb?`You pulled ${p.him} out when ${p.he} wanted to fight`:`You pulled ${p.him} out rather than risk the ${h.part}`);}catch(e){}if(m)MGMove(f,3);}
 ctx.note?.(`${f.lastName} is out. Three weeks to let the ${h.part} settle.`);}
function PORegister(){
 ke('LateReplacement',{validate(s,c){const b=s.tables.bouts[c.boutId];if(!b?.po||b.po.resolved)return [SFError('Nobody has pulled out of that fight.')];return td(s);},apply(ctx,c){const b=ctx.state.tables.bouts[c.boutId];if(!POReplace(ctx,b))throw new $e('late_replacement','Nobody suitable would take the fight at this notice. Call it off, or find an opponent by hand.','find a replacement');ctx.note('A replacement has been found.');}});
 ke('CallOffBout',{validate(s,c){const b=s.tables.bouts[c.boutId];if(!b?.po||b.po.resolved)return [SFError('Nobody has pulled out of that fight.')];return td(s);},apply(ctx,c){const s=ctx.state,b=s.tables.bouts[c.boutId],errs=POCancel(ctx,b,`${oe(s,b.po.fighterId)} withdrew: ${b.po.reason}`);if(errs.length)throw new $e('call_off',errs.map(e=>e.message).join(' '),'call the fight off');ctx.note('The fight is off.');}});
 ke('BoxHurt',{validate(s,c){const f=s.tables.fighters[c.fighterId];if(!f||f.promoterCompanyId!==s.player.companyId||!f.hurt||f.hurt.answer)return [SFError('There is nothing to decide.')];return ['box','pull'].includes(c.choice)?td(s):[SFError('Choose.')];},apply(ctx,c){POHurtApply(ctx,ctx.state.tables.fighters[c.fighterId],c.choice,false);}});
}
function POCard({fighterId}){const s=Se(),st=Te();const f=s?.tables.fighters[fighterId];if(!s||!f||!FMXIsOwn(s,f))return null;const h=f.hurt,inj=f.inj,p=BZPro(f),busy=st.busy.value||st.advancing.value;if(!h&&!(inj?.count>0))return null;
 return l('section',{class:'card po-card','data-testid':'po-card',children:[l('span',{class:'ci-kicker',children:'INJURIES'}),
  h?l('div',{children:[l('p',{children:h.answer==='box'?`Boxing with a bad ${h.part}. Not at ${p.his} best, and it may go properly on the night.`:`Has hurt ${p.his} ${h.part} in camp${h.again?', the same trouble as before':''}. Decide by ${Q(h.deadline,'short')}.`}),!h.answer?l('div',{class:'btn-row',children:[l('button',{class:'btn btn-sm btn-primary',disabled:busy,'data-testid':'po-box',onClick:()=>st.execute({type:'BoxHurt',fighterId,choice:'box'}),children:`Let ${p.him} box`}),l('button',{class:'btn btn-sm',disabled:busy,'data-testid':'po-pull',onClick:()=>st.execute({type:'BoxHurt',fighterId,choice:'pull'}),children:`Pull ${p.him} out`})]}):null]}):null,
  inj?.count>0?l('p',{class:'small muted',children:`The ${inj.part} has gone ${inj.count===1?'once':inj.count+' times'}. It is more likely to trouble ${p.him} in camp, and worse each time.`}):null]});}

// ================= 10. the end, and after =================
function RTData(s){return s?.player?.after??{alumni:{}};}
function RTWrite(s){const w=s.player.after??(s.player.after={version:1,alumni:{},roster:[]});w.alumni??={};w.roster??=[];return w;}
function RTShot(s,f){const age=Bt(f.dob,s.clock.day),wear=f.condition?.wear??0,last=(f.record?.formLog??[]).slice(-3),losses=last.filter(x=>x.r==='L').length;return age>=38||(age>=33&&wear>=70)||(age>=34&&losses>=2)||wear>=85;}
function RTRivalEdge(s){const day=s.clock.day;return Object.values(RTData(s).alumni).some(a=>a.role==='rival'&&day<a.until)?1.2:1;}
function RTRoleText(a){return a.role==='coach'?'In your gym most days, working with the young ones':a.role==='pundit'?(a.trust>=50?'On television, and kind about your shows':'On television, and not kind about you'):a.role==='rival'?'Advising a rival promoter, and knows your stable':a.role==='back'?'Came back':'Out of the sport';}
function RTAfterBouts(ctx){
 const s=ctx.state,cid=s.player.companyId;if(!cid)return;const w=RTWrite(s),day=s.clock.day;
 for(const b of KORecentBouts(s)){if(b.rtLogged||b.status!=='completed'||!b.result)continue;b.rtLogged=true;const sd=BZSide(s,b);if(!sd)continue;
  for(const [f,side] of sd.both?[[sd.mine,'A'],[sd.opp,'B']]:[[sd.mine,sd.side]]){const out=b.result.outcome,won=out===side,lost=(out==='A'||out==='B')&&!won,stop=/^(KO|TKO|RTD)/.test(b.result.method??''),p=BZPro(f);
   if(lost&&stop&&f.rt&&!f.rt.asked&&!f.rt.blamed){f.rt.blamed=day;try{FRPublicBump(f,0,-3,0);RLNote(ctx,f.id,{trust:-2},`You kept matching ${p.him} when people said ${p.he} should stop`);}catch(e){}const m=MGOf(s,f);if(m)MGMove(f,-10);
    try{Ye(ctx,{headline:`Questions for ${s.tables.companies[cid].name} after ${f.lastName} is stopped`,body:[`${oe(s,f.id)} was stopped again. People in the sport have been saying for a while that ${p.he} should not be boxing, and ${p.his} promoter never had the conversation.`],kind:'opinion',refs:{fighterIds:[f.id]},countryId:f.nationalityCountryIds?.[0]});}catch(e){}}
   if(won&&b.position==='headline'){const pun=Object.entries(w.alumni).find(([id,a])=>a.role==='pundit'&&day<a.until);if(pun&&nt(s.meta.seed,`pun:${b.id}`).chance(.4)){const [pid,a]=pun,kind=a.trust>=50;try{FRPublicBump(f,kind?1.5:0,kind?1:-1.5,0);FRPublicNote(s,f,kind,kind?`${a.name} talked ${p.him} up on television`:`${a.name} ran ${p.him} down on television`);}catch(e){}}}}}}
function RTDaily(ctx){
 const s=ctx.state,cid=s.player.companyId;if(!cid)return;const w=RTWrite(s),day=s.clock.day,roster=s.tables.companies[cid]?.rosterFighterIds??[];RTAfterBouts(ctx);
 // Somebody on your books has retired. What does he do now?
 for(const id of w.roster){const f=s.tables.fighters[id];if(!f||f.status!=='retired'||w.alumni[id])continue;let trust=50;try{trust=Math.round(gi(s,id,cid)?.trust??50);}catch(e){}
  const tac=(Qi.tactical??[]).reduce((a,k)=>a+(f.attributes[k]??50),0)/Math.max(1,(Qi.tactical??[]).length),bouts=f.record.wins+f.record.losses+f.record.draws,p=BZPro(f);
  const role=bouts<8?'gone':trust<38?'rival':trust>=55&&tac>=52?'coach':(Re(f)>=55||f.record.wins>=15)?'pundit':'gone';
  w.alumni[id]={name:oe(s,id),day,trust,role,until:day+(role==='coach'?1095:730)};
  if(role!=='gone')ut(s,{category:'fighter',priority:'normal',title:`${oe(s,id)}: what comes next`,body:[role==='coach'?`${p.He} has asked if ${p.he} can help out in the gym. Young fighters on your books will come on a little quicker with ${p.him} around.`:role==='pundit'?(trust>=50?`${p.He} has taken work on television. ${p.He} left on good terms, and it will show when ${p.he} talks about your fighters.`:`${p.He} has taken work on television. ${p.He} did not leave happy, and ${p.he} has a microphone now.`):`${p.He} has gone to work for a rival promoter. ${p.He} knows your fighters and what they are paid. Expect more approaches for the next two years.`]});}
 w.roster=roster.slice();
 if(FWNow.on)return;
 if(day%7===4)for(const id of roster){const f=s.tables.fighters[id];if(!f||f.status==='retired'||f.rt||!RTShot(s,f))continue;f.rt={flag:day};const p=BZPro(f);
  ut(s,{category:'fighter',priority:'normal',title:`${f.lastName}: the talk nobody wants`,body:[`People in the gym are starting to say ${oe(s,id)} should stop. ${p.He} is ${Bt(f.dob,day)} and the miles are showing.`,`You can advise ${p.him} to retire. ${p.He} may thank you or resent you. If you keep matching ${p.him} and ${p.he} is stopped, it is you they will ask about.`],refs:{fighterId:id},actions:[{key:'open',label:'Open the fighter',route:`/fighter/${id}`}]});}
 if(day%30===9){
  const coach=Object.values(w.alumni).some(a=>a.role==='coach'&&day<a.until);
  if(coach)for(const id of roster){const m=s.tables.fighters[id]?.making;if(m&&!m.done)m.bonus=Math.min(12,+(m.bonus+.2).toFixed(2));}
  for(const [id,a] of Object.entries(w.alumni)){const f=s.tables.fighters[id];if(!f){delete w.alumni[id];continue;}if(f.status!=='retired'){if(a.role!=='back'&&f.promoterCompanyId!==cid&&day-a.day>1500)delete w.alumni[id];continue;}
   const months=(day-a.day)/30.44,age=Bt(f.dob,day);if(a.cbAsked||months<12||months>42||age>=40||(f.condition?.wear??0)>=80)continue;
   const need=(f.economy?.reserve?.amount??0)<(f.economy?.monthlyLivingCost?.amount??1)*12?1.6:1;if(!nt(s.meta.seed,`cb:${id}:${day}`).chance(.05*need*(.5+(f.personality?.ambition??50)/100)))continue;a.cbAsked=day;const p=BZPro(f);
   ut(s,{category:'fighter',priority:'high',title:`${a.name} wants to come back`,body:[`${Math.round(months)} months retired and ${p.he} has rung you first. “I have one more run in me. With you, if you will have me.”`,`${p.He} is ${age}. ${p.He} will be rusty and ${p.he} is not the fighter who retired. Say yes and ${p.he} signs for a year. Say no and ${p.he} may try it with somebody else.`],refs:{fighterId:id},actions:[{key:'yes',label:`Bring ${p.him} back`,command:{type:'AnswerComeback',payload:{fighterId:id,answer:'yes'}}},{key:'no',label:`Tell ${p.him} no`,command:{type:'AnswerComeback',payload:{fighterId:id,answer:'no'}}}]});}}}
function RTReturn(s,f){const day=s.clock.day;f.status='active';f.retiredDay=undefined;f.retiringFromDay=undefined;f.comebackDay=day;f.situation='comeback';f.condition.sharpness=Math.min(f.condition.sharpness??30,30);f.condition.conditioning=Math.max(40,Math.min(f.condition.conditioning??50,60));f.bio?.push?.(`Returned to the ring in ${Q(day,'monthYear')}.`);}
function RTRegister(){
 ke('AdviseRetire',{validate(s,c){const f=s.tables.fighters[c.fighterId];if(!f||f.promoterCompanyId!==s.player.companyId||f.status==='retired')return [SFError('Choose a fighter in your stable.')];if(Bt(f.dob,s.clock.day)<30&&(f.condition?.wear??0)<70)return [SFError(`${f.lastName} would laugh at you. There are years left.`)];if(f.rt?.asked&&s.clock.day-f.rt.asked<180)return [SFError('You have had that conversation. Leave it a while.')];let nb=null;try{nb=SMNextBout(s,f.id);}catch(e){}if(nb)return [SFError('Not with a fight booked. Have the conversation afterwards.')];return td(s);},
  apply(ctx,c){const s=ctx.state,cid=s.player.companyId,f=s.tables.fighters[c.fighterId],day=s.clock.day,p=BZPro(f),rt=f.rt??(f.rt={flag:day});rt.asked=day;let trust=50;try{trust=gi(s,f.id,cid)?.trust??50;}catch(e){}
   const wear=f.condition?.wear??0,amb=f.personality?.ambition??50,age=Bt(f.dob,day),broke=(f.economy?.reserve?.amount??0)<(f.economy?.monthlyLivingCost?.amount??1)*12;
   const chance=Math.max(.05,Math.min(.95,.3+wear/250+(trust-50)/120-(amb-50)/110-(broke?.2:0)+(age>=37?.15:0)+(RTShot(s,f)?.1:-.15))),rng=nt(s.meta.seed,`rt:${f.id}:${day}`);
   if(rng.chance(chance)){ctx.created.retired=true;const name=oe(s,f.id);try{RLNote(ctx,f.id,{trust:4},`You told ${p.him} the truth when it was time`);}catch(e){}Eh(ctx,f.id,`on the advice of ${p.his} promoter`,rng);
    ut(s,{category:'fighter',priority:'normal',title:`${name} has retired`,body:[`“You are right. I knew it before you said it.” ${p.He} goes out on ${p.his} own terms, and the rest of your stable saw how you handled it.`],refs:{fighterId:f.id}});
    for(const id of s.tables.companies[cid]?.rosterFighterIds??[]){if(id!==f.id&&nt(s.meta.seed,`rtw:${id}:${day}`).chance(.35)){try{ye(ctx,id,cid,{trust:1});}catch(e){}}}}
   else{rt.refused=day;try{RLNote(ctx,f.id,{trust:-3,resentment:2},`You told ${p.him} to retire. ${p.He} did not want to hear it`);}catch(e){}const m=MGOf(s,f);if(m)MGMove(f,-6);
    ut(s,{category:'fighter',priority:'normal',title:`${f.lastName} will not hear of it`,body:[broke?`“And live on what? Get me a fight.” ${p.He} cannot afford to stop, and ${p.he} resents you for raising it.`:`“I will say when I am finished.” ${p.He} resents you for raising it.`,'You have said it, which is on the record if it goes wrong. You cannot raise it again for six months.'],refs:{fighterId:f.id}});}}});
 ke('AnswerComeback',{validate(s,c){const a=RTData(s).alumni[c.fighterId],f=s.tables.fighters[c.fighterId];if(!a||!a.cbAsked||a.cbDone||!f||f.status!=='retired')return [SFError('There is nothing to answer.')];return ['yes','no'].includes(c.answer)?td(s):[SFError('Choose.')];},
  apply(ctx,c){const s=ctx.state,cid=s.player.companyId,w=RTWrite(s),a=w.alumni[c.fighterId],f=s.tables.fighters[c.fighterId],co=s.tables.companies[cid],p=BZPro(f);a.cbDone=s.clock.day;
   if(c.answer==='yes'){RTReturn(s,f);const cur=f.economy?.monthlyLivingCost?.currency??Vs(s,cid),living=f.economy?.monthlyLivingCost?.amount??100000;
    cK(ctx,co,f,{durationDays:365,minBoutsPerYear:2,minPurse:{amount:Math.round(living*.8/1000)*1000,currency:cur},signingBonus:{amount:0,currency:cur},exclusive:true});a.role='back';
    try{Ye(ctx,{headline:`${a.name} to return with ${co.name}`,body:[`${a.name} is coming out of retirement at ${Bt(f.dob,s.clock.day)}.`],kind:'announcement',refs:{fighterIds:[f.id]},countryId:f.nationalityCountryIds?.[0]});}catch(e){}ctx.note(`${a.name} is back on your books for a year.`);}
   else if(nt(s.meta.seed,`cbno:${f.id}`).chance(.5)){RTReturn(s,f);a.role='gone';try{Ye(ctx,{headline:`${a.name} announces comeback`,body:[`${a.name} is coming out of retirement and is looking for a promoter.`],kind:'announcement',refs:{fighterIds:[f.id]},countryId:f.nationalityCountryIds?.[0]});}catch(e){}ctx.note(`${p.He} is doing it anyway, without you.`);}
   else ctx.note(`${p.He} takes it. ${p.He} stays retired.`);}});
}
function RTCard({fighterId}){const s=Se(),st=Te();const f=s?.tables.fighters[fighterId];if(!s||!f||!FMXIsOwn(s,f)||!f.rt||f.status==='retired')return null;const p=BZPro(f),rt=f.rt,busy=st.busy.value||st.advancing.value,day=s.clock.day,wait=rt.asked&&day-rt.asked<180;
 return l('section',{class:'card rt-card','data-testid':'rt-card',children:[l('span',{class:'ci-kicker',children:'THE END OF THE ROAD'}),l('p',{children:rt.refused?`You told ${p.him} to retire on ${Q(rt.refused,'short')}. ${p.He} would not hear of it.`:`People are saying ${f.lastName} should stop. ${p.He} is ${Bt(f.dob,day)}.`}),rt.blamed?l('p',{class:'small fx-inj',children:`${p.He} was stopped after the warnings, and the questions were about you.`}):null,
  l('button',{class:'btn btn-sm',disabled:busy||wait,'data-testid':'rt-advise',title:wait?'You have had that conversation. Leave it six months.':undefined,onClick:()=>st.execute({type:'AdviseRetire',fighterId}),children:`Advise ${p.him} to retire`})]});}
function RTAlumni(){const s=Se();if(!s)return null;const list=Object.entries(RTData(s).alumni).filter(([id,a])=>a.role!=='gone'&&s.clock.day<a.until).slice(-8);if(!list.length)return null;
 return l('div',{class:'tv-panel','data-testid':'rt-alumni',children:[l('h4',{children:'Your old fighters'}),l('ul',{class:'fx-objs',children:list.map(([id,a])=>l('li',{children:[l('a',{href:J('/fighter/'+id),children:a.name}),l('small',{class:'muted',children:RTRoleText(a)})]},id))})]});}
function BZRegister(){MGRegister();PBRegister();TVRegister();PORegister();RTRegister();}
function BZDaily(ctx){for(const run of [MGDaily,PBDaily,TVDaily,PODaily,RTDaily]){try{run(ctx);}catch(e){}}}
