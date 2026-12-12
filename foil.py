from pathlib import Path
import numpy as np
from PIL import Image

out=Path('video/public');out.mkdir(exist_ok=True)
rng=np.random.default_rng(83)
Image.fromarray(np.clip(rng.normal(127,50,(510,510)),0,255).astype('uint8')).save(out/'grain.png')
y,x=np.mgrid[-1:1:1200j,-1:1:1200j].astype('f')
def smooth(a,b,k):
    return np.maximum(a,b)+np.maximum(k-abs(a-b),0)**2/(4*k)

def foil(d,name):
    z=np.sqrt(np.maximum(0,d))
    v,u=np.gradient(-z,2/1200)
    a=2/(1+u*u+v*v)
    h,w,r=u*a,v*a,a-1
    t=w+.26*np.sin(4*h+2*r)+.13*np.cos(5*r-2*h)+.12*h
    keys=[-1.6,-1.1,-.96,-.76,-.49,-.23,-.14,-.04,.03,.19,.36,.63,.76,.89,1.13,1.55]
    colors=['252044','8068ff','ecff96','faffff','c8dcff','a395f2','655adc','26254c','0c0923','9374ff','efaeff','fffdf7','c0ffff','7688e0','201355','ff98cf']
    rgb=np.array([list(bytes.fromhex(c)) for c in colors])
    img=np.stack([np.interp(t,keys,c) for c in rgb.T],axis=2)
    light=np.exp(-((h+.51)**2*18+(w+.55)**2*95))+.95*np.exp(-((h-.8)**2*120+(w+.25)**2*15))
    img+=light[:,:,None]*220+np.maximum(0,.32-r)[:,:,None]*110
    img+=rng.normal(0,2,x.shape)[:,:,None]
    Image.fromarray(np.dstack((img.clip(0,255),255*(d>0))).astype('uint8')).save(out/(name+'.png'))

body=.44*(1-(x/.94)**2-((y+.11)/.75)**2)
tail=-1
for i in np.linspace(0,1,70):
    tail=np.maximum(tail,(.31-.289*i)**2-(x+.34+.41*i**2)**2-(y-.375-.51*i)**2)
foil(smooth(body,tail,.13),'bubble')
foil(.22*(1-(np.abs(x/.97)**.68+np.abs(y/.97)**.68)**2.94),'glint')
