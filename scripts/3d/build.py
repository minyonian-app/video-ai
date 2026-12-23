"""Pabrik objek 3D seri Makna Positif (Blender/Cycles) -> public/3d/*.webp + src/shared3d/sprites.json

Pasang  : python3.11 -m venv .venv3d && .venv3d/bin/pip install bpy scipy scikit-image fonttools brotli pillow
Jalankan: .venv3d/bin/python scripts/3d/build.py [nama ...] [--samples 48] [--size 640] [--out folder] [--lanjut]
          tanpa nama = semua objek. --lanjut = lewati gambar yang sudah ada (render bisa disambung).

Skala: 1 unit Blender = 100 satuan SVG di src/shared (y dibalik). Kamera ortografik, jadi ukuran dan titik
pusat tiap objek sama dengan versi flat-nya. Warna memakai palet yang sama (SHAPE_COL / LIB_COL).
"""
import bpy, json, math, os, sys, tempfile
import numpy as np
from mathutils import Matrix, Vector, Quaternion

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
args = sys.argv[1:]
def opt(k, d):
    if k in args:
        i = args.index(k); v = args[i + 1]; del args[i:i + 2]; return v
    return d
SAMPLES = int(opt('--samples', 48)); SIZE = int(opt('--size', 640))
OUT = os.path.abspath(opt('--out', os.path.join(ROOT, 'public', '3d')))
resume = '--lanjut' in args
TMP = tempfile.mkdtemp()

# ---------- dasar ----------
def lin(h):
    h = h.lstrip('#'); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c) + (1,)

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'; s.cycles.samples = SAMPLES
    s.cycles.use_denoising = True; s.cycles.denoiser = 'OPENIMAGEDENOISE'
    s.cycles.max_bounces = 8; s.cycles.transparent_max_bounces = 12
    s.cycles.caustics_reflective = s.cycles.caustics_refractive = False
    s.render.film_transparent = True
    s.render.resolution_x = s.render.resolution_y = SIZE
    s.render.image_settings.file_format = 'PNG'; s.render.image_settings.color_mode = 'RGBA'
    s.view_settings.view_transform = 'Standard'
    s.render.use_persistent_data = True
    w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True
    w.node_tree.nodes['Background'].inputs[0].default_value = lin('#DCE9FF')
    w.node_tree.nodes['Background'].inputs[1].default_value = .62
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); s.collection.objects.link(cam)
    cam.data.type = 'ORTHO'; cam.location = (0, 0, 20); s.camera = cam
    # kunci kiri atas (sama dengan kilau flat), isi depan, tepi dingin dari kanan belakang
    def area(loc, size, power, col):
        l = bpy.data.lights.new('l', 'AREA'); l.size = size; l.energy = power; l.color = lin(col)[:3]
        o = bpy.data.objects.new('l', l); s.collection.objects.link(o); o.location = loc
        o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = (-Vector(loc)).to_track_quat('-Z', 'Y')
    area((-5, 6.5, 8), 4.5, 780, '#FFF6EC')
    area((5, -2, 8), 8, 150, '#CFE2FF')
    area((6, 3, -4.5), 4, 620, '#BFD8FF')
    rig = bpy.data.objects.new('rig', None); s.collection.objects.link(rig)
    return rig

def mat(col, rough=.42, sss=.12, coat=.25, metal=0, alpha=1, emit=0):
    m = bpy.data.materials.new('m'); m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']; i = b.inputs
    i['Base Color'].default_value = lin(col); i['Roughness'].default_value = rough
    i['Subsurface Weight'].default_value = sss; i['Subsurface Scale'].default_value = .12
    i['Coat Weight'].default_value = coat; i['Coat Roughness'].default_value = .18
    i['Metallic'].default_value = metal; i['Alpha'].default_value = alpha
    if emit: i['Emission Color'].default_value = lin(col); i['Emission Strength'].default_value = emit
    return m

def glass(col='#EAF4FF', face=.16, edge=.75, rough=.08):
    """Kaca/jeli murah: tembus di tengah, makin padat di tepi, tanpa refraksi (aman untuk latar transparan)."""
    m = mat(col, rough, 0, 1); nt = m.node_tree; b = nt.nodes['Principled BSDF']
    lw = nt.nodes.new('ShaderNodeLayerWeight'); lw.inputs[0].default_value = .35
    mr = nt.nodes.new('ShaderNodeMapRange'); mr.inputs[3].default_value = face; mr.inputs[4].default_value = edge
    nt.links.new(lw.outputs['Facing'], mr.inputs[0]); nt.links.new(mr.outputs[0], b.inputs['Alpha'])
    return m

def put(o, rig, m=None):
    if o.name not in bpy.context.scene.collection.objects: 
        try: bpy.context.scene.collection.objects.link(o)
        except RuntimeError: pass
    if m: o.data.materials.clear(); o.data.materials.append(m)
    o.parent = rig; return o

def mesh(rig, v, f, m, smooth=True):
    me = bpy.data.meshes.new('x'); me.from_pydata([tuple(map(float, p)) for p in v], [], [tuple(map(int, q)) for q in f]); me.update()
    if smooth: me.shade_smooth()
    return put(bpy.data.objects.new('x', me), rig, m)

def ball(rig, p, r, m, seg=64, sc=(1, 1, 1)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=seg // 2, radius=1)
    o = bpy.context.object; o.data.shade_smooth(); put(o, rig, m)
    o.location = p; o.scale = [r * k for k in sc]; return o

def tube(rig, pts, r, m, cyclic=False, res=10):
    c = bpy.data.curves.new('c', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = r; c.bevel_resolution = res; c.use_fill_caps = True
    s = c.splines.new('POLY'); s.points.add(len(pts) - 1); s.use_cyclic_u = cyclic; s.use_smooth = True
    for q, p in zip(s.points, pts): q.co = (*p, 1)
    o = put(bpy.data.objects.new('t', c), rig, m)
    if not cyclic:
        for p in (pts[0], pts[-1]): ball(rig, p, r, m, 32)
    return o

def lathe(rig, prof, m, seg=96):
    """prof = [(jari-jari, y)] halus; diputar pada sumbu y."""
    v = [(r * math.cos(a), y, r * math.sin(a)) for r, y in prof for a in np.linspace(0, 2 * math.pi, seg, False)]
    f = [(i * seg + j, i * seg + (j + 1) % seg, (i + 1) * seg + (j + 1) % seg, (i + 1) * seg + j) for i in range(len(prof) - 1) for j in range(seg)]
    f += [tuple(range(seg))[::-1], tuple((len(prof) - 1) * seg + j for j in range(seg))]
    o = mesh(rig, v, f, m)
    bpy.context.view_layer.objects.active = o; o.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.normals_make_consistent(); bpy.ops.object.mode_set(mode='OBJECT'); o.select_set(False)
    return o

def rcyl(rig, r, y0, y1, c, m):
    """silinder tegak bersudut membulat, c = radius sudut"""
    a = np.linspace(0, math.pi / 2, 12)
    p = [(r - c + c * math.sin(t), y0 + c - c * math.cos(t)) for t in a] + [(r - c + c * math.cos(t), y1 - c + c * math.sin(t)) for t in a]
    return lathe(rig, [(max(q, 1e-3), y) for q, y in p], m)

def plate(rig, poly, depth, bev, m, z=0, holes=()):
    """bidang datar bertepi membulat dari poligon (outline akhir = poly)"""
    c = bpy.data.curves.new('p', 'CURVE'); c.dimensions = '2D'; c.fill_mode = 'BOTH'
    c.extrude = max(depth / 2 - bev, 0); c.bevel_depth = bev; c.bevel_resolution = 8; c.offset = -bev
    for pl in (poly, *holes):
        s = c.splines.new('POLY'); s.points.add(len(pl) - 1); s.use_cyclic_u = True
        for q, p in zip(s.points, pl): q.co = (p[0], p[1], 0, 1)
    o = put(bpy.data.objects.new('p', c), rig, m); o.location.z = z; return o

def rrect(x, y, w, h, r, n=12):
    r = min(r, w / 2 - 1e-3, h / 2 - 1e-3); out = []
    for cx, cy, a0 in ((x + w - r, y + h - r, 0), (x + r, y + h - r, 90), (x + r, y + r, 180), (x + w - r, y + r, 270)):
        out += [(cx + r * math.cos(math.radians(a0 + 90 * i / n)), cy + r * math.sin(math.radians(a0 + 90 * i / n))) for i in range(n + 1)]
    return out

def circ(r, n=72, x=0, y=0): return [(x + r * math.cos(a), y + r * math.sin(a)) for a in np.linspace(0, 2 * math.pi, n, False)]

def path(start, *segs, n=20):
    """segmen bezier kubik koordinat SVG -> poligon unit Blender"""
    out = []; p0 = np.array(start, float)
    for s in segs:
        p1, p2, p3 = (np.array(s[i:i + 2], float) for i in (0, 2, 4))
        for t in np.linspace(0, 1, n, False): out.append((1 - t) ** 3 * p0 + 3 * (1 - t) ** 2 * t * p1 + 3 * (1 - t) * t * t * p2 + t ** 3 * p3)
        p0 = p3
    return [(p[0] / 100, -p[1] / 100) for p in out]

def puff(rig, poly, k, m, N=150, bump=None):
    """bantal mulus dari siluet: tinggi^2 = k^2 * solusi Poisson di dalam siluet (tanpa lipatan)"""
    from skimage.draw import polygon2mask
    from skimage.measure import marching_cubes
    from scipy.sparse import coo_matrix
    from scipy.sparse.linalg import spsolve
    from scipy.ndimage import gaussian_filter, distance_transform_edt, zoom
    P = np.array(poly); lo = P.min(0) - .12; hi = P.max(0) + .12; h = max(hi - lo) / N
    nx, ny = (np.ceil((hi - lo) / h).astype(int) + 1)
    mk = gaussian_filter(polygon2mask((nx * 3, ny * 3), (P - lo) / h * 3).astype(float), 2)[1::3, 1::3] > .5
    idx = -np.ones(mk.shape, int); idx[mk] = np.arange(mk.sum()); I, J = np.nonzero(mk); n = len(I)
    r, c, d = [np.arange(n)], [np.arange(n)], [np.full(n, 4.)]
    for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        q = idx[I + a, J + b]; g = q >= 0; r.append(np.nonzero(g)[0]); c.append(q[g]); d.append(np.full(g.sum(), -1.))
    u = np.zeros(mk.shape); u[mk] = spsolve(coo_matrix((np.concatenate(d), (np.concatenate(r), np.concatenate(c)))).tocsc(), np.full(n, h * h))
    u = gaussian_filter(np.where(mk, u, -distance_transform_edt(~mk) * h * .35), 1.2)
    H = k * math.sqrt(max(u.max(), 0)); nz = int(2 * (H + .1) / h) + 2; z = (np.arange(nz) - (nz - 1) / 2) * h
    vol = k * k * u[:, :, None] - z[None, None, :] ** 2
    v, f, _, _ = marching_cubes(vol, 0); v = v * h; v[:, 0] += lo[0]; v[:, 1] += lo[1]; v[:, 2] += z[0]
    o = mesh(rig, v, f[:, ::-1], m)
    s = o.modifiers.new('s', 'SMOOTH'); s.factor = .5; s.iterations = 8
    return o

def capsule(rig, r, half, m, m2=None):
    """kapsul mendatar; half = setengah panjang bagian lurus"""
    def side(sgn, mm):
        a = np.linspace(0, math.pi / 2, 24)
        prof = [(r * math.sin(t) + 1e-3, half + r * math.cos(t)) for t in a] + [(r, y) for y in np.linspace(half, 0, 6)[1:]]
        o = lathe(rig, prof, mm); o.rotation_euler = (0, 0, -sgn * math.pi / 2); return o
    side(1, m2 or m); side(-1, m)

def fib(n):
    g = math.pi * (3 - math.sqrt(5))
    for i in range(n):
        y = 1 - 2 * (i + .5) / n; r = math.sqrt(1 - y * y); yield Vector((math.cos(g * i) * r, y, math.sin(g * i) * r))

FONT = None
def text(rig, s, size, depth, m, z):
    global FONT
    if not FONT:
        from fontTools.ttLib import TTFont
        f = TTFont(os.path.join(ROOT, 'public/fonts/plus-jakarta-sans-latin-800-normal.woff2')); f.flavor = None
        FONT = os.path.join(TMP, 'f.ttf'); f.save(FONT)
    c = bpy.data.curves.new('t', 'FONT'); c.body = s; c.size = size; c.extrude = depth; c.align_x = 'CENTER'; c.align_y = 'CENTER'
    c.font = bpy.data.fonts.load(FONT); c.space_character = 1.06
    o = put(bpy.data.objects.new('t', c), rig, m); o.location = (0, 0, z); return o

def tilt(rig, x=0, y=0, z=0): 
    rig.rotation_mode = 'QUATERNION'
    rig.rotation_quaternion = Quaternion((0, 0, 1), math.radians(z)) @ Quaternion((1, 0, 0), math.radians(x)) @ Quaternion((0, 1, 0), math.radians(y))

# ---------- objek ----------
C = dict(cd4='#8FBDF7', cd4D='#5B97E0', vir='#FF9C85', spike='#FF8E70', knob='#FFE3DA', rec='#F4D77E', recK='#FFF3C4', ink='#173A5E', light='#EAF2FB',
         track='#B3C7DC', good='#72E3D3', goodD='#2FB9A6', bad='#FF6B4D', tc='#7ED6A8', tcD='#3FAF7C', bc='#B9A2F5', bcD='#8468DB', ab='#E9D8FF',
         dA='#F4D77E', dB='#72E3D3', rt='#F4A6C8', integ='#FFC38A', prot='#9ADBF0', blood='#F0616A', arv='#FFA27B', prep='#86D0F5', prepI='#3F93C6')

def virus(rig, f, n, col=C['vir'], sp=C['spike'], kn=C['knob']):
    ball(rig, (0, 0, 0), 1, mat(col, .5), 128)
    ms, mk = mat(sp, .5), mat(kn, .35, .2)
    q0 = Quaternion((1, .3, 0), .5)
    for d in fib(26):   # sedikit dan gemuk: tetap terbaca saat virus digambar kecil
        d = q0 @ d; q = d.to_track_quat('Z', 'Y')
        bpy.ops.mesh.primitive_cylinder_add(vertices=32, radius=.075, depth=.5); o = bpy.context.object; o.data.shade_smooth()
        put(o, rig, ms); o.location = d * 1.12; o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = q
        ball(rig, d * 1.38, .165, mk, 32)
    tilt(rig, z=-360 * f / n)

def cell(rig, col, nuc, rec=0, lobes=1, bumps=0):
    # badan jeli: separuh belakang padat, separuh depan tembus pandang supaya inti terlihat di dalam
    L = lambda h, k: '#' + ''.join('%02x' % round(int(h[i:i + 2], 16) * (1 - k) + 255 * k) for i in (1, 3, 5))
    back = mat(L(col, .22), .8, 0, 0, emit=.2)
    o = ball(rig, (0, 0, 0), .985, back, 128)
    me = o.data; import bmesh
    b = bmesh.new(); b.from_mesh(me); bmesh.ops.delete(b, geom=[v for v in b.verts if v.co.z > .02], context='VERTS'); b.to_mesh(me); b.free()
    g = glass(col, .2, .9, .3); ball(rig, (0, 0, 0), 1, g, 128)
    mn = mat(nuc, .5, 0, emit=.1)
    if lobes == 1: ball(rig, (.15, -.13, .1), .43, mn, 96, (1, 1, .95))
    else:
        ball(rig, (-.2, -.13, .12), .36, mn, 96); ball(rig, (.25, -.25, .12), .32, mn, 96)
    mb = mat(col, .5)
    if bumps:
        for d in fib(bumps):
            o = ball(rig, d * 1.03, .11, mb, 32); o.visible_shadow = False; bpy.context.view_layer.update()
            b = bmesh.new(); b.from_mesh(o.data); bmesh.ops.delete(b, geom=[v for v in b.verts if (o.matrix_world @ v.co).length < .985], context='VERTS'); b.to_mesh(o.data); b.free()
    if rec > .01:
        mr, mk = mat(C['rec'], .45), mat(C['recK'], .35, .2); q0 = Quaternion((1, .4, 0), .7)
        for d in fib(40):
            d = q0 @ d; L = .2 * rec
            if d.z > .82: continue   # jaga inti tetap terbaca
            o = tube(rig, [d * 1.03, d * (1 + L)], .034, mr); o2 = ball(rig, d * (1 + L + .02), .075 * (.35 + .65 * rec), mk, 32); o.visible_shadow = o2.visible_shadow = False

def antibody(rig, col=C['ab'], col2='#C9AEF5'):
    m = mat(col, .45, .2); m2 = mat(col2, .45, .2)
    for s in (-1, 1):
        tube(rig, [(s * .055, -.5, 0), (s * .055, -.04, 0), (s * .09, .06, 0), (s * .4, .47, 0)], .075, m)
        tube(rig, [(s * .24, .1, .05), (s * .52, .44, .05)], .062, m2)
        ball(rig, (s * .4, .47, 0), .1, m, 48)
    tilt(rig, -8, 22)

def dna(rig):
    mA, mB, mr = mat(C['dA'], .4), mat(C['dB'], .4), mat('#F3F8FF', .5)
    P = lambda t, ph: (-1.5 + 3 * t, .36 * math.sin(t * 6 * math.pi + ph), .36 * math.cos(t * 6 * math.pi + ph))
    ts = np.linspace(0, 1, 160)
    for ph, m in ((0, mA), (math.pi, mB)): tube(rig, [P(t, ph) for t in ts], .066, m)
    for i in range(19):
        t = (i + .5) / 19; a, b = Vector(P(t, 0)), Vector(P(t, math.pi)); c = (a + b) / 2
        tube(rig, [a, c], .034, mA, res=6); tube(rig, [c, b], .034, mB, res=6)
    tilt(rig, 0, 0)

def clump(rig, balls, m, N=120):
    """gumpalan protein: medan metaball -> marching cubes"""
    from skimage.measure import marching_cubes
    ax = np.linspace(-1.25, 1.25, N); X, Y, Z = np.meshgrid(ax, ax, ax, indexing='ij'); F = np.zeros_like(X)
    for x, y, z, r in balls: F += np.exp(-3.2 * ((X - x) ** 2 + (Y - y) ** 2 + (Z - z) ** 2) / r ** 2)
    v, f, _, _ = marching_cubes(F, math.exp(-3.2)); return mesh(rig, v * (ax[1] - ax[0]) - 1.25, f[:, ::-1], m)

def enzyme(rig, kind):
    # tiap enzim punya siluet sendiri, takik kerja menghadap kanan (sama seperti versi flat)
    if kind == 'rt':      # "tangan": telapak kiri, jari atas, jempol bawah
        B = [(-.42, 0, 0, .42), (-.3, .42, .05, .34), (-.28, -.44, .05, .34), (.1, .56, 0, .31), (.44, .44, .08, .27), (.68, .24, 0, .18), (.08, -.56, 0, .3), (.4, -.46, .1, .24), (-.62, .26, .1, .22), (-.6, -.28, .15, .22), (-.05, .02, -.12, .26)]; m, d = C['rt'], '#D9729F'
        D = [(-.42, .08, .36, .15), (-.22, .5, .33, .11), (.34, .5, .28, .09), (-.16, -.48, .33, .12)]
    elif kind == 'integrase':  # empat cuping simetris dengan celah tengah
        B = [(-.38, .34, 0, .4), (-.38, -.34, 0, .4), (.3, .5, 0, .32), (.3, -.5, 0, .32), (-.58, 0, .05, .28), (.62, .36, .06, .2), (.62, -.36, .06, .2), (-.05, .66, .05, .2), (-.05, -.66, .05, .2)]; m, d = C['integ'], '#E8924A'
        D = [(-.4, .36, .37, .13), (-.4, -.36, .37, .13), (.34, .52, .28, .1), (.34, -.52, .28, .1)]
    else:                 # dimer: dua cuping besar, "tutup" di depan, terowongan di tengah
        B = [(-.36, .4, 0, .4), (-.36, -.4, 0, .4), (.16, .56, 0, .32), (.16, -.56, 0, .32), (.5, .36, 0, .24), (.5, -.36, 0, .24), (.66, .13, .06, .13), (.66, -.13, .06, .13), (-.7, .1, .05, .22), (-.7, -.12, .05, .22), (-.55, .68, 0, .18), (-.55, -.68, 0, .18)]; m, d = C['prot'], '#4FA9CC'
        D = [(-.38, .42, .37, .13), (-.38, -.42, .37, .13), (.18, .58, .29, .1), (.18, -.58, .29, .1)]
    clump(rig, B, mat(m, .4, .2))
    for x, y, z, r_ in D: ball(rig, (x, y, z), r_, mat(d, .45, .2), 48)
    tilt(rig, -10, 14)

def microbe(rig):
    m = mat('#C7A6E8', .45, .2); d = mat('#9B73C9', .5); h = mat('#B08BD8', .5)
    aa = np.linspace(0, math.pi, 60); o = lathe(rig, [(.46 * math.sin(t) + 1e-3, (-.38 if t < math.pi / 2 else .38) - .46 * math.cos(t)) for t in aa], m); o.rotation_euler = (0, 0, -math.pi / 2)
    spots = ((-.5, -.04, .1), (-.24, .2, .07), (-.13, -.17, .12), (.17, .08, .08), (.36, -.2, .06), (.52, .1, .11))
    for i in range(7):
        x = -.54 + i * .18
        for k in range(8):
            a = 2 * math.pi * (k + (i % 2) * .5) / 8; v = Vector((0, math.cos(a), math.sin(a))); b = Vector((x, 0, 0))
            if v.z > .3: continue   # muka depan bersih supaya bintik terbaca
            tube(rig, [b + v * .43, b + v * .53 + Vector((.02, 0, 0)), b + v * .62 + Vector((.05, 0, 0))], .024, h, res=5)
    for x, y, r in spots:
        ball(rig, (x, y, math.sqrt(max(.46 ** 2 - y * y, 0)) - .03), r, d, 48, (1, 1, .4))
    tilt(rig, 8, -14)

def caps(rig, f, n):
    capsule(rig, .45, .6, mat(C['good'], .22, .1, .8), mat(C['light'], .22, .1, .8))
    o = lathe(rig, [(.462, -.012), (.47, .0), (.47, .5), (.462, .512)], mat(C['good'], .22, .1, .8)); o.rotation_euler = (0, 0, math.pi / 2); o.location.x = .02
    tilt(rig, 12, -20, -360 * f / n)

def pill(rig, w, h, r, d, m):
    """tablet padat: penampang elips membulat"""
    k = 1.0
    return plate(rig, rrect(-w / 2, -h / 2, w, h, r), d, d * .42, m)

def tablet(rig, f, n):
    puff(rig, rrect(-.6, -.3, 1.2, .6, .3), 1.35, mat(C['arv'], .55, .2, .08))
    tube(rig, [(0, -.15, .262), (0, 0, .29), (0, .15, .262)], .026, mat('#D9703F', .7, 0, 0))
    tilt(rig, 14, -20, -360 * f / n)

def prep(rig, f, n):
    pill(rig, 1.6, .68, .3, .44, mat(C['prep'], .5, .2, .1))
    text(rig, 'PrEP', .37, .012, mat(C['prepI'], .6, 0, 0), .222)
    tilt(rig, 14, -18, -360 * f / n)

def blister(rig, taken):
    pl = [(x, -y) for x, y in rrect(-1.4, -.92, 2.8, 1.84, .26)]
    plate(rig, pl[::-1], .07, .03, mat('#C3D3E4', .3, 0, .4, .35))
    dome = glass('#EAF4FF', .12, .7); torn = mat('#7F97B0', .7, 0, 0)
    for i in range(6):
        x, y = -.84 + (i % 3) * .84, .42 - (i // 3) * .84
        if i >= taken:
            o = puff(rig, rrect(-.3, -.15, .6, .3, .15), 1.35, mat(C['arv'], .55, .2, .08), 90); o.location = (x, y, .16)
            tube(rig, [(x, y - .08, .295), (x, y, .31), (x, y + .08, .295)], .014, mat('#D9703F', .7, 0, 0))
            o = puff(rig, rrect(-.38, -.27, .76, .54, .2), 1.5, dome, 90); o.location = (x, y, .05)
        else:
            plate(rig, rrect(x - .38, y - .27, .76, .54, .2), .03, .012, mat('#E3ECF5', .4, 0, .3), .045)
            plate(rig, rrect(x - .32, y - .21, .64, .42, .16), .03, .012, torn, .056)
    tilt(rig, -16, 14)

def bottle(rig):
    rcyl(rig, .7, -.88, .56, .16, glass(C['good'], .72, 1, .25))
    rcyl(rig, .66, -.84, .52, .14, mat(C['good'], .5, .2))
    # label melingkar + dua baris abu, tutup bergerigi
    lb = lambda y0, y1, a0, a1, r, m: mesh(rig, [(r * math.sin(a), y, r * math.cos(a)) for y in (y0, y1) for a in np.linspace(a0, a1, 48)], [(i, i + 1, i + 49, i + 48) for i in range(47)], m)
    lb(-.5, .2, -1.15, 1.15, .708, mat(C['light'], .6, 0, 0))
    g1 = mat('#A9BBD0', .7, 0, 0)
    lb(-.07, .04, -.5, .55, .714, g1); lb(-.29, -.18, -.5, .12, .714, g1)
    mc = mat(C['goodD'], .45); rcyl(rig, .62, .58, .92, .07, mc)
    for i in range(36):
        a = 2 * math.pi * i / 36; tube(rig, [(.62 * math.cos(a), .66, .62 * math.sin(a)), (.62 * math.cos(a), .84, .62 * math.sin(a))], .022, mc, res=4)
    tilt(rig, 16, -14)

def syringe(rig, fill):
    g = bpy.data.objects.new('g', None); put(g, rig); g.rotation_euler = (0, 0, -math.pi / 2)
    tr = mat(C['track'], .4)
    # sumbu y lokal = arah jarum
    rcyl(g, .27, -.96, .58, .1, glass('#E6F1FF', .14, .85))
    L = max(.06, 1.42 * fill)
    # cairan di ujung jarum, piston di belakangnya
    rcyl(g, .225, .52 - L, .52, .05, mat(C['good'], .25, .2, .6))
    top = .52 - L
    rcyl(g, .232, top - .12, top, .03, mat(C['ink'], .5))
    y0 = max(-1.5, top - 1.3); rcyl(g, .07, min(y0, -1.12), top - .1, .02, tr)
    rcyl(g, .27, min(y0, -1.12) - .08, min(y0, -1.12), .035, tr)
    rcyl(g, .4, -1.02, -.93, .04, tr); rcyl(g, .13, .56, .78, .05, tr)
    rcyl(g, .028, .75, 1.5, .01, mat('#D5DEE8', .2, 0, 0, .8))
    for i in range(6):
        y = -.7 + i * .2; tube(g, [(.12 * math.sin(a) * 2.27, y, .275 * math.cos(a)) for a in np.linspace(.25, 1.0 if i % 2 else .8, 8)], .009, mat('#7C93AB', .6, 0, 0), res=3)
    tilt(rig, 0, -10)   # ujung jarum tetap di titik yang sama dengan versi flat

def drop(rig):
    p = path((0, -90), (40, -34, 64, -6, 64, 30), (64, 65.3, 35.3, 94, 0, 94), n=60) + [(0, -.94)]
    lathe(rig, [(max(x, 1e-3), y) for x, y in p], mat(C['blood'], .16, .15, 1), 128)

def btube(rig, level):
    a = np.linspace(0, math.pi / 2, 20)
    lathe(rig, [(.34 * math.sin(t) + 1e-3, -.86 - .34 * math.cos(t)) for t in a] + [(.34, y) for y in np.linspace(-.86, 1.15, 8)[1:]], glass('#E6F1FF', .12, .85))
    top = -1.2 + .05 + 2.2 * level
    if level > .02:
        rr = .295; b = -.86; pr = [(rr * math.sin(t) + 1e-3, b - rr * math.cos(t)) for t in a if b - rr * math.cos(t) < top]
        if top > b: pr += [(rr, y) for y in np.linspace(b, top, 8)[1:]]
        lathe(rig, pr, mat(C['blood'], .25, .15, .6))
    rcyl(rig, .42, 1.02, 1.46, .1, mat(C['goodD'], .45))
    tilt(rig, 14)

def shield(rig, rim='#4FCDBB', col=C['good']):
    S = lambda k: [(x * k, (y + .04) * k - .04) for x, y in path((0, -110), (40, -86, 80, -80, 100, -80), (100, 10, 70, 80, 0, 118), (-70, 80, -100, 10, -100, -80), (-80, -80, -40, -86, 0, -110), n=36)]
    def soft(P):   # bulatkan sudut supaya tepi miring bersih
        from scipy.ndimage import gaussian_filter1d
        P = np.array(P); d = np.r_[0, np.cumsum(np.linalg.norm(np.roll(P, -1, 0) - P, axis=1))]; Q = np.vstack([P, P[:1]])
        t = np.linspace(0, d[-1], 400, False); return [tuple(q) for q in gaussian_filter1d(np.c_[np.interp(t, d, Q[:, 0]), np.interp(t, d, Q[:, 1])], 5, axis=0, mode='wrap')]
    S0 = S; S = lambda k: soft(S0(k))
    plate(rig, S(1), .34, .12, mat(rim, .38, .1, .4))
    o = puff(rig, S(.8), .55, mat(col, .35, .15, .4)); o.location.z = .1
    tube(rig, [(-.34, -.02, .44), (-.09, -.29, .46), (.38, .27, .43)], .085, mat('#FFFFFF', .4, .1))
    tilt(rig, -6, 18)

def heart(rig, col=C['bad']):
    puff(rig, path((0, 70), (-110, -2, -86, -76, -40, -76), (-14, -76, 0, -56, 0, -42), (0, -56, 14, -76, 40, -76), (86, -76, 110, -2, 0, 70), n=40), 1.7, mat(col, .3, .15, .6))
    tilt(rig, -4, 12)

def coin(rig):
    a, b = mat('#F4CE5E', .32, .05, .5, .25), mat('#E5B23F', .4, .05, .4, .25)
    plate(rig, circ(.7), .2, .05, a, holes=(circ(.55),)); plate(rig, circ(.57), .12, .02, b)
    plate(rig, rrect(-.09, -.3, .18, .6, .09), .14, .035, a, .05); tilt(rig, -8, 26)

def lock(rig, open_, col=C['goodD']):
    tr = mat('#C3D0DE', .25, 0, .5, .55)
    a = np.linspace(math.pi, 0, 30); dy = .02 if open_ else 0
    pts = [(-.4, .1, 0), (-.4, .6 + dy, 0)] + [(.4 * math.cos(t), .6 + dy + .4 * math.sin(t), 0) for t in a] + ([(.4, .46, 0)] if open_ else [(.4, .1, 0)])
    if open_: 
        an = .85; pts = [(-.4 + (x + .4) * math.cos(an), y + .1, (x + .4) * math.sin(an)) for x, y, z in pts]
    tube(rig, pts, .09, tr)
    plate(rig, rrect(-.7, -.76, 1.4, 1.1, .24), .56, .14, mat(col, .4, .1, .4))
    k = mat(C['ink'], .6, 0, 0); plate(rig, [(.14 * math.cos(t), -.14 + .14 * math.sin(t)) for t in np.linspace(math.radians(-62), math.radians(242), 50)] + [(-.075, -.47), (.075, -.47)], .04, .01, k, .28)
    tilt(rig, 8, -20)

def rusty(col, rust, rough):
    m = mat(col, rough, 0, .4 * (1 - rust), .3 * (1 - rust)); nt = m.node_tree; b = nt.nodes['Principled BSDF']
    if rust <= 0: return m
    N = nt.nodes.new; tc = N('ShaderNodeTexCoord'); no = N('ShaderNodeTexNoise'); no.inputs['Scale'].default_value = 2.6; no.inputs['Detail'].default_value = 3
    mr = N('ShaderNodeMapRange'); c = .7 - .22 * rust; mr.inputs[1].default_value = c; mr.inputs[2].default_value = c + .05
    mx = N('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.inputs[6].default_value = lin(col); mx.inputs[7].default_value = lin('#D98B4A')
    nt.links.new(tc.outputs['Object'], no.inputs['Vector']); nt.links.new(no.outputs[0], mr.inputs[0]); nt.links.new(mr.outputs[0], mx.inputs[0]); nt.links.new(mx.outputs[2], b.inputs['Base Color'])
    return m

def gear(rig, rust=0):
    n = 10; P = []
    for i in range(n):
        a = 2 * math.pi * i / n
        for da, r in ((-.17, .84), (-.13, 1.05), (.13, 1.05), (.17, .84)): P.append((r * math.sin(a + da), r * math.cos(a + da)))
    m = rusty('#B3C7DC', rust, .32)
    plate(rig, P, .36, .05, m, holes=(circ(.3)[::-1],)); plate(rig, circ(.62), .46, .05, rusty('#C8D7E7', rust, .32), holes=(circ(.335)[::-1],)); tilt(rig, -10, 20)

def seed(rig):
    ball(rig, (0, 0, 0), 1, mat('#D9A864', .5, .1), 96, (.38, .48, .32))
    tube(rig, [(.05 * math.sin(math.pi * (1 - (y + .46) / .92)) + .02, y, .33 * math.sqrt(max(0, 1 - (y / .485) ** 2)) - .012) for y in np.linspace(-.44, .44, 24)], .03, mat('#B9803F', .6))
    tilt(rig, 0, 14)

def sprout(rig):
    # tunas; titik asal (0,-30) SVG = pangkal batang, tinggi diatur komponen lewat skala
    m, d = mat(C['tc'], .45, .2), mat(C['tcD'], .45, .2)
    tube(rig, [(.03 * math.sin(3 * t), .3 + .66 * t, 0) for t in np.linspace(0, 1, 20)], .05, m)
    for sx, y, mm, a in ((-1, .93, m, 25), (1, 1.07, d, 25)):
        o = puff(rig, [(.27 * math.cos(t), .14 * math.sin(t) * (1 - .25 * math.cos(t))) for t in np.linspace(0, 2 * math.pi, 80, False)], .95, mm, 90)
        o.location = (sx * .24, y, .02); o.rotation_euler = (math.radians(-18), 0, math.radians(a if sx > 0 else 180 - a))

def one(fn, w, *a): return dict(w=w, n=1, fn=lambda r, i, n: fn(r, *a))
SPEC = {
    'virus': dict(w=330, n=36, roll=1, fn=virus),
    'virus-abu': dict(w=330, n=1, fn=lambda r, i, n: virus(r, 0, 1, '#9AA6BA', '#8E9AAF', '#D5DCE8')),
    'sel-cd4': dict(w=270, n=11, fn=lambda r, i, n: cell(r, C['cd4'], '#4284D6', i / 10)),
    'sel-abu': one(cell, 270, '#B9C3D0', '#7F8DA1'),
    'sel-t': one(cell, 250, C['tc'], C['tcD'], 0, 2, 26),
    'sel-b': one(cell, 250, C['bc'], C['bcD']),
    'antibodi': one(antibody, 150), 'antibodi-ungu': one(antibody, 150, C['bc'], '#9378E3'), 'dna': one(dna, 330),
    'enzim-rt': one(enzyme, 200, 'rt'), 'enzim-integrase': one(enzyme, 200, 'integrase'), 'enzim-protease': one(enzyme, 200, 'protease'),
    'kuman': one(microbe, 210),
    'kapsul': dict(w=230, n=24, roll=1, fn=caps), 'tablet-arv': dict(w=150, n=24, roll=1, fn=tablet), 'tablet-prep': dict(w=185, n=24, roll=1, fn=prep),
    'blister': dict(w=310, n=7, fn=lambda r, i, n: blister(r, i)), 'botol-obat': one(bottle, 220),
    'suntik': dict(w=340, n=31, fn=lambda r, i, n: syringe(r, i / 30)),
    'tetes-darah': one(drop, 210), 'tabung-darah': dict(w=320, n=31, fn=lambda r, i, n: btube(r, i / 30)),
    'perisai': one(shield, 260), 'perisai-abu': one(shield, 260, '#98A5B7', '#B9C3D0'), 'hati': one(heart, 200), 'hati-pink': one(heart, 200, '#F79BC0'), 'hati-hijau': one(heart, 200, C['tc']),
    'koin': one(coin, 170), 'gembok': one(lock, 260, False), 'gembok-buka': one(lock, 260, True), 'gembok-abu': one(lock, 260, False, '#9AA9BC'), 'gembok-abu-buka': one(lock, 260, True, '#9AA9BC'),
    'roda-gigi': dict(w=250, n=11, fn=lambda r, i, n: gear(r, i / 10)), 'biji': one(seed, 130), 'tunas': one(sprout, 260),
}

if __name__ == '__main__':
    from PIL import Image
    import time
    json.dump({k: dict(w=v['w'], n=v['n'], **({'roll': True} if v.get('roll') else {})) for k, v in SPEC.items()}, open(os.path.join(ROOT, 'src/shared3d/sprites.json'), 'w'), indent=1)
    os.makedirs(OUT, exist_ok=True); names = [a for a in args if not a.startswith('-')] or list(SPEC)
    for nm in names:
        sp = SPEC[nm]; kaca = nm.startswith(('suntik', 'tabung', 'blister', 'sel', 'botol')); only = int(os.environ.get('ONLY', -1))
        for i in range(sp['n']):
            if only >= 0 and i != min(only, sp['n'] - 1): continue
            fn = os.path.join(OUT, f'{nm}-{i:02d}.webp' if sp['n'] > 1 else f'{nm}.webp')
            if resume and os.path.exists(fn): continue
            t0 = time.time(); rig = reset(); sp['fn'](rig, i, sp['n']); s = bpy.context.scene; s.cycles.samples = SAMPLES * (2 if kaca else 1)
            s.camera.data.ortho_scale = sp['w'] / 100; s.render.filepath = os.path.join(TMP, 'o.png'); bpy.ops.render.render(write_still=True)
            Image.open(s.render.filepath).save(fn, quality=90, method=6)
            print('OK', nm, i, round(time.time() - t0, 1), flush=True)
