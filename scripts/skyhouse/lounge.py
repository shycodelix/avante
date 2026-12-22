"""Panorama reading corner. Original pleated lantern, throw, tea set and audio."""
ink, walnut = "#221d21", "wood:#6f3d25"
bronze, gold = "brass:#986542", "brass:#d0a062"
clay, ivory = "ceramic:#407d75", "ceramic:#fff2d5"

# Suspend a washi pendant over the existing chair, away from the moving
# blind. The ridges change radius around the bulb and taper to brass rims.
x, z = -7.237, -5.96
pot(ink, x, 3.284, z, .113, .066)
rod(ink, (x, 2.356, z), (x, 3.284, z), .008)
pot(gold, x, 2.30, z, .048, .071)
profile = [.142, .198, .245, .291, .324, .342, .35, .349, .336,
           .318, .283, .242, .199, .158, .12]
for i, (a, b) in enumerate(zip(profile, profile[1:])):
    y = 1.828+i*.034
    tone = ["#ffbc66", "#ffce81", "#ffe4a6", "#fff3c6"][min(i, 13-i, 3)]
    pot("glow:"+tone, x, y, z, a, .034, b/a, sides=24)
    if i % 2 == 0:
        pot(bronze, x, y-.001, z, a+.005, .006, sides=24)
pot(gold, x, 1.812, z, .14, .016)
pot(gold, x, 2.298, z, .13, .024)
# A reading cushion on the diagonal chair, aligned to its slatted back.
yaw = pi/3
box("fabric:#ba583b", -7.307, .834, -5.839, .716, .409, .194, .082, yaw, -.155)
for i in [-1, 1]:
    x = -7.215+i*.158*cos(yaw)
    z = -5.785-i*.158*sin(yaw)
    box("fabric:#edd49c", x, .834, z, .02, .299, .012, .005, yaw, -.155)

# The throw folds over the back near the console end. Its front stops on
# the seat cushion at 57 cm. Keep the sitter's X=-3.35 m completely clear.
course = [(.29, -2.635), (.338, -2.637), (.358, -2.637), (.396, -2.637),
          (.417, -2.638), (.735, -2.641), (.937, -2.663), (.995, -2.725),
          (1.009, -2.808), (.995, -2.912), (.951, -2.973), (.827, -3.006),
          (.637, -3.036), (.595, -3.099), (.581, -3.223), (.578, -3.34)]


def point(i, j):
    y, z = course[j]
    f = i/24
    fold = .012*sin(f*25+j*.3)+.006*cos(f*41+j*.26)
    return (-5.08+.775*f+.04*sin(j*.23), y+.038*(f-.5)+fold,
            z+fold+.045*(f-.5))


for j in range(len(course)-1):
    row = [point(i, k) for k in (j, j+1) for i in range(25)]
    surface("fabric:#c06c3c" if j in [1, 3] else "fabric:#e0c99e", row,
            [(i, i+1, i+26, i+25) for i in range(24)])
for i in range(0, 25, 2):
    x, y, z = point(i, 0)
    rod("fabric:#d5b985", (x, y, z), (x+.009*sin(i), y-.061, z), .003, 5)

# Tea tray sits between the movable journal and the coffee table drop.
# The oval tea pot is 17 cm across and the little cups are 7 cm in diameter.
box(ink, -4.248, .475, -4.73, .46, .010, .30, .004)
box(walnut, -4.248, .488, -4.73, .452, .019, .291, .008)
for z in [-4.864, -4.596]:
    box(gold, -4.248, .499, z, .436, .008, .008)
x, z = -4.292, -4.72
pot(ink, x, .497, z, .066, .015)
oval(clay, x, .573, z, .17, .143, .17)
pot(bronze, x, .633, z, .056, .013)
pot(clay, x, .646, z, .054, .015, .55)
oval(bronze, x, .668, z, .025, .022, .025)
rod(clay, (x-.053, .556, z), (x-.131, .616, z), .018)
for i in range(12):
    def handle(j):
        return (x, .594+.136*sin(j*pi/12), z+.083*cos(j*pi/12))
    rod(bronze, handle(i), handle(i+1), .007, 7)
for z in [-4.791, -4.668]:
    pot(bronze, -4.109, .497, z, .052, .008)
    pot(ivory, -4.109, .505, z, .024, .057, 1.5)
    pot(ink, -4.109, .562, z, .030, .001)

# A slim sound bar sits below the TV and leaves the dynamic screen visible.
box(ink, -4.15, .70, -7.066, 1.98, .108, .109, .02)
for x in [-5.025, -3.275]:
    box(bronze, x, .699, -7.011, .02, .08, .009, .003)
box("glow:#ffb263", -4.15, .701, -7.009, .054, .006, .006)
# Two bookshelf speakers on the receiver cabinet. No overlap with its LED.
for z in [-1.887, -.964]:
    box(walnut, -8.039, 1.067, z, .222, .314, .192, .015)
    box(ink, -7.924, 1.067, z, .014, .293, .169, .006)
    for y, r in [(1.028, .063), (1.152, .026)]:
        rod(bronze, (-7.918, y, z), (-7.911, y, z), r, 16)
        rod(ink, (-7.911, y, z), (-7.904, y, z), r*.84, 16)
