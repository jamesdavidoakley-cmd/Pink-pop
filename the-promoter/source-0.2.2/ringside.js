// THE PROMOTER — what you can see from ringside.
//
// Two things. First, the judges. Each judge carries a lean for the whole fight and some noise round by round, and both
// were large next to the margin of an ordinary round: two in five decisions came out split or majority and cards for the
// same fight could sit sixteen points apart. The dials below bring them back to where judges mostly agree and still
// sometimes do not. The fight itself is untouched: scoring has its own dice.
let JDLean=.4,JDNoise=.65;
function JDSet(lean,noise){JDLean=lean;JDNoise=noise;}
// Second, the fighter. At the end of every round the engine now writes down what it already knew about each of them:
// what is left in the tank, where his head is, the punishment taken, and what sort of night he is having.
function RSCapture(e){let cut=null;for(const c of e.cuts??[])if(!cut||c.severity>cut.severity)cut=c;const cl=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
 return {mood:Math.round(cl(e.momentum??0,-1,1)*100),hurt:Math.round(cl(e.hurt??0,0,1)*100),trouble:Math.round(cl((e.headDamage??0)*(1.5-cl(e.d?CHTough(e):60,0,100)/100),0,150)),form:Math.round(((e.formBout??0)+(e.formRound??0))*10)/10,pool:Math.round(e.d?.pool??100),cut:cut?{loc:cut.location,sev:Math.round(cut.severity*100)}:undefined};}
// A crowd leans on judges. In a close round the house fighter gets the benefit a little more often than he should.
let JDHouseK=.04;
function JDHouse(e){try{const c=e.setup?.crowd;if(!c)return 0;const d=Math.max(-1,Math.min(1,((c.forA??0)-(c.forB??0))/100));return d*JDHouseK*Math.max(.5,Math.min(1,.5+(c.size??0)/6000));}catch(err){return 0;}}
// ---- reading a fighter between rounds ----
function RSOwn(s,id){return s?.tables.fighters[id]?.promoterCompanyId===s.player.companyId;}
// Your own corner tells you straight. The other man you judge by eye: coarser, and a composed fighter hides where his head is.
function RSSee(f,st,own){if(!st)return null;if(st.mood===undefined)return {energy:st.energy,legacy:true};if(own)return {...st,by:'corner'};const comp=f?.attributes?.composure??50,mask=comp>=75?.45:comp>=60?.7:1,q=(v,step)=>Math.round(v/step)*step;return {...st,energy:q(st.energy,10),mood:q(st.mood*mask,20),form:q(st.form,6),trouble:q(st.trouble,3),bodyDamage:q(st.bodyDamage,5),by:'eye',masked:mask<1};}
function RSStamina(v){return v>=72?'Fresh':v>=60?'Comfortable':v>=48?'Working hard':v>=36?'Tiring':v>=25?'Tired':'Running on empty';}
function RSHead(st){if(st.hurt>=45)return 'Hurt at the bell';const m=st.mood;return m>=70?'Full of belief':m>=40?'Confident':m>=-10?'Settled':m>=-30?'Uneasy':m>=-55?'Rattled':'Looking for a way out';}
function RSPunish(st){const h=(st.trouble??0)*3.6,b=(st.bodyDamage??0)*1.6,v=Math.min(100,Math.max(h,b)+Math.min(h,b)*.35);return {v,label:v<18?'Hardly touched':v<38?'Marked up':v<58?'Taking punishment':v<78?'Hurting':'Taken a beating',where:v<18?'':b>h*1.25?'to the body':h>b*1.25?'to the head':'head and body'};}
function RSForm(v){return v>=14?'On fire tonight':v>=6?'Sharp tonight':v>-6?'About the usual':v>-14?'A bit flat':'An off night';}
function RSCut(c){if(!c)return '';return (c.sev>=75?'Bad cut ':c.sev>=45?'Cut ':'Nick ')+(/eye/.test(c.loc)?'over the '+c.loc:'on the '+c.loc);}
function RSRows(st,prev){if(!st||st.legacy)return [];const p=RSPunish(st),dE=prev&&prev.energy!==undefined?st.energy-prev.energy:0,dM=prev&&prev.mood!==undefined?st.mood-prev.mood:0,tone=v=>v>=60?'good':v>=38?'mid':'bad',head=(st.mood+100)/2,form=(Math.max(-25,Math.min(25,st.form))+25)*2;
 return [{k:'Stamina',w:st.energy,tone:tone(st.energy),label:RSStamina(st.energy),move:dE<=-5?'down':dE>=3?'up':''},
  {k:'State of mind',w:head,tone:st.hurt>=45?'bad':tone(head),label:RSHead(st),move:dM<=-20?'down':dM>=20?'up':''},
  {k:'Punishment taken',w:p.v,tone:p.v<38?'good':p.v<58?'mid':'bad',label:p.label+(p.where?', '+p.where:''),note:RSCut(st.cut),inverse:true},
  {k:'Form on the night',w:form,tone:st.form>=6?'good':st.form>-6?'mid':'bad',label:RSForm(st.form)}];}
function RSCorner({info,trace,rounds}){const s=Se(),n=Math.max(0,Math.min(Math.floor(rounds||0),trace.rounds.length)),[pick,setPick]=z(null);mi(()=>{setPick(null);},[n,info.id]);if(!s||!n)return l('div',{class:'rs-corner','data-testid':'rs-corner',children:[l('h4',{children:'In the corners'}),l('p',{class:'muted small',children:'Nothing to read until a round has been boxed.'})]});
 const at=pick&&pick<=n?pick:n,row=trace.rounds[at-1],before=at>1?trace.rounds[at-2]:null;
 const side=(key,id,name)=>{const f=s.tables.fighters[id],own=RSOwn(s,id),st=RSSee(f,row?.[key],own),pv=before?RSSee(f,before[key],own):null,rows=RSRows(st,pv);
  if(!rows.length)return l('div',{class:'rs-side',children:[l('strong',{children:name}),l('span',{class:'muted small',children:' · '+(st?RSStamina(st.energy):'not assessed')})]});
  return l('div',{class:'rs-side','data-testid':'rs-side','data-own':own,children:[l('div',{class:'rs-who',children:[l('strong',{children:name}),l('small',{children:own?'your corner’s word':st.masked?'by eye · hard to read':'by eye from ringside'})]}),
   ...rows.map(r=>l('div',{class:'rs-row','data-key':r.k,children:[l('span',{class:'rs-k',children:r.k}),l('div',{class:'rs-bar '+r.tone+(r.inverse?' inverse':''),role:'img','aria-label':`${r.k}: ${r.label}`,children:l('i',{style:{width:Math.max(3,Math.min(100,Math.round(r.w)))+'%'}})}),l('span',{class:'rs-v',children:[r.label,r.move?l('b',{class:'rs-move '+r.move,title:r.move==='down'?'Down on the round before':'Up on the round before',children:r.move==='down'?' ▼':' ▲'}):null,r.note?l('em',{children:' · '+r.note}):null]})]},r.k))]});};
 return l('div',{class:'rs-corner','data-testid':'rs-corner',children:[l('h4',{children:'In the corners · after round '+at}),n>1&&l('div',{class:'rs-pick',role:'group','aria-label':'Look back at a round',children:Array.from({length:n},(_,i)=>l('button',{type:'button',class:'rs-r'+(i+1===at?' on':''),onClick:()=>setPick(i+1),children:i+1},i))}),
  side('statsA',info.bout?.fighterAId,info.aShort),side('statsB',info.bout?.fighterBId,info.bShort)]});}
// ---- the ringside card against the judges ----
function RSCard(trace,n){const rs=trace.rounds.slice(0,n??trace.rounds.length);let a=0,b=0,wa=0,wb=0,close=0;for(const r of rs){const u=r.unofficial;if(!u)continue;a+=u.a;b+=u.b;if(u.a>u.b)wa++;else if(u.b>u.a)wb++;if(/^(Close|Nothing)/.test(u.note||''))close++;}return {a,b,wa,wb,close,n:rs.length};}
function RSVerdict({info,trace}){const s=Se(),r=trace?.result;if(!s||!r||!['UD','SD','MD','DRAW'].includes(r.method)||!(r.cards?.length))return null;const c=RSCard(trace),A=s.tables.fighters[info.bout?.fighterAId],B=s.tables.fighters[info.bout?.fighterBId],lead=c.wa>c.wb?'A':c.wb>c.wa?'B':null,gap=Math.abs(c.wa-c.wb),win=r.outcome==='A'||r.outcome==='B'?r.outcome:null;
 const name=x=>x==='A'?info.aShort:info.bShort,cards=r.cards.map(x=>x.totalA>=x.totalB?`${x.totalA}–${x.totalB} ${info.aShort}`:`${x.totalB}–${x.totalA} ${info.bShort}`).join(', '),lines=[`The judges: ${cards}.`];
 const against=win&&lead&&win!==lead&&gap>=2;
 if(against){const W=win==='A'?A:B,sa=trace.stats?.a,sb=trace.stats?.b,acc=x=>x&&x.thrown?x.landed/x.thrown:0,wS=win==='A'?sa:sb,lS=win==='A'?sb:sa,cleaner=acc(wS)>acc(lS)+.015,busier=(wS?.thrown??0)>(lS?.thrown??0)*1.1,quieter=(lS?.thrown??0)>(wS?.thrown??0)*1.1;
  const e=s.tables.events[info.bout?.eventId],city=e?.cityId,L2=win==='A'?B:A,home=city&&W&&(W.hometownCityId===city||W.residenceCityId===city)&&!(L2&&(L2.hometownCityId===city||L2.residenceCityId===city));
  lines.push(`Ringside had it ${Math.max(c.wa,c.wb)}–${Math.min(c.wa,c.wb)} in rounds for ${name(lead)}. ${c.close>=Math.ceil(c.n/2)?`${c.close} of the ${c.n} rounds were close and could have gone either way.`:c.close?`Only ${c.close} of the ${c.n} rounds were close.`:'None of the rounds looked close.'}`);
  lines.push(cleaner&&quieter?`${name(win)} threw less and landed the cleaner work, and the judges who gave it to ${W?.sex==='F'?'her':'him'} preferred that to the busier fighter.`:busier&&!cleaner?`${name(win)} was the busier, and the judges who gave it to ${W?.sex==='F'?'her':'him'} rewarded the work rate.`:`The judges saw the close rounds differently from ringside.`);
  if(home)lines.push(`${name(win)} was boxing at home, and close rounds tend to go the house fighter’s way.`);
  lines.push(gap>=4&&c.close<c.n/2?'This one will be called a robbery.':'A disputed decision, and it will be argued about.');}
 else if(r.method==='SD'||r.method==='MD'||r.method==='DRAW')lines.push(c.close?`${c.close} of the ${c.n} rounds were close at ringside, which is where the cards parted.`:'The cards parted on rounds ringside thought were clear.');
 else if(lead&&win===lead)lines.push('The judges and ringside saw the same fight.');
 return l('div',{class:'rs-verdict'+(against?' against':''),'data-testid':'rs-verdict','data-against':against?'true':'false',children:[l('h4',{children:against?'A decision against the ringside card':'The cards'}),...lines.map((x,i)=>l('p',{children:x},i))]});}
// ---- live: both fighters at every exchange ----
// The engine now notes each fighter's state whenever something happens in the ring, so the panel can follow the round
// as it is boxed and not only at the bell.
const RSSnapKinds={exchange:1,hurt:1,knockdown:1,count:1,clinch:1,landed:1};
function RSSnapOne(x){const cl=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));return [Math.round(cl(x.energy??0,0,100)),Math.round(cl(x.momentum??0,-1,1)*100),Math.round(cl(x.hurt??0,0,1)*100),Math.round(cl((x.headDamage??0)*(1.5-cl(x.d?CHTough(x):60,0,100)/100),0,150)),Math.round(cl(x.bodyDamage??0,0,100)),Math.round(((x.formBout??0)+(x.formRound??0))*10)/10];}
function RSSnap2(e){try{return [RSSnapOne(e.A),RSSnapOne(e.B)];}catch(err){return undefined;}}
function RSLive(trace,time,side){const r=trace.rounds[(time?.round??0)-1];if(!r)return null;let snap=null,cut=null;for(const ev of r.events??[]){if(ev.t>time.t)break;if(ev.s)snap=ev.s[side];if(ev.kind==='cut'&&ev.by===(side?'B':'A'))cut={loc:ev.detail?.location,sev:ev.detail?.severity>=3?80:ev.detail?.severity===2?55:30};}
 const prev=time.round>1?trace.rounds[time.round-2]?.[side?'statsB':'statsA']:null;if(!snap)return prev?{...prev,hurt:Math.round((prev.hurt??0)*.25)}:null;
 return {energy:snap[0],mood:snap[1],hurt:snap[2],trouble:snap[3],bodyDamage:snap[4],form:snap[5],cut:cut??prev?.cut};}
function RSHud({info,trace,time,rounds,finished,started}){const s=Se();if(!s||!trace)return null;const done=Math.max(0,Math.min(Math.floor(rounds||0),trace.rounds.length)),inRound=!finished&&started&&time&&time.round>done;
 const col=(side,id,name,cls)=>{const f=s.tables.fighters[id],own=RSOwn(s,id),key=side?'statsB':'statsA',raw=inRound?RSLive(trace,time,side):done?trace.rounds[done-1]?.[key]:null,st=RSSee(f,raw,own),pv=done>0?RSSee(f,trace.rounds[inRound?done-1:Math.max(0,done-2)]?.[key],own):null,rows=RSRows(st,inRound||done>1?pv:null);
  return l('div',{class:'rs-hud-side '+cls,'data-testid':'rs-hud-side','data-own':own,children:[l('div',{class:'rs-hud-name',children:[l('strong',{children:name}),l('small',{children:own?'your corner':st?.masked?'by eye · hard to read':'by eye'})]}),
   rows.length?rows.map(r=>l('div',{class:'rs-hud-row','data-key':r.k,title:r.k+': '+r.label+(r.note?' · '+r.note:''),children:[l('span',{class:'rs-hud-k',children:r.k==='Punishment taken'?'Punishment':r.k==='Form on the night'?'Form':r.k==='State of mind'?'Mind':r.k}),l('div',{class:'rs-bar '+r.tone,role:'img','aria-label':`${r.k}: ${r.label}`,children:l('i',{style:{width:Math.max(3,Math.min(100,Math.round(r.w)))+'%'}})}),l('span',{class:'rs-hud-v',children:[r.label,r.note?l('em',{children:' · '+r.note}):null]})]},r.k)):l('p',{class:'muted small',children:st?RSStamina(st.energy):'Nothing to read yet.'})]});};
 return l('section',{class:'rs-hud','data-testid':'rs-hud','data-live':inRound?'true':'false',children:[col(0,info.bout?.fighterAId,info.aShort,'a'),l('div',{class:'rs-hud-mid',children:[l('span',{children:finished?'FINAL':inRound?'LIVE':done?'AT THE BELL':'RINGSIDE'}),l('strong',{children:inRound?`R${time.round}`:done?`After ${done}`:'—'})]}),col(1,info.bout?.fighterBId,info.bShort,'b')]});}
// ---- shouting from ringside ----
// Once or twice a fight you can get up and shout. Some of it is ordinary sense, some of it is the sort of thing a
// promoter should not be shouting at all. He may do it, half do it, not hear you, or look across at the wrong moment.
// His trainer has a view about being shouted over, and after the fight both of them remember whether you were right.
const RSShouts=[
 {id:'outside',label:'Stay on the outside!',say:'Box him! Stay on the outside!',did:'gets on the back foot and starts to box',plan:{range:18,risk:-15,pressure:-12},agree:['box_and_move','stay_safe','use_the_jab'],when:c=>c.lead>=2&&c.left<=4||c.opp.power>=76},
 {id:'jab',label:'Behind the jab!',say:'Behind the jab! Double it up!',did:'starts doubling the jab',plan:{range:10,risk:-8,pace:3},agree:['use_the_jab','box_and_move','tighten_up'],when:c=>true},
 {id:'body',label:'Go to the body!',say:'Downstairs! Go to the body!',did:'starts digging to the body',plan:{bodyFocus:26,pressure:4},agree:['go_body','get_inside'],when:c=>c.opp.energy>=50&&c.left>=3},
 {id:'finish',label:'Finish it!',say:'He is hurt! Finish it! Now!',did:'pours it on',plan:{pressure:22,pace:18,risk:22},momentum:.04,roundOnly:true,risky:true,agree:['go_for_finish','press'],when:c=>c.opp.hurt>=40||c.opp.mood<=-45||c.opp.trouble>=22},
 {id:'walk',label:'Walk him down!',say:'Walk him down! He has nothing left!',did:'starts walking him down',plan:{pressure:18,pace:10,risk:6},agree:['press','get_inside','go_for_finish'],when:c=>c.opp.energy<=45},
 {id:'hands',label:'Hands up!',say:'Hands up! Chin down!',did:'tightens up',plan:{risk:-18,pace:-5},agree:['tighten_up','stay_safe','hold_and_recover'],when:c=>c.me.trouble>=12||c.me.hurt>=30},
 {id:'hold',label:'Hold him!',say:'Hold! Tie him up! Get through the round!',did:'grabs hold and smothers',plan:{risk:-22,pace:-12},clinch:40,roundOnly:true,agree:['hold_and_recover'],when:c=>c.me.hurt>=35},
 {id:'move',label:'Off the ropes!',say:'Move! Get off the ropes!',did:'turns out and finds the middle of the ring',plan:{range:15,pressure:-14,risk:-6},agree:['box_and_move','tighten_up'],when:c=>c.me.mood<=-20||c.opp.mood>=55},
 {id:'breathe',label:'Slow it down.',say:'Breathe. Slow it down. Pick your shots.',did:'takes a breath and slows the pace',plan:{pace:-18,pressure:-8,risk:-5},energy:3,agree:['conserve','stay_safe'],when:c=>c.me.energy<=45},
 {id:'work',label:'More! Not enough!',say:'More! You are not doing enough!',did:'lifts the work rate',plan:{pace:15,pressure:8,risk:6},agree:['press','go_for_finish'],when:c=>c.lead<=0},
 {id:'need_ko',label:'You need a knockout!',say:'You need a knockout! Empty the tank!',did:'throws everything he has left',plan:{pace:20,risk:28,pressure:20},momentum:.03,risky:true,agree:['go_for_finish'],when:c=>c.lead<=-3&&c.left<=3},
 {id:'safe',label:'Nothing silly.',say:'You are miles ahead. Nothing silly.',did:'boxes carefully and takes no chances',plan:{risk:-22,pace:-8,range:8},agree:['stay_safe','box_and_move','conserve'],when:c=>c.lead>=4},
 {id:'close',label:'You need this round!',say:'It is close! You need this round!',did:'bites down and goes after the round',plan:{pace:10,pressure:6,risk:5},momentum:.03,agree:['press','keep_going'],when:c=>Math.abs(c.lead)<=1&&c.round>=3},
 {id:'counter',label:'Make him miss!',say:'Make him miss and make him pay!',did:'sits back and looks for the counter',plan:{pressure:-10,risk:-6,range:6,pace:-3},agree:['box_and_move','tighten_up'],when:c=>c.opp.mood>=30&&c.me.energy>=45},
 {id:'cut',label:'Work that eye!',say:'Work that eye! Go for the cut!',did:'goes head-hunting for the cut',plan:{bodyFocus:-20,risk:5,pace:4},agree:['press','go_for_finish'],when:c=>!!c.opp.cut},
 {id:'protect',label:'Protect the eye!',say:'Protect the eye! Left hand high!',did:'keeps the glove over the cut',plan:{risk:-15,range:10},agree:['tighten_up','stay_safe','box_and_move'],when:c=>!!c.me.cut},
 {id:'trainer',label:'Listen to your corner!',say:c=>`Listen to ${c.coach}! Do what you have worked on!`,did:'looks to the corner and nods',plan:{},momentum:.02,backs:true,agree:['*'],when:c=>true},
 // The ones a promoter should probably keep to himself.
 {id:'showboat',odd:true,label:'Put on a show!',say:'Put on a show! Give them something to talk about!',did:'drops his hands and starts playing to the crowd',plan:{risk:26,pace:6,range:6},momentum:.03,roundOnly:true,showboat:true,risky:true,agree:[],when:c=>c.lead>=2||c.opp.energy<=40},
 {id:'crowd',odd:true,label:'They are all here for you!',say:'Listen to them! They are all here for you!',did:'hears the crowd and lifts',plan:{pace:6,pressure:4},momentum:.06,agree:[],when:c=>c.crowdMine>=45},
 {id:'ignore',odd:true,label:'Forget the crowd.',say:'Forget the crowd! Just you and him!',did:'shuts the noise out',plan:{},momentum:.03,calm:true,agree:['keep_going','tighten_up'],when:c=>c.crowdOpp>=45},
 {id:'bonus',odd:true,label:'A bonus if you stop him!',say:'There is a bonus in this if you stop him!',did:'goes looking for the finish',plan:{pace:10,risk:15,pressure:10},momentum:.04,bonus:true,risky:true,agree:[],when:c=>c.left>=2},
 {id:'family',odd:true,label:'Think who is watching!',say:'Think who is watching at home! Do it for them!',did:'sets his jaw',plan:{pace:5,pressure:4},momentum:.08,family:true,agree:[],when:c=>c.lead<=1},
 {id:'bluff',odd:true,label:'He has got nothing left!',say:'Look at him! He has got nothing left!',did:'believes you and goes forward',plan:{pace:12,pressure:12,risk:8},momentum:.07,bluff:true,agree:[],when:c=>c.opp.energy>=50&&c.opp.hurt<30},
 {id:'ugly',odd:true,label:'Make it ugly!',say:'Rough him up! Make it ugly!',did:'starts leaning, holding and mauling',plan:{pressure:10,risk:5,range:-12},clinch:28,ugly:true,agree:['get_inside'],when:c=>c.lead<=0||c.opp.mood>=40},
 {id:'switch',odd:true,label:'Give him a different look!',say:'Switch it up! Give him a different look!',did:'changes the whole shape of the fight',plan:{},flip:true,agree:[],when:c=>c.lead<=-1&&c.round>=3}];
function RSShoutUsed(b){return (b?.ringsideShouts??[]).length;}
function RSContext(s,b,trace,side,round,t){const my=side==='A'?0:1,f=s.tables.fighters[side==='A'?b.fighterAId:b.fighterBId],o=s.tables.fighters[side==='A'?b.fighterBId:b.fighterAId],tr=f?.trainerId?s.tables.people[f.trainerId]:null,time={round,t};
 const blank={energy:70,mood:0,hurt:0,trouble:0,bodyDamage:0,form:0},me={...blank,...(RSLive(trace,time,my)??{})},opp={...blank,...(RSLive(trace,time,1-my)??{})};opp.power=o?.attributes?.power??50;
 let lead=0;for(const r of trace.rounds){if(r.round>=round)break;const u=r.unofficial;if(!u)continue;const d=(u.a-u.b)*(side==='A'?1:-1);lead+=d>0?1:d<0?-1:0;}
 const crowd=trace.ringsideSetup?.crowd??{},last=trace.rounds[round-2]?.events?.filter(e=>e.kind==='corner'&&e.by===side).at(-1)?.detail?.instruction;
 return {round,t,left:Math.max(1,(b.scheduledRounds??trace.rounds.length)-round+1),lead,me,opp,crowdMine:side==='A'?crowd.forA??0:crowd.forB??0,crowdOpp:side==='A'?crowd.forB??0:crowd.forA??0,crowdSize:crowd.size??0,coach:tr?tr.lastName:'your corner',trainer:tr,fighter:f,lastInstruction:last,used:RSShoutUsed(b)};}
// What is worth shouting right now: the sensible ones that fit the moment, and a few you might regret.
function RSShoutOptions(s,b,trace,side,round,t){const c=RSContext(s,b,trace,side,round,t),fit=RSShouts.filter(x=>{try{return x.when(c);}catch(e){return false;}}),plain=fit.filter(x=>!x.odd).slice(0,7),odd=fit.filter(x=>x.odd).slice(0,5);
 return {c,list:[...plain,...odd].map(x=>({id:x.id,label:x.label,say:typeof x.say==='function'?x.say(c):x.say,odd:!!x.odd,agrees:x.agree.includes('*')||!!c.lastInstruction&&x.agree.includes(c.lastInstruction)}))};}
function RSShoutErrors(s,c){const live=s.liveViewing,b=s.tables.bouts[c.boutId],t=s.pendingTraces?.[c.boutId];
 if(!live||live.boutId!==c.boutId||!b||!t)return [fe('ringside_not_live','You can only shout during the live fight.')];
 if(!['A','B'].includes(c.side)||s.tables.fighters[c.side==='A'?b.fighterAId:b.fighterBId]?.promoterCompanyId!==s.player.companyId)return [fe('ringside_fighter','Shout to a fighter you promote.')];
 if(RSShoutUsed(b)>=2)return [fe('ringside_hoarse','You have shouted enough for one night.')];
 if(!Number.isInteger(c.round)||c.round!==(live.publishedRound??0)+1||c.round>t.rounds.length||!(c.t>=0))return [fe('ringside_moment','Shout while the round is being boxed.')];
 if(c.round===t.result.round&&c.t>=t.result.time&&t.rounds.length===c.round&&!['UD','SD','MD','DRAW'].includes(t.result.method))return [fe('ringside_late','It is already over.')];
 if(!RSShoutOptions(s,b,t,c.side,c.round,c.t).list.some(x=>x.id===c.shoutId))return [fe('ringside_choice','That is not something to shout right now.')];
 return [];}
function RSShoutMake(s,b,c,trace){
 const sh=RSShouts.find(x=>x.id===c.shoutId),cx=RSContext(s,b,trace,c.side,c.round,c.t),f=cx.fighter,tr=cx.trainer,p=f.personality??{},cid=s.player.companyId,pro=f.sex==='F'?{he:'she',him:'her',his:'her',He:'She'}:{he:'he',him:'him',his:'his',He:'He'};
 let trust=50;try{trust=gi(s,f.id,cid)?.trust??50;}catch(e){}
 const rng=nt(s.meta.seed,`shout:${b.id}:${c.round}:${c.t}:${c.shoutId}`),second=cx.used>=1,agrees=sh.agree.includes('*')||!!cx.lastInstruction&&sh.agree.includes(cx.lastInstruction),noise=Math.min(1,cx.crowdSize/8000);
 const heed=Math.max(.12,Math.min(.9,.5+(trust-50)/160+((p.discipline??50)-50)/300-((p.autonomyDesire??50)-50)/260+((f.attributes?.composure??50)-50)/300-cx.me.hurt/100*.25-noise*.12+(agrees?.1:0)-(second?.12:0))),lapse=.06+(100-(f.attributes?.composure??50))/600+(cx.me.hurt>=40?.08:0),roll=rng.float();
 let response=roll<heed?'heeded':roll<heed+.22?'half':roll>1-lapse?'distracted':'ignored';
 // Some of them only work on some people.
 let scale=response==='heeded'?1:response==='half'?.5:0,momentum=(sh.momentum??0)*scale,plan={};for(const [k,v] of Object.entries(sh.plan??{}))plan[k]=Math.round(v*scale);
 if(sh.family&&scale&&((p.embarrassmentSensitivity??50)>=65||cx.me.mood<=-40)){momentum=-.05*scale;}
 if(sh.flip&&scale){const ad=f.attributes?.adaptability??50;if(ad>=55){plan.range=Math.round((50-(f.style?.preferredRange??50))*.6*scale);momentum=.04*scale;}else{momentum=-.05;plan.risk=6;}}
 if(response==='distracted')momentum=-.07;
 const effect={id:sh.id,side:c.side,round:c.round,t:c.t,plan,momentum,energy:(sh.energy??0)*scale,roundOnly:!!sh.roundOnly,clinch:scale?(sh.clinch??0)*scale:0,calm:!!sh.calm&&scale>0,showboat:!!sh.showboat&&scale>0};
 const name=f.lastName,say=typeof sh.say==='function'?sh.say(cx):sh.say,flipped=sh.flip&&scale&&momentum<0,flat=sh.family&&scale&&momentum<0;
 const reply=response==='heeded'?(flipped?`${name} tries it and looks lost. It is not ${pro.his} fight any more.`:flat?`${name} hears you and it weighs on ${pro.him}.`:`${name} hears you and ${sh.did.replace(/\bhis\b/g,pro.his).replace(/\bhe has\b/g,pro.he+' has')}.`):response==='half'?`${name} hears you and half does it.`:response==='distracted'?`${name} looks across at you at the wrong moment and pays for it.`:(p.autonomyDesire??50)>=62?`${name} hears you and takes no notice.`:`${name} does not hear you over the crowd.`;
 const tp=tr?.personality??{},pride=((tp.autonomyDesire??50)*.55+(tp.assertiveness??50)*.45),coachDeltas={};let coachLine='';
 if(tr){if(sh.backs){coachDeltas.trust=1;coachLine=`${tr.lastName} gives you a nod.`;}else if(agrees){coachLine=`${tr.lastName} does not mind: it is what ${tr.sex==='F'?'she':'he'} has been saying.`;}else{coachDeltas.trust=-Math.round((1+pride/45)*(second?1.8:1));coachDeltas.resentment=Math.round((1+pride/60)*(second?1.8:1));coachLine=second?`${tr.lastName} tells you to sit down and let ${tr.sex==='F'?'her':'him'} do the job.`:pride>=60?`${tr.lastName} turns round and glares at you.`:`${tr.lastName} does not look pleased.`;}}
 return {id:`${b.id}:s${cx.used+1}`,shoutId:sh.id,label:sh.label,round:c.round,t:c.t,side:c.side,fighterId:f.id,trainerId:tr?.id,day:s.clock.day,quote:say,response,reply,coachLine,effect,coachDeltas,agrees,risky:!!sh.risky&&scale>0,odd:!!sh.odd,flags:{showboat:!!sh.showboat,bonus:!!sh.bonus,bluff:!!sh.bluff,ugly:!!sh.ugly}};}
// In the ring: a shout takes hold from the moment it is heard.
function RSShoutTick(e){const list=e.setup?.ringsideShouts;if(!list||!list.length||e.end)return;const done=e.rsDone??(e.rsDone={}),cl=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
 for(let i=0;i<list.length;i++){const sh=list[i],x=sh.side==='A'?e.A:e.B;
  if(!done[i]&&(e.round>sh.round||e.round===sh.round&&e.t>=sh.t)){const undo={};for(const k of ['pace','pressure','range','risk','bodyFocus']){const d=sh.plan?.[k];if(!d)continue;const was=x.plan[k];x.plan[k]=cl(was+cl(d,-30,30),0,100);undo[k]=x.plan[k]-was;}
   x.momentum=cl(x.momentum+cl(sh.momentum??0,-.1,.1),-1,1);if(sh.energy)x.energy=cl(x.energy+cl(sh.energy,0,5),0,100);
   if(sh.clinch)x.p={...x.p,style:{...x.p.style,clinching:cl((x.p.style?.clinching??30)+sh.clinch,0,100)}};if(sh.calm)x.d={...x.d,pressureLoad:(x.d.pressureLoad??0)*.5};
   done[i]={undo,round:e.round,style:sh.clinch?sh.clinch:0};}
  else if(done[i]&&!done[i].over&&sh.roundOnly&&e.round>done[i].round){for(const [k,d] of Object.entries(done[i].undo))x.plan[k]=cl(x.plan[k]-d,0,100);if(done[i].style)x.p={...x.p,style:{...x.p.style,clinching:cl((x.p.style?.clinching??30)-done[i].style,0,100)}};done[i].over=true;}}}
function RSShoutRecord(ctx,c){
 const s=ctx.state,b=s.tables.bouts[c.boutId],old=s.pendingTraces[b.id],cid=s.player.companyId,a=RSShoutMake(s,b,c,old);b.ringsideShouts??=[];
 const base=()=>structuredClone(old.ringsideSetup??g_(s,b.id)),setup=base();setup.ringsideAdvice=old.ringsideAdvice??[];setup.ringsideShouts=[...(old.ringsideShouts??[]),a.effect];
 let next=null;try{next=VF(setup);}catch(e){next=null;}
 const pre=t=>JSON.stringify([t.rounds.filter(r=>r.round<c.round),(t.rounds.find(r=>r.round===c.round)?.events??[]).filter(e=>e.t<=c.t)]);
 if(!next||pre(next)!==pre(old)){a.performanceApplied=false;next=old;}
 else{next.rounds=old.rounds.filter(r=>r.round<c.round).concat(next.rounds.filter(r=>r.round>=c.round));next.ringsideSetup=base();next.ringsideAdvice=old.ringsideAdvice??[];next.ringsideShouts=setup.ringsideShouts;next.ringsideVersion=1;next.ringsideRevision=(old.ringsideRevision??0)+1;a.performanceApplied=true;s.pendingTraces[b.id]=next;}
 // What followed, kept for the reckoning afterwards.
 const row=next.rounds.find(r=>r.round===c.round),after=(row?.events??[]).filter(e=>e.t>c.t),opp=c.side==='A'?'B':'A';
 a.after={downMe:after.some(e=>e.kind==='knockdown'&&e.detail?.down===c.side),hurtMe:after.some(e=>e.kind==='hurt'&&e.detail?.victim===c.side),downHim:after.some(e=>e.kind==='knockdown'&&e.detail?.down===opp),round:row?.unofficial?((row.unofficial.a-row.unofficial.b)*(c.side==='A'?1:-1)):0};
 b.ringsideShouts.push(a);
 const ev=ctx.emit('RingsideRemark',{actorIds:[cid],entityIds:[b.id,a.fighterId,...a.trainerId?[a.trainerId]:[]],payload:{boutId:b.id,round:c.round,quote:a.quote,target:'fighter',shout:a.shoutId},visibility:'private',visibleToCompanyIds:[cid]});
 if(a.response==='distracted'){try{ye(ctx,a.fighterId,cid,{trust:-1,resentment:1},ev.eventId);}catch(e){}}
 if(a.trainerId&&Object.keys(a.coachDeltas).length){try{ye(ctx,a.trainerId,cid,a.coachDeltas,ev.eventId);_e(ctx,{actorId:a.trainerId,subjectId:cid,sourceEventId:ev.eventId,category:(a.coachDeltas.trust??0)<0?'support_withheld':'support_given',interpretation:(a.coachDeltas.trust??0)<0?`In round ${c.round} the promoter stood up and shouted “${a.quote}” over my corner.`:`In round ${c.round} the promoter shouted for the fighter to listen to me.`,intensity:(a.coachDeltas.trust??0)<0?-10:6,decayRule:'normal'});}catch(e){}}
 ctx.created.shoutId=a.id;}
// After the fight they both remember whether you were right.
function RSShoutReckon(ctx,b){
 const s=ctx.state,cid=s.player.companyId,res=b.result;if(!res||b.shoutsSettled)return;b.shoutsSettled=true;
 for(const a of b.ringsideShouts??[]){const f=s.tables.fighters[a.fighterId],tr=a.trainerId?s.tables.people[a.trainerId]:null;if(!f)continue;const won=res.outcome===a.side,lost=(res.outcome==='A'||res.outcome==='B')&&!won,stop=/^(KO|TKO|RTD)/.test(String(res.method)),did=a.response==='heeded'||a.response==='half',pro=f.sex==='F'?{he:'she',him:'her',his:'her'}:{he:'he',him:'him',his:'his'},note=(d,t)=>{try{RLNote(ctx,f.id,d,t);}catch(e){}};
  if(did){
   if(won){note({trust:2,respect:1},`You shouted “${a.label}” in round ${a.round}. ${pro.he[0].toUpperCase()+pro.he.slice(1)} did it and won`);if(tr&&!a.agrees){try{ye(ctx,tr.id,cid,{respect:1,resentment:1});}catch(e){}}}
   else if(lost&&a.risky&&stop&&res.round<=a.round+1){note({trust:-4,resentment:3},`Did what you shouted in round ${a.round} and was stopped`);if(tr){try{ye(ctx,tr.id,cid,{trust:-3,resentment:2});_e(ctx,{actorId:tr.id,subjectId:cid,category:'support_withheld',interpretation:`The promoter shouted “${a.quote}” and ${f.lastName} was stopped doing it.`,intensity:-18,decayRule:'normal'});}catch(e){}}}
   else if(lost)note({trust:-1},`You shouted “${a.label}” in round ${a.round} and it did not save the fight`);
   if(a.flags?.bluff&&lost)note({trust:-2,resentment:1},'You told '+pro.him+' the other man had nothing left. He had plenty');
   if(a.flags?.showboat){const ok=!a.after?.downMe&&!a.after?.hurtMe;try{if(ok){FRPublicBump(f,3,1,2);FRPublicNote(s,f,true,`Showboated in round ${a.round} and the crowd loved it`);FRNote(s,f,-1,'Showboating: the trade was less impressed than the crowd');}else{FRPublicBump(f,1,-3,-1);FRPublicNote(s,f,false,`Showboated in round ${a.round} and got caught`);FRNote(s,f,-2.5,'Got caught showboating');note({trust:-2,resentment:2},'You told '+pro.him+' to put on a show and '+pro.he+' was made to look a fool');}}catch(e){}}
   if(a.flags?.ugly){try{FRPublicBump(f,0,-2,0);FRPublicNote(s,f,false,'Made it ugly: the crowd booed the holding');}catch(e){}}
   if(a.flags?.bonus){if(won&&stop){const purse=a.side==='A'?b.purseA:b.purseB,amt=Math.max(100,Math.round((purse?.amount??1000)*.1/50)*50);try{qn(s,{kind:'signing_bonus',from:{kind:'company',id:cid},to:{kind:'fighter',id:f.id},amount:{amount:amt,currency:purse?.currency??s.reportingCurrency},dueDay:s.clock.day+14,description:`Stoppage bonus promised at ringside to ${oe(s,f.id)}`});}catch(e){}note({trust:3},'You promised a bonus for the stoppage, and it is owed');a.bonusOwed=amt;}else if(won)note({trust:0},'Won, but not by the stoppage you put a bonus on');}
  }else if(a.response==='distracted'&&lost)note({trust:-2,resentment:1},`You shouted in round ${a.round} and it cost ${pro.him} ${pro.his} concentration`);
 }}
function RSDaily(ctx){const s=ctx.state;if(!s.player.companyId)return;for(const b of KORecentBouts(s)){if(b.ringsideShouts?.length&&b.result&&!b.shoutsSettled&&['completed','no_contest'].includes(b.status)){try{RSShoutReckon(ctx,b);}catch(e){b.shoutsSettled=true;}}}}
function RSRegister(){ke('RingsideShout',{validate:RSShoutErrors,apply:RSShoutRecord});}
let RSSeek=null;
function RSSeekApply(playback,boutId){if(!playback||!RSSeek||RSSeek.boutId!==boutId)return;try{const lines=playback.visibleLines(RSSeek.round),n=lines.filter(x=>x.t<=RSSeek.t).length;playback.cursor.value={round:RSSeek.round,line:n};}catch(e){}RSSeek=null;}
function RSShoutBar({info,trace,live,started,finished,playback,blocked}){const s=Se(),store=Te(),[open,setOpen]=z(false),[said,setSaid]=z(null),[busy,setBusy]=z(false);if(!s||!live||!trace||finished)return null;
 const b=s.tables.bouts[info.id]??info.bout,side=RSOwn(s,b.fighterAId)?'A':RSOwn(s,b.fighterBId)?'B':null;if(!side)return null;const f=s.tables.fighters[side==='A'?b.fighterAId:b.fighterBId],used=RSShoutUsed(b),left=2-used;
 const cur=playback.cursor.value,doneRounds=playback.completedRounds(),inRound=cur.round>doneRounds,time=inRound?playback.currentTime():{round:doneRounds+1,t:0},can=started&&left>0&&time.round<=trace.rounds.length&&!playback.breakRound?.value;
 const shout=async id=>{setBusy(true);RSSeek=inRound?{boutId:info.id,round:time.round,t:time.t}:null;try{const r=await store.execute({type:'RingsideShout',boutId:info.id,side,shoutId:id,round:time.round,t:time.t},{silent:true});if(r.ok){const m=store.state.tables.bouts[info.id].ringsideShouts.at(-1);if(!m.performanceApplied)RSSeek=null;setSaid(m);setOpen(false);}else{RSSeek=null;store.toast('warning',r.errors?.[0]?.message??'You cannot shout now.');}}finally{setBusy(false);}};
 if(said)return l('div',{class:'fn-feedback rs-shouted','data-testid':'shout-feedback',role:'status',children:[l('span',{class:'fn-kicker',children:'YOU SHOUT'}),l('blockquote',{children:said.quote}),l('p',{children:[said.reply,said.coachLine?' '+said.coachLine:'']}),l('button',{class:'btn btn-primary','data-testid':'shout-resume',onClick:()=>{setSaid(null);playback.play();},children:'Back to the fight →'})]});
 if(!open)return l('div',{class:'rs-shoutbar',children:[l('button',{class:'btn btn-sm rs-shout-btn',disabled:!can||blocked||busy,'data-testid':'shout-open',onClick:()=>{playback.pause();setOpen(true);},children:left>0?`Shout to ${f.lastName} (${left} left)`:'You have shouted enough tonight'}),l('small',{class:'muted',children:left>0?'Once or twice a fight. He may not hear you, and his trainer may not thank you.':''})]});
 const o=RSShoutOptions(s,b,trace,side,time.round,time.t);
 return l('div',{class:'fn-feedback rs-shouts','data-testid':'shout-panel',children:[l('span',{class:'fn-kicker',children:`SHOUT TO ${f.lastName.toUpperCase()} · ROUND ${time.round} · ${left} LEFT`}),o.c.lastInstruction&&l('p',{class:'small muted',children:`His corner’s last word was to ${o.c.lastInstruction.replace(/_/g,' ')}.`}),
  l('div',{class:'rs-shout-grid',children:o.list.map(x=>l('button',{class:'rs-shout'+(x.odd?' odd':''),disabled:busy||blocked,'data-testid':'shout-option','data-shout':x.id,title:x.say,onClick:()=>shout(x.id),children:[l('strong',{children:x.label}),l('small',{children:x.odd?'a gamble':x.agrees?'what the corner wants':''})]},x.id))}),
  l('button',{class:'btn btn-sm btn-ghost','data-testid':'shout-cancel',disabled:busy,onClick:()=>{setOpen(false);playback.play();},children:'Say nothing'})]});}
