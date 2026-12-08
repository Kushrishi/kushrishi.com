"""Composite original layered sky and coastal haze behind the transparent, projected Blender scene."""
from PIL import Image,ImageDraw,ImageFilter
from pathlib import Path
import math,random,sys
import numpy as np
from scipy.ndimage import distance_transform_edt,gaussian_filter,binary_closing
out=Path(__file__).resolve().parents[2]/'public/harbor'
for mode in ['day','evening']:
 render=Image.open(Path(sys.argv[1])/(mode+'.png')).convert('RGBA');w,h=render.size;r=random.Random(927)
 day=mode=='day';top=(95,156,178) if day else (56,64,99);end=(252,228,181) if day else (248,173,131)
 sky=Image.new('RGB',(w,h));d=ImageDraw.Draw(sky)
 for y in range(h):
  a=min(1,y/157);d.line((0,y,w,y),fill=tuple(round(s+(e-s)*a) for s,e in zip(top,end)))
 d.ellipse((1034,30,1091,87),fill=(255,241,202))
 for layer in range(4):
  pts=[(-5,153)]
  for x in range(-5,w+10,6):
   y=100+5*layer+11*math.sin(x*.009+layer*.91)+7*math.cos(x*.018+layer)+r.uniform(-1.8,1.8)
   pts.append((x,y))
  pts.extend([(w+10,170),(-5,170)])
  d.polygon(pts,fill=([(184,192,174),(160,179,172),(137,163,158),(118,149,146)] if day else [(174,145,149),(155,133,145),(131,119,136),(112,108,125)])[layer])
 # Baked water pass: shallow tidal shelf, reflected sky and wind-driven capillary ripples.
 arr=np.array(render,dtype=float);rgb=arr[:,:,:3];Y,X=np.indices((h,w));rng=np.random.default_rng(201)
 mask=((rgb[:,:,1]-rgb[:,:,0]>38)&(rgb[:,:,2]-rgb[:,:,1]>1) if day else (rgb[:,:,2]-rgb[:,:,0]>26)&(rgb[:,:,1]-rgb[:,:,0]>9)&(rgb[:,:,0]<59))&(arr[:,:,3]>250)
 dist=distance_transform_edt(binary_closing(mask,iterations=3));depth=1-np.exp(-dist/10);far=np.clip((Y-110)/510,0,1)
 deep=np.array((43,108,124) if day else (47,68,95));shallow=np.array((103,159,158) if day else (73,90,108))
 base=deep[None,None,:]*depth[:,:,None]+shallow[None,None,:]*(1-depth[:,:,None])
 wave=gaussian_filter(rng.normal(size=(h,w)),(.65,5.2));wave/=wave.std()
 sunpath=np.exp(-((X-1063-8*np.sin(Y*.046))/(24+.16*Y))**2)
 reflected=np.exp(-np.maximum(0,Y-118)/170)*(.44 if day else .67)
 base=base*(1-reflected[:,:,None])+np.array(end)*reflected[:,:,None]
 base+=np.maximum(0,wave-.62)[:,:,None]*sunpath[:,:,None]*np.array([52,38,25])
 base+=wave[:,:,None]*(1.9+far[:,:,None]*2.0)
 rim=(np.exp(-((dist-3)/1.8)**2)*.13+np.exp(-((dist-9)/2.6)**2)*.045)*(0.7+0.3*np.sin(X*.15+Y*.09))
 base=base*(1-rim[:,:,None])+np.array((212,225,209))*rim[:,:,None]
 # Keep the shadows from the architectural render in the final water layer.
 lumin=(rgb[:,:,1]-(112 if day else 50));base+=np.clip(lumin,-32,18)[:,:,None]*.8
 rgb[mask]=base[mask];render=Image.fromarray(np.clip(arr,0,255).astype('uint8'))
 sky.paste(render,mask=render.getchannel('A'));sky=sky.filter(ImageFilter.UnsharpMask(radius=.8,percent=55,threshold=5))
 for width in [720,1440]:sky.resize((width,round(h*width/w)),Image.Resampling.LANCZOS).save(out/f'{mode}-{width}.webp',quality=87,method=6)
