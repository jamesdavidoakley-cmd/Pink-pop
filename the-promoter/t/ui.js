const L=require('./lib');const phone=process.argv[2]==='phone';(async()=>{const h=await L.open('game/build/test.html',phone?{viewport:{width:390,height:844}}:{viewport:{width:1366,height:900}});await L.career(h,{seed:'ui1'});const n=phone?'p':'d',pg=h.p;
const shot=(x,full)=>pg.screenshot({path:`out/${n}-${x}.png`,fullPage:!!full});
const wide=()=>h.ev('()=>document.documentElement.scrollWidth-innerWidth');
await h.route('/');await pg.waitForTimeout(500);await shot('desk');
await h.route('/company?tab=budget');await pg.waitForTimeout(600);console.log('overflow',await wide());await shot('budget',1);
await pg.getByTestId('bg-month-1').click();await pg.getByTestId('bg-try').nth(3).click();await pg.waitForTimeout(200);console.log('try',await pg.getByTestId('bg-trying').innerText());await shot('try',1);
await pg.getByTestId('bg-reset').click();await pg.getByTestId('bg-letgo').first().click();await pg.waitForTimeout(400);await shot('letgo');console.log(await pg.getByTestId('bg-go').innerText());
const k=await pg.getByTestId('bg-person').count();await pg.getByTestId('bg-extra-true').click();await pg.getByTestId('bg-go-yes').click();await pg.waitForTimeout(700);console.log('people',k,'->',await pg.getByTestId('bg-person').count());
const rel=pg.getByTestId('bg-release').first();if(await rel.count()){await rel.click();await pg.waitForTimeout(300);await shot('release');console.log(await pg.getByTestId('bg-rel').innerText());await pg.getByText('Keep them').click();}
await h.route('/company?tab=staff');await pg.waitForTimeout(400);await shot('staff',1);await h.route('/company?tab=overview');await pg.waitForTimeout(400);await shot('overview',1);
console.log('errs',h.errs);await h.close();})().catch(e=>{console.log('CRASH',String(e.stack).slice(0,900));process.exit(1)});
