// The Promoter - flow layer (0.2.2)
// Five things that remove steps without removing anything from the game:
// the debrief on the night, a profile that opens where the question is,
// answers given inside the inbox, and a next-fight shortcut.
const FWNow={on:false},FWHint={value:null};
function FWCands(...a){return CQMark(a[0],a[1],FWCands0(...a));}
function FWCands0(s,fid,eventId,rounds,query,pool,day){
 if(/^(belt|climb):/.test(pool))return TSPool(s,fid,eventId,rounds,query,pool,day);
 if(pool!=='step'&&pool!=='same')return FMXOpponentList(s,fid,eventId,rounds,query,pool,day);
 const all=FMXOpponentList(s,fid,eventId,rounds,query,'all',day),want=pool==='step'?'step up':'competitive range';
 const options=(all.options??[]).filter(o=>o.category===want).sort((a,b)=>(a.availability==='available'?0:1)-(b.availability==='available'?0:1)).slice(0,25);
 return {...all,options,total:options.length,source:pool==='step'?'a step up from the last one':'the same level again'};}
// ---- 1. the debrief on the night ----
function FWNight(ctx){
 const s=ctx.state,cid=s.player.companyId;if(!cid||s.liveViewing||FWNow.on)return false;
 KORecentCache={key:null,list:[]};
 const mine=KORecentBouts(s).filter(b=>b.status==='completed'&&b.result&&!b.fxLogged&&[b.fighterAId,b.fighterBId].some(id=>s.tables.fighters[id]?.promoterCompanyId===cid));
 if(!mine.length){KORecentCache={key:null,list:[]};return false;}
 FWNow.on=true;
 try{for(const run of [INDaily,FRDaily,KODaily,TRDaily,GRDaily,BTDaily,RSDaily,ADDaily,typeof MGAfterBouts==='function'?MGAfterBouts:null,typeof POAfterBouts==='function'?POAfterBouts:null,typeof RTAfterBouts==='function'?RTAfterBouts:null,FXDaily]){if(!run)continue;try{run(ctx);}catch(e){}}}
 finally{FWNow.on=false;KORecentCache={key:null,list:[]};}
 FXWrite(s).night={day:s.clock.day,boutIds:mine.map(b=>b.id)};return true;}
function FWHook(ctx,events){if(events.some(e=>e.type==='BoutCompleted')){try{FWNight(ctx);}catch(e){}}}
function FWRegister(){
 Gd(FWHook);
 const h=gp.get('FinishLiveViewing');
 if(h&&!h.fwWrapped)ke('FinishLiveViewing',{...h,fwWrapped:true,apply(ctx,c){h.apply(ctx,c);try{FWNight(ctx);}catch(e){}}});
}
// What the show has put through the bank so far.
function FWMoney(s,e){const cid=s.player.companyId;let inn=0,out=0,gate=0;for(const x of Object.values(s.tables.ledger)){if(x.companyId!==cid||x.refs?.eventId!==e.id)continue;for(const ln of x.lines){if(ln.accountCode==='cash'){inn+=ln.debit;out+=ln.credit;}if(ln.accountCode==='rev_tickets')gate+=ln.credit;}}
 return {inn,out,gate,net:inn-out,currency:Vs(s,cid)};}
function FWMoneyRow({eventId}){const s=Se();const e=s?.tables.events[eventId];if(!e||e.promoterCompanyId!==s.player.companyId)return null;const m=FWMoney(s,e),cur=m.currency,u=a=>U({amount:Math.round(a),currency:cur});
 return l('div',{class:'fw-money','data-testid':'fw-money',children:[['Gate',u(m.gate)],['Money in',u(m.inn)],['Money out',u(m.out)],['Through the bank so far',u(m.net)]].map(([k,v],i)=>l('div',{class:'fx-fact'+(i===3?(m.net>=0?' up':' down'):''),children:[l('small',{children:k}),l('strong',{children:v})]},k))});}
// ---- 5. what next for him ----
function FWNextFight({fighterId,compact}){const s=Se(),st=Te();const f=s?.tables.fighters[fighterId];if(!s||!f||!FMXIsOwn(s,f)||f.status==='retired')return null;
 const nb=FXNext(s,f.id),busy=st.busy.value||st.advancing.value,snooze=SMData(s).snooze?.[f.id],resting=snooze!==undefined&&snooze>s.clock.day,last=(f.record.formLog??[]).at(-1),beaten=last?.r==='L',p=FXPro(f);
 if(nb)return l('p',{class:'small muted','data-testid':'fw-next-booked',children:`Next: ${oe(s,nb.bout.fighterAId===f.id?nb.bout.fighterBId:nb.bout.fighterAId)} on ${Q(nb.event.day,'short')}.`});
 if(f.status!=='active')return l('p',{class:'small muted',children:`${f.lastName} cannot box at present (${f.status}).`});
 const go=pool=>{FWHint.value={fighterId:f.id,pool};SMWizard.value=f.id;};
 const road=TSRoad(s,f),belt=road.best&&road.best.action&&!road.best.dear&&['ordered','open','held'].includes(road.best.kind)?road.best:null;
 return l('div',{class:'fw-next','data-testid':'fw-next',children:[belt&&l('button',{type:'button',class:'btn btn-sm btn-primary',disabled:busy,'data-testid':'fw-belt',title:belt.text,onClick:()=>TSGo(f,belt.action),children:belt.kind==='held'?`Defend the ${belt.belt}`:`Go for the ${belt.belt}`}),l('small',{class:'muted',children:resting?`Resting until ${Q(snooze,'short')}. Or:`:compact?`Next for ${p.him}:`:`What next for ${p.him}?`}),
  l('button',{type:'button',class:'btn btn-sm'+(beaten?'':' btn-primary'),disabled:busy,'data-testid':'fw-same',onClick:()=>go('same'),children:'Same level again'}),
  l('button',{type:'button',class:'btn btn-sm',disabled:busy,'data-testid':'fw-step',onClick:()=>go('step'),children:'Step up'}),
  !resting&&l('button',{type:'button',class:'btn btn-sm'+(beaten?' btn-primary':' btn-ghost'),disabled:busy,'data-testid':'fw-rest',onClick:async()=>{const r=await st.execute({type:'SimpleRest',fighterId:f.id,days:42},{silent:true});if(r.ok)st.toast('success',`${f.lastName} rests for six weeks. The office will not chase a date for him until then.`);},children:`Rest ${p.him} six weeks`})]});}
// ---- 3 and 4. where the question is ----
function FXNeeds(s,f){const out=[];if(!f||!FMXIsOwn(s,f))return out;const id=f.id,add=(tab,label,card)=>out.push({tab,label,card});
 try{if(PCLive(s,id))add('summary','A rival promoter is in for '+f.lastName,l(PCCard,{fighterId:id}));}catch(e){}
 try{if(typeof PBLive==='function'&&PBLive(s,id))add('career','Sealed bids are called',l(PBCard,{fighterId:id}));}catch(e){}
 if(f.hurt&&!f.hurt.answer)add('development','Carrying an injury into the fight',l(POCard,{fighterId:id}));
 if(f.trWish)add('development','A question about the trainer',l(TRCard,{fighterId:id}));
 if(f.ko?.state==='heart'&&!f.ko.rested&&!f.ko.pushed)add('development','After the knockout',l(KOCard,{fighterId:id}));
 if(f.mgr?.ask)add('relationships','The manager wants an answer',l(MGCard,{fighterId:id}));
 if(f.moved?.wantsHome)add('commercial','Wants to go home',l(ADCard,{fighterId:id}));
 return out;}
function FWInline({fighterId,onDone}){const s=Se(),had=Zo(false);const f=s?.tables.fighters[fighterId],needs=f?FXNeeds(s,f):[];mi(()=>{if(needs.length)had.current=true;else if(had.current){had.current=false;onDone?.();}},[needs.length]);if(!f||!needs.length)return null;
 return l('div',{class:'fw-inline','data-testid':'hub-inline',children:[l('span',{class:'ci-kicker',children:'ANSWER IT HERE'}),...needs.map((n,i)=>l('div',{class:'fw-inline-card',children:n.card},n.tab+i))]});}
// ---- the question itself, the moment time stops for it ----
const FWAsk=ft(null);
function FWAskRow(s,key){try{return SFDesk(s).decision.find(r=>r.key===key&&!r.acknowledged)??null;}catch(e){return null;}}
function FWAskFighter(s,row){const m=row.inboxId?s.tables.inbox[row.inboxId]:null;let id=m?.refs?.fighterId;if(!id&&row.key.startsWith('fighter-message:'))id=row.key.slice(16);if(!id&&row.key.startsWith('camp:'))id=s.tables.camps[row.key.slice(5)]?.fighterId;if(!id&&row.key.startsWith('title:')){const t=s.tables.titles[row.key.slice(6)];id=[t?.holderFighterId,t?.mandatoryChallengerId,t?.vacantContenderId].find(x=>FMXIsOwn(s,s.tables.fighters[x]));}return id&&s.tables.fighters[id]?s.tables.fighters[id]:null;}
function FWAskLabel(s,row){const f=FWAskFighter(s,row);return f?`Answer ${f.lastName}`:'Answer this';}
function FWAskOverlay(){const s=Se(),st=Te(),a=FWAsk.value,row=s&&a?FWAskRow(s,a.key):null,had=Zo(null);const f0=row?FWAskFighter(s,row):null,n0=f0?FXNeeds(s,f0).length:0;
 mi(()=>{if(FWAsk.value&&!row){FWAsk.value=null;had.current=null;return;}if(!row)return;if(n0)had.current=row.key;else if(had.current===row.key){had.current=null;const mm=row.inboxId?s.tables.inbox[row.inboxId]:null;(async()=>{if(mm)await st.execute({type:'ResolveInboxItem',inboxItemId:mm.id,actionKey:'answered'},{silent:true});else await st.execute({type:'AcknowledgeDeskItem',key:row.key,signature:row.signature},{silent:true});FWAsk.value=null;})();}},[a?.key,!!row,n0]);if(!row||/^(camp|weighin):/.test(row.key))return null;
 const m=row.inboxId?s.tables.inbox[row.inboxId]:null,f=f0,needs=f?FXNeeds(s,f):[],busy=st.busy.value||st.advancing.value,close=()=>{FWAsk.value=null;},body=m?.body?.length?m.body:[row.detail].filter(Boolean);
 const cmds=needs.length?[]:(m?.actions??[]).filter(x=>x.command),routes=(m?.actions??[]).filter(x=>x.route&&!x.command),go=m||row.key.startsWith('title:')&&f?null:row.route;
 const act=async x=>{const r=await st.execute({type:x.command.type,...x.command.payload});if(r.ok){if(m)await st.execute({type:'ResolveInboxItem',inboxItemId:m.id,actionKey:x.key},{silent:true});close();}};
 const later=async()=>{await st.execute({type:'AcknowledgeDeskItem',key:row.key,signature:row.signature},{silent:true});close();};
 const open=r=>{close();Zt(String(r).replace(/^#/,''));};
 return l(Yt,{open:true,onClose:close,title:f?`${oe(s,f.id)}`:'Before you move on',size:'lg',testid:'fw-ask',footer:l(V,{children:[!row.blocking&&row.priority!=='critical'?l('button',{class:'btn btn-ghost',disabled:busy,'data-testid':'fw-ask-later',onClick:later,children:row.key.startsWith('camp:')?'Leave it for this camp':'Leave it for now'}):null,...routes.slice(0,1).map(x=>l('button',{class:'btn',onClick:()=>open(x.route),children:x.label},x.key)),go?l('button',{class:'btn'+(cmds.length||needs.length?'':' btn-primary'),'data-testid':'fw-ask-open',onClick:()=>open(go),children:row.label??'Open'}):null,...cmds.map((x,i)=>l('button',{class:'btn'+(i===0?' btn-primary':''),disabled:busy,'data-testid':'fw-ask-action','data-action':x.key,onClick:()=>act(x),children:x.label},x.key))]}),
  children:l('div',{class:'fw-ask',children:[l('h3',{children:row.title}),...body.map((p,i)=>l('p',{children:p},i)),row.key.startsWith('title:')&&f?l(TSCard,{fighterId:f.id,only:row.key.slice(6)}):null,needs.length?l('div',{class:'fw-inline',children:needs.map((n,i)=>l('div',{class:'fw-inline-card',children:n.card},n.tab+i))}):null,
   l('p',{class:'small muted',children:needs.length||cmds.length?'Answer here and the calendar is yours again.':'Deal with it, or leave it and carry on. It stays in your inbox.'})]})});}
// ---- change a term where you read it ----
function NGFocus(key){setTimeout(()=>{const el=document.querySelector(`[data-testid="term-${key}"]`);if(!el)return;const input=el.matches('input,select,textarea')?el:el.querySelector('input,select,textarea');(input??el).scrollIntoView({block:'center'});input?.focus();input?.select?.();},120);}
function NGTop({view,onEdit,onAccept}){if(!view.canCounter&&!view.canAccept)return null;return l('div',{class:'ng-top','data-testid':'ng-top',children:[l('p',{class:'small muted',children:view.canCounter?'Tap any term to change it, or change them all at once.':'Their terms are on the right.'}),l('div',{class:'btn-row',children:[view.canCounter&&l('button',{type:'button',class:'btn btn-primary','data-testid':'neg-counter-top',onClick:onEdit,children:'Change the terms…'}),view.canAccept&&l('button',{type:'button',class:'btn','data-testid':'neg-accept-top',onClick:()=>{onAccept();},children:'Accept their terms'})]})]});}
