"""Listening room. The PC, microphone and live meters stay in the runtime."""
coal, walnut, gold = "#1c1e29", "wood:#995738", "brass:#cc9350"
felt, cyan, blush = "fabric:#2c4352", "glow:#96e5df", "glow:#ffbd85"
# Slatted acoustic diffuser with a woven centre and a continuous warm reveal.
box(coal,6.53,1.67,7.959,4.66,2.926,.075)
for i in range(48):
    x = 4.266+i*.096
    if 5.19 < x < 7.94:
        box(felt,x,1.57,7.894,.094,2.76,.065,.012)
    else:
        depth = .08+.041*((i*13)%5)/4
        box(walnut,x,1.631,7.916-depth/2,.061,2.84,depth,.006)
box(blush,6.53,3.084,7.903,4.56,.027,.027)
box(walnut,6.53,1.86,7.747,4.52,.064,.346,.013)
box(cyan,6.53,1.815,7.607,4.42,.027,.023)
# A record sleeve and a pair of small nearfields on the shelf.
for x in (4.88,8.25):
    box(coal,x,2.107,7.74,.307,.43,.227,.016)
    for y,r in [(2.034,.107),(2.226,.043)]:
        for k,c in enumerate((gold, "#202325", "#4b4d52")):
            rod(c,(x,y,7.63-k*.008),(x,y,7.62-k*.008),r*[1,.91,.33][k],20)
for i in range(11):
    box([gold,coal,"#ab4844","#eaceb5",felt][i%5],5.24+i*.032,2.054,7.74,.029,.324,.306)
# Hand-drawn neon 07 with cut-off caps and mounting shadows.
for path in [[(6.05,2.16),(6.05,2.62),(6.13,2.70),(6.42,2.70),(6.50,2.62),
              (6.50,2.16),(6.42,2.08),(6.13,2.08),(6.05,2.16)],
             [(6.697,2.7),(7.157,2.7),(6.87,2.08)]]:
    for (x,y),(xx,yy) in zip(path,path[1:]):
        for c,z,r in [(coal,7.842,.039),(cyan,7.79,.022)]:
            rod(c,(13.21-x,y,z),(13.21-xx,yy,z),r)
# Keep keycaps, lamps and PC unobstructed. Bridge the original case feet.
box(walnut,8.177,1.142,6.394,.893,.088,.908,.012)
box(coal,7.78,1.141,6.209,.355,.088,.4,.01)
box(walnut,8.226,.577,6.685,.209,1.128,.262,.01)
# Studio headphones on a hook at the end of the shelf.
rod(gold,(5.06,1.867,7.63),(5.06,1.867,7.488),.016)
for i in range(12):
    def bow(j):
        return 5.06+.112*cos(j*pi/12),1.75+.131*sin(j*pi/12),7.534
    rod(coal,bow(i),bow(i+1),.016,8)
for x in (4.951,5.169):
    oval(coal,x,1.728,7.534,.089,.159,.135)
    rod(gold,(x,1.73,7.474),(x,1.73,7.462),.037)
# Matched left channel support under the monitor and keyboard.
box(coal,6.73,1.105,6.314,1.38,.006,.536,.002)
