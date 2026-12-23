# A VHS cassette, 18.7 x 10.3 x 2.5 cm, modelled in code (D306). Twelve pictures, the reels five degrees further in each.
# blender -b -P tape.py -- <first> <last> <percent> <samples>, for example: -- 0 11 100 48
import bpy, math, sys, os
from mathutils import Vector
a=sys.argv[sys.argv.index('--')+1:]; first,last,scale,samples=int(a[0]),int(a[1]),int(a[2]),int(a[3])
H=os.path.dirname(os.path.abspath(__file__))
bpy.ops.wm.read_factory_settings(use_empty=True); S=bpy.context.scene; C=bpy.context
def mat(name,color,rough=.4,metal=0,**k):
    m=bpy.data.materials.new(name); m.use_nodes=True; p=m.node_tree.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value=(*color,1); p.inputs['Roughness'].default_value=rough; p.inputs['Metallic'].default_value=metal
    for n,v in k.items(): p.inputs[n.replace('_',' ')].default_value=v
    return m
def bump(m,tex,strength,dist,**k):
    t=m.node_tree; n=t.nodes.new(tex); b=t.nodes.new('ShaderNodeBump'); c=t.nodes.new('ShaderNodeTexCoord')
    for i,v in k.items(): n.inputs[i].default_value=v
    b.inputs['Strength'].default_value=strength; b.inputs['Distance'].default_value=dist
    t.links.new(c.outputs['Object'],n.inputs['Vector']); t.links.new(n.outputs[0],b.inputs['Height']); t.links.new(b.outputs['Normal'],t.nodes['Principled BSDF'].inputs['Normal']); return n
def box(name,size,loc,bevel=0,seg=3,m=None):
    bpy.ops.mesh.primitive_cube_add(size=1,location=loc); o=C.object; o.name=name; o.scale=size; bpy.ops.object.transform_apply(location=False,scale=True)
    if bevel: b=o.modifiers.new('b','BEVEL'); b.width=bevel; b.segments=seg; b.limit_method='ANGLE'
    if m: o.data.materials.append(m)
    return o
def cut(o,c):
    d=o.modifiers.new('c','BOOLEAN'); d.object=c; d.operation='DIFFERENCE'; d.solver='EXACT'; c.hide_render=True; c.hide_viewport=False; c.display_type='WIRE'
def cyl(name,r,h,loc,m,verts=96,parent=None,bevel=0):
    bpy.ops.mesh.primitive_cylinder_add(radius=r,depth=h,location=loc,vertices=verts); o=C.object; o.name=name; o.data.materials.append(m); bpy.ops.object.shade_auto_smooth()
    if bevel: b=o.modifiers.new('b','BEVEL'); b.width=bevel; b.segments=3
    if parent: o.parent=parent; o.matrix_parent_inverse=parent.matrix_world.inverted()
    return o
abs_=mat('abs',(.022,.023,.025),.46); bump(abs_,'ShaderNodeTexNoise',.25,.006,Scale=38,Detail=3)
dark=mat('dark',(.008,.008,.009),.6)
white=mat('hub',(.80,.79,.74),.42)
tape=mat('tape',(.030,.017,.011),.26,.25); w=bump(tape,'ShaderNodeTexWave',.35,.01,Scale=9); w.wave_type='RINGS'; w.rings_direction='Z'
paper=bpy.data.materials.new('paper'); paper.use_nodes=True; t=paper.node_tree; i=t.nodes.new('ShaderNodeTexImage'); i.image=bpy.data.images.load(H+'/label.png'); t.links.new(i.outputs[0],t.nodes['Principled BSDF'].inputs['Base Color']); t.nodes['Principled BSDF'].inputs['Roughness'].default_value=.75
glass=bpy.data.materials.new('glass'); glass.use_nodes=True; t=glass.node_tree; t.nodes.clear(); o=t.nodes.new('ShaderNodeOutputMaterial'); x=t.nodes.new('ShaderNodeMixShader'); f=t.nodes.new('ShaderNodeFresnel'); f.inputs[0].default_value=1.5; tr=t.nodes.new('ShaderNodeBsdfTransparent'); tr.inputs[0].default_value=(.97,.98,.98,1); g=t.nodes.new('ShaderNodeBsdfGlossy'); g.inputs['Roughness'].default_value=.05
t.links.new(f.outputs[0],x.inputs[0]); t.links.new(tr.outputs[0],x.inputs[1]); t.links.new(g.outputs[0],x.inputs[2]); t.links.new(x.outputs[0],o.inputs[0])
# the shell, in centimetres (18.7 x 10.3 x 2.5)
top=1.25
body=box('body',(18.7,10.3,2.5),(0,0,0),0,3,abs_)
for sx in (-1,1):
    c=box('win',(4.3,3.7,2.0),(sx*5.35,.35,top),.22,5); cut(body,c)
    box('pane',(4.28,3.68,.05),(sx*5.35,.35,top-.10),0,1,glass)
cut(body,box('lab',(6.3,7.0,.16),(0,.55,top),.12,4))
cut(body,box('seam',(18.9,.07,.12),(0,-3.72,top)))              # the flap's edge
for sx in (-1,1):                                                 # the ribbed grips at both ends
    for n in range(9): cut(body,box('rib',(.72,.12,.14),(sx*8.72,-1.9+n*.62,top)))
b=body.modifiers.new('b','BEVEL'); b.width=.09; b.segments=3; b.limit_method='ANGLE'; b.angle_limit=math.radians(50)
bpy.ops.mesh.primitive_plane_add(size=1,location=(0,.55,top-.055)); l=C.object; l.scale=(6.12,6.72,1); l.data.materials.append(paper)
tri=cyl('arrow',.34,.03,(0,-4.45,top+.005),mat('mark',(.10,.10,.105),.5),3); tri.rotation_euler[2]=math.radians(180)
# the reels: a white hub with six teeth in a pack of tape; one is almost full, the other has begun
reels=[]
for sx,r in ((1,4.1),(-1,2.35)):
    bpy.ops.object.empty_add(location=(sx*4.62,.35,0)); e=C.object; reels.append(e)
    cyl('pack',r,1.3,(sx*4.62,.35,.05),tape,160,None,.03)
    cyl('hub',1.42,1.5,(sx*4.62,.35,.08),white,96,e,.05); cyl('hole',.78,.06,(sx*4.62,.35,.84),dark,64,e)
    cyl('pin',.30,.10,(sx*4.62,.35,.86),white,32,e,.02)
    for k in range(6):
        q=math.radians(60*k); tooth=box('tooth',(.36,.22,.12),(sx*4.62+math.cos(q)*.62,.35+math.sin(q)*.62,.86),.03,2,white); tooth.rotation_euler[2]=q; C.view_layer.update(); tooth.parent=e; tooth.matrix_parent_inverse=e.matrix_world.inverted()
        n=box('notch',(.16,.30,.03),(sx*4.62+math.cos(q+.52)*1.12,.35+math.sin(q+.52)*1.12,.835),0,1,mat('n',(.25,.25,.24),.6)); n.rotation_euler[2]=q+.52; C.view_layer.update(); n.parent=e; n.matrix_parent_inverse=e.matrix_world.inverted()
def light(loc,size,power,color=(1,1,1),sy=None):
    d=bpy.data.lights.new('a','AREA'); d.energy=power; d.size=size; d.color=color
    if sy: d.shape='RECTANGLE'; d.size_y=sy
    o=bpy.data.objects.new('a',d); o.location=loc; o.rotation_euler=(Vector((0,0,0))-Vector(loc)).to_track_quat('-Z','Y').to_euler(); S.collection.objects.link(o)
light((-19,3,16),8,3000,(1,.96,.90)); light((-11.6,11,17),.7,260,(1,1,1),9); light((2,15,12),5,900,(.9,.97,1)); light((15,5,8),3,900,(.80,.95,1),12); light((-4,-16,9),10,420)
S.world=bpy.data.worlds.new('w'); S.world.use_nodes=True; S.world.node_tree.nodes['Background'].inputs[0].default_value=(.55,.62,.64,1); S.world.node_tree.nodes['Background'].inputs[1].default_value=.35
cd=bpy.data.cameras.new('c'); cam=bpy.data.objects.new('c',cd); S.collection.objects.link(cam); S.camera=cam; cd.lens=71; cd.sensor_width=36
cam.location=(5.2,-27,39); cam.rotation_euler=(Vector((0.0,.1,0))-cam.location).to_track_quat('-Z','Y').to_euler(); cam.rotation_euler.rotate_axis('Z',math.radians(5))
R=S.render; R.engine='CYCLES'; S.cycles.samples=samples; S.cycles.use_denoising=True; S.cycles.device='CPU'; R.film_transparent=True; R.resolution_x=640; R.resolution_y=430; R.resolution_percentage=scale
R.image_settings.file_format='PNG'; R.image_settings.color_mode='RGBA'; S.view_settings.view_transform='AgX'; S.view_settings.look='AgX - High Contrast'; S.view_settings.exposure=.35; R.use_persistent_data=True
for n in range(first,last+1):
    for e in reels: e.rotation_euler[2]=math.radians(5*n)
    R.filepath=f'{H}/f{n:02d}.png'; bpy.ops.render.render(write_still=True)
