"""Rebuild the coordinated social layouts from exact public source assets.

Usage: python scripts/art/export-social.py WEBSITE_CHECKOUT OUTPUT_DIRECTORY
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
    raise SystemExit("Usage: python scripts/art/export-social.py WEBSITE_CHECKOUT OUTPUT_DIRECTORY")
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

@lru_cache(maxsize=1)
def survey():
    script = """import {layouts,locate,traverse} from './components/ranging.ts';
    console.log(JSON.stringify({stations:layouts.spread,track:traverse,fixes:traverse.map(p=>locate(layouts.spread,4,p))}));"""
    return json.loads(subprocess.check_output(["node","--disable-warning=MODULE_TYPELESS_PACKAGE_JSON",
        "--experimental-strip-types","--input-type=module","-e",script],cwd=site))


def survey_marks(im, origin, scale, colour, highlight, line):
    d = ImageDraw.Draw(im)
    data = survey()
    def xy(p):
        return (round(origin[0] + (p["x"]-54)*scale), round(origin[1] + (p["y"]-33)*scale))
    for station,r in zip(data["stations"],data["fixes"][12]["ranges"]):
        x,y = xy(station)
        radius = r*scale
        d.ellipse((x-radius,y-radius,x+radius,y+radius),outline=colour,width=line)
        d.polygon([(x,y-6),(x+6,y+5),(x-6,y+5)],fill=colour)
    d.line([xy(p) for p in data["track"]],fill=bone,width=line+2)
    est=[xy(f["estimate"]) for f in data["fixes"]]
    for i in range(0,len(est)-1,2):
        d.line(est[i:i+2],fill=highlight,width=line+2)
    x,y=est[12]
    d.ellipse((x-8,y-8,x+8,y+8),outline=highlight,width=line+1)


def identity(w,h):
    # The site share image identifies its owner when viewed outside a profile.
    im = full_plate((w,h), "range/relief-1200.webp", None)
    mask = Image.new("L",(w,1))
    mask.putdata([round(207*max(0,1-x/(w*.81))**.6) for x in range(w)])
    im.paste((5,28,39),(0,0,w,h),mask.resize((w,h)))
    survey_marks(im,(w*.72,h*.52),min(w*.0057,h*.014),"#b0c3aa",citron,2)
    d=ImageDraw.Draw(im)
    write(d,w*.055,h*.13,"Kush Rishi","regular",int(h*.195),bone)
    write(d,w*.055,h*.40,"Geomatics & computing","sans",int(h*.043),bone)
    write(d,w*.055,h*.88,"kushrishi.com","sans",int(h*.032),bone)
    return im


def banner():
    # The footer's contour plate uses source rows 243..543 from the same terrain.
    # Both halves of this panoramic strip therefore meet at the same coordinates.
    size=(1584,396)
    relief=full_plate(size,"range/relief-1200.webp",(0,243,1200,543))
    lines=full_plate(size,"range/coast-lines.webp",None).convert("L")
    lines=lines.point(lambda v: min(255,max(0,(v-37)*5)))
    contours=ImageOps.colorize(lines,"#102c35","#779a85")
    split=round(size[0]*.46)
    im=contours.copy()
    im.paste(relief.crop((split,0,size[0],size[1])),(split,0))
    survey_marks(im,(size[0]*.70,size[1]*.49),9,"#d9dfc2","#f8ba6d",3)
    return im


def featured(w,h,destination):
    # Keep the only words at the optical centre of the phone and desktop crops.
    if destination=="portfolio":
        im=full_plate((w,h),"range/relief-1200.webp",None)
        survey_marks(im,(w*.88,h*.35),h*.013,"#b5c2a2","#f8bd7e",2)
        im=Image.blend(im,Image.new("RGB",(w,h),"#0b2530"),.57)
        word,colour="Portfolio",bone
    else:
        im=Image.new("RGB",(w,h),"#e4e5d7")
        d=ImageDraw.Draw(im)
        script="import {code,replica} from './components/code-correlation.ts'; console.log(JSON.stringify(code.map((_,i)=>replica(i))));"
        rows=json.loads(subprocess.check_output(["node","--disable-warning=MODULE_TYPELESS_PACKAGE_JSON",
            "--experimental-strip-types","--input-type=module","-e",script],cwd=site))
        # Set two of the actual cyclic shifts as a small printer's device.
        # Both complete 15-chip rows fit within the measured card crop.
        cell=round(h*.048)
        start=(w-15*cell)//2
        for row, chips in enumerate([rows[2],rows[6]]):
            y=round(h*.69)+row*cell
            for col,chip in enumerate(chips):
                x=start+col*cell
                d.rectangle((x,y,x+cell-3,y+cell-3),fill="#365d54" if chip>0 else "#bbcab9")
        word,colour="Source code","#163936"
    d=ImageDraw.Draw(im)
    size=int(h*(.24 if destination=="portfolio" else .22))
    d.text((w*.5,h*.51),word,font=font("regular",size),fill=colour,anchor="mm",stroke_width=0)
    return im


def capsule_card(w,h):
    source=Image.open(public/"precision/restored-frame.webp").convert("RGB")
    # Keep the complete source frame number and target, omitting the duplicate
    # status banner. The adjacent caption identifies this as generated data.
    frame=source.crop((0,85,550,424))
    bg=frame.getpixel((2,2))
    im=Image.new("RGB",(w,h),bg)
    width=round(w*.54)
    height=round(width*frame.height/frame.width)
    field=frame.resize((width,height),resample)
    x,y=round(w*.045),round((h-height)*.54)
    im.paste(field,(x,y))
    d=ImageDraw.Draw(im)
    left=round(w*.532)
    write(d,left,h*.171,"Capsule","regular",int(h*.170),bone)
    write(d,left,h*.334,"Review","italic",int(h*.170),bone)
    write(d,left,h*.589,"Review. Save. Reopen.","bold",int(h*.069),bone)
    write(d,left,h*.772,"Generated test image","sans",int(h*.060),"#cee2d5")
    return im

def prediction_card(w,h):
    bg,fg,accent="#3a242d","#fff1de","#f3b6a4"
    im=Image.new("RGB",(w,h),bg)
    d=ImageDraw.Draw(im)
    left=round(w*.080)
    write(d,left,h*.064,"Prediction Diff","regular",int(h*.153),fg)
    d.text((w-left,h*.09),"Banking77",font=font("sans",int(h*.058)),fill=accent,anchor="rt")
    write(d,left,h*.285,"Example correction","bold",int(h*.061),accent)
    # These are the original intent identifiers in the saved Banking77 report.
    write(d,left,h*.374,"card_acceptance","regular",int(h*.092),fg)
    edge=round(w*.507)
    cy=round(h*.420)
    length=round(h*.09)
    tip=round(h*.018)
    d.line((edge-length,cy,edge,cy),fill=accent,width=3)
    d.line([(edge-tip,cy-tip),(edge,cy),(edge-tip,cy+tip)],fill=accent,width=3)
    write(d,w*.555,h*.374,"atm_support","regular",int(h*.092),fg)
    d.line((left,h*.53,w-left,h*.53),fill="#9c7378",width=2)
    write(d,left,h*.577,"8 changed decisions","bold",int(h*.090),fg)
    write(d,left,h*.718,"Overall accuracy unchanged across 1,969 cases","sans",int(h*.069),fg)
    write(d,left,h*.867,"3 corrections · 3 regressions · 2 other changes","sans",int(h*.065),accent)
    return im

def project(key,w,h):
    """Keep the subject legible in a small link preview; all numbers come from published records."""
    if key=="capsule":
        return capsule_card(w,h)
    if key=="mrf":
        return prediction_card(w,h)
    colors={"tm":("#ebeee2","#172c27","#276351"),
            "asl":("#122d3e","#f7efdd","#9bd8dc")}
    bg,fg,accent=colors[key]
    im=Image.new("RGB",(w,h),bg);d=ImageDraw.Draw(im);left=int(.05*w)
    titles={"tm":"TrueMargin","asl":"Navigation & Replay"}
    caption={"tm":"Median Spearman correlation with known error","asl":"Whole-process time · one Linux host"}
    write(d,left,h*.075,caption[key],"sans",int(h*.047),accent)
    write(d,left,h*.18,titles[key],"regular",int(h*(.146 if key=="asl" else .17)),fg)
    y=int(h*.46)
    if key=="tm":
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
    home=featured(w,h,"portfolio") if directory=="linkedin" else identity(w,h)
    save(home,kit/directory/"home.png")
    for key in ("capsule","tm","mrf","asl"):
        save(project(key,w,h),kit/directory/(key+".png"))
save(banner(),kit/"linkedin/banner.png")
save(featured(1200,627,"code"),kit/"linkedin/github.png")
save(featured(1280,640,"code"),kit/"github/profile.png")
