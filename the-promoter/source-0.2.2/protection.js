// Protected-fighter dynamics (0.2.2). Soft matchmaking is allowed, but it has public consequences:
// the press notice a run of easy wins, the fighter's market cools, the manager grumbles, and a credible
// opponent clears the air. Read-only selectors never write; writes happen in the daily review only.
function PWData(s){return s.player.protectionWatch??{version:1,fighters:{}};}
function PWWrite(s){return s.player.protectionWatch??(s.player.protectionWatch={version:1,installedDay:s.clock.day,fighters:{}});}
function PWLevel(s,f){const r=na(s,f);return (r.low+r.high)/2;}
function PWSoftness(s,f,o){
 const diff=PWLevel(s,f)-PWLevel(s,o),rec=o.record,padded=rec.losses>=rec.wins+3;
 if(diff>=3||(diff>=1&&padded))return 'soft';
 if(diff<-1)return 'step up';
 return 'competitive';
}
function PWEntry(s,fid){return PWData(s).fighters?.[fid]??{streak:0,flagged:false,history:[],seen:[]};}
function PWReview(s,fid){const e=PWEntry(s,fid);return {streak:e.streak??0,flagged:!!e.flagged,flaggedDay:e.flaggedDay,warn:(e.streak??0)>=2&&!e.flagged,history:e.history??[]};}
function PWCategoryIsSoft(category){return /stay busy|developmental|keep busy/.test(category||'');}
function PWBoutDay(s,b){return b.day??s.tables.events[b.eventId]?.day;}
function PWMarkets(f,fn){const m=f.popularity?.byMarket;if(!m)return;for(const k of Object.keys(m))fn(m[k]);}
function PWClamp(v){return Math.max(0,Math.min(100,Math.round(v)));}
function PWRival(s){const c=s.tables.companies[s.player.companyId];return Object.values(s.tables.companies).find(x=>!x.isPlayer&&x.status!=='defunct'&&x.countryId===c?.countryId)??Object.values(s.tables.companies).find(x=>!x.isPlayer);}
function PWRelate(ctx,fromId,toId,delta){try{if(fromId&&toId&&typeof ye==='function')ye(ctx,fromId,toId,delta);}catch(err){}}
function PWSoftWin(ctx,f,o,e){
 const s=ctx.state,name=oe(s,f.id),short=f.lastName||name,company=s.tables.companies[s.player.companyId],manager=f.managerId?s.tables.people[f.managerId]:undefined,managerName=manager?fn(s,manager.id):'the manager',oppName=oe(s,o.id),rival=PWRival(s),rivalName=rival?.name??'a rival promoter';
 if(e.streak===2){
  ut(s,{category:'press',priority:'low',title:`Murmurs about ${short}'s opposition`,body:[`${name} beat ${oppName} as expected. Two straight soft touches have been noted in the trade press; one more and the word "protected" will be printed.`,'A competitive opponent next time keeps the story quiet. This is a warning, not a penalty.'],refs:{fighterId:f.id}});
  return;
 }
 if(e.streak>=3){
  const first=!e.flagged;e.flagged=true;e.flaggedDay=s.clock.day;e.flagCount=(e.flagCount??0)+1;
  const hit=e.streak>=5?3:e.streak>=4?2:1;
  PWMarkets(f,m=>{m.approval=PWClamp((m.approval??50)-6*hit);m.purchaseIntent=PWClamp((m.purchaseIntent??5)*(1-0.12*hit));m.recognition=PWClamp((m.recognition??10)+1);});
  PWRelate(ctx,f.managerId,company?.id,{trust:-3*hit,resentment:2*hit});
  if(e.streak>=4)PWRelate(ctx,f.id,company?.id,{trust:-2,resentment:2});
  const lines=[];
  if(e.streak===3)lines.push(`${name} stopped ${oppName}, and nobody was surprised. Three soft touches in a row: columnists are now using the word "protected", and the live crowd was thin for the main event.`,`Ticket buyers have noticed. Approval and purchase intent for ${short} have dipped in every market, and ${managerName} has asked, politely for now, what the plan is.`);
  else if(e.streak===4)lines.push(`Another routine win for ${name} over ${oppName}. The matchmaking is now openly mocked online, and ${rivalName} told a podcast that ${short} "is being wrapped in cotton wool".`,`${managerName} is no longer polite about it: the fighter wants to be tested and the camp knows it is being laughed at. Demand for ${short} keeps falling.`);
  else lines.push(`${name} v ${oppName} drew a shrug. Ranking bodies are treating the record as padded, broadcasters have stopped asking about ${short}, and your own boardroom is quoting the headlines.`,`The fighter's trust in the company is slipping. One credible opponent, win or lose, changes the conversation; another soft touch does not.`);
  lines.push(`What clears it: a competitive or step-up opponent on the next card. A win over a credible name restores approval and ends the "protected" story.`);
  ut(s,{category:'press',priority:e.streak>=4?'high':'normal',title:e.streak===3?`"Protected": critics question ${short}'s matchmaking`:e.streak===4?`${short}'s record "padded", say columnists and rivals`:`Nobody is buying ${short} any more`,body:lines,refs:{fighterId:f.id},actions:[{key:'fighter',label:'Open the fighter',route:`/fighter/${f.id}`}]});
  if(first)ctx.note?.(`The press have started calling ${name} protected.`);
  if(typeof FRNote==='function')FRNote(s,f,first?-3:-1.5,first?'Labelled protected by the press':'Still on soft opposition'); 
 }
}
function PWRedeem(ctx,f,o,e,kind){
 const s=ctx.state,name=oe(s,f.id),short=f.lastName||name,company=s.tables.companies[s.player.companyId],oppName=oe(s,o.id),was=e.flagged;
 e.flagged=false;e.flagCount=0;
 PWMarkets(f,m=>{m.approval=PWClamp((m.approval??50)+(was?10:4));m.purchaseIntent=PWClamp((m.purchaseIntent??5)*(was?1.25:1.08)+1);m.recognition=PWClamp((m.recognition??10)+(kind==='step up'?3:1));});
 PWRelate(ctx,f.managerId,company?.id,{trust:was?5:2,resentment:was?-4:-1});
 PWRelate(ctx,f.id,company?.id,{trust:was?3:1,resentment:was?-3:0});
 if(was)ut(s,{category:'press',priority:'normal',title:`${short} answers the critics`,body:[`${name} beat ${oppName}, a ${kind==='step up'?'genuine step up':'competitive opponent'}, and the "protected" talk has stopped overnight.`,`Approval and demand for ${short} have recovered; the manager is placated. The record is being read as earned again.`],refs:{fighterId:f.id},actions:[{key:'fighter',label:'Open the fighter',route:`/fighter/${f.id}`}]});
}
function PWHonestLoss(ctx,f,o,e){
 const s=ctx.state;if(!e.flagged)return;const name=oe(s,f.id),short=f.lastName||name;e.flagged=false;e.flagCount=0;
 PWMarkets(f,m=>{m.approval=PWClamp((m.approval??50)+3);});
 ut(s,{category:'press',priority:'low',title:`${short} loses, but the "protected" label goes with it`,body:[`${name} was beaten by ${oe(s,o.id)}. Nobody enjoys a loss, but the press respect that the fight was real, and the matchmaking story is over.`],refs:{fighterId:f.id}});
}
function PWDaily(ctx){
 const s=ctx.state;if(!s.player.companyId)return;const w=PWWrite(s),company=s.tables.companies[s.player.companyId];if(!company)return;
 for(const fid of company.rosterFighterIds??[]){
  const f=s.tables.fighters[fid];if(!f)continue;
  const e=w.fighters[fid]??(w.fighters[fid]={streak:0,flagged:false,seen:[],history:[]});e.seen??=[];e.history??=[];
  for(const bid of f.record.boutIds??[]){
   if(e.seen.includes(bid))continue;const b=s.tables.bouts[bid];if(!b||b.status!=='completed'||!b.result)continue;
   e.seen.push(bid);if(e.seen.length>80)e.seen.splice(0,e.seen.length-80);
   const day=PWBoutDay(s,b);if(day!==undefined&&day<(w.installedDay??0))continue;
   const oid=b.fighterAId===fid?b.fighterBId:b.fighterAId,o=s.tables.fighters[oid];if(!o)continue;
   const won=b.result.outcome===(b.fighterAId===fid?'A':'B'),kind=PWSoftness(s,f,o),level=['draw','no_contest'].includes(b.result.outcome);
   e.history.push({boutId:bid,day,kind,won,level});if(e.history.length>12)e.history.shift();
   if(level)continue;
   if(kind==='soft'){if(won){e.streak=(e.streak??0)+1;PWSoftWin(ctx,f,o,e);}else{e.streak=0;PWHonestLoss(ctx,f,o,e);}}
   else{const earned=e.flagged||(e.streak??0)>=2;e.streak=0;if(won&&earned)PWRedeem(ctx,f,o,e,kind);else if(!won)PWHonestLoss(ctx,f,o,e);}
  }
 }
}
// UI helpers shared by the proposal builder, desk and fighter pages.
function PWHint(s,fid,category){
 const r=PWReview(s,fid);if(!r.streak&&!r.flagged)return '';
 if(PWCategoryIsSoft(category))return r.flagged?' · ⚠ another soft touch deepens the "protected" story':r.streak>=2?' · ⚠ a third soft touch invites "protected" headlines':' · soft touch; two in a row gets noticed';
 return r.flagged?' · ✓ a credible opponent would answer the critics':r.streak>=2?' · ✓ keeps the matchmaking credible':'';
}
function PWBanner(s,fid){
 const r=PWReview(s,fid);if(!r.flagged&&!r.warn)return null;const name=oe(s,fid);
 return l(Me,{kind:'warning',children:r.flagged?`The press currently call ${name} protected after ${r.streak} soft wins in a row. Demand and the manager's patience are down. A competitive or step-up opponent, win or lose, ends the story.`:`${name} has won ${r.streak} soft touches in a row. One more and columnists will print "protected", with a real cost to ticket demand and your relationship with the camp.`});
}
function PWBadge(s,fid){const r=PWReview(s,fid);if(!r.flagged&&!r.warn)return null;return l('span',{class:'pw-badge '+(r.flagged?'flagged':'warn'),title:r.flagged?'The press call this fighter protected':'Two soft touches in a row; the press are watching',children:r.flagged?'“Protected”':'Soft run'});}
