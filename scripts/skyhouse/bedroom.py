"""Skyhouse suite, metres. The occupant and moving cover remain in home.js."""
walnut, ink, brass = 'wood:#76412b', '#211827', 'brass:#dcaa60'
cream, linen, silk = 'fabric:#fff0d5', 'fabric:#e5cbb2', 'fabric:#1f5857'
cx = 6.30


def cloth(mat, cols, rows, point):
    # Point order winds towards the room. Split the surface only at a seam.
    verts = [point(i / cols, j / rows) for j in range(rows + 1) for i in range(cols + 1)]
    w = cols + 1
    surface(mat, verts, [(k, k+1, k+w+1, k+w) for k in range(w*rows) if k % w < cols])


# Low pile rug under the existing instanced shadows at y=.009.
for i, (inset, pigment) in enumerate(((0, '#5b4040'), (.035, '#bb9767'), (.048, '#714644'),
                                       (.080, '#c99a63'), (.087, '#82635a'))):
    box('fabric:'+pigment, 6.13, -.007+i*.002, -5.61, 3.54-2*inset, .006, 3.18-2*inset)

# Floating reveal above a recessed plinth. Panel stitching continues behind pillows.
box(ink, cx, .065, -6.32, 1.96, .14, 2.22)
box(walnut, cx, .203, -6.32, 2.215, .192, 2.48, .024)
box(brass, cx, .154, -6.32, 2.22, .009, 2.484)
box(walnut, cx, .66, -7.526, 2.257, 1.218, .137, .032)
box(brass, cx, 1.221, -7.452, 2.23, .018, .017)
for i in range(8):
    box(silk, cx+(i-3.5)*.276, .76, -7.414, .274, .88, .118, .043)
box(linen, cx, .368, -6.224, 2.073, .198, 2.209, .062)
box(cream, cx, .458, -6.224, 2.08, .056, 2.217, .026)


def pillow(x, y, z, w, h, d, tilt, mat, seed):
    # A compressed centre, pinched edge and irregular corner creases.
    def power(v):
        return np.sign(v)*abs(v)**.56

    def point(u, v):
        a, b = 2*pi*u, (v-.5)*pi
        r = power(cos(b))
        dx, dz = r*power(cos(a)), -r*power(sin(a))
        pinch = .065*abs(dx)**3*sin(6*a+seed+2*b)
        dy = power(sin(b))*(1-.15*abs(dx*dz)-pinch)
        dy, dz = dy*h/2, dz*d/2
        return x+w*dx/2, y+dy*cos(tilt)+dz*sin(tilt), z+dz*cos(tilt)-dy*sin(tilt)
    cloth(mat, 18, 9, point)


for side in (-1, 1):
    pillow(cx+side*.515, .724, -7.178, .955, .222, .521, 1.11, linen, side)
    pillow(cx+side*.512, .563, -6.89, .936, .195, .498, .121, cream, side+1)
pillow(6.86, .778, -6.978, .671, .207, .316, 1.07, 'fabric:#b76643', 4)


# The active quilt starts at y=.568, z=-5.075. Keep the fitted runner
# beneath that seam and drop only the outer edges towards the floor.
def drape(u, v, layer=0):
    x = (u-.5)*2.24
    z = -5.06-v*1.63
    side = max(0, (abs(x)-.995)/.125)
    end = max(0, 1-v*18)
    folds = .010*sin(11*x+v*3)+.007*sin(25*x-4*v)+.007*cos(13*v+3*x)
    y = .524+folds-.307*side**3-.198*end**3+.068*side*end
    edge = side*sin(33*v+4*x)
    return cx+x+.008*edge, y+layer+.017*edge, z+.011*sin(9*x+v*5)*end


cloth(cream, 32, 23, drape)
# Turn-down fold and ochre piping.
cloth(linen, 32, 5, lambda u,v: drape(u, .79+.21*v, .009+.038*sin(pi*v)**.56))
cloth('fabric:#b58456', 32, 1, lambda u,v: drape(u, .811+.010*v, .035))
cloth(silk, 32, 8, lambda u,v: drape(u, .038+.302*v, .017))
for seam in (.062, .081, .290, .31):
    cloth('fabric:#d2a75e', 32, 1, lambda u,v: drape(u, seam+.008*v, .021))

# Pleated window returns. The centre stays clear for the skyline.
box(brass, 5.55, 3.02, -7.847, 6.64, .042, .053)
for start, width in ((2.22, 1.77), (7.66, 1.22)):
    def curtain(u, v):
        a = 2*pi*(round(width/.197)*u+.05*sin(v*pi+u*3))
        billow = .024*sin(v*pi)
        return start+width*u, .007+v*2.995, -7.839+.067*cos(a)+billow
    cloth('fabric:#ad8771', 54, 4, curtain)

# Drawer inserts, small hardbacks, drinking water, bedding controls.
for i, x in enumerate((4.58, 8.05)):
    box(walnut, x, .328, -6.87, .596, .262, .545, .013)
    box('wood:#995435', x, .33, -6.587, .561, .211, .026, .008)
    box(brass, x, .355, -6.562, .146, .014, .026)
    box(cream, x+.04, .601, -6.648, .201, .04, .132)
    pot(brass, x, .617, -6.92, .068, .057, .39)
    pot(brass, x, .953, -6.92, .209, .011)
    pot(brass, x, 1.231, -6.92, .138, .011)
    if i:
        pot('ceramic:#c8c4af', x+.21, .562, -6.782, .044, .123)
        pot(ink, x+.21, .685, -6.782, .04, .002)
    else:
        box(ink, x-.168, .569, -6.692, .078, .015, .151, .006, .23)
        box('#2b4250', x-.168, .578, -6.692, .067, .004, .137, 0, .23)

# Original brass moon triptych on the east wall and trim clear of the slider.
for j in (-1, 0, 1):
    z = -6.67+j*.456
    box(walnut, 8.964, 1.812, z, .063, 1.23, .435)
    box(brass, 8.925, 1.812, z, .018, 1.184, .402)
    box('#24343e', 8.91, 1.812, z, .017, 1.15, .381)
    for i, tint in enumerate(('#596261', '#40605d', '#284b4c')):
        def ridge(u, v):
            t = u+j
            height = .37-.103*i+.082*cos(3*t+i)+.038*sin(9*t+i)
            return 8.891-i*.004, 1.24+v*height, z+(u-.5)*.378
        cloth(tint, 11, 1, ridge)
oval('brass:#f4c06e', 8.891, 1.985, -6.67, .021, .271, .271)
for y in (.065, 2.466):
    box(brass, 8.048, y, -4.33, .027, .012, 2.112)
