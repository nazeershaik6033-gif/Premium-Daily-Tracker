G={"Money back":("#FFB547",[("↩","Refunds","₹3,498"),("🤝","Owed to you","₹6,000"),("🧾","Reimburse","2 waiting")]),
"Debt":("#FF7A80",[("📉","Loans","₹8,200 · 21 Dec"),("💳","Cards","₹12,400 due"),("🏁","Debt-free","Mar 2029"),("📊","Card use","34%"),("⚡","Debt plan","Payoff")]),
"Saving":("#4ADE94",[("🎯","Goals","2 of 4"),("🐷","Savings rate","22%"),("📈","Net worth","+₹18k"),("🏦","Pots","5 pots"),("💹","Wealth","Portfolio")]),
"Habits":("#B9A8FF",[("🔁","Subs","3 renew soon"),("🔥","No-spend","4 days"),("📊","Budget","62% used"),("🛒","Groceries","₹4,120"),("🏷","Price watch","2 drops"),("🔔","Bills","Due dates")])}
CSS=open('../cards/mock.html').read().split('<style>')[1].split('</style>')[0]
CSS+="""
.ph{background:#0B0D1A}.dim{position:absolute;inset:0;background:rgba(5,6,14,.62);backdrop-filter:blur(6px)}
.circ{text-align:center;font-size:13px;font-weight:600;width:76px}.circ i{display:flex;align-items:center;justify-content:center;width:58px;height:58px;border-radius:99px;margin:0 auto 6px;font-style:normal;font-size:24px;background:#1E2340}
.circ u{display:block;text-decoration:none;font-size:12px;color:#8E96B4;font-weight:400;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fold{display:grid!important;grid-template-columns:1fr 1fr;gap:2px;padding:9px;font-size:12px!important;line-height:1}
.pop{position:absolute;background:#161A2E;border-radius:28px;box-shadow:0 30px 80px rgba(0,0,0,.6);padding:20px}
.ttl{font-size:22px;font-weight:700}.grid{display:grid;grid-template-columns:repeat(3,1fr);gap:18px 6px;margin-top:16px;justify-items:center}
.hrow{display:flex;gap:6px;overflow:hidden;margin:10px -20px 0;padding:0 20px}
"""
def ring(col):return f"box-shadow:0 0 0 2px {col}55 inset;background:{col}1f"
def circ(e,l,u,col="#7FA2FF",extra=""):return f'<div class="circ"><i style="{ring(col)};{extra}">{e}</i>{l}<u>{u}</u></div>'
def fold(name):
  col,it=G[name];return f'<div class="circ"><i class="fold" style="{ring(col)}">'+''.join(f'<span>{x[0]}</span>' for x in it[:4])+f'</i>{name}<u>{len(it)} tools</u></div>'
def home(extra_row=""):
  return f'''<div class="row jb"><h1>Home</h1><span class="s">Dec 2026</span></div>
<div class="hero"><span class="s" style="color:#fff9">Safe to spend today</span><b>₹1,840</b><span class="s" style="color:#fffc">₹36,800 left · 20 days</span></div>
<div style="display:flex;gap:2px;margin:14px -16px 0;padding:0 10px;overflow:hidden">{circ("📋","Smart paste","SMS or note","#4ADE94")}{circ("📷","Scan","One or many")}{fold("Money back")}{fold("Debt")}{fold("Saving")}{fold("Habits")}</div>{extra_row}
<div class="p" style="margin-top:14px"><b style="font-size:15px">Loan EMI due soon</b><div class="s">HDFC · due in 4 days</div></div>
<div class="p" style="margin-top:12px"><b style="font-size:15px">Today</b><div class="s">₹640 spent · 3 entries</div></div>'''
def chips(on):return '<div style="margin-top:12px;white-space:nowrap;overflow:hidden">'+''.join(f'<span class="chip{" on" if k==on else ""}">{k}</span>' for k in G)+'</div>'
def dots(n,a):return '<div class="dots">'+''.join(f'<b class="{"a" if i==a else ""}"></b>' for i in range(n))+'</div>'
S=[]
# A folder popup
col,it=G["Debt"]
S.append(("A · Folder pop-up (iOS-style)","Group circles show 4 mini icons. Tap → the folder zooms open in the centre; swipe pages sideways.",
home()+f'''<div class="dim"></div><div class="pop" style="left:22px;right:22px;top:190px;border:1px solid {col}44">
<div class="row jb"><div class="ttl">Debt</div><span class="chip" style="background:{col}22;color:{col}">5 tools</span></div>
<div class="s" style="margin-top:4px">₹4.2L owed · next EMI in 4 days</div>
<div class="grid">{"".join(circ(*x,col) for x in it)}{circ("＋","Add","Shortcut","#8E96B4")}</div>{dots(2,0)}</div>'''))
# B bottom sheet with rows per group
rows="".join(f'<div style="margin-top:16px"><div class="row jb"><b style="font-size:15px;color:{G[k][0]}">● <span style="color:#F2F4FB">{k}</span></b><span class="s">{len(G[k][1])} ›</span></div><div class="hrow">{"".join(circ(*x,G[k][0]) for x in G[k][1])}</div></div>' for k in G)
S.append(("B · Bottom sheet, one scrolling row per group","One “Categories” circle. Tap → tall sheet; each group is its own sideways-scrolling row of circles.",
home()+f'''<div class="dim"></div><div class="pop" style="left:0;right:0;bottom:0;top:150px;border-radius:28px 28px 0 0">
<div style="width:40px;height:4px;border-radius:9px;background:#2C3354;margin:-6px auto 14px"></div>
<div class="ttl">All tools</div><div class="fld s" style="margin-top:10px">🔍 Search tools</div>{rows}</div>'''))
# C radial arc
import math
col,it=G["Saving"];arc=""
for i,x in enumerate(it):
  a=math.radians(180+i*45);cx=195+150*math.cos(a);cy=540+150*math.sin(a)
  arc+=f'<div style="position:absolute;left:{cx-38:.0f}px;top:{cy-40:.0f}px">{circ(*x,col,"background:#161A2E;box-shadow:0 0 0 2px "+col+"88 inset,0 8px 24px rgba(0,0,0,.5)")}</div>'
S.append(("C · Radial fan-out","Tap a group circle → its tools fan out in an arc around it. Drag along the arc to scroll more.",
home()+f'''<div class="dim"></div>{arc}<div style="position:absolute;left:157px;top:485px"><div class="circ"><i style="width:72px;height:72px;font-size:28px;background:linear-gradient(135deg,#4F66E8,#A84AD2);box-shadow:0 10px 30px rgba(106,82,230,.6)">✕</i></div></div>
<div style="position:absolute;left:0;right:0;top:610px;text-align:center"><b style="font-size:17px">Saving</b><div class="s">Drag along the arc for more</div></div>'''))
# D inline expand
col,it=G["Habits"]
S.append(("D · Inline drawer under the row","Tap a group → a second row slides open right under the circles, with a pointer. No overlay, Home stays visible.",
home(f'''<div style="position:relative;margin-top:10px;background:#161A2E;border-radius:22px;padding:14px 6px 10px;border:1px solid {col}44"><div style="position:absolute;top:-7px;right:60px;width:14px;height:14px;background:#161A2E;transform:rotate(45deg);border-left:1px solid {col}44;border-top:1px solid {col}44"></div>
<div class="row jb" style="padding:0 10px"><b style="font-size:15px">Habits</b><span class="s" style="color:#7FA2FF">Edit</span></div><div class="hrow" style="margin:8px 0 0;padding:0 4px">{"".join(circ(*x,col) for x in it)}</div></div>''')))
# E full-screen frosted carousel
col,it=G["Money back"]
big="".join(f'<div class="circ" style="width:100px"><i style="width:80px;height:80px;font-size:32px;{ring(col)}">{x[0]}</i><div style="font-size:15px">{x[1]}</div><u style="font-size:13px">{x[2]}</u></div>' for x in it)
S.append(("E · Full-screen frosted carousel","Tap “Categories” → frosted overlay. Swipe sideways between groups; big circles with live numbers.",
home()+f'''<div class="dim" style="background:rgba(5,6,14,.82);backdrop-filter:blur(14px)"></div><div style="position:absolute;inset:40px 20px">
<div class="row jb"><div class="ttl">Categories</div><span style="font-size:22px;color:#8E96B4">✕</span></div>{chips("Money back")}
<div style="margin-top:30px;text-align:center"><div style="font-size:34px;font-weight:700;color:{col}">₹12,698</div><div class="s">coming back to you</div></div>
<div style="display:flex;justify-content:center;gap:4px;margin-top:30px">{big}</div>
<div style="display:flex;justify-content:center;gap:4px;margin-top:22px">{circ("＋","Add","Shortcut","#8E96B4")}</div>
<div style="position:absolute;bottom:20px;left:0;right:0">{dots(4,0)}<div class="s" style="text-align:center;margin-top:8px">Swipe for Debt ›</div></div></div>'''))
html=f'<!DOCTYPE html><html><head><meta charset="utf-8"><style>{CSS}</style></head><body>'
for i,(t,d,b) in enumerate(S):html+=f'<div><div class="cap" style="width:390px;font-size:15px;color:#F2F4FB;font-weight:600">{t}</div><div class="cap" style="width:390px">{d}</div><div class="ph" style="position:relative">{b}</div></div>'
open('folders.html','w').write(html+'</body></html>')
