      // ===== PEMBUAT ASET (dipakai studio & game) =====
const ASSET_TYPES={
 rumah:{name:'Rumah',v:['Pelana','Limas','Bertingkat'],c1:'#e8d8b4',c2:'#a8432f',solid:1.7},
 pohon:{name:'Pohon',v:['Rindang','Pinus','Sakura'],c1:'#4f9a45',c2:'#7a5231',solid:0.4},
 rumput:{name:'Rumput',v:['Pendek','Ilalang','Kering'],c1:'#6cb552',c2:'#b7c96a'},
 semak:{name:'Semak',v:['Polos','Berbuah','Berbunga'],c1:'#3f8a43',c2:'#d9443a'},
 bunga:{name:'Bunga',v:['Bulat','Lancip','Campur'],c1:'#f2c14e',c2:'#e0658f'},
 batu:{name:'Batu',v:['Bulat','Tajam','Berlumut'],c1:'#8d929b',c2:'#6f9a4c',solid:0.6},
 pagar:{name:'Pagar',v:['Kayu','Runcing','Batu'],c1:'#9a6b41',c2:'#5e3f27'},
 lampu:{name:'Lampu Jalan',v:['Lentera','Obor','Kristal'],c1:'#4a4f5c',c2:'#ffd36b',solid:0.2}};
const ASSET_CODE={"rumah": "const floors=v===2?2:1,h=1.6*H*floors;\npart('Dinding');\nadd(B(2.8,0.2,2.4),'#7d7a74',0,0.1,0);add(B(2.6,h,2.2),c1,0,0.2+h/2,0);\n[-1.3,1.3].forEach(x=>[-1.1,1.1].forEach(z=>add(B(0.14,h,0.14),'#6a4527',x,0.2+h/2,z)));\npart('Pintu');\nadd(B(0.62,1.1,0.08),'#6a4527',-0.6,0.75,1.12);add(I(0.04),'#ffd36b',-0.42,0.75,1.18);\npart('Jendela');\nfor(let f=0;f<floors;f++)[0.6,f?-0.6:null].forEach(x=>{if(x===null)return;const y=1.1+f*1.55*H;add(B(0.62,0.55,0.06),'#6a4527',x,y,1.11);add(B(0.48,0.42,0.08),'#9fd8ef',x,y,1.12);add(B(0.05,0.42,0.1),'#6a4527',x,y,1.12);});\npart('Atap');\nconst rh=1.1*(0.6+0.4*N),top=0.2+h;\nif(v===1)add(K(2.15,rh,4),c2,0,top+rh/2,0,0,Math.PI/4);\nelse{const len=Math.hypot(1.55,rh),an=Math.atan2(rh,1.55);[-1,1].forEach(s=>add(B(len+0.1,0.14,2.7),c2,s*0.77,top+rh/2,0,0,0,-s*an));\n  const tri=new THREE.CylinderGeometry(1,1,2.18,3);tri.rotateX(-Math.PI/2);tri.scale(1.5,rh/1.5,1);add(tri,c1,0,top+rh/3,0);}\npart('Cerobong');\nadd(B(0.3,0.9,0.3),'#8d929b',0.75,top+rh*0.7,-0.5);", "pohon": "part('Batang');\nconst th=1.5*H;add(C(0.13,0.24,th,7),c2,0,th/2,0);\npart('Daun');\nif(v===1)for(let i=0;i<4;i++)add(K((1.05-i*0.2)*(0.7+0.3*N),0.95,8),c1,0,th*0.7+i*0.5,0,0,R()*6);\nelse{for(let i=0;i<Math.round(5+4*N);i++){const an=R()*6.28,r=R()*0.75;add(I(0.45+R()*0.3,1),v===2?(i%3?'#f4a9c4':'#fbd0de'):c1,Math.cos(an)*r,th+0.25+R()*0.75,Math.sin(an)*r,R(),R(),R());}\n  [-1,1].forEach(s=>add(C(0.05,0.09,0.8),c2,s*0.25,th*0.85,0,0,0,-s*0.7));}", "rumput": "for(let i=0;i<Math.round(45*N);i++){const an=R()*6.28,r=Math.sqrt(R())*0.8,h=(v===1?0.7:0.3)*H*(0.6+R()*0.7);add(K(0.035,h,3),v===2?'#c9a95a':(R()<0.3?c2:c1),Math.cos(an)*r,h/2,Math.sin(an)*r,(R()-0.5)*0.5,R()*6,(R()-0.5)*0.5);}", "semak": "for(let i=0;i<Math.round(6*N)+2;i++)add(I(0.3+R()*0.18,1),c1,(R()-0.5)*0.9,0.25+R()*0.3*H,(R()-0.5)*0.9,R(),R(),R());\nif(v)for(let i=0;i<14;i++){const an=R()*6.28;add(I(v===1?0.07:0.09),v===1?c2:(i%2?'#ffffff':c2),Math.cos(an)*0.6,0.3+R()*0.5*H,Math.sin(an)*0.6);}", "bunga": "for(let i=0;i<Math.round(14*N);i++){const x=(R()-0.5)*1.3,z=(R()-0.5)*1.3,h=(0.25+R()*0.25)*H,c=v===2&&i%2?c2:(i%3?c1:c2);add(C(0.012,0.018,h,4),'#4f9a45',x,h/2,z);add(v===1?K(0.08,0.16,5):I(0.08),c,x,h+0.04,z,v===1?Math.PI:0);add(K(0.05,0.14,3),'#6cb552',x+0.05,h*0.35,z,0,0,-1);}", "batu": "for(let i=0;i<Math.round(3*N)+1;i++){const r=(i?0.2+R()*0.25:0.6),x=i?(R()-0.5)*1.5:0,z=i?(R()-0.5)*1.5:0;const m=add(v===1?new THREE.TetrahedronGeometry(r*1.3,1):I(r,0),c1,x,r*0.45*H,z,R(),R()*6,R());m.scale.y=H*0.8;if(v===2)add(I(r*0.62,0),c2,x,r*0.95*H,z,0,R()*6).scale.y=0.35;}", "pagar": "const n=Math.round(5*N)+2,w=2.2;\nif(v===2)for(let i=0;i<n*2;i++)add(B(w/n*1.05,0.28*H,0.3),i%2?c1:'#8d929b',-w/2+(i%n+0.5)*w/n,0.14*H+Math.floor(i/n)*0.29*H,0);\nelse{[0.35,0.7].forEach(y=>add(B(w,0.09,0.07),c2,0,y*H,0));for(let i=0;i<n;i++){const x=-w/2+i*w/(n-1);add(B(0.13,0.9*H,0.11),c1,x,0.45*H,0.03);if(v===1)add(K(0.1,0.2,4),c1,x,0.9*H+0.1,0.03,0,Math.PI/4);}}", "lampu": "part('Tiang');\nconst th=1.9*H;add(C(0.22,0.28,0.2,8),'#6f737d',0,0.1,0);add(C(0.06,0.09,th,6),v===1?'#6a4527':c1,0,th/2,0);\npart('Kepala');\nif(v===0){add(B(0.34,0.36,0.34),c2,0,th+0.18,0,0,0,0,1);add(K(0.34,0.24,4),c1,0,th+0.48,0,0,Math.PI/4);}\nelse if(v===1){add(C(0.14,0.07,0.2,6),c1,0,th+0.05,0);add(K(0.13,0.42,5),c2,0,th+0.34,0,0,0,0,1);add(K(0.08,0.28,5),'#ff7a2a',0.04,th+0.27,0.04,0,1,0,1);}\nelse add(new THREE.OctahedronGeometry(0.24),c2,0,th+0.36,0,0,0.6,0,1).scale.y=1.6;"};
const ASSET_ARGS=['a','v','H','N','c1','c2','R','add','part','B','C','I','K','THREE'];
function buildAsset(a){
  const g=new THREE.Group();let seed=(a.seed||1)>>>0,cur=null;const R=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
  const mats={},M=(c,e)=>mats[c+(e||'')]||(mats[c+(e||'')]=new THREE.MeshStandardMaterial({color:c,flatShading:true,roughness:0.9,emissive:e?c:0,emissiveIntensity:e?0.7:0}));
  const part=n=>{cur=g.getObjectByName(n);if(!cur){cur=new THREE.Group();cur.name=n;g.add(cur);}return cur;};
  const add=(geo,c,x,y,z,rx,ry,rz,e)=>{const m=new THREE.Mesh(geo,M(c,e));m.position.set(x,y,z);m.rotation.set(rx||0,ry||0,rz||0);m.castShadow=true;(cur||part('Utama')).add(m);return m;};
  const B=(w,h,d)=>new THREE.BoxGeometry(w,h,d),C=(p,q,h,s)=>new THREE.CylinderGeometry(p,q,h,s||6),I=(r,d)=>new THREE.IcosahedronGeometry(r,d||0),K=(r,h,s)=>new THREE.ConeGeometry(r,h,s||6);
  new Function(...ASSET_ARGS,a.code||ASSET_CODE[a.type])(a,a.v|0,a.h||1,a.n||1,a.c1,a.c2,R,add,part,B,C,I,K,THREE);
  Object.entries(a.tf||{}).forEach(([n,t])=>{const o=g.getObjectByName(n);if(!o)return;o.position.set(t[0],t[1],t[2]);o.rotation.y=t[3]*Math.PI/180;o.scale.setScalar(t[4]);});
  g.scale.setScalar(a.s||1);return g;
}
const Decor=(()=>{
  const KEY='valoria_decor_v1';let game,lib=[],placed=[],plan=null,panel,bar;
  const save=()=>{try{localStorage.setItem(KEY,JSON.stringify({lib,placed:placed.map(o=>o.d)}));}catch(e){}};
  function spawn(d){const g=buildAsset(d.a);mergeStatic(g,new Set());g.position.set(d.x,getTerrainHeight(d.x,d.z),d.z);g.rotation.y=d.r;game.world.scene.add(g);
    const rad=(ASSET_TYPES[d.a.type].solid||0)*(d.a.s||1),box=rad?{minX:d.x-rad,maxX:d.x+rad,minZ:d.z-rad,maxZ:d.z+rad}:null;if(box)(game.world.obstacles||[]).push(box);return {d,g,box};}
  const spot=()=>{const p=game.player,dist=2.5*(plan.a.s||1);return {x:p.position.x+Math.sin(p.facingYaw)*dist,z:p.position.z+Math.cos(p.facingYaw)*dist};};
  function stop(){if(plan){game.world.scene.remove(plan.g);plan=null;}bar.style.display='none';}
  function start(a){stop();panel.style.display='none';document.getElementById('settings-close').click();plan={a,g:buildAsset(a),r:0};game.world.scene.add(plan.g);bar.style.display='flex';}
  function confirm(){const q=spot();placed.push(spawn({a:plan.a,x:q.x,z:q.z,r:plan.r}));save();stop();}
  function removeNear(){const p=game.player.position;let best=null,d=3.5;placed.forEach(o=>{const q=Math.hypot(o.d.x-p.x,o.d.z-p.z);if(q<d){d=q;best=o;}});if(!best)return UI.showToast('Tidak ada aset di dekatmu','error');
    game.world.scene.remove(best.g);const ob=game.world.obstacles||[];if(best.box)ob.splice(ob.indexOf(best.box),1);placed.splice(placed.indexOf(best),1);save();}
  function load(text){const d=JSON.parse(text);if(d.valoriaAsset!==1)throw new Error('Bukan file aset Valoria');const add=d.assets.filter(a=>ASSET_TYPES[a.type]);lib.push(...add);save();list();return add.length;}
  const mk=(parent,text,fn)=>{const b=document.createElement('button');b.type='button';b.textContent=text;b.style.cssText='padding:7px 11px;border-radius:9px;border:1px solid #c9a44a;background:#1b2233;color:#ffe4a8;font-size:12px';b.onclick=e=>{e.stopPropagation();fn();b.blur();};parent.appendChild(b);return b;};
  function list(){const el=panel.querySelector('[data-list]');el.textContent='';lib.forEach((a,i)=>{mk(el,'Taruh '+ASSET_TYPES[a.type].name+' '+(i+1),()=>start(a));mk(el,'✕',()=>{lib.splice(i,1);save();list();});});}
  function init(){
    game=window.valoriaGame;
    panel=document.createElement('div');panel.id='decor-panel';panel.style.cssText='display:none;position:fixed;inset:12px;margin:auto;max-width:420px;max-height:420px;overflow:auto;z-index:10001;background:#121826;color:#eee;border:1px solid #c9a44a;border-radius:14px;padding:12px;font:13px sans-serif';
    panel.innerHTML='<b>Aset Dunia</b><p>Pilih file dari Asset Studio.</p><input type="file" accept=".json"><div data-msg style="margin:6px 0"></div><div data-list style="display:flex;flex-wrap:wrap;gap:6px;margin:8px 0"></div><div data-act style="display:flex;gap:6px"></div>';
    const act=panel.querySelector('[data-act]');mk(act,'Hapus aset terdekat',removeNear);mk(act,'Tutup',()=>panel.style.display='none');
    panel.querySelector('input').onchange=e=>{const f=e.target.files[0];if(!f)return;const r=new FileReader(),msg=panel.querySelector('[data-msg]');r.onload=()=>{try{msg.textContent=load(r.result)+' aset masuk.';}catch(x){msg.textContent='Gagal: '+x.message;}};r.readAsText(f);e.target.value='';};
    bar=document.createElement('div');bar.style.cssText='display:none;position:fixed;left:50%;transform:translateX(-50%);bottom:170px;z-index:42;gap:6px';
    mk(bar,'⟳ Putar',()=>plan.r+=Math.PI/4);mk(bar,'✔ Pasang',confirm);mk(bar,'✖ Batal',stop);
    document.body.append(panel,bar);
    const open=document.createElement('button');open.type='button';open.className='settings-action';open.textContent='Aset Dunia';open.onclick=()=>{panel.style.display='block';list();};document.querySelector('.settings-panel[data-panel="config"]').prepend(open);
    try{const d=JSON.parse(localStorage.getItem(KEY));if(d){lib=d.lib||[];(d.placed||[]).forEach(x=>placed.push(spawn(x)));}}catch(e){console.warn(e);}
    const loop=()=>{requestAnimationFrame(loop);if(plan){const q=spot();plan.g.position.set(q.x,getTerrainHeight(q.x,q.z),q.z);plan.g.rotation.y=plan.r;}};loop();
    window.Decor={load,start,confirm,removeNear,count:()=>placed.length,list:()=>placed.map(o=>o.d)};
  }
  return {init};
})();
window.addEventListener('DOMContentLoaded',()=>setTimeout(Decor.init,0));

      const WorldMap=(()=>{
  let game,over,big;
  const ICON={rumah:'🏠',pohon:'🌳',rumput:'🌿',semak:'🌿',bunga:'🌸',batu:'🪨',pagar:'🚧',lampu:'💡'};
  function draw(ctx,W,cx,cz,k,yaw,full){
    const cs=Math.cos(yaw),sn=Math.sin(yaw),c=W/2,p=game.player,w=game.world,B=CONFIG.world.playBoundary;
    const T=(x,z)=>{const dx=x-cx,dz=z-cz;return [c+(dx*cs-dz*sn)*k,c+(dx*sn+dz*cs)*k];};
    const seen=q=>q[0]>-30&&q[1]>-30&&q[0]<W+30&&q[1]<W+30;
    const path=(pts)=>{ctx.beginPath();pts.forEach((a,i)=>{const q=T(a[0],a[1]);i?ctx.lineTo(q[0],q[1]):ctx.moveTo(q[0],q[1]);});};
    const rect=(a,b,d,e,col)=>{path([[a,b],[d,b],[d,e],[a,e]]);ctx.closePath();ctx.fillStyle=col;ctx.fill();};
    const dot=(x,z,r,col,edge)=>{const q=T(x,z);if(!seen(q))return;ctx.beginPath();ctx.arc(q[0],q[1],r,0,6.3);ctx.fillStyle=col;ctx.fill();if(edge){ctx.lineWidth=1.5;ctx.strokeStyle='#000';ctx.stroke();}};
    const mark=(x,z,text,size)=>{const q=T(x,z);if(!seen(q))return;ctx.font=size+'px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineWidth=3;ctx.strokeStyle='#000';ctx.strokeText(text,q[0],q[1]);ctx.fillStyle='#fff';ctx.fill&&ctx.fillText(text,q[0],q[1]);};
    const MD=window.VALORIA_MAP_DATA;
    const small=full?1:1.3;
    if(MD&&MD.bakeCanvas&&MD.ready){
      ctx.fillStyle='#1c2620';ctx.fillRect(0,0,W,W);
      ctx.save();ctx.translate(c,c);ctx.rotate(yaw);ctx.scale(k,k);ctx.translate(-cx,-cz);
      ctx.drawImage(MD.bakeCanvas,-MD.width*0.5,-MD.depth*0.5,MD.width,MD.depth);
      (MD.entities||[]).forEach(e=>{if(e.hidden||e.assetId!=='safe_zone')return;const r=(e.meta&&e.meta.radius)||Math.max((e.scale&&e.scale[0])||1,(e.scale&&e.scale[2])||1)*4||12;ctx.beginPath();ctx.arc(e.pos[0],e.pos[2],r,0,Math.PI*2);ctx.fillStyle='rgba(52,211,153,0.12)';ctx.fill();ctx.lineWidth=1.5/Math.max(k,0.1);ctx.setLineDash([4/Math.max(k,0.1),3/Math.max(k,0.1)]);ctx.strokeStyle='#34d399';ctx.stroke();ctx.setLineDash([]);});
      ctx.restore();
      const npcs=window.VALORIA_NPC_ENT||[];
      npcs.forEach(({e})=>{const sh=CONFIG.shops.find(s=>'npc_'+s.id===e.assetId);const ic=sh?'🏪':'🛡️';const nm=sh?sh.npcName:(e.name||'Penjaga');dot(e.pos[0],e.pos[2],(full?7:5)*small,sh?'#e8be5a':'#60a5fa',true);mark(e.pos[0],e.pos[2],full?ic+' '+nm:ic,11*small);});
    }else{
      ctx.fillStyle='#26332a';ctx.fillRect(0,0,W,W);rect(-B,-B,B,B,'#5f8a4e');
      rect(-57,-57,57,-50,'#367d9b');rect(-57,-50,-50,50,'#367d9b');rect(50,-50,57,50,'#367d9b');rect(-57,50,-4,57,'#367d9b');rect(4,50,57,57,'#367d9b');
      path([[-48,-48],[48,-48],[48,48],[4,48]]);ctx.lineWidth=2*k;ctx.strokeStyle='#c9c2b4';ctx.stroke();path([[-4,48],[-48,48],[-48,-48]]);ctx.stroke();
      rect(-13,-11,13,11,'#8e8981');rect(-8,-6,8,6,'#b9b3a8');rect(-4,48,4,59,'#b7a78b');
      [[[0,64],[0,48],[0,35],[0,27]],[[-25,25],[25,25]],[[-23,-23],[23,-23]],[[-23,-23],[-23,25]],[[23,-23],[23,25]]].forEach((pts,i)=>{path(pts);ctx.lineWidth=(i===0?5.2:3.2)*k;ctx.strokeStyle='#c9b48c';ctx.stroke();});
      dot(0,27,8.5*k,'#d8d2c6');MAP_CONFIG.village.houses.forEach(h=>rect(h.x-3.8,h.z-3.3,h.x+3.8,h.z+3.3,'#8a5a44'));
      (w.obstacles||[]).forEach(o=>{const sx=o.maxX-o.minX,sz=o.maxZ-o.minZ;if(!Number.isFinite(sx))return;if(sx<2&&sz<2)dot((o.minX+o.maxX)/2,(o.minZ+o.maxZ)/2,Math.max(1.6,sx*k*0.7),'#2f5a2c');else rect(o.minX,o.minZ,o.maxX,o.maxZ,'#8a6a52');});
      CONFIG.shops.forEach(sh=>{rect(sh.x-3,sh.z-2.6,sh.x+3,sh.z+2.6,'#e8be5a');mark(sh.x,sh.z,full?'🏪 '+sh.npcName:'🏪',12*small);});
    }
    const FA=window.Farm,DE=window.Decor,stall=FA&&FA.stall();if(stall)mark(stall.position.x,stall.position.z,full?'🌱 Toko Tani':'🌱',12*small);
    (FA?FA.plots():[]).forEach(o=>rect(o.d.x-0.9,o.d.z-0.9,o.d.x+0.9,o.d.z+0.9,o.d.crop?(o.d.g>=1?'#ffd34d':'#7fd35a'):'#6b4327'));
    (DE&&DE.list?DE.list():[]).forEach(d=>mark(d.x,d.z,ICON[d.a.type]||'◆',11));
    ((game.enemyMgr||{}).enemies||[]).forEach(e=>{if(e.alive===false)return;if(/golem/i.test(JSON.stringify([e.type,e.name,e.def&&e.def.id,e.def&&e.def.name])))mark(e.x,e.z,'🗿',18*small);else dot(e.x,e.z,4*small,'#e8453a',true);});
    const q=T(p.position.x,p.position.z);ctx.save();ctx.translate(q[0],q[1]);ctx.rotate(Math.PI-p.facingYaw+yaw);ctx.beginPath();ctx.moveTo(0,-10);ctx.lineTo(7,8);ctx.lineTo(0,3);ctx.lineTo(-7,8);ctx.closePath();ctx.fillStyle='#fff';ctx.fill();ctx.lineWidth=2;ctx.strokeStyle='#000';ctx.stroke();ctx.restore();
    if(!full){const nx=c+sn*(c-11),ny=c-cs*(c-11);ctx.font='bold 10px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineWidth=3;ctx.strokeStyle='#000';ctx.strokeText('N',nx,ny);ctx.fillStyle='#ffe4a8';ctx.fillText('N',nx,ny);}
  }
  function paint(){if(over.style.display==='none')return;const MD=window.VALORIA_MAP_DATA,B=CONFIG.world.playBoundary,W=big.width,span=MD?Math.max(MD.width,MD.depth)+4:(B*2+6);draw(big.getContext('2d'),W,0,0,W/span,0,true);}
  const toggle=()=>{if(over.style.display==='none'){if(game.state!=='playing')return;over.style.display='flex';if(document.pointerLockElement){game.state='farmshop';document.exitPointerLock();}game.state='farmshop';game.input.keys.clear();paint();}else{over.style.display='none';game.state='playing';}};
  function init(){
    game=window.valoriaGame;
    UI.drawMinimap=(player)=>{const cv=document.getElementById('minimap');if(!cv)return;draw(cv.getContext('2d'),cv.width,player.position.x,player.position.z,cv.width/96,player.camYaw,false);};
    over=document.createElement('div');over.id='world-map';over.style.cssText='display:none;position:fixed;inset:0;z-index:10002;background:rgba(5,8,12,.82);flex-direction:column;align-items:center;justify-content:center;gap:8px;color:#fff;font:12px sans-serif';
    over.innerHTML='<canvas width="720" height="720" style="width:min(94vw,78vh);height:min(94vw,78vh);border:2px solid #c9a44a;border-radius:12px"></canvas><div>🏪 Toko · 🛡️ NPC · 🌱 Tani · 🗿 Golem · 🔴 Musuh · ▲ Kamu</div><button type="button" style="padding:8px 16px;border-radius:9px;border:1px solid #c9a44a;background:#1b2233;color:#ffe4a8">✕ Tutup Peta</button>';
    document.body.appendChild(over);big=over.querySelector('canvas');over.querySelector('button').onclick=toggle;
    const wrap=document.getElementById('minimap-wrap');wrap.style.pointerEvents='auto';wrap.style.cursor='pointer';wrap.addEventListener('click',toggle);
    const st=document.createElement('style');st.textContent='#minimap-wrap{width:170px!important}'+(MOBILE?'#minimap-wrap{width:108px!important;zoom:1!important}':'');document.head.appendChild(st);
    document.addEventListener('keydown',e=>{if(e.code==='KeyM'&&!e.repeat&&!/INPUT|TEXTAREA/.test(e.target.tagName||''))toggle();else if(e.code==='Escape'&&over.style.display!=='none'){e.stopImmediatePropagation();toggle();}},true);
    setInterval(paint,500);window.WorldMap={toggle,draw};
  }
  return {init};
})();
window.addEventListener('DOMContentLoaded',()=>setTimeout(WorldMap.init,0));

// == EFEK MATI MONSTER ==
(() => {
  const LAMA = 4.0;      // detik sampai jasad hilang
  const TENGGELAM = 0.9; // detik terakhir: tenggelam dan mengecil
  SoundEngine.enemyDie = function () {};
  const warna = { slime: [0x7ee081, 0xd9ffd0], goblin: [0x8bbf4a, 0xe8d9a0], golem: [0x5cf6ff, 0x8a8f94] };
  const bentuk = new THREE.OctahedronGeometry(1, 0);
  const cincin = new THREE.RingGeometry(0.6, 0.8, 32);
  const partikel = [];
  function buat(scene, geo, color) {
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
    scene.add(m); return m;
  }
  function ledakan(scene, e, jumlah, naik) {
    const c = warna[e.def.id] || [0xffffff, 0xcbd5e1], r = e.def.radius;
    for (let i = 0; i < jumlah; i++) {
      const m = buat(scene, bentuk, c[i % 2]), a = Math.random() * 6.283, v = (0.6 + Math.random() * 2.2) * r;
      m.position.set(e.x + Math.cos(a) * r * 0.4, e.y + 0.3 + Math.random() * r * 1.6, e.z + Math.sin(a) * r * 0.4);
      partikel.push({ m, t: 0, umur: 0.8 + Math.random() * 0.8, vx: Math.cos(a) * v, vy: naik + Math.random() * 2, vz: Math.sin(a) * v,
        g: naik > 1 ? 7 : -0.4, s: (0.05 + Math.random() * 0.08) * (0.6 + r) });
    }
    const m = buat(scene, cincin, c[0]); m.rotation.x = -Math.PI / 2; m.position.set(e.x, e.y + 0.12, e.z);
    partikel.push({ m, t: 0, umur: 0.7, ring: r * 2.6 });
  }
  function jalankanPartikel(dt) {
    for (let i = partikel.length - 1; i >= 0; i--) {
      const p = partikel[i], k = (p.t += dt) / p.umur;
      if (k >= 1) { p.m.parent && p.m.parent.remove(p.m); p.m.material.dispose(); partikel.splice(i, 1); continue; }
      p.m.material.opacity = 1 - k;
      if (p.ring) { p.m.scale.setScalar(0.2 + p.ring * k); continue; }
      p.vy -= p.g * dt; p.m.position.x += p.vx * dt; p.m.position.y += p.vy * dt; p.m.position.z += p.vz * dt;
      p.m.scale.setScalar(p.s * (1 - k * 0.6)); p.m.rotation.x += dt * 5; p.m.rotation.y += dt * 4;
    }
  }
  function gerakMati(scene, e, t, elapsed) {
    if (e.golemModel) updateGolemAnimation(e.golemModel, 'death', t, elapsed + e.phase, e.golemAnimState);
    else if (e.goblinModel) updateGoblinAnimation(e.goblinModel, 'death', t, elapsed + e.phase, e.goblinAnimState, scene);
    else {
      const f = e.slimeModel && e.slimeModel.userData.projectAnimate;
      if (f) { try { f('death', t, elapsed + e.phase, e.mati.state); } catch (err) {} }
      const k = Math.min(1, t / 0.7), s = e.mati.skala;
      e.body.scale.set(s.x * (1 + 0.6 * k), s.y * (1 - 0.75 * k), s.z * (1 + 0.6 * k));
      e.body.position.y = 0; e.body.rotation.z = 0;
    }
  }
  const asli = EnemyManager.prototype.update;
  EnemyManager.prototype.update = function (dt, player, elapsedTime) {
    for (const e of this.enemies) if (!e.alive) { e.deathAnimTimer = 0; e.goblinDeathTimer = 0; }
    const hasil = asli.apply(this, arguments);
    for (const e of this.enemies) {
      if (e.alive) {
        if (e.mati) { e.mesh.scale.set(1, 1, 1); e.body.scale.copy(e.mati.skala); e.mesh.visible = true; e.mati = null; }
        continue;
      }
      if (!e.mati) {
        e.mati = { t: 0, state: {}, skala: e.body.scale.clone(), y: e.mesh.position.y, asap: false };
        e.y = e.mati.y; e.mesh.visible = true; e.hpWrap.style.display = 'none';
        ledakan(this.scene, e, 22, 2.5);
      }
      const m = e.mati;
      if (m.t >= LAMA) { e.mesh.visible = false; continue; }
      m.t += dt;
      if (m.t > 0.14) e.flashMats.forEach(x => { x.emissive.setHex(0); x.emissiveIntensity = 0; });
      e.mesh.visible = true;
      gerakMati(this.scene, e, m.t, elapsedTime);
      const k = Math.max(0, (m.t - (LAMA - TENGGELAM)) / TENGGELAM);
      if (k > 0) {
        if (!m.asap) { m.asap = true; ledakan(this.scene, e, 14, 0.5); }
        e.mesh.position.y = m.y - k * e.def.radius * 1.2;
        e.mesh.scale.setScalar(Math.max(0.01, 1 - 0.6 * k));
      }
      if (m.t >= LAMA) e.mesh.visible = false;
    }
    jalankanPartikel(dt);
    return hasil;
  };
})();

      window.addEventListener('DOMContentLoaded', () => {
        window.valoriaGame = new ValoriaGame();
        if (typeof CONFIG !== 'undefined') window.CONFIG = CONFIG;
        if (typeof LowPolyFactory !== 'undefined') window.LowPolyFactory = LowPolyFactory;

        LowPolyFactory.loadIcyWeapons('./free_low-poly_icy_weapons_pack.glb')
          .then(() => {
            const game = window.valoriaGame;
            if (!game || !game.player) return;

            // Refresh hanya visual senjata yang sedang dipakai; state gameplay tetap sama.
            game.player.equipWeapon(game.player.equippedWeaponId, true);

            if (UI._pv) UI._syncPreview();
            console.info('[Valoria] Model senjata icy GLB berhasil dimuat.');
          })
          .catch((error) => {
            console.warn('[Valoria] Fallback ke senjata prosedural.', error);
          });
      });
    })();
  