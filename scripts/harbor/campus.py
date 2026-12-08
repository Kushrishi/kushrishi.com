"""Bake an original architectural miniature with Cycles; coordinates project onto chart.json."""
import bpy, math, random, os, json
from pathlib import Path
from mathutils import Vector
from math import sin, cos, pi
root=Path(__file__).resolve().parents[2]
random.seed(42)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
angle=.60
def world(p):
 x,y,z=p
 return ((x-600)/10,(260-y)/10/sin(angle),z/10)
materials={}
def mat(name,col,glow=0):
 m=bpy.data.materials.new(name);m.use_nodes=True
 n=m.node_tree.nodes.get('Principled BSDF')
 c=tuple(((int(col[i:i+2],16)/255+.055)/1.055)**2.4 for i in [0,2,4])+(1,)
 n.inputs['Base Color'].default_value=c;n.inputs['Roughness'].default_value=.58
 if glow:n.inputs['Emission Color'].default_value=c;n.inputs['Emission Strength'].default_value=glow
 materials[name]=m
for n,c in dict(rock='686f70',limestone='e4d8bd',ivory='faf1d9',roof='ced5c4',glass='315a62',copper='b05d44',ochre='c88855',pine='244f48',sage='578064',leaf='819b63',wood='9e7554',metal='465b62',sand='caaf87',foam='9cb7a9',moss='9eaf83',red='b65d45').items():mat(n,c)
mat('lamp','ffd28f',1.8)
verts=[];faces=[];mats=[]
def face(points,m):
 i=len(verts);verts.extend(world(p) for p in points);faces.append(tuple(range(i,len(verts))));mats.append(m)
def shell(a,b,m,top):
 face(list(reversed(a)),m);face(b,top)
 for i in range(len(a)):face([a[i],a[i-1],b[i-1],b[i]],m)
def deck(poly,z,h,m,top=None):
 shell([(x,y,z) for x,y in poly],[(x,y,z+h) for x,y in poly],m,top or m)
def box(x,y,z,w,d,h,m,top=None):
 deck([(x-w/2,y+d/2),(x+w/2,y+d/2),(x+w/2,y-d/2),(x-w/2,y-d/2)],z,h,m,top)
def circle(x,y,z,r,d,n=20):
 return [(x+r*cos(t*2*pi/n),y+d*sin(t*2*pi/n),z) for t in range(n)]
def tower(x,y,z,r,ry,h,m,ratio=1,n=24):
 shell(circle(x,y,z,r,ry,n),circle(x,y,z+h,r*ratio,ry*ratio,n),m,m)
def rod(a,b,r,m):
 A,B=Vector(world(a)),Vector(world(b));v=B-A
 if not v.length:return
 u=v.cross(Vector((0,0,1)))
 if u.length<.01:u=v.cross(Vector((1,0,0)))
 u.normalize();w=v.normalized().cross(u);i=len(verts)
 for c in [A,B]:
  for j in range(6):verts.append(tuple(c+(u*cos(j*pi/3)+w*sin(j*pi/3))*r/10))
 for j in range(6):faces.append((i+j,i+(j+1)%6,i+6+(j+1)%6,i+6+j));mats.append(m)
def tree(x,y,z,h):
 tower(x,y,z,1.5,.9,h*.59,'wood',.68,7)
 for j in range(3):
  r=h*(.26-j*.052);tower(x,y,z+h*(.24+j*.19),r,r*.62,h*(.47-j*.05),['pine','sage','leaf'][j],.06,11)
def palm(x,y,z,h):
 top=(x+4,y,z+h);rod((x,y,z),top,1.1,'wood')
 for j in range(10):
  t=j*.628;dx,dy=cos(t),sin(t)*.63
  face([top,(x+4+dx*11-dy*3,y+dy*11+dx*2,z+h+5),(x+4+dx*23,y+dy*23,z+h-6),(x+4+dx*13+dy*3,y+dy*13-dx*2,z+h+2)],'sage' if j%2 else 'pine')
def villa(x,y,z,w,d,h):
 box(x,y,z,w,d,h,'limestone');box(x,y,z+h,w+2,d+2,1.2,'ivory')
 for k in range(max(2,int(w/7))):
  X=x-w*.4+7*k
  box(X,y+d/2+.2,z+2,3.2,.5,h*.63,'glass')
def hall(x,y,z,w,d,h):
 box(x,y,z,w,d,h,'glass')
 for level in [0,h*.52,h]:
  box(x,y,z+level,w+4,d+4,1.7,'ivory')
 for i in range(0,int(w),6):box(x-w/2+i,y+d/2+.2,z,1.1,.8,h,'wood')
 for i in range(0,int(d),4):box(x+w/2,y-d/2+i,z,.8,1,h,'wood')
def coast(points,z=4):
 deck(points,-2,z+2,'rock','moss')
 for i,(x,y) in enumerate(points):
  X,Y=points[i-1]
  if math.hypot(x-X,y-Y)<160:rod((X,Y,z),(x,y,z),1.1,'sand')
charts=json.loads((root/'public/harbor/chart.json').read_text())
# Long upland coast, two coves and projecting peninsulas. The southern fairway stays clear.
coast([(-100,122),(80,119),(180,142),(330,112),(449,133),(550,120),(692,116),(805,115),(920,129),(1052,110),(1148,126),(1300,115),(1260,126),(1165,155),(1094,174),(1062,197),(970,198),(941,160),(874,151),(844,133),(730,131),(649,153),(582,177),(513,166),(465,147),(398,158),(356,181),(308,223),(246,241),(217,217),(119,208),(55,237),(-80,250)])
coast([(-15,270),(20,283),(65,318),(97,337),(157,342),(205,362),(219,393),(174,425),(96,427),(44,455),(-16,477)],5)
coast([(1205,330),(1164,355),(1120,380),(1092,422),(1053,453),(1041,503),(1005,541),(1270,542)],6)
for i in range(245):
 x=random.uniform(-5,1215);y=random.uniform(65,131)
 if y<126:continue
 tree(x,y,4,random.uniform(6,17))
for x,y in [(-15,330),(25,367),(50,393),(1097,468),(1134,435),(1164,385)]:
 for i in range(15):tree(x+random.uniform(-24,25),y+random.uniform(-12,16),5,random.uniform(9,27))
# Terraced waterfront villages on the far shore.
for village in [92,364,704,1116]:
 for i in range(18):
  x=village+random.uniform(-54,53); y=random.uniform(137,148)
  villa(x,y,5,random.uniform(6,13),random.uniform(4,9),random.uniform(5,13))
for k,v in charts.items():
 x,y,a,b=v['island']; z=7
 shore=[(x+a*dx,y+b*dy) for dx,dy in [(-.98,-.08),(-.8,-.63),(-.38,-.94),(.36,-.87),(.74,-.65),(.98,-.22),(.91,.44),(.45,.78),(.11,.94),(-.48,.85),(-.95,.49)]]
 coast(shore,6);box(x+10,y+b*.6,6,a*.94,4,1,'sand')
 for j in range(11):
  a0=random.random()*2*pi;X=x+cos(a0)*a*.78;Y=y+sin(a0)*b*.7
  if Y<y or X<x-a*.50:tree(X,Y,z,random.uniform(8,17))
 dx,dy=v['dock'];box(dx,dy-12,1,7,23,1.7,'wood')
 for step in range(10):box(dx,dy-22+step*2.1,2.8,7,.35,.25,'sand')
 for xx in [dx-4,dx+4]:
  for yy in [dy-20,dy-3]:tower(xx,yy,-1,.8,.55,7,'wood',1,8)
 start=len(verts)
 if k=='pier':
  hall(x+2,y-4,z,75,23,14);hall(x-7,y-6,z+15,50,15,9);box(x-10,y-7,z+25,32,11,3,'ivory')
  for i in range(4):
   X=x-56+i*15;box(X,y+26,1,3,15,1,'wood')
   tower(X+6,y+25,1,3.4,6,2,'ivory',.8,12);rod((X+6,y+25,2),(X+6,y+25,18),.45,'wood');face([(X+6,y+25,17),(X+6,y+25,3),(X-1,y+24,4)],'ivory')
 elif k=='imaging':
  for X,Y,R,H in [(x-19,y+2,27,17),(x+18,y-3,25,24)]:
   tower(X,Y,z,R,R*.49,H,'glass');tower(X,Y,z+H,R+2,R*.5,2,'ivory');tower(X,Y,z+H+2,R-6,R*.4,2,'roof')
   for j in range(22):
    t=j*2*pi/22;tower(X+R*cos(t),Y+R*.49*sin(t),z,1,.7,H,'wood',1,6)
 elif k=='observatory':
  tower(x,y,z,29,14,13,'limestone');tower(x,y,z+13,31,15,2,'ivory')
  rod((x-10,y,z+15),(x+1,y,z+31),2.7,'metal');rod((x+10,y,z+15),(x+1,y,z+31),2.7,'metal')
  def dish(r,t):return (x+r*cos(t),y+r*.47*sin(t),z+30+r*r*.013+r*cos(t)*.43)
  for j in range(32):
   t=j*pi/16;T=t+pi/16
   for r in [0,8,16,24]:face([dish(r,t),dish(r+8,t),dish(r+8,T),dish(r,T)],'ivory' if j%4 else 'roof')
   if j%4==0:rod(dish(31,t),(x-6,y,z+55),.55,'metal')
 elif k=='workshop':
  hall(x-4,y,z,72,22,16)
  for j in range(4):
   X=x-37+j*18; face([(X,y-12,z+16),(X+12,y-12,z+25),(X+12,y+12,z+25),(X,y+12,z+16)],'roof')
   face([(X+12,y-12,z+25),(X+17,y-12,z+16),(X+17,y+12,z+16),(X+12,y+12,z+25)],'glass')
  for X in [x+40,x+54]:rod((X,y+7,6),(X,y+7,40),1.1,'ochre')
  rod((x+34,y+7,36),(x+63,y+7,52),1.8,'ochre');rod((x+61,y+7,51),(x+61,y+7,22),.4,'metal')
 elif k=='arcade':
  hall(x-14,y,z,52,22,13);box(x-13,y,z+15,55,24,2,'copper')
  box(x+32,y,7,27,16,1,'copper')
  for X in [x+20,x+44]:box(X,y,8,.55,15,.2,'ivory')
  for Y in [y-7,y+7]:box(x+32,Y,8,24,.45,.2,'ivory')
  for i in range(4):box(x-15,y-13+i*2.3,z+18,44,.9,.4,'roof')
 else:
  villa(x-21,y+6,z,26,15,13)
  for j,(r,h,m) in enumerate([(13,21,'limestone'),(11.8,18,'red'),(10.7,18,'ivory'),(9.7,14,'red')]):
   tower(x+8,y,z,r,r*.6,h,m,.9);z+=h
  tower(x+8,y,z,13,8,2,'metal');tower(x+8,y,z+2,7.8,5,11,'lamp')
  for j in range(8):
   t=j*pi/4;rod((x+8+8*cos(t),y+5*sin(t),z+2),(x+8+8*cos(t),y+5*sin(t),z+13),.6,'metal')
  tower(x+8,y,z+13,10,6,7,'copper',.04);rod((x+8,y,z+20),(x+8,y,z+25),.55,'metal')
 # Turn each waterfront building towards the channel for a legible three-quarter elevation.
 O=Vector(world((x,y,0)));theta={'workshop':-.26,'arcade':.22,'pier':.28,'imaging':.16,'observatory':-.19,'light':.26}[k]
 for idx0 in range(start,len(verts)):
  v0=Vector(verts[idx0])-O;verts[idx0]=(O.x+cos(theta)*v0.x-sin(theta)*v0.y,O.y+sin(theta)*v0.x+cos(theta)*v0.y,O.z+v0.z)
 for xx in [x-a*.58,x+a*.62]:palm(xx,y+4,7,random.uniform(17,28))
# Narrow waterfront streets with facade rhythms, planted verges and lit bollards.
for X,Y,K in [(44,178,6),(396,149,4),(899,146,7),(1146,151,5),(42,354,4)]:
 for i in range(K):
  x=X+i*11;y=Y+3*sin(i);villa(x,y,5,9,7,7+(i%3)*2)
  box(x,y+3,12,10,8,1,['copper','roof','ochre'][i%3]);palm(x-4,y+7,5,10+i%4)
for X,Y in [(1114,420),(1145,405),(1187,390),(1100,450),(1083,475),(37,363),(31,381)]:
 villa(X,Y,6,24,13,13);box(X,Y,20,27,15,2,'copper')
for key,v in charts.items():
 x,y,a,b=v['island']
 for j in range(6):
  X=x-a*.58+j*a*.19;Y=y+b*(.55+.12*sin(j*.7))
  rod((X,Y,6),(X,Y,11),.36,'metal');tower(X,Y,10.4,.85,.55,1.2,'lamp',1,8)
# Foreground sailing yacht, gaff rig and jetty hardware.
for x,y,k in [(49,265,.73),(1026,386,1.2),(685,200,.48),(121,318,.55),(346,414,.65)]:
 tower(x,y,.2,12*k,3*k,2*k,'ivory',.9);rod((x,y,1),(x,y,32*k),.5,'wood')
 face([(x,y,30*k),(x,y,4*k),(x-9*k,y+1,5*k)],'ivory')
 face([(x+1,y,23*k),(x+2,y,4*k),(x+9*k,y,5*k)],'sand')
mesh=bpy.data.meshes.new('Waterfront architecture');mesh.from_pydata(verts,[],faces);mesh.update()
obj=bpy.data.objects.new('Harbor campus',mesh);scene.collection.objects.link(obj)
for m in materials.values():mesh.materials.append(m)
idx={k:i for i,k in enumerate(materials)}
for p,n in zip(mesh.polygons,mats):p.material_index=idx[n]
# Low roughness water with multiscale wave normals.
water=bpy.data.materials.new('Estuary');water.use_nodes=True
N=water.node_tree.nodes;L=water.node_tree.links;bs=N.get('Principled BSDF');bs.inputs['Roughness'].default_value=.23;bs.inputs['Metallic'].default_value=.38
tc=N.new('ShaderNodeTexCoord');mapping=N.new('ShaderNodeVectorMath');mapping.operation='MULTIPLY';mapping.inputs[1].default_value=(.75,2.9,1);L.new(tc.outputs['Object'],mapping.inputs[0])
noise=N.new('ShaderNodeTexNoise');noise.inputs['Scale'].default_value=2.3;noise.inputs['Detail'].default_value=2.7;L.new(mapping.outputs[0],noise.inputs['Vector'])
bump=N.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.26;bump.inputs['Distance'].default_value=.08;L.new(noise.outputs['Fac'],bump.inputs['Height']);L.new(bump.outputs[0],bs.inputs['Normal'])
me=bpy.data.meshes.new('Tidal basin');me.from_pydata([world((x,y,0)) for x,y in [(-100,590),(1300,590),(1300,93),(-100,93)]],[],[(0,1,2,3)]);ob=bpy.data.objects.new('Sea',me);scene.collection.objects.link(ob);me.materials.append(water)
cam=bpy.data.cameras.new('Chart camera');ob=bpy.data.objects.new('Chart camera',cam);scene.collection.objects.link(ob);ob.location=(0,-180*cos(angle),180*sin(angle));ob.rotation_euler=(-ob.location).to_track_quat('-Z','Y').to_euler();cam.type='ORTHO';cam.ortho_scale=120;cam.clip_end=500;scene.camera=ob
scene.world=bpy.data.worlds.new('Coastal sky');scene.world.use_nodes=True;bg=scene.world.node_tree.nodes['Background']
sun=bpy.data.lights.new('Directional sunlight','SUN');s=bpy.data.objects.new('Sun',sun);scene.collection.objects.link(s);s.rotation_euler=(.87,-.72,-.3);sun.angle=.12
scene.render.engine='CYCLES';scene.cycles.samples=28;scene.cycles.use_denoising=False;scene.cycles.max_bounces=3;scene.render.film_transparent=True;scene.render.resolution_x=1440;scene.render.resolution_y=624;scene.render.resolution_percentage=100
scene.render.image_settings.color_mode='RGBA';scene.view_settings.view_transform='AgX'
for mode in ['day','evening']:
 day=mode=='day';sun.energy=3.3 if day else 2.35;sun.color=(1,.84,.64) if day else (1,.49,.26);bg.inputs[0].default_value=(.64,.81,.93,1) if day else (.30,.37,.62,1);bg.inputs[1].default_value=.62 if day else .44;bs.inputs['Base Color'].default_value=(.026,.19,.22,1) if day else (.045,.107,.175,1)
 scene.render.filepath=str(Path(os.environ['HARBOR_BAKES'])/(mode+'.png'));bpy.ops.render.render(write_still=True)
