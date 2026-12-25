"""Genkan. Original relief, joinery, carry bag and ceramic lamp in room metres."""
walnut, ink = "wood:#854d35", "#241f24"
gold, amber = "brass:#cd9153", "glow:#ffd082"
linen, leather = "fabric:#d1b591", "fabric:#873526"

# The entire rack is behind the bench. Keep the elevator seam, controls and
# reachable switch clear. The recessed rail is at 1.87 m.
box(ink, -3.85, 1.54, 7.965, 2.20, 2.76, .07, .012)
for i in range(27):
    box(walnut, -4.89+i*.080, 1.54, 7.916, .054, 2.72, .049)
for x in [-4.93, -2.77]:
    box(amber, x, 1.55, 7.894, .012, 2.72, .021)
box(walnut, -3.85, 2.84, 7.84, 2.24, .089, .218, .014)
box(amber, -3.85, 2.79, 7.769, 2.17, .018, .025)
box(gold, -3.27, 1.87, 7.872, .85, .024, .04)
for x in [-3.58, -3.27, -2.96]:
    rod(gold, (x, 1.87, 7.88), (x, 1.93, 7.75), .012)
    oval(gold, x, 1.93, 7.75, .049, .045, .042)

# A continuous folded profile around the middle peg. Front, hem
# and return are a continuous woven strip. Face normals point outwards.
def scarf(x):
    course = [(1.18, 7.812), (1.48, 7.804), (1.88, 7.796),
              (1.925, 7.775), (1.931, 7.743), (1.90, 7.721),
              (1.66, 7.714), (1.25, 7.697), (1.225, 7.696),
              (1.201, 7.695), (1.16, 7.694), (1.14, 7.693), (1.05, 7.689)]
    def point(i, j):
        y, z = course[j]
        width = .044+.075*min(1, (1.93-y)*3.2)
        return (x+(i/8-1)*width, y+.012*cos(i*.42), z+.011*sin(i*1.24+y))
    for j in range(len(course)-1):
        row = [point(i, k) for k in (j, j+1) for i in range(17)]
        surface(leather if j in [8, 10] else linen, row,
                [(i, i+1, i+18, i+17) for i in range(16)])
    for i in range(0, 17, 2):
        u, y, z = point(i, -1)
        rod(linen, (u, y, z), (u+.005*sin(i), y-.055, z-.006), .003, 5)


scarf(-3.27)

# Lacquered, layered paper relief. A red sun above two cuts of indigo ridge.
box(gold, -4.30, 1.81, 7.855, .95, 1.28, .072, .012)
box(ink, -4.30, 1.81, 7.814, .923, 1.253, .018)
box("fabric:#ecdbb7", -4.30, 1.81, 7.80, .857, 1.186, .017)
oval("#c4482b", -4.42, 1.987, 7.781, .361, .361, .017)
for j, pigment in enumerate(["#426262", "#253341"]):
    z = 7.766-.014*j
    edge = [(-4.674+i*.748/24, 1.78-.18*j+.068*sin(i*.29+3*j)+.025*sin(i*.54), z)
            for i in range(25)]
    surface(pigment, edge+[(x, 1.299, z) for x, _, _ in edge],
            [(i, i+1, i+26, i+25) for i in range(24)], False)

# A leather weekender on the 45 cm high seat. Gussets, zipper and handle.
box(leather, -3.88, .581, 6.885, .412, .262, .222, .052)
box(ink, -3.88, .706, 6.885, .342, .018, .021, .005)
for x in [-3.987, -3.773]:
    box("wood:#50271e", x, .577, 6.771, .026, .206, .012, .005)
    box(gold, x, .668, 6.758, .033, .025, .011, .004)
for z in [6.76, 6.986]:
    path = [(-3.88+.107*cos(pi*i/10), .669+.18*sin(pi*i/10), z)
            for i in range(11)]
    for a, b in zip(path, path[1:]):
        rod(leather, a, b, .009, 7)

# Paper lamp on the back of the entry console. Keep the mail, valet key and
# portable drop position free. Three bent stems in a stoneware bud vase.
x, z = -8.416, 4.979
pot(ink, x, .846, z, .126, .014)
pot(gold, x, .86, z, .103, .025)
pot("ceramic:#396367", x, .885, z, .098, .144, .47)
pot(gold, x, 1.029, z, .022, .091)
pot("glow:#ffe2a0", x, 1.102, z, .164, .251, .76, sides=24)
for y, r in [(1.10, .167), (1.35, .127)]:
    pot(gold, x, y, z, r, .011, sides=24)
pot(gold, x, 1.36, z, .013, .026)
x, z = -8.57, 5.407
pot("ceramic:#dab589", x, .846, z, .071, .17, .76)
pot("ceramic:#dab589", x, 1.016, z, .054, .049, .52)
for i, d in enumerate([-.12, .14, .035]):
    rod(walnut, (x, 1.02, z), (x+.035, 1.54+i*.109, z+d), .005, 6)
    for j in range(5):
        t = .38+.15*j
        oval("fabric:#647455", x+.035*t, 1.02+(.52+i*.109)*t,
             z+d*t+.038*(-1)**j, .038, .044, .104, 0, .58*(-1)**j)
for x in [-7.864, -5.396]:
    box(gold, x, 1.19, 7.768, .041, 2.38, .072)
box(walnut, -6.63, 2.39, 7.799, 2.51, .068, .15, .01)
box(amber, -6.63, 2.366, 7.718, 2.39, .015, .012)
