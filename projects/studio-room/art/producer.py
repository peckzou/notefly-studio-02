"""Blender 4 — orthographic walk cycle, 9 poses by 5 headings.
   Rebuild using blender -b -t 4 -P art/producer.py. """
import bpy, bmesh, math, os
from mathutils import Vector, Matrix, Euler
from math import sin,cos,pi,radians
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.render.engine='CYCLES'
scene.cycles.samples=50
scene.cycles.use_denoising=False
scene.cycles.max_bounces=3
scene.cycles.diffuse_bounces=2
scene.render.film_transparent=True
scene.render.image_settings.file_format='PNG'
scene.render.image_settings.color_mode='RGBA'
scene.view_settings.view_transform='AgX'
scene.view_settings.look='AgX - Medium High Contrast'
scene.render.resolution_x=9*180
scene.render.resolution_y=5*210
scene.render.resolution_percentage=100
scene.render.filepath=os.path.abspath('producer.png')
scene.world=bpy.data.worlds.new('Room fill')
scene.world.use_nodes=True
scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.57,.62,.79,1)
scene.world.node_tree.nodes['Background'].inputs[1].default_value=.82
def obj(name,mesh):
    ob=bpy.data.objects.new(name,mesh)
    scene.collection.objects.link(ob)
    return ob
view=radians(23)
cam=obj('Orthographic',bpy.data.cameras.new('Orthographic'))
cam.rotation_euler=(pi/2-view,0,0)
cam.location=(0,-cos(view)*46,sin(view)*46)
scene.camera=cam;cam.data.type='ORTHO';cam.data.ortho_scale=9*3.6
def light(loc,power,tint):
    data=bpy.data.lights.new('softbox','AREA')
    ob=obj('softbox',data);ob.location=loc
    ob.rotation_euler=(-Vector(loc)).to_track_quat('-Z','Y').to_euler()
    data.energy=power;data.color=tint;data.shape='DISK';data.size=42
light((-32,-46,40),65800,(1,.76,.56))
light((40,-21,24),33000,(.8,.85,1))
light((18,34,24),94000,(1,.57,.24))
inks={};meshes={}
def paint(hex):
    if hex not in inks:
        m=bpy.data.materials.new(hex);m.use_nodes=True
        mat=m.node_tree.nodes.get('Principled BSDF')
        mat.inputs['Base Color'].default_value=(*[(int(hex[i:i+2],16)/255)**2.2 for i in (0,2,4)],1)
        mat.inputs['Roughness'].default_value=.2 if hex==eye else .52
        inks[hex]=m
    return inks[hex]
def part(T,p,r,col,rot=(0,0,0)):
    if col not in meshes:
        mesh=bpy.data.meshes.new('shape')
        bm=bmesh.new()
        bmesh.ops.create_uvsphere(bm,u_segments=20,v_segments=14,radius=1)
        bm.to_mesh(mesh);bm.free()
        for f in mesh.polygons:f.use_smooth=True
        mesh.materials.append(paint(col));meshes[col]=mesh
    ob=obj(col,meshes[col])
    ob.matrix_world=T@Matrix.Translation(p)@Euler(rot).to_matrix().to_4x4()@Matrix.Diagonal((*r,1))
def cord(T,path,width,col):
    shape=bpy.data.curves.new('piping','CURVE')
    shape.dimensions='3D';shape.resolution_u=4;shape.bevel_depth=width;shape.bevel_resolution=2
    sp=shape.splines.new('BEZIER');sp.bezier_points.add(len(path)-1)
    for v,point in zip(sp.bezier_points,path):
        v.co=point;v.handle_left_type='AUTO';v.handle_right_type='AUTO'
    shape.materials.append(paint(col))
    ob=obj('piping',shape);ob.matrix_world=T
skin='F4AC72';eye='1E1020';hair='402322';hat='EC6323';cream='FFF2CB';denim='28314B';teal='0C837C';ice='51C9BA';band='192238';gold='E9A237'
def build(root,frame):
    a=(frame-1)*pi/4
    stride=sin(a) if frame else 0
    lift=cos(a) if frame else 0
    bob=.06*abs(lift)
    T=root@Matrix.Translation((0,0,bob))@Matrix.Rotation(stride*.07,4,'Z')
    for s in (-1,1):
        step=s*stride
        x=.274*s;y=step*.37;z=max(0,s*lift)*.185
        part(root,(x,y*.42-.02,.56+z*.55),(.225,.226,.425),denim,(step*-.46,0,0))
        part(root,(x,y-.08,.145+z),(.258,.37,.135),cream)
        part(root,(x,y-.045,.25+z),(.254,.33,.163),hat)
        part(root,(x,y-.241,.234+z),(.229,.176,.116),cream)
        part(T,(s*.58,-step*.23,1.255),(.213,.225,.424),teal,(-step*.68,-s*.24,0))
        part(T,(s*.654,-step*.4-.033,1.032),(.19,.185,.151),ice)
        part(T,(s*.68,-step*.45-.035,.915),(.161,.171,.2),skin)
    part(T,(0,0,1.27),(.584,.428,.609),teal)
    part(T,(0,0,.915),(.513,.408,.182),teal)
    part(T,(0,-.374,1.13),(.35,.095,.168),'09605B')
    part(T,(0,.22,1.67),(.69,.498,.32),teal)
    for s in (-1,1):
        cord(T,[(s*.13,-.414,1.655),(s*.149,-.47,1.458),(s*.157,-.43,1.315)],.023,cream)
        part(T,(s*.157,-.43,1.315),(.033,.032,.055),gold)
    part(T,(0,.43,1.286),(.477,.268,.483),'985035')
    part(T,(0,.587,1.303),(.405,.168,.391),'DD843E')
    part(T,(0,.685,1.19),(.28,.115,.176),gold)
    H=T@Matrix.Translation((0,-.01,2.374))@Matrix.Rotation(-.16,4,'X')
    part(H,(0,.138,.079),(.959,.807,.866),hair)
    part(H,(0,-.17,-.035),(.897,.767,.79),skin)
    part(H,(0,-.946,-.112),(.084,.062,.064),'D77C53')
    cord(H,[(-.135,-.877,-.243),(0,-.873,-.292),(.135,-.877,-.243)],.023,hair)
    for s in (-1,1):
        part(H,(s*.331,-.884,-.003),(.097,.065,.145),eye, (0,0,s*.3))
        part(H,(s*.331-.017,-.943,.05),(.029,.015,.037),cream)
        part(H,(s*.489,-.793,-.15),(.111,.024,.056),'EA765B',(0,0,s*.56))
        part(H,(s*.316,-.838,.237),(.121,.041,.033),hair,(0,s*.13,s*.28))
        part(H,(s*.706,-.54,.207),(.179,.21,.395),hair,(0,s*-.24,0))
        part(H,(s*.84,-.045,-.109),(.177,.142,.25),skin)
        part(H,(s*.932,-.054,-.065),(.196,.365,.404),band)
        part(H,(s*1.049,-.061,-.068),(.149,.348,.359),'384260')
        part(H,(s*1.159,-.063,-.067),(.079,.265,.28),gold)
        part(H,(s*1.196,-.063,-.067),(.072,.221,.235),band)
        part(H,(s*1.257,-.063,-.067),(.02,.096,.099),ice)
    for i in range(5):
        part(H,(-.508+.246*i,-.72+abs(i-2)*.066,.408+abs(i-2)*.032),(.23,.138,.187 if i!=1 else .241),hair,(-.17,-.46,0))
    part(H,(0,.074,.62),(.952,.849,.721),hat)
    part(H,(0,-.022,.592),(1.029,.931,.225),'F07328')
    part(H,(0,-.95,.61),(.136,.035,.10),cream)
    part(H,(0,-.985,.61),(.066,.016,.054),teal)
    cord(H,[(1.083*cos(i*pi/12),.087,1.386*sin(i*pi/12)) for i in range(13)],.077,band)
    cord(H,[(1.097*cos(i*pi/12),.087,1.447*sin(i*pi/12)) for i in range(1,12)],.029,gold)
for j in range(5):
    for i in range(9):
        up=(2-j)*4.2-1.665
        base=Matrix.Translation(((i-4)*3.6,up*sin(view),up*cos(view)))
        build(base@Matrix.Rotation(j*pi/4,4,'Z'),i)
bpy.ops.render.render(write_still=True)
