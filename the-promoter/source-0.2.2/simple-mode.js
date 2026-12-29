// THE PROMOTER — simple mode.
//
// The full game asks a promoter to run an office. Simple mode asks for the five things a promoter is actually there
// for, in order, for each fighter: sign him, make the fight, visit the camp, face the press, watch the fight. One button
// walks through them and moves the calendar between them. Everybody else's work goes on behind it: the venue, tickets,
// undercard, television, sponsors, staff and routine interviews are handled by the office, and rival promoters, the
// rankings and the rest of the world carry on as they do in the full game.
//
// Nothing is removed. Every screen is still in the menu, the switch is on the desk and in Settings, and turning it off
// puts the game back exactly as it was. What stays with you even in simple mode: the terms of a fight when the other
// camp counters, signing your name to a fighter's contract, and anything one of your fighters brings to you himself.
const SMWizard=ft(null);
function SMData(s){return s?.player?.simple??{on:false};}
function SMOn(s){return !!s?.player?.simple?.on;}
function SMWrite(s){return s.player.simple??(s.player.simple={on:false,steps:{},snooze:{}});}
function SMRoster(s){const c=s.tables.companies[s.player.companyId];return (c?.rosterFighterIds??[]).map(id=>s.tables.fighters[id]).filter(f=>f&&f.status!=='retired');}
function SMNextBout(s,fid){let best=null;for(const e of Object.values(s.tables.events)){if(e.day<s.clock.day||['cancelled','completed'].includes(e.status))continue;for(const id of e.boutIds??[]){const b=s.tables.bouts[id];if(!b||['cancelled','completed','no_contest'].includes(b.status))continue;if((b.fighterAId===fid||b.fighterBId===fid)&&(!best||e.day<best.event.day))best={bout:b,event:e};}}return best;}
function SMOpp(s,b,fid){return oe(s,b.fighterAId===fid?b.fighterBId:b.fighterAId);}
// Everything simple mode could ask of you, each with the day it falls due.
function SMSteps(s){
 const d=SMData(s),day=s.clock.day,out=[],push=x=>out.push({now:x.day===undefined||x.day<=day,...x});
 if(s.liveViewing){push({kind:'live',title:'Your fighter is in the ring',label:'Fight night',route:'/live/'+s.liveViewing.eventId});return out;}
 for(const m of Nh(s))push({kind:'block',title:m.title,label:'Deal with this',route:'/inbox?item='+m.id});
 // The night just gone.
 for(const e of Object.values(s.tables.events)){if(e.status!=='completed'||day-e.day>30||SFData(s).reviews?.[e.id])continue;if(!(SFOwnShow(s,e)||e.boutIds.some(id=>FNMyBout(s,s.tables.bouts[id]))))continue;push({kind:'review',title:`How ${e.name} went`,detail:'The results, the money and what each fighter does next.',label:'See how it went',route:'/review/'+e.id,eventId:e.id});}
 // Terms that only you can agree, and anything the office cannot finish.
 let desk=null;try{desk=SFDesk(s);}catch(e){}
 for(const r of desk?.decision??[]){if(r.negotiationId&&!r.acknowledged)push({kind:'deal',title:r.title,detail:r.detail,label:/signature/.test(r.title)?'Sign':'Answer the offer',route:r.route,key:r.key,signature:r.signature});}
 for(const e of Object.values(s.tables.events)){const q=e.quickFight;if(q?.status==='paused'&&SFOpenShow(s,e)&&!q.pending)push({kind:'deal',title:`The office is stuck on ${e.name}`,detail:q.reason,label:'Sort it out',route:'/event/'+e.id});}
 // What your fighters bring to you themselves.
 for(const r of desk?.decision??[]){if(r.acknowledged||r.blocking||r.negotiationId||!['high','critical'].includes(r.priority))continue;const m=r.inboxId?s.tables.inbox[r.inboxId]:null,mine=r.key.startsWith('fighter-message:')||r.key.startsWith('title:')||r.key.startsWith('promise:')||m&&['fighter','contract','conversation'].includes(m.category);if(mine)push({kind:'matter',title:r.title,detail:r.detail,label:FWAskLabel(s,r),route:r.route,key:r.key,signature:r.signature});}
 const roster=SMRoster(s);if(!roster.length)push({kind:'sign',title:'Sign a fighter',detail:'You have nobody in the stable. Everything starts with a fighter.',label:'Sign a fighter',route:'/recruit'});
 for(const f of roster){
  const nb=SMNextBout(s,f.id);
  if(!nb){if(f.status!=='active')continue;const snooze=d.snooze?.[f.id]??0,rest=f.condition?.lastBoutDay!==undefined?f.condition.lastBoutDay+14:0,due=Math.max(snooze,rest);push({kind:'make',fighterId:f.id,day:due>day?due:undefined,title:`Make a fight for ${oe(s,f.id)}`,detail:f.condition?.lastBoutDay!==undefined?`Last boxed ${Math.max(0,day-f.condition.lastBoutDay)} days ago.`:'Has not boxed for you yet.',label:'Make a fight'});continue;}
  const {bout:b,event:e}=nb,done=d.steps?.[b.id]??{},opp=SMOpp(s,b,f.id);
  if(b.wi?.open)push({kind:'weighin',fighterId:f.id,boutId:b.id,title:`Weigh-in: ${f.lastName} v ${opp}`,detail:'They are face to face at the scales.',label:'Go to the weigh-in'});
  const camp=Object.values(s.tables.camps).find(c=>c.fighterId===f.id&&c.boutId===b.id&&c.status==='active');
  if(camp&&!camp.visit&&CVLive(s,camp)){const due=Math.max(day,CVDue(camp));if(due<e.day)push({kind:'camp',fighterId:f.id,boutId:b.id,campId:camp.id,day:due,title:`Drop in on ${f.lastName}’s camp`,detail:`Preparing for ${opp}, ${Math.max(0,e.day-day)} days out. One visit covers the camp.`,label:'Drop in on camp'});}
  const slot=Object.values(PRData(s).slots??{}).find(x=>x.eventId===e.id&&x.stage==='conference'&&x.fighterId===f.id&&['scheduled','invited','partial'].includes(x.status));
  if(slot)push({kind:'press',fighterId:f.id,boutId:b.id,slotId:slot.id,day:['invited','partial'].includes(slot.status)?day:Math.max(day+1,slot.day+1),title:`Face the press: ${f.lastName} v ${opp}`,detail:'The final press conference.',label:'Face the press',route:'/press?interview='+slot.id});
  push({kind:'fight',fighterId:f.id,boutId:b.id,eventId:e.id,day:e.day,title:`${f.lastName} v ${opp}`,detail:`${e.name}, ${Q(e.day,'long')}.`,label:'Fight night'});
 }
 return out;}
const SMOrder=['live','block','weighin','review','deal','matter','camp','press','make','sign','fight'];
function SMNext(s){const steps=SMSteps(s),rank=x=>SMOrder.indexOf(x.kind),now=steps.filter(x=>x.now&&x.kind!=='fight').sort((a,b)=>rank(a)-rank(b));if(now.length)return {step:now[0],steps};const later=steps.filter(x=>!x.now||x.kind==='fight').sort((a,b)=>(a.day??Infinity)-(b.day??Infinity)||rank(a)-rank(b));return {step:later[0]??null,steps};}
let SMCache={key:null,val:null};
function SMView(s){const key=`${s.meta?.seed??''}:${s.revision??''}:${s.clock.now??s.clock.day}`;if(SMCache.key!==key)SMCache={key,val:SMNext(s)};return SMCache.val;}
// Time only stops for something that is yours to do.
function SMShouldStop(s,t){if(t?.priority==='critical'||s.liveViewing)return true;try{return SMSteps(s).some(x=>x.now&&['block','deal','matter','review','press','camp','weighin'].includes(x.kind));}catch(e){return true;}}
function SMLabel(s){if(!s)return 'Continue →';const n=SMView(s).step;if(!n)return 'On a week →';if(n.now&&n.kind!=='fight')return n.label+' →';const days=Math.max(0,(n.day??s.clock.day)-s.clock.day);return (n.kind==='fight'?'To fight night':n.kind==='camp'?'To the camp':n.kind==='press'?'To the press':n.kind==='make'?'To the next fight to make':'On')+(days?` · ${days}d`:'')+' →';}
async function SMDo(store,n){const s=store.state;
 if(n.kind==='live')return FNGlobalContinue();
 if(n.kind==='make'){SMWizard.value=n.fighterId;return;}
 if(n.kind==='camp'){CVShow.value=n.campId;return;}if(n.kind==='weighin'){WIShow.value=n.boutId;return;}
 if(n.kind==='matter'&&n.key){FWAsk.value={key:n.key};return;}
 if(n.route)Zt(n.route);}
// The one button. Do what is due today; otherwise move the calendar to the next thing that is yours.
async function SMContinue(){
 const store=Te();let s=store.state;if(!s)return;if(store.busy.value||store.advancing.value||GMLocked()||store.readOnlyReason.value)return;
 store.continueOpen.value=false;
 for(let i=0;i<14;i++){
  s=store.state;if(s.liveViewing){Zt('/live/'+s.liveViewing.eventId);return;}
  const n=SMNext(s).step;
  if(n&&n.now&&n.kind!=='fight')return SMDo(store,n);
  const target=n?.day!==undefined?Math.max(s.clock.day+1,n.day):s.clock.day+7,before=s.clock.day;
  const result=await store.advance({mode:'until',untilDay:Math.min(target,s.clock.day+60),maxDays:60});
  s=store.state;if(!s)return;if(s.liveViewing){Zt('/live/'+s.liveViewing.eventId);return;}
  if(result&&result.ok===false&&s.clock.day===before){store.toast('warning','The calendar could not move on. Check the desk.');Zt('/hub');return;}
  if(s.clock.day===before){await store.advance({mode:'day'});}
 }
 Zt('/hub');}
// The office's side of it, every day: nothing routine waits for you, and nothing is missed because you were not asked.
function SMDaily(ctx){const s=ctx.state;if(!SMOn(s))return;const day=s.clock.day,roster=new Set(SMRoster(s).map(f=>f.id));
 try{for(const slot of PRPending(s)){const mine=slot.stage==='conference'&&roster.has(slot.fighterId);if(!mine||slot.expiresDay<=day){try{PRDelegate(ctx,slot);}catch(e){}}}}catch(e){}
 const d=SMWrite(s);for(const k of Object.keys(d.steps??{})){const b=s.tables.bouts[k];if(!b||['completed','cancelled','no_contest'].includes(b.status))delete d.steps[k];}
 for(const k of Object.keys(d.snooze??{}))if(d.snooze[k]<=day||!roster.has(k))delete d.snooze[k];}
function SMRegister(){
 ke('SetSimpleMode',{validate(s,c){return typeof c.on==='boolean'?td(s):[SFError('Choose on or off.')];},apply(ctx,c){const s=ctx.state,d=SMWrite(s);if(c.on===d.on)return;
  if(c.on){d.on=true;d.since=s.clock.day;const p=PRWrite(s);d.prior={media:{...PRPolicy(s)},fightNight:{...FNPolicy(s)}};p.policy.attendance='ask';p.policy.stopOnMedia=false;s.player.fightNight={...FNPolicy(s),view:'own'};SMDaily(ctx);ctx.note('Simple mode is on. The office runs the rest.');}
  else{d.on=false;if(d.prior?.media){const p=PRWrite(s);p.policy.attendance=d.prior.media.attendance;p.policy.stopOnMedia=d.prior.media.stopOnMedia;}if(d.prior?.fightNight)s.player.fightNight={...FNPolicy(s),view:d.prior.fightNight.view};ctx.note('Simple mode is off. The full desk is back.');}}});
 ke('SimpleMark',{validate(s,c){return s.tables.bouts[c.boutId]&&['camp'].includes(c.step)?[]:[SFError('Nothing to mark.')];},apply(ctx,c){const d=SMWrite(ctx.state);(d.steps??={})[c.boutId]={...(d.steps[c.boutId]??{}),[c.step]:ctx.state.clock.day};}});
 ke('SimpleRest',{validate(s,c){return FMXIsOwn(s,s.tables.fighters[c.fighterId])?[]:[SFError('Choose a fighter in your stable.')];},apply(ctx,c){const d=SMWrite(ctx.state);(d.snooze??={})[c.fighterId]=ctx.state.clock.day+(c.days??28);}});
}
// ---- UI ----
function SMTrack(s,f){const nb=SMNextBout(s,f.id),d=SMData(s),day=s.clock.day;if(!nb)return {stages:[['Signed','done'],['Fight','now'],['Camp','todo'],['Press','todo'],['Fight night','todo']],line:f.status!=='active'?`Not available (${f.status}).`:(d.snooze?.[f.id]??0)>day?`Resting until ${Q(d.snooze[f.id],'short')}.`:'No fight made.'};
 const {bout:b,event:e}=nb,done=d.steps?.[b.id]??{},camp=Object.values(s.tables.camps).find(c=>c.fighterId===f.id&&c.boutId===b.id),slots=Object.values(PRData(s).slots??{}).filter(x=>x.eventId===e.id&&x.stage==='conference'&&x.fighterId===f.id),slot=slots[0],pressDone=slot&&!['scheduled','invited','partial'].includes(slot.status),agreed=!!camp||['agreed','signed','scheduled','confirmed'].includes(b.status);
 const stages=[['Signed','done'],['Fight',agreed?'done':'now'],['Camp',!agreed?'todo':done.camp?'done':'now'],['Press',!agreed?'todo':pressDone?'done':slot?(done.camp?'now':'todo'):'skip'],['Fight night',agreed&&(done.camp||!camp)&&(pressDone||!slot)?'now':'todo']];
 return {stages,line:`${agreed?'':'Terms out: '}v ${SMOpp(s,b,f.id)} · ${e.name} · ${Q(e.day,'short')} (${Math.max(0,e.day-day)} days)`,bout:b,event:e};}
function SMHub(){const s=Se(),store=Te();if(!s)return null;const on=SMOn(s),busy=store.busy.value||store.advancing.value;
 if(!on)return l('section',{class:'card sm-offer','data-testid':'simple-offer',children:[l('div',{children:[l('span',{class:'ci-kicker',children:'WANT IT SIMPLER?'}),l('p',{children:[l('strong',{children:'Simple mode: '}),'sign a fighter, make the fight, visit the camp, face the press, watch the fight. One button takes you from each to the next. The office runs everything else and the rest of the boxing world carries on behind you.']})]}),l('button',{class:'btn btn-primary',disabled:busy,'data-testid':'simple-on',onClick:()=>store.execute({type:'SetSimpleMode',on:true}),children:'Turn simple mode on'})]});
 const {step,steps}=SMView(s),roster=SMRoster(s),others=steps.filter(x=>x.now&&x!==step&&['deal','matter','review','block'].includes(x.kind)),days=step&&!step.now?Math.max(0,(step.day??s.clock.day)-s.clock.day):0,wait=step&&(!step.now||step.kind==='fight');
 return l('section',{class:'card sm-hub','data-testid':'simple-hub',children:[
  l('div',{class:'sm-head',children:[l('div',{children:[l('span',{class:'ci-kicker',children:'SIMPLE MODE · '+Q(s.clock.day,'short').toUpperCase()}),l('h2',{children:step?(wait?`Next: ${step.title}`:step.title):'Nothing is waiting for you'}),l('p',{class:'muted',children:step?(wait?`${step.detail??''} ${days?`That is ${days} day${days===1?'':'s'} away. The button takes you there.`:''}`:step.detail):'Sign a fighter or move the calendar on.'})]}),
   l('button',{class:'btn btn-primary sm-go',disabled:busy&&!store.advancing.value,'data-testid':'simple-next',onClick:()=>store.advancing.value?store.cancelAdvance():SMContinue(),children:store.advancing.value?'Stop':SMLabel(s)}),step?.kind==='matter'&&step.key&&l('button',{class:'btn btn-ghost sm-leave',disabled:busy,'data-testid':'simple-leave',onClick:()=>store.execute({type:'AcknowledgeDeskItem',key:step.key,signature:step.signature},{silent:true}),children:'Leave it'})]}),
  l('div',{class:'sm-fighters',children:roster.length?roster.map(f=>{const t=SMTrack(s,f),free=!t.bout&&f.status==='active';return l('div',{class:'sm-fighter','data-testid':'simple-fighter','data-fighter':f.id,children:[l('div',{class:'sm-who',children:[l('a',{href:J('/fighter/'+f.id),children:oe(s,f.id)}),l('small',{class:'muted',children:` ${f.record.wins}-${f.record.losses}${f.record.draws?'-'+f.record.draws:''} · ${t.line}`})]}),
    l('ol',{class:'sm-track',children:t.stages.map(([name,st])=>l('li',{class:st,children:name},name))}),
    free&&l('div',{class:'sm-acts',children:[l('button',{class:'btn btn-sm btn-primary',disabled:busy,'data-testid':'simple-make',onClick:()=>{SMWizard.value=f.id;},children:'Make a fight'}),l('button',{class:'btn btn-sm',disabled:busy,onClick:()=>store.execute({type:'SimpleRest',fighterId:f.id},{silent:true}),children:'Not for four weeks'})]})]},f.id);}):l('p',{class:'muted',children:'Nobody in the stable yet.'})}),
  others.length>0&&l('div',{class:'sm-others',children:[l('span',{class:'ci-kicker',children:'ALSO WAITING FOR YOU'}),...others.slice(0,6).map((x,i)=>l('div',{class:'sm-other',children:[l('div',{children:[l('strong',{children:x.title}),x.detail&&l('p',{class:'small muted',children:String(x.detail).slice(0,220)})]}),l('div',{class:'sm-acts',children:[x.route&&l('a',{class:'btn btn-sm',href:J(x.route),children:x.label}),x.kind==='matter'&&x.key&&l('button',{class:'btn btn-sm btn-ghost',disabled:busy,onClick:()=>store.execute({type:'AcknowledgeDeskItem',key:x.key,signature:x.signature},{silent:true}),children:'Leave it'})]})]},i))]}),
  l('div',{class:'sm-foot',children:[l('a',{class:'btn btn-sm',href:J('/recruit'),'data-testid':'simple-sign',children:'Sign another fighter'}),l('button',{class:'btn btn-sm btn-ghost',disabled:busy,'data-testid':'simple-off',onClick:()=>store.execute({type:'SetSimpleMode',on:false}),children:'Turn simple mode off'}),l('small',{class:'muted',children:'The office is running the venue, tickets, undercard, television, sponsors and routine interviews. All of it is still in the menu if you want to look.'})]})]});}
function SMSettings(){const st=Te(),s=Se();if(!s)return null;const on=SMOn(s);return l(we,{title:'Simple mode',children:[l('p',{class:'small muted',children:'Sign, make the fight, visit camp, face the press, watch the fight. One button moves you between them and the office runs the rest. Nothing is removed and you can switch back at any time.'}),l('label',{class:'fn-check',children:[l('input',{type:'checkbox',checked:on,disabled:!!st.busy.value,'data-testid':'simple-setting',onChange:e=>st.execute({type:'SetSimpleMode',on:e.currentTarget.checked})}),' Simple mode']})]});}
function SMOverlay(){const s=Se(),fid=SMWizard.value;if(!s||!fid)return null;return l(QFWizard,{open:true,onClose:()=>{SMWizard.value=null;},fighterId:fid},'smw'+fid);}
