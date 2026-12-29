// ---- how often fights end early ----
// The original engine had one scale for power against chin, whatever the weight and level, and about one men's fight in six
// ended inside the distance. Across 237,000 real bouts (2014 to 2024) it was 47% for men and 29% for women. This sets the
// force of a clean punch by weight, level and sex, and lets referees and corners step in when they would in real life.
// Both fighters get the same change, so it does not favour either: power, chin and skill still decide who does the stopping.
const FNTune={base:.96,fit:.0022,men:.47,ladies:.29,weight:.17,level:1,elite:1,women:.87,ref:.24,corner:.34};
function FNKg(s,f){return s.tables.divisions[f.condition?.weight?.campaignDivisionId]?.limitKg??f.condition?.weight?.currentKg??67;}
const FNCraft=['jab','straight','hook','guard','footwork','accuracy','defensiveReactions','endurance'];
function FNForce(e){const lv=[e.a,e.b].map(p=>FNCraft.reduce((n,k)=>n+(p.attributes?.[k]??55),0)/FNCraft.length),L=(lv[0]+lv[1])/2,kg=((e.a.kg??67)+(e.b.kg??67))/2,T=FNTune;
 return T.base*(1+T.weight*Math.log(Math.min(kg,102)/67))*(1+(T.level*Math.max(0,Math.min(30,62-L))-T.elite*Math.max(0,L-62))/100)*(e.a.female?T.women:1)*FNFit(e)*(e.a.fnAdj??1);}
// Tired, undertrained fighters throw and land less, so the same punch has to count for more for a poor card to finish as often as a sharp one.
function FNFit(e){const m=k=>((e.a[k]??85)+(e.b[k]??85))/2;return 1+FNTune.fit*Math.max(-20,Math.min(80,170-m('conditioning')-m('sharpness')));}
// A small change in how the world's fighters are doing moves the stoppage rate a long way: a tenth more force is eighteen points more. So once
// a month the last four months of fights everywhere are compared with the real rate, and the force moves a little towards it.
// It is the same for every fighter in the world. Who gets stopped is still down to who is in there.
function FNMonth(s){const w=s.player.fn??={M:1,F:1},from=s.clock.day-120,n={M:[0,0],F:[0,0]};for(const b of Object.values(s.tables.bouts)){if(b.status!=='completed'||!b.result||!b.dmg)continue;const d=b.scheduledAt===undefined?b.createdDay:Math.floor(b.scheduledAt/1440);if(d<from)continue;const x=n[s.tables.fighters[b.fighterAId]?.sex==='F'?'F':'M'];x[1]++;if(['KO','TKO','RTD'].includes(b.result.method))x[0]++;}
 for(const [k,goal] of [['M',FNTune.men],['F',FNTune.ladies]]){const [hit,all]=n[k];if(all<60)continue;const off=(hit/all-goal)*Math.min(1,all/300);w[k]=Math.round(Math.max(.85,Math.min(1.15,w[k]-Math.max(-.012,Math.min(.012,off*.1))))*1000)/1000;}}
