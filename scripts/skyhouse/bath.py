"""Hinoki soaking room. Keep the rain head, tap stream and flush animated."""
oak, dark, trim = "wood:#985739", "#17272c", "brass:#e4b977"
opal, moss, salt = "glow:#ffdda5", "ceramic:#28595a", "stone:#c8b9a1"

# Bookmatched limestone at the wet end, with a recessed slatted light well.
for i in range(5):
    z = -1.77+i*.66
    for j in range(3):
        box(salt, 8.976, .56+j*1.015, z, .044, 1.009, .656, .002)
box(dark, 8.94, 1.65, -.12, .044, 2.96, 1.07)
for i in range(18):
    box(oak, 8.896, 1.65, -.61+i*.057, .05, 2.94, .038, .004)
for z in (-.68, .44):
    box(opal, 8.914, 1.65, z, .035, 2.93, .023)
# Countertop amenities, refillable amber dispensers and glazed cups.
def pump(x, y, z, body):
    pot(body,x,y,z,.041,.153)
    pot(body,x,y+.153,z,.041,.024,.48)
    pot(trim,x,y+.177,z,.018,.018)
    pot(dark,x,y+.195,z,.007,.021)
    box(dark,x-.016,y+.218,z,.047,.009,.013,.003)
    pot("ceramic:#ffedc8",x,y+.036,z,.042,.061)

# Elliptical backlit smoked-glass panel above the existing splash guard.
box("stone:#776355", 6.15, 1.49, 1.196, 2.27, 2.5, .038, .012)
for i in range(16):
    box(oak, 6.52+i*.048, 1.62, 1.159, .033, 2.21, .036)
for depth, w, h, m in [(1.14,1.35,1.45,opal),(1.122,1.29,1.39,trim),(1.101,1.254,1.354,"ceramic:#59717b")]:
    # A continuous rim without a live reflection pass.
    ring = [(5.85+w*.5*cos(t*pi/24),1.76+h*.5*sin(t*pi/24),depth) for t in range(48)]
    surface(m, ring, [tuple(range(47,-1,-1))], False)
for x in (5.13,6.56):
    rod(trim,(x,1.19,1.105),(x,2.29,1.105),.038)
    rod(opal,(x,1.27,1.08),(x,2.21,1.08),.029)
box(dark,6.69,.642,.785,.66,.024,.36,.011)
pump(6.49,.654,.844,"ceramic:#8e431d")
pump(6.608,.654,.844,moss)
for i in range(3):
    box("fabric:#f7e9d4",6.84,.68+i*.052,.776,.284,.052,.225,.024)
    box("fabric:#9a866c",6.74,.68+i*.052,.662,.012,.029,.004)
# Heated brass towel rail and a folded hand towel, placed against the wall.
for x in (4.77,5.40):
    rod(trim,(x,.66,-2.035),(x,1.83,-2.035),.019)
    for y in (.71,1.79):
        rod(trim,(x,y,-2.12),(x,y,-2.035),.018)
for i in range(10):
    rod(trim,(4.77,.72+i*.119,-2.035),(5.40,.72+i*.119,-2.035),.011)
for x, width, c in [(5.076,.49,"#eedcc6"),(5.13,.265,"#507779")]:
    y = 1.42 if width>.4 else 1.56
    z = -1.996 if width>.4 else -1.96
    box("fabric:"+c,x,y,z,width,2*(1.82-y),.049,.024)
    for line in (0,.034):
        box("fabric:#cb9f6d",x,2*y-1.74+line,z+.026,width*.91,.011,.002)
box(dark,8.78,1.184,-1.50,.28,.047,.69,.01)
box(opal,8.86,1.155,-1.5,.065,.015,.63)
for k,m in enumerate((moss,"ceramic:#98502e",moss)):
    pump(8.752,1.208,-1.704+k*.19,m)
# Diagonal glints on smoked glass, clipped to the ellipse.
for a,b,shade in [(-.67,-.61,"#68818c"),(-.57,-.37,"#607a84"),(.63,.67,"#6f8588")]:
    glint = []
    for i in range(2):
        for j in range(12):
            u = a+(b-a)*(j if i==0 else 11-j)/11
            v = (1-u*u)**.5*(1 if i else -1)
            glint.append((5.85+.625*(.866*u+.5*v),1.76+.675*(-.5*u+.866*v),1.099))
    surface("ceramic:"+shade,glint,[tuple(range(23,-1,-1))],False)
