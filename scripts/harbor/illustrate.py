"""Render two illuminations of one original panoramic harbor. All coordinates are chart units."""
import random, math, json, subprocess
from pathlib import Path
from xml.sax.saxutils import escape
ROOT=Path(__file__).resolve().parents[2]
OUT=ROOT/'public/harbor'
stations=[('pier','CV Pier',145,383,86,48),('imaging','Imaging District',310,233,78,33),('observatory','Spatial Observatory',570,181,69,28),('workshop','Engineering Workshop',748,289,85,38),('arcade','Arcade & Radio',485,419,75,34),('light','Lighthouse',1000,218,76,37)]
chart={s:{'label':n,'dock':[x+15,y+b+15],'island':[x,y,a,b]} for s,n,x,y,a,b in stations}
(OUT/'chart.json').write_text(json.dumps(chart,indent=2)+'\n')
def draw(dusk):
 rng=random.Random(8317);raw=[];add=raw.append
 sky=['#21284a','#ab7893','#ffc18d'] if dusk else ['#7dbbd0','#d3e5df','#fff0cb']
 ocean=['#827c99','#547c95','#29485e'] if dusk else ['#8ebdc2','#77b7c0','#397e94']
 def poly(points,fill,stroke='none',w=1):
  add('<polygon points="'+' '.join(f'{x:.2f},{y:.2f}' for x,y in points)+f'" fill="{fill}" stroke="{stroke}" stroke-width="{w}"/>')
 def path(cmd,**kwargs):add('<path d="'+cmd+'" '+' '.join(f'{k.replace("_","-")}="{v}"' for k,v in kwargs.items())+'/>')
 def ellipse(x,y,rx,ry,c):add(f'<ellipse cx="{x}" cy="{y}" rx="{rx}" ry="{ry}" fill="{c}"/>')
 def line(x,y,X,Y,c,w=1):path(f'M{x} {y}L{X} {Y}',stroke=c,stroke_width=w,fill='none')
 def rect(x,y,w,h,c):add(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="{c}"/>')
 def ring(x,y,rx,ry,jit=0,n=24):
  return [(x+math.cos(i*2*math.pi/n)*rx*(1+rng.uniform(-jit,jit)),y+math.sin(i*2*math.pi/n)*ry*(1+rng.uniform(-jit,jit))) for i in range(n)]
 def iso(x,y,w,d,h,front,side,roof):
  a=(x-w,y);b=(x,y+d);c=(x+w,y);e=(x,y-d)
  poly([a,b,(b[0],b[1]-h),(a[0],a[1]-h)],front)
  poly([b,c,(c[0],c[1]-h),(b[0],b[1]-h)],side)
  poly([(X,Y-h) for X,Y in [a,b,c,e]],roof)
 def palm(x,y,height):
  lean=rng.choice([-1,1])*height*.16
  poly([(x-2,y),(x+2,y),(x+lean+1,y-height),(x+lean-1,y-height)],'#806b53')
  X=x+lean;Y=y-height
  for i,(dx,dy) in enumerate([(-.53,.22),(-.67,-.1),(-.37,-.32),(.12,-.4),(.5,-.28),(.62,.03),(.38,.32)]):
   w=height;path(f'M{X} {Y}q{dx*w*.58} {dy*w-.18*w} {dx*w} {dy*w+.12*w}q{-dx*w*.5} {-.15*w} {-dx*w} {-dy*w-.12*w}',fill=['#32675e','#437e68','#68a181'][i%3] if not dusk else ['#254553','#2c5960','#45796d'][i%3])
 def pane(x,y,w,h,dx,color):
  poly([(x,y),(x+w,y+dx),(x+w,y+h+dx),(x,y+h)],color)
 def turret(x,y,rx,ry,h,main,shadow,top):
  poly([(x-rx,y-h),(x+rx,y-h),(x+rx,y),(x,y+ry),(x-rx,y)],main)
  poly([(x,y-h),(x+rx,y-h),(x+rx,y),(x,y+ry)],shadow)
  ellipse(x,y-h,rx,ry,top)
 for name,cols in [('sky',sky),('sea',ocean)]:
  add(f'<linearGradient id="{name}" x2="0" y2="1" gradientUnits="objectBoundingBox"><stop stop-color="{cols[0]}"/><stop offset=".56" stop-color="{cols[1]}"/><stop offset="1" stop-color="{cols[2]}"/></linearGradient>')
 rect(0,0,1200,122,'url(#sky)');ellipse(827,64,30,30,'#ffe7b9' if dusk else '#ffefc2')
 for j,c in enumerate((['#9e8299','#847692','#696b86'] if dusk else ['#b3cbd1','#a1bec5','#91b1b6'])):
  pts=[(-20,127)]+[(i,96+j*6+8*math.sin(i*.014+j)+rng.uniform(-7,5)) for i in range(-20,1230,18)]+[(1230,127)]
  poly(pts,c)
 rect(0,119,1200,401,'url(#sea)')
 for i in range(1400):
  x=rng.uniform(0,1200);y=rng.uniform(119,520);w=rng.uniform(1,10)*(y/300)
  c=('#ffd1a5' if dusk else '#fff1c9') if abs(x-827)<rng.uniform(3,42)*(y/135) else ('#acd9d2' if not dusk else '#c4afbb')
  add(f'<path d="M{x:.1f} {y:.1f}h{w:.1f}" stroke="{c}" opacity="{rng.uniform(.12,.46):.2f}" stroke-width="{rng.uniform(.5,1.5):.1f}"/>')
 for x,y,k in [(123,104,1),(131,99,.7),(870,65,.9),(910,81,.6),(570,57,.85)]:
  path(f'M{x} {y}q{4*k} {-3*k} {8*k} {1*k}q{3*k} {-4*k} {7*k} {-3*k}',stroke='#596679',fill='none')
 light='#fff2cb' if dusk else '#fff1cf';wall='#dfb79d' if dusk else '#f4dfbf';side='#947e8c' if dusk else '#adada2';roof='#edccac' if dusk else '#faf0d4';glass='#ffd68d' if dusk else '#4e8294'
 for name,label,x,y,a,b in sorted(stations,key=lambda s:s[3]):
  shore=ring(x,y,a,b,.085)
  poly([(X+8,Y+10) for X,Y in shore],'#658295' if dusk else '#81c3c3')
  poly([(X+3,Y+6) for X,Y in shore],'#b9a4a0' if dusk else '#b4d7c7')
  for j in range(12):
   A=shore[j];B=shore[(j+1)%24]
   poly([A,B,(B[0],B[1]-12),(A[0],A[1]-12)],['#a99587','#918b8d','#b5a090'][j%3])
  poly([(X,Y-10) for X,Y in shore],'#d9bca2' if dusk else '#e3d8b5')
  poly(ring(x-2,y-13,a*.89,b*.86,.05),'#949f82' if dusk else '#a9c993')
  for i in range(16):
   t=rng.uniform(0,math.pi*2);rr=rng.uniform(.68,.9);X=x+math.cos(t)*a*rr;Y=y-13+math.sin(t)*b*rr
   ellipse(X,Y,3+rng.random()*3,1.8,'#758f79')
  for X,Y,H in [(x-a*.68,y-13,26),(x+a*.6,y-17,33),(x-a*.34,y-b*.58-11,29)]:palm(X,Y,H)
  # Secondary waterfront architecture varies by district; the landing stays clear.
  if name in ['pier','imaging','workshop','arcade']:
   for j in range(2 if name in ['pier','workshop'] else 1):
    sx=x-a*.53+j*13;sy=y-15-j*4
    iso(sx,sy,12,5,9,'#e0c5a1','#9da69b','#eee0bb')
    poly([(sx-14,sy-9),(sx-3,sy-17),(sx+12,sy-12),(sx,sy-6)],'#a77973')
    pane(sx-9,sy-8,4,4,1.5,glass)
  if name=='workshop':
   # A small gantry over the cargo apron.
   X=x+48;Y=y-13
   for dx in [-5,5]:line(X+dx,Y,X+dx,Y-28,'#536b72',2.4)
   line(X-5,Y-7,X+5,Y-23,'#657d7e',1.4)
   line(X-10,Y-27,X+17,Y-41,'#d4b188',3.2);line(X+13,Y-38,X+13,Y-23,'#656d70',1)
  if name=='pier':
   for j in range(3):
    X=x-55+j*12;Y=y+14+j*3
    iso(X,Y,8,3,2,'#ab8a70','#907c70','#c8ab85')
    poly([(X-5,Y+4),(X+8,Y+7),(X+10,Y+5),(X-2,Y+2)],'#faf0ce')
    line(X+2,Y+4,X+2,Y-10,'#646f71',.9)
  ey=y-17
  if name in ['pier','imaging','arcade','workshop']:
   front=wall if name!='arcade' else '#d88383'; right=side if name!='arcade' else '#966d83'
   iso(x,ey,40,15,20,front,right,roof)
   for j in range(5):
    pane(x-37+j*7,ey-16+j*2.65,4,9,1.6,glass)
    pane(x+4+j*7,ey-3-j*2.65,4,9,-1.6,glass)
   iso(x,ey-20,43,16,3,front,right,roof)
   if name=='pier':
    iso(x-4,ey-23,28,10,9,wall,side,roof);iso(x-4,ey-32,24,8,3,wall,side,roof)
    for j in range(3):iso(x-9+j*4,ey-34,2,1,9+4*j,wall,side,roof)
   if name=='imaging':
    turret(x+3,ey-23,24,7,11,wall,side,roof)
    for j in range(5):line(x-14+j*7,ey-34,x-14+j*7,ey-26,glass,2.1)
    turret(x+3,ey-36,18,6,4,'#8fa8ac','#728490',roof)
   if name=='workshop':
    for j in range(3):
     X=x-29+15*j;Y=ey-18+j*2;poly([(X,Y),(X+10,Y-10),(X+19,Y),(X+7,Y+4)],'#71989d');poly([(X+10,Y-10),(X+22,Y-15),(X+30,Y-5),(X+19,Y)],'#abc2b9')
    turret(x+18,ey-23,5,2,31,'#c49478','#937a78','#f1c8a8')
   if name=='arcade':
    iso(x+1,ey-23,28,8,8,front,right,roof)
    for j in range(3):pane(x-38,ey-17+j*3,36,1.5,13,'#ffd39b')
    ellipse(x,ey-37,8,8,'#e7a181');ellipse(x,ey-37,5.5,5.5,'#565983')
  if name=='observatory':
   turret(x,ey,30,10,14,wall,side,roof)
   poly([(x-8,ey-13),(x+4,ey-35),(x+10,ey-13)],'#697f88')
   path(f'M{x-28} {ey-49}Q{x-19} {ey-2} {x+33} {ey-29}Z',fill='#b6c6c3',stroke='#7d939e',stroke_width=1.2)
   path(f'M{x-28} {ey-49}Q{x-6} {ey-52} {x+33} {ey-29}Q{x+9} {ey-26} {x-28} {ey-49}',fill='#f2e2c6')
   line(x,ey-39,x+8,ey-58,'#617785',1.8);ellipse(x+8,ey-58,2.8,2.8,'#f3b495')
  if name=='light':
   iso(x-22,ey+4,23,8,17,wall,side,roof)
   for j,(w,h,col) in enumerate([(19,24,roof),(16,21,'#d78173'),(14,20,roof),(12,18,'#d78173')]):
    bottom=ey-[0,24,45,65][j];top=bottom-h
    poly([(x-w,bottom),(x+w,bottom),(x+w-2,top),(x-w+2,top)],col)
    poly([(x+4,bottom),(x+w,bottom),(x+w-2,top),(x+4,top)],['#b8a299','#af706e'][j%2])
   turret(x,ey-83,17,5,4,'#364b5a','#304456','#748184');turret(x,ey-87,10,3,14,'#ffdd91','#e6ba82','#455565')
   for j in [-8,-3,3,8]:line(x+j,ey-88,x+j,ey-101,'#5b6265',1)
   poly([(x-15,ey-102),(x,ey-117),(x+15,ey-102),(x,ey-99)],'#695469');line(x,ey-118,x,ey-124,'#474755',1.4)
  # Each jetty terminates immediately above its water waypoint.
  X=x+15;Y=y+b+9
  poly([(X-12,Y-25),(X-5,Y-27),(X+9,Y-2),(X+2,Y)],'#b58c77')
  for j in range(5):line(X-10+j*2.8,Y-22+j*4.5,X-4+j*2.8,Y-24+j*4.5,'#e3c4a1',1)
  for dx,dy in [(-11,-23),(2,0),(8,-2)]:line(X+dx,Y+dy+3,X+dx,Y+dy-4,'#665d5d',1.8)
 # Low foreland at the edge of the sheet anchors the far shore.
 for xx,yy,k in [(1156,461,1.1),(1185,470,1),(1128,469,.75)]:
  poly([(xx-48*k,yy+43*k),(xx-28*k,yy),(xx+32*k,yy-18*k),(xx+92*k,yy+15*k),(xx+80*k,yy+58*k)],'#8b9290')
  poly([(xx-48*k,yy+37*k),(xx-28*k,yy-5*k),(xx+32*k,yy-24*k),(xx+92*k,yy+9*k),(xx+80*k,yy+52*k)],'#9dba92' if not dusk else '#738b82')
 for X,Y,H in [(1119,482,56),(1151,474,74),(1177,456,62),(1193,487,84)]:palm(X,Y,H)
 for bx,by in [(245,423),(361,313),(565,251),(887,369),(593,455),(850,210)]:
  ellipse(bx+2,by+3,4,1.5,'#637f89');poly([(bx-2,by+1),(bx+2,by+1),(bx+1,by-5),(bx-1,by-5)],'#ac6859');ellipse(bx,by-5,1,1,'#ffe0a8')
 for x,y in [(75,207),(636,353),(1075,430),(889,180)]:
  poly([(x-8,y),(x+7,y),(x+3,y+3),(x-4,y+3)],'#536b79');poly([(x,y-18),(x-1,y-1),(x-8,y-1)],'#fff0cf');line(x,y-19,x,y,'#617481')
 return '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="520" viewBox="0 0 1200 520">'+''.join(raw)+'</svg>'
for mode in ['day','evening']:
 tmp=ROOT/'.harbor-render.svg';tmp.write_text(draw(mode=='evening'))
 subprocess.run(['node','-e',"""const s=require('sharp');Promise.all([720,1440].map(w=>s('.harbor-render.svg',{density:120}).resize(w).webp({quality:88}).toFile('public/harbor/'+process.argv[1]+'-'+w+'.webp')))""",mode],cwd=ROOT,check=True)
 tmp.unlink()
