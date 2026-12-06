"""Build the tavern miniature library in Blender; export shared mesh instances for offline WebGL."""
import bpy, json, math, random
from pathlib import Path
root=Path(__file__).resolve().parents[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
meshlib={}
for key in ['orb','plate','taper','spike','rod','block']:
    if key=='orb': bpy.ops.mesh.primitive_uv_sphere_add(segments=12,ring_count=8,radius=1)
    elif key=='block': bpy.ops.mesh.primitive_cube_add(size=2)
    else:
        sides={'plate':8,'taper':10,'spike':7,'rod':10}[key]
        tip={'plate':.86,'taper':.59,'spike':.015,'rod':1}[key]
        bpy.ops.mesh.primitive_cone_add(vertices=sides,radius1=1,radius2=tip,depth=2)
    obj=bpy.context.object
    mesh=obj.data;mesh.calc_loop_triangles()
    meshlib[key]={'v':[[round(v.co.x,4),round(v.co.z,4),round(-v.co.y,4)] for v in mesh.vertices],
                  'f':[j for tri in mesh.loop_triangles for j in tri.vertices]}
    obj.name='Form_'+key
    obj.hide_render=True;obj.hide_set(True)
models={}
def miniature(i,enemy=False):
    role,r=divmod(i,4);rng=random.Random(i+40*enemy);parts=[]
    cloth=['#28464b','#33435c','#483450','#53505e'][role]
    trim=['#827766','#acb9be','#bd9171','#dfbd78'][r]
    metal='#74848e'; dark='#252e38'; skin=['#d7ad99','#b88574','#e7bdab','#c79c86'][r]
    if enemy: cloth=['#5e403e','#514b42','#563c3d','#41374e'][role];skin=['#987a63','#9d956a','#9d7773','#908599'][role]
    def add(shape,col,pos,scale,rot=(0,0,0),bone='body'):
        parts.append([shape,col,pos,scale,rot,bone])
    for k in [-1,1]:
        leg='legL' if k<0 else 'legR';arm='armL' if k<0 else 'armR'
        add('taper',dark,(k*.145,.34,0),(.115,.27,.12),bone=leg)
        add('orb','#38414a',(k*.15,.105,.07),(.135,.11,.20),bone=leg)
        add('orb',metal,(k*.145,.42,.086),(.11,.12,.055),bone=leg)
        add('taper',cloth,(k*.345,.97,.005),(.12,.20,.12),(0,0,k*.17),arm)
        add('orb',skin,(k*.37,.78,.075),(.082,.10,.08),bone=arm)
        add('plate',trim,(k*.323,1.16,0),(.175,.092,.18),(0,0,-k*.18),arm)
    add('taper',cloth,(0,.68,0),(.33,.25 if role<2 else .42,.24))
    add('orb',dark,(0,1.005,0),(.32,.32,.225))
    add('plate',trim,(0,.811,.005),(.299,.045,.23))
    add('orb',metal,(0,1.055,.136),(.235,.20,.10))
    add('taper',cloth,(0,.96,-.168),(.369,.4,.112),(-.11,0,0))
    add('orb',skin,(0,1.444,.02),(.214,.244,.19))
    add('orb',['#282b32','#aaa9aa','#3a2e34','#cbc0a6'][r],(0,1.56,-.023),(.227,.167,.205))
    for j in [-1,1]:
        add('orb','#272b30',(j*.084,1.456,.186),(.037,.017,.018))
        add('spike',dark,(j*.18,1.42,0),(.065,.17,.09),(0,0,3+j*.1))
    add('orb',skin,(0,1.405,.195),(.036,.042,.034))
    for j in range(2+r):
        add('plate',trim,((j-(1+r)/2)*.073,1.04,.237),(.024,.074,.018),(0,0,-.4))
    if enemy:
        for k in [-1,1]:add('spike',trim,(k*.19,1.67,0),(.066,.19+.025*r,.07),(0,0,-k*.5))
    if role==0:
        add('plate',metal,(0,1.55,-.03),(.227,.104,.211))
        add('orb',trim,(-.37,.91,.18),(.24,.34,.08),bone='armL')
        add('orb',cloth,(-.37,.91,.23),(.207,.288,.05),bone='armL')
        add('spike',trim,(-.37,.94,.285),(.07,.15,.022),bone='armL')
        add('spike',metal,(.37,1.14,.12),(.055,.33,.038),bone='armR')
        add('rod',trim,(.37,.835,.12),(.115,.027,.036),bone='armR')
    elif role==1:
        for k in [-1,1]:
            add('rod',trim,(-.39,.88+k*.227,.16),(.029,.249,.032),(k*.39,0,0),'armL')
        add('rod','#c6c2ad',(-.39,.88,.061),(.009,.46,.009),bone='armL')
        add('taper',dark,(.18,1.06,-.18),(.104,.28,.10),(0,0,-.22))
        for j in range(3):add('spike',trim,(.16+j*.048,1.4,-.19),(.025,.17,.025),(0,0,-.22))
    else:
        add('rod',trim,(.39,.91,.08),(.034,.76,.034),bone='armR')
        add('spike','#83d8e3' if role==2 else '#f6d78c',(.39,1.71,.08),(.105,.19,.11),bone='armR')
        if role==2:add('spike',cloth,(0,1.72,-.03),(.263,.24,.239),(-.13,0,0))
        else:
            add('plate',trim,(-.37,.74,.1),(.15,.033,.13),bone='armL')
            add('orb','#f7ca75',(-.37,.62,.1),(.105,.145,.1),bone='armL')
            add('plate',trim,(-.37,.48,.1),(.135,.026,.125),bone='armL')
    # Layered storm cloaks, tied hair, scabbards and engraved garment borders.
    for side in [-1,1]:
        add('taper',cloth,(side*.19,.75,-.145),(.17,.41,.085),(-.21,0,side*.19))
        add('rod',trim,(side*.28,.76,-.17),(.019,.36,.022),(-.21,0,side*.19))
        add('rod',trim,(side*.345,.91,.04),(.104,.025,.105),bone='armL' if side<0 else 'armR')
        add('taper',dark,(side*.17,1.41,-.075),(.061,.18,.096),(0,0,side*.24))
    for j in range(5):
        x=(j-2)*.069
        add('spike',dark,(x,1.53,.16-abs(x)*.3),(.064,.1+.025*(j%2),.04),(.15,.1,3.35))
    if role!=2:
        add('orb',dark,(0,1.6,-.14),(.113,.119,.11))
        add('taper',dark,(.02,1.42,-.195),(.075,.18,.075),(-.3,0,.13))
    for j in range(r+1):
        add('rod',trim,(.04+.035*j,1.10-j*.016,.236),(.009,.11,.012),(0,0,.9))
    add('rod',trim,(.04,.83,.217),(.052,.04,.019))
    add('taper',dark,(.23,.60,-.12),(.038,.32,.05),(-.36,0,.24))
    if enemy and i==8:
        add('orb','#80563f',(0,.85,.14),(.48,.44,.36))
        add('rod','#664836',(-.42,1.04,.18),(.24,.31,.24),(.4,0,.25),'armL')
        for y in [.85,1.2]:add('rod',trim,(-.42,y,.18),(.25,.025,.25),(.4,0,.25),'armL')
        add('orb',dark,(0,1.48,.205),(.15,.049,.034))
    return parts
for i in range(16):
    models['h'+str(i)]=miniature(i)
    models['e'+str(i)]=miniature(i,True)
data={'meshes':meshlib,'models':models}
(root/'assets'/'miniatures.js').write_text('const MINIATURES='+json.dumps(data,separators=(',',':'))+';',encoding='utf8')
# Keep a native, editable Blender contact sheet of the combat cast.
from mathutils import Matrix, Euler, Vector
conversion=Matrix.Rotation(math.pi/2,4,'X')
materials={}
for model,parts in models.items():
    number=int(model[1:]);enemy=model.startswith("e")
    collection=bpy.data.collections.new(model)
    bpy.context.scene.collection.children.link(collection)
    for shape,color,pos,size,rot,bone in parts:
        source=bpy.data.objects['Form_'+shape]
        obj=bpy.data.objects.new(model+'_'+bone,source.data)
        collection.objects.link(obj)
        if color not in materials:
            mat=bpy.data.materials.new(color);mat.diffuse_color=tuple(int(color[i:i+2],16)/255 for i in (1,3,5))+(1,);materials[color]=mat
        if not obj.data.materials:obj.data.materials.append(materials[color])
        obj.material_slots[0].link='OBJECT';obj.material_slots[0].material=materials[color]
        transform=Matrix.Translation(Vector(pos))@Euler(rot,'XYZ').to_matrix().to_4x4()@Matrix.Diagonal(Vector((*size,1)))
        obj.matrix_world=Matrix.Translation((number%4*2.3,(number//4+4*enemy)*2.4,0))@conversion@transform@conversion.inverted()
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(root/'art'/'酒馆战斗模型.blend'),compress=True)
