      const golemEffects = [];
      function spawnGolemAttackEffect(scene, x, z) {
        const ring = new THREE.Mesh(new THREE.RingGeometry(0.25, 0.55, 24),
          new THREE.MeshBasicMaterial({color:0x00e5ff,side:THREE.DoubleSide,transparent:true,opacity:0.9}));
        ring.rotation.x=-Math.PI/2; ring.position.set(x,0.05,z); scene.add(ring);
        golemEffects.push({mesh:ring,type:'ring',life:0,maxLife:0.55});
        const rg=new THREE.DodecahedronGeometry(0.14,0), rm=new THREE.MeshStandardMaterial({color:0x6f7378,roughness:0.9,flatShading:true});
        const gg=new THREE.OctahedronGeometry(0.09,0), gm=new THREE.MeshBasicMaterial({color:0x62f5ff});
        for(let i=0;i<16;i++){const glow=i%3===0,p=new THREE.Mesh(glow?gg:rg,glow?gm:rm);
          const a=Math.PI*2*i/16+(Math.random()-0.5)*0.4,v=2.2+Math.random()*2.5;p.position.set(x,0.25,z);scene.add(p);
          golemEffects.push({mesh:p,type:'particle',vx:Math.cos(a)*v,vy:3+Math.random()*3,vz:Math.sin(a)*v,
            rotSpeed:(Math.random()-0.5)*10,life:0,maxLife:0.7+Math.random()*0.35});}
      }
      function spawnGolemHitEffect(scene,x,y,z){
        const geo=new THREE.TetrahedronGeometry(0.12,0),mat=new THREE.MeshBasicMaterial({color:0xff6b6b});
        for(let i=0;i<10;i++){const p=new THREE.Mesh(geo,mat);p.position.set(x+(Math.random()-0.5)*0.8,y+1.8+Math.random()*0.8,z+0.8);scene.add(p);
          golemEffects.push({mesh:p,type:'particle',vx:(Math.random()-0.5)*4,vy:1.5+Math.random()*2.5,vz:1.5+Math.random()*2.5,
            rotSpeed:(Math.random()-0.5)*12,life:0,maxLife:0.45+Math.random()*0.2});}
      }
      function updateGolemEffects(scene,dt){
        for(let i=golemEffects.length-1;i>=0;i--){const e=golemEffects[i];e.life+=dt;const t=e.life/e.maxLife;
          if(e.type==='ring'){const z=1+t*6.5;e.mesh.scale.set(z,z,1);e.mesh.material.opacity=1-t;}
          else{e.vy-=12*dt;e.mesh.position.x+=e.vx*dt;e.mesh.position.y+=e.vy*dt;e.mesh.position.z+=e.vz*dt;
            e.mesh.rotation.x+=e.rotSpeed*dt;e.mesh.rotation.y+=e.rotSpeed*dt;const z=Math.max(0.01,1-t);e.mesh.scale.setScalar(z);
            if(e.mesh.position.y<0.08){e.mesh.position.y=0.08;e.vy*=-0.35;}}
          if(e.life>=e.maxLife){scene.remove(e.mesh);golemEffects.splice(i,1);}}
      }
      function updateGolemAnimation(model,name,time,elapsed,state){
        const p=model.userData.parts;if(!p)return;
        p.stoneMat.emissive.setHex(0);p.energyMat.emissiveIntensity=1.6+Math.sin(elapsed*4)*0.35;
        model.rotation.x=0;model.position.y=0;p.torso.position.y=1.95;p.torso.rotation.set(0,0,0);
        p.head.position.y=2.75;p.head.rotation.set(0,0,0);p.armL.position.y=2.38;p.armR.position.y=2.38;
        p.armL.rotation.set(0,0,0);p.armR.rotation.set(0,0,0);p.legL.rotation.set(0,0,0);p.legR.rotation.set(0,0,0);
        if(name==='idle'){const b=Math.sin(elapsed*2.2);p.torso.position.y=1.95+b*0.05;p.head.position.y=2.75+b*0.06;
          p.armL.position.y=2.38+b*0.04;p.armR.position.y=2.38+b*0.04;p.armL.rotation.z=-0.05+b*0.03;p.armR.rotation.z=0.05-b*0.03;}
        else if(name==='walk'){const t=elapsed*5.2,b=Math.sin(t);model.position.y=Math.abs(b)*0.14;p.torso.rotation.z=b*0.08;p.torso.rotation.x=0.08;
          p.legL.rotation.x=b*0.55;p.legR.rotation.x=-b*0.55;p.armL.rotation.x=-b*0.6;p.armR.rotation.x=b*0.6;}
        else if(name==='attack'){const c=time%1.35;if(c<0.08&&state)state.attackImpactTriggered=false;
          if(c<0.55){const t=c/0.55;p.armL.rotation.x=-2.3*t;p.armR.rotation.x=-2.3*t;p.torso.rotation.x=-0.25*t;p.head.rotation.x=-0.2*t;}
          else if(c<0.75){const t=(c-0.55)/0.2;p.armL.rotation.x=-2.3+3*t;p.armR.rotation.x=-2.3+3*t;p.torso.rotation.x=-0.25+0.65*t;
            if(t>0.75&&state&&!state.attackImpactTriggered){state.attackImpactTriggered=true;spawnGolemAttackEffect(model.userData.scene,model.parent.position.x,model.parent.position.z+1.35);}}
          else{const t=(c-0.75)/0.6;p.armL.rotation.x=0.7*(1-t);p.armR.rotation.x=0.7*(1-t);p.torso.rotation.x=0.4*(1-t);}}
        else if(name==='hit'&&time<0.4){const f=Math.sin(time*40)>0;p.stoneMat.emissive.setHex(f?0xff3b3b:0x440000);
          const r=Math.sin(time/0.4*Math.PI);p.torso.rotation.x=-0.35*r;p.head.rotation.x=-0.45*r;p.armL.rotation.z=-0.35*r;p.armR.rotation.z=0.35*r;}
        else if(name==='death'){const t=Math.min(1,time/0.9),e=t*t;model.rotation.x=-1.45*e;model.position.y=0.35*e;
          p.energyMat.emissiveIntensity=1.6*(1-e);p.armL.rotation.z=-0.6*e;p.armR.rotation.z=0.6*e;}
      }

