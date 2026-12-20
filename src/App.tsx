import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Html, Sky } from '@react-three/drei';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import dialogues from './data/dialogues.json';
import { asphaltTexture, facadeTextures, rickshawArtTexture, roughnessTexture, shopSignTextures, sidewalkTexture } from './utils/proceduralTextures';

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
function RickshawModel({ color = '#efbb46', scale = 1 }: { color?: string; scale?: number }) {
  return <group scale={scale}>
    <mesh position={[0, 0.72, -0.05]} castShadow><boxGeometry args={[1.7, 0.35, 1]} /><meshStandardMaterial color="#19784b" /></mesh>
    <mesh position={[0, 1.28, -0.12]}><cylinderGeometry args={[0.75, 0.7, 0.08, 10]} /><meshStandardMaterial map={rickshawArtTexture} color={color} roughness={0.7} /></mesh>
    <mesh position={[0,1.27,-.12]} scale={[1,.42,.82]}><sphereGeometry args={[.74,12,8]} /><meshStandardMaterial map={rickshawArtTexture} color={color} roughness={.72} /></mesh>
    <mesh position={[0, 1.08, -0.12]}><cylinderGeometry args={[0.53, 0.53, 0.08, 8]} /><meshStandardMaterial color="#f4dfaa" /></mesh>
    <mesh position={[0, 0.82, -0.56]}><boxGeometry args={[0.9, 0.48, 0.12]} /><meshStandardMaterial color="#b83e30" /></mesh>
    {[-0.72, 0.72].map((x) => <group key={x} position={[x, 0.3, 0.1]} rotation={[0, 0, Math.PI / 2]}><mesh><cylinderGeometry args={[0.29, 0.29, 0.13, 12]} /><meshStandardMaterial color="#242724" /></mesh>{Array.from({length:8},(_,i)=>{const a=i*Math.PI/4;return <mesh key={i} position={[0,Math.sin(a)*.13,Math.cos(a)*.13]} rotation={[a,0,0]}><cylinderGeometry args={[.009,.009,.27,5]} /><meshStandardMaterial color="#d4bd80" /></mesh>;})}<mesh position={[0, 0.08, 0]}><cylinderGeometry args={[0.13, 0.13, 0.14, 8]} /><meshStandardMaterial color="#d4bd80" /></mesh></group>)}
    <mesh position={[0.72, 0.7, 0.55]} rotation={[0.2, 0, -0.2]}><cylinderGeometry args={[0.035, 0.035, 1.1]} /><meshStandardMaterial color="#d6c597" /></mesh>
  </group>;
}
function CngModel() {
  return <group>
    <mesh position={[0, 0.72, 0]} castShadow><boxGeometry args={[1.7, 0.75, 2.5]} /><meshStandardMaterial color="#148b79" /></mesh>
    <mesh position={[0, 1.25, -0.1]}><boxGeometry args={[1.55, 0.46, 1.35]} /><meshStandardMaterial color="#8ac3b5" transparent opacity={0.8} /></mesh>
    <mesh position={[0,1.58,-.08]} scale={[.92,.33,1.15]}><sphereGeometry args={[1,12,8]} /><meshStandardMaterial color="#178875" roughness={.6} /></mesh>
    {[-.42,-.2,0,.2,.42].map(x=><mesh key={x} position={[x,.63,-1.27]}><boxGeometry args={[.045,.4,.06]} /><meshStandardMaterial color="#d6d0ba" metalness={.45} /></mesh>)}
    {[-.58,.58].map(x=><mesh key={x} position={[x,.88,-1.29]}><sphereGeometry args={[.13,8,6]} /><meshStandardMaterial color="#ffedb7" emissive="#ffcf72" emissiveIntensity={.7} /></mesh>)}
    <mesh position={[0, 0.31, 0.05]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.15, 0.15, 1.76, 12]} /><meshStandardMaterial color="#272925" /></mesh>
    {[-0.62, 0.62].map((z) => <mesh key={z} position={[0, 0.3, z]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.3, 0.3, 0.13, 12]} /><meshStandardMaterial color="#242724" /></mesh>)}
  </group>;
}
function VehicleLights({ night, width, frontZ }: { night: boolean; width: number; frontZ: number }) {
  return <group>{[-1,1].map(side=><Fragment key={side}><mesh position={[side*width/2,.82,frontZ]}><sphereGeometry args={[.13,8,6]} /><meshStandardMaterial color={night?'#fff1ba':'#b8a36a'} emissive="#ffcf70" emissiveIntensity={night?1.8:.12} /></mesh><mesh position={[side*width/2,.62,-frontZ]}><sphereGeometry args={[.09,8,6]} /><meshStandardMaterial color="#c84636" emissive="#d52d25" emissiveIntensity={night?.7:.05} /></mesh></Fragment>)}{night&&<pointLight position={[0,1,frontZ]} color="#ffd998" intensity={1.5} distance={10} decay={2} />}</group>;
}
function VehicleModel({ type, night = false }: { type: Vehicle; night?: boolean }) {
  let body: React.ReactNode;
  let dimensions = { width: 1.2, frontZ: -1.2 };
  if (type === 'rickshaw') { body=<RickshawModel />; dimensions={width:1.05,frontZ:-.72}; }
  else if (type === 'cng') { body=<CngModel />; dimensions={width:1.15,frontZ:-1.29}; }
  else if (type === 'motorbike') { body=<group><mesh position={[0,.65,0]}><boxGeometry args={[.48,.5,1.1]} /><meshStandardMaterial color="#c44c32" /></mesh><mesh position={[0,1,-.15]}><sphereGeometry args={[.28,10,8]} /><meshStandardMaterial color="#252824" /></mesh><mesh position={[0,1.02,-.55]}><cylinderGeometry args={[.025,.025,.88,8]} /><meshStandardMaterial color="#d2bd8d" /></mesh>{[-.52,.52].map((z)=><mesh key={z} position={[0,.3,z]} rotation={[0,0,Math.PI/2]}><cylinderGeometry args={[.28,.28,.1,12]} /><meshStandardMaterial color="#242724" /></mesh>)}</group>; dimensions={width:.6,frontZ:-.62}; }
  else if (type === 'bus') { body=<group><mesh position={[0,1.25,0]} castShadow><boxGeometry args={[2.1,2.2,5.8]} /><meshStandardMaterial color="#d24b36" /></mesh><mesh position={[0,2.4,-.15]}><boxGeometry args={[2.12,.25,5.85]} /><meshStandardMaterial color="#e7bd61" /></mesh>{[-1,1].flatMap(side=><Fragment key={side}><mesh position={[side*1.07,.82,0]}><boxGeometry args={[.035,.23,5.7]} /><meshStandardMaterial color="#f2cf58" /></mesh>{[-1.7,-.6,.6,1.7].map(z=><mesh key={`${side}-${z}`} position={[side*1.06,1.65,z]}><boxGeometry args={[.03,.55,.68]} /><meshStandardMaterial color="#9ec0b6" /></mesh>)}</Fragment>)}<mesh position={[0,1.76,-2.91]}><boxGeometry args={[1.55,.78,.035]} /><meshStandardMaterial color="#8fb3b1" /></mesh></group>; dimensions={width:1.55,frontZ:-3.02}; }
  else { body=<group><mesh position={[0,.72,0]} castShadow><boxGeometry args={[1.75,1.1,4]} /><meshStandardMaterial color="#d6a344" /></mesh><mesh position={[0,1.42,-.2]}><boxGeometry args={[1.68,.38,2.4]} /><meshStandardMaterial color="#8cb5a9" /></mesh><mesh position={[0,1.82,-.2]}><boxGeometry args={[1.95,.08,2.8]} /><meshStandardMaterial color="#513f2e" /></mesh>{[-.8,.8].map(x=><mesh key={x} position={[x,2.02,-.2]}><boxGeometry args={[.06,.38,2.8]} /><meshStandardMaterial color="#513f2e" /></mesh>)}{[-.8,.8].map(x=><mesh key={x} position={[x,.3,0]} rotation={[0,0,Math.PI/2]}><cylinderGeometry args={[.25,.25,.12,10]} /><meshStandardMaterial color="#282824" /></mesh>)}</group>; dimensions={width:1.25,frontZ:-2.05}; }
  return <group>{body}<VehicleLights night={night} {...dimensions} /></group>;
}
function VehicleCockpit({ type }: { type: Vehicle }) {
  if (type === 'motorbike') return <group>
    <mesh position={[0,1.16,-.48]} rotation={[0,0,Math.PI/2]}><cylinderGeometry args={[.045,.045,1.2,8]} /><meshStandardMaterial color="#252824" /></mesh>
    {[-.55,.55].map(x=><mesh key={x} position={[x,1.14,-.48]} rotation={[0,0,Math.PI/2]}><cylinderGeometry args={[.07,.07,.26,8]} /><meshStandardMaterial color="#51483a" /></mesh>)}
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
  const ref = useRef<THREE.Group>(null); const lastCrash = useRef(0);
  useFrame((_, dt) => { if (!ref.current) return; ref.current.position.x += dt * (type === 'bus' ? 1.7 : type === 'motorbike' ? 4.6 : 2.8); if (ref.current.position.x > 34) ref.current.position.x = -34; if (Math.abs(ref.current.position.x - playerPosition[0]) < 1.8 && Math.abs(lane - playerPosition[2]) < 1.6 && performance.now() - lastCrash.current > 5000) { lastCrash.current = performance.now(); onCrash(); } });
  return <group ref={ref} position={[-33 + seed * 9, 0, lane]}><VehicleModel type={type} night={night}/><Html position={[0,2.7,0]} center distanceFactor={16}><div className="npc-label">{type === 'leguna' ? 'লেগুনা' : type === 'bus' ? 'লোকাল বাস' : type.toUpperCase()}</div></Html></group>;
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
  const { camera, gl } = useThree();
  const controls = useRef({ yaw: 0, pitch: 0.28, keys: new Set<string>(), dragging: false, lastX: 0, lastY: 0, speed: 0 });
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
      active.position.x = THREE.MathUtils.clamp(active.position.x, -31, 31); active.position.z = THREE.MathUtils.clamp(active.position.z, -9, 10);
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
      const d = active.position.x < -10 ? 'Puran Dhaka' : active.position.x > 10 ? 'Dhanmondi' : 'Mohammadpur'; onDistrict(d);
    }
  });
  useEffect(() => { if (honk && typeof window !== 'undefined') { try { const audio = new AudioContext(); const osc = audio.createOscillator(); const gain = audio.createGain(); osc.frequency.value = vehicle === 'cng' ? 520 : 850; gain.gain.value = 0.045; osc.connect(gain); gain.connect(audio.destination); osc.start(); osc.stop(audio.currentTime + 0.14); osc.onended = () => void audio.close(); } catch { /* Audio unavailable */ } } }, [honk, vehicle]);
  return <>
    <color attach="background" args={[timeOfDay==='night'?'#263744':timeOfDay==='evening'?'#e8d5b5':'#c3d5cd']} /><fog attach="fog" args={[timeOfDay==='night'?'#263744':timeOfDay==='evening'?'#e8d5b5':'#c3d5cd', timeOfDay==='night'?22:34, timeOfDay==='night'?68:90]} />
    <Sky sunPosition={timeOfDay==='night'?[0,-8,0]:timeOfDay==='evening'?[-8,3,8]:[80,30,20]} turbidity={timeOfDay==='night'?14:8} rayleigh={timeOfDay==='night'?.5:1.3} />
    <hemisphereLight args={[timeOfDay==='night'?'#587188':'#f1e1c5','#625744',timeOfDay==='night'?.7:1.2]} />
    <ambientLight intensity={timeOfDay==='night'?.38:timeOfDay==='evening'?.75:1.0} /><directionalLight position={[-12,22,14]} intensity={timeOfDay==='night'?.22:timeOfDay==='evening'?1.25:2.0} castShadow shadow-mapSize={[1024,1024]} />
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.14, 0]} receiveShadow onClick={(e)=>{if(e.button===0){e.stopPropagation();doCombat();}}}><planeGeometry args={[100, 50]} /><meshStandardMaterial color="#8fa78a" /></mesh>
    {/* connected arterial road */}<mesh position={[0, -0.06, 0]} receiveShadow><boxGeometry args={[68, 0.12, 9]} /><meshStandardMaterial map={asphaltTexture} roughnessMap={roughnessTexture} roughness={0.82} /></mesh>
    {[-1,1].map(side=><group key={`walk-${side}`}><mesh position={[0,.015,side*5.55]} receiveShadow><boxGeometry args={[68,.16,2.1]} /><meshStandardMaterial map={sidewalkTexture} roughnessMap={roughnessTexture} roughness={.94} /></mesh><mesh position={[0,.08,side*4.52]}><boxGeometry args={[68,.18,.16]} /><meshStandardMaterial color="#c4b89d" roughness={.88} /></mesh></group>)}
    {/* Broad Mohammadpur cross-intersection and zebra crossing */}
    <mesh position={[0,-.055,0]}><boxGeometry args={[8,.1,27]} /><meshStandardMaterial map={asphaltTexture} roughness={.82} /></mesh>
    {Array.from({length:8},(_,i)=><mesh key={`cross-${i}`} position={[-3.2+i*.9,.012,0]}><boxGeometry args={[.42,.025,6.8]} /><meshStandardMaterial color="#e8dfc7" /></mesh>)}
    {[[ -18,-2.8,1.2,.45 ],[-5,2.7,.8,.35],[12,-2.4,1.5,.4],[27,2.3,1,.32]].map(([x,z,sx,sz],i)=><mesh key={`puddle${i}`} rotation={[-Math.PI/2,0,0]} position={[x,.006,z]} scale={[sx,sz,1]}><circleGeometry args={[1,18]} /><meshStandardMaterial color="#668682" transparent opacity={.46} metalness={.55} roughness={.16} depthWrite={false} /></mesh>)}
    {Array.from({ length: 18 }, (_, i) => <mesh key={`dash${i}`} position={[-32 + i * 3.8, 0.008, 0]}><boxGeometry args={[1.5, 0.02, 0.13]} /><meshStandardMaterial color="#e6d6a1" /></mesh>)}
    {[-4.4, 4.4].map((z) => <mesh key={z} position={[0, 0, z]}><boxGeometry args={[68, 0.05, 0.18]} /><meshStandardMaterial color="#e7d4a3" /></mesh>)}
    {districts.map((d, i) => <group key={d.name}>
      <Html position={[d.x, 8.8, -5]} center distanceFactor={13}><div className="district-sign" style={{ '--sign': d.color } as React.CSSProperties}><span>{d.tag}</span><b>{d.bangla}</b><small>{d.name}</small></div></Html>
      {Array.from({ length: i===0?10:i===1?7:6 }, (_, j) => { const side = j % 2 ? 1 : -1; const x = d.x - 6 + Math.floor(j / 2) * (i===0?2.8:3.8); const h = 4 + ((j * 7 + i * 3) % 5); return <Building key={`${d.name}${j}`} position={[x, 0, side * (7 + (j % 3) * 2)]} height={h} width={i===0?3.1:2.2 + (j % 2) * 0.7} style={i===0?'old':i===2?'modern':'mid'} night={timeOfDay==='night'} color={[['#c27a53','#d5a16f','#957452'],['#d7ad69','#8c9b82','#b96c4c'],['#b9c6a6','#d7b879','#859d90']][i][j % 3]} />; })}
      <group position={[d.x + (i - 1) * 1.4, 0, -6.1]}>
        <mesh position={[0, 1.15, 0]}><boxGeometry args={[2.3, 1.35, 1.1]} /><meshStandardMaterial color="#8b5735" /></mesh><mesh position={[0, 2.05, 0]}><boxGeometry args={[2.6, 0.25, 1.3]} /><meshStandardMaterial color="#304d3f" /></mesh>
        <mesh position={[0,2.25,.62]}><boxGeometry args={[2.35,.64,.08]} /><meshStandardMaterial map={shopTexturesList[i%shopTexturesList.length]} emissiveMap={shopTexturesList[i%shopTexturesList.length]} emissive="#fff1c4" emissiveIntensity={timeOfDay==='night'?1.35:.08} roughness={.68} /></mesh>
        <Html position={[0, 2.25, 0.72]} center distanceFactor={10}><div className="shop-sign">{['চায়ের দোকান','বিরিয়ানি হাউস','ক্যাফে আলাপন'][i]} <small>{['TONG · CHA ২০৳','BIRYANI · OPEN','CAFE · OPEN'][i]}</small></div></Html>
        {[0,1,2].map((n)=><mesh key={n} position={[-0.55+n*.55,0.7,0.61]}><cylinderGeometry args={[0.12,0.12,0.08,12]} /><meshStandardMaterial color="#d3a267" /></mesh>)}
        {i===1&&<group><mesh position={[-.86,.82,.78]}><cylinderGeometry args={[.17,.2,.24,10]} /><meshStandardMaterial color="#b8b3a2" metalness={.42} roughness={.35} /></mesh><mesh position={[-.86,1,.78]}><torusGeometry args={[.14,.025,6,12,Math.PI]} /><meshStandardMaterial color="#5c5c54" /></mesh><mesh position={[-.62,.88,.78]} rotation={[0,0,-.8]}><cylinderGeometry args={[.025,.05,.28,6]} /><meshStandardMaterial color="#aaa694" /></mesh>{[-.94,-.82,-.7].map((x,n)=><mesh key={x} position={[x,1.25+n*.12,.78]}><sphereGeometry args={[.055,6,5]} /><meshBasicMaterial color="#e8dfd0" transparent opacity={.38} /></mesh>)}{[.7,1].map(x=><group key={x} position={[x,.78,.78]}><mesh><cylinderGeometry args={[.12,.12,.23,10]} /><meshStandardMaterial color="#8ca99d" transparent opacity={.58} /></mesh><mesh position={[0,.12,0]}><cylinderGeometry args={[.12,.12,.025,10]} /><meshStandardMaterial color="#d1a46b" /></mesh></group>)}</group>}
      </group>
      {i===2&&<group><pointLight position={[d.x,3,-5.1]} color="#ffc77a" intensity={timeOfDay==='night'?1.6:timeOfDay==='evening'?.55:.12} distance={10} /><mesh position={[d.x,2.8,-5.1]}><sphereGeometry args={[.12,8,6]} /><meshStandardMaterial color="#ffe0a1" emissive="#ffbd62" emissiveIntensity={timeOfDay==='night'?2:.35} /></mesh></group>}
      {i===1&&<group position={[d.x+3.2,0,-5.5]}><mesh position={[0,2.45,0]}><coneGeometry args={[1.05,.28,10]} /><meshStandardMaterial color="#c64c3e" /></mesh><mesh position={[0,1.18,0]}><cylinderGeometry args={[.045,.045,2.4,6]} /><meshStandardMaterial color="#6b5139" /></mesh><mesh position={[-2,.48,.3]}><boxGeometry args={[1.5,.12,.42]} /><meshStandardMaterial color="#775538" /></mesh><mesh position={[2,.48,.3]}><boxGeometry args={[1.5,.12,.42]} /><meshStandardMaterial color="#775538" /></mesh><mesh position={[2.5,1.1,0]}><boxGeometry args={[1.4,.08,1.2]} /><meshStandardMaterial color="#77817a" metalness={.45} /></mesh><Html position={[2.5,1.6,.62]} center distanceFactor={12}><div className="shop-sign">ওয়ার্কশপ <small>BIKE · AUTO</small></div></Html></group>}
      {i===1&&[-4.4,5.4].map((offset,j)=><group key={`extra-shop-${j}`} position={[d.x+offset,0,-6.2]}><mesh position={[0,.86,0]}><boxGeometry args={[2.1,1.65,1.05]} /><meshStandardMaterial color={j?'#98664a':'#527d75'} /></mesh><mesh position={[0,1.82,.56]}><boxGeometry args={[2.15,.56,.06]} /><meshStandardMaterial map={j?shopSignTextures.fashion:shopSignTextures.pharmacy} emissiveMap={j?shopSignTextures.fashion:shopSignTextures.pharmacy} emissive="#fff0c3" emissiveIntensity={timeOfDay==='night'?1.3:.05} /></mesh><mesh position={[0,1.75,0]}><boxGeometry args={[2.25,.12,1.25]} /><meshStandardMaterial color={j?'#9a4c6a':'#6d8d8b'} metalness={j?.1:.35} /></mesh></group>)}
      {i===0&&<group position={[d.x,0,-3.6]}><mesh position={[-2.2,1.7,0]}><boxGeometry args={[.34,3.4,.6]} /><meshStandardMaterial color="#9b6a42" /></mesh><mesh position={[2.2,1.7,0]}><boxGeometry args={[.34,3.4,.6]} /><meshStandardMaterial color="#9b6a42" /></mesh><mesh position={[0,3.35,0]}><boxGeometry args={[4.8,.48,.72]} /><meshStandardMaterial color="#a84637" /></mesh><Html position={[0,3.38,.42]} center distanceFactor={11}><div className="shop-sign">চকবাজার <small>OLD DHAKA</small></div></Html>{[-1,1].map(side=><group key={side} position={[side*3,0,-1]}><mesh position={[0,2.2,0]}><boxGeometry args={[2.7,.16,1.1]} /><meshStandardMaterial color={side<0?'#bd4c3d':'#d6aa4c'} /></mesh>{[-.8,-.3,.2,.7].map((x,n)=><mesh key={x} position={[x,2.2,.56]}><boxGeometry args={[.42,.17,.035]} /><meshStandardMaterial color={n%2?'#f0dbab':'#337b5c'} /></mesh>)}</group>)}</group>}
    </group>)}
    {/* Puran Dhaka overhead wires, bazaar awnings and dense lane poles */}
    <group>{[-29,-15].map(x=><group key={x} position={[x,0,-4.8]}><mesh position={[0,3.2,0]}><cylinderGeometry args={[.09,.13,6.4,6]} /><meshStandardMaterial color="#554c3f" /></mesh><mesh position={[0,6.35,0]}><boxGeometry args={[.65,.08,.12]} /><meshStandardMaterial color="#3b3a34" /></mesh></group>)}{[5.6,5.9,6.2].map(y=><mesh key={y} position={[-22,y,-4.8]}><boxGeometry args={[14,.025,.025]} /><meshStandardMaterial color="#252d2d" /></mesh>)}</group>
    {/* Mohammadpur flyover silhouettes and roadside rickshaw stand */}
    <group>{[-3,0,3].map(x=><mesh key={x} position={[x,2.6,-13]}><cylinderGeometry args={[.48,.58,5.2,8]} /><meshStandardMaterial color="#858276" /></mesh>)}<mesh position={[0,5.25,-13]}><boxGeometry args={[13,.55,2.2]} /><meshStandardMaterial color="#726f66" /></mesh><mesh position={[-3,.72,7]}><boxGeometry args={[7,.14,1.6]} /><meshStandardMaterial color="#33604a" /></mesh><mesh position={[-3,1.5,7]}><boxGeometry args={[7,.1,1.6]} /><meshStandardMaterial color="#d4aa55" /></mesh></group>
    {/* Dhanmondi Lake promenade, water, footbridge, benches, and low-poly trees */}
    <group>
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
    <group ref={car} position={[position[0] + 3,0,position[2] + 2]} visible={!!vehicle}>{vehicle && <group visible={cameraMode==='third'}><VehicleModel type={vehicle} night={timeOfDay==='night'} /></group>}{vehicle && <group visible={cameraMode==='first'}><VehicleCockpit type={vehicle} /></group>}</group>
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
    <section className="mission-card"><div className="eyebrow"><span className="live-dot"/> FREE ROAM <span className="divider">/</span> PHASE 01</div><h1>Own the<br/><em>streets.</em></h1><p>Three districts. One city.<br/>Your story starts here.</p><div className="mission-district"><div className="district-number">0{districts.findIndex(d=>d.name.toLowerCase()===district.toLowerCase().replace(' ',' '))+1 || 2}</div><div><small>YOU'RE IN</small><b>{district.toUpperCase()}</b><span>{districts.find(d=>d.name.toLowerCase()===district.toLowerCase())?.bangla}</span></div></div><div className="progress"><span style={{width: district==='Puran Dhaka'?'28%':district==='Dhanmondi'?'84%':'55%'}}/></div><div className="district-track"><span>PURAN DHAKA</span><span>MOHAMMADPUR</span><span>DHANMONDI</span></div><button className="mission-button" onClick={()=>say('tea_stall')}>EXPLORE THE STREETS <b>↗</b></button></section>
    <aside className="stats-panel"><div className="stat-label">PLAYER STATUS <span>● ONLINE</span></div><div className="player-row"><div className="avatar">DD</div><div><b>Dhaka Rookie</b><small>NEIGHBORHOOD REGULAR</small></div><span className="rank">RANK 01</span></div><div className="stat"><div><span>HEALTH</span><b>{save.hp}<small> / 100</small></b></div><div className="health-bar"><i style={{width:`${save.hp}%`}}/></div></div><div className="stat-grid"><div className="stat-box"><span>WALLET</span><b><i>৳</i>{save.taka.toLocaleString()}</b><small>TAKA</small></div><div className="stat-box wanted"><span>WANTED</span><b>{'★'.repeat(save.wanted)}<span>{'☆'.repeat(5-save.wanted)}</span></b><small>{save.wanted?'KEEP IT LOW':'CLEAN RECORD'}</small></div></div><div className="ride-card"><div className="ride-icon">{vehicle==='cng'||vehicle==='bus'?'▰':vehicle==='motorbike'?'⌁':'◉'}</div><div><small>{vehicle ? 'CURRENT RIDE' : 'SELECTED RIDE · B TO SWITCH'}</small><b>{(vehicle ?? selectedRide).toUpperCase()}</b><span>{vehicle?'DRIVING · E TO EXIT':'PARKED · E TO HIJACK'}</span></div><span className="ride-key">E</span></div>{vehicle && <div className="radio-display"><span>ঢাকা এফএম · {radioIndex < 0 ? 'OFF AIR' : radioPresets[radioIndex].toUpperCase()}</span><b>R <small>CHANGE STATION</small></b></div>}<div className="mode-row"><span>DIALOGUE</span><div className="segmented"><button className={save.mode==='clean'?'selected':''} onClick={()=>patch({mode:'clean'})}>CLEAN</button><button className={save.mode==='raw'?'selected':''} onClick={()=>patch({mode:'raw'})}>RAW</button></div></div><div className="mode-row"><span>LANGUAGE</span><div className="segmented"><button className={save.lang==='banglish'?'selected':''} onClick={()=>patch({lang:'banglish'})}>EN</button><button className={save.lang==='bangla'?'selected':''} onClick={()=>patch({lang:'bangla'})}>বাং</button></div></div></aside>
    {message && <div className="toast">{message}</div>}
    <footer className="controls"><span className="key-group"><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd><small>MOVE</small></span><span className="key-group"><kbd>DRAG</kbd><small>LOOK</small></span><span className="key-group"><kbd>E</kbd><small>RIDE</small></span><span className="key-group"><kbd>V</kbd><small>1P / 3P</small></span><span className="key-group"><kbd>B</kbd><small>VEHICLE</small></span><span className="key-group"><kbd>H</kbd><small>HORN</small></span><span className="key-group"><kbd>F</kbd><small>FIGHT</small></span><span className="key-group"><kbd>LMB</kbd><small>PUNCH</small></span><span className="key-group"><kbd>R</kbd><small>RADIO</small></span><span className="key-group"><kbd>T</kbd><small>CHA</small></span><span className="control-tip">CLICK + DRAG LOOK · N TIME OF DAY</span><span className="build-version">DD · 001</span></footer>
    <div className="map-widget"><div className="map-head"><span>LOCAL MAP</span><small>ঢাকা, বাংলাদেশ</small></div><div className="map-art"><div className="map-river"/><div className="map-road"/><div className="map-road map-cross"/><div className="map-lake"/><i className="map-pin"/><i className="map-tea"/><i className="map-traffic one"/><i className="map-traffic two"/>{vehicle&&<i className="map-ride"/>}<b className="map-label old">OLD TOWN</b><b className="map-label new">DHANMONDI LAKE</b><b className="map-label center">MOHAMMADPUR</b><span className="map-compass">N<br/>↑</span></div><div className="map-footer"><i/> YOU ARE HERE <span>23.75°N 90.36°E</span></div></div>
    <div className="canvas-credit">DHAKA-DON <span>·</span> BUILT FOR THE STREETS</div>
  </main>;
}
export default App;
