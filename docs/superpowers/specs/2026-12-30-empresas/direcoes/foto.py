import bpy, sys, math, os, glob
from mathutils import Vector

A, cena, larg, amostras = sys.argv[-4], sys.argv[-3], int(sys.argv[-2]), int(sys.argv[-1])
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.engine = 'CYCLES'
p = bpy.context.preferences.addons['cycles'].preferences
p.compute_device_type = 'METAL'
p.get_devices()
for d in p.devices: d.use = d.type != 'CPU'
sc.cycles.device = 'GPU'; sc.cycles.samples = amostras; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 10
sc.view_settings.view_transform = 'AgX'
sc.view_settings.look = 'AgX - Medium High Contrast'

def cor(h):
    v = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(((c + .055) / 1.055) ** 2.4 if c > .04 else c / 12.92 for c in v) + (1,)

def mat(tom, rug=.5, metal=0, coat=0):
    m = bpy.data.materials.new('m'); m.use_nodes = True
    for k, v in {'Base Color': cor(tom), 'Roughness': rug, 'Metallic': metal, 'Coat Weight': coat, 'Coat Roughness': .04}.items(): m.node_tree.nodes['Principled BSDF'].inputs[k].default_value = v
    return m

LOUCA, PRETA, ACO, PAPEL, FITA = mat('#F1EEE8', .1, 0, .6), mat('#17171A', .12, 0, .6), mat('#C9CCCF', .26, 1), mat('#F3EFE8', .8), mat('#C2521C', .35)
artes, modelos = {}, {}

def impressa(nome):
    if nome in artes: return artes[nome]
    m = mat('#FFFFFF', .2, 0, .5); t = m.node_tree; n = t.nodes; liga = t.links.new; b = n['Principled BSDF']
    i, uv, mp, vazio, mx = [n.new('ShaderNode' + x) for x in ('TexImage', 'TexCoord', 'Mapping', 'BsdfTransparent', 'MixShader')]
    i.image = bpy.data.images.load(f'{A}/{nome}.png'); i.interpolation = 'Cubic'
    mp.inputs['Scale'].default_value = (1, -1, 1); mp.inputs['Location'].default_value = (0, 1, 0)
    liga(uv.outputs['UV'], mp.inputs[0]); liga(mp.outputs[0], i.inputs['Vector']); liga(i.outputs['Color'], b.inputs['Base Color'])
    liga(i.outputs['Alpha'], mx.inputs[0]); liga(vazio.outputs[0], mx.inputs[1]); liga(b.outputs[0], mx.inputs[2]); liga(mx.outputs[0], n['Material Output'].inputs[0])
    artes[nome] = m
    return m

def material(peca, parte):
    if peca == 'caneca-branca': return LOUCA
    if peca == 'caneca-preta': return PRETA
    if peca == 'garrafa-inox': return ACO
    if peca == 'termica-breu': return PRETA if parte == 'm0' else ACO
    return PAPEL if parte in ('m0', 'm1') else FITA

def peca(nome, x, y, z=0, e=1, giro=0, arte=None):
    if nome not in modelos:
        antes = set(bpy.data.objects)
        bpy.ops.import_scene.gltf(filepath=f'{A}/{nome}.glb'); bpy.context.view_layer.update()
        novos = [o for o in bpy.data.objects if o not in antes]
        modelos[nome] = [(o.data, o.matrix_world.copy(), o.name.split('.')[0]) for o in novos if o.type == 'MESH']
        for o in novos: bpy.data.objects.remove(o)
    raiz = bpy.data.objects.new(nome, None); sc.collection.objects.link(raiz)
    for malha, lugar, parte in modelos[nome]:
        if parte == 'arte' and not arte: continue
        o = bpy.data.objects.new(parte, malha); sc.collection.objects.link(o); o.parent = raiz; o.matrix_local = lugar
        if nome.startswith('caneca'): o.matrix_local.translation.x += .1
        o.material_slots[0].link = 'OBJECT'; o.material_slots[0].material = impressa(arte) if parte == 'arte' else material(nome, parte)
    raiz.location = (x, y, z); raiz.scale = (e,) * 3; raiz.rotation_euler = (0, 0, math.radians(giro))

def caixa(x, y, z, l, p, a, m, giro=0, canto=.012):
    bpy.ops.mesh.primitive_cube_add(size=1, location=(x, y, z + a / 2)); o = bpy.context.object
    o.scale = (l, p, a); bpy.ops.object.transform_apply(location=False, rotation=False, scale=True); o.rotation_euler[2] = math.radians(giro)
    b = o.modifiers.new('b', 'BEVEL'); b.width = canto; b.segments = 4; o.data.materials.append(m)
    return o

def plano(m, tam, loc=(0, 0, 0), rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_plane_add(size=tam, location=loc, rotation=rot); bpy.context.object.data.materials.append(m)

def ciclorama(m, atras, r):
    curva = [(-14, 0), (atras - r, 0)] + [(atras - r + math.sin(i / 24 * math.pi / 2) * r, r - math.cos(i / 24 * math.pi / 2) * r) for i in range(1, 25)] + [(atras, 14)]
    malha = bpy.data.meshes.new('f'); malha.from_pydata([(x, y, z) for y, z in curva for x in (-20, 20)], [], [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(len(curva) - 1)])
    for q in malha.polygons: q.use_smooth = True
    malha.materials.append(m); sc.collection.objects.link(bpy.data.objects.new('f', malha))

def mirar(o, de, para):
    sc.collection.objects.link(o); o.location = de; o.rotation_euler = (Vector(para) - Vector(de)).to_track_quat('-Z', 'Y').to_euler()

def camera(de, para, lente, f, foco, dx=0, dy=0):
    c = bpy.data.cameras.new('c'); o = bpy.data.objects.new('c', c); mirar(o, de, para)
    c.lens = lente; c.shift_x = dx; c.shift_y = dy; c.dof.use_dof = True; c.dof.aperture_fstop = f
    c.dof.focus_distance = (Vector(foco) - Vector(de)).dot((Vector(para) - Vector(de)).normalized()); sc.camera = o

def sol(de, forca, angulo):
    l = bpy.data.lights.new('s', 'SUN'); l.energy = forca; l.angle = math.radians(angulo); l.color = cor('#FFF3E2')[:3]
    mirar(bpy.data.objects.new('s', l), de, (0, 0, 0))

def softbox(de, para, tam, forca):
    l = bpy.data.lights.new('a', 'AREA'); l.energy = forca; l.size = tam; l.color = cor('#FFF6EA')[:3]
    mirar(bpy.data.objects.new('a', l), de, para)

def mundo(forca, nome, giro):
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; t = w.node_tree
    e, m, c = [t.nodes.new('ShaderNode' + x) for x in ('TexEnvironment', 'Mapping', 'TexCoord')]
    e.image = bpy.data.images.load(glob.glob(f'/Applications/Blender.app/Contents/Resources/*/datafiles/studiolights/world/{nome}.exr')[0])
    m.inputs['Rotation'].default_value[2] = math.radians(giro); t.nodes['Background'].inputs[1].default_value = forca
    t.links.new(c.outputs['Generated'], m.inputs[0]); t.links.new(m.outputs[0], e.inputs[0]); t.links.new(e.outputs[0], t.nodes['Background'].inputs[0])

def madeira(clara, escura):
    m = mat(clara, .38, 0, .15); t = m.node_tree; b = t.nodes['Principled BSDF']; liga = t.links.new
    c, mp, no, r, bp = [t.nodes.new('ShaderNode' + x) for x in ('TexCoord', 'Mapping', 'TexNoise', 'ValToRGB', 'Bump')]
    mp.inputs['Scale'].default_value = (.35, 5, 5)
    for k, v in {'Scale': 2.2, 'Detail': 9, 'Roughness': .62, 'Distortion': .5}.items(): no.inputs[k].default_value = v
    for ponto, onde, tom in zip(r.color_ramp.elements, (.32, .68), (escura, clara)): ponto.position = onde; ponto.color = cor(tom)
    bp.inputs['Strength'].default_value = .08
    liga(c.outputs['Object'], mp.inputs[0]); liga(mp.outputs[0], no.inputs['Vector']); liga(no.outputs[0], r.inputs[0]); liga(r.outputs[0], b.inputs['Base Color']); liga(no.outputs[0], bp.inputs['Height']); liga(bp.outputs[0], b.inputs['Normal'])
    return m

VITRINES = {
    'sol': ('#C2521C', '#EFE3D2', '#A84314', '#E9A53A'),
    'areia': ('#CFC6BA', '#EFEAE2', '#B5A999', '#C2521C'),
    'cinza': ('#CBCBC9', '#F0F0EE', '#A9A9A6', '#C2521C'),
}

if cena == 'mesa':
    plano(madeira('#A9774B', '#7A4E2C'), 30); plano(mat('#B9B2A8', .9), 40, (0, 7, 0), (math.pi / 2, 0, 0))
    peca('caneca-branca', 1.0, -.3, 0, 1, -6, 'azulejo'); peca('caneca-preta', 2.1, .35, 0, 1, 10, 'marcaEscura'); peca('caneca-branca', 3.1, -.2, 0, 1, -14, 'marcaTerra'); peca('garrafa-inox', 1.55, 1.15, 0, 1.5)
    caixa(3.3, 1.7, 0, 1.7, 1.15, .09, mat('#202023', .6), 14); caixa(3.25, 1.68, .09, 1.4, 1.0, .07, mat('#C2521C', .6), 6); peca('termica-breu', 3.35, 1.7, .16, 1.35)
    escuro, claro, terra = mat('#6E655A', .8), mat('#E9E4DA', .8), mat('#C2521C', .7)
    for x, l, a, m in [(-2.6, .28, 1.5, escuro), (-2.3, .24, 1.7, claro), (-2.02, .3, 1.4, terra), (-1.7, .22, 1.62, escuro), (-1.45, .26, 1.55, claro)]: caixa(x, 5.6, .9, l, 1, a, m)
    caixa(-1.2, 5.6, .8, 4.6, 1.2, .1, escuro); caixa(4.9, 5.8, .8, 2.4, 1.2, .1, escuro)
    camera((1.0, -7.6, 1.75), (1.0, 0, .62), 48, 1.6, (1.2, -.65, .4), .005); mundo(.55, 'interior', 60); sol((-.75, -.35, .62), 4.2, 1.2)
    for dx, dz, l, a in [(-5.2, 0, 6, 14), (5.2, 0, 6, 14), (0, 4.8, 4.4, 6), (0, -4.8, 4.4, 6), (0, 0, .12, 3.6), (0, .36, 4.4, .12)]:
        q = caixa(-4.6 + dx, -2.4, 4.4 + dz - a / 2, l, .05, a, escuro, 0, .001); q.visible_camera = q.visible_glossy = False
elif cena in VITRINES:
    fundo, esquerda, meio, direita = [mat(t, .9) for t in VITRINES[cena]]
    ciclorama(fundo, 3.4, 1.4)
    caixa(.55, .9, 0, 1.3, 1.1, .5, esquerda, 0, .02); caixa(2.0, 1.35, 0, 1.5, 1.0, .75, meio, 0, .02); caixa(3.45, .7, 0, 1.25, 1.1, .32, direita, 0, .02)
    peca('caneca-branca', .55, .8, .5, 1, -8, 'azulejo'); peca('garrafa-inox', 1.72, 1.3, .75, 1.5, 0, 'marcaPreta'); peca('termica-breu', 2.28, 1.4, .75, 1.35); peca('caneca-preta', 1.42, -.3, 0, 1, 12, 'marcaEscura')
    peca('caneca-branca', 3.42, .6, .32, 1, -16, 'marca'); peca('caneca-branca', 2.5, -.45, 0, 1, -14, 'marcaTerra'); peca('presente', .42, -.2, 0, .95, 20)
    camera((1.0, -11.5, 3.9), (1.0, 0, .86), 60, 5, (1.8, -.2, .6), -.04, .035); mundo(.32, 'studio', 0); sol((-.62, -.5, .62), 3.4, 1.2)
else:
    ciclorama(mat('#E4E2DE', .4), 16, 4)
    for i in range(9):
        for j in range(2): peca('caneca-branca', .95 + i * .34 + j * 1.18, -.6 + i * 1.12 - j * .1, 0, 1, -10, 'azulejo' if (i + j) % 2 == 0 else 'marcaTerra')
    camera((1.0, -7.4, 2.2), (1.0, 0, .55), 54, 1.1, (1.2, -.95, .4)); mundo(1.05, 'studio', 120); softbox((-5, -1.5, 4.5), (1.5, 0, .3), 3.2, 560)
sc.render.resolution_x = larg; sc.render.resolution_y = int(larg * .44); sc.render.filepath = f'{A}/{cena}.png'
bpy.ops.render.render(write_still=True)
