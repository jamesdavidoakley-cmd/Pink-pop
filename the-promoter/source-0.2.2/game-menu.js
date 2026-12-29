/* The Promoter 0.1.4 — visible session controls.
   Uses the real host's save/load/close/create APIs. No browser-close tricks,
   no career deletion on restart, and no claim that in-memory saves persist. */
function GMData(){
  const t=Te();
  return t.gameControls??(t.gameControls={open:ft(false),view:ft('menu'),busy:ft(''),status:ft(null),slots:ft([]),careers:ft([]),last:ft(null),download:ft(null),confirm:ft(null),loaded:ft(false)});
}
function GMKey(s){return s?`${s.meta.careerId}/${s.meta.branchId}`:'';}
function GMLocked(){return !!pc?.gameControls?.busy.value;}
function GMTemporary(status){return status?.storageKind!=='idb';}
function GMNewest(slots,s){
  if(!s)return null;
  const same=slots.filter(x=>x.careerId===s.meta.careerId&&x.branchId===s.meta.branchId);
  const ranked=same.filter(x=>['manual','quick','auto'].includes(x.kind)&&!x.name.startsWith('Safety —'));
  return (ranked.length?ranked:same.filter(x=>x.kind==='recovery')).sort((a,b)=>b.savedAtReal.localeCompare(a.savedAtReal)||b.revision-a.revision)[0]??null;
}
async function GMRefresh(){
  const t=Te(),d=GMData(),key=GMKey(t.state);
  if(d.refreshing){d.refreshAgain=true;return d.refreshing;}
  d.refreshing=(async()=>{
    try{
      // Serial initial reads avoid racing the host's first storage-open call.
      const status=await t.client.storageStatus(),slots=await t.client.listSaves(),careers=await t.client.listCareers();
      d.status.value=status;d.slots.value=slots;d.careers.value=careers;
      t.storageWarning.value=status.storageKind==='memory'?(status.lastError||j2):status.lastWriteOk?undefined:status.lastError;
      if(key===GMKey(t.state))d.last.value=GMNewest(slots,t.state);
      d.loaded.value=true;
    }catch(e){d.loaded.value=true;t.toast('error',`Could not read saved games: ${At(e)}`);}
    finally{d.refreshing=null;if(d.refreshAgain){d.refreshAgain=false;GMRefresh();}}
  })();
  return d.refreshing;
}
function GMOpen(view='menu'){
  const d=GMData();d.view.value=view;d.open.value=true;GMRefresh();
}
function GMClose(){const d=GMData();if(!d.busy.value&&!d.confirm.value)d.open.value=false;}
function GMAsk({title,message,label='Continue',danger=false}){
  const d=GMData();
  if(d.confirm.value)return Promise.resolve(false);
  return new Promise(resolve=>{d.confirm.value={title,message,label,danger,resolve};});
}
function GMAnswer(answer){const d=GMData(),c=d.confirm.value;if(c){d.confirm.value=null;c.resolve(answer);}}
function GMReady(writing=true){
  const t=Te();
  if(GMLocked()||t.busy.value||t.advancing.value){t.toast('warning','Finish the current action, or stop advancing time, before saving or switching games.');return false;}
  if(writing&&t.readOnlyReason.value){t.toast('warning','This view is read-only. Reopen the career before saving or restarting it.');return false;}
  return true;
}
async function GMRun(label,action){
  if(!GMReady(false))return false;
  const t=Te(),d=GMData();d.busy.value=label;
  try{await t.commandQueue;return await action();}
  catch(e){t.toast('error',`${label} failed: ${At(e)}. The game has not been deliberately closed or deleted.`,{sticky:true});return false;}
  finally{d.busy.value='';await GMRefresh();}
}
async function GMDownload(){
  const t=Te(),d=GMData(),out=await t.client.exportCareer();
  const blob=new Blob([out.json],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');
  a.href=url;a.download=out.fileName;a.rel='noopener';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
  d.download.value={key:GMKey(t.state),revision:t.state?.revision,fileName:out.fileName,requestedAt:new Date().toISOString()};
  return out;
}
async function GMSaveInternal(name='Quick save',kind='quick',downloadTemporary=true){
  const t=Te(),d=GMData();
  if(!t.state)throw Error('No career is open');
  if(t.readOnlyReason.value)throw Error('This career is read-only');
  const day=t.state.clock.day,slot=await t.client.save(`${name} — ${Q(day,'short')}`,kind);
  if(!slot?.id)throw Error('The save did not return a saved-game slot');
  const status=await t.client.storageStatus();d.status.value=status;
  if(!status.lastWriteOk)throw Error(status.lastError||'The browser did not confirm the save');
  d.last.value=slot;
  if(GMTemporary(status)&&downloadTemporary){
    const out=await GMDownload();
    t.toast('warning',`Saved for this session. Backup download requested: ${out.fileName}. Check Downloads before closing this tab.`,{sticky:true});
  }else t.toast('success',`Game saved: ${Q(day,'short')}.`);
  return {slot,temporary:GMTemporary(status)};
}
async function GMSave(named=false){
  if(!GMReady()||!Te().state)return false;
  const d=GMData();
  let name='Quick save';
  if(named){
    d.open.value=false;
    name=await Xn({title:'Save game as',label:'Save name',initial:Te().summary.value?.companyName||'My career',confirmLabel:'Save game'});
    if(!name)return false;
  }
  return GMRun('Saving game',()=>GMSaveInternal(name,named?'manual':'quick'));
}
async function GMBackup(){
  if(!GMReady(false)||!Te().state)return false;
  return GMRun('Preparing backup',async()=>{const out=await GMDownload();Te().toast('info',`Backup download requested: ${out.fileName}. Check your Downloads folder; the browser cannot confirm it was saved.`,{sticky:true});return true;});
}
async function GMProtect(reason){
  const saved=await GMSaveInternal(`Safety — ${reason}`,'manual');
  if(!saved.temporary)return true;
  return GMAsk({title:'Check your downloaded backup first',message:'This session cannot keep saved games after the tab closes. A .promoter.json backup download has been requested. Check that the file is in your Downloads folder before continuing. Cancel keeps your current game open.',label:'I have the backup — continue'});
}
async function GMCloseCareer(){
  const t=Te();
  if(!await t.closeCareer())return false;
  t.continueOpen.value=false;t.lastInterruption.value=undefined;t.readOnlyReason.value=undefined;
  Vn({sessionAtMenu:true});return true;
}
async function GMSaveAndQuit(){
  const t=Te(),d=GMData();
  if(!t.state){d.open.value=false;Zt('/careers');return true;}
  if(!GMReady(false))return false;
  const readOnly=!!t.readOnlyReason.value;
  if(!await GMAsk({title:readOnly?'Leave the read-only view?':'Save & quit to main menu?',message:readOnly?'Your other window remains in control of this career. This closes only this read-only view.':'Save your current progress, then return to the main menu. Your career and existing saves are kept. This does not close the browser tab.',label:readOnly?'Return to main menu':'Save & quit'}))return false;
  return GMRun('Saving and returning to menu',async()=>{
    if(!readOnly&&!await GMProtect('before quitting'))return false;
    if(!await GMCloseCareer())return false;
    d.open.value=false;Zt('/careers');t.toast('success',readOnly?'Returned to the main menu.':'Progress saved. Returned to the main menu.');return true;
  });
}
async function GMStartNew(){
  const t=Te(),d=GMData();if(!GMReady(false))return false;
  if(t.state&&!await GMAsk({title:'Start a new career?',message:'Your current career will be saved and kept. You can choose a different company, start date and difficulty in the setup screen.',label:'Save & start new career'}))return false;
  return GMRun('Opening new-career setup',async()=>{
    if(t.state){if(t.readOnlyReason.value)throw Error('Reopen the career to save it first');if(!await GMProtect('before new career'))return false;if(!await GMCloseCareer())return false;}
    d.open.value=false;Zt('/setup');return true;
  });
}
async function GMRestart(){
  const t=Te(),d=GMData(),s=t.state;if(!s||!GMReady())return false;
  const setup=structuredClone(s.meta.setup),old={careerId:s.meta.careerId,branchId:s.meta.branchId};
  if(!await GMAsk({title:'Restart this career from the beginning?',message:`Start again at ${Q(Pe(setup.startYear,setup.startMonth,1),'monthYear')} with the same company settings and seed. Your current career is saved and kept separately — it is not overwritten or deleted.`,label:'Save & restart career',danger:true}))return false;
  return GMRun('Restarting career',async()=>{
    if(!await GMProtect('before restart'))return false;
    const created=await t.createCareer(setup);
    if(!created){if(!t.state)await t.openCareer(old.careerId,old.branchId);throw Error('A new career could not be created; the previous career is kept');}
    Vn({sessionAtMenu:false});d.download.value=null;d.open.value=false;Zt('/hub');
    t.toast('success','Career restarted from the beginning. The previous run is still available under Main menu → Your careers.');return true;
  });
}
async function GMLoad(slot){
  const t=Te(),d=GMData();if(!GMReady(false))return false;
  const career=d.careers.value.find(c=>c.careerId===slot.careerId&&c.branchId===slot.branchId);
  if(career?.ironman&&slot.kind!=='recovery'){t.toast('warning','Ironman careers allow recovery points only.');return false;}
  const old=t.state?{careerId:t.state.meta.careerId,branchId:t.state.meta.branchId}:null;
  if(!await GMAsk({title:'Load this saved game?',message:`Load “${slot.name}” at ${Q(slot.inGameDay,'short')}? ${t.state?'Your current progress is saved first. ':''}${career?.ironman?'The Ironman recovery point is restored.':'Loading an earlier point keeps the previous run as a separate branch.'}`,label:'Load saved game'}))return false;
  return GMRun('Loading saved game',async()=>{
    if(t.state){if(t.readOnlyReason.value)throw Error('Reopen your current career before switching saves');if(!await GMProtect('before loading'))return false;}
    try{
      const summary=await t.client.loadSave(slot.id);t.summary.value=summary;
      t.readOnlyReason.value=await t.client.hasWriteAuthority()?undefined:'This career is open elsewhere; this view is read-only.';
      await t.refresh();t.lastInterruption.value=undefined;t.continueOpen.value=false;
      Vn({lastCareerId:summary.careerId,lastBranchId:summary.branchId,sessionAtMenu:false});
      d.open.value=false;d.download.value=null;Zt('/hub');t.toast('success','Saved game loaded.');return true;
    }catch(e){if(!t.state&&old)await t.openCareer(old.careerId,old.branchId);throw e;}
  });
}
async function GMReload(){
  const t=Te();if(!t.state||!GMReady())return false;
  if(t.state.meta.setup.ironman){t.toast('warning','Ironman does not allow reloading earlier saves. Recovery remains available through Load game.');return false;}
  await GMRefresh();const slot=GMNewest(GMData().slots.value,t.state);
  if(!slot){t.toast('warning','No saved point yet. Use Save game first.');return false;}
  return GMLoad(slot);
}
async function GMResume(career){
  const t=Te(),d=GMData();if(!GMReady(false))return false;
  if(t.state&&(!career||(career.careerId===t.state.meta.careerId&&career.branchId===t.state.meta.branchId))){d.open.value=false;Zt('/hub');return true;}
  if(!career)return false;
  if(t.state&&!await GMAsk({title:'Switch career?',message:'Save the current career, then open the selected one. Neither career will be deleted.',label:'Save & switch'}))return false;
  return GMRun('Opening career',async()=>{
    if(t.state){if(t.readOnlyReason.value)throw Error('Reopen the current career before switching');if(!await GMProtect('before switching career'))return false;}
    if(!await t.openCareer(career.careerId,career.branchId))return false;
    Vn({sessionAtMenu:false});d.open.value=false;d.download.value=null;Zt('/hub');return true;
  });
}
function GMStatusText(){
  const t=Te(),d=GMData(),s=t.state,save=d.last.value;
  if(d.busy.value)return d.busy.value+'…';
  if(!s)return 'No career open';
  if(t.readOnlyReason.value)return 'Read-only view';
  if(d.status.value&&d.status.value.lastWriteOk===false)return 'Save failed · download a backup';
  if(GMTemporary(d.status.value))return d.download.value?.key===GMKey(s)&&d.download.value.revision===s.revision?'Backup requested · check Downloads':'Temporary session · download a backup';
  if(!save)return 'No save point yet';
  const stamp=new Date(save.savedAtReal).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'});
  return save.revision===s.revision?`Saved at ${stamp}`:`Changes since save at ${stamp}`;
}
function GMControls(){
  const t=Te(),s=Se(),d=GMData(),disabled=!!d.busy.value||t.busy.value||t.advancing.value;
  mi(()=>{GMRefresh();},[s?.meta.careerId,s?.meta.branchId]);
  mi(()=>{
    const key=e=>{
      if(e.defaultPrevented)return;
      if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'){
        e.preventDefault();if(document.body.classList.contains('sheet-open')||d.confirm.value)return;
        if(t.state)GMSave(e.shiftKey);return;
      }
      if(e.key==='Escape'&&!document.body.classList.contains('sheet-open')&&!d.confirm.value){e.preventDefault();GMOpen();}
    };
    const unload=e=>{
      const current=t.state;if(!current)return;
      const last=d.last.value;
      if(d.busy.value||t.busy.value||t.advancing.value||GMTemporary(d.status.value)||!last||last.revision!==current.revision){e.preventDefault();e.returnValue='';}
    };
    window.addEventListener('keydown',key);window.addEventListener('beforeunload',unload);
    return()=>{window.removeEventListener('keydown',key);window.removeEventListener('beforeunload',unload);};
  },[]);
  return l('div',{class:'gm-controls','aria-label':'Game controls',children:[
    l('span',{class:`gm-status ${GMTemporary(d.status.value)?'gm-status-warning':''}`,'data-testid':'game-save-status',role:'status',children:GMStatusText()}),
    s&&l('button',{type:'button',class:'btn btn-sm gm-save',disabled:disabled||!!t.readOnlyReason.value,onClick:()=>GMSave(),title:'Save your game (Ctrl / Cmd + S)','data-testid':'game-save',children:'Save game'}),
    l('button',{type:'button',class:'btn btn-sm gm-load',disabled,onClick:()=>GMOpen('load'),'data-testid':'game-load',children:'Load game'}),
    l('button',{type:'button',class:'btn btn-sm gm-menu',disabled:!!d.busy.value,onClick:()=>GMOpen(),'aria-haspopup':'dialog','aria-expanded':d.open.value,'data-testid':'game-menu',children:'Game menu'})
  ]});
}
function GMSideActions(){const t=Te(),s=Se(),d=GMData();return s?l('div',{class:'gm-side-actions',children:[
  l('button',{type:'button',class:'btn btn-sm',disabled:!!d.busy.value||t.busy.value||t.advancing.value,onClick:GMSaveAndQuit,'data-testid':'sidebar-quit',children:t.readOnlyReason.value?'Return to main menu':'Save & quit'}),
  l('button',{type:'button',class:'btn btn-sm btn-ghost',disabled:!!d.busy.value||t.busy.value||t.advancing.value||!!t.readOnlyReason.value,onClick:GMRestart,'data-testid':'sidebar-restart',children:'Restart career…'})
]}):null;}
function GMMenuItem({title,detail,onClick,disabled=false,kind='',testid}){return l('button',{type:'button',class:`gm-item ${kind}`,onClick,disabled,'data-testid':testid,children:[l('span',{class:'gm-item-title',children:title}),l('span',{class:'gm-item-detail',children:detail}),l('span',{class:'gm-item-arrow','aria-hidden':'true',children:'›'})]});}
function GMLoadPanel(){
  const t=Te(),s=Se(),d=GMData(),[search,setSearch]=z(''),[current,setCurrent]=z(false);
  const busy=!!d.busy.value||t.busy.value||t.advancing.value;
  const careers=d.careers.value,query=search.trim().toLowerCase();
  const slots=d.slots.value.filter(x=>!current||x.careerId===s?.meta.careerId).filter(x=>!query||`${x.name} ${careers.find(c=>c.careerId===x.careerId)?.companyName??''}`.toLowerCase().includes(query)).sort((a,b)=>b.savedAtReal.localeCompare(a.savedAtReal));
  return l('div',{class:'gm-load-panel',children:[
    l('p',{class:'small muted',children:'Choose a saved point below, or import a backup file. Existing careers are kept when you load an earlier point.'}),
    l('div',{class:'gm-load-tools',children:[l('input',{type:'search',value:search,onInput:e=>setSearch(e.currentTarget.value),placeholder:'Search saves or company…','aria-label':'Search saved games'}),s&&l('label',{class:'gm-check',children:[l('input',{type:'checkbox',checked:current,onChange:e=>setCurrent(e.currentTarget.checked)}),'This career only']})]}),
    !d.loaded.value?l('p',{children:'Reading saved games…'}):!slots.length?l('div',{class:'gm-empty',children:[l('strong',{children:'No matching save points yet'}),l('p',{class:'small muted',children:'Use Save game while playing, resume a career from the main menu, or import your .promoter.json backup.'})]}):l('div',{class:'gm-slot-list',children:slots.slice(0,100).map(slot=>{
      const c=careers.find(x=>x.careerId===slot.careerId&&x.branchId===slot.branchId),blocked=c?.ironman&&slot.kind!=='recovery';
      return l('article',{class:'gm-slot',children:[l('div',{children:[l('strong',{children:slot.name}),l('p',{class:'small muted',children:`${c?.companyName??'Career'} · ${Q(slot.inGameDay,'short')} · ${slot.kind.replace('_',' ')}`}),l('small',{class:'muted',children:blocked?'Ironman: recovery points only':`Saved ${new Date(slot.savedAtReal).toLocaleString('en-GB')}`})]}),l('button',{type:'button',class:'btn btn-sm',disabled:busy||blocked,onClick:()=>GMLoad(slot),'data-testid':'load-slot-'+slot.id,children:'Load'})]},slot.id);
    })}),
    slots.length>100&&l('p',{class:'small muted',children:'Showing the 100 most recent matches. Use search to narrow the list.'}),
    l('div',{class:'gm-load-footer',children:[l('button',{class:'btn btn-sm',disabled:busy,onClick:()=>{d.open.value=false;Zt('/saves');},children:'Import backup / manage saves'}),l('button',{class:'btn btn-sm btn-ghost',onClick:()=>{d.view.value='menu';},children:'Back to game menu'})]})
  ]});
}
function GMMenuPortal(){
  const t=Te(),s=Se(),d=GMData(),busy=!!d.busy.value||t.busy.value||t.advancing.value,readOnly=!!t.readOnlyReason.value,c=d.confirm.value;
  return l(V,{children:[
    l(Yt,{open:d.open.value,onClose:GMClose,title:d.view.value==='load'?'Load game':'Game menu',size:'md',testid:'game-menu-dialog',footer:d.view.value==='menu'?l(V,{children:[
      l('button',{class:'btn',disabled:!!d.busy.value,onClick:()=>{d.open.value=false;},'data-testid':'menu-resume',children:s?'Resume game':'Close menu'}),
      l('button',{class:'btn btn-primary',disabled:busy,onClick:GMSaveAndQuit,'data-testid':'menu-quit',children:s&&!readOnly?'Save & quit':'Main menu'})
    ]}):undefined,children:[
      d.view.value==='load'?l(GMLoadPanel,{}):l(V,{children:[
        l('div',{class:'gm-menu-summary',children:[l('strong',{children:s?s.tables.companies[s.player.companyId]?.name:'The Promoter'}),l('span',{children:s?Q(s.clock.day,'long'):'BOXING MANAGEMENT'}),l('small',{class:'gm-status-line',role:'status',children:GMStatusText()})]}),
        t.advancing.value&&l('div',{class:'gm-storage-note',children:[l('p',{children:'Time is currently advancing. Stop at a safe checkpoint before saving or leaving.'}),l('button',{class:'btn btn-sm',onClick:()=>t.cancelAdvance(),children:'Stop advancing time'})]}),
        l('div',{class:'gm-section-label',children:'Save & load'}),
        l('div',{class:'gm-item-grid',children:[
          l(GMMenuItem,{title:'Save game',detail:'Save applied decisions. Finish any form first.',disabled:!s||busy||readOnly,onClick:()=>GMSave(),testid:'menu-save'}),
          l(GMMenuItem,{title:'Save game as…',detail:'Keep a named save point.',disabled:!s||busy||readOnly,onClick:()=>GMSave(true),testid:'menu-save-as'}),
          l(GMMenuItem,{title:'Load game',detail:'Choose a saved point or import a backup.',disabled:busy,onClick:()=>{d.view.value='load';GMRefresh();},testid:'menu-load'}),
          l(GMMenuItem,{title:'Download backup',detail:'A portable .promoter.json file.',disabled:!s||busy,onClick:GMBackup,testid:'menu-backup'})
        ]}),
        l('div',{class:'gm-section-label',children:'Your session'}),
        l('div',{class:'gm-item-grid',children:[
          l(GMMenuItem,{title:'Reload last save',detail:s?.meta.setup.ironman?'Unavailable in Ironman mode.':'Go back to the latest saved point in this branch.',disabled:!s||busy||readOnly||s?.meta.setup.ironman,onClick:GMReload,testid:'menu-reload'}),
          l(GMMenuItem,{title:'Restart career…',detail:'Same setup, back to the beginning. Old run kept.',disabled:!s||busy||readOnly,onClick:GMRestart,testid:'menu-restart'}),
          l(GMMenuItem,{title:'New career…',detail:'Choose a new company and starting setup.',disabled:busy||readOnly,onClick:GMStartNew,testid:'menu-new'}),
          l(GMMenuItem,{title:'Game settings',detail:'Display, autosaves and interruptions.',disabled:busy,onClick:()=>{d.open.value=false;Zt('/settings');},testid:'menu-settings'})
        ]}),
        GMTemporary(d.status.value)&&s&&l('p',{class:'gm-storage-note',children:'Temporary storage: Save also requests a backup download. Check Downloads before closing the browser. Returning to the main menu alone does not make that file permanent.'}),
        l('p',{class:'gm-menu-hint',children:'Esc opens this menu · Ctrl / Cmd + S saves · Shift + Ctrl / Cmd + S names a save. Quit returns to the main menu, not your desktop.'})
      ]})
    ]}),
    c&&l(Yt,{open:true,onClose:()=>GMAnswer(false),strict:true,title:c.title,testid:'game-confirm',footer:l(V,{children:[l('button',{class:'btn',onClick:()=>GMAnswer(false),'data-testid':'game-confirm-cancel',children:'Cancel'}),l('button',{class:`btn ${c.danger?'btn-danger':'btn-primary'}`,onClick:()=>GMAnswer(true),'data-testid':'game-confirm-yes',children:c.label})]}),children:l('p',{class:'gm-confirm-message',children:c.message})}),
    d.busy.value&&!c&&l(Yt,{open:true,onClose:()=>{},strict:true,title:d.busy.value,testid:'game-working',children:l('p',{role:'status',children:'Finishing the operation. Your current career is kept until this succeeds.'})})
  ]});
}
function GMMainMenu(){
  const t=Te(),s=Se(),d=GMData();
  mi(()=>{GMRefresh();},[s?.meta.careerId,s?.meta.branchId,t.tick.value]);
  const ordered=d.careers.value.slice().sort((a,b)=>b.updatedAtReal.localeCompare(a.updatedAtReal));
  const recent=ordered.find(c=>c.careerId===cn.value.lastCareerId&&c.branchId===cn.value.lastBranchId)??ordered[0];
  return l('section',{class:'gm-main-menu','data-testid':'screen-main-menu',children:[
    l('div',{class:'gm-main-hero',children:[l('div',{class:'gm-main-kicker',children:'YOUR CORNER. YOUR CAREER.'}),l('h1',{children:'THE PROMOTER'}),l('p',{children:'Build a stable. Make the fights. Run the business.'}),l('div',{class:'gm-main-actions',children:[
      l('button',{class:'btn btn-primary',disabled:!s&&!recent||!!d.busy.value,onClick:()=>GMResume(s?null:recent),'data-testid':'main-resume',children:s?'Resume current game':recent?'Resume latest career':'No career to resume'}),
      l('button',{class:'btn',onClick:()=>GMOpen('load'),'data-testid':'main-load',children:'Load game'}),
      l('button',{class:'btn',onClick:GMStartNew,'data-testid':'main-new',children:'New career'})
    ]}),recent&&!s&&l('p',{class:'gm-recent',children:`Latest: ${recent.companyName} · ${Q(recent.inGameDay,'short')}`}),l('p',{class:'gm-main-note',children:'Save & quit returns to this screen. Close the browser tab separately after your game or backup is safely saved.'})]}),
    l(GMExistingCareers,{})
  ]});
}
