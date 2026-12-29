"""Builds The Promoter 0.2.4 from the finished 0.2.2 game file plus the readable layer files listed below."""
from pathlib import Path
import re,subprocess
BASE=Path(__file__).resolve().parents[1];SRC=BASE/'source';OUT=BASE/'build';OUT.mkdir(exist_ok=True)
page=(SRC/'base-0.2.2.html').read_text()
n=0
def mod(old,new,count=1):
 global page,n
 got=page.count(old)
 if got!=count: raise SystemExit(f'expected {count} of {old[:90]!r}, got {got}')
 page=page.replace(old,new);n+=1
for f in ('cash-mods.py','ready-mods.py','choose-mods.py'): exec((Path(__file__).parent/f).read_text())
js='\n'+(SRC/'cash.js').read_text()+'\n'+(SRC/'ready.js').read_text()+'\n'+(SRC/'choose.js').read_text()+'\n'
i=page.index('</script>');page=page[:i]+js+page[i:]
page=page.replace('</style>','\n'+(SRC/'cash.css').read_text()+(SRC/'ready.css').read_text()+(SRC/'choose.css').read_text()+'\n</style>',1)
s=page[page.index('<script type="module">')+22:page.index('</script>')];(OUT/'check.mjs').write_text(s)
r=subprocess.run(['node','--check',str(OUT/'check.mjs')],text=True,capture_output=True)
if r.returncode:
 e=r.stderr.split('\n');c=e[2].index('^') if len(e)>2 and '^' in e[2] else 0
 raise SystemExit(e[0]+'\n'+e[1][max(0,c-200):c+80]+'\n'+e[4][:200])
(BASE/'The-Promoter-Streamlined.html').write_text(page)
api='window.__promoterTest={Te,iy,at,pe,ep,ip,Ft,up,Se,Ir,Vl,zl,sd,SFEventCosts,QFEstimate,FWCands,QFOpenShows,FPRounds,QFDefaultRounds,TVData,rA,Zv,Re,VF,g_,RSLive,RSSee,BTStakes,BTRank,BTLevel,BTRung,BTName,FPPreferredRounds,Cs'+''.join(','+x for x in re.findall(r'^function ((?:BG|RD|DC|TS)\w+)',js,re.M))+'};'
(OUT/'test.html').write_text(page.replace('</script>',api+'\n</script>',1))
print('Built',len(page),'characters;',n,'edits to existing code')
