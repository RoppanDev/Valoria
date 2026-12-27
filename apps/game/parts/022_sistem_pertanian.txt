      // ===== SISTEM PERTANIAN =====
      const Farm = (() => {
        const KEY='valoria_farm_v1';
        const CROPS={gandum:{name:'Gandum',icon:'🌾',time:10,price:5,sell:12,ripe:0xe8c24a},wortel:{name:'Wortel',icon:'🥕',time:20,price:10,sell:26,ripe:0xf08a24},tomat:{name:'Tomat',icon:'🍅',time:30,price:18,sell:48,ripe:0xe0402f}};
        const GOODS={lahan:{name:'Lahan Tani',icon:'🟫',price:40,desc:'Petak tanah, taruh di tempat kosong'},air:{name:'Air Siram',icon:'💧',price:3,desc:'Tumbuh 1,5x lebih cepat'},pupuk:{name:'Pupuk',icon:'✨',price:8,desc:'Lebih cepat dan hasil jual +50%'}};
        Object.entries(CROPS).forEach(([k,c])=>GOODS[k]={name:'Bibit '+c.name,icon:c.icon,price:c.price,desc:`Panen ${c.time} detik · jual ${c.sell} Gold`});
        let game,bag={},plots=[],bar,sig='',lastSave=0,plan=null,keys={},stall=null,modal=null,tab='beli';
        const std=(color)=>new THREE.MeshStandardMaterial({color,flatShading:true,roughness:0.95});
        const soil=std(0x6b4327),wet=std(0x432817),row=std(0x52321c);
        const save=()=>{try{localStorage.setItem(KEY,JSON.stringify({bag,plots:plots.map(o=>o.d)}));}catch(e){}};
        const say=(t,type)=>UI.showToast(t,type||'success');
        const PW=3.4,PD=3.4,COLS=[-1,0,1],ROWS=[-1,0,1];
        const geo={},paint=new THREE.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:0.95});
        function join(parts){
          const P=[],N=[],C=[],m=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler(),one=new THREE.Vector3(1,1,1);
          parts.forEach(([g,c,x,y,z,rx,ry,rz])=>{const n=g.index?g.toNonIndexed():g.clone();e.set(rx||0,ry||0,rz||0,'YXZ');n.applyMatrix4(m.compose(new THREE.Vector3(x,y,z),q.setFromEuler(e),one));
            const col=new THREE.Color(c),p=n.attributes.position.array,nn=n.attributes.normal.array;for(let i=0;i<p.length;i+=3){P.push(p[i],p[i+1],p[i+2]);N.push(nn[i],nn[i+1],nn[i+2]);C.push(col.r,col.g,col.b);}});
          const out=new THREE.BufferGeometry();[['position',P],['normal',N],['color',C]].forEach(([k,a])=>out.setAttribute(k,new THREE.Float32BufferAttribute(a,3)));return out;
        }
        const B=(w,h,d)=>new THREE.BoxGeometry(w,h,d),Cy=(a,b,h,s)=>new THREE.CylinderGeometry(a,b,h,s||6),Ico=r=>new THREE.IcosahedronGeometry(r,0);
        // link: sisi yang menyatu (l,r,n,s). Sisi bersama digambar sekali oleh lahan di kiri/atasnya.
        function frameGeo(link,deco){
          const id='f'+['l','r','n','s'].map(k=>link[k]?1:0).join('')+(deco?1:0);if(geo[id])return geo[id];
          const a=[],W=PW/2,D=PD/2,wood=0x8a5a32,dark=0x6b4324,stone=0x8d918c,stone2=0x7b807b,rope=0xd8b978,iron=0x5d6470,water=0x58b7e0;
          [[-D,'n'],[D,'s']].forEach(([z,k])=>{if(link[k])return;a.push([B(PW,0.28,0.18),wood,0,0.18,z]);
            for(let i=0;i<6;i++)a.push([B(0.53,0.5,0.24),i%2?stone:stone2,-W+0.29+i*0.564,-0.21,z+Math.sign(z)*0.02]);});
          [[-W,'l'],[W,'r']].forEach(([x,k])=>{if(link[k])return;a.push([B(0.18,0.28,PD),wood,x,0.18,0]);
            for(let i=0;i<6;i++)a.push([B(0.24,0.5,0.53),i%2?stone:stone2,x+Math.sign(x)*0.02,-0.21,-D+0.29+i*0.564]);});
          if(link.r)a.push([B(0.4,0.26,PD),wood,W,0.17,0],[B(0.16,0.03,PD-0.2),water,W,0.31,0]);
          if(link.s)a.push([B(PW,0.26,0.4),wood,0,0.17,D],[B(PW-0.2,0.03,0.16),water,0,0.312,D]);
          [-W,W].forEach(x=>[-D,D].forEach(z=>a.push([B(0.3,0.55,0.3),dark,x,0.22,z],[B(0.34,0.09,0.34),rope,x,0.38,z])));
          a.push([B(0.08,0.5,0.08),dark,0.75,0.5,D-0.22],[B(0.5,0.3,0.06),0xb98a55,0.75,0.84,D-0.22]); // 1 papan per unit
          if(deco){ // ember & cangkul: satu set per kelompok
            a.push([Cy(0.2,0.16,0.28,8),wood,-W+0.3,0.46,-D+0.3],[Cy(0.17,0.17,0.02,8),water,-W+0.3,0.61,-D+0.3],[Cy(0.215,0.215,0.04,8),iron,-W+0.3,0.5,-D+0.3]);
            a.push([Cy(0.025,0.025,1.2),0xa9743f,-W-0.28,0.45,0.7,0,0,-0.4],[B(0.18,0.06,0.3),iron,-W-0.52,-0.08,0.7]);
          }
          return geo[id]=join(a);
        }
        // Desain menyatu hanya untuk susunan kotak: 2x2 dulu, lalu 1x2. Sisanya berdiri sendiri.
        function relink(){
          const at=(o,dx,dz,used)=>plots.find(p=>!used.has(p)&&Math.abs(p.d.x-o.d.x-dx)<0.05&&Math.abs(p.d.z-o.d.z-dz)<0.05&&Math.abs(p.g.position.y-o.g.position.y)<0.05);
          const used=new Set(),groups=[];
          [[[PW,0],[0,PD],[PW,PD]],[[PW,0]],[[0,PD]]].forEach(shape=>{
            plots.forEach(o=>{if(used.has(o))return;
              // coba tiap posisi lahan ini di dalam bentuk, supaya urutan pasang tidak berpengaruh
              for(const [ax,az] of [[0,0],...shape]){const first=at(o,-ax,-az,used);if(!first)continue;
                const g=[first,...shape.map(([x,z])=>at(first,x,z,used))];if(g.every(Boolean)){g.forEach(p=>used.add(p));groups.push(g);return;}}
            });
          });
          plots.forEach(o=>{if(!used.has(o))groups.push([o]);});
          groups.forEach(g=>g.forEach((o,i)=>{const has=(x,z)=>g.some(p=>Math.abs(p.d.x-o.d.x-x)<0.05&&Math.abs(p.d.z-o.d.z-z)<0.05);
            o.frame.geometry=frameGeo({l:has(-PW,0),r:has(PW,0),n:has(0,-PD),s:has(0,PD)},i===0);}));
        }
        function soilGeo(){
          if(geo.soil)return geo.soil;const a=[[B(PW-0.2,0.5,PD-0.2),0xffffff,0,-0.06,0]];
          COLS.forEach(x=>a.push([Cy(0.27,0.27,PD-0.3,3),0xffffff,x,0.135,0,-Math.PI/2]));
          return geo.soil=join(a);
        }
        function cropGeo(k,s){
          const id=k+s;if(geo[id])return geo[id];const a=[],G=0x5fae3e,L=0x78c84a;
          const leaf=(y,ry,tilt,len,c)=>{const g=new THREE.ConeGeometry(len*0.16,len,4);g.scale(1,1,0.35);g.translate(0,len/2,0);a.push([g,c||L,0,y,0,tilt,ry,0]);};
          if(s===0){if(k==='gandum')for(let i=0;i<4;i++)leaf(0,i*1.6,0.25,0.14,0xc9d98a);else{leaf(0.02,0,1.0,0.12);leaf(0.02,Math.PI,1.0,0.12);}}
          else if(k==='gandum'){
            const h=[0,0.3,0.55,0.7][s],gold=s===3,c=gold?0xd8b04a:G;
            for(let i=0;i<7;i++){const ry=i*0.9;
              if(s===1){leaf(0,ry,0.35,0.3);continue;}
              const t=i?0.22:0,x=Math.sin(ry)*Math.sin(t)*h,z=Math.cos(ry)*Math.sin(t)*h;
              a.push([Cy(0.012,0.016,h,4),c,x/2,h/2,z/2,t,ry]);leaf(0.02,ry+0.4,0.5,h*0.7,c);
              if(i<(gold?7:3))for(let j=0;j<4;j++)a.push([Ico(gold?0.04:0.028),gold?0xf0c95a:0x9fcf55,x+(j%2-0.5)*0.035,h+j*0.045,z]);}
          }else if(k==='wortel'){
            if(s>1){const r=s===3?0.13:0.08,g=new THREE.ConeGeometry(r,0.34,7);a.push([g,0xf08a24,0,s===3?0.05:-0.05,0,Math.PI],[Cy(r*0.75,r,0.06,7),0xf59a38,0,s===3?0.24:0.14,0]);}
            const n=[0,3,5,8][s],y=[0,0,0.14,0.26][s];for(let i=0;i<n;i++)leaf(y,i*6.28/n,0.3+(i%2)*0.4,[0,0.22,0.32,0.42][s],i%2?G:L);
          }else{
            const h=[0,0.28,0.65,0.85][s];a.push([Cy(0.016,0.025,h,5),G,0,h/2,0]);if(s>1)a.push([Cy(0.025,0.025,1,5),0x9a6b3c,0.09,0.5,0]);
            for(let i=0;i<s*3+1;i++)leaf(h*(0.25+0.75*i/(s*3+1)),i*2.4,1.1,0.24,i%2?G:L);
            if(s>1)for(let i=0;i<(s===3?6:3);i++){const r=i*2.1,y=h*(0.3+0.1*i);a.push([Ico(s===3?0.085:0.05),s===3?0xe0402f:0x9ccf4a,Math.sin(r)*0.16,y,Math.cos(r)*0.16]);}
            if(s===3)[0,2.5,4.4].forEach(r=>a.push([Ico(0.035),0xffd93b,Math.sin(r)*0.12,h,Math.cos(r)*0.12]));
          }
          return geo[id]=join(a);
        }
        function view(d){
          const g=new THREE.Group();g.position.set(d.x,d.y===undefined?getTerrainHeight(d.x,d.z):d.y,d.z);
          const base=new THREE.Mesh(soilGeo(),soil),frame=new THREE.Mesh(frameGeo({},true),paint);
          frame.castShadow=frame.receiveShadow=base.receiveShadow=true;g.add(base,frame);
          game.world.scene.add(g);return {d,g,base,frame,crop:null,shown:0};
        }
        function makeCrop(o){
          const m=new THREE.InstancedMesh(cropGeo(o.d.crop,0),paint,COLS.length*ROWS.length);m.frustumCulled=false;m.castShadow=true;m.userData.stage=0;
          m.position.y=0.24;o.g.add(m);o.crop=m;o.shown=0;
        }
        const dum=new THREE.Object3D();
        function animate(o,dt,t){
          o.shown+=(o.d.g-o.shown)*(1-Math.exp(-4*dt));
          const g=o.d.g,s=g>=1?3:g>=0.6?2:g>=0.25?1:0,m=o.crop;
          if(m.userData.stage!==s){m.userData.stage=s;m.geometry=cropGeo(o.d.crop,s);}
          const lo=[0,0.25,0.6,1][s],hi=[0.25,0.6,1,1][s],grow=s===3?1:0.8+0.2*Math.max(0,Math.min(1,(o.shown-lo)/(hi-lo)));
          let i=0;COLS.forEach(x=>ROWS.forEach(z=>{dum.position.set(x,0,z);dum.rotation.set(0,i*1.3,Math.sin(t*2+i)*0.035);dum.scale.setScalar(grow*(0.92+(i*7%5)*0.04));dum.updateMatrix();m.setMatrixAt(i++,dum.matrix);}));
          m.instanceMatrix.needsUpdate=true;
        }
        function canPlace(x,z){
          const w=game.world,y=getTerrainHeight(x,z);
          if(Math.abs(x)>CONFIG.world.halfSize-2||Math.abs(z)>CONFIG.world.halfSize-2)return 'Di luar peta';
          if(w._isOnRoadOrPlaza(x,z,2))return 'Tidak bisa di jalan atau alun-alun';
          if((w.obstacles||[]).some(b=>x+PW/2>b.minX&&x-PW/2<b.maxX&&z+PD/2>b.minZ&&z-PD/2<b.maxZ))return 'Tempat ini terhalang';
          if([[-PW/2,-PD/2],[PW/2,-PD/2],[-PW/2,PD/2],[PW/2,PD/2]].some(([a,b])=>Math.abs(getTerrainHeight(x+a,z+b)-y)>0.45))return 'Tanahnya terlalu miring';
          if(plots.some(o=>Math.abs(o.d.x-x)<PW-0.01&&Math.abs(o.d.z-z)<PD-0.01))return 'Menimpa lahan lain';
          if(stall&&Math.hypot(x-stall.position.x,z-stall.position.z)<3.8)return 'Terlalu dekat toko';
          return null;
        }
        const front=()=>{const p=game.player;return {x:p.position.x+Math.sin(p.facingYaw)*2.8,z:p.position.z+Math.cos(p.facingYaw)*2.8};};
        function target(){
          const f=front();let x=f.x+plan.ox,z=f.z+plan.oz,y,linked=false;
          if(plan.snap){let d=2;plots.forEach(o=>[[PW,0],[-PW,0],[0,PD],[0,-PD]].forEach(([a,b])=>{const nx=o.d.x+a,nz=o.d.z+b,q=Math.hypot(nx-f.x-plan.ox,nz-f.z-plan.oz);
            if(q<d&&!canPlace(nx,nz)){d=q;x=nx;z=nz;y=o.g.position.y;linked=true;}}));}
          if(linked&&Math.abs(getTerrainHeight(x,z)-y)>0.35){y=undefined;linked=false;}
          if(y===undefined)y=getTerrainHeight(x,z);
          return {x,y,z,linked,why:canPlace(x,z)};
        }
        const near=()=>{const p=game.player.position;let best=null,d=0.9;plots.forEach(o=>{const q=Math.hypot(Math.max(0,Math.abs(o.d.x-p.x)-PW/2),Math.max(0,Math.abs(o.d.z-p.z)-PD/2));if(q<d){d=q;best=o;}});return best;};
        const Act={
          place(){if(!(bag.lahan>0))return;const ghost=new THREE.Mesh(new THREE.BoxGeometry(PW,0.3,PD),new THREE.MeshBasicMaterial({color:0x46e06a,transparent:true,opacity:0.45,depthWrite:false}));game.world.scene.add(ghost);plan={ghost,ox:0,oz:0,snap:true};},
          move(fx,fz){const y=game.player.facingYaw,q=Math.round(y/(Math.PI/2))*Math.PI/2,s=Math.round(Math.sin(q)),c=Math.round(Math.cos(q));plan.ox+=(s*fz-c*fx)*0.9;plan.oz+=(c*fz+s*fx)*0.9;},
          confirm(){const t=target();if(t.why)return say(t.why,'error');bag.lahan--;plots.push(view({x:t.x,y:t.y,z:t.z,crop:null,g:0,water:false,pupuk:false,at:Date.now()}));relink();if(UI.pushLoot)UI.pushLoot('Lahan Tani',-1,{kind:'use',icon:'🟫',note:t.linked?'Dipasang tersambung':'Dipasang'});else say(t.linked?'Lahan tersambung':'Lahan dipasang');Act.cancel();save();},
          cancel(){if(!plan)return;game.world.scene.remove(plan.ghost);plan=null;sig='';},
          plant(o,k){if(o.d.crop||!(bag[k]>0))return;bag[k]--;Object.assign(o.d,{crop:k,g:0,water:false,pupuk:false,at:Date.now()});makeCrop(o);save();},
          boost(o,k){const key=k==='air'?'water':'pupuk';if(!(bag[k]>0))return say('Beli '+GOODS[k].name+' di toko','error');if(o.d[key])return;bag[k]--;o.d[key]=true;if(k==='air')o.base.material=wet;if(UI.pushLoot)UI.pushLoot(GOODS[k].name,-1,{kind:'use',icon:GOODS[k].icon,note:'Dipakai di lahan'});else say(GOODS[k].name+' dipakai');save();},
          harvest(o){if(!o.d.crop||o.d.g<1)return;const c=CROPS[o.d.crop],n=o.d.pupuk?3:2;bag['h_'+o.d.crop]=(bag['h_'+o.d.crop]||0)+(o.d.pupuk?3:2);o.g.remove(o.crop);o.crop=null;o.d.crop=null;o.base.material=soil;if(UI.pushLoot)UI.pushLoot(c.name,n,{kind:'crop',icon:c.icon,note:'Panen'});else say(`${c.icon} ${c.name} x${n} masuk tas`);save();},
          lift(o){if(o.d.crop)return;game.world.scene.remove(o.g);plots.splice(plots.indexOf(o),1);relink();bag.lahan=(bag.lahan||0)+1;save();}
        };
        function ui(){
          const list=[],o=game.state==='playing'&&!plan?near():null;let info='';
          if(plan&&game.state==='playing'){const t=target();plan.ghost.position.set(t.x,t.y+0.14,t.z);plan.ghost.material.color.setHex(t.why?0xff4d4d:t.linked?0x4dc3ff:0x46e06a);
            info=t.why||(t.linked?'Tersambung':'Atur posisi');
            list.push(['◀',()=>Act.move(-1,0),'ArrowLeft'],['▲',()=>Act.move(0,1),'ArrowUp'],['▼',()=>Act.move(0,-1),'ArrowDown'],['▶',()=>Act.move(1,0),'ArrowRight'],[plan.snap?'🔗 ON':'🔗 OFF',()=>{plan.snap=!plan.snap;},'KeyL'],['✔ Pasang',()=>Act.confirm(),'KeyG'],['✖ Batal',()=>Act.cancel(),'KeyX']);}
          else if(game.state==='playing'&&!o&&stall&&Math.hypot(game.player.position.x-stall.position.x,game.player.position.z-stall.position.z)<3){list.push(['🌱 Toko Tani',()=>openStore(),'KeyG']);if(bag.lahan>0)list.push([`🟫 Taruh Lahan (${bag.lahan})`,()=>Act.place(),'KeyB']);}
          else if(game.state==='playing'){
            if(!o){if(bag.lahan>0)list.push([`🟫 Taruh Lahan (${bag.lahan})`,()=>Act.place(),'KeyB']);}
            else if(!o.d.crop){Object.entries(CROPS).forEach(([k,c])=>{if(bag[k]>0)list.push([`${c.icon} ${c.name} (${bag[k]})`,()=>Act.plant(o,k),{gandum:'KeyZ',wortel:'KeyV',tomat:'KeyH'}[k]]);});if(!list.length)info='Beli bibit di toko';list.push(['Angkat',()=>Act.lift(o),'KeyK']);}
            else if(o.d.g<1){const c=CROPS[o.d.crop],speed=1+(o.d.water?0.5:0)+(o.d.pupuk?0.5:0);info=`${c.icon} ${Math.floor(o.d.g*100)}% · ${Math.ceil((1-o.d.g)*c.time/speed)} dtk`;
              if(!o.d.water)list.push([`💧 Siram (${bag.air||0})`,()=>Act.boost(o,'air'),'KeyG']);if(!o.d.pupuk)list.push([`✨ Pupuk (${bag.pupuk||0})`,()=>Act.boost(o,'pupuk'),'KeyJ']);}
            else list.push([`${CROPS[o.d.crop].icon} Panen`,()=>Act.harvest(o),'KeyG']);
          }
          const next=info+'|'+list.map(x=>x[0]).join()+'|'+(o?plots.indexOf(o):'');if(next===sig)return;sig=next;
          keys={};bar.textContent='';bar.style.display=list.length||info?'flex':'none';
          if(info){const t=document.createElement('span');t.textContent=info;t.style.cssText='color:#fff;font-size:12px;text-shadow:0 1px 3px #000;align-self:center';bar.appendChild(t);}
          list.forEach(([text,fn,key])=>{if(key){keys[key]=()=>{fn();sig='';};if(!MOBILE)text=`[${key.replace('Key','').replace('ArrowLeft','←').replace('ArrowRight','→').replace('ArrowUp','↑').replace('ArrowDown','↓')}] ${text}`;}const b=document.createElement('button');b.type='button';b.textContent=text;b.style.cssText='padding:7px 11px;border-radius:10px;border:1px solid #c9a44a;background:rgba(16,20,30,.85);color:#ffe4a8;font-size:12px;touch-action:manipulation';
            b.onclick=e=>{e.stopPropagation();fn();sig='';b.blur();};bar.appendChild(b);});
        }
        function buildStall(){
          const w=game.world;let spot=null;
          for(let r=8;r<=26&&!spot;r+=1.5)for(let a=0;a<6.28&&!spot;a+=0.35){const x=Math.cos(a)*r,z=-2.5+Math.sin(a)*r;
            if(!canPlace(x,z)&&!canPlace(x+1.5,z)&&!canPlace(x-1.5,z)&&!(w.shopNPCs||[]).some(n=>n.rig&&n.rig.root&&Math.hypot(n.rig.root.position.x-x,n.rig.root.position.z-z)<6))spot={x,z};}
          if(!spot)spot={x:10,z:6};
          const g=new THREE.Group();g.position.set(spot.x,getTerrainHeight(spot.x,spot.z),spot.z);g.rotation.y=Math.atan2(-spot.x,-2.5-spot.z);
          const box=(w2,h,d,c,x,y,z,rz)=>{const b=new THREE.Mesh(new THREE.BoxGeometry(w2,h,d),std(c));b.position.set(x,y,z);b.rotation.z=rz||0;b.castShadow=true;g.add(b);};
          box(2.2,0.85,0.8,0x8a5a32,0,0.42,0);box(2.35,0.1,0.95,0xb07a45,0,0.9,0);
          [-1.1,1.1].forEach(x=>[-0.45,0.45].forEach(z=>box(0.1,2.1,0.1,0x5a3a22,x,1.05,z)));
          for(let i=0;i<6;i++)box(0.42,0.1,1.25,i%2?0xf1ead8:0x3f8f4a,-1.04+i*0.416,2.16,0.05);
          [[-0.65,0xe8c24a],[0,0xf08a24],[0.65,0xe0402f]].forEach(([x,c])=>{box(0.45,0.16,0.45,0x6b4327,x,1.02,0);for(let i=0;i<5;i++)box(0.12,0.12,0.12,c,x+(i%3-1)*0.12,1.14,(i%2)*0.14-0.07,i);});
          w.scene.add(g);(w.obstacles||[]).push({minX:spot.x-1,maxX:spot.x+1,minZ:spot.z-0.8,maxZ:spot.z+0.8});stall=g;
        }
        function openStore(){game.state='farmshop';game.input.keys.clear();if(document.pointerLockElement)document.exitPointerLock();modal.style.display='flex';renderStore();}
        function closeStore(){modal.style.display='none';if(game.state==='farmshop')game.state='playing';sig='';}
        function renderStore(){
          const p=game.player,body=modal.querySelector('[data-body]');modal.querySelector('[data-gold]').textContent=p.gold+' Gold';
          modal.querySelectorAll('[data-tab]').forEach(b=>b.style.background=b.dataset.tab===tab?'#3f8f4a':'#232a3b');
          const top=body.scrollTop;body.textContent='';
          const line=(title,desc,label,off,fn)=>{const el=document.createElement('div');el.style.cssText='display:flex;justify-content:space-between;align-items:center;gap:8px;padding:8px;border-bottom:1px solid #2b3348';
            el.innerHTML=`<div><b>${title}</b><br><small style="opacity:.75">${desc}</small></div>`;const b=document.createElement('button');b.textContent=label;b.disabled=off;b.style.cssText='padding:7px 10px;border-radius:9px;border:1px solid #c9a44a;background:#1b2233;color:#ffe4a8;white-space:nowrap;opacity:'+(off?0.4:1);b.onclick=()=>{fn();save();UI.updateHUD(p,game.enemyMgr);renderStore();};el.appendChild(b);body.appendChild(el);};
          if(tab==='beli')Object.entries(GOODS).forEach(([k,it])=>line(`${it.icon} ${it.name} <small>(${bag[k]||0})</small>`,it.desc,it.price+' Gold',p.gold<it.price,()=>{p.gold-=it.price;bag[k]=(bag[k]||0)+1;if(UI.pushLoot)UI.pushLoot(it.name,1,{kind:'buy',icon:it.icon,note:`Dibeli · -${it.price} G`});}));
          else{Object.entries(CROPS).forEach(([k,c])=>{const n=bag['h_'+k]||0;line(`${c.icon} ${c.name} x${n}`,`${c.each} Gold per buah`,'Jual '+(n*c.each),!n,()=>{const gain=n*c.each;p.gold+=gain;bag['h_'+k]=0;if(UI.pushLoot)UI.pushLoot('Gold',gain,{kind:'gold',icon:'🪙',note:`Jual ${c.name} x${n}`});else say(`Terjual +${gain} Gold`);});});}
          body.scrollTop=top;
        }
        function tick(dt,t){
          const now=Date.now();
          plots.forEach(o=>{const d=o.d;if(d.crop){d.g=Math.min(1,d.g+(now-d.at)/1000/CROPS[d.crop].time*(1+(d.water?0.5:0)+(d.pupuk?0.5:0)));}d.at=now;if(o.crop)animate(o,dt,t);});
          if(now-lastSave>3000){lastSave=now;save();}
          ui();
        }
        function init(){
          game=window.valoriaGame;
          Object.entries(CROPS).forEach(([k,c])=>{c.each=Math.round(c.sell/2);GOODS[k].desc=`Panen ${c.time} detik · hasil 2 buah @${c.each} Gold`;});GOODS.pupuk.desc='Lebih cepat dan hasil +1 buah';
          buildStall();
          modal=document.createElement('div');modal.id='farm-shop';modal.style.cssText='display:none;position:fixed;inset:0;z-index:10000;align-items:center;justify-content:center;background:rgba(5,8,12,.6)';
          modal.innerHTML='<div style="width:min(92vw,400px);max-height:84vh;display:flex;flex-direction:column;background:#121826;color:#eee;border:1px solid #c9a44a;border-radius:14px;padding:12px;font:13px sans-serif"><div style="display:flex;justify-content:space-between"><b>🌱 Toko Tani</b><span data-gold></span></div><div style="display:flex;gap:6px;margin:8px 0"><button data-tab="beli">Beli</button><button data-tab="jual">Jual Panen</button><button data-close style="margin-left:auto">✕ Tutup</button></div><div data-body style="overflow:auto"></div></div>';
          modal.querySelectorAll('button').forEach(b=>b.style.cssText='padding:7px 12px;border-radius:9px;border:1px solid #444;background:#232a3b;color:#fff');
          modal.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{tab=b.dataset.tab;renderStore();});modal.querySelector('[data-close]').onclick=closeStore;
          document.body.appendChild(modal);
          const items=game._invItems.bind(game);game._invItems=()=>{const out=items();Object.entries(CROPS).forEach(([k,c])=>{if(bag['h_'+k]>0)out.push({id:'h_'+k,type:'item',name:c.name,desc:'Hasil panen. Jual di Toko Tani.',icon:`<span class="inv-emo">${c.icon}</span>`,n:bag['h_'+k]});});return out;};
          document.addEventListener('keydown',e=>{if(e.code==='Escape'&&game.state==='farmshop'){e.stopImmediatePropagation();closeStore();}},true);
          try{const sv=JSON.parse(localStorage.getItem(KEY));if(sv){bag=sv.bag||{};(sv.plots||[]).forEach(d=>{if(plots.some(p=>Math.abs(p.d.x-d.x)<PW-0.01&&Math.abs(p.d.z-d.z)<PD-0.01)){bag.lahan=(bag.lahan||0)+1;if(d.crop)bag[d.crop]=(bag[d.crop]||0)+1;return;}const o=view(d);plots.push(o);if(d.crop&&CROPS[d.crop]){makeCrop(o);o.shown=d.g;if(d.water)o.base.material=wet;}});}}catch(e){console.warn(e);}
          relink();
          bar=document.createElement('div');bar.id='farm-bar';bar.style.cssText='position:fixed;left:50%;bottom:calc(env(safe-area-inset-bottom,0px) + 118px);transform:translateX(-50%);z-index:41;display:none;gap:6px;flex-wrap:wrap;justify-content:center;max-width:60vw';
          document.body.appendChild(bar);
          window.addEventListener('keydown',e=>{const fn=keys[e.code];if(!fn||game.state!=='playing'||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName||''))return;e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)fn();},true);
          let last=performance.now();const loop=n=>{const dt=Math.min(0.1,(n-last)/1000);last=n;try{tick(dt,n/1000);}catch(e){console.error(e);}requestAnimationFrame(loop);};requestAnimationFrame(loop);
          window.Farm={openStore,closeStore,stall:()=>stall,target:()=>target(),bag:()=>bag,plots:()=>plots,canPlace,act:Act,tick};
        }
        return {init};
      })();
      window.addEventListener('DOMContentLoaded', () => setTimeout(Farm.init, 0));

