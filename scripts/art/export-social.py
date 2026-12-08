"""Rebuild the coordinated social layouts from exact public source assets.

Usage: python export.py WEBSITE_CHECKOUT OUTPUT_DIRECTORY
This edits the established code-native artwork system, not its raster exports.
Research values and recorded application images are never synthesized.
"""
from functools import lru_cache
from pathlib import Path
import json
import sys
import subprocess

from PIL import Image, ImageDraw, ImageFont, ImageOps

if len(sys.argv) != 3:
    raise SystemExit("Usage: python export.py WEBSITE_CHECKOUT OUTPUT_DIRECTORY")
site = Path(sys.argv[1]).resolve()
kit = Path(sys.argv[2]).resolve()
public = site / "public"
ink, bone, citron = "#111619", "#f4f0e6", "#ffbb78"
resample = Image.Resampling.LANCZOS

@lru_cache(maxsize=None)
def font(style, size):
    if style in {"regular", "italic"}:
        suffix = "normal" if style == "regular" else style
        # Load the same bundled face directly; FreeType supports WOFF2.
        data = str(site / "app/fonts" / f"instrument-serif-latin-400-{suffix}.woff2")
    else:
        weight = 700 if style == "bold" else 500
        data = str(site / "app/fonts" / f"manrope-social-{weight}.ttf")
    return ImageFont.truetype(data, size)

def write(draw,x,y,words,style,size,colour):
    draw.text((int(x),int(y)),words,font=font(style,size),fill=colour,anchor="lt")

def full_plate(size,filename,box,focus=(.5,.5)):
    image=Image.open(public/filename).convert("RGB")
    if box:image=image.crop(box)
    return ImageOps.fit(image,size,resample,centering=focus)

def identity(width,height,banner=False,footer="kushrishi.com",code=False):
    im = full_plate((width,height), "range/relief-1200.webp", None)
    # Set the name on the dark water and keep the survey geometry in a square local frame.
    tint = Image.new("RGBA",im.size,(0,0,0,0))
    fade = ImageDraw.Draw(tint)
    for x in range(width):
        fade.line((x,0,x,height),fill=(5,28,39,round(207 * max(0,1-x/(width*.81))**.6)))
    im = Image.alpha_composite(im.convert("RGBA"),tint).convert("RGB")
    d = ImageDraw.Draw(im)
    js = """import {layouts,locate,traverse} from './components/ranging.ts';
    console.log(JSON.stringify({s:layouts.spread,k:traverse,f:traverse.map(p=>locate(layouts.spread,4,p))}));"""
    survey = json.loads(subprocess.check_output(["node","--disable-warning=MODULE_TYPELESS_PACKAGE_JSON",
        "--experimental-strip-types","--input-type=module","-e",js],cwd=site))
    scale = min(width*(.003 if banner else .0057),height*(.009 if banner else .014))
    centre = .90 if banner else (.84 if code else .72)
    def xy(p):return (round(width*centre + (p["x"]-54)*scale), round(height*.52 + (p["y"]-33)*scale))
    for i,(p,r) in enumerate(zip(survey["s"],survey["f"][12]["ranges"])):
        x,y=xy(p);r*=scale
        d.ellipse((x-r,y-r,x+r,y+r),outline=("#efb981" if i==0 else "#b0c3aa"),width=2)
        d.polygon([(x,y-5),(x+5,y+4),(x-5,y+4)],fill=bone)
    d.line([xy(p) for p in survey["k"]],fill=bone,width=3)
    est=[xy(f["estimate"]) for f in survey["f"]]
    for i in range(0,len(est)-1,2):d.line(est[i:i+2],fill=citron,width=4)
    left=round(width*.055)
    if banner:
        face=font("regular",112)
        bounds=d.textbbox((0,0),"Kush Rishi",font=face,anchor="lt")
        # Centre the visible ink, not the font's ascent box. The lower-left
        # avatar region remains empty; range geometry stays beyond the name.
        x=(width-(bounds[2]-bounds[0]))/2-bounds[0]
        y=(height-(bounds[3]-bounds[1]))/2-bounds[1]
        write(d,x,y,"Kush Rishi","regular",112,bone)
    elif code:
        write(d,left,height*.105,"Kush Rishi","sans",int(height*.053),bone)
        write(d,left,height*.27,"Code &","regular",int(height*.205),bone)
        write(d,left,height*.48,"research.","regular",int(height*.205),bone)
        write(d,left,height*.76,"Source · examples · study results","sans",int(height*.046),bone)
        write(d,left,height*.90,footer,"sans",int(height*.037),bone)
    else:
        write(d,left,height*.13,"Kush Rishi","regular",int(height*.195),bone)
        write(d,left,height*.40,"Geomatics & computing","sans",int(height*.043),bone)
        write(d,left,height*.88,footer,"sans",int(height*.032),bone)
    return im

def project(key,w,h):
    """Keep the subject legible in a small link preview; all numbers come from published records."""
    colors={"capsule":("#112825","#f6f2df","#b6d984"),"tm":("#ebeee2","#172c27","#276351"),
            "mrf":("#3a242d","#fff1de","#f3b6a4"),"asl":("#122d3e","#f7efdd","#9bd8dc")}
    bg,fg,accent=colors[key]
    im=Image.new("RGB",(w,h),bg);d=ImageDraw.Draw(im);left=int(.05*w)
    titles={"capsule":"Capsule Review","tm":"TrueMargin","mrf":"Prediction Diff","asl":"Navigation & Replay"}
    caption={"capsule":"Recorded software · generated test images","tm":"Median Spearman correlation with known error",
             "mrf":"Banking77 · saved classifier outputs","asl":"Whole-process time · one Linux host"}
    write(d,left,h*.075,caption[key],"sans",int(h*.047),accent)
    write(d,left,h*.18,titles[key],"regular",int(h*(.146 if key=="asl" else .17)),fg)
    y=int(h*.46)
    if key=="capsule":
        # Two actual captures from the reopened workspace. The source frame
        # retains its generated-data notice; the note retains exact UI text.
        write(d,left,h*.365,"Review. Save. Reopen.","sans",int(h*.052),fg)
        fh=int(h*.48); fw=round(fh*640/480)
        frame=Image.open(public/"precision/restored-frame.webp").convert("RGB")
        im.paste(frame.resize((fw,fh),resample),(left,int(h*.465)))
        nh=int(h*.62); nw=round(nh*295/310)
        nx=w-left-nw; ny=int(h*.325)
        # A restrained border distinguishes the real white application panel
        # from the dark editorial canvas without adding invented UI chrome.
        d.rectangle((nx-2,ny-2,nx+nw+1,ny+nh+1),outline=accent,width=2)
        note=Image.open(public/"precision/restored-note.webp").convert("RGB")
        im.paste(note.resize((nw,nh),resample),(nx,ny))
        mid=left+fw+int(w*.045)
        cy=int(h*.69)
        d.line((mid,cy,nx-int(w*.035),cy),fill=accent,width=3)
        ax=nx-int(w*.035)
        d.line((ax-12,cy-9,ax,cy,ax-12,cy+9),fill=accent,width=3)
        write(d,mid,h*.74,"Frame, bookmark","sans",int(h*.038),accent)
        write(d,mid,h*.80,"and note retained","sans",int(h*.038),accent)
    elif key=="tm":
        data=json.loads((site/"data/truemargin-publication.json").read_text())
        x0,x1=int(w*.095),int(w*.94);y0,y1=int(h*.46),int(h*.81)
        def yy_value(v):return round(y1-(v+.2)*(y1-y0)/1.2)
        for v,label in ((1,"1.0"),(.5,"0.5"),(0,"0"),(-.2,"−0.2")):
            yy=yy_value(v)
            d.line((x0,yy,x1,yy),fill="#b4c4b6",width=1)
            write(d,left-12,yy-10,label,"sans",int(h*.035),fg)
        for i,(a,b) in enumerate(zip(data["anatomy_spread"],data["anatomy_ice"])):
            x=x0+int((i+.5)*(x1-x0)/10)
            ya,yb=[yy_value(v) for v in (a,b)]
            d.line((x-13,ya,x+13,yb), fill=fg,width=3)
            d.ellipse((x-23,ya-10,x-3,ya+10),fill=accent)
            d.rectangle((x+4,yb-9,x+22,yb+9),fill="#a3492f")
        ky=int(h*.91)
        d.ellipse((left,ky-8,left+20,ky+12),fill=accent)
        write(d,left+30,ky-11,"Registration spread","sans",int(h*.043),fg)
        kx=int(w*.36)
        d.rectangle((kx,ky-7,kx+18,ky+11),fill="#a3492f")
        write(d,kx+29,ky-11,"Inverse consistency","sans",int(h*.043),fg)
        write(d,int(w*.76),ky-11,"10 anatomies","sans",int(h*.043),fg)
    elif key=="mrf":
        for i,(term,idx,color) in enumerate([("card_acceptance","Earlier prediction",accent),("atm_support","Corrected prediction",fg)]):
            xx=left if not i else int(w*.56)
            write(d,xx,y+5,idx,"sans",int(h*.047),color)
            write(d,xx,y+int(h*.12),term,"regular",int(h*.092),fg)
        d.line((left,y-12,w-left,y-12),fill=accent,width=2)
        write(d,left,int(h*.81),"8 changed decisions","sans",int(h*.066),fg)
        write(d,int(w*.56),int(h*.825),"across 1,969 cases","sans",int(h*.049),fg)
    else:
        pairs=json.loads((site/"data/native-performance-publication.json").read_text())["pairs"]
        for i,v in enumerate(pairs):
            x=left+i*int(w*.307);span=int(w*.247)
            write(d,x,y-7,"Pair "+str(v["pair"]),"sans",int(h*.047),fg)
            for j,(field,col) in enumerate([("baseline_wall_seconds","#b0bec2"),("candidate_wall_seconds",accent)]):
                yy=y+int(h*(.11+j*.15));length=int(span*v[field]/4.5)
                d.line((x,yy,x+length,yy),fill=col,width=10)
                write(d,x,yy+13,f"{v[field]:.3f} s","sans",int(h*.051),col)
        write(d,left,int(h*.91),"Baseline above  /  crop-aware replay below","sans",int(h*.044),fg)
    return im

def save(im,path):
    path.parent.mkdir(parents=True,exist_ok=True);im.save(path,optimize=True)
    if path.parent.name=="github" and path.stat().st_size>1000000:raise ValueError(path)
for directory,w,h in [("site",1200,630),("github",1280,640),("linkedin",1200,627)]:
    save(identity(w,h),kit/directory/"home.png")
    for key in ("capsule","tm","mrf","asl"):save(project(key,w,h),kit/directory/(key+".png"))
save(identity(1584,396,banner=True),kit/"linkedin/banner.png")

# The GitHub destination has its own hierarchy rather than a pasted-on label.
save(identity(1200,627,footer="github.com/Kushrishi",code=True),kit/"linkedin/github.png")
save(identity(1280,640,footer="github.com/Kushrishi",code=True),kit/"github/profile.png")
