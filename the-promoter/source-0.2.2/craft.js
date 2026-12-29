// ---- how a fighter boxes: changing it, how it ages, one special punch, and where it was learned ----
const SGStyles={
 pressure:{label:'Pressure fighter',verb:'walk opponents down',to:{pressure:74,preferredRange:38,pace:66,tradeWillingness:64},keys:['ringCutting','workRate','combinations','bodyPunching','endurance'],method:['pressure','inside']},
 counter:{label:'Counter-puncher',verb:'sit back and make them pay',to:{pressure:30,preferredRange:58,pace:40,tradeWillingness:36},keys:['timing','anticipation','slipping','accuracy','defensiveReactions'],method:['counter']},
 mover:{label:'Boxer who moves',verb:'box and move behind the jab',to:{pressure:36,preferredRange:75,pace:54,tradeWillingness:30},keys:['footwork','jab','distanceManagement','exits','pivoting'],method:['boxing']},
 inside:{label:'Inside fighter',verb:'live on the opponent’s chest',to:{pressure:62,preferredRange:25,pace:58,tradeWillingness:60},keys:['insidePositioning','uppercut','hook','guard','bodyPunching'],method:['inside','pressure']}};
const SGDip=['timing','punchSelection','positionRecovery','composure','tacticalDiscipline','distanceManagement'];
const SGPunch={jab:'jab',straight:'straight',hook:'hook',uppercut:'uppercut',bodyPunching:'body shot'};
function SGClamp(v,lo,hi){return Math.max(lo,Math.min(hi,v));}
function SGCap(t){return t[0].toUpperCase()+t.slice(1);}
function SGPunchName(f,k){return k==='straight'?(f.stance==='southpaw'?'left hand':'right hand'):k==='hook'?(f.stance==='southpaw'?'right hook':'left hook'):SGPunch[k];}
function SGMean(f,keys){return keys.reduce((a,k)=>a+(f.attributes[k]??50),0)/keys.length;}
function SGRoom(f){const n=Re(f)/Math.max(1,f.potential.ceiling);return n<=.85?1:n<=1?1-(n-.85)/.15*.75:.15;}
function SGDist(f,t){const k=SGStyles[t].to;return Object.keys(k).reduce((a,x)=>a+Math.abs((f.style[x]??50)-k[x]),0)/Object.keys(k).length;}
function SGTrainer(s,f){return f.trainerId?s.tables.people[f.trainerId]??null:null;}
// One change to an ability, also counted in the year's record on the profile.
function SGAdd(f,k,d,groups){const v=SGClamp(Math.round((f.attributes[k]+d)*10)/10,1,99),real=v-f.attributes[k];f.attributes[k]=v;if(groups)for(const g of Object.keys(Qi))if(Qi[g].includes(k)&&groups[g]!==undefined)groups[g]+=real/Qi[g].length;return real;}
// ---- changing style ----
// How likely it is to take. The teacher, the pupil, the size of the change, his age, and whether he has the tools.
function SGFit(s,f,t){const tr=SGTrainer(s,f)?.trainer;if(!tr)return .05;const S=SGStyles[t],age=Bt(f.dob,s.clock.day);
 return SGClamp(.42+(f.hidden.learning-50)/100*.5+(tr.teaching-50)/100*.5+(S.method.includes(tr.preferredMethod)?.15:tr.preferredMethod==='balanced'?0:-.08)+SGClamp((SGMean(f,S.keys)-Re(f))/40,-.2,.2)-(SGDist(f,t)-20)/100*.6-Math.max(0,age-26)*.03,.05,.95);}
function SGFitSaid(s,f,t){const tr=SGTrainer(s,f)?.trainer,err=(PDHash(`${f.trainerId}:${f.id}:${t}:fit`)-.5)*SGClamp((85-(tr?.teaching??40))/100,0,.5);const v=SGFit(s,f,t)+err,p=BZPro(f);return v>=.7?`It is in ${p.him} already.`:v>=.5?`I think ${p.he} can do it.`:v>=.32?'It would be a stretch.':`I would not. It is not ${p.him}.`;}
function SGMonths(s,f,t){const tr=SGTrainer(s,f)?.trainer;return Math.round(SGClamp(7+SGDist(f,t)/8-((tr?.teaching??50)-50)/25,7,14));}
function SGWilling(s,f,t){const g=k=>f.personality?.[k]??50,age=Bt(f.dob,s.clock.day),r=f.record,tr=SGTrainer(s,f)?.trainer;let trust=50;try{trust=gi(s,f.id,s.player.companyId)?.trust??50;}catch(e){}
 const last=Gs(s,f,12)[0],lost=!!last&&(()=>{try{const side=So(last.bout,f.id);return side&&last.bout.result&&pi(last.bout.result,side)==='loss';}catch(e){return false;}})();
 return 40+g('discipline')*.2+trust*.3-g('autonomyDesire')*.3-Math.max(0,age-28)*3-(r.losses===0&&r.wins>=10?15:0)+(lost?15:0)+(tr&&SGStyles[t].method.includes(tr.preferredMethod)?8:0)+(PDHash(`${f.id}:restyle:${t}:${f.styleAsked?.count??0}`)-.5)*24;}
function SGOwnErrors(s,f){if(!f||!FMXIsOwn(s,f)||f.status==='retired')return [SFError('Choose a fighter in your stable.')];if(!SGTrainer(s,f)?.trainer)return [SFError(`${f.lastName} has no trainer to teach it.`)];if(f.restyle)return [SFError(`${f.lastName} is already changing how ${BZPro(f).he} boxes. One thing at a time.`)];return [];}
function SGStyleErrors(s,c){const f=s.tables.fighters[c.fighterId],e=SGOwnErrors(s,f);if(e.length)return e;if(!SGStyles[c.style])return [SFError('Choose a style.')];if(f.punchWork)return [SFError(`${f.lastName} is working on one punch. Finish or stop that first.`)];if(SGDist(f,c.style)<9)return [SFError(`That is how ${f.lastName} boxes now.`)];
 if(f.styleAsked&&s.clock.day-f.styleAsked.day<180)return [SFError(`You raised this on ${Q(f.styleAsked.day,'short')}. Leave it until ${Q(f.styleAsked.day+180,'short')}.`)];
 const nb=SMNextBout(s,f.id);if(nb&&nb.event.day-s.clock.day<42)return [SFError('Not this close to a fight. Raise it afterwards.')];return td(s);}
function SGHeal(f,share){const r=f.restyle;if(!r)return;const left=(r.dipped??0)*share;if(left>0)f.styleHeal={per:Math.round(left/3*100)/100,left:3};}
function SGStop(f){const r=f.restyle;for(const k of Object.keys(r.from))f.style[k]=Math.round(r.from[k]+(f.style[k]-r.from[k])*.3);SGHeal(f,1);f.restyle=undefined;}
function SGStep(ctx,f,groups){const s=ctx.state,r=f.restyle,S=SGStyles[r.to],p=BZPro(f),own=FMXIsOwn(s,f),name=`${f.firstName} ${f.lastName}`;r.n++;
 if(!SGTrainer(s,f)?.trainer){SGStop(f);if(own)ut(s,{category:'fighter',priority:'normal',title:`${name} has gone back to the old way`,body:[`With no trainer to teach it, the change has stopped. ${p.He} will need a few months to feel right again.`],refs:{fighterId:f.id},actions:[]});return;}
 const move=Math.min(1,r.n/Math.max(1,r.half))*.8;for(const k of Object.keys(r.from))f.style[k]=Math.round(r.from[k]+(S.to[k]-r.from[k])*move);
 if(r.n<=3){for(const k of SGDip)SGAdd(f,k,-2,groups);r.dipped=(r.dipped??0)+2;}
 if(r.n===r.half){let c=SGFit(s,{...f,style:{...f.style,...r.from}},r.to);if(f.record.losses>r.losses)c-=.12;if(f.trainerId!==r.trainerId)c-=.15;const rng=nt(s.meta.seed,`restyle:${f.id}:${r.day}`);
  if(!rng.chance(SGClamp(c,.05,.95))){SGStop(f);f.styleTried={...(f.styleTried??{}),[r.to]:s.clock.day};if(own)ut(s,{category:'fighter',priority:'normal',title:`The change is not taking with ${f.lastName}`,body:[`${fn(s,f.trainerId)} has called it off. “I have shown ${p.him} every way I know. Under pressure ${p.he} goes back to what ${p.he} was. Better we stop now.”`,`It will take about three months for ${p.him} to feel right again. ${p.He} keeps a little of what ${p.he} learned.`],refs:{fighterId:f.id},actions:[]});return;}
  r.took=true;if(own)ut(s,{category:'fighter',priority:'normal',title:`It is starting to click for ${f.lastName}`,body:[`${fn(s,f.trainerId)}: “The last few weeks ${p.he} has stopped thinking about it. Give me a few more months and nobody will remember ${p.he} boxed any other way.”`],refs:{fighterId:f.id},actions:[]});}
 if(r.took&&r.n>r.half){const rest=Math.max(1,r.months-r.half),back=r.dipped/rest,gain=5/rest*SGRoom(f);for(const k of SGDip)SGAdd(f,k,back,groups);for(const k of S.keys)SGAdd(f,k,gain,groups);}
 if(r.n>=r.months){f.restyle=undefined;f.styleDone={to:r.to,day:s.clock.day};if(own){ut(s,{category:'fighter',priority:'normal',title:`${name} is a different fighter now`,body:[`${p.He} can ${S.verb} without being told. It cost ${p.him} some bad months, and ${p.he} is better for it.`],refs:{fighterId:f.id},actions:[]});RLNote(ctx,f.id,{trust:3,respect:4},'You backed the change of style and it worked');}}}
// ---- one special punch ----
// Yours can be made in the gym. Plenty of fighters around the world simply have one.
function SGSig(f){if(f.sig)return f.sig;const ks=Object.keys(SGPunch);let top=ks[0];for(const k of ks)if(f.attributes[k]>f.attributes[top])top=k;const v=f.attributes[top];if(v<66)return null;return v-SGMean(f,ks.filter(k=>k!==top))>=13?{punch:top,natural:true}:null;}
function SGKnown(f){const g=SGSig(f);if(!g)return 0;const n=f.record.wins+f.record.losses+f.record.draws;return SGClamp((g.natural?n-6:n-(g.bouts??n))/6,0,1);}
function SGWatch(s,o){const t=SGTrainer(s,o)?.trainer;return SGClamp(((o.attributes.readingOpponents??50)*.5+(t?.tactical??35)*.5-42)/9,0,4);}
// On the night: the punch lands harder and cleaner than the numbers say, until people start preparing for it.
function SGNight(s,f,bout){const a={...f.attributes};try{const g=SGSig(f);if(!g||!bout)return a;const o=s.tables.fighters[bout.fighterAId===f.id?bout.fighterBId:bout.fighterAId];if(!o)return a;const w=SGWatch(s,o)*SGKnown(f);a[g.punch]=SGClamp(a[g.punch]+5-w*1.6,1,99);if(w>2)for(const k of Object.keys(SGPunch))if(k!==g.punch)a[k]=SGClamp(a[k]+1.5,1,99);}catch(e){}return a;}
function SGPunchErrors(s,c){const f=s.tables.fighters[c.fighterId],e=SGOwnErrors(s,f);if(e.length)return e;if(!SGPunch[c.punch])return [SFError('Choose a punch.')];if(f.sig)return [SFError(`${f.lastName} already has ${BZPro(f).his} punch.`)];if(f.punchWork)return [SFError(`${f.lastName} is already working on one.`)];return td(s);}
function SGPunchStep(ctx,f,groups){const s=ctx.state,w=f.punchWork,t=SGTrainer(s,f)?.trainer,p=BZPro(f);if(!t)return;w.n++;const others=Object.keys(SGPunch).filter(k=>k!==w.punch),v=f.attributes[w.punch],room=SGClamp((f.potential.ceiling+14-v)/20,0,1);
 SGAdd(f,w.punch,.75*(.6+t.technical/100*.6)*(.5+f.hidden.learning/100)*room,groups);for(const k of others)SGAdd(f,k,-.15,groups);
 const now=f.attributes[w.punch],name=SGPunchName(f,w.punch);
 if(w.n>=6&&now>=62&&now-SGMean(f,others)>=11){f.sig={punch:w.punch,day:s.clock.day,bouts:f.record.wins+f.record.losses+f.record.draws};f.punchWork=undefined;ut(s,{category:'fighter',priority:'normal',title:`${f.lastName} has a punch of ${p.his} own`,body:[`${fn(s,f.trainerId)}: “Nobody in this gym wants to hold the pads for that ${name} any more.”`,'It will catch people cold for a while. Once it has won a few fights, good corners will prepare for it.'],refs:{fighterId:f.id},actions:[]});return;}
 if(w.n>=18){f.punchWork=undefined;ut(s,{category:'fighter',priority:'normal',title:`${f.lastName}’s ${name} is as good as it will get`,body:[`${fn(s,f.trainerId)}: “It is a better punch than it was. It is not going to be the one people talk about.”`],refs:{fighterId:f.id},actions:[]});}}
// ---- how a style ages ----
function SGKind(f){const a=f.attributes,st=f.style??{},tech=SGMean(f,['jab','straight','hook','combinations','accuracy','punchSelection']);if(a.power>=68&&a.power-tech>=10)return 'puncher';if(st.pressure>=62)return 'pressure';if(st.preferredRange>=60&&st.tradeWillingness<=45)return 'mover';if(st.pressure<=40)return 'counter';return 'allround';}
const SGYears={pressure:{physical:-1,defence:-1},mover:{movement:-2,technical:1},counter:{technical:2,defence:1,tactical:1},puncher:{movement:-1},allround:{}};
function SGAge(f,group){return SGYears[SGKind(f)][group]??0;}
function SGFade(k){return k==='power'?.55:1;}
function SGWear(f){return {pressure:1.15,puncher:1.05,mover:.92,counter:.88,allround:1}[SGKind(f)];}
function SGAgeText(f,age){const p=BZPro(f),old=age>=31;return {pressure:old?`The way ${p.he} fights takes years off ${p.him}. The engine goes first, and it goes quickly.`:`Coming forward for a living wears a body out. ${p.He} will have fewer years at the top than a boxer would.`,
 mover:old?`Everything ${p.he} does starts with ${p.his} legs. When they slow, ${p.he} will have to stand and fight more.`:`${p.His} legs are the whole thing. They will be the first to go, so plan for the early thirties.`,
 counter:`This kind lasts. Timing and judgement hold up long after speed has gone, and ${p.he} does not take much punishment.`,
 puncher:`The punch is the last thing to go. The feet slow down first, so getting to people becomes the problem.`,allround:'Nothing about the way '+p.he+' boxes should shorten or stretch a normal career.'}[SGKind(f)];}
// ---- where it was learned ----
// A light touch: a gym leans towards what its country does well, about one part in eight on a few skills.
const SGLatin=['bodyPunching','hook','combinations'],SGEast=['straight','punchSelection','ringCutting'],SGIsles=['jab','guard','tacticalDiscipline'],SGAsia=['workRate','combinations','speed'];
const SGSchools={c_mx:[SGLatin,'more work to the body'],c_pr:[SGLatin,'more work to the body'],c_ar:[SGLatin,'more work to the body'],c_cu:[['footwork','distanceManagement','timing'],'better feet and better distance'],c_us:[['slipping','defensiveReactions','punchSelection'],'harder to hit clean'],c_gb:[SGIsles,'a tidier jab and guard'],c_ie:[SGIsles,'a tidier jab and guard'],
 c_ua:[SGEast,'straighter punches'],c_ru:[SGEast,'straighter punches'],c_kz:[SGEast,'straighter punches'],c_uz:[SGEast,'straighter punches'],c_ge:[SGEast,'straighter punches'],c_pl:[SGEast,'straighter punches'],c_jp:[SGAsia,'a higher work rate'],c_ph:[SGAsia,'a higher work rate'],c_th:[SGAsia,'a higher work rate'],c_kr:[SGAsia,'a higher work rate']};
function SGWhere(s,f){const g=f.gymId?s.tables.gyms[f.gymId]:null;return g?s.tables.cities[g.cityId]?.countryId:undefined;}
// A town with a way of its own teaches that instead of the national habit, to the same strength.
const SGTowns={ct_brighton:[['timing','composure','strength'],'better timing, a cool head and real strength']};
function SGTown(s,f){const g=f.gymId?s.tables.gyms[f.gymId]:null;return g?SGTowns[g.cityId]:undefined;}
function SGSchool(s,f,k){return (SGTown(s,f)??SGSchools[SGWhere(s,f)])?.[0].includes(k)?1.12:1;}
// ---- once a month, for everybody ----
function SGMonth(ctx,f,groups){const s=ctx.state;if(FMXIsOwn(s,f)){const c=SGWhere(s,f);if(f.school?.c!==c)f.school=c?{c,since:s.clock.day}:undefined;}
 if(f.styleHeal){for(const k of SGDip)SGAdd(f,k,f.styleHeal.per,groups);if(--f.styleHeal.left<=0)f.styleHeal=undefined;}
 if(f.restyle)SGStep(ctx,f,groups);else if(f.punchWork)SGPunchStep(ctx,f,groups);}
function SGRegister(){
 ke('ChangeStyle',{validate:SGStyleErrors,apply(ctx,c){const s=ctx.state,f=s.tables.fighters[c.fighterId],p=BZPro(f),S=SGStyles[c.style],w=SGWilling(s,f,c.style);f.styleAsked={day:s.clock.day,count:(f.styleAsked?.count??0)+1,to:c.style,said:w>=45?'yes':'no'};
  if(w<45){const r=f.record,why=r.losses===0&&r.wins>=10?`“I have won ${r.wins} fights doing it my way. Why would I change?”`:Bt(f.dob,s.clock.day)>=31?'“I am too old to learn to box again. This is who I am.”':'“That is not me. I would be thinking in there instead of fighting.”';f.styleAsked.line=why;RLNote(ctx,f.id,{trust:-2,resentment:3},'You asked for a change of style and got a no');ctx.note(`${f.lastName} said no.`);return;}
  const months=SGMonths(s,f,c.style),from={};for(const k of Object.keys(S.to))from[k]=f.style[k]??50;f.restyle={to:c.style,from,day:s.clock.day,n:0,months,half:Math.ceil(months*.55),trainerId:f.trainerId,losses:f.record.losses,dipped:0};ctx.note(`${f.lastName} will try it. Expect ${p.him} to look worse before ${p.he} looks better.`);}});
 ke('StopStyleChange',{validate(s,c){const f=s.tables.fighters[c.fighterId];return !f||!FMXIsOwn(s,f)||!f.restyle?[SFError('There is no change of style to stop.')]:[];},apply(ctx,c){const f=ctx.state.tables.fighters[c.fighterId];SGStop(f);ctx.note(`${f.lastName} goes back to the old way. It will take about three months to feel right again.`);}});
 ke('WorkPunch',{validate(s,c){if(c.punch)return SGPunchErrors(s,c);const f=s.tables.fighters[c.fighterId];return !f||!FMXIsOwn(s,f)||!f.punchWork?[SFError('There is no extra work to stop.')]:[];},apply(ctx,c){const s=ctx.state,f=s.tables.fighters[c.fighterId];if(!c.punch){f.punchWork=undefined;ctx.note('Back to normal training.');return;}f.punchWork={punch:c.punch,day:s.clock.day,n:0};ctx.note(`Extra rounds on the ${SGPunchName(f,c.punch)} every week. The other punches will slip a little.`);}});}
function SGCard({fighterId}){const s=Se(),st=Te(),[open,setOpen]=z(null);const f=s?.tables.fighters[fighterId];mi(()=>setOpen(null),[fighterId]);if(!s||!f||f.status==='retired'||!FMXIsOwn(s,f))return null;
 const p=BZPro(f),busy=!!st.busy.value,tr=SGTrainer(s,f),age=Bt(f.dob,s.clock.day),g=SGSig(f),r=f.restyle,w=f.punchWork,asked=f.styleAsked,run=async c=>{const x=await st.execute(c);if(x.ok)setOpen(null);},tname=tr?.trainer?fn(s,tr.id):null;
 const sc=SGSchools[f.school?.c],away=sc&&!(f.nationalityCountryIds??[]).includes(f.school.c)&&s.clock.day-f.school.since>=180;
 const errs=t=>SGStyleErrors(s,{fighterId,style:t}),general=SGStyleErrors(s,{fighterId,style:Object.keys(SGStyles).find(t=>SGDist(f,t)>=9)??'pressure'})[0]?.message;
 return l('section',{class:'card sg-card','data-testid':'sg-card',children:[l('span',{class:'ci-kicker',children:'HOW '+p.he.toUpperCase()+' BOXES'}),l(STLine,{fighterId}),l('p',{class:'small','data-testid':'sg-age',children:SGAgeText(f,age)}),
  g?l('p',{'data-testid':'sg-sig',children:[l('strong',{children:`The ${SGPunchName(f,g.punch)}. `}),SGKnown(f)>=.6?'Everybody knows about it, and good corners prepare for it. That can leave room for the other hand.':`${p.His} best weapon, and not many people have worked it out yet.`]}):null,
  SGTown(s,f)?l('p',{class:'small muted','data-testid':'sg-town',children:`${p.He} trains in ${s.tables.cities[s.tables.gyms[f.gymId].cityId].name}. The gyms there teach ${SGTown(s,f)[1]}.`}):away?l('p',{class:'small muted','data-testid':'sg-school',children:`Some of the gyms in ${ADName(s,f.school.c)} has rubbed off on ${p.him}: ${sc[1]}.`}):null,
  r?l('div',{class:'sg-work','data-testid':'sg-changing',children:[l('p',{children:[l('strong',{children:`Learning to ${SGStyles[r.to].verb}. `}),r.took?`It has clicked. About ${Math.max(1,r.months-r.n)} more months.`:r.n===0?`Just started. Allow ${r.months} months.`:`Month ${r.n} of about ${r.months}. ${p.He} looks awkward, and will for a while yet.`]}),l('button',{class:'btn btn-sm',disabled:busy,'data-testid':'sg-stop',onClick:()=>run({type:'StopStyleChange',fighterId}),children:'Call it off'})]}):
  w?l('div',{class:'sg-work','data-testid':'sg-punching',children:[l('p',{children:[l('strong',{children:`Extra work on the ${SGPunchName(f,w.punch)}. `}),w.n?`${w.n} month${w.n===1?'':'s'} in.`:'Just started. It takes at least six months.']}),l('button',{class:'btn btn-sm',disabled:busy,'data-testid':'sg-punch-stop',onClick:()=>run({type:'WorkPunch',fighterId}),children:'Stop the extra work'})]}):
  l(V,{children:[asked?.said==='no'&&s.clock.day-asked.day<180?l('p',{class:'small','data-testid':'sg-no',children:`You asked ${p.him} to change on ${Q(asked.day,'short')}. ${asked.line}`}):null,
   l('div',{class:'btn-row',children:[l('button',{class:'btn btn-sm',disabled:busy||!!general,title:general,'data-testid':'sg-open-style',onClick:()=>setOpen(open==='style'?null:'style'),children:'Change how '+p.he+' boxes…'}),!f.sig&&l('button',{class:'btn btn-sm',disabled:busy||!tname,'data-testid':'sg-open-punch',onClick:()=>setOpen(open==='punch'?null:'punch'),children:'Work on one punch…'})]}),
   general&&!(asked?.said==='no'&&s.clock.day-asked.day<180)?l('p',{class:'small muted',children:general}):null,
   open==='style'?l('div',{class:'sg-list',children:[l('p',{class:'small muted',children:`${p.He} will get worse for several months before ${p.he} gets better, and it does not always take. ${p.He} may say no.`}),...Object.keys(SGStyles).filter(t=>!errs(t).length).map(t=>l('button',{class:'sg-opt',disabled:busy,'data-testid':'sg-style-'+t,onClick:()=>run({type:'ChangeStyle',fighterId,style:t}),children:[l('strong',{children:SGStyles[t].label}),l('span',{children:`${tname}: “${SGFitSaid(s,f,t)}” About ${SGMonths(s,f,t)} months.`})]},t))]}):null,
   open==='punch'?l('div',{class:'sg-list',children:[l('p',{class:'small muted',children:'Extra rounds on one punch every week. The others slip a little. It takes six months or more, and it needs something there to start with.'}),...Object.keys(SGPunch).map(k=>l('button',{class:'sg-opt',disabled:busy,'data-testid':'sg-punch-'+k,onClick:()=>run({type:'WorkPunch',fighterId,punch:k}),children:[l('strong',{children:SGCap(SGPunchName(f,k))}),l('span',{children:`${Mt(f.attributes[k])} out of 20 now.`})]},k))]}):null]})]});}
// ---- leave it once and it stays left ----
function CMKind(text){return /sparring shortage/i.test(text)?'sparring_shortage':/weight is proving/i.test(text)?'weight_trouble':/attention/i.test(text)?'attention':/^injury/i.test(text)?'injury':text;}
function CMKey(i){const k=CMKind(i.text);return k==='injury'?`injury:${i.day}`:k==='attention'?k:k+(i.severity>=3?':bad':'');}
function CMIsLeft(c,key){return !!c.left?.[key];}
function CMConcernKey(r,c){return r.key==='relationship'?(String(r.grievanceKey).startsWith('capacity:')?'attention':'grievance:'+r.grievanceKey):r.key==='issue'?r.issueKey:r.key;}
function CMLeave(s,c){c.left=c.left??{};for(const r of SFCampConcerns(s,c,true))c.left[CMConcernKey(r,c)]=s.clock.day;}
// The same small problem is reported once a camp, not every week it carries on.
function CMTell(c,kind,severity,day){const key=kind==='injury'?'injury:'+day:kind+(severity>=3?':bad':'');if(CMIsLeft(c,key)||c.told?.[key]!==undefined)return false;(c.told??(c.told={}))[key]=day;return true;}
const CMRank={critical:3,high:2,normal:1,low:0};
// Letters and reminders you have left stay left, unless they get more serious or time is about to run out.
function CMQuiet(prior,row,stage,day){if(prior&&row.key.startsWith('camp:')&&row.lane==='staff')return true;if(!prior?.title||!/^(fighter-message|inbox|event-message|title|promise):/.test(row.key))return false;if(prior.title!==row.title||day-prior.day>=90)return false;if((CMRank[row.priority]??1)>(CMRank[prior.priority]??1))return false;return !(stage==='due'&&prior.stage!=='due');}
