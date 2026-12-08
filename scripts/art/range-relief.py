"""Draw the imaginary terrain for the planar ranging instrument. No geographic data."""
from pathlib import Path
from io import BytesIO
import base64, json
import numpy as np
from scipy.ndimage import gaussian_filter, map_coordinates
from PIL import Image, ImageOps
root=Path(__file__).resolve().parents[2]/'public/range'
root.mkdir(exist_ok=True)
rng=np.random.default_rng(1309);h,w=730,1200
y,x=np.mgrid[:h,:w];u=x/w;v=y/h
def field(n):
    a=rng.standard_normal((n+4,int(n*w/h)+4))
    return map_coordinates(a,[v*(a.shape[0]-4)+1,u*(a.shape[1]-4)+1],order=3,mode='nearest')
bend=field(4)*.035+field(9)*.009
ridge=u*.78+v*.43+bend
mass=np.exp(-((ridge-.57)/.23)**2)
z=mass*(.5+.23*field(4)+.11*field(9)+.063*field(18)+.029*field(36)+.012*field(75)+.005*field(140))
z+=.16*v+.08*u+.095*np.sin(9*u-8*v+field(3))-.25
z=gaussian_filter(z,.9)
dy,dx=np.gradient(z*430)
light=np.array([-.59,-.68,.44]); shade=np.clip((-dx*light[0]-dy*light[1]+light[2])/np.sqrt(1+dx*dx+dy*dy),-1,1)
shadow=np.zeros_like(z)
for offset in range(2,71,3):
    neighbor=np.roll(z,(offset,offset),axis=(0,1))
    occl=(neighbor-z)*390/(1.414*offset)
    occl[:offset]=0;occl[:,:offset]=0;shadow=np.maximum(shadow,occl)
water=z<0; level=np.clip(z,0,1)
# Cool bathymetric ink and warm illuminated ridges use the same synthetic height field.
height=np.clip(.18+.58*level+.50*shade-.27*np.clip(shadow,0,2),0,1)
stops=np.array([0,.24,.53,.78,1])
pigments=np.array([[23,47,51],[46,76,76],[111,133,114],[193,195,149],[237,220,169]])
rock=np.stack([np.interp(height,stops,pigments[:,i]) for i in range(3)],axis=-1)
sea=np.array([12,36,48])+np.clip(1+z*5,0,1)[...,None]*np.array([18,39,35])
rgb=np.where(water[...,None],sea,rock)
cont=np.abs(((z+1)*47+.5)%1-.5)
marks=np.clip(1-cont/np.clip(np.hypot(dx,dy)*.13,.038,.24),0,1)
rgb+=marks[...,None]*np.where(water[...,None],np.array([19,25,22]),np.array([-23,-24,-17]))
grain=rng.normal(0,.6,(h,w,1));rgb=np.clip(rgb+grain,0,255)
im=Image.fromarray(rgb.astype('uint8'))
for width,q in [(1200,77),(660,70),(420,64)]:
    im.resize((width,round(h*width/w)),Image.Resampling.LANCZOS).save(root/f'relief-{width}.webp',quality=q,method=6)
# A narrow display needs a different crop. Ship the small cover in the first response.
for width, quality in [(390, 32), (740, 48)]:
    mobile = ImageOps.fit(im, (width, round(width * 1.06)), centering=(.5, .49), method=Image.Resampling.LANCZOS)
    if width == 390:
        encoded = BytesIO()
        mobile.save(encoded, format="AVIF", quality=quality, speed=5)
        uri = "data:image/avif;base64," + base64.b64encode(encoded.getvalue()).decode()
        (root.parents[1]/"data/coast-mobile.json").write_text(json.dumps(uri) + "\n")
    else:
        mobile.save(root / "coast-740.avif", quality=quality, speed=5)
# Reuse the bathymetric contours for the colophon, without loading the hero twice.
slice_z=z[h//3:h//3+300,:]
distance=np.abs((slice_z*27+.5)%1-.5)
ink=np.clip(1-distance/.09,0,1)*np.clip((u[:300]-.1)*1.65,0,1)
line=np.array([17,41,51])+ink[...,None]*np.array([65,79,65])
Image.fromarray(line.astype('uint8')).resize((840,210),Image.Resampling.LANCZOS).save(root/'coast-lines.webp',quality=73,method=6)
