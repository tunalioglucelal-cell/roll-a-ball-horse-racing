from PIL import Image, ImageDraw, ImageFont, ImageFilter
W,H=1080,1920
F=ImageFont.truetype('/usr/share/fonts/opentype/inter/Inter-Black.otf',76)
items=[('02-aim.png','Kaydır, nişan al, bırak!'),('03-race.png','Deliğe sok, atın koşsun!'),
       ('05-finish.png','Bitişe ilk sen var!'),('04-result.png','Rekorunu kır, meydan oku!'),
       ('01-menu.png','Günlük yarış ve hayalet yarış')]
for i,(f,cap) in enumerate(items,1):
    bg=Image.new('RGB',(W,H),(20,11,5)); d=ImageDraw.Draw(bg)
    # warm glow
    glow=Image.new('RGB',(W,H),(20,11,5)); gd=ImageDraw.Draw(glow); gd.ellipse((-200,-300,W+200,700),fill=(106,56,22)); glow=glow.filter(ImageFilter.GaussianBlur(160)); bg=glow; d=ImageDraw.Draw(bg)
    for x in range(20,W,40): d.ellipse((x-6,24-6,x+6,24+6),fill=(255,210,61) if (x//40)%2==0 else (255,134,198))
    # caption (wrap to 2 lines if needed)
    words=cap.split(); lines=[cap]
    if d.textlength(cap,font=F)>W-120:
        best=None
        for k in range(1,len(words)):
            a,b=' '.join(words[:k]),' '.join(words[k:]); m=max(d.textlength(a,font=F),d.textlength(b,font=F))
            if best is None or m<best[0]: best=(m,[a,b])
        lines=best[1]
    y=80 if len(lines)==2 else 120
    for ln in lines:
        tw=d.textlength(ln,font=F); x=(W-tw)/2
        d.text((x,y+6),ln,font=F,fill=(138,75,0)); d.text((x,y),ln,font=F,fill=(255,210,61)); y+=96
    # screenshot
    sh=Image.open(f).convert('RGB'); sw=int(W*0.80); shh=int(sh.height*sw/sh.width); sh=sh.resize((sw,shh),Image.LANCZOS)
    top=H-shh-40; left=(W-sw)//2
    m=Image.new('L',(sw,shh),0); ImageDraw.Draw(m).rounded_rectangle((0,0,sw,shh),radius=44,fill=255)
    shadow=Image.new('RGBA',(W,H),(0,0,0,0)); ImageDraw.Draw(shadow).rounded_rectangle((left-6,top+10,left+sw+6,top+shh+16),radius=50,fill=(0,0,0,170)); shadow=shadow.filter(ImageFilter.GaussianBlur(18))
    bg=bg.convert('RGBA'); bg.alpha_composite(shadow); bg=bg.convert('RGB')
    ImageDraw.Draw(bg).rounded_rectangle((left-6,top-6,left+sw+6,top+shh+6),radius=50,fill=(255,134,198))
    bg.paste(sh,(left,top),m)
    bg.save(f'screenshot-{i}.png',optimize=True)
    print(i, bg.size)
