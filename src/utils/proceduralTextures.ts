import * as THREE from 'three';

function texture(draw: (ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement) => void, repeat: [number, number] = [1, 1]): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512; canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D is required for local procedural materials');
  draw(ctx, canvas);
  const result = new THREE.CanvasTexture(canvas);
  result.colorSpace = THREE.SRGBColorSpace;
  result.wrapS = result.wrapT = THREE.RepeatWrapping;
  result.repeat.set(...repeat);
  result.anisotropy = 8;
  result.needsUpdate = true;
  return result;
}

function grit(ctx: CanvasRenderingContext2D, count: number, colors: string[]) {
  for (let i = 0; i < count; i++) {
    ctx.globalAlpha = Math.random() * 0.22;
    ctx.fillStyle = colors[i % colors.length];
    const size = 1 + Math.random() * 5;
    ctx.fillRect(Math.random() * 512, Math.random() * 512, size, size);
  }
  ctx.globalAlpha = 1;
}

export const asphaltTexture = texture((ctx) => {
  ctx.fillStyle = '#424640'; ctx.fillRect(0, 0, 512, 512);
  grit(ctx, 5200, ['#c2b79a', '#0d1513', '#7d8177']);
  const dust = ctx.createLinearGradient(0, 0, 512, 0);
  dust.addColorStop(0, '#c5ae82'); dust.addColorStop(.07, 'rgba(176,150,108,.32)'); dust.addColorStop(.16, 'rgba(30,35,32,0)');
  dust.addColorStop(.84, 'rgba(30,35,32,0)'); dust.addColorStop(.93, 'rgba(176,150,108,.32)'); dust.addColorStop(1, '#c5ae82');
  ctx.fillStyle = dust; ctx.fillRect(0, 0, 512, 512);
  ctx.strokeStyle = 'rgba(17,21,19,.48)'; ctx.lineWidth = 2;
  [[80,100,130,145],[330,270,380,310],[175,390,210,365],[430,60,405,92]].forEach(([x,y,a,b])=>{ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(a,b);ctx.stroke();});
  ctx.fillStyle = 'rgba(83,115,108,.34)'; [[140,220,44,24],[385,440,60,22],[260,80,31,14]].forEach(([x,y,w,h])=>{ctx.beginPath();ctx.ellipse(x,y,w,h,.2,0,Math.PI*2);ctx.fill();});
}, [2.5, 1]);

export const sidewalkTexture = texture((ctx) => {
  ctx.fillStyle = '#aaa18d'; ctx.fillRect(0,0,512,512);
  for (let y=0;y<512;y+=64) for(let x=0;x<512;x+=128){
    const offset=(y/64)%2?64:0;
    ctx.fillStyle=['#b6ad99','#a69e8b','#b0a793'][(x/128+y/64)%3];
    ctx.fillRect(x+offset,y,126,62);
    ctx.strokeStyle='rgba(60,57,49,.48)';ctx.lineWidth=2;ctx.strokeRect(x+offset,y,126,62);
  }
  grit(ctx,1800,['#e0d7c3','#716b5f']);
}, [8, 2]);

function facade(kind: 'old' | 'mid' | 'modern') {
  return texture((ctx) => {
    const base = kind==='old'?'#9a553d':kind==='modern'?'#d4d1c3':'#c7a779';
    ctx.fillStyle=base;ctx.fillRect(0,0,512,512);
    if(kind==='old'){
      for(let y=0;y<512;y+=22){ctx.fillStyle=y%44?'#713e32':'#b66c48';ctx.fillRect(0,y,512,18);for(let x=(y%44?0:36);x<512;x+=72){ctx.fillStyle='#d28d5d';ctx.fillRect(x,y+1,3,16);}}
      ctx.fillStyle='#493a30';for(let y=92;y<510;y+=125){ctx.fillRect(26,y,460,30);ctx.fillStyle='#c78755';ctx.fillRect(20,y-5,472,8);ctx.fillStyle='#493a30';}
    }
    for(let row=0;row<4;row++)for(let col=0;col<4;col++){
      const x=22+col*124, y=32+row*122;
      if(kind==='modern'){
        ctx.fillStyle='#344a4a';ctx.fillRect(x,y,100,78);ctx.fillStyle='#86aaa4';ctx.fillRect(x+5,y+5,90,65);ctx.fillStyle='rgba(237,232,211,.7)';ctx.fillRect(x+5,y+65,90,8);ctx.strokeStyle='#e5ddc8';ctx.lineWidth=4;ctx.strokeRect(x,y,100,78);
      } else {
        ctx.fillStyle='#353a34';ctx.fillRect(x,y,82,74);ctx.fillStyle=row%2?'#617b75':'#e4bb78';ctx.fillRect(x+6,y+6,70,62);
        ctx.strokeStyle='#292c29';ctx.lineWidth=3;for(let grate=x+12;grate<x+80;grate+=12){ctx.beginPath();ctx.moveTo(grate,y+4);ctx.lineTo(grate,y+70);ctx.stroke();}
        ctx.fillStyle='#3a3a34';ctx.fillRect(x+84,y+44,30,14);ctx.fillStyle='#d0c7aa';ctx.fillRect(x+91,y+34,16,13);
      }
    }
    ctx.fillStyle='rgba(48,40,32,.26)';for(let i=0;i<26;i++){const x=Math.random()*512,y=Math.random()*512;ctx.beginPath();ctx.ellipse(x,y,3+Math.random()*10,10+Math.random()*38,.2,0,Math.PI*2);ctx.fill();}
    grit(ctx,1700,['#e4d6bd','#382f29']);
  });
}
export const facadeTextures = { old: facade('old'), mid: facade('mid'), modern: facade('modern') };

export const motorbikePaintTexture = texture((ctx) => {
  const red=ctx.createLinearGradient(0,0,512,512);red.addColorStop(0,'#ef4c42');red.addColorStop(.42,'#a20e18');red.addColorStop(.68,'#db3438');red.addColorStop(1,'#1b2020');ctx.fillStyle=red;ctx.fillRect(0,0,512,512);
  ctx.fillStyle='rgba(255,255,255,.22)';ctx.beginPath();ctx.ellipse(180,145,115,34,-.4,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#181b1b';ctx.fillRect(0,408,512,104);grit(ctx,900,['#f4c5a5','#222222']);
},[1,1]);

export const cngPaintTexture = texture((ctx) => {
  ctx.fillStyle='#138f5b';ctx.fillRect(0,0,512,512);
  ctx.fillStyle='#e8c442';ctx.fillRect(0,26,512,25);ctx.fillStyle='#166c4b';ctx.fillRect(0,55,512,12);
  ctx.fillStyle='rgba(248,230,160,.16)';ctx.fillRect(28,92,456,8);
  grit(ctx,900,['#b4dfaf','#0a5d40']);
},[1,1]);

export const legunaPaintTexture = texture((ctx) => {
  ctx.fillStyle='#287fb8';ctx.fillRect(0,0,512,512);
  ctx.fillStyle='#e7bf3c';ctx.fillRect(0,335,512,42);ctx.fillStyle='#184f7d';ctx.fillRect(0,380,512,16);
  for(let x=64;x<512;x+=128){ctx.fillStyle='#efd074';ctx.beginPath();ctx.arc(x,250,20,0,Math.PI*2);ctx.fill();ctx.fillStyle='#257559';ctx.beginPath();ctx.arc(x,250,8,0,Math.PI*2);ctx.fill();}
  grit(ctx,1100,['#f1dd82','#16405c']);
},[1,1]);

export const busLiveryTexture = texture((ctx) => {
  ctx.fillStyle='#eae5d6';ctx.fillRect(0,0,512,512);
  ctx.fillStyle='#148b83';ctx.fillRect(0,350,512,62);ctx.fillStyle='#cb3f43';ctx.fillRect(0,416,512,24);ctx.fillStyle='#e3bd44';ctx.fillRect(0,444,512,13);
  for(let x=62;x<512;x+=150){
    ctx.save();ctx.translate(x,290);ctx.fillStyle='#c94c43';ctx.beginPath();ctx.arc(0,0,26,0,Math.PI*2);ctx.fill();
    for(let i=0;i<6;i++){ctx.rotate(Math.PI/3);ctx.fillStyle=i%2?'#e9bf4a':'#278b75';ctx.beginPath();ctx.ellipse(0,-22,8,17,0,0,Math.PI*2);ctx.fill();}
    ctx.fillStyle='#f3d889';ctx.beginPath();ctx.arc(0,0,8,0,Math.PI*2);ctx.fill();ctx.restore();
  }
  ctx.fillStyle='#176b69';ctx.font='bold 22px sans-serif';ctx.textAlign='center';ctx.fillText('ঢাকা নগর পরিবহন',256,485);
},[1,1]);

export const rickshawArtTexture = texture((ctx) => {
  ctx.fillStyle='#dfbd67';ctx.fillRect(0,0,512,512);
  ctx.fillStyle='#13764e';ctx.fillRect(0,0,512,22);ctx.fillRect(0,490,512,22);
  for(let i=0;i<7;i++){
    const x=32+i*76;ctx.fillStyle=['#bf493c','#21856b','#e8a83f','#385a9a'][i%4];
    ctx.beginPath();ctx.arc(x,260,38,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#f3d78d';ctx.beginPath();ctx.arc(x,260,22,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#bd453c';ctx.beginPath();ctx.arc(x,260,9,0,Math.PI*2);ctx.fill();
  }
  ctx.strokeStyle='#216b50';ctx.lineWidth=8;for(let y=70;y<470;y+=60){ctx.beginPath();ctx.moveTo(0,y);ctx.bezierCurveTo(150,y-50,320,y+50,512,y);ctx.stroke();}
}, [1, 1]);

export function signTexture(label: string, background = '#24513d') {
  return texture((ctx) => {
    ctx.fillStyle=background;ctx.fillRect(0,0,512,512);
    ctx.strokeStyle='#e8bd65';ctx.lineWidth=12;ctx.strokeRect(10,10,492,492);
    ctx.fillStyle='#f2d89e';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 70px sans-serif';
    const lines=label.split('\n');const lineHeight=84;const top=256-(lines.length-1)*lineHeight/2;
    lines.forEach((line,i)=>ctx.fillText(line,256,top+i*lineHeight,450));
    ctx.fillStyle='#e9b858';ctx.fillRect(36,420,440,7);
  });
}

export const shopSignTextures = {
  tea: signTexture('চায়ের দোকান\nCHA ২০৳', '#24513d'),
  biryani: signTexture('বিরিয়ানি হাউস\nBIRYANI', '#8c3f2d'),
  pharmacy: signTexture('ফার্মেসি\nPHARMACY', '#28677a'),
  workshop: signTexture('ওয়ার্কশপ\nGARAGE', '#875a31'),
  fashion: signTexture('ফ্যাশন হাউস\nFASHION', '#823c58'),
  cafe: signTexture('ক্যাফে আলাপন\nCAFE', '#6f4932'),
};

export const roughnessTexture = texture((ctx) => {
  ctx.fillStyle='#b9b9b9';ctx.fillRect(0,0,512,512);grit(ctx,4600,['#eeeeee','#333333','#999999']);
}, [2, 2]);
roughnessTexture.colorSpace = THREE.NoColorSpace;
