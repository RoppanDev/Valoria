      const CharImport = (() => {
        const KEY='valoria_import_v2';
        const PROJECT_KEY='valoria_project_char';
        const MANIFEST_URL='./content/manifest.json';
        const CHAR_DIR_URL='./content/characters/';
        const ID_RE=/^[a-z0-9_-]{1,40}$/;
        const DEFAULT_BASE=()=>({armor:{helm:'none',chest:'none',legs:'none',boots:'none',cape:'none'},studioParts:{},weapon:'wooden_sword',shield:0});
        const STYLE={helm:{knight:'iron_helm',ranger:'leather_cap',paladin:'champion_helm',rogue:'leather_cap',viking:'iron_helm',mage:'leather_cap'},
          tier:{knight:'iron',ranger:'scout',paladin:'champion',rogue:'scout',viking:'warrior',mage:'scout'}};
        const WEAPON={wooden_sword:'wooden',iron_dagger:'iron',knight_sword:'excalibur',war_axe:'heavy'};
        let data=null,BP=null,build=null,base=null,cur=null,projectChars=[],activeProjectId=null;
        /* Menyesuaikan kode VFX dari studio (lantai datar) dengan medan game saat karakter dimuat. */
        function followTerrain(node){
          if(typeof node==='string'){
            const ground='(window.__valoriaGround?window.__valoriaGround(tmpModelPos.x,tmpModelPos.z):tmpModelPos.y)';
            return node
              .replace(/if \(pos\.y < 0\.45\) pos\.y = 0\.45;(?:\s|\\+[rnt])*model\.getWorldPosition\(tmpModelPos\);/g,
                'model.getWorldPosition(tmpModelPos); if (pos.y < '+ground+' + 0.45) pos.y = '+ground+' + 0.45;')
              .replace(/\(tmpModelPos\.y > 0\.7 \? tmpModelPos\.y : 0\.0\)/g, ground)
              .replace(/if \(impactPosScratch\.y < 0\.55\) impactPosScratch\.y = 0\.55;/g,
                'model.getWorldPosition(modelPosScratch); if (impactPosScratch.y < modelPosScratch.y + 0.55) impactPosScratch.y = modelPosScratch.y + 0.55;');
          }
          if(Array.isArray(node))return node.map(followTerrain);
          if(node&&typeof node==='object')return Object.fromEntries(Object.entries(node).map(([k,v])=>[k,followTerrain(v)]));
          return node;
        }
        function compile(d){
          if(!d||d.valoria!==1||!d.core||!d.build||!d.anims)throw new Error('Ini bukan kode karakter dari studio');
          d.core=followTerrain(d.core); const bp=new Function(d.core+'\nreturn BP;')(),fn=new Function('return ('+d.build+')')();
          Object.keys(d.anims).forEach(n=>bp.compiledAnims()[n]=new Function('p','model','animTime','elapsed','state','ctx',d.anims[n]));
          if(d.studio)d.studio=followTerrain(d.studio);
          window.ValoriaBow&&window.ValoriaBow.install(bp); window.ValoriaAttack&&window.ValoriaAttack.install(bp); fn(bp,d.loadout,d.body,d.transforms); return {bp,fn};
        }
        const snapshot=p=>({armor:Object.assign({},p.armor),studioParts:Object.assign({},p.studioParts||{}),weapon:p.equippedWeaponId,shield:p.shieldPurchases});
        function loadoutFor(p){
          const l=Object.assign({},data.loadout),a=p.armor||{},b=base.armor||{};
          const cat=(BP&&BP.BLUEPRINT_CATALOG)||{};
          const catKey={weapon:'weapons',shield:'shields'};
          const has=(k,v)=>{const ck=catKey[k]||k;return !!v&&(!cat[ck]||!!cat[ck][v]);};
          const set=(slot,pairs)=>{if(a[slot]===b[slot])return;pairs.forEach(([k,v])=>{if(has(k,v))l[k]=v;});};
          const t=s=>STYLE.tier[a[s]];
          set('helm',[['head',a.helm==='none'?'none':STYLE.helm[a.helm]]]);
          if(t('chest'))set('chest',[['torso',t('chest')==='scout'?'scout_vest':t('chest')==='warrior'?'warrior_cuirass':t('chest')+'_plate'],['shoulders',t('chest')+'_pads'],['arms',t('chest')==='iron'||t('chest')==='champion'?t('chest')+'_gauntlets':t('chest')+'_bracers']]);
          if(t('legs'))set('legs',[['legs',t('legs')+(t('legs')==='scout'||t('legs')==='warrior'?'_pants':'_greaves')]]);
          if(t('boots'))set('boots',[['boots',t('boots')+(t('boots')==='scout'||t('boots')==='warrior'?'_boots':'_sabatons')]]);
          set('cape',[['cape',a.cape==='none'?'none':t('cape')&&t('cape')+'_cloak']]);
          if(p.equippedWeaponId!==base.weapon){
            const mapped=(window.__valoriaWeaponMap&&window.__valoriaWeaponMap[p.equippedWeaponId])||WEAPON[p.equippedWeaponId];
            if(has('weapon',mapped))l.weapon=mapped;
          }
          if(p.shieldPurchases!==base.shield&&l.shield==='none'&&has('shield','knight_heater'))l.shield='knight_heater';
          Object.entries(p.studioParts||{}).forEach(([k,v])=>{if(has(k,v))l[k]=v;});
          return l;
        }
        function getLoadout(p){return data?loadoutFor(p):{};}
        function getCatalog(){return data&&BP?BP.BLUEPRINT_CATALOG:null;}
        function setPart(p,slot,id){
          const cat=getCatalog();
          const daftar=cat&&(cat[slot]||cat[slot+'s']);
          if(!daftar||!daftar[id])return false;
          p.studioParts=p.studioParts||{};
          p.studioParts[slot]=id;
          try{localStorage.setItem(KEY,JSON.stringify({d:data,base}));}catch(e){}
          return true;
        }
        function getDefense(p){
          if(!data||!BP||!p)return 0;
          const lo=loadoutFor(p),cat=BP.BLUEPRINT_CATALOG;
          return ['head','torso','shoulders','arms','legs','boots'].reduce((sum,slot)=>{
            const item=cat[slot]&&cat[slot][lo[slot]];
            return sum+(item&&Number.isFinite(item.defense)?item.defense:0);
          },0);
        }
        function make(p,rig){
          const m=build(BP,loadoutFor(p),data.body,data.transforms);
          const pp=m.userData.parts,shield=pp.shieldPivot,shieldMeta=m.userData.editMeta.shield;
          if(shield&&shieldMeta){
            shieldMeta.node=shield;
            shieldMeta.basePos=shield.position.toArray();
            shieldMeta.baseRot=[shield.rotation.x,shield.rotation.y,shield.rotation.z];
            shieldMeta.baseScale=shield.scale.toArray();
          }
          const skip=new Set([pp.weaponMesh,pp.shieldMesh]);Object.values(m.userData.editMeta).forEach(x=>x&&skip.add(x.node));
          mergeStatic(m,skip);
          m.scale.multiplyScalar(rig.__h/1.75);
          return m;
        }
        function measure(rig){ if(!rig.__h){const b=new THREE.Box3().setFromObject(rig.headGroup||rig.bodyPivot);rig.__h=Number.isFinite(b.max.y)&&b.max.y>1&&b.max.y<3?b.max.y:1.75;} }
        function pose(m,anim,t,el,st){
          const p=m.userData.parts,meta=m.userData.editMeta;
          Object.values(meta).forEach(x=>{if(x&&x.mode==='additive'){x.node.position.fromArray(x.basePos);x.node.scale.fromArray(x.baseScale);}});
          p.capeLowerPivot&&(p.capeLowerPivot.rotation.x=0.04);
          BP.updateCharacterAnimation(m,anim,t,el,st);
          m.rotation.y=0; if(anim==='jump')m.position.y=0;
          const L=(data.body||{}).legLength||1;
          if(p.torso.position.y<0.89&&anim!=='idle')p.legR.position.y=p.legL.position.y=p.torso.position.y*L;
          p.torso.position.y+=(L-1)*0.89;
          const cl=p.capePivot&&p.capePivot.getObjectByName('capeCloth');
          if(cl)cl.userData.flex(el,p.capeLowerPivot.rotation.x,data.cloth||{});
          const hs=p.head.getObjectByName('hairSway');
          if(hs)hs.rotation.x=Math.sin(el*2.6)*0.045+(anim==='run'?0.45:anim==='walk'?0.15:0);
          const D=Math.PI/180;
          Object.keys(meta).forEach(id=>{const x=meta[id],f=(data.transforms||{})[id];if(!x||!f)return;const n=x.node,abs=x.mode!=='additive';
            ['x','y','z'].forEach((ax,i)=>{const sc=f.scale[i]===undefined?1:f.scale[i];
              n.position[ax]=(abs?x.basePos[i]:n.position[ax])+(f.pos[i]||0);n.rotation[ax]=(abs?x.baseRot[i]:n.rotation[ax])+(f.rot[i]||0)*D;n.scale[ax]=abs?x.baseScale[i]*sc:sc;});});
        }
        /* ---- Berenang: klip Studio bernama float / swim / swim_fast / sink dipakai bila ada ---- */
        const RENANG={float:0,swim:1.15,swim_fast:1.35,sink:-0.35};
        function gayaRenang(m,anim,t){
          const p=m.userData.parts,set=(n,x,y,z)=>{if(p[n])p[n].rotation.set(x,y,z);},s=Math.sin;
          if(anim==='sink'){
            const a=t*1.6;
            set('armR',-2.3+s(a)*0.15,0,-0.55); set('armL',-2.3-s(a)*0.15,0,0.55);
            set('forearmR',-0.35,0,0); set('forearmL',-0.35,0,0);
            set('legR',-0.3+s(a)*0.1,0,-0.1); set('legL',0.15-s(a)*0.1,0,0.1);
          }else if(anim==='float'){
            const a=t*2.6;
            set('armR',-0.35+s(a)*0.25,0,-1.15-Math.cos(a)*0.25); set('armL',-0.35+s(a)*0.25,0,1.15+Math.cos(a)*0.25);
            set('forearmR',-0.7,0,0); set('forearmL',-0.7,0,0);
            set('legR',s(t*3.4)*0.4,0,-0.08); set('legL',-s(t*3.4)*0.4,0,0.08);
          }else{
            const cepat=anim==='swim_fast',a=t*(cepat?8:4.6),k=s(t*(cepat?14:8))*(cepat?0.5:0.3);
            set('armR',-(a%(Math.PI*2)),0,-0.18); set('armL',-((a+Math.PI)%(Math.PI*2)),0,0.18);
            set('forearmR',-0.35-Math.max(0,s(a))*0.6,0,0); set('forearmL',-0.35-Math.max(0,-s(a))*0.6,0,0);
            set('legR',k,0,0); set('legL',-k,0,0);
            set('torso',0,s(a)*0.18,0);
          }
        }
        /* Kemiringan badan di air, berpusat di dada, teredam & dibatasi agar tidak snap/berbalik ekstrem. */
        function miringkan(c,m,anim,dt,sendiri){
          const air=anim in RENANG;
          if(!air&&!c.tilt)return;
          const safeDt=Math.min(0.05,Math.max(0,dt||0));
          /* Menukik saat turun, mendongak saat naik dengan batas sudut aman. */
          const pitchOffset=Math.max(-0.45,Math.min(0.55,-(c.naik||0)*0.22));
          const basePitch=air?(sendiri?m.rotation.x:RENANG[anim]):0;
          let target=0;
          if(air){
            if(anim==='sink')target=Math.max(-0.55,Math.min(0.5,basePitch+pitchOffset));
            else if(anim==='float')target=Math.max(-0.45,Math.min(0.55,basePitch+pitchOffset));
            else target=Math.max(0.25,Math.min(1.65,basePitch+pitchOffset));
          }
          const rate=air?6:8;
          c.tilt=(c.tilt||0)+(target-(c.tilt||0))*(1-Math.exp(-rate*safeDt));
          if(!air&&Math.abs(c.tilt)<0.01){c.tilt=0;m.rotation.x=0;m.position.z=0;m.position.y=0;return;}
          const dada=1.15*m.scale.y;
          const t=c.tilt;
          const lift=t>0?0.12*Math.min(1,t):0;
          if(sendiri){
            /* Klip sudah memiringkan badan sendiri: haluskan transisi & geser porosnya ke dada. */
            m.rotation.x=t;
            m.position.z-=dada*Math.sin(t);
            m.position.y+=dada*(1-Math.cos(t))+lift;
            return;
          }
          m.rotation.x=t;
          m.position.z=-dada*Math.sin(t);
          m.position.y=dada*(1-Math.cos(t))+lift;
          if(t&&m.userData.parts.head)m.userData.parts.head.rotation.x-=t*0.7;
        }
        function remove(){ if(!cur)return; cur.model.parent&&cur.model.parent.remove(cur.model); cur.rig.bodyPivot.visible=true; (cur.model.userData.onDispose||[]).forEach(f=>{try{f();}catch(e){console.warn(e);}}); BP&&BP.clearEffects(); BP&&BP.updateTrail(cur.model,false,1e9,cur.model,0); cur=null; }
        function near(game,p){
          const holder=Object.values(game).find(v=>v&&Array.isArray(v.enemies));
          return !!holder&&holder.enemies.some(e=>{if(!(e.hp>0))return false;const dx=e.x-p.position.x,dz=e.z-p.position.z,d=Math.hypot(dx,dz)||1;
            return d<=(p.equippedWeapon.range||2.4)+0.4&&(dx*Math.sin(p.facingYaw)+dz*Math.cos(p.facingYaw))/d>0.3;});
        }
        function frame(game,p,dt,moving,el){
          if(!data)return;
          const sig=JSON.stringify(snapshot(p));
          if(!cur||cur.sig!==sig){const old=cur;remove();measure(p.rig);const m=make(p,p.rig);p.rig.root.add(m);
            cur={model:m,rig:p.rig,sig,anim:'idle',t:0,el:old?old.el:0,hp:p.hp,hit:0,swing:0,combo:0,tilt:old?old.tilt:0,naik:old?old.naik:0,state:old?old.state:{}};}
          const c=cur,st=c.state,m=c.model; p.rig.bodyPivot.visible=false; if(p.rig.slashArc)p.rig.slashArc.visible=false;
          const safeDt=Number.isFinite(dt)?Math.min(0.05,Math.max(0,dt)):0;
          if(Number.isFinite(el))c.el=el; else c.el=(c.el||0)+safeDt;
          const safeEl=c.el;
          if(p.hp<c.hp&&!p.isBlocking)c.hit=0.5; c.hp=p.hp; c.hit=Math.max(0,c.hit-safeDt);
          /* Hysteresis naik-swim & proteksi pose berdiri saat di dasar air. */
          const vySwimOn=0.9,vySwimOff=0.45;
          const sedangNaik=!!(p.inWater&&p.underwater&&(c.anim==='swim'||c.anim==='swim_fast'?p.velocityY>vySwimOff:p.velocityY>vySwimOn));
          let anim;
          if(p.hp<=0)anim='death';
          else if(p.swingAnimTimer>0)anim='attack';
          else if(p.isBlocking)anim='block';
          else if(c.hit>0)anim='hit';
          else if(p.inWater){
            if(moving||sedangNaik)anim=p.isSprinting?'swim_fast':'swim';
            else if(p.sinking&&!p.isGrounded)anim='sink';
            else if(p.isGrounded)anim='idle';
            else anim='float';
          }
          else if(!p.isGrounded)anim='jump';
          else anim=moving?(p.isSprinting?'run':'walk'):'idle';
          const wasSwim=c.anim in RENANG;
          const fresh=anim!==c.anim||(anim==='attack'&&p.swingAnimTimer>c.swing);
          if(fresh){c.t=0;if(anim==='attack')c.combo++;st.slashFired=st.parryShown=st.deathDust=st.jumpTakeoff=st.jumpLand=false;c.anim=anim;}else c.t+=safeDt;
          c.swing=p.swingAnimTimer;
          const wp=BP.BLUEPRINT_CATALOG.weapons[m.userData.loadout.weapon]||{},dur=(wp.cycle||1)*1.25;
          let t=c.t,u=0;
          if(anim==='attack'){u=Math.min(0.999,1-p.swingAnimTimer/p.swingDuration);t=(c.combo%3+u)*dur;}
          else if(anim==='jump')t=p.velocityY>0?0.42:0.66;
          else if(anim==='hit')t=0.5-c.hit;
          st.scene=p.rig.root;
          st.kontak=anim==='attack'?near(game,p):anim==='block'&&(p.blockImpactTimer>0||p.parryPulseTimer>0);
          if(anim==='block'&&!st.kontak)st.parryShown=false;
          const klip=!(anim in RENANG)||((data.studio&&data.studio.clips)||[]).some(k=>k.id===anim);
          if((anim in RENANG)||(fresh&&wasSwim)){m.rotation.set(0,0,0);m.position.set(0,0,0);}
          m.userData.attackStyle=p.equippedWeapon.attackAnim||(window.ValoriaAttack&&window.ValoriaAttack.tebak(p.equippedWeapon.id));
          pose(m,klip?anim:'idle',t,safeEl,st);
          if(!klip)gayaRenang(m,anim,t);
          const rawVy=p.inWater?Math.max(-4.5,Math.min(3.5,Number.isFinite(p.velocityY)?p.velocityY:0)):0;
          const vyDead=Math.abs(rawVy)>0.35?rawVy-Math.sign(rawVy)*0.35:0;
          c.naik=(c.naik||0)+(vyDead-(c.naik||0))*(1-Math.exp(-8*safeDt));
          if(!p.inWater&&Math.abs(c.naik)<0.01)c.naik=0;
          miringkan(c,m,anim,safeDt,klip&&anim in RENANG&&/model\.rotation\.(x\s*[+-]?=|set)/.test((data.anims||{})[anim]||''));
          BP.updateTrail(m,anim==='attack'&&u>0.3&&u<0.72,safeEl,game.scene||p.scene,wp.slashColor||0xffffff);
          /* Jalankan hook per frame milik karakter dan senjata (VFX, kain, rambut). */
          const ud=m.userData;ud.animName=anim;ud.clock=(ud.clock||0)+safeDt;
          const hookFrame={time:ud.clock,dt:safeDt,anim,cloth:data.cloth||{},reset:fresh&&anim==='death'};
          (ud.onUpdate||[]).forEach(fn=>{try{fn(hookFrame);}catch(e){if(!fn.failed){fn.failed=true;console.warn('Hook karakter gagal:',e);}}});
          BP.updateEffects(dt);
        }
        function preview(){
          const pv=window.valoriaGame._pv,p=window.valoriaGame.player;if(!pv)return;
          if(pv.imp){pv.rig.root.remove(pv.imp);pv.imp=null;} pv.rig.bodyPivot.visible=!data;
          if(data){measure(pv.rig);pv.imp=make(p,pv.rig);pose(pv.imp,'idle',0,0,{});pv.rig.root.add(pv.imp);}
        }
        /** Memperbarui daftar pilihan dan indikator status karakter dari folder content/. */
        function syncProjectUI(statusText){
          const sel=document.getElementById('ci-proj-select');
          if(sel){
            sel.innerHTML='';
            if(!projectChars.length){
              const opt=document.createElement('option');
              opt.value='';
              opt.textContent='Belum ada karakter di content/';
              sel.appendChild(opt);
              sel.disabled=true;
            }else{
              sel.disabled=false;
              projectChars.forEach(id=>{
                const opt=document.createElement('option');
                opt.value=id;
                opt.textContent=id;
                if(id===activeProjectId)opt.selected=true;
                sel.appendChild(opt);
              });
            }
          }
          const info=document.getElementById('ci-proj-status');
          if(info&&typeof statusText==='string')info.textContent=statusText;
        }
        /** Mengambil daftar ID karakter yang tersedia dari content/manifest.json. */
        async function fetchManifest(){
          const res=await fetch(MANIFEST_URL,{cache:'no-store'});
          if(!res.ok)throw new Error('Manifest tidak ditemukan ('+res.status+')');
          const json=await res.json();
          const list=Array.isArray(json&&json.characters)?json.characters.filter(x=>typeof x==='string'&&ID_RE.test(x)):[];
          projectChars=list;
          return list;
        }
        /** Memuat satu karakter dari content/characters/<id>.character.json lalu menerapkannya ke permainan. */
        async function loadProjectCharacter(id,rememberSelection){
          const cleanId=String(id||'').trim().toLowerCase();
          if(!ID_RE.test(cleanId))throw new Error('Nama karakter proyek tidak valid');
          const res=await fetch(CHAR_DIR_URL+encodeURIComponent(cleanId)+'.character.json',{cache:'no-store'});
          if(!res.ok)throw new Error('Berkas karakter tidak ditemukan ('+res.status+')');
          const d=await res.json();
          const c=compile(d);
          remove();
          data=d;
          BP=c.bp;
          build=c.fn;
          if(!base)base=DEFAULT_BASE();
          activeProjectId=cleanId;
          if(rememberSelection){
            const g=window.valoriaGame,p=g&&g.player;
            if(p){p.studioParts={};if(g._saveProgress)g._saveProgress();}
            try{localStorage.setItem(PROJECT_KEY,cleanId);}catch(e){}
          }
          syncProjectUI('Aktif dari proyek: '+cleanId);
          try{preview();}catch(e){console.error(e);}
          return cleanId;
        }
        /** Melakukan sinkronisasi otomatis karakter utama dari folder content/ saat permainan dimulai. */
        async function initProjectSync(){
          try{
            const list=await fetchManifest();
            if(!list.length){
              syncProjectUI('Belum ada karakter di content/characters/. Menggunakan cadangan lokal.');
              return;
            }
            let savedId=null;
            try{savedId=localStorage.getItem(PROJECT_KEY);}catch(e){}
            const target=(savedId&&list.includes(savedId))?savedId:(list.includes('hero')?'hero':list[0]);
            await loadProjectCharacter(target,false);
          }catch(e){
            syncProjectUI('Mode lokal (content/ belum terbaca).');
            console.info('Karakter proyek tidak dimuat otomatis:',e.message||e);
          }
        }
        function apply(text){ const d=JSON.parse(text),c=compile(d),g=window.valoriaGame,p=g.player; p.studioParts={}; remove(); data=d;BP=c.bp;build=c.fn; base=snapshot(p); activeProjectId=null; syncProjectUI('Aktif dari import manual.'); try{localStorage.setItem(KEY,JSON.stringify({d,base}));if(g._saveProgress)g._saveProgress();return true;}catch(e){return false;} }
        function reset(){ remove(); data=null; activeProjectId=null; const g=window.valoriaGame,p=g&&g.player;if(p){p.studioParts={};if(g._saveProgress)g._saveProgress();} try{localStorage.removeItem(KEY);localStorage.removeItem(PROJECT_KEY);}catch(e){} syncProjectUI('Menggunakan karakter bawaan game.'); preview(); }
        function optimize(game){
          const w=game.world,skip=new Set();
          const keep=o=>{if(o&&o.isObject3D)o.traverse(c=>skip.add(c));};
          [w.castleFlags,w.animatedObjects].forEach(a=>(a||[]).forEach(keep));
          (w.smokePuffs||[]).forEach(x=>keep(x.mesh));
          (w.shopNPCs||[]).forEach(e=>Object.values(e.rig||{}).forEach(o=>{if(o&&o.isMesh)skip.add(o);}));
          const lights=[];w.scene.traverse(o=>{if(o.isPointLight)lights.push(o);});
          w.scene.updateMatrixWorld(true);
          const spots=lights.map(l=>({l,at:l.getWorldPosition(new THREE.Vector3())}));lights.forEach(l=>l.visible=false);
          const lamp=new THREE.PointLight(0xffc878,0,14,2);w.scene.add(lamp);
          setInterval(()=>{const pos=game.player.position;let best=null,d=Infinity;spots.forEach(x=>{const q=x.at.distanceToSquared(pos);if(q<d){d=q;best=x;}});
            if(!best)return;lamp.position.copy(best.at);lamp.color.copy(best.l.color);lamp.distance=best.l.distance;lamp.intensity=d<196?best.l.intensity:0;},400);
          mergeStatic(w.scene,skip);
          game.renderer=w.renderer;
          const q=document.getElementById('setting-quality'),sh=document.getElementById('setting-shadows');w.renderer.shadowMap.type=THREE.PCFShadowMap;w.renderer.shadowMap.autoUpdate=false;w.renderer.shadowMap.needsUpdate=true;
          const dasar=MOBILE?3:2;let fr=0,every=dasar;const draw=w.renderer.render.bind(w.renderer);w.renderer.render=(sc,cam)=>{if(fr++%every===0)w.renderer.shadowMap.needsUpdate=true;draw(sc,cam);};
          if(sh)sh.addEventListener('change',e=>{w.renderer.shadowMap.enabled=e.target.checked;w.scene.traverse(o=>{if(o.material)[].concat(o.material).forEach(m=>m.needsUpdate=true);});});
          const css=document.createElement('style');css.textContent='*{backdrop-filter:none!important;-webkit-backdrop-filter:none!important}#chunk-map-wrap{display:none!important}';if(MOBILE)document.head.appendChild(css);
          const hud=document.createElement('div');hud.id='ci-fps';hud.className='setting-hint';
          // Resolusi adaptif: aktif di preset Menengah. Rendah/Tinggi mengikuti pilihan pemain.
          const dpr=window.devicePixelRatio||1,maks=Math.min(dpr,MOBILE?1.25:1.5),min=Math.min(dpr,MOBILE?0.75:1);
          const turun=MOBILE?28:50,naik=MOBILE?48:57;
          let ratio=maks,n=0,last=performance.now();w.renderer.setPixelRatio(ratio);
          if(q)q.addEventListener('change',()=>{ratio=maks;});
          const tick=now=>{n++;if(now-last>=2000){const fps=n*1000/(now-last);n=0;last=now;hud.textContent=Math.round(fps)+' FPS';
              if(game.state==='playing'&&!document.hidden){every=fps<turun?dasar*2:dasar;
                if(!q||q.value==='medium'){const next=fps<turun?Math.max(min,ratio-0.1):fps>naik?Math.min(maks,ratio+0.1):ratio;if(next!==ratio){ratio=next;w.renderer.setPixelRatio(ratio);}}}}
            requestAnimationFrame(tick);};requestAnimationFrame(tick);
          let k=0;const upd=UI.updateHUD.bind(UI);UI.updateHUD=(...a)=>{if(k++%4===0)upd(...a);};
        }
        function init(){
          try{optimize(window.valoriaGame);}catch(e){console.error(e);}
          const game=window.valoriaGame,p=game.player,orig=p._animateRig.bind(p);
          p._animateRig=(dt,moving,el)=>{orig(dt,moving,el);try{frame(game,p,dt,moving,el);}catch(e){console.error(e);remove();data=null;}};
          const sync=game._syncPreview.bind(game); game._syncPreview=()=>{sync();try{preview();}catch(e){console.error(e);}};
          try{
            const sv=JSON.parse(localStorage.getItem(KEY));
            if(sv){const c=compile(sv.d);data=sv.d;BP=c.bp;build=c.fn;base=sv.base;}
            else {
              const d=DEFAULT_STUDIO_CHARACTER,c=compile(d);
              data=d;BP=c.bp;build=c.fn;
              base=DEFAULT_BASE();
              try{localStorage.setItem(KEY,JSON.stringify({d,base}));}catch(saveErr){}
            }
          }catch(e){console.warn('Karakter Studio default gagal dimuat:',e);}
          const box=document.createElement('div');
          box.innerHTML='<button id="ci-open" style="position:fixed;left:8px;top:45%;z-index:9999;padding:8px 10px;border-radius:10px;border:1px solid #c9a44a;background:#1b2233;color:#ffe4a8;font-size:12px">Karakter</button>'+
          '<div id="ci-panel" style="display:none;position:fixed;inset:12px;margin:auto;max-width:420px;height:fit-content;max-height:85vh;overflow-y:auto;z-index:10000;background:#121826;color:#eee;border:1px solid #c9a44a;border-radius:14px;padding:12px;font:13px sans-serif">'+
          '<b>Import Karakter</b>'+
          '<div style="margin:8px 0;padding:8px;border:1px solid #2b3854;border-radius:8px;background:#0d1320">'+
          '<div style="font-size:12px;margin-bottom:6px;color:#ffe4a8"><b>Karakter Proyek (content/)</b></div>'+
          '<div style="display:flex;gap:6px;flex-wrap:wrap">'+
          '<select id="ci-proj-select" style="flex:1;min-width:120px;background:#0b0f19;color:#eee;border:1px solid #475569;border-radius:6px;padding:4px 6px"><option value="">Memuat daftar...</option></select>'+
          '<button id="ci-proj-load" type="button">Muat</button> '+
          '<button id="ci-proj-refresh" type="button">Muat Ulang</button>'+
          '</div>'+
          '<div id="ci-proj-status" style="margin-top:5px;font-size:11px;color:#9fb0c9">Memeriksa content/manifest.json...</div>'+
          '</div>'+
          '<p style="margin:6px 0">Pilih file karakter_valoria.json atau tempel kodenya. Pakai kode dari studio sendiri saja.</p><input type="file" id="ci-file" accept=".json,.txt"><textarea id="ci-text" style="width:100%;box-sizing:border-box;height:110px;margin:8px 0;background:#0b0f19;color:#9fe" placeholder="Tempel kode di sini"></textarea>'+
          '<button id="ci-ok">Pasang</button> <button id="ci-reset">Karakter Asli</button> <button id="ci-close">Tutup</button><div id="ci-msg" style="margin-top:6px"></div></div>';
          document.body.appendChild(box);
          ['keydown','keyup','pointerdown','mousedown','touchstart','click'].forEach(ev=>box.addEventListener(ev,e=>e.stopPropagation()));
          const $=id=>document.getElementById(id),msg=t=>$('ci-msg').textContent=t;
          const run=text=>{try{const saved=apply(text);msg(saved?'Karakter terpasang.':'Terpasang, tapi tidak bisa disimpan.');$('ci-text').value='';}catch(e){msg('Gagal: '+e.message);}};
          $('ci-open').onclick=()=>$('ci-panel').style.display='block';
          $('ci-close').onclick=()=>$('ci-panel').style.display='none';
          $('ci-ok').onclick=()=>run($('ci-text').value);
          $('ci-file').onchange=e=>{const f=e.target.files[0];if(f){const r=new FileReader();r.onload=()=>run(r.result);r.readAsText(f);}e.target.value='';};
          $('ci-reset').onclick=()=>{reset();msg('Kembali ke karakter asli.');};
          $('ci-proj-load').onclick=async()=>{
            const id=$('ci-proj-select').value;
            if(!id){msg('Belum ada karakter di content/characters/.');return;}
            try{await loadProjectCharacter(id,true);msg('Karakter proyek "'+id+'" terpasang.');}catch(e){msg('Gagal: '+e.message);}
          };
          $('ci-proj-refresh').onclick=async()=>{
            try{
              const list=await fetchManifest();
              syncProjectUI(activeProjectId?'Aktif dari proyek: '+activeProjectId:(list.length?'Daftar diperbarui.':'Belum ada karakter di content/characters/.'));
              msg('Daftar proyek diperbarui ('+list.length+' karakter).');
            }catch(e){
              syncProjectUI('Mode lokal (content/ belum terbaca).');
              msg('Gagal memuat daftar: '+e.message);
            }
          };
          window.CharImport={apply,reset,state:()=>cur,getDefense,getLoadout,getCatalog,setPart,loadProject:(id)=>loadProjectCharacter(id,true),reloadProject:initProjectSync,getProjectList:()=>projectChars.slice()};
          const panel=document.querySelector('.settings-panel[data-panel="config"]');
          const row=(label,el)=>{const l=document.createElement('label');l.className='setting-row';const t=document.createElement('span');t.textContent=label;l.append(t,el);panel.prepend(l);};
          const chr=$('ci-open');chr.removeAttribute('style');chr.type='button';chr.className='settings-action';chr.textContent='Karakter Studio';panel.prepend(chr);
          if(MOBILE){
            const map=document.createElement('input');map.type='checkbox';map.id='ci-map';
            try{map.checked=localStorage.getItem('valoria_map_hp')!=='0';}catch(e){map.checked=true;}
            const setMap=()=>{const el=$('minimap-wrap');if(el)el.style.setProperty('display',map.checked?'':'none',map.checked?'':'important');};
            map.onchange=()=>{try{localStorage.setItem('valoria_map_hp',map.checked?'1':'0');}catch(e){}setMap();};
            row('Tampilkan map',map);setMap();
            // Tombol Tas dan Pengaturan kini terpusat di #hud-actions agar tidak ganda.
          }
          const fps=$('ci-fps');if(fps)panel.appendChild(fps);
          initProjectSync();
        }
        return {init};
      })();
      window.addEventListener('DOMContentLoaded', () => setTimeout(CharImport.init, 0));
