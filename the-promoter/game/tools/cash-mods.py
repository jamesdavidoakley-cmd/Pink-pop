# A budget page beside the company overview, one click from the cash figure at the top of every screen.
mod('const eL=[{key:"overview",label:"Overview"},','const eL=[{key:"overview",label:"Overview"},{key:"budget",label:"Budget & wages"},')
mod('l(ge,{tabKey:"ledger",active:i==="ledger",','l(ge,{tabKey:"budget",active:i==="budget",children:l(BGPanel,{})}),l(ge,{tabKey:"ledger",active:i==="ledger",')
mod('l("span",{class:`cash${c<0?" neg":""}`,"data-testid":"topbar-cash",','l("a",{href:J("/company?tab=budget"),title:"Open your budget",class:`cash${c<0?" neg":""}`,"data-testid":"topbar-cash",')
mod("l('div',{children:[l('small',{children:'YOUR DECISIONS'}),","l(BGStrip,{}),l('div',{children:[l('small',{children:'YOUR DECISIONS'}),")
# The old 90-day forecast left out wages, office costs and later loan payments, so it always looked too good.
mod('''h.summary&&l(yt,{label:"Low point (90 days)",value:l(ce,{value:h.summary.minProjectedCash,currency:p,compact:!0,signed:!0}),sub:Q(h.summary.minProjectedCashDay,"short")})''','''(()=>{const w=BGNow(n);return l(yt,{label:"Low point (next year)",value:l(ce,{value:w.min.amount,currency:p,compact:!0,signed:!0}),sub:Q(w.min.day,"short")})})()''')
i=page.index('l(we,{title:"Cash flow forecast (90 days)"');j=page.index('l("div",{class:"grid-2",children:[l(we,{title:"Objectives"',i)
page=page[:i]+'l(BGOverview,{}),'+page[j:];n+=1
# The staff page uses the same list. You cannot dismiss yourself.
i=page.index('h.staff.length===0?l(Ce,{title:"No staff"}):l("ul",{class:"list",children:h.staff.map(');j=page.index('l(we,{title:"Delegation",',i)
page=page[:i]+'l(BGPeople,{}),'+page[j:];n+=1
mod('vM={validate(e,t){const n=va(e);if(n.length)return n;','vM={validate(e,t){const n=va(e);if(n.length)return n;if(t.personId===e.tables.companies[e.player.companyId].principalPersonId)return[{code:"founder",message:"This is you. You cannot let yourself go.",field:"personId"}];')
# What each decision does to the forecast, where the decision is made.
mod('l(Pi,{label:"Monthly salary",currency:i.reportingCurrency,value:r,onChange:d})','l(Pi,{label:"Monthly salary",currency:i.reportingCurrency,value:r,onChange:d}),l(BGHireNote,{pay:r})')
mod('v.length>0&&l("p",{class:"small danger-text",children:["Required: ",','e.subject.kind==="promotional"&&l(BGSignNote,{terms:r}),v.length>0&&l("p",{class:"small danger-text",children:["Required: ",')
mod("children:QFClashText(s,e,est.cityId)});})(),","children:QFClashText(s,e,est.cityId)});})(),l(BGFightNote,{est,fid,opp,day,show:useShow,setHall:hallFixed?null:setHall}),")
mod('[MGDaily,PBDaily,TVDaily,PODaily,RTDaily]','[MGDaily,PBDaily,TVDaily,PODaily,RTDaily,BGDaily]')
mod('function BZRegister(){MGRegister();','function BZRegister(){BGRegister();MGRegister();')
mod("sub:l('a',{href:J('/company'),children:'Open company finances →'})","sub:l('a',{href:J('/company?tab=budget'),'data-testid':'bg-desk',children:(p=>p.cash<0?'Overdrawn. Open budget →':p.out?`Runs out in ${BGMonth(p.out)}. Open budget →`:'Lasts 12 months or more. Open budget →')(BGNow(s))})")
mod('const wt=1,Xa="0.2.2"','const wt=1,Xa="0.2.3"')
mod("const row=SFDesk(ctx.state).decision.find(r=>!r.acknowledged&&!r.key.startsWith('payment:')&&['high','critical'].includes(r.priority));return row?{","const row=BGStopRow(ctx.state,SFDesk(ctx.state).decision);return row?{")
# The new note covers what the old "gate cannot pay" line said.
mod("est.full>0&&l('p',{class:'qf-pays '","useShow&&est.full>0&&l('p',{class:'qf-pays '")
