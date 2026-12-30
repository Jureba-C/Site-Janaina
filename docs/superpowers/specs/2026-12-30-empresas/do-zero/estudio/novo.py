import os
fonte=open('/Users/caio/Códigos/Janaina - Cara Nova/server/scripts/empresas/foto.py').read().split('CENAS = {')[0]
exec(fonte)
sc.view_settings.look='AgX - Punchy'
def arte(img,base,rug=.1):
    m=mat(base,rug,0,.6);t=m.node_tree;b=t.nodes['Principled BSDF']
    i=t.nodes.new('ShaderNodeTexImage');i.image=bpy.data.images.load(f'{A}/arte/{img}.png',check_existing=True);uv=t.nodes.new('ShaderNodeTexCoord');mp=t.nodes.new('ShaderNodeMapping');mp.inputs['Scale'].default_value=(1,-1,1);mp.inputs['Location'].default_value=(0,1,0);t.links.new(uv.outputs['UV'],mp.inputs[0]);t.links.new(mp.outputs[0],i.inputs[0]);x=t.nodes.new('ShaderNodeMix');x.data_type='RGBA'
    x.inputs[6].default_value=cor(base);t.links.new(i.outputs[1],x.inputs[0]);t.links.new(i.outputs[0],x.inputs[7]);t.links.new(x.outputs[2],b.inputs['Base Color']);return m
def põe(nome,img,x,y,z=0,e=1,giro=0,base='#F1EEE8',alca=None,aco=False):
    r=peca(nome,x,y,z,e,giro,1)
    for o in r.children:
        if o.name.startswith('arte'):
            for v in ('camera','shadow','glossy','diffuse','transmission'):setattr(o,'visible_'+v,True)
            k=arte(img,base,.12)
            if aco:
                t=k.node_tree;b=t.nodes['Principled BSDF'];im=next(n for n in t.nodes if n.type=='TEX_IMAGE');q=t.nodes.new('ShaderNodeMath');q.operation='SUBTRACT';q.inputs[0].default_value=1
                t.links.new(im.outputs[1],q.inputs[1]);t.links.new(q.outputs[0],b.inputs['Metallic']);b.inputs['Roughness'].default_value=.26;b.inputs['Coat Weight'].default_value=0
            o.material_slots[0].material=k
        elif alca and nome.startswith('caneca') and not o.name.startswith('m0'):o.material_slots[0].material=mat(alca,.1,0,.6)
    return r

LAR,VER,AZU,AMB,VIN,ROS,GRA,CRE='#E9682B','#17493A','#1F3FA6','#F0A93B','#A3202E','#EFC9BD','#2B2D32','#E6DCCB'
TIPOS={'bomdia':('caneca-branca','#1F3FA6'),'ondas':('caneca-branca','#C93A24'),'xadrez':('caneca-branca','#A3202E'),'boasvindas':('caneca-branca','#17493A'),'arcos':('caneca-branca','#E9682B'),'marca':('caneca-branca','#1F3FA6'),'anos':('caneca-preta',None),'folhas':('termica-breu',None),'agua':('termica-breu',None),'obrigado':('caneca-branca','#E9682B')}
def p1(im,x,y,z,e,g):
    n,al=TIPOS[im];return põe(n,im,x-(0 if n[0]=='t' else .1*e/1.4),y,z,e*(1.14 if n[0]=='t' else 1),g,'#17171A' if n.endswith('preta') else '#F1EEE8',al)
def muro(linhas,l=72):
    W,H,e,P=2.0,1.92,.03,.95;nl,nc=len(linhas),len(linhas[0])
    for j,lin in enumerate(linhas):
        for i,(im,tom) in enumerate(lin):
            c=mat(tom,.9);x=(i-(nc-1)/2)*W;z=(nl-1-j)*H
            for q in [(x,P,z,W,.05,H),(x,P/2,z,W,P,e),(x,P/2,z+H-e,W,P,e),(x-W/2+e/2,P/2,z,e,P,H),(x+W/2-e/2,P/2,z,e,P,H)]:caixa(*q,c,0,.004)
            p1(im,x,.44,z+e,1.45,-12+((i*7+j*5)%9))
    mundo(.75,'studio',0);sol((-.42,-1.0,.36),4.4,1.6)
    D=26;larg_=nc*W-.03;c=(0,0,nl*H/2);camera((0,-D,nl*H/2+.45),c,36*(D)/larg_ if nc*W>=nl*H else 36*D/larg_/1,22,(0,.4,1.9))
    sc.camera.data.sensor_fit='HORIZONTAL';return (nl*H-.03)/larg_
def nichos():return muro([[('bomdia',LAR),('ondas',VER),('folhas',AZU)],[('boasvindas',AMB),('arcos',VIN),('anos',CRE)]])
def nichosM():return muro([[('bomdia',LAR),('folhas',AZU)],[('boasvindas',AMB),('arcos',VIN)]])
def mundinho(tom,atras=3.2):ciclorama(mat(tom,.92),atras,1.4);mundo(.7,'studio',0);sol((-.75,-.7,.62),4.2,1.1)
def boas():
    mundinho('#2C6B55');bloco(.1,.9,2.6,1.3,.55,'#23594A');p1('boasvindas',-.32,-.35,0,1.5,-8);peca('presente',.95,.75,.55,1.35,16,0,0);p1('folhas',-.35,1.0,.55,1.35,0)
    for o in sc.objects:
        if o.parent and o.parent.name.startswith('presente') and int(o.name[1:2])>1:o.material_slots[0].material=mat(AMB,.4)
    camera((.2,-9,2.7),(.2,0,1.0),112,8,(-.2,-.9,.7));return 1.25
def evento():
    mundinho('#2C50C4');bloco(-.45,.95,1.7,1.3,.7,'#2443AE');p1('bomdia',-.55,.75,.7,1.4,-8);p1('agua',.92,.55,0,1.6,0)
    for im,x,y,e,g in (('sol',-.62,-.7,1.05,-16),('time',.38,-.6,1.05,-12)):põe('botton',im,x,y,0,e,g,'#F1EEE8')
    camera((.15,-9,2.7),(.15,0,1.02),112,8,(0,-.6,.6));return 1.25
def ano():
    mundinho('#E2622A');bloco(.55,.95,1.7,1.3,.45,'#C9531F');p1('obrigado',-.35,-.4,0,1.5,-8);peca('presente',.62,.8,.45,1.6,14,0,0);p1('xadrez',-.72,1.5,0,1.5,4)
    for o in sc.objects:
        if o.parent and o.parent.name.startswith('presente') and int(o.name[1:2])>1:o.material_slots[0].material=mat('#A3202E',.4)
    camera((.1,-9,2.7),(.1,0,.92),112,8,(-.2,-.9,.7));return 1.25

def um(im,tom,e=1.5,nome=None,base=None,alca=None,alto=.78,lente=170,giro=-10):
    def f():
        mundinho(tom,2.6)
        if nome:põe(nome,im,-.2 if nome[0]=='c' else 0,0,0,e,giro,base or '#F1EEE8',alca,nome in('garrafa-inox','basica'))
        else:p1(im,0 if TIPOS[im][0][0]=='t' else -.1,0,0,e,giro)
        camera((0,-9,2.5),(0,0,alto),lente,11,(0,-.4,.6));return 1
    return f
u_branca=um('arcos',VER,nome='caneca-branca',alto=.68,lente=168);u_alca=um('bomdia',LAR,alto=.68,lente=168);u_preta=um('anos',AZU,alto=.68,lente=168)
u_inox=um('logo',CRE,1.62,'garrafa-inox','#C9CCCF',None,.84,158,0);u_basica=um('logo',ROS,1.6,'basica','#C9CCCF',None,.84,158,0);u_termica=um('agua',AMB,1.42,alto=.84,lente=158,giro=0)
u_mousepad=um('sol2',VIN,1.75,'mousepad-retangular',alto=.6,lente=165,giro=-10);u_botton=um('time',LAR,1.7,'botton',alto=.6,lente=175,giro=-14)
for nome in pedidas:
    for o in list(bpy.data.objects):bpy.data.objects.remove(o)
    marcadas.clear();q=globals()[nome]();sc.render.resolution_x=larg;sc.render.resolution_y=int(larg*q);sc.render.filepath=f'{A}/{nome}.png';bpy.ops.render.render(write_still=True)
