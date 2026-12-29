// ---- the fight record: who, how good they were, what their record was that night, and what was at stake ----
// What cannot be worked out later is kept on the bout itself, so it goes into the archive with it and costs almost nothing.
// Fights from before a career began: real fighters show the dated results on file. Game-made fighters get a past that
// adds up to the record they started with, worked out from their id, so it is the same every time it is looked at.
const FLWords={W:'Won',L:'Lost',D:'Drew',N:'No contest'};
function FLRes(b,id){const o=b.result?.outcome;return o==='draw'?'D':o==='no_contest'||b.status==='no_contest'?'N':o===(b.fighterAId===id?'A':'B')?'W':'L';}
function FLShow(r){return `${r.wins}-${r.losses}${r.draws?'-'+r.draws:''}`;}
// Somebody's record walking to the ring for this fight.
function FLBefore(s,f,b,day){const r={wins:f.record.wins,losses:f.record.losses,draws:f.record.draws};for(const id of f.record.boutIds??[]){const x=s.tables.bouts[id];if(!x?.result||!['completed','no_contest'].includes(x.status))continue;if(x.id!==b.id&&LGBoutDay(s,x)<=day)continue;const k={W:'wins',L:'losses',D:'draws'}[FLRes(x,f.id)];if(k)r[k]=Math.max(0,r[k]-1);}return FLShow(r);}
function FLTitles(s,b){return (b.titleIds??[]).map(id=>s.tables.titles[id]).filter(Boolean).map(t=>{const at=(t.lineage??[]).findIndex(x=>x.boutId===b.id&&x.kind!=='amended');let h;
 if(at>=0){const p=t.lineage[at-1];h=p&&['won','defended','unified','elevated'].includes(p.kind)?p.fighterId:undefined;return {n:t.name,lv:t.level,k:t.lineage[at].kind,f:t.lineage[at].fighterId,h};}
 return {n:t.name,lv:t.level,h:t.holderFighterId};});}
function FLNote(s,b){const day=LGBoutDay(s,b),side=id=>{const f=s.tables.fighters[id];return f?{r:FLBefore(s,f,b,day),s:CQStars(s,id)}:null;};const x={a:side(b.fighterAId),b:side(b.fighterBId)},t=FLTitles(s,b);if(t.length)x.t=t;if(s.clock.day-day>10)x.late=1;return x;}
function FLDaily(ctx){const s=ctx.state;if(!s.player.companyId)return;
 for(const b of Object.values(s.tables.bouts))if(!b.fl&&b.result&&(b.status==='completed'||b.status==='no_contest')&&b.fighterAId&&b.fighterBId)b.fl=FLNote(s,b);
 for(const f of Object.values(s.tables.fighters))if(!f.pre&&f.record.preStartSummary&&!f.realKey)f.pre=FLPre(s,f);}
// The day of the last fight before the career, and the level then. Kept once, so the past never moves.
function FLPre(s,f){if(f.pre)return f.pre;const first=(f.record.boutIds??[]).map(id=>s.tables.bouts[id]).filter(b=>b?.result).map(b=>LGBoutDay(s,b)).sort((a,b)=>a-b)[0],last=f.condition?.lastBoutDay,end=first!==undefined?Math.min(first-60,s.clock.day-60):last??f.debutDay??s.clock.day-60;return [end,Math.max(.5,Math.round(GRTrade(s,f.id)/20*2)/2)];}
const FLCache=new Map();
function FLPast(s,f){const pre=f.record.preStartSummary;if(!pre)return [];const total=(pre.wins??0)+(pre.losses??0)+(pre.draws??0)+(pre.noContests??0);if(!total)return [];
 const key=`${s.meta.seed}|${f.id}|${total}|${FLPre(s,f)}`;let rows=FLCache.get(key);if(!rows){rows=f.archiveBoxer?FLFiled(f,total):f.realKey?[]:FLMade(s,f,pre,total);if(FLCache.size>4000)FLCache.clear();FLCache.set(key,rows);}return rows;}
function FLFiled(f,total){const x=RRByKey.get(f.archiveBoxer),out=[];if(!x)return out;let p=[0,0,0,0,0,0,0];for(const r of x.bouts){if(r[1]+r[2]+r[3]+r[4]>total)break;const step=r[1]+r[2]+r[3]+r[4]-p[1]-p[2]-p[3]-p[4],same=[1,2,3,4].filter(k=>r[k]>p[k]).length===1;if(!step||!same){p=r;continue;}const res=r[1]>p[1]?'W':r[2]>p[2]?'L':r[3]>p[3]?'D':'N';out.push({d:r[0],r:res,how:res==='W'?(r[5]>p[5]?'Stoppage':'Points'):res==='L'?(r[6]>p[6]?'Stopped':'Points'):'',t:r[7]?['World title fight']:[],past:true,filed:true});p=r;}return out;}
function FLName(rnd,cid,sex){const c=oa.find(x=>x.id===cid)??oa[0],banks=(c.nameBanks??[]).filter(x=>wg[x.bank]);let at=rnd()*banks.reduce((a,x)=>a+x.weight,0),bank=banks[0]?.bank??'british_irish';for(const x of banks){at-=x.weight;if(at<=0){bank=x.bank;break;}}const w=wg[bank],g=sex==='F'?w.given_f:w.given_m;return `${g[Math.floor(rnd()*g.length)]} ${w.family[Math.floor(rnd()*w.family.length)]}`;}
function FLMade(s,f,pre,N){const rnd=LGRand(f.id+':past:'+s.meta.seed);for(let i=0;i<4;i++)rnd();
 const [end,S]=FLPre(s,f),began=f.debutDay!==undefined&&f.debutDay<=end&&(N===1||end-f.debutDay>=N*18)?f.debutDay:end-(N-1)*75,rows=[],home=f.nationalityCountryIds?.[0],town=s.tables.cities[f.hometownCityId],base=town?.countryId??home,cities=Object.values(s.tables.cities).filter(c=>c.countryId===base);
 for(let i=0;i<N;i++){const gap=N>1?(end-began)/(N-1):0;rows.push({d:i===N-1?end:Math.round(began+gap*i+(i?(rnd()-.5)*gap*.6:0)),r:'W',past:true,t:[]});}
 // A belt held on the first day was won in one of these fights, and nothing since then was lost.
 const belts=Object.values(s.tables.titles).flatMap(t=>(t.lineage??[]).slice(0,1).filter(x=>x.kind==='won'&&!x.boutId&&x.fighterId===f.id).map(x=>({t,day:x.day})));let kept=N;
 if(pre.wins)for(const b of belts){let at=N-1;while(at>0&&rows[at].d>b.day)at--;rows[at].t.push(`Won the ${b.t.name} title`);rows[at].big=true;rows[at].d=Math.max(at?rows[at-1].d+1:-1e9,Math.min(at<N-1?rows[at+1].d-1:end,b.day));kept=Math.min(kept,at);}
 const spread=(n,r,weight)=>{for(let k=0;k<n;k++){const ws=rows.map((x,i)=>x.r==='W'&&!x.big?(i>kept?.001:weight(i)):0),sum=ws.reduce((a,b)=>a+b,0);if(sum<=0)break;let x=rnd()*sum,i=0;while(i<N-1&&(x-=ws[i])>0)i++;if(ws[i])rows[i].r=r;}};
 spread(pre.losses??0,'L',i=>pre.losses>pre.wins?1:.35+i/N);spread(pre.draws??0,'D',()=>1);spread(pre.noContests??0,'N',()=>1);
 const stop=(r,n)=>{const ids=rows.map((x,i)=>i).filter(i=>rows[i].r===r);while(n-->0&&ids.length){const at=Math.floor(Math.pow(rnd(),r==='W'?1.35:1)*ids.length);rows[ids.splice(at,1)[0]].ko=true;}};stop('W',pre.winsByStoppage??0);stop('L',pre.lossesByStoppage??0);
 rows.forEach((x,i)=>{const far=(i+1)/N,early=i<3;x.sr=x.big?12:i<4?4:i<8?6:i<14?8:10;
  let lv=x.big?S-.3+rnd()*.5:x.r==='W'?S*(.3+.5*far)+(rnd()-.55)*.9:x.r==='L'?S*(.6+.45*far)+.2+rnd()*.7:S*(.45+.5*far)+(rnd()-.4)*.6;x.s=Math.max(.5,Math.min(5,Math.round(lv*2)/2));
  const old=!x.big&&x.r!=='L'&&x.s<=2&&rnd()<.45;let n,win;if(old){n=12+Math.floor(rnd()*45);win=.1+rnd()*.3;}else{n=Math.max(early?0:3,Math.round((early?rnd()*7:3+x.s*4+rnd()*8)));win=Math.min(.97,.45+x.s*.09+rnd()*.15+(x.r==='L'?.12:0));}
  const w=Math.round(n*win),dr=rnd()<.25&&n-w>1?1:0;x.or=FLShow({wins:w,losses:n-w-dr,draws:dr});
  const away=!old&&!early&&rnd()<.22,cid=away?oa[Math.floor(rnd()*oa.length)].id:base;x.on=FLName(rnd,cid,f.sex);x.nat=oa.find(c=>c.id===cid)?.iso2;
  x.city=(rnd()<.45?town:cities[Math.floor(rnd()*cities.length)])?.name;
  if(x.ko){x.m=rnd()<.33?'KO':rnd()<.92?'TKO':'RTD';x.rd=1+Math.floor(Math.pow(rnd(),1.25)*x.sr);}else x.m=x.r==='D'?'DRAW':x.r==='N'?'NC':x.sr<=6&&base==='c_gb'?'PTS':rnd()<.8?'UD':rnd()<.6?'SD':'MD';});
 return rows;}
function FLTitleText(t,me,r){const n=`${t.n} title`;if(t.f===me)return t.k==='defended'?`Kept the ${n}`:`Won the ${n}`;if(t.h===me)return r==='D'?`Kept the ${n}`:r==='N'?n:`Lost the ${n}`;return t.h?`Challenged for the ${n}`:`Vacant ${n}`;}
// One finished fight, from this fighter's side.
function FLRow(s,me,b,x={}){const mineA=b.fighterAId===me,oid=mineA?b.fighterBId:b.fighterAId,opp=b.fl?.[mineA?'b':'a'],r=FLRes(b,me),e=s.tables.events[b.eventId],o=s.tables.fighters[oid],res=b.result;
 return {id:b.id,d:x.day??LGBoutDay(s,b),r,m:res.method,rd:res.round,sr:b.scheduledRounds,o:o?oid:undefined,on:o?oe(s,oid):x.names?.[oid]??'Unknown',nat:s.tables.countries[o?.nationalityCountryIds?.[0]]?.iso2,or:opp?.r,s:opp?.s,late:!!b.fl?.late,
  t:(b.fl?.t??FLTitles(s,b)).map(t=>FLTitleText(t,me,r)),ev:e?.name??x.eventName,eid:e?.id,city:s.tables.cities[e?.cityId]?.name??x.cityName,main:b.position==='headline',replay:!!(e&&b.traceRetained)};}
function FLRows(s,f,filed=[]){const live=(f.record.boutIds??[]).map(id=>s.tables.bouts[id]).filter(b=>b?.result&&['completed','no_contest'].includes(b.status)).map(b=>FLRow(s,f.id,b)),seen=new Set(live.map(x=>x.id)),old=filed.filter(x=>x.bout?.result&&!seen.has(x.bout.id)).map(x=>FLRow(s,f.id,x.bout,x));
 return [...FLPast(s,f),...old,...live].sort((a,b)=>b.d-a.d);}
function FLHow(x){if(x.how!==undefined)return x.how;return ['KO','TKO','RTD','DQ','TD'].includes(x.m)?`${x.m} round ${x.rd}`:x.m==='DRAW'?`${x.sr} rounds`:x.m==='NC'?'':`${x.m}${x.sr?`, ${x.sr} rounds`:''}`;}
function FLTally(rows){const n=k=>rows.filter(x=>x.r===k).length;return `${n('W')}-${n('L')}${n('D')?'-'+n('D'):''}`;}
function FLStarText(v){return FXStars(v*20);}
function FLFacts(rows){const out=[],titles=rows.filter(x=>x.t.length),known=rows.filter(x=>x.s!==undefined),good=known.filter(x=>x.s>=3);if(titles.length)out.push(['Title fights',FLTally(titles)]);if(good.length)out.push(['Against 3 stars or better',FLTally(good)]);
 const wins=known.filter(x=>x.r==='W').sort((a,b)=>b.s-a.s||(parseInt(b.or)||0)-(parseInt(a.or)||0)||b.d-a.d)[0];if(wins)out.push(['Best win',`${wins.on} (${wins.or})`]);const lost=rows.find(x=>x.r==='L');out.push(['Last defeat',lost?Q(lost.d,'short'):'Never beaten']);return out;}
function FLRecord({fighterId,compact}){const s=Se(),st=Te(),[filed,setFiled]=z([]),[bad,setBad]=z(false),[show,setShow]=z('all'),[all,setAll]=z(!compact),f=s?.tables.fighters[fighterId],kept=f?.record.archivedBoutIds?.length??0;
 mi(()=>{let on=true;setFiled([]);setBad(false);setShow('all');setAll(!compact);if(kept)st.client.listArchivedBouts(fighterId).then(x=>{if(on)setFiled(x);}).catch(()=>{if(on)setBad(true);});return ()=>{on=false;};},[fighterId,kept]);if(!s||!f)return null;
 const rows=FLRows(s,f,filed),pre=f.record.preStartSummary,preN=pre?pre.wins+pre.losses+pre.draws+(pre.noContests??0):0,past=rows.filter(x=>x.past),pick=rows.filter(x=>show==='all'||(show==='titles'?x.t.length:x.r==='L')),list=all?pick:pick.slice(0,6),first=list.findIndex(x=>x.past),tabs=[['all','All'],['titles','Title fights'],['losses','Defeats']];
 const line=(x,i)=>[i===first?l('tr',{class:'fl-line',children:l('td',{colSpan:6,children:x.filed?'Before your career began. Opponents are not on file.':'Before your career began'})},'line'):null,l('tr',{class:'fl-row'+(x.t.length?' fl-title':''),'data-testid':'fl-row','data-past':x.past?'1':undefined,children:[
  l('td',{class:'fl-date',children:Q(x.d,'short')}),l('td',{class:'fl-res',children:[l('i',{class:'lg-pill lg-'+x.r,title:FLWords[x.r],'aria-label':FLWords[x.r],children:x.r}),l('span',{children:FLHow(x)})]}),
  l('td',{class:'fl-opp',children:x.filed?l('span',{class:'muted',children:'—'}):[x.o?l('a',{href:J('/fighter/'+x.o),children:x.on}):l('span',{children:x.on}),x.or?l('b',{title:'Their record going into the fight',children:x.or}):null,x.nat?l('small',{class:'muted',children:x.nat}):null]}),
  l('td',{class:'fl-lv',children:x.s!==undefined?l('span',{class:'fx-stars',title:`${x.s} out of 5 ${x.late?'as rated when this was first logged':'at the time'}`,'aria-label':`${x.s} out of 5`,children:FLStarText(x.s)}):l('span',{class:'muted',children:'—'})}),
  l('td',{class:'fl-stake',children:x.t.length?x.t.map((t,k)=>l('span',{class:'fl-belt',children:t},k)):null}),
  l('td',{class:'fl-where',children:[x.eid?l('a',{href:J('/event/'+x.eid),children:x.ev}):x.ev?l('span',{children:x.ev}):null,x.city||x.main?l('small',{class:'muted',children:[x.city,x.main?'main event':null].filter(Boolean).join(', ')}):null,x.replay?l('a',{class:'small',href:J(`/live/${x.eid}?bout=${x.id}`),children:'Replay'}):null]})]},x.id??'p'+x.d+i)];
 return l('section',{class:'card fl-card','data-testid':'fl-card',children:[l('div',{class:'fl-head',children:[l('div',{children:[l('span',{class:'ci-kicker',children:'FIGHT RECORD'}),l('h3',{children:`${FXRec(f)}${f.record.winsByStoppage?`, ${f.record.winsByStoppage} inside the distance`:''}`})]}),l('div',{class:'fl-tabs',children:tabs.map(([k,n])=>l('button',{type:'button',class:'fx-subtab'+(show===k?' on':''),'aria-pressed':show===k,'data-testid':'fl-'+k,onClick:()=>setShow(k),children:n},k))})]}),
  rows.length?l('div',{class:'fl-facts',children:FLFacts(rows).map(([k,v])=>l('div',{children:[l('small',{children:k}),l('strong',{children:v})]},k))}):null,
  list.length?l('div',{class:'fl-wrap',children:l('table',{class:'fl-table',children:[l('thead',{children:l('tr',{children:['Date','Result','Opponent and record','Level','At stake','Where'].map(h=>l('th',{children:h},h))})}),l('tbody',{children:list.map(line)})]})}):l('p',{class:'muted',children:show==='titles'?'No title fights yet.':show==='losses'?'Never beaten.':'No fights yet.'}),
  !all&&pick.length>6?l('button',{type:'button',class:'btn btn-sm','data-testid':'fl-more',onClick:()=>setAll(true),children:`Show all ${pick.length} fights`}):null,
  preN&&!past.length&&show==='all'?l('p',{class:'small muted','data-testid':'fl-nofile',children:`Before your career: ${FLShow(pre)}, ${pre.winsByStoppage??0} inside the distance. The individual fights are not on file.`}):null,
  past.length&&past.length<preN&&show==='all'?l('p',{class:'small muted','data-testid':'fl-gap',children:`${preN-past.length} earlier ${preN-past.length===1?'fight has':'fights have'} no date on file. The record at the top is complete.`}):null,
  bad?l('p',{class:'small muted',children:'Some older fights could not be read just now. The record above is complete.'}):null]});}
