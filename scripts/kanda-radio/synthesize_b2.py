"""Original B2 Superstar — procedural in-world radio instrumental.
No samples, downloaded music, voices, models or external assets.
"""
from pathlib import Path
import numpy as np
from scipy.io.wavfile import write
from scipy.signal import butter, sosfilt

SR=44100
BPM=126
BEAT=60/BPM
BARS=16
DURATION=BARS*4*BEAT+1.7
N=int(round(DURATION*SR))
RNG=np.random.default_rng(20261225)
drum=np.zeros((N,2),np.float64)
music=np.zeros_like(drum)
leadbus=np.zeros_like(drum)
fx=np.zeros_like(drum)
kick_times=[]

def tvec(seconds): return np.arange(max(1,int(SR*seconds)))/SR
def freq(n): return 440*2**((n-69)/12)
def env(t,a=.005,release=.06):
    return np.minimum(t/a,1)*np.minimum((t[-1]-t)/release,1)
def put(bus,beat,x,amp=1,pan=0):
    start=int(round(beat*BEAT*SR))
    if start>=N:return
    n=min(len(x),N-start)
    a=np.asarray(x)[:n]
    if a.ndim==1:
        p=np.pi*(np.clip(pan,-1,1)+1)/4
        a=np.column_stack((a*np.cos(p),a*np.sin(p)))
    bus[start:start+n]+=a*amp

def noise_band(t,lo,hi,order=2):
    w=RNG.normal(0,1,len(t))
    return sosfilt(butter(order,[lo,hi],fs=SR,btype='bandpass',output='sos'),w)

def kick():
    t=tvec(.38)
    hz=46+126*np.exp(-t/.021)
    phase=2*np.pi*np.cumsum(hz)/SR
    body=np.tanh(1.45*np.sin(phase))*np.exp(-t/.106)
    click=noise_band(t,1700,7400)*np.exp(-t/.006)
    return (body+.11*click)*env(t,.001,.035)

def snare():
    t=tvec(.24)
    hit=noise_band(t,1100,9500)*(.85*np.exp(-t/.050)+.4*np.exp(-((t-.014)/.004)**2)+.3*np.exp(-((t-.026)/.005)**2))
    tone=np.sin(2*np.pi*(172*t+16*(1-np.exp(-t/.018))))*np.exp(-t/.035)
    return (hit*.72+tone*.24)*env(t,.001,.025)

def hat(opened=False):
    t=tvec(.19 if opened else .072)
    n=noise_band(t,6300,14000,3)
    metallic=sum(np.sin(2*np.pi*h*t) for h in (7931,10481,12473))/3
    return (n*.85+metallic*.12)*np.exp(-t/(.065 if opened else .018))*env(t,.001,.014)

def clap():
    t=tvec(.19)
    n=noise_band(t,1900,8500)
    gate=sum(.75**i*np.exp(-((t-v)/.004)**2) for i,v in enumerate((.002,.013,.025)))+.28*np.exp(-t/.055)
    return n*gate*env(t,.001,.020)

def rim():
    t=tvec(.075)
    return (.66*np.sin(2*np.pi*1100*t)+.3*np.sin(2*np.pi*1547*t))*np.exp(-t/.015)*env(t,.001,.01)

def parking_ping(n,d=.115):
    t=tvec(d)
    f=freq(n)
    return (.8*np.sin(2*np.pi*f*t)+.15*np.sin(2*np.pi*2*f*t))*env(t,.008,.028)

def bass(n,d,accent=1):
    t=tvec(d)
    f=freq(n)
    ph=2*np.pi*f*t
    # Sub plus asymmetrical mid bass, pleasant small-speaker translation.
    raw=.84*np.sin(ph)+.25*np.sin(2*ph+.1)+.14*np.sin(3*ph+.3)+.08*np.sin(4*ph)
    return np.tanh(raw*1.28)*env(t,.012,min(.07,d*.32))*(.88+.12*np.exp(-t/.1))*accent

def keys(n,d,detune=0):
    t=tvec(d)
    f=freq(n)*2**(detune/1200)
    p=2*np.pi*f*t
    # Original additive electric chord tone, no imported waveform.
    signal=.65*np.sin(p)+.19*np.sin(2*p+.18)*np.exp(-t/.65)+.12*np.sin(3*p+.07)*np.exp(-t/.4)+.055*np.sin(5*p)*np.exp(-t/.23)
    return signal*env(t,.034,min(.18,d*.35))*(.6+.4*np.exp(-t/.45))

def pluck(n,d,bright=1):
    t=tvec(d)
    f=freq(n)
    ph=2*np.pi*f*t+0.22*np.sin(2*np.pi*4.8*t)*(1-np.exp(-t/.15))
    wave=.62*np.sin(ph)+.23*np.sin(2*ph+.2)*np.exp(-t/.19)+.16*np.sin(3*ph)*np.exp(-t/.11)+.09*np.sin(5*ph)*np.exp(-t/.06)
    return np.tanh(wave*1.35)*env(t,.006,min(.07,d*.35))*(.60+.40*np.exp(-t/.13))*bright

# Original 4-bar progression: F#m9, Amaj9/E, Dmaj9, C#7(b9);
# voicings emphasize smaller chord movements and a tense last bar.
chords=[
    (42,[57,61,64,68,71]),
    (40,[56,59,61,64,69]),
    (38,[57,61,64,66,69]),
    (37,[56,59,62,65,68]),
]
# Dry drum section and distinct verse/pre-chorus/chorus transitions.
for bar in range(BARS):
    base=bar*4
    if bar==0:
        kicks=[0,2.75]; snares=[]; hats=[1.5,2.5,3.5]
    elif bar==1:
        kicks=[0,1.5,2.75]; snares=[3]; hats=np.arange(0,4,.5)
    elif bar<6:
        kicks=[0,1.5,2.75,3.5] if bar%2==0 else [0,.75,2,3.25]
        snares=[1,3]; hats=np.arange(0,4,.5)
    elif bar<8:
        kicks=[0,1,2,3] if bar==6 else [0,1.5,2,3.5]
        snares=[1,3]; hats=np.arange(0,4,.25)
    else:
        kicks=[0,1,2,3]
        snares=[1,3]; hats=np.arange(0,4,.5)
    for i,b in enumerate(kicks):
        put(drum,base+b,kick(),.84 if bar>=8 else .76,0)
        kick_times.append(base+b)
    for b in snares:
        put(drum,base+b,snare(),.48,0)
        put(drum,base+b+.012,clap(),.22,-.29)
        put(drum,base+b-.006,clap(),.20,.30)
    for i,b in enumerate(hats):
        pan=-.34 if i%2==0 else .25
        gain=(.15 if bar>=8 else .12)*([.72,1,.64,.91][i%4])
        put(drum,base+float(b)+(0.025 if i%2 else 0),hat(),gain,pan)
    if bar>=8:
        for b in (.5,1.5,2.5,3.5):
            put(drum,base+b,hat(True),.11, .45 if b<2 else -.45)
    if bar in (3,5,11,15):
        for i,b in enumerate((3.25,3.5,3.75)):
            put(drum,base+b,rim(),.21*(-.09*i+1),(-1)**i*.48)

    root,voicing=chords[bar%4]
    # Chord bed, interlocked stab rhythm after the drop.
    patterns=([(0,3.72)] if bar<2 else
              [(0,1.52),(2.0,1.48)] if bar<6 else
              [(0,3.7)] if bar<8 else
              [(0,.55),(.75,.53),(1.75,.65),(2.5,.56),(3.25,.57)])
    gain=.084 if bar<2 else .10 if bar<6 else .13 if bar<8 else .095
    for b,beats in patterns:
        for j,n in enumerate(voicing):
            d=beats*BEAT
            p=(j-(len(voicing)-1)/2)*.24
            put(music,base+b,keys(n,d,-4),gain, p-.06)
            put(music,base+b+.012,keys(n,d,5),gain*.46,p+.10)
    if bar>=1:
        rhythm=([(0,1.35,0),(2,1.35,12)] if bar<2 else
                [(0,.59,0),(.75,.47,0),(1.5,.43,12),(2.25,.57,0),(3.0,.43,7),(3.5,.35,12)] if bar<6 else
                [(0,.79,0),(1,.79,0),(2,.79,7),(3,.64,12)] if bar<8 else
                [(0,.60,0),(.75,.24,12),(1,.62,0),(1.75,.25,7),(2,.6,0),(2.75,.24,12),(3,.46,0),(3.5,.40,7)])
        # End of last bar has a shorter bass cut then tail.
        for b,d,n in rhythm:
            put(music,base+b,bass(root+n,d*BEAT),.45 if bar>=8 else .38)

# Intro parking sensor cue, custom electronic two-tone sounds.
for beat,n in [(0,85),(.25,85),(.75,80),(3.25,82),(3.58,79),(7.5,85)]:
    put(fx,beat,parking_ping(n),.115,(-1)**int(beat*4)*.50)

verse=[
    [(0.5,73,.35),(1.5,69,.45),(2.75,71,.45)],
    [(0,68,.35),(1.25,73,.62),(2.5,76,.35),(3.25,71,.3)],
    [(.25,69,.38),(1.25,74,.56),(2.75,76,.38)],
    [(.5,68,.36),(1.75,71,.42),(2.75,73,.65)]
]
for k,notes in enumerate(verse):
    for b,n,d in notes:
        put(leadbus,(k+2)*4+b,pluck(n,d*BEAT),.16,-.16)
        put(leadbus,(k+2)*4+b+.375,pluck(n,d*BEAT),.05,.44)

# Build with ascending original four-note call, then a small silence before drop.
for i,(b,n) in enumerate([(24,69),(25,71),(26,73),(27,76),(28,81),(28.75,80),(29.5,76),(30.25,73),(31,74)]):
    put(leadbus,b,pluck(n,.40*BEAT),.19+i*.006,.20*(-1)**i)
# Rising synthesized noise, no sample.
t=tvec(1.45)
sweep=noise_band(t,1000,6500)*np.minimum(t/1.2,1)**2*np.minimum((t[-1]-t)/.035,1)
put(fx,28.65,sweep,.15,.0)

# Original recurring melodic hook + shifted answer.
melody=[
 [(0,73,.42),(.75,78,.51),(1.5,76,.36),(2,73,.36),(2.5,69,.47),(3.25,71,.55)],
 [(0,68,.37),(.5,71,.45),(1.25,73,.55),(2,76,.46),(2.75,71,.28),(3.5,73,.38)],
 [(.25,69,.42),(1,74,.47),(1.75,76,.42),(2.5,78,.28),(3,76,.24),(3.5,74,.35)],
 [(0,68,.31),(.5,68,.31),(1.25,71,.48),(2,72,.40),(2.75,78,.38),(3.5,73,.34)],
 [(0,73,.42),(.75,78,.51),(1.5,76,.36),(2,73,.36),(2.5,69,.47),(3.25,71,.55)],
 [(0,68,.37),(.5,71,.45),(1.25,73,.55),(2,76,.46),(2.75,80,.28),(3.5,78,.38)],
 [(.25,69,.42),(1,74,.47),(1.75,76,.42),(2.5,78,.28),(3,81,.24),(3.5,79,.35)],
 [(0,76,.31),(.5,73,.31),(1.25,71,.48),(2,72,.40),(2.75,73,.30),(3.5,78,.48)]
]
for bar,notes in enumerate(melody,start=8):
    for j,(b,n,d) in enumerate(notes):
        put(leadbus,bar*4+b,pluck(n,d*BEAT),.28, -.12 if j%2==0 else .12)
        put(leadbus,bar*4+b+.015,pluck(n+12,d*BEAT,.7),.075,.31 if j%2==0 else -.31)
        put(leadbus,bar*4+b+.375,pluck(n,d*BEAT),.075,.56 if j%2==0 else -.56)
    # Answering high keys with a small gap; rhythmic stereo decoration.
    if bar%2==1:
        for b,n in [(1.75,85),(2.5,83),(3.25,80)]:
            put(leadbus,bar*4+b,pluck(n,.17),.085,.65)
# End the station demo cleanly with double sensor beep.
put(fx,64.5,parking_ping(85,.115),.09,-.35)
put(fx,64.82,parking_ping(78,.17),.08,.35)

# Per-bus side-chain: leave bright transient clarity and recover smoothly.
gain=np.ones(N)
for b in kick_times:
    st=int(b*BEAT*SR)
    length=min(N-st,int(.20*SR))
    if length>0:
        decay=np.exp(-np.arange(length)/SR/.064)
        gain[st:st+length]*=1-.32*decay
music*=gain[:,None]
leadbus*=((gain*.36)+.64)[:,None]

# A small stereo room from original delays; don't smear bass or kick.
def room(bus, amount=.12):
    out=bus.copy()
    for sec,a,swap in ((.047,.32,True),(.081,.27,False),(.133,.19,True),(.207,.13,False),(.311,.07,True)):
        k=int(sec*SR)
        s=bus[:-k,::-1] if swap else bus[:-k,:]
        out[k:]+=s*(a*amount)
    return out

mix=drum+music+room(leadbus,.72)+room(fx,.42)
# Modest side gain keeps the kick/sub centered and the mono radio mix intact.
mid=mix.mean(axis=1,keepdims=True)
mix=mid+1.68*(mix-mid)
# Remove DC/infra bass and smoothly taper beginning and end.
mix=sosfilt(butter(2,27,fs=SR,btype='highpass',output='sos'),mix,axis=0)
fade=int(.013*SR); mix[:fade]*=np.linspace(0,1,fade)[:,None]
fade=int(.58*SR); mix[-fade:]*=np.linspace(1,0,fade)[:,None]
mix=np.tanh(mix*.95)
peak=np.max(np.abs(mix))
mix*=10**(-1.1/20)/peak
wav=(np.clip(mix,-1,1)*32767).astype(np.int16)
out=Path(__file__).parent/'Parking-Lot-Unit_B2-Superstar_instrumental.wav'
write(out,SR,wav)
rms=np.sqrt(np.mean(mix**2))
print('duration',len(wav)/SR,'samplerate',SR,'stereo',wav.shape[1],'peak_dbfs',20*np.log10(np.abs(mix).max()),'rms_dbfs',20*np.log10(rms),'stereo_correlation',np.corrcoef(mix.T)[0,1])
