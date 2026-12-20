import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Html, Sky } from '@react-three/drei';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import dialogues from './data/dialogues.json';

type Lang = 'banglish' | 'bangla';
type Mode = 'clean' | 'raw';
type Vehicle = 'rickshaw' | 'cng';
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

function Building({ position, color, height, width = 2 }: { position: [number, number, number]; color: string; height: number; width?: number }) {
  const windows = useMemo(() => Array.from({ length: Math.max(2, Math.floor(height / 1.5)) }, (_, i) => i), [height]);
  return <group position={position}>
    <mesh position={[0, height / 2, 0]} castShadow><boxGeometry args={[width, height, 2.5]} /><meshStandardMaterial color={color} roughness={0.92} /></mesh>
    {windows.map((row) => [-1, 1].map((side) => <mesh key={`${row}-${side}`} position={[side * width * 0.23, 1 + row * 1.35, 1.255]}><boxGeometry args={[0.34, 0.48, 0.04]} /><meshStandardMaterial color={row % 2 ? '#f8c879' : '#354448'} emissive={row % 2 ? '#d88138' : '#000000'} emissiveIntensity={row % 2 ? 0.32 : 0} /></mesh>))}
    <mesh position={[0, height + 0.07, 0]}><boxGeometry args={[width + 0.2, 0.16, 2.7]} /><meshStandardMaterial color="#252922" /></mesh>
  </group>;
}
function RickshawModel({ color = '#efbb46', scale = 1 }: { color?: string; scale?: number }) {
  return <group scale={scale}>
    <mesh position={[0, 0.72, -0.05]} castShadow><boxGeometry args={[1.7, 0.35, 1]} /><meshStandardMaterial color="#19784b" /></mesh>
    <mesh position={[0, 1.28, -0.12]}><cylinderGeometry args={[0.75, 0.7, 0.08, 8]} /><meshStandardMaterial color={color} /></mesh>
    <mesh position={[0, 1.08, -0.12]}><cylinderGeometry args={[0.53, 0.53, 0.08, 8]} /><meshStandardMaterial color="#f4dfaa" /></mesh>
    <mesh position={[0, 0.82, -0.56]}><boxGeometry args={[0.9, 0.48, 0.12]} /><meshStandardMaterial color="#b83e30" /></mesh>
    {[-0.72, 0.72].map((x) => <group key={x} position={[x, 0.3, 0.1]} rotation={[0, 0, Math.PI / 2]}><mesh><cylinderGeometry args={[0.29, 0.29, 0.13, 12]} /><meshStandardMaterial color="#242724" /></mesh><mesh position={[0, 0.08, 0]}><cylinderGeometry args={[0.13, 0.13, 0.14, 8]} /><meshStandardMaterial color="#d4bd80" /></mesh></group>)}
    <mesh position={[0.72, 0.7, 0.55]} rotation={[0.2, 0, -0.2]}><cylinderGeometry args={[0.035, 0.035, 1.1]} /><meshStandardMaterial color="#d6c597" /></mesh>
  </group>;
}
function CngModel() {
  return <group>
    <mesh position={[0, 0.72, 0]} castShadow><boxGeometry args={[1.7, 0.75, 2.5]} /><meshStandardMaterial color="#148b79" /></mesh>
    <mesh position={[0, 1.25, -0.1]}><boxGeometry args={[1.55, 0.46, 1.35]} /><meshStandardMaterial color="#8ac3b5" transparent opacity={0.8} /></mesh>
    <mesh position={[0, 0.31, 0.05]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.15, 0.15, 1.76, 12]} /><meshStandardMaterial color="#272925" /></mesh>
    {[-0.62, 0.62].map((z) => <mesh key={z} position={[0, 0.3, z]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.3, 0.3, 0.13, 12]} /><meshStandardMaterial color="#242724" /></mesh>)}
  </group>;
}
function World({ position, setPosition, vehicle, onDistrict, honk }: { position: [number, number, number]; setPosition: (p: [number, number, number]) => void; vehicle: Vehicle | null; onDistrict: (d: string) => void; honk: number }) {
  const player = useRef<THREE.Group>(null);
  const car = useRef<THREE.Group>(null);
  const { camera, gl } = useThree();
  const controls = useRef({ yaw: 0, pitch: 0.28, keys: new Set<string>(), dragging: false, lastX: 0, lastY: 0, speed: 0 });
  const previousVehicle = useRef<Vehicle | null>(vehicle);
  useEffect(() => {
    const c = controls.current;
    const down = (e: KeyboardEvent) => { c.keys.add(e.key.toLowerCase()); };
    const up = (e: KeyboardEvent) => c.keys.delete(e.key.toLowerCase());
    const md = (e: MouseEvent) => { if (e.button === 2) c.dragging = true; };
    const mu = () => c.dragging = false;
    const mm = (e: MouseEvent) => { if (c.dragging) { c.yaw -= (e.clientX - c.lastX) * 0.006; c.pitch = THREE.MathUtils.clamp(c.pitch + (e.clientY - c.lastY) * 0.003, -0.12, 0.8); } c.lastX = e.clientX; c.lastY = e.clientY; };
    const context = (e: Event) => e.preventDefault();
    window.addEventListener('keydown', down); window.addEventListener('keyup', up); gl.domElement.addEventListener('mousedown', md); window.addEventListener('mouseup', mu); window.addEventListener('mousemove', mm); gl.domElement.addEventListener('contextmenu', context);
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); gl.domElement.removeEventListener('mousedown', md); window.removeEventListener('mouseup', mu); window.removeEventListener('mousemove', mm); gl.domElement.removeEventListener('contextmenu', context); };
  }, [gl]);
  useEffect(() => { if (player.current) player.current.position.set(...position); if (car.current) car.current.position.set(position[0] + 3, 0, position[2] + 2); }, []);
  useEffect(() => {
    if (previousVehicle.current !== vehicle) {
      if (vehicle && player.current && car.current) car.current.position.copy(player.current.position);
      if (!vehicle && player.current && car.current) player.current.position.copy(car.current.position);
      previousVehicle.current = vehicle;
    }
  }, [vehicle]);
  useFrame((_, delta) => {
    const c = controls.current; const active = vehicle ? car.current : player.current;
    if (active) {
      const forward = Number(c.keys.has('w') || c.keys.has('arrowup')) - Number(c.keys.has('s') || c.keys.has('arrowdown'));
      const side = Number(c.keys.has('d') || c.keys.has('arrowright')) - Number(c.keys.has('a') || c.keys.has('arrowleft'));
      c.speed = THREE.MathUtils.damp(c.speed, forward * (vehicle ? 9 : 5), 7, delta);
      if (Math.abs(c.speed) > 0.02 || side) { active.rotation.y = c.yaw + Math.atan2(side, Math.max(0.1, forward || 0.1)); active.position.x -= Math.sin(c.yaw) * c.speed * delta; active.position.z -= Math.cos(c.yaw) * c.speed * delta; }
      active.position.x = THREE.MathUtils.clamp(active.position.x, -31, 31); active.position.z = THREE.MathUtils.clamp(active.position.z, -9, 10);
      const target = active.position.clone().add(new THREE.Vector3(0, 1.2, 0));
      const behind = new THREE.Vector3(Math.sin(c.yaw) * 7, 3 + c.pitch * 2, Math.cos(c.yaw) * 7);
      camera.position.lerp(target.clone().add(behind), 1 - Math.exp(-4 * delta)); camera.lookAt(target);
      const nextPosition: [number, number, number] = [active.position.x, 0, active.position.z];
      if (Math.abs(nextPosition[0] - position[0]) > 0.12 || Math.abs(nextPosition[2] - position[2]) > 0.12) setPosition(nextPosition);
      const d = active.position.x < -10 ? 'Puran Dhaka' : active.position.x > 10 ? 'Dhanmondi' : 'Mohammadpur'; onDistrict(d);
    }
  });
  useEffect(() => { if (honk && typeof window !== 'undefined') { try { const audio = new AudioContext(); const osc = audio.createOscillator(); const gain = audio.createGain(); osc.frequency.value = vehicle === 'cng' ? 520 : 850; gain.gain.value = 0.045; osc.connect(gain); gain.connect(audio.destination); osc.start(); osc.stop(audio.currentTime + 0.14); osc.onended = () => void audio.close(); } catch { /* Audio unavailable */ } } }, [honk, vehicle]);
  return <>
    <color attach="background" args={['#c3d5cd']} /><fog attach="fog" args={['#c3d5cd', 34, 90]} /><Sky sunPosition={[80, 30, 20]} turbidity={8} rayleigh={1.3} />
    <ambientLight intensity={1.45} /><directionalLight position={[-12, 22, 14]} intensity={2.4} castShadow shadow-mapSize={[2048, 2048]} />
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.14, 0]} receiveShadow><planeGeometry args={[100, 50]} /><meshStandardMaterial color="#8fa78a" /></mesh>
    {/* connected arterial road */}<mesh position={[0, -0.06, 0]}><boxGeometry args={[68, 0.12, 9]} /><meshStandardMaterial color="#555753" /></mesh>
    {Array.from({ length: 18 }, (_, i) => <mesh key={`dash${i}`} position={[-32 + i * 3.8, 0.008, 0]}><boxGeometry args={[1.5, 0.02, 0.13]} /><meshStandardMaterial color="#e6d6a1" /></mesh>)}
    {[-4.4, 4.4].map((z) => <mesh key={z} position={[0, 0, z]}><boxGeometry args={[68, 0.05, 0.18]} /><meshStandardMaterial color="#e7d4a3" /></mesh>)}
    {districts.map((d, i) => <group key={d.name}>
      <Html position={[d.x, 8.8, -5]} center distanceFactor={13}><div className="district-sign" style={{ '--sign': d.color } as React.CSSProperties}><span>{d.tag}</span><b>{d.bangla}</b><small>{d.name}</small></div></Html>
      {Array.from({ length: 7 }, (_, j) => { const side = j % 2 ? 1 : -1; const x = d.x - 6 + Math.floor(j / 2) * 3.8; const h = 4 + ((j * 7 + i * 3) % 5); return <Building key={`${d.name}${j}`} position={[x, 0, side * (7 + (j % 3) * 2)]} height={h} width={2.2 + (j % 2) * 0.7} color={[['#c27a53','#d5a16f','#957452'],['#d7ad69','#8c9b82','#b96c4c'],['#b9c6a6','#d7b879','#859d90']][i][j % 3]} />; })}
      <group position={[d.x + (i - 1) * 1.4, 0, -6.1]}>
        <mesh position={[0, 1.15, 0]}><boxGeometry args={[2.3, 1.35, 1.1]} /><meshStandardMaterial color="#8b5735" /></mesh><mesh position={[0, 2.05, 0]}><boxGeometry args={[2.6, 0.25, 1.3]} /><meshStandardMaterial color="#304d3f" /></mesh>
        <Html position={[0, 2.25, 0]} center distanceFactor={10}><div className="shop-sign">চায়ের দোকান <small>TONG · CHA ২০৳</small></div></Html>
        {[0,1,2].map((n)=><mesh key={n} position={[-0.55+n*.55,0.7,0.61]}><cylinderGeometry args={[0.12,0.12,0.08,12]} /><meshStandardMaterial color="#d3a267" /></mesh>)}
      </group>
    </group>)}
    <group ref={player} position={position}>
      {!vehicle && <><mesh position={[0, 0.92, 0]} castShadow><capsuleGeometry args={[0.32, 0.65, 3, 8]} /><meshStandardMaterial color="#b65036" /></mesh><mesh position={[0, 1.57, 0]} castShadow><sphereGeometry args={[0.25, 10, 8]} /><meshStandardMaterial color="#be895e" /></mesh><mesh position={[0, 1.85, 0]}><cylinderGeometry args={[0.27,0.28,0.12,8]} /><meshStandardMaterial color="#252b25" /></mesh></>}
    </group>
    <group ref={car} position={[position[0] + 3,0,position[2] + 2]} visible={!!vehicle}>{vehicle === 'cng' ? <CngModel /> : <RickshawModel />}</group>
  </>;
}
function App() {
  const [save, setSave] = useState<Save>(readSave);
  const [district, setDistrict] = useState('Mohammadpur');
  const [vehicle, setVehicle] = useState<Vehicle | null>(null);
  const [position, setPosition] = useState<[number,number,number]>(save.position);
  const [message, setMessage] = useState('');
  const [honk, setHonk] = useState(0);
  const [soundOn, setSoundOn] = useState(true);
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
  const syncSave = useCallback(async (next: Save) => {
    setSave(next); localStorage.setItem('dhaka-don-save', JSON.stringify(next));
    if (supabase && userId.current) { try { await supabase.from('player_profiles').upsert({ id: userId.current, display_name: 'Dhaka Rookie', taka: next.taka, hp: next.hp, wanted_stars: next.wanted, preferred_lang: next.lang, dialogue_mode: next.mode, pos_x: next.position[0], pos_y: next.position[1], pos_z: next.position[2], current_district: district }, { onConflict: 'id' }); } catch { /* Local save remains available if remote sync is unavailable */ } }
  }, [district]);
  const say = useCallback((event: keyof typeof dialogues) => { const entry = dialogues[event][save.mode][save.lang]; setMessage(entry[Math.floor(Math.random() * entry.length)]); window.setTimeout(() => setMessage(''), 3000); }, [save.lang, save.mode]);
  const interact = useCallback(() => { if (vehicle) { setVehicle(null); setMessage(save.lang === 'bangla' ? 'নেমে গেলেন · রাইড পার্ক করা' : 'Ride parked · back on foot'); } else { setVehicle('rickshaw'); setMessage(save.lang === 'bangla' ? 'রিকশায় উঠলেন · E চাপুন নামতে' : 'Rickshaw acquired · press E to exit'); } }, [vehicle, save.lang]);
  useEffect(() => { const down = (e: KeyboardEvent) => { if (e.repeat) return; if (e.key.toLowerCase() === 'e') interact(); if (e.key.toLowerCase() === 'h') { setHonk(v=>v+1); setMessage(save.lang === 'bangla' ? 'পোঁ পোঁ!' : 'PON PON!'); window.setTimeout(()=>setMessage(''),1200); } if (e.key.toLowerCase() === 't') say('tea_stall'); if (e.key.toLowerCase() === 'f') { setVehicle(v=>v === 'cng' ? 'rickshaw' : 'cng'); setMessage('Ride switched · press E to park'); } }; window.addEventListener('keydown',down); return ()=>window.removeEventListener('keydown',down); }, [interact, say, save.lang]);
  useEffect(() => { const interval = window.setInterval(() => { const latest = latestSave.current; void syncSave({ ...latest.save, position: latest.position }); }, 12000); return () => window.clearInterval(interval); }, [syncSave]);
  const patch = (changes: Partial<Save>) => void syncSave({ ...save, ...changes });
  return <main className="game-shell">
    <Canvas shadows camera={{ position: [-7, 5, 12], fov: 52 }} dpr={[1,1.5]}><World position={position} setPosition={setPosition} vehicle={vehicle} onDistrict={setDistrict} honk={honk} /></Canvas>
    <div className="grain" />
    <header className="topbar"><a className="brand" href="#"><span className="brand-mark">D</span><span>DHAKA<span className="brand-dash">—</span>DON<small>STREET LIFE SIMULATOR</small></span></a><div className="district-pill"><i /> LIVE FROM <b>{district.toUpperCase()}</b></div><button className="icon-button" onClick={()=>setSoundOn(!soundOn)} aria-label="Toggle sound">{soundOn?'♫':'♪'}<span>{soundOn?'SOUND ON':'SOUND OFF'}</span></button></header>
    <section className="mission-card"><div className="eyebrow"><span className="live-dot"/> FREE ROAM <span className="divider">/</span> PHASE 01</div><h1>Own the<br/><em>streets.</em></h1><p>Three districts. One city.<br/>Your story starts here.</p><div className="mission-district"><div className="district-number">0{districts.findIndex(d=>d.name.toLowerCase()===district.toLowerCase().replace(' ',' '))+1 || 2}</div><div><small>YOU'RE IN</small><b>{district.toUpperCase()}</b><span>{districts.find(d=>d.name.toLowerCase()===district.toLowerCase())?.bangla}</span></div></div><div className="progress"><span style={{width: district==='Puran Dhaka'?'28%':district==='Dhanmondi'?'84%':'55%'}}/></div><div className="district-track"><span>PURAN DHAKA</span><span>MOHAMMADPUR</span><span>DHANMONDI</span></div><button className="mission-button" onClick={()=>say('tea_stall')}>EXPLORE THE STREETS <b>↗</b></button></section>
    <aside className="stats-panel"><div className="stat-label">PLAYER STATUS <span>● ONLINE</span></div><div className="player-row"><div className="avatar">DD</div><div><b>Dhaka Rookie</b><small>NEIGHBORHOOD REGULAR</small></div><span className="rank">RANK 01</span></div><div className="stat"><div><span>HEALTH</span><b>{save.hp}<small> / 100</small></b></div><div className="health-bar"><i style={{width:`${save.hp}%`}}/></div></div><div className="stat-grid"><div className="stat-box"><span>WALLET</span><b><i>৳</i>{save.taka.toLocaleString()}</b><small>TAKA</small></div><div className="stat-box wanted"><span>WANTED</span><b>{'★'.repeat(save.wanted)}<span>{'☆'.repeat(5-save.wanted)}</span></b><small>{save.wanted?'KEEP IT LOW':'CLEAN RECORD'}</small></div></div><div className="ride-card"><div className="ride-icon">{vehicle==='cng'?'▰':'◉'}</div><div><small>NEARBY RIDE</small><b>{vehicle ? vehicle.toUpperCase() : 'GREEN RICKSHAW'}</b><span>{vehicle?'YOU’RE DRIVING':'PARKED · READY TO RIDE'}</span></div><span className="ride-key">E</span></div><div className="mode-row"><span>DIALOGUE</span><div className="segmented"><button className={save.mode==='clean'?'selected':''} onClick={()=>patch({mode:'clean'})}>CLEAN</button><button className={save.mode==='raw'?'selected':''} onClick={()=>patch({mode:'raw'})}>RAW</button></div></div><div className="mode-row"><span>LANGUAGE</span><div className="segmented"><button className={save.lang==='banglish'?'selected':''} onClick={()=>patch({lang:'banglish'})}>EN</button><button className={save.lang==='bangla'?'selected':''} onClick={()=>patch({lang:'bangla'})}>বাং</button></div></div></aside>
    {message && <div className="toast">{message}</div>}
    <footer className="controls"><span className="key-group"><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd><small>MOVE</small></span><span className="key-group"><kbd>RMB</kbd><small>LOOK</small></span><span className="key-group"><kbd>E</kbd><small>RIDE</small></span><span className="key-group"><kbd>H</kbd><small>HORN</small></span><span className="key-group"><kbd>T</kbd><small>CHA</small></span><span className="control-tip">RIGHT-CLICK + DRAG TO LOOK AROUND</span><span className="build-version">DD · 001</span></footer>
    <div className="map-widget"><div className="map-head"><span>LOCAL MAP</span><small>ঢাকা, বাংলাদেশ</small></div><div className="map-art"><div className="map-river"/><div className="map-road"/><div className="map-road map-cross"/><div className="map-lake"/><i className="map-pin"/><b className="map-label old">OLD TOWN</b><b className="map-label new">DHANMONDI LAKE</b><b className="map-label center">MOHAMMADPUR</b><span className="map-compass">N<br/>↑</span></div><div className="map-footer"><i/> YOU ARE HERE <span>23.75°N 90.36°E</span></div></div>
    <div className="canvas-credit">DHAKA-DON <span>·</span> BUILT FOR THE STREETS</div>
  </main>;
}
export default App;
