import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Html, Sky } from '@react-three/drei';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { createContext, Fragment, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import dialogues from './data/dialogues.json';
import { asphaltTexture, busLiveryTexture, cngPaintTexture, facadeTextures, legunaPaintTexture, motorbikePaintTexture, rickshawArtTexture, roughnessTexture, shopSignTextures, sidewalkTexture } from './utils/proceduralTextures';

type Lang = 'banglish' | 'bangla';
type Mode = 'clean' | 'raw';
type Vehicle = 'rickshaw' | 'cng' | 'leguna' | 'bus' | 'motorbike';
type TimeOfDay = 'day' | 'evening' | 'night';
type CameraMode = 'first' | 'third';
const shopTexturesList = [shopSignTextures.tea, shopSignTextures.biryani, shopSignTextures.cafe, shopSignTextures.workshop, shopSignTextures.fashion, shopSignTextures.pharmacy];
type RadioPreset = 'Dhaka Band Rock' | 'Folk / Baul Groove' | 'Street Hip-Hop';
const radioPresets: RadioPreset[] = ['Dhaka Band Rock', 'Folk / Baul Groove', 'Street Hip-Hop'];
type DialogueMap = Record<keyof typeof dialogues, Record<Mode, Record<Lang, string[]>>>;
const localDialogues = dialogues as DialogueMap;
type Save = { taka: number; hp: number; wanted: number; lang: Lang; mode: Mode; position: [number, number, number] };
const initial: Save = { taka: 500, hp: 100, wanted: 0, lang: 'banglish', mode: 'clean', position: [-12, 0, 4] };
const districts = [
  { name: 'PURAN DHAKA', bangla: 'পুরান ঢাকা', x: -20, color: '#ad653b', tag: 'OLD CITY · EST. 1608' },
  { name: 'MOHAMMADPUR', bangla: 'মোহাম্মদপুর', x: 0, color: '#d48c36', tag: 'HOME TURF · YOUR BLOCK' },
  { name: 'DHANMONDI', bangla: 'ধানমন্ডি', x: 20, color: '#57937c', tag: 'THE LAKESIDE · DISTRICT 03' },
];
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
const supabase: SupabaseClient | null = supabaseUrl && supabaseKey ? createClient(supabaseUrl, supabaseKey) : null;
function readSave(): Save { try { const saved = localStorage.getItem('dhaka-don-save'); return saved ? { ...initial, ...JSON.parse(saved) } : initial; } catch { return initial; } }

function Building({ position, color, height, width = 2, style = 'mid', night = false }: { position: [number, number, number]; color: string; height: number; width?: number; style?: 'old' | 'mid' | 'modern'; night?: boolean }) {
  const windows = useMemo(() => Array.from({ length: Math.max(2, Math.floor(height / 1.5)) }, (_, i) => i), [height]);
  return <group position={position}>
    <mesh position={[0, height / 2, 0]} castShadow><boxGeometry args={[width, height, 2.5]} /><meshStandardMaterial map={facadeTextures[style]} roughnessMap={roughnessTexture} color={color} roughness={0.94} /></mesh>
    {windows.map((row) => [-1, 1].map((side) => <mesh key={`${row}-${side}`} position={[side * width * 0.23, 1 + row * 1.35, 1.255]}><boxGeometry args={[0.34, 0.48, 0.04]} /><meshStandardMaterial color={row % 2 ? '#f8c879' : '#354448'} emissive={row % 2 ? '#d88138' : '#000000'} emissiveIntensity={row % 2 ? night?1.15:0.08 : 0} /></mesh>))}
    <mesh position={[0, height + 0.07, 0]}><boxGeometry args={[width + 0.2, 0.16, 2.7]} /><meshStandardMaterial color="#252922" /></mesh>
  </group>;
}
const environmentUrls=[
  'https://files.catbox.moe/cebbfu.glb','https://files.catbox.moe/k0qdb3.glb',
  'https://files.catbox.moe/dy9rwr.glb','https://files.catbox.moe/eee23w.glb',
  'https://files.catbox.moe/8fhdnp.glb','https://files.catbox.moe/f5w4n3.glb',
  'https://files.catbox.moe/86wb3n.glb','https://files.catbox.moe/2bfpxz.glb',
];
const environmentHeights=[4.6,9.5,14.5,24,4.8,10,15.5,25];
const environmentCache=new Map<number,Promise<THREE.Group>>();
function loadEnvironment(index:number) {
  let task=environmentCache.get(index);
  if(!task){task=new Promise<THREE.Group>((resolve,reject)=>new GLTFLoader().load(environmentUrls[index],gltf=>resolve(gltf.scene),undefined,reject));environmentCache.set(index,task);task.catch(()=>environmentCache.delete(index));}
  return task;
}
function CollisionVolume({id,position,size,onBounds}:{id:string;position:[number,number,number];size:[number,number,number];onBounds:(id:string,bounds:THREE.Box3|null)=>void}) {
  const ref=useRef<THREE.Mesh>(null);
  useEffect(()=>{if(!ref.current)return;const bounds=new THREE.Box3().setFromObject(ref.current);onBounds(id,bounds);return()=>onBounds(id,null);},[id,onBounds,position[0],position[1],position[2],size[0],size[1],size[2]]);
  return <mesh ref={ref} position={position} visible={false}><boxGeometry args={size}/><meshBasicMaterial/></mesh>;
}
function EnvironmentBuilding({index,position,rotationY=0,onBounds}:{index:number;position:[number,number,number];rotationY?:number;onBounds:(index:number,bounds:THREE.Box3|null)=>void}) {
  const [source,setSource]=useState<THREE.Group|null>(null);
  useEffect(()=>{let active=true;loadEnvironment(index).then(model=>{if(active)setSource(model);}).catch(()=>{if(active)setSource(null);});return()=>{active=false;};},[index]);
  const {model,bounds}=useMemo(()=>{
    if(!source)return {model:null,bounds:null};
    const model=source.clone(true);model.updateMatrixWorld(true);
    model.traverse(node=>{const mesh=node as THREE.Mesh;if(!mesh.isMesh)return;mesh.geometry=mesh.geometry.clone();if(!mesh.geometry.attributes.normal)mesh.geometry.computeVertexNormals();mesh.castShadow=true;mesh.receiveShadow=true;
      const tune=(original:THREE.Material)=>{let material=original.clone();let mat=material as unknown as {map?:THREE.Texture|null;color?:THREE.Color;metalness?:number;roughness?:number;vertexColors?:boolean;side?:THREE.Side;needsUpdate:boolean;isMeshStandardMaterial?:boolean;isMeshPhysicalMaterial?:boolean};if(mat.map){mat.map.colorSpace=THREE.SRGBColorSpace;mat.color?.setHex(0xffffff);mat.vertexColors=false;mesh.geometry.deleteAttribute('color');}
        else if(!mat.isMeshStandardMaterial&&!mat.isMeshPhysicalMaterial){material=new THREE.MeshStandardMaterial({color:mat.color?.clone()??new THREE.Color(0xffffff),vertexColors:mat.vertexColors??false,metalness:0,roughness:.85,side:THREE.DoubleSide});mat=material as unknown as typeof mat;}
        if(mat.metalness!==undefined)mat.metalness=THREE.MathUtils.clamp(mat.metalness,0,.1);if(mat.roughness!==undefined)mat.roughness=Math.max(.8,Math.min(.9,mat.roughness));mat.side=THREE.DoubleSide;mat.needsUpdate=true;return material;};
      mesh.material=Array.isArray(mesh.material)?mesh.material.map(tune):tune(mesh.material);
    });
    const box=new THREE.Box3().setFromObject(model);const size=box.getSize(new THREE.Vector3());
    const targetHeight=environmentHeights[index],fit=Math.min(targetHeight/Math.max(size.y,.001),8/Math.max(size.x,.001),7/Math.max(size.z,.001));
    model.scale.setScalar(fit);model.updateMatrixWorld(true);const fitted=new THREE.Box3().setFromObject(model),center=fitted.getCenter(new THREE.Vector3());
    model.position.set(-center.x,-fitted.min.y,-center.z);model.rotation.y=rotationY;model.updateMatrixWorld(true);
    const normalizedBounds=new THREE.Box3().setFromObject(model);
    return {model,bounds:normalizedBounds};
  },[source,index,rotationY]);
  const h=environmentHeights[index];
  useEffect(()=>{const fallbackWidth=index>=5?7:5;const worldBounds=bounds?bounds.clone().translate(new THREE.Vector3(...position)):source?null:new THREE.Box3(new THREE.Vector3(-fallbackWidth/2,0,-1.25),new THREE.Vector3(fallbackWidth/2,h,1.25)).translate(new THREE.Vector3(...position));onBounds(index,worldBounds);return()=>onBounds(index,null);},[index,bounds,position,onBounds,source,h]);
  if(model)return <primitive object={model} position={position} dispose={null}/>;

  return <Building position={position} height={h} width={index>=5?7:5} style={index>=5?'modern':index%2?'mid':'old'} color={['#c27a53','#d5a16f','#8c9b82','#83959a'][index%4]}/>;
}
function Courtyard({position,openSide=1,id,onBounds}:{position:[number,number,number];openSide?:1|-1;id:string;onBounds:(id:string,bounds:THREE.Box3|null)=>void}) {
  const [x,_,z]=position;
  return <group>
    <mesh position={[x,.018,z]} receiveShadow><boxGeometry args={[13,.035,9]} /><meshStandardMaterial color="#8d987a" /></mesh>
    {[-1,1].map(side=><Fragment key={`side-${side}`}><mesh position={[x+side*6.4,.42,z]}><boxGeometry args={[.3,.84,9]} /><meshStandardMaterial color="#a99a78" /></mesh><CollisionVolume id={`${id}-side-${side}`} position={[x+side*6.4,.42,z]} size={[.3,.84,9]} onBounds={onBounds}/></Fragment>)}
    <mesh position={[x,.42,z+openSide*4.35]}><boxGeometry args={[13,.84,.3]} /><meshStandardMaterial color="#a99a78" /></mesh><CollisionVolume id={`${id}-back`} position={[x,.42,z+openSide*4.35]} size={[13,.84,.3]} onBounds={onBounds}/>
    <mesh position={[x-openSide*5.15,.42,z-openSide*4.35]}><boxGeometry args={[2.7,.84,.3]} /><meshStandardMaterial color="#a99a78" /></mesh><CollisionVolume id={`${id}-gate-l`} position={[x-openSide*5.15,.42,z-openSide*4.35]} size={[2.7,.84,.3]} onBounds={onBounds}/>
    <mesh position={[x+openSide*5.15,.42,z-openSide*4.35]}><boxGeometry args={[2.7,.84,.3]} /><meshStandardMaterial color="#a99a78" /></mesh><CollisionVolume id={`${id}-gate-r`} position={[x+openSide*5.15,.42,z-openSide*4.35]} size={[2.7,.84,.3]} onBounds={onBounds}/>
  </group>;
}

type VehicleMotion = { speed: number; steering: number };
const VehicleMotionContext = createContext<VehicleMotion | null>(null);

function Beam({ from, to, radius = .035, color = '#343a36' }: { from: [number,number,number]; to: [number,number,number]; radius?: number; color?: string }) {
  const transform = useMemo(() => {
    const start = new THREE.Vector3(...from), end = new THREE.Vector3(...to), dir = end.clone().sub(start);
    return { position: start.add(end).multiplyScalar(.5), quaternion: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),dir.clone().normalize()), length: dir.length() };
  }, [from[0],from[1],from[2],to[0],to[1],to[2]]);
  return <mesh position={transform.position} quaternion={transform.quaternion}><cylinderGeometry args={[radius,radius,transform.length,7]} /><meshStandardMaterial color={color} metalness={.28} roughness={.58} /></mesh>;
}
function Wheel({ position, radius = .34, width = .14, tire = '#202322', spokes = true, steerable = false }: { position: [number,number,number]; radius?: number; width?: number; tire?: string; spokes?: boolean; steerable?: boolean }) {
  const ref=useRef<THREE.Group>(null); const motion=useContext(VehicleMotionContext);
  useFrame((_,dt)=>{if(ref.current&&motion){ref.current.rotation.x += motion.speed*dt/radius;ref.current.rotation.y=THREE.MathUtils.damp(ref.current.rotation.y,steerable?motion.steering:0,10,dt);}});
  return <group ref={ref} position={position}>
    <mesh rotation={[0,0,Math.PI/2]}><cylinderGeometry args={[radius,radius,width,16,1]} /><meshStandardMaterial color={tire} roughness={.96} /></mesh>
    <mesh position={[width*.51,0,0]} rotation={[0,0,Math.PI/2]}><cylinderGeometry args={[radius*.69,radius*.69,.025,16]} /><meshStandardMaterial color="#a7a394" metalness={.62} roughness={.38} /></mesh>
    <mesh position={[-width*.51,0,0]} rotation={[0,0,Math.PI/2]}><cylinderGeometry args={[radius*.69,radius*.69,.025,16]} /><meshStandardMaterial color="#a7a394" metalness={.62} roughness={.38} /></mesh>
    {spokes&&Array.from({length:10},(_,i)=>{const a=i*Math.PI/5;return <Fragment key={i}>{[-1,1].map(side=><mesh key={side} position={[side*width*.54,Math.sin(a)*radius*.34,Math.cos(a)*radius*.34]} rotation={[a,0,Math.PI/2]}><cylinderGeometry args={[.009,.009,radius*.68,5]} /><meshStandardMaterial color="#d3c9ad" metalness={.55} /></mesh>)}</Fragment>;})}
    <mesh rotation={[0,0,Math.PI/2]}><cylinderGeometry args={[radius*.15,radius*.15,width*1.12,10]} /><meshStandardMaterial color="#dbd1b4" metalness={.65} /></mesh>
  </group>;
}
function WheelArch({ position, radius, color='#383d39' }: { position:[number,number,number]; radius:number; color?:string }) {
  const geometry=useMemo(()=>{const points=Array.from({length:13},(_,i)=>{const a=Math.PI*i/12;return new THREE.Vector3(0,radius*Math.sin(a),radius*Math.cos(a));});return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),24,.055,6,false);},[radius]);
  return <mesh position={position} geometry={geometry}><meshStandardMaterial color={color} roughness={.8} /></mesh>;
}
function RickshawHood() {
  const geometry=useMemo(()=>{const shape=new THREE.Shape();shape.moveTo(-.74,1.36);shape.lineTo(-.74,2.16);shape.quadraticCurveTo(-.69,2.8,0,2.92);shape.quadraticCurveTo(.69,2.8,.74,2.16);shape.lineTo(.74,1.36);shape.lineTo(.57,1.5);shape.lineTo(.57,2.13);shape.quadraticCurveTo(.53,2.58,0,2.67);shape.quadraticCurveTo(-.53,2.58,-.57,2.13);shape.lineTo(-.57,1.5);shape.closePath();return new THREE.ExtrudeGeometry(shape,{depth:1.12,bevelEnabled:true,bevelSegments:2,steps:1,bevelSize:.025,bevelThickness:.025,curveSegments:12});},[]);
  return <mesh position={[0,0,.23]} geometry={geometry} castShadow><meshStandardMaterial map={rickshawArtTexture} side={THREE.DoubleSide} roughness={.8} /></mesh>;
}
function RickshawModel() {
  return <group>
    {/* Ground-hugging trike: steerable front wheel, crank, triangulated bicycle frame, rear axle */}
    <Wheel position={[0,.31,-1.28]} radius={.31} width={.085} steerable />
    <Wheel position={[-.87,.34,.57]} radius={.34} width={.12} />
    <Wheel position={[.87,.34,.57]} radius={.34} width={.12} />
    <Beam from={[0,.31,-1.28]} to={[0,.92,-.15]} radius={.035} color="#b99a56" />
    <Beam from={[0,.92,-.15]} to={[-.72,.35,.57]} radius={.04} color="#bfaa68" />
    <Beam from={[0,.92,-.15]} to={[.72,.35,.57]} radius={.04} color="#bfaa68" />
    <Beam from={[0,.48,.12]} to={[-.87,.34,.57]} radius={.035} color="#b6a35f" />
    <Beam from={[0,.48,.12]} to={[.87,.34,.57]} radius={.035} color="#b6a35f" />
    <Beam from={[0,.31,-1.28]} to={[0,1.03,-1.03]} radius={.045} color="#bb9c56" />
    <Beam from={[-.48,.36,.57]} to={[.48,.36,.57]} radius={.035} color="#b79c58" />
    <mesh position={[0,.49,.12]} rotation={[Math.PI/2,0,0]}><cylinderGeometry args={[.16,.16,.09,12]} /><meshStandardMaterial color="#39352c" /></mesh>
    <Beam from={[-.23,.46,.12]} to={[.23,.46,.12]} radius={.025} color="#62563e" />
    <mesh position={[.1,.42,.36]} rotation={[Math.PI/2,0,0]}><cylinderGeometry args={[.19,.19,.48,12]} /><meshStandardMaterial color="#35352e" /></mesh>
    <Beam from={[.12,.42,.13]} to={[.12,.42,.59]} radius={.018} color="#b89e5f" />
    <mesh position={[0,.98,-.18]}><boxGeometry args={[.38,.11,.42]} /><meshStandardMaterial color="#342e26" /></mesh>
    <Beam from={[-.43,1.17,-1.03]} to={[.43,1.17,-1.03]} radius={.035} color="#8b7650" />
    <Beam from={[-.43,1.17,-1.03]} to={[-.34,1.05,-.88]} radius={.04} color="#292a25" />
    <Beam from={[.43,1.17,-1.03]} to={[.34,1.05,-.88]} radius={.04} color="#292a25" />
    {/* Rear passenger tub, raised footboard, padded floral bench and arm rails */}
    <mesh position={[0,.72,.66]} castShadow><boxGeometry args={[1.54,.62,1.18]} /><meshStandardMaterial color="#17744e" roughness={.72} /></mesh>
    <mesh position={[0,.39,1.23]}><boxGeometry args={[1.18,.1,.36]} /><meshStandardMaterial color="#c39c53" /></mesh>
    <mesh position={[0,1.08,.47]}><boxGeometry args={[1.34,.17,.52]} /><meshStandardMaterial color="#a73f39" /></mesh>
    <mesh position={[0,1.19,.47]}><boxGeometry args={[1.24,.07,.43]} /><meshStandardMaterial map={rickshawArtTexture} roughness={.82} /></mesh>
    {[-.73,.73].map(x=><group key={x}><Beam from={[x,.81,.12]} to={[x,1.05,.3]} radius={.035} color="#dfb451"/><Beam from={[x,1.05,.3]} to={[x,1.05,.9]} radius={.035} color="#dfb451"/><Beam from={[x,.77,1.16]} to={[x,1.06,1.16]} radius={.045} color="#d3a64e"/></group>)}
    <mesh position={[0,.62,1.2]}><boxGeometry args={[1.35,.12,.1]} /><meshStandardMaterial color="#e2c575" /></mesh>
    {/* Tall arched folding hood. Extruded curved silhouette uses original hand-painted Dhaka floral canvas. */}
    <RickshawHood />
    {[-.74,.74].map(x=><Beam key={x} from={[x,1.35,.25]} to={[x,2.18,.25]} radius={.028} color="#d5b160"/>)}
    <mesh position={[0,1.55,-.63]}><boxGeometry args={[.68,.08,.16]} /><meshStandardMaterial color="#c24039" /></mesh>
    {/* Painted mudguards */}
    <mesh position={[0,.44,-1.28]} scale={[.44,.12,.34]}><sphereGeometry args={[1,12,8]} /><meshStandardMaterial color="#d54d3d" /></mesh>
    {[-.87,.87].map(x=><mesh key={x} position={[x,.49,.57]} scale={[.18,.13,.48]}><sphereGeometry args={[1,12,8]} /><meshStandardMaterial color="#e4b848" /></mesh>)}
  </group>;
}
function CngModel() {
  const bodyGeometry=useMemo(()=>new RoundedBoxGeometry(.62,.68,1.28,3,.1),[]);
  return <group>
    <Wheel position={[0,.32,-.86]} radius={.32} width={.17} spokes={false} steerable />
    <Wheel position={[-.86,.32,.76]} radius={.32} width={.16} spokes={false} />
    <Wheel position={[.86,.32,.76]} radius={.32} width={.16} spokes={false} />
    <WheelArch position={[0,.32,-.86]} radius={.34} color="#188d59" />
    {[-.99,.99].map(x=><WheelArch key={x} position={[x,.32,.76]} radius={.34} color="#178a58"/>)}
    {/* Rounded bright-green lower tub and wheel skirts */}
    {[-.51,.51].map(x=><mesh key={x} geometry={bodyGeometry} position={[x,.67,.18]} castShadow><meshStandardMaterial map={cngPaintTexture} roughness={.55} /></mesh>)}
    <mesh position={[0,.86,-.91]} rotation={[.16,0,0]}><boxGeometry args={[1.52,.42,.55]} /><meshStandardMaterial map={cngPaintTexture} roughness={.48} /></mesh>
    <mesh position={[0,.48,.93]}><boxGeometry args={[1.45,.35,.34]} /><meshStandardMaterial map={cngPaintTexture} /></mesh>
    <mesh position={[0,.55,-.86]} scale={[.5,.16,.48]}><sphereGeometry args={[1,12,8]} /><meshStandardMaterial color="#13884f" /></mesh>
    <mesh position={[0,.38,-1.08]}><boxGeometry args={[1.3,.16,.2]} /><meshStandardMaterial color="#202b29" metalness={.5} /></mesh>
    {/* Yellow-framed windscreen, wiper, mirrors, grille cage and lamps */}
    <mesh position={[0,1.33,-.91]} rotation={[-.12,0,0]}><boxGeometry args={[1.34,.73,.055]} /><meshStandardMaterial color="#b2d3ca" transparent opacity={.66} roughness={.2} /></mesh>
    {[-.73,.73].map(x=><Beam key={`trim${x}`} from={[x,1.0,-.9]} to={[x,1.72,-.87]} radius={.045} color="#e8bb3f"/>)}
    <Beam from={[-.74,1.72,-.86]} to={[.74,1.72,-.86]} radius={.05} color="#e8bb3f"/>
    <Beam from={[-.48,1.19,-.96]} to={[.48,1.19,-.96]} radius={.018} color="#343a38"/>
    <Beam from={[-.4,.92,-.74]} to={[-.68,1.74,-.76]} radius={.035} color="#222724"/><Beam from={[.4,.92,-.74]} to={[.68,1.74,-.76]} radius={.035} color="#222724"/>
    {[-.94,.94].map(x=><group key={x}><Beam from={[x,.9,-.74]} to={[x*1.22,1.42,-.68]} radius={.025} color="#3a3932"/><mesh position={[x*1.22,1.43,-.68]}><boxGeometry args={[.25,.12,.12]} /><meshStandardMaterial color="#282d2a" /></mesh></group>)}
    {[-.44,-.22,0,.22,.44].map(x=><Beam key={x} from={[x,.38,-1.18]} to={[x,.89,-1.14]} radius={.023} color="#bec2b6"/>)}
    {[-.56,.56].map(x=><mesh key={x} position={[x,.78,-1.17]}><sphereGeometry args={[.12,10,8]} /><meshStandardMaterial color="#fff1c0" emissive="#ffd16c" emissiveIntensity={.7} /></mesh>)}
    {/* Open passenger side with bars, dark bench, and supported curved canvas canopy */}
    <mesh position={[0,1.05,.67]}><boxGeometry args={[1.18,.26,.48]} /><meshStandardMaterial color="#182822" /></mesh>
    {[-.78,.78].map(x=><group key={x}><Beam from={[x,.68,-.58]} to={[x,1.91,-.44]} radius={.045} color="#e2c24b"/><Beam from={[x,1.91,-.44]} to={[x,2.02,.93]} radius={.045} color="#e2c24b"/>{[1.12,1.42].map(y=><Beam key={y} from={[x,y,-.35]} to={[x,y,.82]} radius={.023} color="#d2c9a7"/>)}</group>)}
    <mesh position={[0,2.0,.15]} scale={[.9,.34,1.16]}><sphereGeometry args={[1,14,8]} /><meshStandardMaterial color="#176d45" roughness={.85} /></mesh>
    <mesh position={[0,1.38,1.07]}><boxGeometry args={[1.12,.38,.08]} /><meshStandardMaterial color="#178d59" /></mesh>
    <Beam from={[-.78,.36,.76]} to={[.78,.36,.76]} radius={.035} color="#41443f"/>
  </group>;
}
function PuranShop({id,position,rotationY=0,label,color,onBounds}:{id:string;position:[number,number,number];rotationY?:number;label:string;color:string;onBounds:(id:string,bounds:THREE.Box3|null)=>void}) {
  const width=5.2,height=4.35,depth=2.7;
  return <group position={[position[0],position[1]+.14,position[2]]} rotation={[0,rotationY,0]}>
    <mesh position={[0,height/2,0]} castShadow><boxGeometry args={[width,height,depth]}/><meshStandardMaterial color={color} roughness={.92}/></mesh>
    <mesh position={[0,.32,depth/2+.025]}><boxGeometry args={[1.65,.62,.06]}/><meshStandardMaterial color="#273c38"/></mesh>
    <mesh position={[-1.65,2.05,depth/2+.03]}><boxGeometry args={[1.1,1.15,.06]}/><meshStandardMaterial color="#6d9991" roughness={.32}/></mesh>
    <mesh position={[1.65,2.05,depth/2+.03]}><boxGeometry args={[1.1,1.15,.06]}/><meshStandardMaterial color="#6d9991" roughness={.32}/></mesh>
    <mesh position={[0,3.24,depth/2+.08]}><boxGeometry args={[4.7,.65,.16]}/><meshStandardMaterial color="#315344"/></mesh>
    <Html position={[0,3.25,depth/2+.18]} center distanceFactor={11}><div className="shop-sign">{label}<small>পুরান ঢাকা · OPEN</small></div></Html>
    <mesh position={[0,height+.12,0]}><boxGeometry args={[width+.25,.24,depth+.2]}/><meshStandardMaterial color="#8d7661"/></mesh>
    <CollisionVolume id={id} position={[0,(height+.25)/2,.1]} size={[width+.35,height+.25,depth+.4]} onBounds={onBounds}/>
  </group>;
}
function PuranResidence({id,position,width=5.6,depth=4.6,height=10,color='#9e5d4c',onBounds}:{id:string;position:[number,number,number];width?:number;depth?:number;height?:number;color?:string;onBounds:(id:string,bounds:THREE.Box3|null)=>void}) {
  const floors=Math.max(2,Math.round(height/3));
  return <group position={position}>
    <mesh position={[0,height/2,0]} castShadow receiveShadow><boxGeometry args={[width,height,depth]}/><meshStandardMaterial color={color} roughness={.94}/></mesh>
    {Array.from({length:floors},(_,floor)=><Fragment key={floor}>
      <mesh position={[0,.72+floor*2.9,depth/2+.12]}><boxGeometry args={[width+.28,.14,.46]}/><meshStandardMaterial color="#776254"/></mesh>
      {[-1,1].map(side=><mesh key={side} position={[side*width*.26,.72+floor*2.9,depth/2+.38]}><boxGeometry args={[.08,.65,.08]}/><meshStandardMaterial color="#343936"/></mesh>)}
      {[-1,1].map(side=><mesh key={`window-${side}`} position={[side*width*.22,1.75+floor*2.9,depth/2+.035]}><boxGeometry args={[.72,1.05,.06]}/><meshStandardMaterial color="#354745"/></mesh>)}
    </Fragment>)}
    {[-1,1].map(side=><mesh key={`parapet-${side}`} position={[side*(width/2-.08),height+.32,0]}><boxGeometry args={[.16,.64,depth]}/><meshStandardMaterial color="#a36b57"/></mesh>)}
    <mesh position={[0,height+.3,0]}><boxGeometry args={[width,.16,depth]}/><meshStandardMaterial color="#c08b6d"/></mesh>
    <mesh position={[width*.28,height+1.25,-depth*.18]}><cylinderGeometry args={[.52,.58,1.9,10]}/><meshStandardMaterial color="#597b85" metalness={.08} roughness={.78}/></mesh>
    <CollisionVolume id={id} position={[0,(height+2.2)/2,.3]} size={[width+.35,height+2.2,depth+1.2]} onBounds={onBounds}/>
  </group>;
}
function PuranLandmark({kind,position,id,onBounds}:{kind:'mosque'|'temple';position:[number,number,number];id:string;onBounds:(id:string,bounds:THREE.Box3|null)=>void}) {
  const mosque=kind==='mosque',wall=mosque?'#c9d6c4':'#c98a70',roof=mosque?'#6a9a87':'#a44e3a';
  const [x,_,z]=position;
  return <group>
    <mesh position={[x,.035,z]} receiveShadow><boxGeometry args={[12,.07,9]}/><meshStandardMaterial color={mosque?'#c9c0a8':'#bda98e'} roughness={.96}/></mesh>
    {[-1,1].map(side=><Fragment key={`side-${side}`}><mesh position={[x+side*5.85,.48,z]}><boxGeometry args={[.3,.92,9]}/><meshStandardMaterial color="#a99070"/></mesh><CollisionVolume id={`${id}-wall-${side}`} position={[x+side*5.85,.48,z]} size={[.3,.92,9]} onBounds={onBounds}/></Fragment>)}
    <mesh position={[x,.48,z-4.35]}><boxGeometry args={[12,.92,.3]}/><meshStandardMaterial color="#a99070"/></mesh><CollisionVolume id={`${id}-backwall`} position={[x,.48,z-4.35]} size={[12,.92,.3]} onBounds={onBounds}/>
    {[-1,1].map(side=><Fragment key={`gate-${side}`}><mesh position={[x+side*4.65,.48,z+4.35]}><boxGeometry args={[2.7,.92,.3]}/><meshStandardMaterial color="#a99070"/></mesh><CollisionVolume id={`${id}-gatewall-${side}`} position={[x+side*4.65,.48,z+4.35]} size={[2.7,.92,.3]} onBounds={onBounds}/></Fragment>)}
    {[-1,1].map(side=><Fragment key={`gatepost-${side}`}><mesh position={[x+side*5.6,1.35,z+4.35]} castShadow><boxGeometry args={[.52,1.75,.52]}/><meshStandardMaterial color={roof}/></mesh><CollisionVolume id={`${id}-gatepost-${side}`} position={[x+side*5.6,1.35,z+4.35]} size={[.52,1.75,.52]} onBounds={onBounds}/></Fragment>)}
    <mesh position={[x,2.22,z+4.35]}><boxGeometry args={[3.6,.24,.42]}/><meshStandardMaterial color={roof}/></mesh>
    {mosque?<group>
      <mesh position={[x,2.5,z-6.8]} castShadow><boxGeometry args={[7,4.2,3.6]}/><meshStandardMaterial color={wall} roughness={.88}/></mesh>
      <mesh position={[x,4.85,z-6.8]}><sphereGeometry args={[1.85,14,10]}/><meshStandardMaterial color="#92b9a0" roughness={.75}/></mesh>
      {[-1,1].flatMap(sx=>[-1,1].map(sz=><Fragment key={`${sx}-${sz}`}><mesh position={[x+sx*3.35,3.5,z-6.8+sz*1.2]}><cylinderGeometry args={[.3,.38,7,9]}/><meshStandardMaterial color={wall}/></mesh><mesh position={[x+sx*3.35,7.15,z-6.8+sz*1.2]}><coneGeometry args={[.48,1.1,8]}/><meshStandardMaterial color={roof}/></mesh></Fragment>))}
      <mesh position={[x,2.3,z-5.9]}><boxGeometry args={[1.4,2.6,.08]}/><meshStandardMaterial color="#425d54"/></mesh>
      <CollisionVolume id={`${id}-building`} position={[x,4,z-6.8]} size={[8,8,4.5]} onBounds={onBounds}/>
    </group>:<group>
      <mesh position={[x,2.4,z-6.8]} castShadow><boxGeometry args={[6.4,4.1,3.6]}/><meshStandardMaterial color="#d6a184" roughness={.9}/></mesh>
      <mesh position={[x,5.4,z-6.8]}><coneGeometry args={[2.1,3.4,8]}/><meshStandardMaterial color="#ad583e"/></mesh>
      <mesh position={[x,7.85,z-6.8]}><coneGeometry args={[.9,2,8]}/><meshStandardMaterial color="#c07857"/></mesh>
      <mesh position={[x,2.2,z-5.9]}><torusGeometry args={[.72,.12,8,16,Math.PI]}/><meshStandardMaterial color="#773e32"/></mesh>
      <CollisionVolume id={`${id}-building`} position={[x,4.5,z-6.8]} size={[7,9,5]} onBounds={onBounds}/>
      <group position={[x+4,0,z+.6]}><mesh position={[0,1.25,0]}><cylinderGeometry args={[.18,.3,2.5,7]}/><meshStandardMaterial color="#78563b"/></mesh><mesh position={[0,3.2,0]}><icosahedronGeometry args={[1.65,1]}/><meshStandardMaterial color="#3f8050" flatShading/></mesh><CollisionVolume id={`${id}-tree`} position={[0,2.4,0]} size={[3.5,4.8,3.5]} onBounds={onBounds}/></group>
    </group>}
    <mesh position={[x,1.72,z+4.58]}><boxGeometry args={[3.7,.8,.12]}/><meshStandardMaterial color={roof}/></mesh><Html position={[x,1.72,z+4.68]} center distanceFactor={13}><div className="shop-sign">{mosque?'মসজিদ':'মন্দির'}<small>{mosque?'MOSQUE':'TEMPLE'} · PURAN DHAKA</small></div></Html>
  </group>;
}
function PuranDhakaDistrict({night,onBounds}:{night:boolean;onBounds:(id:string,bounds:THREE.Box3|null)=>void}) {
  const localShopRows=[
    ...[-16,-9].map((x,j)=>({id:`puran-main-n-${j}`,p:[x,0,-10.5] as [number,number,number],r:0})),
    ...[-46,-40,-34,-16].map((x,j)=>({id:`puran-main-s-${j}`,p:[x,0,10.5] as [number,number,number],r:Math.PI})),
    ...[-14,-37].flatMap((z,j)=>[{id:`puran-goli-w-${j}`,p:[-35.8,0,z] as [number,number,number],r:Math.PI/2},{id:`puran-goli-e-${j}`,p:[-28.2,0,z] as [number,number,number],r:-Math.PI/2}]),
    {id:'puran-cross-south-shop',p:[-25,0,-21] as [number,number,number],r:Math.PI},
    ...[-46,-39,-32,-25,-18].map((x,j)=>({id:`puran-ring-shop-${j}`,p:[x,0,-58] as [number,number,number],r:0})),
  ];
  const homes:[string,[number,number,number],number,number,number,string][]=[
    ['puran-home-sw-a',[-49,0,-19],5.7,4.6,9.8,'#9b5948'],['puran-home-sw-b',[-43,0,-19],5.4,4.5,12,'#aa6551'],
    ['puran-home-sw-d',[-37.5,0,-19],5,4.4,11.5,'#a25e4a'],
    ['puran-home-nw-a',[-50.7,0,-32],2.5,4.3,9,'#b26f54'],['puran-home-ne-a',[-12.2,0,-32],2.5,4.3,10,'#a55d49'],
    ['puran-home-se-a',[-22,0,-15],5.4,4.5,11,'#9e5948'],['puran-home-se-b',[-17,0,-19],5.4,4.5,13,'#ad6b55'],
    ['puran-home-se-c',[-14,0,-19],4.8,4.3,9.5,'#985642'],
  ];
  return <group>
    {/* Outer four-lane arterial ring around the Puran quarter; southern leg is the existing boulevard */}
    <mesh position={[-31.5,-.06,-48]} receiveShadow><boxGeometry args={[53,.12,12]}/><meshStandardMaterial map={asphaltTexture} roughness={.96} metalness={0}/></mesh>
    <mesh position={[-58,-.06,-24]} receiveShadow><boxGeometry args={[12,.12,48]}/><meshStandardMaterial map={asphaltTexture} roughness={.96} metalness={0}/></mesh>
    <mesh position={[-5,-.06,-24]} receiveShadow><boxGeometry args={[12,.12,48]}/><meshStandardMaterial map={asphaltTexture} roughness={.96} metalness={0}/></mesh>
    {[-1,1].map(side=><Fragment key={`north-walk-${side}`}><mesh position={[-31.5,0,-48+side*7]} receiveShadow><boxGeometry args={[53,.28,2.2]}/><meshStandardMaterial color="#a9a293" roughness={.94}/></mesh><mesh position={[-58+side*7,0,-24]} receiveShadow><boxGeometry args={[2.2,.28,48]}/><meshStandardMaterial color="#a9a293" roughness={.94}/></mesh><mesh position={[-5+side*7,0,-24]} receiveShadow><boxGeometry args={[2.2,.28,48]}/><meshStandardMaterial color="#a9a293" roughness={.94}/></mesh></Fragment>)}
    {[-51,-48,-45].map((z,i)=>Array.from({length:10},(_,j)=><mesh key={`outer-h-${i}-${j}`} position={[-56+j*5.4,-.002,z]}><boxGeometry args={[2.4,.02,.12]}/><meshStandardMaterial color="#e7dfc9"/></mesh>))}
    {[-61,-58,-55,-8,-5,-2].map((x,i)=>Array.from({length:8},(_,j)=><mesh key={`outer-v-${i}-${j}`} position={[x,-.002,-45+j*5.7]}><boxGeometry args={[.12,.02,2.5]}/><meshStandardMaterial color="#e7dfc9"/></mesh>))}
    {/* Two-lane brick-worn goli grid, connected to the arterial through the named gate */}
    <mesh position={[-32,-.035,-26]} receiveShadow><boxGeometry args={[4.8,.07,40]}/><meshStandardMaterial map={asphaltTexture} color="#918574" roughness={.97} metalness={0}/></mesh>
    <mesh position={[-32,-.035,-25]} receiveShadow><boxGeometry args={[44,.07,4.8]}/><meshStandardMaterial map={asphaltTexture} color="#918574" roughness={.97} metalness={0}/></mesh>
    {[-34.55,-29.45].map(x=><mesh key={x} position={[x,.065,-26]}><boxGeometry args={[.16,.13,38]}/><meshStandardMaterial color="#b7aa93" roughness={.95}/></mesh>)}
    {[-27.55,-22.45].map(z=><mesh key={z} position={[-32,.065,z]}><boxGeometry args={[44,.13,.16]}/><meshStandardMaterial color="#b7aa93" roughness={.95}/></mesh>)}
    {/* Puran Dhaka arched entry gate, clear 6.4 m opening and low mounted nameplate */}
    <mesh position={[-35.7,1.75,-8.8]} castShadow><boxGeometry args={[.9,3.5,1]}/><meshStandardMaterial color="#9b674d"/></mesh><CollisionVolume id="puran-gate-left" position={[-35.7,1.75,-8.8]} size={[.9,3.5,1]} onBounds={onBounds}/>
    <mesh position={[-28.3,1.75,-8.8]} castShadow><boxGeometry args={[.9,3.5,1]}/><meshStandardMaterial color="#9b674d"/></mesh><CollisionVolume id="puran-gate-right" position={[-28.3,1.75,-8.8]} size={[.9,3.5,1]} onBounds={onBounds}/>
    <mesh position={[-32,1.2,-8.8]}><torusGeometry args={[3.25,.28,10,24,Math.PI]}/><meshStandardMaterial color="#a96e50"/></mesh>
    <Html position={[-32,4.22,-8.55]} center distanceFactor={12}><div className="district-sign" style={{'--sign':'#b87955'} as React.CSSProperties}><span>OLD CITY · DISTRICT 01</span><b>পুরান ঢাকা</b><small>PURAN DHAKA</small></div></Html>
    {/* Signal poles and suspended power wires stay on the curb, outside all carriageways */}
    {[-55,-32,-8].map((x,i)=><group key={`signal-${i}`} position={[x,0,-6.5]}><mesh position={[0,2.8,0]}><cylinderGeometry args={[.09,.13,5.6,7]}/><meshStandardMaterial color="#45463e"/></mesh><mesh position={[.36,4.6,0]}><boxGeometry args={[.65,1.05,.38]}/><meshStandardMaterial color="#30362f"/></mesh>{[0,1,2].map(n=><mesh key={n} position={[.36,4.92-n*.31,.21]}><sphereGeometry args={[.105,8,6]}/><meshStandardMaterial color={n===0?'#c34b3c':'#827f62'} emissive={n===0?'#bc332a':'#000000'} emissiveIntensity={night&&n===0?1:.05}/></mesh>)}</group>)}
    {[-50,-42,-22,-14].map((x,i)=><group key={`wirepole-${i}`} position={[x,0,-6.5]}><mesh position={[0,4.1,0]}><cylinderGeometry args={[.1,.15,8.2,7]}/><meshStandardMaterial color="#594d3d"/></mesh><mesh position={[0,8.1,0]}><boxGeometry args={[.85,.08,.12]}/><meshStandardMaterial color="#45443c"/></mesh></group>)}
    {[-50,-34,-18].map((start,i)=>{const curve=new THREE.CatmullRomCurve3([new THREE.Vector3(start,8.05,-6.5),new THREE.Vector3(start+8,7.35,-6.5),new THREE.Vector3(start+16,8.05,-6.5)]);return <mesh key={`sagwire-${i}`} geometry={new THREE.TubeGeometry(curve,24,.022,5,false)}><meshStandardMaterial color="#262b29"/></mesh>;})}
    {/* Corner shops along both boulevard sidewalks; facades face the road */}
    {localShopRows.map((shop,i)=><PuranShop key={shop.id} id={shop.id} position={shop.p} rotationY={shop.r} label={['মুদি দোকান','বিরিয়ানি','চায়ের দোকান','ফার্মেসি','দর্জি','চায়ের দোকান'][i%6]} color={['#c88459','#98745b','#bd8954','#8b9a78','#aa6252','#b47b55'][i%6]} onBounds={onBounds}/>)}
    {/* Dense weathered red-brick 2–4 storey streets, balconies, grills, parapets and rooftop tanks */}
    {homes.map(([id,pos,width,depth,height,color])=><PuranResidence key={id} id={id} position={pos} width={width} depth={depth} height={height} color={color} onBounds={onBounds}/>)}
    <PuranLandmark kind="temple" id="puran-temple" position={[-43,0,-32.4]} onBounds={onBounds}/>
    <PuranLandmark kind="mosque" id="puran-mosque" position={[-20,0,-32.4]} onBounds={onBounds}/>
  </group>;
}

function VehicleLights({ night, width, frontZ }: { night: boolean; width: number; frontZ: number }) {
  return <group>{[-1,1].map(side=><Fragment key={side}><mesh position={[side*width/2,.82,frontZ]}><sphereGeometry args={[.13,8,6]} /><meshStandardMaterial color={night?'#fff1ba':'#b8a36a'} emissive="#ffcf70" emissiveIntensity={night?1.8:.12} /></mesh><mesh position={[side*width/2,.62,-frontZ]}><sphereGeometry args={[.09,8,6]} /><meshStandardMaterial color="#c84636" emissive="#d52d25" emissiveIntensity={night?.7:.05} /></mesh></Fragment>)}{night&&<pointLight position={[0,1,frontZ]} color="#ffd998" intensity={1.5} distance={10} decay={2} />}</group>;
}
const externalVehicleUrls: Record<Vehicle,string> = {
  rickshaw:'https://files.catbox.moe/fxit98.glb', cng:'https://files.catbox.moe/w1pktd.glb',
  leguna:'https://files.catbox.moe/cdpjv8.glb', bus:'https://files.catbox.moe/k6fwhl.glb',
  motorbike:'https://files.catbox.moe/ghw197.glb',
};
const vehicleLoadCache = new Map<Vehicle,Promise<THREE.Group>>();
function loadVehicleScene(type: Vehicle): Promise<THREE.Group> {
  const cached=vehicleLoadCache.get(type); if(cached) return cached;
  const loader=new GLTFLoader();
  const load=(url:string)=>new Promise<THREE.Group>((resolve,reject)=>loader.load(url,gltf=>resolve(gltf.scene),undefined,reject));
  const promise=load(externalVehicleUrls[type]).catch(()=>load(`/models/${type}.glb`));
  vehicleLoadCache.set(type,promise);
  promise.catch(()=>vehicleLoadCache.delete(type));
  return promise;
}
const vehicleTargetSize: Record<Vehicle,[number,number,number]> = {
  rickshaw:[2.05,3.0,3.15], cng:[2.0,2.45,2.75], leguna:[2.15,3.0,4.5], bus:[2.4,3.0,6.1], motorbike:[.9,1.8,2.0],
};
// Per-source yaw offsets are intentionally centralized for easy asset-specific tuning.
const modelYawOffset: Record<Vehicle,number> = {rickshaw:Math.PI,cng:Math.PI,leguna:Math.PI,bus:Math.PI,motorbike:Math.PI};
function normalizeVehicleScene(source: THREE.Group, type: Vehicle) {
  const scene=source.clone(true);
  scene.traverse(node=>{
    const mesh=node as THREE.Mesh;
    if(!mesh.isMesh) return;
    mesh.castShadow=true; mesh.receiveShadow=true;
    mesh.geometry=mesh.geometry.clone();
    if(!mesh.geometry.attributes.normal) mesh.geometry.computeVertexNormals();
    const configure=(sourceMaterial:THREE.Material)=>{
      const material=sourceMaterial.clone();
      const mat=material as THREE.MeshStandardMaterial;
      if(mat.map){
        mat.map.colorSpace=THREE.SRGBColorSpace;
        mat.color?.setHex(0xffffff);
        mat.vertexColors=false;
        mesh.geometry.deleteAttribute('color');
      }
      if('metalness' in mat) mat.metalness=THREE.MathUtils.clamp(mat.metalness??0,0,.1);
      if('roughness' in mat) mat.roughness=Math.max(.8,Math.min(.9,mat.roughness??.85));
      if('side' in mat) mat.side=THREE.DoubleSide;
      mat.needsUpdate=true;
      return material;
    };
    mesh.material=Array.isArray(mesh.material)?mesh.material.map(configure):configure(mesh.material);
  });
  scene.updateMatrixWorld(true);
  const root=new THREE.Group();
  root.rotation.y=modelYawOffset[type];
  root.add(scene); root.updateMatrixWorld(true);
  const bounds=new THREE.Box3().setFromObject(root); const size=bounds.getSize(new THREE.Vector3());
  const target=vehicleTargetSize[type];
  const scale=Math.min(target[0]/Math.max(size.x,.001),target[1]/Math.max(size.y,.001),target[2]/Math.max(size.z,.001));
  root.scale.setScalar(scale); root.updateMatrixWorld(true);
  const fitted=new THREE.Box3().setFromObject(root); const center=fitted.getCenter(new THREE.Vector3());
  root.position.set(-center.x,-fitted.min.y,-center.z); root.updateMatrixWorld(true);
  const wheels:THREE.Object3D[]=[];
  root.traverse(node=>{if(/wheel|tire|tyre/i.test(node.name)) wheels.push(node);});
  root.userData.vehicleWheels=wheels;
  return root;
}
function LoadedVehicle({ type, night }: { type:Vehicle; night:boolean }) {
  const [source,setSource]=useState<THREE.Group|null>(null); const motion=useContext(VehicleMotionContext);
  useEffect(()=>{let active=true;loadVehicleScene(type).then(scene=>{if(active)setSource(scene);}).catch(()=>{if(active)setSource(null);});return()=>{active=false;};},[type]);
  const normalized=useMemo(()=>source?normalizeVehicleScene(source,type):null,[source,type]);
  const extents=useMemo(()=>{if(!normalized)return null;const box=new THREE.Box3().setFromObject(normalized);return {width:box.max.x-box.min.x,frontZ:box.min.z,backZ:box.max.z,height:box.max.y};},[normalized]);
  useFrame((_,dt)=>{if(normalized&&motion){for(const wheel of normalized.userData.vehicleWheels as THREE.Object3D[]){wheel.rotation.x+=motion.speed*dt/.34;}}});
  const fallback=type==='rickshaw'?<RickshawModel />:type==='cng'?<CngModel />:type==='leguna'?<LegunaModel />:type==='bus'?<LocalBusModel />:<MotorbikeModel />;
  const dims=type==='rickshaw'?{width:1.9,frontZ:-1.48}:type==='cng'?{width:1.95,frontZ:-1.2}:type==='leguna'?{width:2.1,frontZ:-2.0}:type==='bus'?{width:2.4,frontZ:-3.05}:{width:.85,frontZ:-1.05};
  return <group>{normalized?<><primitive object={normalized} dispose={null}/>{night&&extents&&<pointLight position={[0,Math.min(1.5,extents.height*.45),extents.frontZ]} color="#ffd998" intensity={1.2} distance={10} decay={2}/>}</>:<>{fallback}<VehicleLights night={night} {...dims}/></>}</group>;
}
function ProceduralVehicle({ type, night }: { type: Vehicle; night: boolean }) {
  return <LoadedVehicle type={type} night={night}/>;
}
function VehicleModel({ type, night = false }: { type: Vehicle; night?: boolean }) {
  return <ProceduralVehicle type={type} night={night} />;
}
function MotorbikeModel() {
  return <group>
    <Wheel position={[0,.34,-.92]} radius={.34} width={.12} steerable />
    <Wheel position={[0,.34,.88]} radius={.34} width={.13} />
    {/* Red sculpted tank and long dark saddle */}
    <mesh position={[0,.93,-.12]} scale={[.46,.4,.66]}><sphereGeometry args={[1,12,9]} /><meshStandardMaterial map={motorbikePaintTexture} roughness={.38} metalness={.2} /></mesh>
    <mesh position={[0,1.05,.48]} rotation={[.1,0,0]}><capsuleGeometry args={[.22,.72,4,10]} /><meshStandardMaterial color="#202322" roughness={.86} /></mesh>
    <Beam from={[-.28,1.2,.64]} to={[-.28,1.33,1.06]} radius={.025} color="#b7b9b2"/><Beam from={[-.28,1.33,1.06]} to={[.28,1.33,1.06]} radius={.025} color="#b7b9b2"/><Beam from={[.28,1.33,1.06]} to={[.28,1.2,.64]} radius={.025} color="#b7b9b2"/>
    {/* Frame, engine, rear swingarm and polished exhaust */}
    <Beam from={[0,.42,-.92]} to={[0,.85,-.15]} radius={.045} color="#393e3a"/><Beam from={[0,.85,-.15]} to={[0,.42,.88]} radius={.05} color="#4d534d"/>
    <mesh position={[0,.6,.06]}><boxGeometry args={[.4,.44,.52]} /><meshStandardMaterial color="#777873" metalness={.7} roughness={.36} /></mesh>
    <Beam from={[.27,.42,.5]} to={[.32,.34,1.02]} radius={.055} color="#6e716e"/><Beam from={[.32,.34,1.02]} to={[.32,.35,.2]} radius={.055} color="#6e716e"/>
    <Beam from={[.31,.36,.34]} to={[.36,.36,1.0]} radius={.065} color="#b8b7ad"/>
    {/* Telescopic fork, chrome round headlight, handlebars and twin mirrors */}
    <Beam from={[-.16,.38,-.92]} to={[-.25,1.18,-.78]} radius={.045} color="#bfc1ba"/><Beam from={[.16,.38,-.92]} to={[.25,1.18,-.78]} radius={.045} color="#bfc1ba"/>
    <mesh position={[0,1.12,-.79]}><sphereGeometry args={[.22,12,10]} /><meshStandardMaterial color="#f2d991" emissive="#ffdc83" emissiveIntensity={.3} metalness={.25} /></mesh>
    <Beam from={[-.52,1.2,-.78]} to={[.52,1.2,-.78]} radius={.035} color="#343936"/>
    {[-.55,.55].map(x=><group key={x}><Beam from={[x,1.22,-.78]} to={[x*1.22,1.55,-.68]} radius={.025} color="#282b29"/><mesh position={[x*1.22,1.61,-.68]}><sphereGeometry args={[.12,10,7]} /><meshStandardMaterial color="#737975" metalness={.68} roughness={.28} /></mesh></group>)}
    <mesh position={[0,.54,-.94]}><sphereGeometry args={[.33,10,6]} /><meshStandardMaterial color="#b91f28" /></mesh>
    <mesh position={[0,1.4,.98]}><boxGeometry args={[.08,.12,.28]} /><meshStandardMaterial color="#b5b7b0" metalness={.6} /></mesh>
  </group>;
}
function LegunaModel() {
  const cabGeometry=useMemo(()=>new RoundedBoxGeometry(1.66,1.48,1.65,3,.12),[]);
  return <group>
    {[-.9,.9].flatMap(x=>[-1.42,1.25].map(z=><Fragment key={`${x}-${z}`}><Wheel position={[x,.35,z]} radius={.35} width={.18} spokes={false} steerable={z<0} /><WheelArch position={[x*1.13,.35,z]} radius={.36} color="#d2b43e" /></Fragment>))}
    {/* Mini-truck front cab with blue paint, yellow livery and raked glass */}
    <mesh geometry={cabGeometry} position={[0,.89,-1.02]} castShadow><meshStandardMaterial map={legunaPaintTexture} roughness={.48} /></mesh>
    <mesh position={[0,1.57,-1.57]} rotation={[-.15,0,0]}><boxGeometry args={[1.36,.62,.045]} /><meshStandardMaterial color="#9bc9d4" transparent opacity={.76} roughness={.2} /></mesh>
    <mesh position={[0,.49,-1.84]}><boxGeometry args={[1.66,.18,.14]} /><meshStandardMaterial color="#dfbd41" /></mesh>
    <mesh position={[0,.77,-1.89]}><boxGeometry args={[.52,.15,.06]} /><meshStandardMaterial color="#1c3137" /></mesh>
    {[-.57,.57].map(x=><mesh key={x} position={[x,.96,-1.89]}><boxGeometry args={[.26,.2,.06]} /><meshStandardMaterial color="#f4dc91" emissive="#f7ce69" emissiveIntensity={.25} /></mesh>)}
    <mesh position={[0,.56,-.99]}><boxGeometry args={[1.66,.12,1.66]} /><meshStandardMaterial color="#e5c13f" /></mesh>
    {[-.86,.86].map(x=><group key={x}><Beam from={[x,.84,-1.2]} to={[x*1.2,1.6,-1.15]} radius={.03} color="#252b2a"/><mesh position={[x*1.2,1.62,-1.15]}><boxGeometry args={[.22,.12,.12]} /><meshStandardMaterial color="#272c2b" /></mesh></group>)}
    <mesh position={[0,.76,.77]} castShadow><boxGeometry args={[1.66,.72,2.15]} /><meshStandardMaterial map={legunaPaintTexture} /></mesh>
    <mesh position={[0,.45,.77]}><boxGeometry args={[1.7,.16,2.2]} /><meshStandardMaterial color="#ebc438" /></mesh>
    {[-.82,.82].map(x=><group key={x}>{[.18,1.34].map(z=><Beam key={z} from={[x,.46,z]} to={[x,1.22,z]} radius={.04} color="#d6d5c9"/>)}<Beam from={[x,1.1,-.25]} to={[x,1.1,1.75]} radius={.035} color="#d6d5c9"/></group>)}
    {/* Inward-facing passenger benches, rear step, tarp bow and rack */}
    <mesh position={[-.34,1.04,.7]}><boxGeometry args={[.52,.15,1.5]} /><meshStandardMaterial color="#805536" /></mesh>
    <mesh position={[.34,1.04,.7]}><boxGeometry args={[.52,.15,1.5]} /><meshStandardMaterial color="#805536" /></mesh>
    <mesh position={[0,.32,1.92]}><boxGeometry args={[1.55,.12,.35]} /><meshStandardMaterial color="#bbb9ae" metalness={.5} /></mesh>
    {[-.78,.78].map(x=><Beam key={x} from={[x,1.18,-.15]} to={[x,2.34,.2]} radius={.035} color="#686962"/>)}
    <mesh position={[0,2.28,.62]} scale={[.93,.3,1.27]}><sphereGeometry args={[1,12,8]} /><meshStandardMaterial color="#35393a" roughness={.9} /></mesh>
    <mesh position={[0,2.65,-1.0]}><boxGeometry args={[1.52,.055,1.15]} /><meshStandardMaterial color="#333a3b" metalness={.5} /></mesh>
    {[-.7,.7].map(x=><Beam key={x} from={[x,2.65,-1.52]} to={[x,2.65,-.48]} radius={.025} color="#303739"/>)}
    {[-.5,0,.5].map(z=><Beam key={z} from={[-.72,2.65,z-1]} to={[.72,2.65,z-1]} radius={.022} color="#303739"/>)}
  </group>;
}
function LocalBusModel() {
  const bodyGeometry=useMemo(()=>new RoundedBoxGeometry(2.15,2.35,5.9,3,.16),[]);
  return <group>
    {[-1.1,1.1].flatMap(x=>[-2.05,2.05].map(z=><Fragment key={`${x}-${z}`}><Wheel position={[x,.39,z]} radius={.39} width={.22} spokes={false} steerable={z<0} /><WheelArch position={[x*1.04,.39,z]} radius={.4} color="#176f6d" /></Fragment>))}
    {/* Tall cream city coach, bevel-like stepped roof and teal/red/yellow side stripes */}
    <mesh geometry={bodyGeometry} position={[0,1.46,0]} castShadow><meshStandardMaterial map={busLiveryTexture} roughness={.55} /></mesh>
    <mesh position={[0,2.61,0]}><boxGeometry args={[2.02,.08,5.66]} /><meshStandardMaterial color="#f0ece0" /></mesh>
    {[-1,1].flatMap(side=><Fragment key={side}><mesh position={[side*1.085,.77,0]}><boxGeometry args={[.035,.2,5.72]} /><meshStandardMaterial color="#188e84" /></mesh><mesh position={[side*1.086,.58,0]}><boxGeometry args={[.035,.09,5.72]} /><meshStandardMaterial color="#c83d40" /></mesh><mesh position={[side*1.087,.48,0]}><boxGeometry args={[.035,.055,5.72]} /><meshStandardMaterial color="#e6bd42" /></mesh>{[-1.55,-.54,.48,1.5].map(z=><group key={`${side}-${z}`}><mesh position={[side*1.1,1.68,z]}><boxGeometry args={[.045,.76,.82]} /><meshStandardMaterial color="#263d40" /></mesh><mesh position={[side*1.125,1.68,z]}><boxGeometry args={[.025,.67,.73]} /><meshStandardMaterial color="#8fb8b4" transparent opacity={.68} roughness={.2} /></mesh></group>)}</Fragment>)}
    {/* Front windshield, destination board, grille, bumper and recessed lamps */}
    <mesh position={[0,1.87,-2.97]} rotation={[-.08,0,0]}><boxGeometry args={[1.82,.94,.045]} /><meshStandardMaterial color="#9ec1c0" transparent opacity={.76} roughness={.2} /></mesh>
    <mesh position={[0,2.47,-2.98]}><boxGeometry args={[1.82,.28,.09]} /><meshStandardMaterial color="#087c74" emissive="#16a49b" emissiveIntensity={.22} /></mesh>
    <mesh position={[0,1.02,-3.0]}><boxGeometry args={[.76,.35,.08]} /><meshStandardMaterial color="#323b39" /></mesh>
    {[-.28,-.1,.1,.28].map(x=><mesh key={x} position={[x,1.02,-3.055]}><boxGeometry args={[.035,.27,.025]} /><meshStandardMaterial color="#a3aaa0" /></mesh>)}
    {[-.77,.77].map(x=><group key={x}><mesh position={[x,.94,-3.02]}><boxGeometry args={[.26,.2,.08]} /><meshStandardMaterial color="#292e2b" /></mesh><mesh position={[x,.95,-3.075]}><boxGeometry args={[.17,.12,.035]} /><meshStandardMaterial color="#fff0b4" emissive="#ffcf6d" emissiveIntensity={.3} /></mesh><Beam from={[x*1.35,1.66,-2.9]} to={[x*1.4,2.6,-2.74]} radius={.04} color="#272b2b"/><mesh position={[x*1.4,2.63,-2.74]}><boxGeometry args={[.38,.11,.15]} /><meshStandardMaterial color="#262b2a" /></mesh></group>)}
    <mesh position={[0,.43,-3.02]}><boxGeometry args={[2.12,.18,.18]} /><meshStandardMaterial color="#303835" metalness={.35} /></mesh>
    {/* Passenger door and faint interior seat silhouettes */}
    <mesh position={[1.09,1.36,.95]}><boxGeometry args={[.035,1.38,.88]} /><meshStandardMaterial color="#78938e" transparent opacity={.45} /></mesh>
    {[-1.35,-.65,.05,.75,1.45].map(z=><mesh key={z} position={[0,1.18,z]}><boxGeometry args={[1.35,.27,.38]} /><meshStandardMaterial color="#75644f" /></mesh>)}
    {/* Full roof luggage rack */}
    <mesh position={[0,2.76,.15]}><boxGeometry args={[1.45,.045,2.7]} /><meshStandardMaterial color="#777b75" metalness={.6} /></mesh>
    {[-.7,.7].map(x=><Beam key={x} from={[x,2.64,-1.2]} to={[x,2.94,-1.2]} radius={.028} color="#696f6d"/>)}
    {[-.7,.7].map(x=><Beam key={`rail${x}`} from={[x,2.94,-1.2]} to={[x,2.94,1.5]} radius={.026} color="#696f6d"/>)}
    {[-1.1,-.2,.7,1.45].map(z=><Beam key={z} from={[-.7,2.94,z]} to={[.7,2.94,z]} radius={.024} color="#696f6d"/>)}
  </group>;
}
function VehicleCockpit({ type }: { type: Vehicle }) {
  const steering=useRef<THREE.Group>(null); const motion=useContext(VehicleMotionContext);
  useFrame((_,dt)=>{if(steering.current)steering.current.rotation.y=THREE.MathUtils.damp(steering.current.rotation.y,motion?.steering??0,10,dt);});
  if (type === 'motorbike') return <group>
    <group ref={steering}><mesh position={[0,1.16,-.48]} rotation={[0,0,Math.PI/2]}><cylinderGeometry args={[.045,.045,1.2,8]} /><meshStandardMaterial color="#252824" /></mesh>
    {[-.55,.55].map(x=><mesh key={x} position={[x,1.14,-.48]} rotation={[0,0,Math.PI/2]}><cylinderGeometry args={[.07,.07,.26,8]} /><meshStandardMaterial color="#51483a" /></mesh>)}</group>
    <mesh position={[0,.9,-.38]}><boxGeometry args={[.32,.16,.22]} /><meshStandardMaterial color="#353a35" /></mesh>
  </group>;
  const bus = type === 'bus'; const wide = type === 'leguna' || bus;
  return <group>
    <mesh position={[0,.88,-.55]}><boxGeometry args={[wide?1.65:1.25,.28,.68]} /><meshStandardMaterial color={type==='cng'?'#187d6b':type==='rickshaw'?'#276d4d':'#5e4430'} /></mesh>
    <mesh position={[0,1.22,-1.05]}><boxGeometry args={[wide?1.8:1.45,.08,.08]} /><meshStandardMaterial color="#292e2a" /></mesh>
    {[-1,1].map(side=><mesh key={side} position={[side*(wide?.78:.65),1.12,-.88]}><boxGeometry args={[.06,.62,.06]} /><meshStandardMaterial color="#514c3e" /></mesh>)}
    {type==='rickshaw'&&<mesh position={[0,.77,-1.15]} scale={[.75,.28,.24]}><sphereGeometry args={[1,10,6]} /><meshStandardMaterial map={rickshawArtTexture} /></mesh>}
    {type!=='rickshaw'&&<mesh position={[0,1.32,-.58]}><cylinderGeometry args={[.15,.15,.42,10]} /><meshStandardMaterial color="#292d28" /></mesh>}
  </group>;
}
function Traffic({ type, lane, seed, playerPosition, onCrash, night }: { type: Vehicle; lane: number; seed: number; playerPosition: [number,number,number]; onCrash: () => void; night: boolean }) {
  const ref = useRef<THREE.Group>(null); const lastCrash = useRef(0); const motion=useRef<VehicleMotion>({speed:0,steering:0});
  useFrame((_, dt) => { if (!ref.current) return; motion.current.speed=type === 'bus' ? 1.7 : type === 'motorbike' ? 4.6 : 2.8; ref.current.position.x += dt * motion.current.speed; if (ref.current.position.x > 62) ref.current.position.x = -62; if (Math.abs(ref.current.position.x - playerPosition[0]) < 1.8 && Math.abs(lane - playerPosition[2]) < 1.6 && performance.now() - lastCrash.current > 5000) { lastCrash.current = performance.now(); onCrash(); } });
  return <group ref={ref} position={[-58 + seed * 15, 0, lane]} rotation={[0,-Math.PI/2,0]}><VehicleMotionContext.Provider value={motion.current}><VehicleModel type={type} night={night}/></VehicleMotionContext.Provider><Html position={[0,2.7,0]} center distanceFactor={16}><div className="npc-label">{type === 'leguna' ? 'লেগুনা' : type === 'bus' ? 'লোকাল বাস' : type.toUpperCase()}</div></Html></group>;
}
function Pedestrian({ index, hp, hits, hostile, playerPosition, onHit, onRetaliate }: { index: number; hp: number; hits: number; hostile: boolean; playerPosition: [number,number,number]; onHit: () => void; onRetaliate: () => void }) {
  const ref=useRef<THREE.Group>(null); const home=useMemo(()=>new THREE.Vector3(-8+index*8,0,index%2?2.6:-2.6),[index]); const hitAt=useRef(0); const lastHit=useRef(hits); const lastRetaliation=useRef(0);
  useFrame((state,dt)=>{ if (hits!==lastHit.current) {lastHit.current=hits;hitAt.current=state.clock.elapsedTime;} if(ref.current){const recoil=Math.max(0,1-(state.clock.elapsedTime-hitAt.current)/.38); if(hostile){const dx=playerPosition[0]-ref.current.position.x,dz=playerPosition[2]-ref.current.position.z,dist=Math.hypot(dx,dz);if(dist>1.25){ref.current.position.x+=dx/dist*(.85*dt-recoil*.9);ref.current.position.z+=dz/dist*(.85*dt-recoil*.9);}else if(state.clock.elapsedTime-lastRetaliation.current>2.5){lastRetaliation.current=state.clock.elapsedTime;onRetaliate();}}else{ref.current.position.x=home.x+recoil*.9;ref.current.position.z=home.z+Math.sin(state.clock.elapsedTime*.65+index)*.3;}} });
  if (hp<=0) return null;
  return <group ref={ref} position={home.toArray()} onClick={(e)=>{e.stopPropagation();onHit();}}>
    <mesh rotation={[-Math.PI/2,0,0]} position={[0,.025,0]}><circleGeometry args={[.48,16]} /><meshBasicMaterial color="#26302b" transparent opacity={.22} depthWrite={false} /></mesh>
    <mesh position={[0,.7,0]} castShadow><capsuleGeometry args={[.27,.56,3,7]} /><meshStandardMaterial color={['#385e49','#a24e37','#506c8a'][index%3]} /></mesh><mesh position={[0,1.35,0]}><sphereGeometry args={[.22,9,7]} /><meshStandardMaterial color="#b78059" /></mesh>
    <Html position={[0,1.9,0]} center distanceFactor={14}><div className="npc-hp"><div><i style={{width:`${hp}%`}}/></div><small>{hp} HP</small></div></Html>
  </group>;
}
function World({ position, setPosition, vehicle, onDistrict, honk, onCombat, onDialogue, npcHp, npcHits, hostileIndex, onRetaliate, bubble, timeOfDay, cameraMode }: { position: [number, number, number]; setPosition: (p: [number, number, number]) => void; vehicle: Vehicle | null; onDistrict: (d: string) => void; honk: number; onCombat: (index?: number) => void; onDialogue: (event: keyof typeof dialogues) => void; npcHp: number[]; npcHits: number[]; hostileIndex: number; onRetaliate: () => void; bubble: { text: string; position: [number,number,number] } | null; timeOfDay: TimeOfDay; cameraMode: CameraMode }) {
  const player = useRef<THREE.Group>(null);
  const car = useRef<THREE.Group>(null);
  const collisionBounds=useRef<Map<string,THREE.Box3>>(new Map());
  const registerCollision=useCallback((id:string,bounds:THREE.Box3|null)=>{if(bounds)collisionBounds.current.set(id,bounds);else collisionBounds.current.delete(id);},[]);
  const setEnvironmentBounds=useCallback((index:number,bounds:THREE.Box3|null)=>registerCollision(`env-${index}`,bounds),[registerCollision]);
  const { camera, gl } = useThree();
  const controls = useRef({ yaw: 0, pitch: 0.28, keys: new Set<string>(), dragging: false, lastX: 0, lastY: 0, speed: 0, steering: 0 });
  const previousVehicle = useRef<Vehicle | null>(vehicle);
  const attackArm = useRef<THREE.Group>(null);
  const attackAt = useRef(0);
  const doCombat = useCallback((target?: number) => { attackAt.current = performance.now(); onCombat(target); }, [onCombat]);
  useEffect(() => {
    const c = controls.current;
    const down = (e: KeyboardEvent) => {
      if (['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code)) e.preventDefault();
      c.keys.add(e.code);
      if (e.code === 'KeyF') doCombat();
    };
    const up = (e: KeyboardEvent) => c.keys.delete(e.code);
    const beginDrag = (e: PointerEvent) => {
      if (e.button !== 0 && e.button !== 2) return;
      c.dragging = true; c.lastX = e.clientX; c.lastY = e.clientY;
      gl.domElement.focus({ preventScroll: true });
      try { gl.domElement.setPointerCapture(e.pointerId); } catch { /* Pointer capture may be blocked in embedded previews */ }
    };
    const endDrag = (e: PointerEvent) => { c.dragging = false; try { if (gl.domElement.hasPointerCapture(e.pointerId)) gl.domElement.releasePointerCapture(e.pointerId); } catch { /* Ignore lost capture */ } };
    const mm = (e: PointerEvent) => { if (c.dragging) { c.yaw -= (e.clientX - c.lastX) * 0.006; c.pitch = THREE.MathUtils.clamp(c.pitch + (e.clientY - c.lastY) * 0.003, -0.12, 0.8); } c.lastX = e.clientX; c.lastY = e.clientY; };
    const clearKeys = () => { c.keys.clear(); c.dragging = false; };
    const context = (e: Event) => e.preventDefault();
    window.addEventListener('keydown', down, { passive: false }); window.addEventListener('keyup', up); window.addEventListener('blur', clearKeys);
    gl.domElement.addEventListener('pointerdown', beginDrag); gl.domElement.addEventListener('pointerup', endDrag); gl.domElement.addEventListener('pointercancel', endDrag); gl.domElement.addEventListener('pointermove', mm); gl.domElement.addEventListener('contextmenu', context);
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); window.removeEventListener('blur', clearKeys); gl.domElement.removeEventListener('pointerdown', beginDrag); gl.domElement.removeEventListener('pointerup', endDrag); gl.domElement.removeEventListener('pointercancel', endDrag); gl.domElement.removeEventListener('pointermove', mm); gl.domElement.removeEventListener('contextmenu', context); };
  }, [gl, doCombat]);
  useEffect(() => { if (player.current) player.current.position.set(...position); if (car.current) car.current.position.set(position[0] + 3, 0, position[2] + 2); }, []);
  useEffect(() => {
    if (previousVehicle.current !== vehicle) {
      if (vehicle && player.current && car.current) car.current.position.copy(player.current.position);
      if (!vehicle && player.current && car.current) player.current.position.copy(car.current.position);
      previousVehicle.current = vehicle;
    }
  }, [vehicle]);
  useFrame((_, delta) => {
    if (attackArm.current) { const elapsed=(performance.now()-attackAt.current)/1000; const punch=elapsed<.28?Math.sin((elapsed/.28)*Math.PI):0; attackArm.current.rotation.x=THREE.MathUtils.damp(attackArm.current.rotation.x,-punch*1.7,18,delta); }
    const c = controls.current; const active = vehicle ? car.current : player.current;
    if (active) {
      const forward = Number(c.keys.has('KeyW') || c.keys.has('ArrowUp')) - Number(c.keys.has('KeyS') || c.keys.has('ArrowDown'));
      const side = Number(c.keys.has('KeyD') || c.keys.has('ArrowRight')) - Number(c.keys.has('KeyA') || c.keys.has('ArrowLeft'));
      c.steering = THREE.MathUtils.damp(c.steering, vehicle ? side * .38 : 0, 12, delta);
      const maxSpeed = vehicle === 'motorbike' ? 12 : vehicle === 'bus' ? 5 : vehicle === 'leguna' ? 7 : vehicle ? 8 : 5;
      const acceleration = vehicle === 'bus' ? 3 : vehicle === 'motorbike' ? 11 : 7;
      c.speed = THREE.MathUtils.damp(c.speed, forward * maxSpeed, acceleration, delta);
      if (vehicle) {
        // Steering is independent of throttle: the rider can turn at idle and at very low speed.
        active.rotation.y -= side * (vehicle === 'motorbike' ? 2.8 : vehicle === 'bus' ? 1.25 : 1.9) * delta;
        active.position.x -= Math.sin(active.rotation.y) * c.speed * delta;
        active.position.z -= Math.cos(active.rotation.y) * c.speed * delta;
      } else {
        active.rotation.y = c.yaw;
        const forwardX = -Math.sin(c.yaw), forwardZ = -Math.cos(c.yaw);
        const rightX = Math.cos(c.yaw), rightZ = -Math.sin(c.yaw);
        const walkSpeed = 5;
        active.position.x += (forwardX * forward + rightX * side) * walkSpeed * delta;
        active.position.z += (forwardZ * forward + rightZ * side) * walkSpeed * delta;
      }
      active.position.x = THREE.MathUtils.clamp(active.position.x, -64, 64); active.position.z = THREE.MathUtils.clamp(active.position.z, -59, 34);
      for(const box of collisionBounds.current.values()){if(box.isEmpty())continue;const margin=vehicle?1.05:.42,minX=box.min.x-margin,maxX=box.max.x+margin,minZ=box.min.z-margin,maxZ=box.max.z+margin;if(active.position.x>minX&&active.position.x<maxX&&active.position.z>minZ&&active.position.z<maxZ){const exits=[{distance:active.position.x-minX,axis:'x',value:minX},{distance:maxX-active.position.x,axis:'x',value:maxX},{distance:active.position.z-minZ,axis:'z',value:minZ},{distance:maxZ-active.position.z,axis:'z',value:maxZ}].sort((a,b)=>a.distance-b.distance);if(exits[0].axis==='x')active.position.x=exits[0].value;else active.position.z=exits[0].value;}}
      const eye = active.position.clone().add(new THREE.Vector3(0, vehicle ? 1.42 : 1.62, 0));
      if (cameraMode === 'first') {
        const look = eye.clone().add(new THREE.Vector3(-Math.sin(c.yaw)*12, -c.pitch*7, -Math.cos(c.yaw)*12));
        camera.position.lerp(eye, 1-Math.exp(-8*delta)); camera.lookAt(look);
      } else {
        const behind = new THREE.Vector3(Math.sin(c.yaw) * 7, 2.2 + c.pitch * 2, Math.cos(c.yaw) * 7);
        camera.position.lerp(eye.clone().add(behind), 1 - Math.exp(-4 * delta)); camera.lookAt(eye);
      }
      const nextPosition: [number, number, number] = [active.position.x, 0, active.position.z];
      if (Math.abs(nextPosition[0] - position[0]) > 0.12 || Math.abs(nextPosition[2] - position[2]) > 0.12) setPosition(nextPosition);
      const d = active.position.x < -22 ? 'Puran Dhaka' : active.position.x > 32 ? 'Corporate Zone' : active.position.x > 12 ? 'Dhanmondi' : 'Mohammadpur'; onDistrict(d);
    }
  });
  useEffect(() => { if (honk && typeof window !== 'undefined') { try { const audio = new AudioContext(); const osc = audio.createOscillator(); const gain = audio.createGain(); osc.frequency.value = vehicle === 'cng' ? 520 : 850; gain.gain.value = 0.045; osc.connect(gain); gain.connect(audio.destination); osc.start(); osc.stop(audio.currentTime + 0.14); osc.onended = () => void audio.close(); } catch { /* Audio unavailable */ } } }, [honk, vehicle]);
  return <>
    <color attach="background" args={[timeOfDay==='night'?'#263744':timeOfDay==='evening'?'#e8d5b5':'#c3d5cd']} /><fog attach="fog" args={[timeOfDay==='night'?'#263744':timeOfDay==='evening'?'#e8d5b5':'#c3d5cd', timeOfDay==='night'?22:34, timeOfDay==='night'?68:90]} />
    <Sky sunPosition={timeOfDay==='night'?[0,-8,0]:timeOfDay==='evening'?[-8,3,8]:[80,30,20]} turbidity={timeOfDay==='night'?14:8} rayleigh={timeOfDay==='night'?.5:1.3} />
    <ambientLight color={0xfff4e0} intensity={0.45} /><hemisphereLight args={[0xfff6e5,0x706050,0.65]} /><directionalLight color={0xffe0ad} position={[-12,22,14]} intensity={1.15} castShadow shadow-mapSize={[1024,1024]} />
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.14, 0]} receiveShadow onClick={(e)=>{if(e.button===0){e.stopPropagation();doCombat();}}}><planeGeometry args={[150, 120]} /><meshStandardMaterial color="#8fa78a" /></mesh>
    {/* connected arterial road */}<mesh position={[0, -0.06, 0]} receiveShadow><boxGeometry args={[120, 0.12, 12]} /><meshStandardMaterial map={asphaltTexture} roughnessMap={roughnessTexture} roughness={0.96} metalness={0} /></mesh>
    {[-1,1].map(side=><group key={`walk-${side}`}><mesh position={[0,0,side*7.35]} receiveShadow><boxGeometry args={[120,.28,2.4]} /><meshStandardMaterial map={sidewalkTexture} roughnessMap={roughnessTexture} roughness={.94} /></mesh><mesh position={[0,.07,side*6.12]}><boxGeometry args={[120,.18,.16]} /><meshStandardMaterial color="#c4b89d" roughness={.88} /></mesh></group>)}
    {/* Short access streets link the boulevard to each new sidewalk plot without entering building footprints */}
    {[15,45].map(x=><Fragment key={`access-${x}`}>
      <mesh position={[x,-.025,12.5]} receiveShadow><boxGeometry args={[6,.07,12]} /><meshStandardMaterial map={asphaltTexture} roughness={.90} metalness={.02} /></mesh>
      {[-1,1].map(edge=><mesh key={edge} position={[x+edge*3.9,.035,12.5]} receiveShadow><boxGeometry args={[1.5,.12,12]} /><meshStandardMaterial map={sidewalkTexture} roughness={.9} /></mesh>)}
    </Fragment>)}
    {/* Broad Mohammadpur cross-intersection and zebra crossing */}
    <mesh position={[0,-.055,0]}><boxGeometry args={[8,.1,27]} /><meshStandardMaterial map={asphaltTexture} roughness={.90} metalness={.02} /></mesh>
    {Array.from({length:8},(_,i)=><mesh key={`cross-${i}`} position={[-3.2+i*.9,.012,0]}><boxGeometry args={[.42,.025,6.8]} /><meshStandardMaterial color="#e8dfc7" /></mesh>)}
    {[[ -18,-2.8,1.2,.45 ],[-5,2.7,.8,.35],[12,-2.4,1.5,.4],[27,2.3,1,.32]].map(([x,z,sx,sz],i)=><mesh key={`puddle${i}`} rotation={[-Math.PI/2,0,0]} position={[x,.006,z]} scale={[sx,sz,1]}><circleGeometry args={[1,18]} /><meshStandardMaterial color="#668682" transparent opacity={.46} metalness={.55} roughness={.16} depthWrite={false} /></mesh>)}
    {Array.from({ length: 32 }, (_, i) => <mesh key={`dash${i}`} position={[-58 + i * 3.8, 0.008, 0]}><boxGeometry args={[1.5, 0.02, 0.13]} /><meshStandardMaterial color="#e6d6a1" /></mesh>)}
    {[-3,3].flatMap((z,side)=>Array.from({length:32},(_,i)=><mesh key={`lane-${side}-${i}`} position={[-58+i*3.8,.008,z]}><boxGeometry args={[1.5,.02,.13]}/><meshStandardMaterial color="#e6d6a1"/></mesh>))}
    {[-4.4, 4.4].map((z) => <mesh key={z} position={[0, 0, z]}><boxGeometry args={[120, 0.05, 0.18]} /><meshStandardMaterial color="#e7d4a3" /></mesh>)}
    <PuranDhakaDistrict night={timeOfDay==='night'} onBounds={registerCollision}/>
    {districts.map((d, i) => <group key={d.name}>
      <group position={[d.x,0,-8.8]}><mesh position={[0,1.65,0]}><cylinderGeometry args={[.07,.1,3.3,6]}/><meshStandardMaterial color="#554638"/></mesh><mesh position={[0,3.15,0]}><boxGeometry args={[.16,3.7,.16]}/><meshStandardMaterial color="#4d4035"/></mesh><Html position={[0,3.45,.14]} center distanceFactor={13}><div className="district-sign" style={{ '--sign': d.color } as React.CSSProperties}><span>{d.tag}</span><b>{d.bangla}</b><small>{d.name}</small></div></Html></group>
      {Array.from({ length: 5 }, (_, j) => { const x=d.x-7.4+j*3.7,h=12+((j*3+i*2)%7),buildingPosition:[number,number,number]=[x,0,-23.5],width=3; if(i===0||(i===1&&x<0)||[-15,25].some(slot=>Math.abs(slot-x)<6.4))return null; return <Fragment key={`${d.name}${j}`}><Building position={buildingPosition} height={h} width={width} style={i===0?'old':i===2?'modern':'mid'} night={timeOfDay==='night'} color={[['#c27a53','#d5a16f','#957452'],['#d7ad69','#8c9b82','#b96c4c'],['#b9c6a6','#d7b879','#859d90']][i][j%3]} /><CollisionVolume id={`skyline-${i}-${j}`} position={[x,h/2,-23.5]} size={[width+.2,h+.16,2.7]} onBounds={registerCollision}/></Fragment>; })}
      {i!==0&&<group position={[d.x + (i - 1) * 1.4, 0, -11.5]}>
        <CollisionVolume id={`front-shop-${i}`} position={[0,1.35,0]} size={[2.8,2.8,1.6]} onBounds={registerCollision}/>
        <mesh position={[0, 1.15, 0]}><boxGeometry args={[2.3, 1.35, 1.1]} /><meshStandardMaterial color="#8b5735" /></mesh><mesh position={[0, 2.05, 0]}><boxGeometry args={[2.6, 0.25, 1.3]} /><meshStandardMaterial color="#304d3f" /></mesh>
        <mesh position={[0,2.25,.62]}><boxGeometry args={[2.35,.64,.08]} /><meshStandardMaterial map={shopTexturesList[i%shopTexturesList.length]} emissiveMap={shopTexturesList[i%shopTexturesList.length]} emissive="#fff1c4" emissiveIntensity={timeOfDay==='night'?1.35:.08} roughness={.68} /></mesh>
        <Html position={[0, 2.25, 0.72]} center distanceFactor={10}><div className="shop-sign">{['চায়ের দোকান','বিরিয়ানি হাউস','ক্যাফে আলাপন'][i]} <small>{['TONG · CHA ২০৳','BIRYANI · OPEN','CAFE · OPEN'][i]}</small></div></Html>
        {[0,1,2].map((n)=><mesh key={n} position={[-0.55+n*.55,0.7,0.61]}><cylinderGeometry args={[0.12,0.12,0.08,12]} /><meshStandardMaterial color="#d3a267" /></mesh>)}
        {i===1&&<group><mesh position={[-.86,.82,.78]}><cylinderGeometry args={[.17,.2,.24,10]} /><meshStandardMaterial color="#b8b3a2" metalness={.42} roughness={.35} /></mesh><mesh position={[-.86,1,.78]}><torusGeometry args={[.14,.025,6,12,Math.PI]} /><meshStandardMaterial color="#5c5c54" /></mesh><mesh position={[-.62,.88,.78]} rotation={[0,0,-.8]}><cylinderGeometry args={[.025,.05,.28,6]} /><meshStandardMaterial color="#aaa694" /></mesh>{[-.94,-.82,-.7].map((x,n)=><mesh key={x} position={[x,1.25+n*.12,.78]}><sphereGeometry args={[.055,6,5]} /><meshBasicMaterial color="#e8dfd0" transparent opacity={.38} /></mesh>)}{[.7,1].map(x=><group key={x} position={[x,.78,.78]}><mesh><cylinderGeometry args={[.12,.12,.23,10]} /><meshStandardMaterial color="#8ca99d" transparent opacity={.58} /></mesh><mesh position={[0,.12,0]}><cylinderGeometry args={[.12,.12,.025,10]} /><meshStandardMaterial color="#d1a46b" /></mesh></group>)}</group>}
      </group>}
      {i===2&&<group><pointLight position={[35,3,-11]} color="#ffc77a" intensity={timeOfDay==='night'?1.6:timeOfDay==='evening'?.55:.12} distance={10} /><mesh position={[35,2.8,-11]}><sphereGeometry args={[.12,8,6]} /><meshStandardMaterial color="#ffe0a1" emissive="#ffbd62" emissiveIntensity={timeOfDay==='night'?2:.35} /></mesh></group>}
      {i===1&&<group position={[44,0,-11.5]}><CollisionVolume id="workshop" position={[0,1.5,0]} size={[7,3,2]} onBounds={registerCollision}/><mesh position={[0,2.45,0]}><coneGeometry args={[1.05,.28,10]} /><meshStandardMaterial color="#c64c3e" /></mesh><mesh position={[0,1.18,0]}><cylinderGeometry args={[.045,.045,2.4,6]} /><meshStandardMaterial color="#6b5139" /></mesh><mesh position={[-2,.48,.3]}><boxGeometry args={[1.5,.12,.42]} /><meshStandardMaterial color="#775538" /></mesh><mesh position={[2,.48,.3]}><boxGeometry args={[1.5,.12,.42]} /><meshStandardMaterial color="#775538" /></mesh><mesh position={[2.5,1.1,0]}><boxGeometry args={[1.4,.08,1.2]} /><meshStandardMaterial color="#77817a" metalness={.45} /></mesh><Html position={[2.5,1.6,.62]} center distanceFactor={12}><div className="shop-sign">ওয়ার্কশপ <small>BIKE · AUTO</small></div></Html></group>}
      {i===1&&[-4.4,5.4].map((offset,j)=><group key={`extra-shop-${j}`} position={[d.x+offset,0,-11.5]}><CollisionVolume id={`extra-shop-${j}`} position={[0,1.1,0]} size={[2.35,2.25,1.3]} onBounds={registerCollision}/><mesh position={[0,.86,0]}><boxGeometry args={[2.1,1.65,1.05]} /><meshStandardMaterial color={j?'#98664a':'#527d75'} /></mesh><mesh position={[0,1.82,.56]}><boxGeometry args={[2.15,.56,.06]} /><meshStandardMaterial map={j?shopSignTextures.fashion:shopSignTextures.pharmacy} emissiveMap={j?shopSignTextures.fashion:shopSignTextures.pharmacy} emissive="#fff0c3" emissiveIntensity={timeOfDay==='night'?1.3:.05} /></mesh><mesh position={[0,1.75,0]}><boxGeometry args={[2.25,.12,1.25]} /><meshStandardMaterial color={j?'#9a4c6a':'#6d8d8b'} metalness={j?.1:.35} /></mesh></group>)}
    </group>)}
    {/* Expansion plots: original-color landmarks and larger street frontages */}
    {Array.from({length:8},(_,i)=>{
      const envLayout:[number,number][]=[[-47,-12],[-25,27],[-15,14],[35,-38],[5,14],[15,27],[35,-23.5],[45,-38]];const [x,z]=envLayout[i];
      return <group key={`env-plot-${i}`}>
        <mesh position={[x,.012,z]} receiveShadow><boxGeometry args={[9,.035,8]} /><meshStandardMaterial color={i>=6?'#777e7a':'#a69d83'} roughness={.9} /></mesh>
        {(i===1||i===5)&&<Courtyard position={[x,0,17]} openSide={1} id={`compound-${i}`} onBounds={registerCollision}/>}
        <EnvironmentBuilding index={i} position={[x,0,z]} rotationY={z<0?Math.PI:0} onBounds={setEnvironmentBounds}/>
      </group>;
    })}
    <group position={[48,0,-38]}>
      <mesh position={[0,2.1,0]}><cylinderGeometry args={[.1,.14,4.2,7]}/><meshStandardMaterial color="#554638"/></mesh><Html position={[0,4.15,.1]} center distanceFactor={18}><div className="district-sign" style={{'--sign':'#718994'} as React.CSSProperties}><span>NEW BUSINESS DISTRICT</span><b>কর্পোরেট জোন</b><small>CORPORATE / OFFICE</small></div></Html>
    </group>
    {/* Mohammadpur flyover silhouettes and roadside rickshaw stand */}
    <group>{[-3,0,3].map(x=><mesh key={x} position={[x,2.6,-49]}><cylinderGeometry args={[.48,.58,5.2,8]} /><meshStandardMaterial color="#858276" /></mesh>)}<mesh position={[0,5.25,-49]}><boxGeometry args={[13,.55,2.2]} /><meshStandardMaterial color="#726f66" /></mesh><mesh position={[-3,.72,7]}><boxGeometry args={[7,.14,1.6]} /><meshStandardMaterial color="#33604a" /></mesh><mesh position={[-3,1.5,7]}><boxGeometry args={[7,.1,1.6]} /><meshStandardMaterial color="#d4aa55" /></mesh></group>
    {/* Dhanmondi Lake promenade, water, footbridge, benches, and low-poly trees */}
    <group position={[32,0,0]}>
      <mesh rotation={[-Math.PI/2,0,0]} position={[23,-.015,-15]}><planeGeometry args={[18,15]} /><meshStandardMaterial color="#4f8f8a" roughness={.19} metalness={.32} transparent opacity={.88} /></mesh>
      <mesh position={[23,.08,-6.9]}><boxGeometry args={[20,.14,1.1]} /><meshStandardMaterial map={sidewalkTexture} roughness={.8} /></mesh>
      <mesh position={[23,.18,-15]}><boxGeometry args={[1.7,.18,13]} /><meshStandardMaterial color="#a88c63" /></mesh>
      {[-1,1].map(side=><mesh key={side} position={[23+side*.9,.55,-15]}><boxGeometry args={[.09,.72,13]} /><meshStandardMaterial color="#665744" /></mesh>)}
      {[16,30].map(x=><group key={x} position={[x,0,-8]}><mesh position={[0,.35,0]}><boxGeometry args={[1.6,.12,.48]} /><meshStandardMaterial color="#76553a" /></mesh><mesh position={[0,.65,-.18]}><boxGeometry args={[1.6,.55,.1]} /><meshStandardMaterial color="#8a6847" /></mesh></group>)}
      {[14,32].map(x=><group key={x} position={[x,0,-12]}><mesh position={[0,1.05,0]}><cylinderGeometry args={[.18,.25,2.1,7]} /><meshStandardMaterial color="#70543b" /></mesh><mesh position={[0,2.55,0]}><coneGeometry args={[1.5,2.5,7]} /><meshStandardMaterial color="#477a55" /></mesh><mesh position={[.55,3.25,.2]}><coneGeometry args={[.9,1.7,7]} /><meshStandardMaterial color="#5d8a5e" /></mesh></group>)}
      <Html position={[23,1.4,-22]} center distanceFactor={15}><div className="district-sign"><span>LAKE PROMENADE</span><b>ধানমন্ডি লেক</b><small>DHANMONDI LAKE</small></div></Html>
    </group>
    {/* Street lamps glow only after dusk */}
    {[-28,-10,10,28].map(x=><group key={`lamp-${x}`} position={[x,0,5.8]}><mesh position={[0,2.1,0]}><cylinderGeometry args={[.06,.1,4.2,6]} /><meshStandardMaterial color="#353b35" /></mesh><mesh position={[0,4.25,0]}><boxGeometry args={[.5,.12,.42]} /><meshStandardMaterial color={timeOfDay==='night'?'#ffce83':'#68675a'} emissive="#ffb94d" emissiveIntensity={timeOfDay==='night'?1.5:0} /></mesh>{timeOfDay==='night'&&<pointLight position={[0,4,0]} color="#ffc978" intensity={1.25} distance={9} />}</group>)}
    {(['leguna','bus','motorbike','cng','rickshaw'] as Vehicle[]).map((type,i)=><Traffic key={type} type={type} lane={i%2?1.8:-1.8} seed={i*2+1} playerPosition={position} onCrash={()=>onDialogue('collision')} night={timeOfDay==='night'} />)}
    {[0,1,2].map(i=><Pedestrian key={i} index={i} hp={npcHp[i] ?? 100} hits={npcHits[i] ?? 0} hostile={hostileIndex===i} playerPosition={position} onHit={()=>doCombat(i)} onRetaliate={onRetaliate} />)}
    {bubble && <Html position={bubble.position} center distanceFactor={12}><div className="speech-bubble">{bubble.text}<i /></div></Html>}
    <group ref={player} position={position} visible={!vehicle}>
      {!vehicle && cameraMode==='third' && <><mesh rotation={[-Math.PI/2,0,0]} position={[0,.025,0]}><circleGeometry args={[.55,18]} /><meshBasicMaterial color="#26302b" transparent opacity={.25} depthWrite={false} /></mesh><mesh position={[0, 0.92, 0]} castShadow><capsuleGeometry args={[0.32, 0.65, 3, 8]} /><meshStandardMaterial color="#b65036" /></mesh><mesh position={[0, 1.57, 0]} castShadow><sphereGeometry args={[0.25, 10, 8]} /><meshStandardMaterial color="#be895e" /></mesh><mesh position={[0, 1.85, 0]}><cylinderGeometry args={[0.27,0.28,0.12,8]} /><meshStandardMaterial color="#252b25" /></mesh><group ref={attackArm} position={[.28,1.08,-.08]}><mesh rotation={[0,0,-.5]}><capsuleGeometry args={[.1,.42,2,6]} /><meshStandardMaterial color="#c4865e" /></mesh></group></>}
      {!vehicle && cameraMode==='first' && <><group ref={attackArm} position={[.34,1.28,-.34]}><mesh rotation={[0,0,-.48]}><capsuleGeometry args={[.105,.48,2,7]} /><meshStandardMaterial color="#c4865e" /></mesh></group><group position={[-.34,1.28,-.34]}><mesh rotation={[0,0,.48]}><capsuleGeometry args={[.105,.48,2,7]} /><meshStandardMaterial color="#c4865e" /></mesh></group></>}
    </group>
    <group ref={car} position={[position[0] + 3,0,position[2] + 2]} visible={!!vehicle}>{vehicle && <group visible={cameraMode==='third'}><VehicleMotionContext.Provider value={controls.current}><VehicleModel type={vehicle} night={timeOfDay==='night'} /></VehicleMotionContext.Provider></group>}{vehicle && <group visible={cameraMode==='first'}><VehicleMotionContext.Provider value={controls.current}><VehicleCockpit type={vehicle} /></VehicleMotionContext.Provider></group>}</group>
  </>;
}
function App() {
  const [save, setSave] = useState<Save>(readSave);
  const [district, setDistrict] = useState('Mohammadpur');
  const [vehicle, setVehicle] = useState<Vehicle | null>(null);
  const [selectedRide, setSelectedRide] = useState<Vehicle>('rickshaw');
  const [position, setPosition] = useState<[number,number,number]>(save.position);
  const [message, setMessage] = useState('');
  const [honk, setHonk] = useState(0);
  const [soundOn, setSoundOn] = useState(true);
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDay>('evening');
  const [cameraMode, setCameraMode] = useState<CameraMode>('first');
  const [radioIndex, setRadioIndex] = useState(-1);
  const [dialogueLines, setDialogueLines] = useState<DialogueMap>(localDialogues);
  const [npcHp, setNpcHp] = useState([100, 100, 100]);
  const [hostileIndex, setHostileIndex] = useState(-1);
  const [npcHits, setNpcHits] = useState([0, 0, 0]);
  const [combo, setCombo] = useState(0);
  const [bubble, setBubble] = useState<{text:string; position:[number,number,number]} | null>(null);
  const latestSave = useRef({ save, position });
  const userId = useRef<string | null>(null);
  latestSave.current = { save, position };
  useEffect(() => {
    if (!supabase) return;
    void (async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        const { data, error } = session ? { data: { user: session.user }, error: null } : await supabase.auth.signInAnonymously();
        if (!error && data.user) userId.current = data.user.id;
      } catch { /* Auth may not be enabled; browser storage still works */ }
    })();
  }, []);
  useEffect(() => {
    if (!supabase) return;
    let active = true;
    void (async () => {
      try {
        const { data, error } = await supabase.from('dialogues').select('trigger_event, mode, text_banglish, text_bangla');
        if (!active || error || !data?.length) return;
        const merged = JSON.parse(JSON.stringify(localDialogues)) as DialogueMap;
        const syncedGroups = new Set<string>();
        for (const row of data) {
          const event = row.trigger_event as keyof DialogueMap;
          const mode = row.mode as Mode;
          if (!(event in merged) || !['clean','raw'].includes(mode)) continue;
          const group = `${event}:${mode}`;
          if (!syncedGroups.has(group)) { merged[event][mode] = { banglish: [], bangla: [] }; syncedGroups.add(group); }
          if (row.text_banglish?.trim()) merged[event][mode].banglish.push(row.text_banglish.trim());
          if (row.text_bangla?.trim()) merged[event][mode].bangla.push(row.text_bangla.trim());
        }
        if (active) setDialogueLines(merged);
      } catch { /* Continue with the bundled dialogue JSON on remote failure */ }
    })();
    return () => { active = false; };
  }, []);
  const syncSave = useCallback(async (next: Save) => {
    setSave(next); localStorage.setItem('dhaka-don-save', JSON.stringify(next));
    if (supabase && userId.current) { try { await supabase.from('player_profiles').upsert({ id: userId.current, display_name: 'Dhaka Rookie', taka: next.taka, hp: next.hp, wanted_stars: next.wanted, preferred_lang: next.lang, dialogue_mode: next.mode, pos_x: next.position[0], pos_y: next.position[1], pos_z: next.position[2], current_district: district }, { onConflict: 'id' }); } catch { /* Local save remains available if remote sync is unavailable */ } }
  }, [district]);
  const say = useCallback((event: keyof typeof dialogues, targetIndex?: number) => { const entry = dialogueLines[event][save.mode][save.lang]; const text = entry[Math.floor(Math.random() * entry.length)]; setMessage(text); const npcIndex=targetIndex ?? hostileIndex; const anchor: [number,number,number] = event === 'combat' ? [-8 + Math.max(0,npcIndex) * 8, 2.7, npcIndex >= 0 && npcIndex % 2 ? 2.6 : -2.6] : event === 'tea_stall' ? [position[0] + (position[0] < 0 ? -1 : 1), 3.2, -5.8] : [position[0] + (event === 'hijack' ? 1.8 : 0), 3.1, position[2]]; setBubble({ text, position: anchor }); window.setTimeout(() => { setMessage(''); setBubble(null); }, 3000); }, [save.lang, save.mode, position, dialogueLines, hostileIndex]);
  const retaliate = useCallback(() => {
    setSave(current => { const next={...current,hp:Math.max(0,current.hp-8),wanted:Math.min(5,current.wanted+1)}; localStorage.setItem('dhaka-don-save',JSON.stringify(next)); return next; });
    say('combat');
    setMessage(save.lang === 'bangla' ? 'প্রতিপক্ষের পাল্টা আঘাত! −৮ HP' : 'Hostile hit back! −8 HP');
    window.setTimeout(()=>setMessage(''),1800);
  }, [save.lang, say]);
  const attack = useCallback((target?: number) => {
    if (vehicle) return;
    setCombo(v => (v + 1) % 3);
    const ix = target ?? npcHp.findIndex(h => h > 0);
    if (ix >= 0) {
      setHostileIndex(ix);
      setNpcHp(current => { const next = [...current]; next[ix] = Math.max(0, next[ix] - (combo % 3 === 2 ? 42 : 28)); return next; });
      setNpcHits(current => { const next=[...current]; next[ix]++; return next; });
    }
    say('combat', ix);
  }, [combo, say, vehicle, npcHp]);
  useEffect(() => {
    if (radioIndex < 0 || !vehicle || !soundOn) return;
    const ctx = new AudioContext(); void ctx.resume(); let beat = 0;
    const sequence = radioIndex === 0 ? [110,0,146,0,164,0,146,0] : radioIndex === 1 ? [196,220,247,220,196,165,175,196] : [73,0,73,98,0,73,110,0];
    const timer = window.setInterval(() => {
      const t = ctx.currentTime;
      const kick = ctx.createOscillator(); const kg = ctx.createGain(); kick.type = radioIndex === 1 ? 'triangle' : 'sine'; kick.frequency.setValueAtTime(radioIndex===0?75:radioIndex===1?125:55,t); kick.frequency.exponentialRampToValueAtTime(35,t+.12); kg.gain.setValueAtTime(.17,t); kg.gain.exponentialRampToValueAtTime(.001,t+.16); kick.connect(kg); kg.connect(ctx.destination); kick.start(t); kick.stop(t+.17);
      const note=sequence[beat%sequence.length]; if(note){const osc=ctx.createOscillator();const gain=ctx.createGain();osc.type=radioIndex===0?'sawtooth':radioIndex===1?'triangle':'square';osc.frequency.value=note;gain.gain.setValueAtTime(.035,t);gain.gain.exponentialRampToValueAtTime(.001,t+.22);osc.connect(gain);gain.connect(ctx.destination);osc.start(t);osc.stop(t+.23);}
      if(beat%2===1){const hat=ctx.createOscillator();const hg=ctx.createGain();hat.type='square';hat.frequency.value=radioIndex===2?1800:950;hg.gain.setValueAtTime(.012,t);hg.gain.exponentialRampToValueAtTime(.001,t+.035);hat.connect(hg);hg.connect(ctx.destination);hat.start(t);hat.stop(t+.04);}
      beat++;
    }, 250);
    return () => { window.clearInterval(timer); void ctx.close(); };
  }, [radioIndex, vehicle, soundOn]);
  const interact = useCallback(() => { if (vehicle) { setVehicle(null); setRadioIndex(-1); setMessage(save.lang === 'bangla' ? 'নেমে গেলেন · রাইড পার্ক করা' : 'Ride parked · back on foot'); } else { setVehicle(selectedRide); setHostileIndex(0); say('hijack'); } }, [vehicle, selectedRide, save.lang, say]);
  useEffect(() => { const down = (e: KeyboardEvent) => { if (e.repeat) return; if (e.code === 'KeyE') interact(); if (e.code === 'KeyH') { setHonk(v=>v+1); setMessage(save.lang === 'bangla' ? 'পোঁ পোঁ!' : 'PON PON!'); window.setTimeout(()=>setMessage(''),1200); } if (e.code === 'KeyT') say('tea_stall'); if (e.code === 'KeyN') setTimeOfDay(v=>v==='day'?'evening':v==='evening'?'night':'day'); if (e.code === 'KeyV') setCameraMode(v=>v==='first'?'third':'first'); if (e.code === 'KeyB' && !vehicle) setSelectedRide(v=>{const all:Vehicle[]=['rickshaw','cng','leguna','bus','motorbike'];return all[(all.indexOf(v)+1)%all.length];}); if (e.code === 'KeyR' && vehicle) setRadioIndex(v=>v<radioPresets.length-1?v+1:-1); }; window.addEventListener('keydown',down); return ()=>window.removeEventListener('keydown',down); }, [interact, say, save.lang, vehicle]);
  useEffect(() => { const interval = window.setInterval(() => { const latest = latestSave.current; void syncSave({ ...latest.save, position: latest.position }); }, 12000); return () => window.clearInterval(interval); }, [syncSave]);
  const patch = (changes: Partial<Save>) => void syncSave({ ...save, ...changes });
  return <main className="game-shell">
    <Canvas shadows camera={{ position: [position[0], 1.62, position[2]], fov: 65 }} dpr={[1,1.5]} onCreated={({gl})=>{gl.domElement.tabIndex=0;gl.domElement.style.touchAction='none';}}><World position={position} setPosition={setPosition} vehicle={vehicle} onDistrict={setDistrict} honk={honk} onCombat={attack} onDialogue={say} npcHp={npcHp} npcHits={npcHits} hostileIndex={hostileIndex} onRetaliate={retaliate} bubble={bubble} timeOfDay={timeOfDay} cameraMode={cameraMode} /></Canvas>
    <div className="grain" />
    <header className="topbar"><a className="brand" href="#"><span className="brand-mark">D</span><span>DHAKA<span className="brand-dash">—</span>DON<small>STREET LIFE SIMULATOR</small></span></a><div className="district-pill"><i /> LIVE FROM <b>{district.toUpperCase()}</b></div><button className="camera-badge" onClick={()=>setCameraMode(v=>v==='first'?'third':'first')} title="Toggle camera · V">{cameraMode==='first'?'1P':'3P'}</button><button className="icon-button time-toggle" onClick={()=>setTimeOfDay(v=>v==='day'?'evening':v==='evening'?'night':'day')} aria-label="Toggle day night cycle">{timeOfDay==='day'?'☀':timeOfDay==='evening'?'◐':'☾'}<span>{timeOfDay.toUpperCase()} · N</span></button><button className="icon-button" onClick={()=>setSoundOn(!soundOn)} aria-label="Toggle sound">{soundOn?'♫':'♪'}<span>{soundOn?'SOUND ON':'SOUND OFF'}</span></button></header>
    <section className="mission-card"><div className="eyebrow"><span className="live-dot"/> FREE ROAM <span className="divider">/</span> PHASE 01</div><h1>Own the<br/><em>streets.</em></h1><p>Four districts. One city.<br/>Your story starts here.</p><div className="mission-district"><div className="district-number">0{districts.findIndex(d=>d.name.toLowerCase()===district.toLowerCase().replace(' ',' '))+1 || 2}</div><div><small>YOU'RE IN</small><b>{district.toUpperCase()}</b><span>{districts.find(d=>d.name.toLowerCase()===district.toLowerCase())?.bangla}</span></div></div><div className="progress"><span style={{width: district==='Puran Dhaka'?'28%':district==='Dhanmondi'?'84%':'55%'}}/></div><div className="district-track"><span>PURAN DHAKA</span><span>MOHAMMADPUR</span><span>DHANMONDI</span></div><button className="mission-button" onClick={()=>say('tea_stall')}>EXPLORE THE STREETS <b>↗</b></button></section>
    <aside className="stats-panel"><div className="stat-label">PLAYER STATUS <span>● ONLINE</span></div><div className="player-row"><div className="avatar">DD</div><div><b>Dhaka Rookie</b><small>NEIGHBORHOOD REGULAR</small></div><span className="rank">RANK 01</span></div><div className="stat"><div><span>HEALTH</span><b>{save.hp}<small> / 100</small></b></div><div className="health-bar"><i style={{width:`${save.hp}%`}}/></div></div><div className="stat-grid"><div className="stat-box"><span>WALLET</span><b><i>৳</i>{save.taka.toLocaleString()}</b><small>TAKA</small></div><div className="stat-box wanted"><span>WANTED</span><b>{'★'.repeat(save.wanted)}<span>{'☆'.repeat(5-save.wanted)}</span></b><small>{save.wanted?'KEEP IT LOW':'CLEAN RECORD'}</small></div></div><div className="ride-card"><div className="ride-icon">{vehicle==='cng'||vehicle==='bus'?'▰':vehicle==='motorbike'?'⌁':'◉'}</div><div><small>{vehicle ? 'CURRENT RIDE' : 'SELECTED RIDE · B TO SWITCH'}</small><b>{(vehicle ?? selectedRide).toUpperCase()}</b><span>{vehicle?'DRIVING · E TO EXIT':'PARKED · E TO HIJACK'}</span></div><span className="ride-key">E</span></div>{vehicle && <div className="radio-display"><span>ঢাকা এফএম · {radioIndex < 0 ? 'OFF AIR' : radioPresets[radioIndex].toUpperCase()}</span><b>R <small>CHANGE STATION</small></b></div>}<div className="mode-row"><span>DIALOGUE</span><div className="segmented"><button className={save.mode==='clean'?'selected':''} onClick={()=>patch({mode:'clean'})}>CLEAN</button><button className={save.mode==='raw'?'selected':''} onClick={()=>patch({mode:'raw'})}>RAW</button></div></div><div className="mode-row"><span>LANGUAGE</span><div className="segmented"><button className={save.lang==='banglish'?'selected':''} onClick={()=>patch({lang:'banglish'})}>EN</button><button className={save.lang==='bangla'?'selected':''} onClick={()=>patch({lang:'bangla'})}>বাং</button></div></div></aside>
    {message && <div className="toast">{message}</div>}
    <footer className="controls"><span className="key-group"><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd><small>MOVE</small></span><span className="key-group"><kbd>DRAG</kbd><small>LOOK</small></span><span className="key-group"><kbd>E</kbd><small>RIDE</small></span><span className="key-group"><kbd>V</kbd><small>1P / 3P</small></span><span className="key-group"><kbd>B</kbd><small>VEHICLE</small></span><span className="key-group"><kbd>H</kbd><small>HORN</small></span><span className="key-group"><kbd>F</kbd><small>FIGHT</small></span><span className="key-group"><kbd>LMB</kbd><small>PUNCH</small></span><span className="key-group"><kbd>R</kbd><small>RADIO</small></span><span className="key-group"><kbd>T</kbd><small>CHA</small></span><span className="control-tip">CLICK + DRAG LOOK · N TIME OF DAY</span><span className="build-version">DD · 001</span></footer>
    <div className="map-widget"><div className="map-head"><span>LOCAL MAP</span><small>ঢাকা, বাংলাদেশ</small></div><div className="map-art"><div className="map-river"/><div className="map-road"/><div className="map-road map-cross"/><div className="map-lake"/><div className="map-puran-loop"/><div className="map-goli-v"/><div className="map-goli-h"/><i className="map-puran-gate"/><i className="map-pin"/><i className="map-tea"/><i className="map-traffic one"/><i className="map-traffic two"/>{vehicle&&<i className="map-ride"/>}<i className="map-player" style={{left:`${5+(position[0]+65)/130*88}%`,top:`${5+(position[2]+55)/90*88}%`}}/><b className="map-label old">OLD TOWN</b><b className="map-label new">DHANMONDI LAKE</b><b className="map-label center">MOHAMMADPUR</b><b className="map-label corporate">CORPORATE</b><span className="map-compass">N<br/>↑</span></div><div className="map-footer"><i/> CITY GRID · 130 × 70 <span>23.75°N 90.36°E</span></div></div>
    <div className="canvas-credit">DHAKA-DON <span>·</span> BUILT FOR THE STREETS</div>
  </main>;
}
export default App;
