"""Dining island. The west prep counter remains the R-208 mesh."""
iron, brass, cream = "#191921","brass:#dfa661","ceramic:#f8ebd6"
blue, reed, light = "ceramic:#326168","fabric:#b88753","glow:#ffdb94"

# Pair of hand-spun copper pendants above the bar, clear of seated heads.
for x in (-5.56,-3.55):
    pot(iron,x,3.18,2.08,.086,.17)
    pot(iron,x,2.43,2.08,.01,.8)
    pot(brass,x,2.399,2.08,.06,.14)
    pot(iron,x,2.174,2.08,.299,.25,.242,sides=36)
    pot(brass,x,2.155,2.08,.301,.022,sides=36)
    pot(light,x,2.145,2.08,.294,.009,sides=36)
    oval(light,x,2.144,2.08,.146,.134,.146)
# Breakfast dishes at the two stools. Preserve the rear drop point.
for i,x in enumerate((-5.85,-4.84)):
    box(reed,x,.994,2.419,.687,.008,.414,.003)
    for d in (-1,1):
        box(iron,x+.301*d,.999,2.419,.009,.002,.394)
    pot(iron,x,.998,2.425,.121,.006)
    pot(blue,x,1.004,2.425,.123,.023,1.14, sides=28)
    pot(cream,x,1.027,2.425,.131,.002, sides=28)
    pot(blue,x,1.029,2.425,.052,.072,1.77, sides=24)
    pot(iron,x,1.101,2.425,.084,.002, sides=24)
    pot("ceramic:#a65222",x,1.103,2.425,.08,.001, sides=24)
    for z in (2.351,2.376):
        rod(brass,(x-.155,1.015,z),(x-.252,1.015,z),.009)
    for j in range(2):
        rod("wood:#592319",(x-.176-.019*j,1.025,2.326),(x-.186-.021*j,1.025,2.558),.005)
    pot(cream,x+.216,.998,2.389,.044,.107,1.12)
    pot(iron,x+.216,1.105,2.389,.043,.002)
# Stemware, cork stopper and folded napkins on the small dining table.
box("fabric:#4d6263",-3.75,.761,.881,.584,.006,.738)
for i in range(3):
    box("fabric:#f0dac2",-3.602,.78+i*.027,.747,.198,.027,.239,.012)
for x,z in [(-3.876,1.055),(-3.65,1.054)]:
    pot(brass,x,.764,z,.041,.009)
    pot(brass,x,.773,z,.005,.098)
    pot(cream,x,.871,z,.02,.064,2.69)
    pot(blue,x,.935,z,.047,.002)
pot(blue,-3.898,.764,.78,.066,.186)
pot(blue,-3.898,.95,.78,.066,.065,.45)
pot(brass,-3.898,1.015,.78,.029,.043)
pot("wood:#a87542",-3.898,1.058,.78,.022,.031)
