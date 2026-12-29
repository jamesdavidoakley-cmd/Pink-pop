// ---- three kinds of chin ----
// One number used to do three jobs. They come apart in real fighters: one is hard to hurt but never recovers once hurt, one goes
// down and gets up clear-headed, one walks through single shots until they add up. So:
//   chin        the clean shot: how much one punch it takes to hurt or drop him
//   clears      clearing his head: how fast he recovers once hurt, and whether he beats the count
//   durability  soaking it up: how he holds up as head and body punishment builds
// Fights take something out of a fighter. Most of it heals with rest. A brutal night can leave a little that does not, and a
// fighter stopped again before the first one has healed can be finished as a force. That is rare, and nobody is sure at the time.
const CHRows=[['chin','The clean shot','How much one good punch it takes to hurt him'],['clears','Clearing his head','How quickly he recovers once he is hurt'],['durability','Soaking it up','How he holds up when punishment and body shots build']];
const CHTune={war:27,heal:330};
// Real fighters whose chins are part of their story: clean shot, clearing the head, soaking it up. Judged from their careers, at
// their best. Everybody else is an estimate. CHNights are the fights people say changed somebody, with what was left behind.
const CHReal={'tyson-fury':[43,95,82],'fabio-wardley':[88,78,74],'daniel-dubois':[66,88,62],'deontay-wilder':[60,54,66],'anthony-joshua':[52,60,64],'oleksandr-usyk':[80,90,88],'joe-joyce':[92,78,74],'zhilei-zhang':[74,66,58],'dillian-whyte':[54,68,62],'joseph-parker':[74,74,76],'andy-ruiz-jr':[72,86,72],'muhammad-ali':[80,96,95],'george-chuvalo':[97,88,94],'oliver-mccall':[97,88,90],'joe-frazier':[68,84,84],'george-foreman':[86,62,80],'larry-holmes':[70,95,86],'ken-norton':[42,50,70],'sonny-liston':[88,74,82],'floyd-patterson':[32,86,70],'henry-cooper':[48,66,66],'mike-tyson':[82,62,72],'evander-holyfield':[86,92,90],'riddick-bowe':[78,74,72],'lennox-lewis':[50,58,78],'ray-mercer':[94,84,86],'david-tua':[95,86,88],'frank-bruno':[52,30,60],'tommy-morrison':[38,52,56],'michael-moorer':[48,60,66],'wladimir-klitschko':[42,64,58],'vitali-klitschko':[94,88,88],'david-haye':[50,64,62],'shannon-briggs':[74,66,80],'herbie-hide':[34,40,52],
 'marvin-hagler':[97,90,95],'thomas-hearns':[46,48,64],'sugar-ray-leonard':[74,92,84],'roberto-duran':[90,82,88],'iran-barkley':[74,72,78],'nigel-benn':[56,86,76],'chris-eubank':[92,90,90],'james-toney':[92,86,90],'roy-jones-jr':[52,48,66],'bernard-hopkins':[88,90,90],'gennadiy-golovkin':[95,86,90],'canelo-alvarez':[92,84,90],'carl-froch':[92,92,90],'joe-calzaghe':[70,94,88],'george-groves':[56,62,64],'jeff-lacy':[72,62,70],'kell-brook':[66,56,62],'floyd-mayweather-jr':[80,90,86],'manny-pacquiao':[62,72,76],'juan-manuel-marquez':[58,97,86],'miguel-cotto':[62,70,70],'antonio-margarito':[94,82,86],'fernando-vargas':[60,80,70],'meldrick-taylor':[66,82,66],'arturo-gatti':[60,94,74],'amir-khan':[28,76,64],'marcos-maidana':[66,90,80],'ricky-hatton':[58,56,70],'zab-judah':[44,46,60],'julio-cesar-chavez':[95,90,92],'kostya-tszyu':[70,64,76],'diego-corrales':[60,96,76],'jose-luis-castillo':[84,80,84],'terry-norris':[34,52,60],'julian-jackson':[36,40,54],'errol-spence-jr':[80,82,80],'terence-crawford':[80,88,86],'jermell-charlo':[62,62,70],'katie-taylor':[74,90,86],'amanda-serrano':[80,86,86]};
const CHNights=[['fabio-wardley','2026-05-09','daniel-dubois','Daniel Dubois',26,null],['joe-joyce','2023-09-23','zhilei-zhang','Zhilei Zhang',22,[22,14,12]],['deontay-wilder','2021-10-09','tyson-fury','Tyson Fury',26,[8,6,12]],['errol-spence-jr','2023-07-29','terence-crawford','Terence Crawford',26,[8,8,14]],['meldrick-taylor','1990-03-17','julio-cesar-chavez','Julio César Chávez',30,[12,16,18]],['fernando-vargas','2000-12-02','felix-trinidad','Félix Trinidad',28,[8,8,16]],['jeff-lacy','2006-03-04','joe-calzaghe','Joe Calzaghe',24,[6,8,14]],['antonio-margarito','2010-11-13','manny-pacquiao','Manny Pacquiao',26,[10,8,14]]];
const CHStops={'fabio-wardley':['2026-05-09',1],'daniel-dubois':['2025-07-19',3]};
function CHKey(k){return k?String(k).split('/').pop():'';}
function CHKnown(key,h,age){const r=CHReal[CHKey(key)];if(!r)return h;const old=Math.min(18,Math.max(0,age-37)*2);return {...h,chin:CHCl(r[0]-old),clears:CHCl(r[1]-old),durability:CHCl(r[2]-old)};}
function CHSet(s,f){const k=CHKey(f.realKey);if(!k)return;const day=s.clock.day,at=d=>Math.floor(Date.parse(d+'T00:00:00Z')/864e5),st=CHStops[k];
 if(st&&at(st[0])<day){const n=Math.min(f.record.losses,st[1]);if((f.record.lossesByStoppage??0)<n){f.record.lossesByStoppage=n;if(f.record.preStartSummary)f.record.preStartSummary.lossesByStoppage=n;}}
 for(const [key,date,by,name,raw,left] of CHNights){if(key!==k||at(date)>=day)continue;const since=at(date),gone=left??(PDHash(`${s.meta?.seed??''}:${k}:left`)<.35?[14,8,10]:null);
  if(gone){f.hidden.chin=CHCl(f.hidden.chin-gone[0]);f.hidden.clears=CHCl(CHClears(f)-gone[1]);f.hidden.durability=CHCl(f.hidden.durability-gone[2]);}
  if(day-since<CHTune.heal)f.ch={raw,since,byKey:by,byName:name,war:true,lost:true,wars:1};}}
function CHWho(s,c,last){const f=c?.by?s.tables.fighters[c.by]:c?.byKey?Object.values(s.tables.fighters).find(x=>CHKey(x.realKey)===c.byKey):null;return f?(last?f.lastName:oe(s,f.id)):last?c?.byName?.split(' ').pop():c?.byName;}
function CHCl(v,lo=1,hi=99){return Math.max(lo,Math.min(hi,v));}
function CHClears(f){return f.ch?.clears??f.hidden?.clears??CHCl(Math.round(.4*(f.attributes?.recovery??55)+.25*(f.hidden?.heart??55)+.35*(30+PDHash((f.id??'x')+':clears')*50)),10,95);}
function CHHeal(f,day){return CHTune.heal+Math.max(0,Bt(f.dob,day)-31)*12;}
function CHRaw(f,day){const c=f.ch;return c?.raw?Math.max(0,c.raw*(1-Math.max(0,day-c.since)/CHHeal(f,c.since))):0;}
// The day it stops mattering enough to warn about.
function CHUntil(f){const c=f.ch;return c?.raw?c.since+Math.round(CHHeal(f,c.since)*Math.max(.25,1-6/c.raw)):0;}
function CHHidden(f,day){const raw=CHRaw(f,day),h=f.hidden??{};return {...h,chin:CHCl(h.chin-raw*.45),clears:CHCl(CHClears(f)-raw*.8),durability:CHCl((h.durability??h.chin)-raw)};}
function CHTough(e){return e.d.tough===undefined?e.d.chin:e.d.tough*.7+e.d.chin*.3;}
function CHBody(e){return je.HURT_K*(1-je.HURT_CHIN_W+je.HURT_CHIN_W*ie(CHTough(e)*e.chinNight,0,100)/100)*(.92+.16*e.d.experience);}
// How bad he looks to the referee once hurt: 1 for an average fighter.
function CHClear(e){return 1.5-ie(e.d.clears??50,0,100)/100;}
function CHStay(e){return ie(.55-.006*(e.d.clears??50),.04,.5);}
// ---- after a fight ----
function CHTake(ctx,f,o,b,side,day){
 const s=ctx.state,D=b.dmg?.[side==='A'?0:1]??0,lost=b.result.outcome===(side==='A'?'B':'A'),stopped=lost&&['KO','TKO','RTD'].includes(b.result.method),ko=lost&&b.result.method==='KO',before=CHRaw(f,day-1),age=Bt(f.dob,day),roll=k=>PDHash(`${f.id}:${b.id}:${k}`),war=D>=CHTune.war,c=f.ch;
 let add=0;if(war)add+=8+(D-CHTune.war)*.45;if(ko)add+=9;else if(stopped)add+=4;if(add<6&&!before)return;
 const h=f.ch=f.ch??{},prev={raw:before,by:c?.by,who:CHWho(s,c),at:c?.since,war:c?.war};
 if(add>0){h.raw=Math.min(34,Math.round((before+add)*10)/10);h.since=day;h.by=o.id;delete h.byKey;h.war=war;h.lost=lost;h.boutId=b.id;}
 if(war)h.wars=(h.wars??0)+1;
 const take=(k,n)=>{if(k==='clears')h.clears=CHCl(Math.round(CHClears(f)-n));else f.hidden[k]=CHCl(Math.round((f.hidden[k]??55)-n));};
 let gone=false;
 if(stopped&&prev.raw>=9&&!h.gone){h.asked={day,by:o.id,first:prev.by,gap:day-prev.at,rd:b.result.round};gone=roll('gone')<Math.min(.45,(prev.war?.1:.03)+Math.max(0,prev.raw-9)*.008+Math.max(0,age-32)*.02+((h.wars??0)>1?.06:0));if(gone){h.gone=day;take('chin',9);take('clears',10);take('durability',11);}}
 else if(war&&roll('war')<Math.min(.6,.1+(D-CHTune.war)*.008+Math.max(0,age-31)*.04+Math.max(0,(h.wars??1)-1)*.08)){const n=3+Math.round(roll('n')*4);take('durability',n);take('clears',Math.round(n*.6));h.lasting=(h.lasting??0)+n;}
 else if(ko&&roll('ko')<.16)take('chin',2+Math.round(roll('k')*3));
 if(f.promoterCompanyId!==s.player.companyId)return;
 const p=BZPro(f),who=f.trainerId?fn(s,f.trainerId):'The gym',until=Q(CHUntil(f),'short'),open=[{key:'open',label:'Open the fighter',route:`/fighter/${f.id}`}];
 if(h.asked?.day===day)ut(s,{category:'fighter',priority:'high',title:`Is ${f.lastName}’s chin gone?`,body:[`${oe(s,f.id)} was stopped by ${oe(s,o.id)} in round ${b.result.round}, ${Math.round((day-prev.at)/30.4)||1} months after ${prev.who===oe(s,o.id)?'their first fight, which was a hard one':`a hard night with ${prev.who??'the last opponent'}`}. People are asking whether ${p.he} left something in the first one.`,`It could be that. It could also be that ${p.he} came back too soon, or got caught early by somebody who hits hard. ${who} will have a view after a proper rest. Nobody will be sure until ${p.he} is hit again.`],refs:{fighterId:f.id},actions:open});
 else if(war)ut(s,{category:'fighter',priority:'normal',title:`${f.lastName} took a lot in there`,body:[`${lost?'That was a hard night':'It went '+p.his+' way, but it was a hard night'}. ${who} wants ${p.him} kept out of anything serious until about ${until}.`,`Most of it heals if ${p.he} gets the time. Another hard fight before then is how good chins go.`],refs:{fighterId:f.id},actions:open});
}
function CHDaily(ctx){const s=ctx.state;if(!s.player.companyId)return;for(const b of KORecentBouts(s)){if(!b.dmg||b.chd||!b.result||b.status!=='completed')continue;b.chd=1;const A=s.tables.fighters[b.fighterAId],B=s.tables.fighters[b.fighterBId];if(!A||!B)continue;const day=LGBoutDay(s,b)??s.clock.day;CHTake(ctx,A,B,b,'A',day);CHTake(ctx,B,A,b,'B',day);}}
// ---- what people think ----
const CHWords=[[74,'Granite','good'],[61,'Solid','good'],[47,'Ordinary','mid'],[35,'Shaky','bad'],[0,'Weak','bad']];
function CHWord(v){return CHWords.find(x=>v>=x[0]);}
function CHSeen(s,f){const own=f.promoterCompanyId===s.player.companyId,day=s.clock.day,H=CHHidden(f,own?s.clock.day:1e9);let w=null;if(own){const t=f.trainerId?s.tables.people[f.trainerId]?.trainer:null;w=t?Math.max(2,12-(t.teaching??50)/9):12;}else{const r=Kp(s,f.id)?.observations?.find(x=>x.key==='chin')?.range;if(!r)return null;w=Math.max(4,(r.high-r.low)/2);}
 const v={};for(const [k] of CHRows)v[k]=CHCl(H[k]+(PDHash(`${f.id}:${own?f.trainerId??'none':'scout'}:${k}`)-.5)*2*w);return {v,own,w,raw:own?CHRaw(f,day):0};}
function CHType(v,p){const hi=x=>x>=61,lo=x=>x<47;
 if(lo(v.chin)&&hi(v.clears))return `Can be put down, but ${p.he} gets up with a clear head. Finishing ${p.him} is the hard part.`;
 if(hi(v.chin)&&lo(v.durability))return `Walks through single shots. It is when they add up that ${p.he} goes, usually late.`;
 if(hi(v.chin)&&lo(v.clears))return `Very hard to hurt. Once ${p.he} is hurt, though, ${p.he} stays hurt.`;
 if(lo(v.chin)&&hi(v.durability))return `Takes a beating all night, but one clean shot can end it.`;
 if(lo(v.chin)&&lo(v.clears))return `Does not take a shot well and does not recover well. Match ${p.him} away from punchers.`;
 if(lo(v.durability))return `Fine early. Long, hard fights and body punchers are the danger.`;
 if(lo(v.clears))return `Give ${p.him} trouble and it lasts. ${p.He} needs a corner that can buy ${p.him} time.`;
 if(hi(v.chin)&&hi(v.clears)&&hi(v.durability))return `As hard to stop as they come.`;
 return `No obvious weakness, and nothing you would bet the house on.`;}
function CHRead(s,f){const c=f.ch,p=BZPro(f);if(!c?.asked)return null;const since=s.clock.day-c.asked.day;if(since>720)return null;const tr=f.trainerId?s.tables.people[f.trainerId]?.trainer:null,who=f.trainerId?fn(s,f.trainerId):'The gym',fought=(f.condition?.lastBoutDay??0)>c.asked.day;
 if(since<60&&!fought)return {label:'Too soon to say',text:`Stopped twice in ${Math.round(c.asked.gap/30.4)||1} months. ${who} will not guess until ${p.he} has rested and sparred.`};
 const right=PDHash(`${f.id}:chread:${f.trainerId??'none'}:${c.asked.day}`)<(fought?.95:Math.min(.88,.5+((tr?.teaching??35)-40)/110)),gone=!!c.gone===right;
 return gone?{label:fought?'It has gone':'Looks gone',text:`${who} ${fought?'has seen enough':'does not like what sparring shows'}. Shots ${p.he} used to take are hurting ${p.him}. It does not come back.`}:{label:fought?'Still there':'Probably still there',text:`${who} thinks ${p.he} was still carrying the first fight. With proper rest ${p.he} is taking shots again.`};}
function CHPlan(s,fid,oid,day){const f=s.tables.fighters[fid],o=oid?s.tables.fighters[oid]:null,when=day??s.clock.day;if(!f)return null;const r=CHRaw(f,when),p=BZPro(f);if(r>=7)return `${f.lastName} would still be carrying the ${CHWho(s,f.ch,true)??'last'} fight on this date. ${p.He} will be easier to hurt and slower to recover. A stoppage now could finish ${p.him}. About ${Q(CHUntil(f),'short')} is safer.`;
 if(o&&CHRaw(o,when)>=9&&o.ch.war)return `${o.lastName} had a brutal night with ${CHWho(s,o.ch,true)??'the last opponent'} on ${Q(o.ch.since,'short')} and may not be over it. Good for your chances. It will not look good if ${BZPro(o).he} gets hurt.`;return null;}
function CHNote({fighterId,opponentId,day}){const s=Se();if(!s||!fighterId)return null;const t=CHPlan(s,fighterId,opponentId,day);return t?l('div',{'data-testid':'ch-note',children:l(Me,{kind:'warning',children:t})}):null;}
function CHCard({fighterId}){const s=Se(),f=s?.tables.fighters[fighterId];if(!f)return null;const x=CHSeen(s,f),p=BZPro(f),own=f.promoterCompanyId===s.player.companyId,read=own?CHRead(s,f):null,her=t=>f.sex==='F'?t.replace(/\bhis\b/g,'her').replace(/\bhim\b/g,'her').replace(/\bhe is\b/g,'she is').replace(/\bhe\b/g,'she'):t;
 return l('section',{class:'card ch-card','data-testid':'ch-card',children:[l('span',{class:'ci-kicker',children:'HOW '+p.he.toUpperCase()+' TAKES A PUNCH'}),
  x?l('p',{children:CHType(x.v,p)}):l('p',{class:'muted',children:f.record.lossesByStoppage?`Stopped ${f.record.lossesByStoppage===1?'once':f.record.lossesByStoppage+' times'}. Beyond that, nobody of yours has watched ${p.him} closely enough to say.`:'Never been stopped. Nobody of yours has watched closely enough to say more.'}),
  x&&l('div',{class:'ch-rows',children:CHRows.map(([k,n,d])=>{const w=CHWord(x.v[k]);return l('div',{class:'ch-row','data-testid':'ch-'+k,children:[l('div',{children:[l('strong',{children:her(n)}),l('small',{class:'muted',children:her(d)})]}),l('b',{class:'ch-'+w[2],children:w[1]})]},k);})}),
  x&&l('p',{class:'small muted',children:own?(x.w>8?'Your best guess without much of a trainer to ask.':'The trainer’s opinion. Good trainers are closer to the truth.'):'Your scout’s opinion.'}),
  own&&x.raw>=5&&l('p',{class:'ch-raw','data-testid':'ch-raw',children:`Still getting over ${CHWho(s,f.ch)??'the last fight'}. ${x.raw>=14?'It took a lot out of '+p.him:'It took something out of '+p.him}, and the ratings above allow for it. Give ${p.him} until about ${Q(CHUntil(f),'short')}.`}),
  !own&&CHRaw(f,s.clock.day)>=8&&f.ch.war&&l('p',{class:'ch-raw','data-testid':'ch-public',children:`The question now is what ${CHWho(s,f.ch)??'the last fight'} took out of ${p.him} on ${Q(f.ch.since,'short')}. ${p.He} may be fine after a rest. ${p.He} may not be the same.`}),
  !own&&f.ch?.asked&&s.clock.day-f.ch.asked.day<720&&l('p',{class:'ch-raw','data-testid':'ch-public',children:`Stopped again before getting over the last one. The talk in the trade is that ${p.his} chin has gone. Nobody outside the camp knows.`}),
  read&&l('div',{class:'ch-ask','data-testid':'ch-read',children:[l('strong',{children:`Has it gone? ${read.label}.`}),l('p',{class:'small',children:read.text})]})]});}
