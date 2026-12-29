/* The Promoter 0.1.5: explicit player proposals and shared-term consent.
   Round preferences below are authored GAME rules, not boxing regulations.
   No new contract/payment path: existing negotiations and signatures are used. */
function FPBout(s, n) {
  const b = n?.subject?.kind === 'bout' ? s.tables.bouts[n.subject.boutId] : undefined;
  return b?.fightProposalVersion === 1 ? b : undefined;
}
function FPRounds(s, fighterId, titles = []) {
  const required = titles.length ? pf(s, titles, s.era.worldTitleRounds) : undefined;
  if (required) return [required.scheduledRounds];
  const cap = Math.min(l0(s), s.tables.fighters[fighterId]?.sex === 'F' ? 10 : 15);
  return Array.from({length:Math.max(0,cap-2)},(_,i)=>i+3);
}
function FPRules(s, b, rounds) {
  if (b.titleIds?.length) return pf(s, b.titleIds, rounds);
  const minutes = s.tables.fighters[b.fighterAId]?.sex === 'F' ? 2 : 3;
  const choices = Object.values(s.tables.rulesets).filter(r => r.scheduledRounds === rounds && r.roundMinutes === minutes);
  return choices.find(r => r.id.startsWith('rs_dev_')) ?? choices[0] ?? PRDerivedRules(s,b,rounds);
}
function FPShared(b) { return {scheduledRounds:b.scheduledRounds, billing:b.position ?? 'undercard'}; }
function FPSame(b, terms) { return terms?.scheduledRounds === b.scheduledRounds && (terms?.billing ?? 'undercard') === (b.position ?? 'undercard'); }
function FPHasSignature(b) { return !!(b.agreementA || b.agreementB); }
function FPError(code, message, field) { return {code:'proposal_'+code, message, field, blockedBy:'fight proposal'}; }
function FPLabel(position) { return ({headline:'Main event',co_headline:'Co-main event',chief_support:'Chief support',undercard:'Undercard',preliminary:'Opening bout'})[position] ?? he(position); }
function FPExpenseValue(terms) { return terms.travelCovered ? terms.accommodationCovered ? 'both' : 'travel' : terms.accommodationCovered ? 'hotel' : 'none'; }
function FPExpenses(value) { return {travelCovered:value === 'both' || value === 'travel', accommodationCovered:value === 'both' || value === 'hotel'}; }
function FPExpenseLabel(value) { return ({both:'Promoter pays travel and hotel',travel:'Promoter pays travel only',hotel:'Promoter pays hotel only',none:'Fighter covers travel and hotel'})[value] ?? value; }
function FPSharedErrors(s, n, terms) {
  const b = FPBout(s,n); if (!b) return [];
  const errors = [], event = s.tables.events[b.eventId];
  if (['completed','cancelled','no_contest','in_progress'].includes(b.status) || event && (['completed','cancelled','in_progress'].includes(event.status) || event.day < s.clock.day))
    errors.push(FPError('closed','This fight or show is closed; its terms cannot be changed.'));
  if (!FPRounds(s,b.fighterAId,b.titleIds).includes(terms.scheduledRounds) || !FPRules(s,b,terms.scheduledRounds))
    errors.push(FPError('rounds',`Choose ${FPRounds(s,b.fighterAId,b.titleIds).join(', ')} rounds for this fight. Title-fight distances follow their ruleset.`,'scheduledRounds'));
  if (!['headline','co_headline','chief_support','undercard','preliminary'].includes(terms.billing))
    errors.push(FPError('billing','Select a valid position on the fight card.','billing'));
  else if (event && ru(s,event,terms.billing,b.id) !== terms.billing)
    errors.push(FPError('slot',`${FPLabel(terms.billing)} is already occupied on this show. Choose another slot or rearrange the card before agreeing.`,'billing'));
  if (terms.weightLimitKg !== b.weightLimitKg)
    errors.push(FPError('weight','The weight is fixed to this bout’s division. It cannot be changed in a rounds or purse counter-offer.','weightLimitKg'));
  if (FPHasSignature(b) && !FPSame(b,terms))
    errors.push(FPError('signed','One side has signed. The agreed rounds and card position are locked; a counter-offer cannot silently rewrite their contract.'));
  return errors;
}
function FPProposalErrors(s, t) {
  const b = {id:t.boutId??'new_proposal',fighterAId:t.fighterAId,fighterBId:t.fighterBId,scheduledRounds:t.scheduledRounds,titleIds:t.titleIds??[],position:t.position??'undercard'};
  const errors=[];
  if(!['headline','co_headline','chief_support','undercard','preliminary'].includes(b.position))errors.push(FPError('billing','Select a valid position on the fight card.'));
  if (!FPRounds(s,t.fighterAId,t.titleIds??[]).includes(t.scheduledRounds) || !FPRules(s,b,t.scheduledRounds))
    errors.push(FPError('rounds','Select one of the listed round counts.','scheduledRounds'));
  if (t.proposalExpenses !== undefined && !['both','travel','hotel','none'].includes(t.proposalExpenses)) errors.push(FPError('expenses','Select who covers travel and accommodation.'));
  for (const key of ['purseA','purseB']) if (!t[key] || !Number.isInteger(t[key].amount) || t[key].amount < 0 || !Object.values(s.tables.countries).some(c=>c.currency===t[key].currency))
    errors.push(FPError('purse','Enter each purse as a non-negative amount in a supported currency.',key));
  const event=s.tables.events[t.eventId];
  if(event && ru(s,event,b.position,b.id) !== b.position) errors.push(FPError('slot',`${FPLabel(b.position)} is already taken. Select an available card position.`));
  return errors;
}
function FPPreferredRounds(s, b, fighterId) {
  const f=s.tables.fighters[fighterId]; if(!f) return b.scheduledRounds;
  const count=Cs(f), age=Bt(f.dob,s.clock.day);
  let max=count===0?4:count<4?6:count<8?8:count<14?10:12;
  if (f.amateur?.elite) max=Math.max(max,6);
  for(const id of f.record.boutIds??[]){const bout=s.tables.bouts[id];if(bout?.result) max=Math.max(max,Math.min(15,bout.result.round??0));}
  if(b.titleIds?.length && count>=10)max=Math.max(max,FPRounds(s,fighterId,b.titleIds)[0]);
  if(age>=38 && f.condition.conditioning<50)max=Math.min(max,8);
  if(f.condition.conditioning<35)max=Math.min(max,6);
  return FPRounds(s,fighterId).filter(n=>n<=max).at(-1)??4;
}
function FPRespond(s,n,offer,result) {
  const b=FPBout(s,n); if(!b || n.initiatorCompanyId!==s.player.companyId) return result;
  const fid=n.subject.fighterId, f=s.tables.fighters[fid]; if(!f) return result;
  const wanted=Number(offer.terms.scheduledRounds), max=FPPreferredRounds(s,b,fid);
  if(wanted<=max || result.response.kind==='reject' || result.response.kind==='withdraw')return result;
  const name=oe(s,fid), explanation=`${name}'s team will go up to ${max} rounds at this stage, not ${wanted}. This is their current game assessment of experience and condition.`;
  if(wanted-max>=4 || FPHasSignature(b) || b.titleIds.length)
    return {...result,insulting:false,counterTerms:undefined,response:{kind:'reject',day:s.clock.day,reasons:[explanation,b.titleIds.length?'The title’s required distance cannot be shortened.':FPHasSignature(b)?'The shared fight terms have already been signed.':'Propose a shorter fight or a different opponent.'],openIssues:['scheduledRounds']}};
  const terms={...(result.counterTerms??offer.terms),scheduledRounds:max};
  return {...result,acceptedKeys:(result.acceptedKeys??[]).filter(k=>k!=='scheduledRounds'),counterTerms:terms,response:{kind:'counter',day:s.clock.day,reasons:[explanation,`They propose ${max} rounds instead. Neither fighter’s signed contract is changed by this counter-offer.`,...(result.response.kind==='counter'?result.response.reasons:[])],openIssues:[...new Set(['scheduledRounds',...(result.response.openIssues??[])])]}};
}
function FPRefreshReservation(s,n,terms) {
  const old=n.counterparty;
  const fresh=J0(s,{subject:n.subject,parties:n.parties,initiatorCompanyId:n.initiatorCompanyId,terms});
  n.counterparty={...fresh,patience:Math.min(old?.patience??fresh.patience,fresh.patience),trustAtOpen:old?.trustAtOpen??fresh.trustAtOpen};
}
function FPReoffer(ctx,n,terms,note) {
  const s=ctx.state, event=s.tables.events[n.subject.eventId];
  Ao(s,n.id);Rr(s,x=>x.refs.negotiationId===n.id);
  n.status='open';n.closedDay=undefined;n.conditions=[];
  n.deadlineDay=Math.max(s.clock.day+1,Math.min(event?.day??s.clock.day+30,s.clock.day+30));
  FPRefreshReservation(s,n,terms);
  ae(s,'negotiation_deadline',n.deadlineDay,{negotiationId:n.id});
  Xs(ctx,n.id,Ni(n),terms);
  n.fightRevisionNote=note;
}
function FPAdopt(ctx,n,terms) {
  const s=ctx.state,b=FPBout(s,n);if(!b || FPSame(b,terms))return;
  const before=FPShared(b);b.scheduledRounds=terms.scheduledRounds;b.position=terms.billing;b.rulesetId=PRInstallRules(s,b,b.scheduledRounds).id;
  b.fightTermsHistory??=[];b.fightTermsHistory.push({day:s.clock.day,from:before,to:FPShared(b),sourceNegotiationId:n.id});
  FPRefreshReservation(s,n,terms);
  const note=`Shared terms changed to ${b.scheduledRounds} rounds, ${FPLabel(b.position).toLowerCase()}. Both teams must agree this version before either contract is signed.`;
  for(const other of Object.values(s.tables.negotiations)){
    if(other.id===n.id || other.subject.kind!=='bout' || other.subject.boutId!==b.id || other.status==='executed' || other.initiatorCompanyId!==s.player.companyId)continue;
    const current=s.tables.offers[other.currentOfferId];if(!current)continue;
    FPReoffer(ctx,other,{...current.terms,...FPShared(b),weightLimitKg:b.weightLimitKg},note);
  }
  if(b.eventId){const e=s.tables.events[b.eventId];if(e){gf(s,e);$t(s,e.id);}}
  if(!FPHasSignature(b))b.status='in_negotiation';
  ctx.note(note);
}
function FPSigningErrors(s,n,terms) {
  const b=FPBout(s,n);if(!b)return [];
  const errors=FPSharedErrors(s,n,terms);
  if(!FPSame(b,terms))errors.push(FPError('stale','These terms do not match the current fight proposal. Agree the updated rounds and card position first.'));
  const otherId=n.subject.fighterId===b.fighterAId?b.fighterBId:b.fighterAId;
  const signature=otherId===b.fighterAId?b.agreementA:b.agreementB;
  if(signature){const c=s.tables.contracts[signature];if(c?.terms.kind!=='bout'||!FPSame(b,c.terms.data))errors.push(FPError('mismatch','The other fighter’s contract has different shared terms. No new signature has been made.'));}
  else {
    const other=Object.values(s.tables.negotiations).filter(x=>x.subject.kind==='bout'&&x.subject.boutId===b.id&&x.subject.fighterId===otherId&&x.initiatorCompanyId===n.initiatorCompanyId).at(-1);
    const accepted=other?.status==='agreed'?LS(s,other)?.terms:undefined;
    if(!accepted||!FPSame(b,accepted))errors.push(FPError('other_team',`${oe(s,otherId)} has not agreed the same ${b.scheduledRounds}-round fight and ${FPLabel(b.position).toLowerCase()} slot yet. Review their response first.`));
  }
  return errors;
}
function FPWeightTermsErrors(kind,terms,today) {
  // The engine represents heavyweight's unlimited division by 999, not 999 kg.
  // Keep the legacy global term validator strict; permit only its exact sentinel.
  return Ys(kind,terms,today).filter(x=>!(kind==='bout'&&terms.weightLimitKg===999&&x==='Weight limit must be between 45 kg and 130 kg.'));
}
function FPRegister(){
  ke('ReviseFightProposal',{
    validate(s,t){const b=s.tables.bouts[t.boutId];if(!b||b.fightProposalVersion!==1)return[FPError('missing','This fight does not have an editable proposal.')];
      if(FPHasSignature(b))return[FPError('signed','A fighter has signed: this proposal cannot be replaced.')];
      const n=Object.values(s.tables.negotiations).find(x=>x.subject.boutId===b.id&&x.initiatorCompanyId===s.player.companyId);if(!n)return[FPError('owner','You do not control this proposal.')];
      return [...td(s),...FPSharedErrors(s,n,{scheduledRounds:t.scheduledRounds,billing:t.position,weightLimitKg:b.weightLimitKg}),...FPProposalErrors(s,{...b,...t,companyId:s.player.companyId,titleIds:b.titleIds,eventId:b.eventId})];},
    apply(ctx,t){const s=ctx.state,b=s.tables.bouts[t.boutId],before=FPShared(b);
      b.scheduledRounds=t.scheduledRounds;b.position=t.position;b.purseA={...t.purseA};b.purseB={...t.purseB};b.proposalExpenses=t.proposalExpenses;b.rulesetId=PRInstallRules(s,b,b.scheduledRounds).id;
      b.fightTermsHistory??=[];b.fightTermsHistory.push({day:s.clock.day,from:before,to:FPShared(b),revisedByPlayer:true});b.status='in_negotiation';
      for(const n of Object.values(s.tables.negotiations).filter(n=>n.subject.kind==='bout'&&n.subject.boutId===b.id&&n.initiatorCompanyId===s.player.companyId)){
        const lastPlayer=n.offerIds.map(id=>s.tables.offers[id]).filter(o=>o?.byPartyIndex===Ni(n)).at(-1);const old=lastPlayer?.terms??{};const side=n.subject.fighterId===b.fighterAId?'A':'B';
        FPReoffer(ctx,n,{...old,...FPShared(b),weightLimitKg:b.weightLimitKg,purse:side==='A'?b.purseA:b.purseB,...FPExpenses(t.proposalExpenses)},'Revised proposal sent to both teams; nothing has been signed.');
      }
      if(b.eventId){gf(s,s.tables.events[b.eventId]);$t(s,b.eventId);}ctx.created.boutId=b.id;ctx.note(`Revised ${b.scheduledRounds}-round proposal sent to both teams. Final signatures still require your approval.`);
    }
  });
}
function FPMarket(s,id,opponentId,eventId,rounds){
  if(!id || !s.tables.fighters[id])return undefined;
  const f=s.tables.fighters[id],event=s.tables.events[eventId],company=s.tables.companies[s.player.companyId],country=event?ht(s,event)?.id:company?.countryId;
  const home=Pr(s,f.residenceCityId)?.id;
  return Ml(s,id,{rounds,opponentId,titleOnLine:false,away:!!home&&home!==country,countryId:country,day:event?.day,companyId:company?.id}).expectation;
}
function FPRecommended(m,factor=1.15){return m?{amount:Math.round(m.amount*factor),currency:m.currency}:undefined;}
function FPChoice({number,title,children}){return l('section',{class:'fp-choice',children:[l('div',{class:'fp-choice-head',children:[l('span',{class:'fp-number',children:number}),l('h3',{children:title})]}),children]});}
function FPExpenseSelect({value,onChange,testid='proposal-expenses'}){return l(Oe,{label:'Travel & accommodation',value,onChange,testid,options:['both','travel','hotel','none'].map(value=>({value,label:FPExpenseLabel(value)})),help:'Written into each offer. A team can ask you to cover more.'});}
function FPSummary({s,fighterId,opponentId,rounds,purse,position,expenses}){
  return l('div',{class:'fp-summary','data-testid':'proposal-summary',children:[l('span',{class:'fp-kicker',children:'YOUR PROPOSED TERMS'}),l('strong',{children:`${rounds}-round fight · ${FPLabel(position)}`}),l('p',{children:[opponentId?oe(s,opponentId):fighterId?oe(s,fighterId):'Choose an opponent',purse?` · ${U(purse)} guaranteed`:' · choose a purse']}),l('small',{children:FPExpenseLabel(expenses)}),l('p',{class:'fp-not-binding',children:'A proposal, not a booking. Each team can accept, counter or decline. Both must agree the shared rounds and billing before you sign.'})]});
}
function FPBoutBuilder({eventId,initialPosition,initialFighterId,replaceBoutId,onClose,boutId}){
  const store=Te(),s=Se(),old=s?.tables.bouts[boutId],own=s?Bj(s,eventId):[],available=own.filter(f=>f.available),positions=s?$j(s,eventId):['undercard'];
  const [fid,setFid]=z(old?.fighterAId??(initialFighterId&&available.some(f=>f.id===initialFighterId)?initialFighterId:available[0]?.id??''));
  const [search,setSearch]=z(''),[pool,setPool]=z('recommended');
  const [opp,setOpp]=z(old?.fighterBId??''),[rounds,setRounds]=z(old?.scheduledRounds??6),[position,setPosition]=z(old?.position??(positions.includes(initialPosition)?initialPosition:positions[0]??'undercard'));
  const [expenses,setExpenses]=z(old?.proposalExpenses??'both'),[pa,setPa]=z(old?.purseA),[pb,setPb]=z(old?.purseB),[sending,setSending]=z(false);
  const candidates=Ji(()=>s&&fid&&!old?FMXOpponentList(s,fid,eventId,rounds,search,pool):{options:[]},[s?.revision,fid,eventId,rounds,!!old,search,pool]);
  if(!s)return null;
  const event=s.tables.events[eventId],f=s.tables.fighters[fid],other=s.tables.fighters[opp],currency=s.reportingCurrency;
  const ea=FPMarket(s,fid,opp,eventId,rounds),eb=FPMarket(s,opp,fid,eventId,rounds),purseA=pa??FPRecommended(ea,1.1),purseB=pb??FPRecommended(eb);
  const roundsList=FPRounds(s,fid,old?.titleIds??[]),slots=[...new Set([...(old?[old.position]:[]),...positions])].filter(Boolean);
  const send=async()=>{
    if(!fid||!opp||!purseA||!purseB||sending)return;setSending(true);
    try{
      const command=old?{type:'ReviseFightProposal',boutId:old.id,scheduledRounds:rounds,position,purseA,purseB,proposalExpenses:expenses}:{type:'ProposeBout',eventId,fighterAId:fid,fighterBId:opp,divisionId:f.condition.weight.campaignDivisionId,scheduledRounds:rounds,position,purseA,purseB,proposalExpenses:expenses};
      const r=await store.execute(command);
      if(r.ok){const state=store.state,id=r.created.boutId??old?.id,n=Object.values(state.tables.negotiations).filter(n=>n.subject.boutId===id&&n.subject.fighterId===opp).at(-1);onClose();if(n)Zt(`/negotiation/${n.id}`);}
    }finally{setSending(false);}
  };
  return l(Yt,{open:true,onClose,title:old?'Revise fight proposal':'Propose a fight',testid:'add-bout',footer:l(V,{children:[l('button',{type:'button',class:'btn',onClick:onClose,children:'Cancel'}),l('button',{type:'button',class:'btn btn-primary',disabled:sending||!!store.busy.value||!fid||!opp||!purseA||!purseB||!roundsList.includes(rounds),onClick:send,'data-testid':'propose-bout',children:sending?'Sending…':`Send ${rounds}-round ${old?'revision':'proposal'}`})]}),children:l('div',{class:'fp-builder',children:[
    l('p',{class:'small muted',children:old?'Change the proposal before anyone signs. Both teams receive the revision. Other clauses keep your last submitted terms, not the opponent’s unaccepted counter. Earlier offers remain in the history.':`Choose the fighters and the four terms below. ${event?.name??'Your show'}${event?` · ${Q(event.day)}`:''}.`}),
    old?l('h3',{children:`${oe(s,fid)} v ${oe(s,opp)}`}):l(Oe,{label:'Your fighter',value:fid,testid:'bout-own-fighter',onChange:id=>{setFid(id);setOpp('');setPa(undefined);setPb(undefined);const allowed=FPRounds(s,id);if(!allowed.includes(rounds))setRounds(allowed[0]);},options:available.map(f=>({value:f.id,label:`${f.name} (${f.division})`}))}),
    !old&&available.length===0&&l(Me,{kind:'info',children:'None of your fighters is cleared for this date. Choose another show date.'}),
    l('div',{class:'fp-choices',children:[
      l(FPChoice,{number:'1',title:'Rounds',children:l(Oe,{label:'Rounds you propose',testid:'proposal-rounds',value:String(rounds),onChange:v=>setRounds(Number(v)),options:roundsList.map(n=>({value:String(n),label:`${n}-round fight`})),help:'Choose the distance you want to offer. Every whole count within this game’s era limit is available—not just eight. Both teams can accept, counter or decline; a title may fix the distance.'})}),
      l(FPChoice,{number:'2',title:'Guaranteed purses',children:[l(Pi,{label:`Purse: ${f?.lastName??'your fighter'}`,testid:'bout-purse-a',currency:purseA?.currency??currency,value:purseA,onChange:setPa,help:ea?`Current estimate ${U(ea)} for ${rounds} rounds. Your edited amount is kept when rounds change.`:undefined}),l(Pi,{label:`Purse: ${other?oe(s,opp):'opponent'}`,testid:'bout-purse-b',currency:purseB?.currency??currency,value:purseB,onChange:setPb,help:eb?`Current estimate ${U(eb)} for ${rounds} rounds. Their team may ask for more.`:'Select an opponent below to calculate a starting offer.'})]}),
      l(FPChoice,{number:'3',title:'Card position',children:l(Oe,{label:'Proposed card position',testid:'proposal-position',value:position,onChange:setPosition,options:slots.map(value=>({value,label:FPLabel(value)})),help:'Main event, chief support or undercard. The slot cannot silently change after a signature.'})}),
      l(FPChoice,{number:'4',title:'Travel & hotel',children:l(FPExpenseSelect,{value:expenses,onChange:setExpenses})})
    ]}),
    l(FPSummary,{s,fighterId:fid,opponentId:opp,rounds,purse:purseB,position,expenses}),
    opp&&l(FMXMatchup,{fighterId:fid,opponentId:opp,eventId,rounds,boutId:old?.id}),
    replaceBoutId&&l(Me,{kind:'warning',children:'This is a replacement proposal. Both teams must agree it; it does not rewrite the original contracts.'}),
    !old&&l('div',{class:'field',children:[l('h3',{children:'Choose the opponent'}),PWBanner(s,fid),CIMatchNote(s,fid,opp),l('div',{class:'fmx-opponent-search',children:[l(Ri,{label:'Search the division',testid:'opponent-search',value:search,onChange:setSearch}),l(Oe,{label:'Opponent pool',testid:'opponent-pool',value:pool,onChange:setPool,options:[{value:'recommended',label:'Matchmaker’s shortlist'},{value:'all',label:'All active division fighters'},{value:'ranked',label:'Published ranked fighters & champions'}]})]}),l('p',{class:'small muted',children:`Scouting ranges are estimates for ${rounds} rounds, not guaranteed outcomes. Availability is separate from willingness to accept your offer.`}),l('div',{class:'radio-list fp-opponents',role:'radiogroup','aria-label':'Opponent',children:candidates.options.length?candidates.options.map(o=>{
      const expectation=FPMarket(s,o.fighterId,fid,eventId,rounds);
      return l('label',{class:'radio-card','data-checked':opp===o.fighterId,'data-testid':'opponent-option','data-fighter':o.fighterId,'data-currency':expectation?.currency??currency,'data-availability':o.availability,'data-domestic':o.reasons.some(x=>/^Domestic/.test(x)),children:[l('input',{type:'radio',name:'opponent',value:o.fighterId,checked:opp===o.fighterId,onChange:()=>{setOpp(o.fighterId);setPb(undefined);}}),l('span',{class:'title',children:[o.name,l('span',{class:'small muted',children:` · ${o.record}`})]}),l(FMXCandidateHint,{s,fighterId:o.fighterId}),l('span',{class:'desc',children:[l(STChance,{fighterId:fid,opponentId:o.fighterId,rounds,category:o.category,availability:o.availability,selected:opp===o.fighterId}),expectation?` · purse estimate ${U(expectation)}`:'',PWHint(s,fid,o.category),o.availability==='contracted elsewhere'?' · Their promoter must also agree.':'']})]},o.fighterId);
    }):l('p',{class:'muted',children:'No cleared opponents at this weight on this date.'})})]}),
    !old&&own.some(f=>!f.available)&&l('details',{children:[l('summary',{children:'Fighters unavailable for this date'}),l('p',{class:'small muted','data-testid':'unavailable-fighters',children:own.filter(f=>!f.available).map(f=>`${f.name}: ${f.note}`).join(' ')})]})
  ]})});
}
function FPContractEditor(e){
  const store=Te(),s=Se(),n=s?.tables.negotiations[e.negotiationId],b=s?.tables.bouts[e.subject.boutId],fid=e.subject.fighterId;
  const [terms,setTerms]=z(()=>({...hR('bout',s?.reportingCurrency??'GBP'),...(b?{...FPShared(b),weightLimitKg:b.weightLimitKg,purse:fid===b.fighterAId?b.purseA:b.purseB}:{}),...e.initial??{}}));
  const [deadline,setDeadline]=z(s?s.clock.day+10:undefined),[pending,setPending]=z(false);if(!s)return null;
  const managed=b?.fightProposalVersion===1,change=(key,value)=>setTerms(t=>({...t,[key]:value})),expense=FPExpenseValue(terms),allowed=FPRounds(s,fid,b?.titleIds??[]),locked=!!b&&(!managed||FPHasSignature(b));
  const errors=n?FNEditErrors(s,{negotiationId:n.id,terms}).map(x=>x.message):FPWeightTermsErrors('bout',terms,s.clock.day);
  const send=async()=>{setPending(true);try{const r=await store.execute(e.negotiationId?{type:n?.status==='open'?'CounterOffer':'ReviseOpponentOffer',negotiationId:e.negotiationId,terms}:{type:'CreateOffer',subject:e.subject,terms,deadlineDay:deadline});if(r.ok){e.onClose();if(r.created.negotiationId)Zt(`/negotiation/${r.created.negotiationId}`);}}finally{setPending(false);}};
  return l(Yt,{open:e.open,onClose:e.onClose,title:e.negotiationId?'Edit your fight offer':'Your fight offer',testid:'offer-builder',footer:l(V,{children:[l('button',{class:'btn',onClick:e.onClose,children:'Cancel'}),l('button',{class:'btn btn-primary','data-testid':'offer-send',disabled:pending||errors.length>0,onClick:send,children:pending?'Sending…':e.negotiationId?(n?.status==='open'?'Send counter-offer':'Send revised offer'):'Send offer'})]}),children:l('div',{class:'fp-builder',children:[l(HMNotices,{}),
    l('p',{class:'small muted',children:managed?'Nothing changes until you send. Rounds and card position are shared by both fighters. Changing either before signature asks the other team to agree again. Purses and expenses are negotiated individually.':'Choose the fight terms to propose. Both signed contracts must match the actual bout.'}),
    locked&&l(Me,{kind:'info',children:managed?'A side has signed: the shared rounds, weight and billing are now locked.':'This is an older proposal. Its shared rounds and billing are kept unchanged; new proposals use the updated two-team consent process.'}),
    l('div',{class:'fp-choices',children:[
      l(FPChoice,{number:'1',title:'Rounds',children:l(Oe,{label:'Rounds you propose',testid:'term-scheduledRounds',value:String(terms.scheduledRounds),disabled:locked,onChange:v=>change('scheduledRounds',Number(v)),options:allowed.map(n=>({value:String(n),label:`${n}-round fight`}))})}),
      l(FPChoice,{number:'2',title:'Guaranteed purse',children:l(Pi,{label:`Purse: ${oe(s,fid)}`,testid:'term-purse',currency:terms.purse?.currency??s.reportingCurrency,value:terms.purse,onChange:v=>change('purse',v)})}),
      l(FPChoice,{number:'3',title:'Card position',children:l(Oe,{label:'Proposed card position',testid:'term-billing',value:terms.billing,disabled:locked,onChange:v=>change('billing',v),options:['headline','co_headline','chief_support','undercard','preliminary'].map(value=>({value,label:FPLabel(value)}))})}),
      l(FPChoice,{number:'4',title:'Travel & hotel',children:l(FPExpenseSelect,{testid:'term-expenses',value:expense,onChange:v=>setTerms(t=>({...t,...FPExpenses(v)}))})})
    ]}),
    l(FPSummary,{s,fighterId:fid,rounds:terms.scheduledRounds,purse:terms.purse,position:terms.billing,expenses:expense}),
    b&&l(FMXMatchup,{fighterId:b.fighterAId,opponentId:b.fighterBId,eventId:b.eventId,rounds:terms.scheduledRounds,boutId:b.id}),
    l('details',{class:'fp-advanced',children:[l('summary',{children:'Other contract terms'}),l('p',{class:'small muted',children:`Division weight: ${terms.weightLimitKg===999?'heavyweight — no upper limit':`${terms.weightLimitKg} kg`}.`}),
      l(Rn,{label:'Revenue upside (%)',testid:'term-upsidePercent',value:terms.upsidePercent,min:0,max:100,onChange:v=>change('upsidePercent',v??0)}),
      l(Rn,{label:'Purse paid on signing (%)',testid:'term-advancePercent',value:terms.advancePercent,min:0,max:100,onChange:v=>change('advancePercent',v??0)}),
      l(Rn,{label:'Late cancellation compensation (%)',testid:'term-lateCancellationPercent',value:terms.lateCancellationPercent,min:0,max:100,onChange:v=>change('lateCancellationPercent',v??0)}),
      l(Un,{label:'Anti-doping testing required',value:terms.testingRequired===true,onChange:v=>change('testingRequired',v)})]}),
    !e.negotiationId&&l(ha,{label:'Offer deadline',value:deadline,onChange:setDeadline,min:s.clock.day+1,max:s.clock.day+365,around:s.clock.day}),
    errors.length>0&&l(Me,{kind:'warning',children:errors.join(' ')})
  ]})});
}
function FPStatus(s,n){if(!n)return'No proposal';const o=s.tables.offers[n.currentOfferId];if(n.status==='executed')return'Signed';if(n.status==='agreed')return'Accepted · awaiting signature';if(n.status==='rejected')return'Declined';if(n.status==='withdrawn'||n.status==='lapsed')return he(n.status);return o?.byPartyIndex===Wn(n)?'Counter-offer · your decision':'Awaiting their response';}
function FPReview({negotiation}){
  const s=Se(),[edit,setEdit]=z(false);if(!s)return null;const b=FPBout(s,negotiation);if(!b)return null;
  const rows=[b.fighterAId,b.fighterBId].map(fid=>({fid,n:Object.values(s.tables.negotiations).filter(n=>n.subject.boutId===b.id&&n.subject.fighterId===fid&&n.initiatorCompanyId===s.player.companyId).at(-1)}));
  const store=Te(),agreed=rows.filter(r=>r.n?.status==='agreed'),signAll=async()=>{for(const r of agreed){const res=await store.execute({type:'ExecuteContract',negotiationId:r.n.id});if(!res.ok)break;}};
  return l('section',{class:'fp-review','data-testid':'fight-proposal-review',children:[l('div',{class:'fp-review-head',children:[l('div',{children:[l('span',{class:'fp-kicker',children:'FIGHT PROPOSAL · TWO TEAMS, TWO SIGNATURES'}),l('h2',{children:`${b.scheduledRounds} rounds · ${oe(s,b.fighterAId)} v ${oe(s,b.fighterBId)}`}),l('p',{class:'small muted',children:`${FPLabel(b.position)} · ${s.tables.events[b.eventId]?.name??'Show to be arranged'}. Nothing is binding until signed.`})]}),l('div',{class:'fp-review-actions',children:[agreed.length>0&&l('button',{class:'btn btn-sm btn-primary','data-testid':'sign-agreed-contracts',disabled:store.busy.value,onClick:signAll,children:agreed.length===rows.length?'Sign both contracts':`Sign ${oe(s,agreed[0].fid)}'s contract`}),!FPHasSignature(b)&&!['cancelled','completed','in_progress'].includes(b.status)&&l('button',{class:'btn btn-sm','data-testid':'revise-fight-proposal',onClick:()=>setEdit(true),children:'Revise proposal…'})]})]}),agreed.length===rows.length&&rows.length===2&&l(Me,{kind:'success',children:'Both teams accepted your terms. Signing makes the bout binding, opens the camps and puts it on the card; nothing is paid until fight night.'}),
    l('div',{class:'fp-team-grid',children:rows.map(({fid,n})=>{const o=n?s.tables.offers[n.currentOfferId]:undefined;return l('article',{class:`fp-team ${n?.id===negotiation.id?'selected':''}`,'data-testid':'proposal-team-'+fid,children:[l('strong',{children:oe(s,fid)}),l('span',{class:'fp-team-status',children:FPStatus(s,n)}),o&&l('p',{class:'small',children:`${o.terms.scheduledRounds} rounds · ${o.terms.purse?U(o.terms.purse):'Purse not stated'} · ${FPLabel(o.terms.billing)}`}),o&&l('small',{class:'muted',children:FPExpenseLabel(FPExpenseValue(o.terms))}),n&&l('a',{class:'btn btn-sm',href:J(`/negotiation/${n.id}`),children:n.id===negotiation.id?'Viewing this response':'Review this team'})]},fid);})}),
    l('p',{class:'small muted',children:'Accept a counter-offer or send your own terms below. If shared terms change, earlier agreement from the other team is reopened—not silently carried over.'}),
    edit&&l(FPBoutBuilder,{eventId:b.eventId,boutId:b.id,onClose:()=>setEdit(false)})
  ]});
}
function FPPlacementErrors(s,cmd){
  const b=s.tables.bouts[cmd.boutId];if(b?.fightProposalVersion!==1)return [];
  if(cmd.eventId!==b.eventId)return[FPError('show_move','This proposal belongs to its original show and date. Arrange a new proposal for a different show rather than moving the contracts silently.')];
  if(cmd.position!==undefined&&cmd.position!==(b.position??'undercard'))return[FPError('billing_move',FPHasSignature(b)?'The signed card position is locked. Rearranging the card cannot silently rewrite either fighter’s contract.':'Use Revise proposal to change the card position, so both teams can respond to the new billing.')];
  return [];
}
