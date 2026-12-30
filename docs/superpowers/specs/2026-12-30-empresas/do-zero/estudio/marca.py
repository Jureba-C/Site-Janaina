import bpy, sys, math, os, glob
import numpy as np
from mathutils import Matrix, Vector

A, pedidas, larg, amostras = sys.argv[-4], sys.argv[-3].split(','), int(sys.argv[-2]), int(sys.argv[-1])
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
os.makedirs(f'{A}/filme', exist_ok=True)
sc.render.engine = 'CYCLES'
p = bpy.context.preferences.addons['cycles'].preferences
p.compute_device_type = 'METAL'
p.get_devices()
for d in p.devices: d.use = d.type != 'CPU'
sc.cycles.device = 'GPU'; sc.cycles.samples = amostras; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 10
sc.view_settings.view_transform = 'AgX'; sc.render.dither_intensity = 0
sc.view_settings.look = 'AgX - Punchy'

def cor(h):
    v = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(((c + .055) / 1.055) ** 2.4 if c > .04 else c / 12.92 for c in v) + (1,)

def mat(tom, rug=.5, metal=0, coat=0):
    m = bpy.data.materials.new('m'); m.use_nodes = True
    for k, v in {'Base Color': cor(tom), 'Roughness': rug, 'Metallic': metal, 'Coat Weight': coat, 'Coat Roughness': .04}.items(): m.node_tree.nodes['Principled BSDF'].inputs[k].default_value = v
    return m

LOUCA, PRETA, ACO, PAPEL, MARCA = mat('#F8F8F6', .07, 0, .5), mat('#111114', .08, 0, .5), mat('#C9CCCF', .26, 1), mat('#F3EFE8', .8), mat('#A9A9A9', .35)
BORRACHA, TECIDO, BRANCA, BREU = mat('#1E1D1C', .8), mat('#EEEBE6', .75), mat('#F8F8F6', .07, 0, .5), mat('#050505', .07, 0, .5)
FOSCA_BRANCA, FOSCA_BREU = mat('#F4F2EE', .85), mat('#050505', .85)
modelos, marcadas, escondidas, canecas = {}, [], [], []

def material(peca, parte):
    n = int(parte[1:]) if parte != 'arte' else 0
    if peca in ('garrafa-inox', 'basica'): return ACO
    if peca == 'termica-breu': return LOUCA if n == 0 else ACO
    if peca == 'caneca-preta': return PRETA
    if peca == 'mousepad-retangular': return BORRACHA if n == 0 else TECIDO
    if peca == 'botton' and n == 1: return ACO
    if peca == 'presente': return PAPEL if n < 2 else MARCA
    return LOUCA

def marcar(o, vaga, plana=False):
    marcadas.append((o, vaga, plana))

def peca(nome, x, y, z=0, e=1, giro=0, vaga=0, tinta=0):
    if nome not in modelos:
        antes = set(bpy.data.objects)
        bpy.ops.import_scene.gltf(filepath=f'{A}/{nome}.glb'); bpy.context.view_layer.update()
        novos = [o for o in bpy.data.objects if o not in antes]
        modelos[nome] = [(o.data, o.matrix_world.copy(), o.name.split('.')[0]) for o in novos if o.type == 'MESH']
        for o in novos: bpy.data.objects.remove(o)
    eixo = .1 if nome.startswith('caneca') else 0
    raiz = bpy.data.objects.new(nome, None); sc.collection.objects.link(raiz)
    for malha, lugar, parte in modelos[nome]:
        if parte == 'arte' and not vaga: continue
        o = bpy.data.objects.new(parte, malha); sc.collection.objects.link(o); o.parent = raiz; o.matrix_local = Matrix.Translation((eixo, 0, 0)) @ lugar
        o.material_slots[0].link = 'OBJECT'; o.material_slots[0].material = material(nome, parte)
        if parte == 'arte': o.visible_camera = o.visible_shadow = o.visible_glossy = o.visible_diffuse = o.visible_transmission = False; marcar(o, vaga)
        elif tinta and (nome == 'presente' and int(parte[1:]) > 1 or nome.startswith('caneca') and parte != 'm0'): o.material_slots[0].material = MARCA; marcar(o, tinta, True)
        elif nome.startswith('caneca') and parte == 'm2': escondidas.append(o)
    raiz.location = (x + eixo * e * math.cos(math.radians(giro)), y + eixo * e * math.sin(math.radians(giro)), z); raiz.scale = (e,) * 3; raiz.rotation_euler = (0, 0, math.radians(giro))
    if nome == 'caneca-branca': canecas.append((raiz, math.radians(giro)))
    return raiz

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
    l = bpy.data.lights.new('s', 'SUN'); l.energy = forca; l.angle = math.radians(angulo); l.color = cor('#FFFCF8')[:3]
    mirar(bpy.data.objects.new('s', l), de, (0, 0, 0))

def softbox(de, para, tam, forca):
    l = bpy.data.lights.new('a', 'AREA'); l.energy = forca; l.size = tam; l.color = cor('#FFFFFF')[:3]
    mirar(bpy.data.objects.new('a', l), de, para)

def mundo(forca, nome, giro):
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; t = w.node_tree
    e, m, c = [t.nodes.new('ShaderNode' + x) for x in ('TexEnvironment', 'Mapping', 'TexCoord')]
    e.image = bpy.data.images.load(glob.glob(f'/Applications/Blender.app/Contents/Resources/*/datafiles/studiolights/world/{nome}.exr')[0])
    m.inputs['Rotation'].default_value[2] = math.radians(giro); t.nodes['Background'].inputs[1].default_value = forca
    t.links.new(c.outputs['Generated'], m.inputs[0]); t.links.new(m.outputs[0], e.inputs[0]); t.links.new(e.outputs[0], t.nodes['Background'].inputs[0])

def bloco(x, y, l, p, a, tom, vaga=0, z=0, giro=0):
    o = caixa(x, y, z, l, p, a, mat(tom, .9), giro, .02)
    if vaga: marcar(o, vaga, True)

FUNDO, CLARA, MEDIA = '#CBCBCB', '#F0F0F0', '#A9A9A9'

def estudio(forca=3.4, atras=3.4):
    ciclorama(mat(FUNDO, .9), atras, 1.4); mundo(.32, 'studio', 0); sol((-.62, -.5, .62), forca, 1.2)

def topo():
    estudio()
    bloco(.55, .9, 1.3, 1.1, .5, CLARA); bloco(2.0, 1.35, 1.5, 1.0, .75, MEDIA); bloco(3.45, .7, 1.25, 1.1, .32, MEDIA, 7)
    peca('caneca-branca', .55, .8, .5, 1, -8, 1); peca('caneca-preta', 1.42, -.3, 0, 1, 12, 2); peca('caneca-branca', 2.5, -.45, 0, 1, -14, 3); peca('caneca-branca', 3.42, .6, .32, 1, -16, 4)
    peca('garrafa-inox', 1.72, 1.3, .75, 1.5, 0, 5); peca('termica-breu', 2.28, 1.4, .75, 1.35, 0, 6); peca('presente', .42, -.2, 0, .95, 20, 0, 7)
    camera((1.0, -11.5, 3.9), (1.0, 0, .86), 60, 5, (1.8, -.2, .6), -.04, .035)
    return .44

def equipe():
    estudio(); bloco(-.55, .55, 1.4, 1.1, .42, CLARA)
    peca('garrafa-inox', -.72, .4, .42, 1.5, 0, 1); peca('caneca-branca', -.02, -.4, 0, 1.12, -4, 2); peca('caneca-preta', 1.12, .12, 0, 1.08, -12, 3)
    camera((.22, -9, 3.1), (.22, 0, .84), 104, 6, (.1, -.6, .5)); return .75

def eventos():
    estudio(); bloco(-.4, .5, 1.45, 1.1, .3, MEDIA, 3)
    peca('termica-breu', -.78, .5, .3, 1.5, 0, 1); peca('caneca-branca', -.12, .36, .3, 1.1, -8, 4); peca('botton', .68, .1, 0, .95, -8, 2); peca('botton', .1, -.62, 0, .74, -14, 2)
    camera((.02, -9, 3.1), (.02, 0, .82), 104, 6, (0, -.3, .5)); return .75

def clientes():
    estudio(); bloco(.42, .55, 1.35, 1.1, .36, MEDIA)
    peca('presente', -.55, -.02, 0, 1.6, 18, 0, 2); peca('caneca-branca', .3, .5, .36, 1.15, -6, 1); peca('caneca-preta', 1.02, -.42, 0, 1.0, -14, 3)
    camera((.3, -9, 3.1), (.3, 0, .74), 102, 6, (0, -.4, .5)); return .75

def sozinha(nome, e, alto, x=0, giro=-10, vaga=1, tinta=0, lente=165):
    estudio(); peca(nome, x, 0, 0, e, giro, vaga, tinta)
    camera((0, -9, 2.6), (0, 0, alto), lente, 11, (0, -.3, .5)); return 1

def fila():
    estudio(3.0, 16)
    for i in range(9):
        for j in range(2): peca('caneca-branca', .95 + i * .34 + j * 1.18, -.6 + i * 1.12 - j * .1, 0, 1, -10, 1 + (i + j) % 2)
    camera((1.9, -7.4, 2.4), (1.9, 0, .72), 74, 2, (1.2, -.95, .4), .0, .0); return .66

TONS = {'azul': ('#1450B4', '#1147A2'), 'verde': ('#1F5C48', '#123D30'), 'laranja': ('#DB5A22', '#C94F1B'), 'vinho': ('#861826', '#741320'), 'amarelo': ('#E39A2C', '#CF861C'), 'preto': ('#3A3C42', '#1E1E20')}
TOM = ['azul']
def misturar(t, para, q):
    a, b = [[int(h[i:i + 2], 16) for i in (1, 3, 5)] for h in (t, para)]; return '#' + ''.join(f'{round(x + (y - x) * q):02X}' for x, y in zip(a, b))
def claro(q): return misturar(TONS[TOM[0]][0], '#FFFFFF', q)
def escuro(q): return misturar(TONS[TOM[0]][0], '#000000', q)
def alca(r):
    m = mat(TONS[TOM[0]][1], .08, 0, .5)
    for o in r.children:
        if o.name[0] == 'm' and not o.name.startswith('m0'): o.material_slots[0].material = m
    return r
def redondo(x0, z0, x1, z1, r, n=14):
    return [(cx + r * math.cos(t), cz + r * math.sin(t)) for cx, cz, g in ((x1 - r, z1 - r, 0), (x0 + r, z1 - r, 90), (x0 + r, z0 + r, 180), (x1 - r, z0 + r, 270)) for t in [math.radians(g + 90 * i / n) for i in range(n + 1)]]
def parede(vaos, tom, fundo=.95, r=.16):
    c = bpy.data.curves.new('p', 'CURVE'); c.dimensions = '2D'; c.fill_mode = 'BOTH'; c.extrude = fundo / 2; c.bevel_depth = .016; c.bevel_resolution = 4
    for pontos in [[(-12, -8), (12, -8), (12, 11), (-12, 11)]] + [redondo(*v[:4], r) for v in vaos]:
        q = c.splines.new('POLY'); q.points.add(len(pontos) - 1); q.use_cyclic_u = True
        for k, (x, z) in enumerate(pontos): q.points[k].co = (x, z, 0, 1)
    c.materials.append(mat(tom, .75)); curva = bpy.data.objects.new('p', c); sc.collection.objects.link(curva); bpy.context.view_layer.update()
    o = bpy.data.objects.new('p', bpy.data.meshes.new_from_object(curva.evaluated_get(bpy.context.evaluated_depsgraph_get()))); bpy.data.objects.remove(curva); sc.collection.objects.link(o); o.rotation_euler[0] = math.pi / 2; o.location[1] = fundo / 2
    for v in vaos: lampada(*v[:4])
    for x0, z0, x1, z1, t in vaos: caixa((x0 + x1) / 2, fundo + .03, z0 - .05, x1 - x0 + .1, .03, z1 - z0 + .1, mat(t, .8), 0, .001)
VISTA = 'Khronos PBR Neutral'
def janela(alvo=(0, .3, 1.4), k=1):
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = cor('#F4F6FA'); w.node_tree.nodes['Background'].inputs[1].default_value = .24
    for o in sc.objects:
        if o.type not in ('MESH', 'CURVE') or o.parent or not o.data.materials: continue
        t = o.data.materials[0].node_tree; e = t.nodes['Principled BSDF'].inputs['Base Color']
        if e.is_linked: continue
        c = tuple(e.default_value); cinza = c[0] * .3 + c[1] * .59 + c[2] * .11; x, raio = t.nodes.new('ShaderNodeMix'), t.nodes.new('ShaderNodeLightPath'); x.data_type = 'RGBA'
        x.inputs[6].default_value = c; x.inputs[7].default_value = tuple(v + (cinza - v) * .72 for v in c[:3]) + (1,); t.links.new(raio.outputs['Is Diffuse Ray'], x.inputs[0]); t.links.new(x.outputs[2], e)
    metais = bpy.data.collections.new('metais')
    for o in sc.objects:
        if o.type == 'MESH' and o.material_slots and (o.material_slots[0].material == ACO or o.material_slots[0].material.name.startswith('metal')): metais.objects.link(o)
    sc.view_settings.look = 'None'; sc.view_settings.view_transform = VISTA; sc.view_settings.exposure = 0
    def luz(de, l, a, forca, tom='#FFFDFA', so_metal=False):
        d = bpy.data.lights.new('j', 'AREA'); d.shape = 'RECTANGLE'; d.size = l; d.size_y = a; d.energy = forca * k; d.color = cor(tom)[:3]; o = bpy.data.objects.new('j', d); mirar(o, de, alvo); o.visible_glossy = so_metal
        if so_metal: o.light_linking.receiver_collection = metais
    luz((-8.2, -7.4, 6.4), 1.3, 1.3, 2300); luz((4, -12, 3), 7, 5, 190, '#EEF3FF'); luz((-5.4, -10, 4), 2.6, 9, 620, '#FFFFFF', True); luz((6.5, -9, 3), 1, 9, 260, '#FFFFFF', True)
    def refletor(de, l, a, forca):
        bpy.ops.mesh.primitive_plane_add(size=1); o = bpy.context.object; o.scale = (l, a, 1); o.location = de; o.rotation_euler = (Vector(alvo) - Vector(de)).to_track_quat('Z', 'Y').to_euler()
        m = bpy.data.materials.new('refletor'); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); n = lambda q: t.nodes.new('ShaderNode' + q)
        e, sai, uv, sep = n('Emission'), n('OutputMaterial'), n('TexCoord'), n('SeparateXYZ'); t.links.new(uv.outputs['UV'], sep.inputs[0]); lados = []
        for eixo in (0, 1):
            p = n('Math'); p.operation = 'PINGPONG'; p.inputs[1].default_value = .5; r = n('MapRange'); r.interpolation_type = 'SMOOTHERSTEP'; r.inputs[2].default_value = .5 if eixo == 0 else .22
            t.links.new(sep.outputs[eixo], p.inputs[0]); t.links.new(p.outputs[0], r.inputs[0]); lados.append(r)
        v = n('Math'); v.operation = 'MULTIPLY'; t.links.new(lados[0].outputs[0], v.inputs[0]); t.links.new(lados[1].outputs[0], v.inputs[1])
        g = n('Math'); g.operation = 'MULTIPLY'; g.inputs[1].default_value = forca; t.links.new(v.outputs[0], g.inputs[0]); t.links.new(g.outputs[0], e.inputs[1]); t.links.new(e.outputs[0], sai.inputs[0]); o.data.materials.append(m)
        o.visible_camera = o.visible_diffuse = o.visible_shadow = o.visible_transmission = False; o.name = 'refletor'
    refletor((-10, -8.2, 3.4), 3.6, 9, 3.4)
def lampada(x0, z0, x1, z1):
    d = bpy.data.lights.new('l', 'AREA'); d.shape = 'RECTANGLE'; d.size = x1 - x0 - .3; d.size_y = .12; d.energy = 21 * (x1 - x0); d.color = cor('#FFF8EE')[:3]
    o = bpy.data.objects.new('l', d); mirar(o, ((x0 + x1) / 2, .5, z1 - .03), ((x0 + x1) / 2, .95, z0)); o.visible_glossy = False
def frente(l, a):
    janela((0, .3, a / 2))
    camera((0, -24, a / 2 + 2.6), (0, 0, a / 2), 36 * 24 / l, 22, (0, .4, a / 2)); sc.camera.data.sensor_fit = 'HORIZONTAL'
def presente(x, y, z, e, giro):
    for o in peca('presente', x, y, z, e, giro).children:
        if int(o.name[1:2]) > 1: o.material_slots[0].material = mat(TONS[TOM[0]][1], .45)
def suamarca():
    b, m, t = .1, 1.55, TONS[TOM[0]][0]
    parede([(-2.9, b, -1.62, 2.9, claro(.12)), (-1.52, m, .42, 2.9, claro(.78)), (-1.52, b, .42, 1.45, claro(.38)), (.52, m, 2.9, 2.9, claro(.12)), (.52, b, 2.9, 1.45, claro(.78))], t, 1.25)
    peca('termica-breu', -2.26, .62, b, 2.4, 0, 4)
    alca(peca('caneca-branca', -.7, .64, m, 1.36, -4, 2)); peca('caneca-preta', -.7, .64, b, 1.36, -4, 3)
    presente(1.08, .7, m, 1.4, 14); peca('caneca-branca', 2.05, .62, m, 1.36, -4, 1)
    alca(peca('caneca-branca', 1.2, .64, b, 1.36, -4, 5)); peca('botton', 2.44, .5, b, 1.0, -8, 6)
    frente(6, 3); return .5
def suamarca_m():
    b, m, t = .08, 1.54, TONS[TOM[0]][0]
    parede([(-1.42, b, -.36, 2.92, claro(.12)), (-.28, m, 1.42, 2.92, claro(.38)), (-.28, b, 1.42, 1.46, claro(.78))], t, 1.25)
    peca('termica-breu', -.89, .6, b, 2.25, 0, 4); peca('caneca-preta', .45, .64, m, 1.34, -4, 3); alca(peca('caneca-branca', .45, .64, b, 1.34, -4, 5))
    frente(3, 3); return 1.0

CENAS = {
    'sua': suamarca, 'suam': suamarca_m,
    'topo': topo, 'equipe': equipe, 'eventos': eventos, 'clientes': clientes, 'fila': fila,
    'peca-branca': lambda: sozinha('caneca-branca', 1.5, .5, -.12), 'peca-alca': lambda: sozinha('caneca-branca', 1.5, .5, -.12, tinta=2), 'peca-preta': lambda: sozinha('caneca-preta', 1.5, .5, -.12),
    'peca-inox': lambda: sozinha('garrafa-inox', 1.62, .74, 0, 0, lente=148), 'peca-basica': lambda: sozinha('basica', 1.6, .74, 0, 0, lente=148), 'peca-termica': lambda: sozinha('termica-breu', 1.62, .74, 0, 0, lente=148),
    'peca-mousepad': lambda: sozinha('mousepad-retangular', 1.6, .5, 0, -8), 'peca-botton': lambda: sozinha('botton', 1.6, .5, 0, -8),
}

def emissao(vaga, plana):
    m = bpy.data.materials.new('e'); m.use_nodes = True; t = m.node_tree; t.nodes.clear()
    s, e = t.nodes.new('ShaderNodeOutputMaterial'), t.nodes.new('ShaderNodeEmission'); t.links.new(e.outputs[0], s.inputs[0])
    if vaga is None or plana: e.inputs[0].default_value = (0, 0, 0 if vaga is None else vaga / 16, 1); return m
    uv, sp, cb = [t.nodes.new('ShaderNode' + n) for n in ('TexCoord', 'SeparateXYZ', 'CombineXYZ')]
    cb.inputs[2].default_value = vaga / 16
    t.links.new(uv.outputs['UV'], sp.inputs[0]); t.links.new(sp.outputs[0], cb.inputs[0]); t.links.new(sp.outputs[1], cb.inputs[1]); t.links.new(cb.outputs[0], e.inputs[0])
    return m

def lisa(valor):
    m = emissao(None, True); m.node_tree.nodes['Emission'].inputs[0].default_value = (valor,) * 3 + (1,); return m

def gravar(arquivo, exr=False):
    f = sc.render.image_settings; f.file_format = 'OPEN_EXR' if exr else 'PNG'; f.color_depth = '32' if exr else '8'; f.color_mode = 'RGB'
    sc.render.filepath = arquivo + ('.exr' if exr else '.png'); bpy.ops.render.render(write_still=True)

def tecnica(ligada, amostras_dela=16):
    c = sc.cycles; c.use_denoising = not ligada; c.samples = amostras_dela if ligada else amostras
    sc.view_settings.look = 'None'; sc.view_settings.view_transform = 'Raw' if ligada else VISTA

def vestir(escolher):
    for o in sc.objects:
        if o.type == 'MESH' and o.material_slots and not o.name.startswith('refletor'): o.material_slots[0].link = 'OBJECT'; o.material_slots[0].material = escolher(o)

def aparecer(sim):
    for o, _, plana in marcadas:
        if not plana: o.visible_camera = sim

def mapa(nome):
    vestir(lambda o, v={o.name: emissao(*r) for o, *r in marcadas}, n=emissao(None, True): v.get(o.name, n)); aparecer(True)
    for o in escondidas: o.hide_render = True
    c = sc.cycles; tecnica(True, 1); c.pixel_filter_type = 'BOX'; c.filter_width = .01; sc.camera.data.dof.use_dof = False; sc.render.resolution_percentage = 50
    gravar(f'{A}/{nome}-mapa', True)
    c.pixel_filter_type = 'BLACKMAN_HARRIS'; c.filter_width = 1.5; sc.camera.data.dof.use_dof = True; sc.render.resolution_percentage = 100
    for o in escondidas: o.hide_render = False
    i = bpy.data.images.load(f'{A}/{nome}-mapa.exr'); l, a = i.size; v = np.empty(l * a * i.channels, np.float32); i.pixels.foreach_get(v)
    v = v.reshape(a, l, i.channels)[::-1, :, :3].copy(); vaga = np.rint(v[..., 2] * 16).astype(np.uint32)
    for _ in range(4):
        for eixo, passo in ((0, 1), (0, -1), (1, 1), (1, -1)):
            vizinha = np.roll(vaga, passo, eixo); falta = (vaga == 0) & (vizinha > 0)
            v[falta] = np.roll(v, passo, eixo)[falta]; vaga[falta] = vizinha[falta]
    n = vaga << 20 | np.clip(np.rint(v[..., 0] * 1023), 0, 1023).astype(np.uint32) << 10 | np.clip(np.rint(v[..., 1] * 1023), 0, 1023).astype(np.uint32)
    np.stack([n >> 16, n >> 8 & 255, n & 255], -1).astype(np.uint8).tofile(f'{A}/{nome}-mapa.bin')

def macio(x): return x * x * x * (x * (6 * x - 15) + 10)

QUADROS, POR_SEGUNDO, DURA, ATRASO, PASSO = 114, 30, 1.9, .9, int(os.environ.get('PASSO', 1))

def girar():
    sc.render.fps = POR_SEGUNDO; sc.frame_start = 0; sc.frame_end = QUADROS - 1; sc.render.use_motion_blur = True; sc.render.motion_blur_shutter = .5
    for n, (raiz, giro) in enumerate(canecas):
        for q in range(-1, QUADROS + 1): raiz.rotation_euler[2] = giro + math.tau * macio(min(1, max(0, (q / POR_SEGUNDO - n * ATRASO) / DURA))); raiz.keyframe_insert('rotation_euler', frame=q)

def filmar(prefixo):
    for q in range(0, QUADROS, PASSO): sc.frame_set(q); gravar(f'{A}/filme/{prefixo}{q:03d}')

for nome in pedidas:
    nome, _, tom = nome.partition('@'); TOM[0] = tom or 'azul'
    filme = nome == 'filme'; so_mapa = nome.startswith('mapa:'); nome = nome.removeprefix('mapa:')
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
    marcadas.clear(); escondidas.clear(); canecas.clear()
    quanto = CENAS['topo' if filme else nome]()
    sc.render.resolution_x = larg; sc.render.resolution_y = int(larg * quanto); tecnica(False); sc.render.use_persistent_data = not filme
    if so_mapa: mapa(nome); continue
    de_antes = {o.name: o.material_slots[0].material for o in sc.objects if o.type == 'MESH' and o.material_slots}
    vagas = {o.name: plana for o, _, plana in marcadas}
    if filme: girar(); filmar('c')
    else:
        gravar(f'{A}/{nome}@{TOM[0]}-foto')
        if tom: continue
    branco, preto = lisa(1), lisa(0)
    if not filme:
        aparecer(True)
        for passo, brilhante, fosca in (('luz', BRANCA, FOSCA_BRANCA), ('brilho', BREU, FOSCA_BREU)):
            vestir(lambda o: de_antes[o.name] if o.name not in vagas else fosca if vagas[o.name] else brilhante); gravar(f'{A}/{nome}-{passo}')
    aparecer(True); vestir(lambda o: branco if o.name in vagas else preto); tecnica(True)
    if filme: filmar('a')
    else: gravar(f'{A}/{nome}-area'); mapa(nome)
