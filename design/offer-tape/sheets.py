# The pictures of the services scenes, packed for public/offer (D306). Run here, after the pictures are made:
#   tape.py  -> f00..f11.png     the walking photo: ffmpeg -ss 14.05 -t 3.1 -i ../../public/videos/memory-video.mp4 -vf "crop=1060:712:106:4,fps=4,scale=480:322" p%02d.png
from PIL import Image, ImageFilter
import os
O='../../public/offer/'
def sheet(fr,w,h,name,q,last):
    s=Image.new(fr[0].mode,(w*3,h*4))
    for n,i in enumerate(fr): s.paste(i,(n%3*w,n//3*h))
    s.save(O+name,quality=q,method=6); fr[last].save(O+name.split('-')[0]+'.webp',quality=78,method=6)
    print(name,s.size,os.path.getsize(O+name)//1024,'KB')
sheet([Image.open(f'p{i:02d}.png').convert('RGB') for i in range(1,13)],480,322,'photo-walk.webp',66,11)
# the tape on nothing at all, with its own soft shadow: it stands in front of the sun and on the sea (ride.ts)
T=[]
for n in range(12):
    i=Image.open(f'f{n:02d}.png').convert('RGBA'); a=i.getchannel('A')
    sh=Image.new('L',i.size,0); sh.paste(a.resize((int(i.width*.96),int(i.height*.96))),(int(i.width*.02),int(i.height*.055)))
    sh=sh.filter(ImageFilter.GaussianBlur(11)).point(lambda v:int(v*.42))
    base=Image.new('RGBA',i.size,(19,36,31,0)); base.putalpha(sh); base.alpha_composite(i); T.append(base.resize((560,376),Image.LANCZOS))
sheet(T,560,376,'tape-turn.webp',66,0)
