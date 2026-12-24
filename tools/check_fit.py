"""حارس انحدار «ملاءمة الشاشة» (fix08): المؤسس في منتصف العرض أفقياً حتى مع شجرة غير متوازنة.
التشغيل: انسخ الموقع بوضع DEMO وشغّله محلياً (python3 -m http.server 8765) ثم:
  pip install playwright && python3 tools/check_fit.py http://localhost:8765/
يفشل (رمز خروج 1) إذا انزاح المؤسس أكثر من 2 بكسل أو خرج من الشاشة أو قُصّت شارته العلوية."""
import asyncio, sys
from playwright.async_api import async_playwright
URL = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8765/'
HEAVY = """(()=>{const f=S.roots[0], ks=S.kids.get(f.id)||[], h=ks[ks.length-1];
 for(let i=0;i<14;i++){const id='x'+i; S.members.push({id,full_name:'فرع'+i,gender:'male',father_id:h.id,is_alive:true});
  for(let j=0;j<3;j++) S.members.push({id:id+'_'+j,full_name:'ابن'+j,gender:'male',father_id:id,is_alive:true});}
 index(); S.view='graph'; S.open=new Set(S.members.map(m=>m.id)); render(true); 0})()"""
MEASURE = """(()=>{const vp=document.querySelector('#vp').getBoundingClientRect(), f=document.querySelector('.gn.founder');
 const r=f.getBoundingClientRect(), l=f.querySelector('i').getBoundingClientRect();
 return {dx:Math.round(r.left+r.width/2-(vp.left+vp.width/2)), visible:r.right>vp.left&&r.left<vp.right, labelTop:Math.round(l.top-vp.top)}})()"""
async def main():
    bad = 0
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for w, h in [(390, 844), (820, 1180), (1280, 800), (1920, 1000)]:
            pg = await (await b.new_context(viewport={'width': w, 'height': h})).new_page()
            await pg.goto(URL); await pg.wait_for_timeout(1500)
            for label, prep in (('balanced', "S.view='graph'; render(true); 0"), ('unbalanced', HEAVY)):
                await pg.evaluate(prep); await pg.wait_for_timeout(300)
                await pg.evaluate("V.x+=300; V.y-=200; setT(); fit(); 0")
                m = await pg.evaluate(MEASURE)
                ok = abs(m['dx']) <= 2 and m['visible'] and m['labelTop'] >= 0
                bad += not ok
                print(f"{'PASS' if ok else 'FAIL'} {w}px {label}: {m}")
    sys.exit(1 if bad else 0)
asyncio.run(main())
