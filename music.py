"""Fourteen bars at 112.5 BPM. One sixteenth is exactly four video frames."""
import wave
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve

sr=48000
step=6400
length=step*16*14
rng=np.random.default_rng(22)
keys,hook,bass,kit,air=np.zeros((5,length,2))
tau=np.pi*2
sin=np.sin
def time(s): return np.arange(int(s*sr))/sr
def hz(n): return 440*2**((n-69)/12)
def filt(x,f,kind='lowpass',order=2):
    return sosfilt(butter(order,f,kind,fs=sr,output='sos'),x,axis=0)
def add(track,pos,sig,vol,pan=0):
    start=round(step*pos)
    n=min(len(sig),length-start)
    if n<=0:return
    track[start:start+n]+=sig[:n,None]*vol*np.sqrt([1-pan,1+pan])
def env(t,a,d,hold):
    return (1-np.exp(-t/a))*np.exp(-t/d-28*np.maximum(0,t-hold))

chords=[(33,[52,56,59,61,64]),(32,[51,54,59,63]),(37,[52,56,59,63]),(35,[51,54,56,61])]
progression=[0,1,2,3,0,1,2,3,0,1,2,3,0,0]
licks=[[(0,76,3),(3,80,2),(6,83,3),(10,85,4),(15,83,1)],
       [(2,80,4),(7,78,2),(10,75,3),(14,71,2)],
       [(0,73,3),(3,76,2),(6,80,4),(12,76,2),(14,78,2)],
       [(0,78,5),(6,75,2),(9,71,3),(14,73,2)]]
duck=np.ones(length)
for bar,c in enumerate(progression):
    b=bar*16
    root,notes=chords[c]
    # Warm tine chords, with a quiet detuned pair beneath the hammer attack.
    stabs=[(0,13,1)] if bar in (0,8,12,13) else [(0,5,1),(6,3,.77),(11,4,.83)]
    for pos,d,gain in stabs:
        for k,n in enumerate(notes):
            t=time(d*step/sr+.42)
            p=t*tau*hz(n)
            tone=sin(p+1.05*np.exp(-8*t)*sin(2.004*p))+.36*sin(.997*p)+.28*sin(2.003*p)+.12*sin(3*p)
            add(keys,b+pos+k*.032,tone*env(t,.006,.95,d*step/sr),.073*gain,(k-2)*.31)
    # A two-note notification grows into the full melody after the break.
    phrase=licks[c]
    if bar in (0,8):phrase=phrase[:2]
    if bar in (3,11):phrase=phrase[:2]
    if bar==12:phrase=[]
    if bar==13:phrase=[(0,76,2),(3,80,2),(6,81,6)]
    for pos,n,d in phrase:
        t=time(.43+d*step/sr)
        p=hz(n)*tau*(t-.0006*(1-np.exp(-95*t)))+.035*sin(33*t)
        pluck=sin(p+.5*sin(2*p)*np.exp(-14*t))+.32*sin(2.006*p)+.15*sin(3*p)+.1*sin(.5*p)
        add(hook,b+pos,pluck*env(t,.004,.32,d*.118),.138 if bar not in (1,2) else .095,(-1)**pos*.15)
        if bar in (4,5,6,7,10,13):add(hook,b+pos+.035,sin(p*.5)*env(t,.015,.3,d*.115),.082,-.22)
    if bar==12:continue
    line=[(0,0,3),(3,12,1),(6,0,3),(10,7,1.6),(12,12,2),(15,7,1)]
    if bar in (0,8,13):line=[(0,0,7),(10,7,2)]
    if bar in (3,11):line=line[:3]
    for pos,offset,d in line:
        t=time(d*.133+.22)
        p=hz(root+offset)*tau*(t+.0015*(1-np.exp(-122*t)))
        tone=sin(p)+.46*sin(2*p)+.21*sin(3*p)+.12*sin(4*p)*np.exp(-10*t)
        add(bass,b+pos,np.tanh(1.35*tone)*env(t,.003,.63,d*.114),.30)
    kicks=[0,4,8,12] if bar>=4 else [0,6,10]
    if bar in (0,8,13):kicks=[0]
    if bar in (3,11):kicks=[0,6]
    for pos in kicks:
        t=time(.45)
        kick=sin(tau*(49*t+2.85*(1-np.exp(-46*t))+.24*(1-np.exp(-480*t))))
        add(kit,b+pos,kick*env(t,.00036,.107,.29),.75)
        start=(b+pos)*step
        duck[start:start+len(t)]=np.minimum(duck[start:start+len(t)],1-.68*np.exp(-12*t))
    if bar in (0,8,13):continue
    for pos in ([4] if bar in (3,11) else [4,12]):
        t=time(.32)
        noise=filt(rng.normal(size=len(t)),[830,8900],'bandpass')
        clap=sum(np.where(t>delay,np.exp(-np.maximum(t-delay,0)/dur),0) for delay,dur in [(0,.007),(.009,.007),(.021,.047)])
        add(kit,b+pos+.035,noise*clap*.63+sin(1230*t)*np.exp(-33*t),.24)
    for j in range(16):
        if bar in (3,11) and j>9:break
        if j%4==0 or (j%2 and bar<4):continue
        t=time(.26)
        hat=filt(rng.normal(size=len(t)),[6000,12500],'bandpass')
        add(kit,b+j+.09*(j%2),hat*env(t,.001,.048 if j%4==2 else .013,.18),(.087 if j%4==2 else .045)*rng.uniform(.8,1.1),.42*(-1)**j)

# Reverse swells and glassy reply pings, with space left before the last line.
for bar in (1,4,6,8,10,13):
    t=time(1.2)
    add(air,bar*16-9,filt(rng.normal(size=len(t)),[650,5100],'bandpass')*(t/1.2)**3,.072)
for pos,n in [(64,81),(70,80),(76,76),(128,73),(138,76),(148,80),(158,83),(168,88),(192,81),(196,76)]:
    t=time(.32)
    add(air,pos,sin(tau*hz(n)*(t-.003*(1-np.exp(-125*t))))*env(t,.001,.066,.2),.103,.32*(-1)**n)
for j in (1,2,3):
    delay=step*3*j
    air[delay:]+=hook[:-delay,::-1]*(.31**j)
for k in range(2):
    t=time(1.5)
    ir=filt(rng.normal(size=len(t)),[280,6200],'bandpass')*np.exp(-t*4.6)
    ir[:1200]=0
    wet=fftconvolve((hook+keys+.24*kit)[:,k],ir/np.linalg.norm(ir))[:length]
    air[:,k]+=wet*.19
mix=(keys+hook+.84*bass)*duck[:,None]+kit+air
mix=filt(filt(mix,31,'highpass'),15500)
mix=np.tanh(mix*1.65)*.89
mix[-32000:]*=np.cos(np.linspace(0,np.pi/2,32000))[:,None]**2
with wave.open('music.wav','wb') as dst:
    dst.setparams((2,2,sr,length,'NONE','NONE'))
    dst.writeframes((mix*32767).astype('<i2').tobytes())
