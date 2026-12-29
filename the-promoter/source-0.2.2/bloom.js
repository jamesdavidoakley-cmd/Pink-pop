// ---- when a fighter comes good: early, on time, or late ----
// Most fighters learn fastest before 22 and are close to finished by 27. Some are men at 19 and have little left to find.
// A few learn slowly, look ordinary at 23, and are still getting better at 30.
function BLKind(f){if(!f)return 'normal';if(f.bloom)return f.bloom;if(PDReal(f)){const a=f.potential?.peakAgeFrom??26;return a>=29?'late':a<=23?'early':'normal';}const h=PDHash(f.id+':bloom');return h<.11?'late':h<.2?'early':'normal';}
function BLShift(f){const k=BLKind(f);return k==='late'?3+Math.round(PDHash(f.id+':bloom-years')*2):k==='early'?-2:0;}
function BLTurn(f){return 20+BLShift(f);}
// Slow going before the turn, then a surge that lasts into the thirties. Early ones the other way round.
function BLRate(f,age){const k=BLKind(f);if(k==='late')return age<BLTurn(f)?.55:age<BLTurn(f)+8?1.3:1;if(k==='early')return age<22?1.3:.8;return 1;}
function BLStage(f,age){const k=BLKind(f);if(k==='late')return age<BLTurn(f)?'waiting':age<BLTurn(f)+8?'blooming':'done';if(k==='early')return age<22?'ahead':'peaked';return 'usual';}
// A year of monthly changes, kept only for your own fighters.
function BLLog(ctx,f,groups){const s=ctx.state;if(f.promoterCompanyId!==s.player?.companyId)return;const log=f.devLog??(f.devLog=[]);log.push({d:s.clock.day,g:groups});while(log.length>12)log.shift();}
function BLYear(f){const out={technical:0,defence:0,movement:0,physical:0,tactical:0};for(const e of f.devLog??[])for(const k in out)out[k]+=e.g?.[k]??0;return out;}
// Whether your corner has worked it out. A good teacher sees a slow learner for what he is; a poor one sees a slow learner.
function BLSeen(s,f){if(f.promoterCompanyId!==s.player.companyId)return false;const t=f.trainerId?s.tables.people[f.trainerId]?.trainer:null;if(!t)return false;const months=(f.devLog??[]).length;return (t.teaching+t.tactical)/2+months*1.5>=62;}
// Scouts read the fighter in front of them. Before the turn a late one looks to have less in him than he has.
function BLSkew(s,f,r){if(!r||r.unknown||r.exact||r.low===undefined)return r;const age=Bt(f.dob,s.clock.day),st=BLStage(f,age);let d=0;if(st==='waiting'&&!BLSeen(s,f))d=-2;else if(st==='ahead'&&!BLSeen(s,f))d=1;if(!d)return r;const low=Math.max(1,Math.min(20,r.low+d)),high=Math.max(low,Math.min(20,r.high+d));return {...r,low,high};}
function BLWord(v){return v>=1.5?'coming on fast':v>=.5?'improving':v>-.5?'steady':v>-1.5?'slipping':'going';}
function BLCard({fighterId}){const s=Se();const f=s?.tables.fighters[fighterId];if(!s||!f||f.status==='retired'||f.promoterCompanyId!==s.player.companyId)return null;
 const age=Bt(f.dob,s.clock.day),st=BLStage(f,age),p=BZPro(f),tr=f.trainerId?fn(s,f.trainerId):null,seen=BLSeen(s,f),yr=BLYear(f),months=(f.devLog??[]).length;
 const names={technical:'Technique',defence:'Defence',movement:'Movement',physical:'Physical',tactical:'Tactical'};
 let read;
 if(!tr)read=`${f.firstName} has no trainer. Nobody is watching closely enough to say how ${p.he} is coming along, and ${p.he} will learn slowly until somebody is.`;
 else if(!seen)read=`${tr} has not formed a firm view yet. Give it a few more months in the gym.`;
 else if(st==='waiting')read=`${tr}: “Slow to pick things up, but it goes in and it stays in. I think the best of ${p.him} comes late, nearer ${BLTurn(f)+5} than 24. Do not judge ${p.him} on what you see now.”`;
 else if(st==='blooming')read=`${tr}: “${p.He} is still getting better at an age when most have stopped. Keep ${p.him} busy. These are the years that count for ${p.him}.”`;
 else if(st==='done')read=`${tr}: “${p.He} came to it late and made the most of it. What you see now is what there is.”`;
 else if(st==='ahead')read=`${tr}: “${p.He} is a long way ahead of ${p.his} age. That is not the same as having a long way to go. Much of what you see may be most of what you get.”`;
 else if(st==='peaked')read=`${tr}: “${p.He} was ready young. I would not plan on ${p.him} being a better fighter at 30 than ${p.he} is today.”`;
 else read=`${tr}: “Coming along about as you would expect for ${p.his} age.”`;
 return l('section',{class:'card bl-card','data-testid':'bl-card','data-stage':seen?st:'unknown',children:[l('span',{class:'ci-kicker',children:'HOW '+(p.he==='she'?'SHE':'HE')+' IS COMING ALONG'}),l('p',{children:read}),
  months>=2?l('div',{class:'bl-year',children:Object.keys(names).map(k=>l('div',{children:[l('small',{children:names[k]}),l('strong',{class:yr[k]>=.5?'bl-up':yr[k]<=-.5?'bl-down':'',children:BLWord(yr[k])})]},k))}):l('p',{class:'small muted',children:'The year’s changes show here once there are a couple of months to go on.'}),
  months>=2?l('p',{class:'small muted',children:`Over the last ${months} month${months===1?'':'s'}. Rounds boxed, the trainer, the gym, age and damage all feed it.`}):null]});}
