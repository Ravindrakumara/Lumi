/* The 3D world behind the level test: one mountain, a trail with four stops,
 * a sky that follows the clock, and the boy or girl who walks for the learner.
 *
 * Plain JavaScript on purpose: it is a self-contained drawing with no app state.
 * LevelScene.tsx is the only file that talks to it; see world.d.ts for its API.
 * Walkers: Microsoft Rocketbox, MIT licence (public/level-test/LICENSE.txt). */
import * as THREE from "three";
import { FBXLoader } from "three/examples/jsm/loaders/FBXLoader.js";

const FILES="/level-test/";

export function createWorld(box,{level=()=>0}={}){
  const V=(x,y,z)=>new THREE.Vector3(x,y,z),ending=new AbortController(),on=(target,type,fn)=>target.addEventListener(type,fn,{signal:ending.signal});
  const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:"high-performance"}); // throws without WebGL; the caller carries on without a scene
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.25));renderer.shadowMap.enabled=true;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  renderer.outputEncoding=THREE.sRGBEncoding;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=.86;
  box.append(renderer.domElement);
  const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(50,2,.2,2500);
  scene.fog=new THREE.FogExp2(0xcfe3f2,.0022);
  const lin=h=>new THREE.Color(h).convertSRGBToLinear();

  // ---- noise from a fixed table: same landscape every visit
  const T=new Float32Array(65536);{let r=12345;for(let i=0;i<65536;i++){r=(r*1103515245+12345)&0x7fffffff;T[i]=r/0x7fffffff}}
  const rnd=i=>T[(i*7919+13)&65535],at2=(i,j)=>T[((i&255)<<8)|(j&255)];
  const noise=(x,z)=>{const i=Math.floor(x),j=Math.floor(z),f=x-i,g=z-j,u=f*f*(3-2*f),v=g*g*(3-2*g);
    return (at2(i,j)*(1-u)+at2(i+1,j)*u)*(1-v)+(at2(i,j+1)*(1-u)+at2(i+1,j+1)*u)*v};
  const fbm=(x,z,o)=>{let s=0,a=.5;for(let k=0;k<o;k++){s+=a*noise(x,z);x=x*2.03+17.1;z=z*2.03+9.7;a*=.5}return s/(1-a*2+1e-9)*(1-a*2+1e-9)+a};
  const ridged=(x,z,o)=>{let s=0,a=.5,w=1;for(let k=0;k<o;k++){let n=1-Math.abs(noise(x,z)*2-1);n*=n*w;w=Math.min(1,n*1.8);s+=a*n;x=x*2.07+5.3;z=z*2.07+3.1;a*=.5}return s};
  const sm=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};

  // ---- the land: 1 unit = 1 metre. A pyramid peak with sharp arêtes above a meadow
  const MX=6,MZ=-270,H=104,FACES=[[.35,118],[1.9,108],[3.35,126],[4.95,112]].map(([a,r])=>[Math.cos(a)/r,Math.sin(a)/r]);
  const trail=z=>3.2*Math.sin(z*.05)+1.6*Math.sin(z*.021+1)-1.35;
  const heightAt=(x,z)=>{
    let px=x-MX,pz=z-MZ;const far=Math.hypot(px,pz),w=Math.min(1,far/45)*22;
    px+=(fbm(x*.021,z*.021,3)-.5)*w*1.6;pz+=(fbm(x*.021+40,z*.021+7,3)-.5)*w*1.6;
    let d=-1;for(const [a,b] of FACES)d=Math.max(d,px*a+pz*b);
    const m=1-d,off=Math.abs(x-trail(z)),tr=1-sm(.7,2.6,off);
    let h=(fbm(x*.012,z*.012,2)-.5)*9+(fbm(x*.055,z*.055,2)-.5)*2.4*(1-tr*.6)+(noise(x*.6,z*.6)-.5)*.24*(1-tr)-tr*.1;
    if(m>0){const k=sm(0,.32,m),top=sm(0,9,far);
      h=h*(1-k)+H*Math.pow(m,1.24)+((ridged(x*.026,z*.026,5)-.42)*34*(1-m*.62)+(ridged(x*.11+9,z*.11,3)-.4)*5)*k*top;
      h=h*top+(H-3)*(1-top)}
    return h};

  // ---- one small tiling picture of noise gives every surface its fine grain
  const N=512,hv=new Float32Array(N*N),tile=new Uint8Array(N*N*4);
  {const wrap=(x,z,p,s)=>{const i=Math.floor(x),j=Math.floor(z),f=x-i,g=z-j,u=f*f*(3-2*f),v=g*g*(3-2*g),q=(a,b)=>at2(((a%p)+p)%p+s,((b%p)+p)%p+s*3);
      return (q(i,j)*(1-u)+q(i+1,j)*u)*(1-v)+(q(i,j+1)*(1-u)+q(i+1,j+1)*u)*v};
    const cr=new Float32Array(N*N);
    for(let j=0;j<N;j++)for(let i=0;i<N;i++){let s=0,a=.5,p=8,c=0,b=.5;
      for(let k=0;k<6;k++){const n=wrap(i/N*p,j/N*p,p,k*11);s+=a*n;c+=b*(1-Math.abs(n*2-1));a*=.56;b*=.5;p*=2}
      hv[j*N+i]=s*.86;cr[j*N+i]=c}
    for(let j=0;j<N;j++)for(let i=0;i<N;i++){const o=(j*N+i)*4,g=(a,b)=>hv[((b+N)%N)*N+(a+N)%N]*.6+cr[((b+N)%N)*N+(a+N)%N]*.4;
      tile[o]=Math.min(255,hv[j*N+i]*255);tile[o+1]=Math.min(255,cr[j*N+i]*255);
      tile[o+2]=Math.max(0,Math.min(255,128+(g(i+1,j)-g(i-1,j))*900));tile[o+3]=Math.max(0,Math.min(255,128+(g(i,j+1)-g(i,j-1))*900))}}
  const grain=new THREE.DataTexture(tile,N,N,THREE.RGBAFormat);grain.wrapS=grain.wrapT=THREE.RepeatWrapping;
  grain.magFilter=THREE.LinearFilter;grain.minFilter=THREE.LinearMipmapLinearFilter;grain.generateMipmaps=true;grain.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());grain.needsUpdate=true;

  const U={tN:{value:grain},uP:{value:V(0,0,0)},uT:{value:0}};
  const surface=kind=>{const m=new THREE.MeshStandardMaterial({roughness:.96});m.customProgramCacheKey=()=>"s"+kind;
    m.onBeforeCompile=s=>{Object.assign(s.uniforms,U);
      s.vertexShader="varying vec3 vW;varying vec3 vN;\n"+(kind<2?"attribute float ao;varying float vA;\n":"")+s.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
        vec4 w4=vec4(transformed,1.);vec3 n3=objectNormal;
        #ifdef USE_INSTANCING
        w4=instanceMatrix*w4;n3=mat3(instanceMatrix)*n3;
        #endif
        vW=(modelMatrix*w4).xyz;vN=normalize(n3);${kind<2?"vA=ao;":""}`);
      s.fragmentShader=`uniform sampler2D tN;uniform vec3 uP;varying vec3 vW;varying vec3 vN;${kind<2?"varying float vA;":""}
        vec3 gB;vec3 gw;
        ${kind===0?`vec4 tri(float s){vec4 b=texture2D(tN,vW.xz*s);gB+=vec3(b.z-.5,0.,b.w-.5);return b;}`:`vec4 tri(float s){vec4 a=texture2D(tN,vW.zy*s),b=texture2D(tN,vW.xz*s),c=texture2D(tN,vW.xy*s);
          gB+=vec3(0.,a.w-.5,a.z-.5)*gw.x+vec3(b.z-.5,0.,b.w-.5)*gw.y+vec3(c.z-.5,c.w-.5,0.)*gw.z;return a*gw.x+b*gw.y+c*gw.z;}`}
        float trailX(float z){return 3.2*sin(z*.05)+1.6*sin(z*.021+1.)-1.35;}
        `+s.fragmentShader.replace("#include <color_fragment>",`
        float away=distance(vW.xz,uP.xz);
        ${kind===0?"if(away>=34.&&abs(vW.x-6.)<150.&&abs(vW.z+270.)<150.)discard;":kind===1?"if(away<33.)discard;":""}
        vec3 n=normalize(vN);gw=pow(abs(n),vec3(4.));gw/=gw.x+gw.y+gw.z;gB=vec3(0.);
        vec4 big=tri(.0043),mid=tri(.021);vec3 g1=gB;gB=vec3(0.);
        vec4 fine=tri(.13),tiny=${kind===1?"fine":"tri(.95)"};vec3 g2=gB;
        float near=exp(-away*.035);
        float bands=texture2D(tN,vec2(vW.y*.021+big.r*.35,vW.x*.0016+vW.z*.0013)).r;
        vec3 rock=mix(vec3(.055,.05,.048),vec3(.27,.24,.205),smoothstep(.25,.75,mid.r*.55+fine.r*.45));
        rock=mix(rock,vec3(.30,.205,.135),smoothstep(.48,.68,bands)*.55);
        rock*=.55+.75*smoothstep(.25,.7,mid.g)*mix(1.,.6+.7*fine.g,.7);
        rock*=mix(1.,.72+.55*tiny.r,near);
        ${kind===2?"vec3 col=mix(rock,vec3(.09,.12,.035),smoothstep(.55,.95,n.y+mid.r*.3-.15)*.45);float moss=0.;":`
        vec3 grass=mix(vec3(.040,.082,.014),vec3(.125,.165,.032),smoothstep(.3,.7,mid.r));
        grass=mix(grass,vec3(.235,.185,.062),smoothstep(.5,.72,big.r*.6+fine.r*.4)*.6);
        grass*=.55+.8*fine.r;grass*=mix(1.,.6+.75*tiny.g,near);
        float up=n.y+(mid.r-.5)*.34+(fine.r-.5)*.16;
        float green=smoothstep(.70,.84,up)*(1.-smoothstep(26.,50.,vW.y+(mid.r-.5)*26.));
        vec3 scree=mix(vec3(.17,.15,.13),vec3(.34,.31,.275),fine.g);
        vec3 col=mix(rock,scree,smoothstep(.62,.74,up)*(1.-green)*.8);
        col=mix(col,grass,green);
        float snow=smoothstep(.0,.16,(vW.y-54.)*.012+(n.y-.62)*1.25+(mid.r-.5)*.75+(fine.r-.5)*.3);
        col=mix(col,vec3(.60,.65,.72)*(.62+.42*mid.r+.3*fine.r)*mix(1.,.8+.35*tiny.r,near),snow*step(30.,vW.y));
        float off=abs(vW.x-trailX(vW.z)+(fine.r-.5)*.5);
        float dirt=(1.-smoothstep(.42,.95,off))*step(-168.,vW.z);
        vec3 soil=mix(vec3(.10,.066,.038),vec3(.25,.185,.12),fine.r*.6+tiny.r*.4);
        soil=mix(soil,vec3(.40,.36,.31),smoothstep(.55,.85,tiny.g)*.25);
        col=mix(col,soil,dirt);
        col*=mix(.42,1.12,clamp(vA,0.,1.));`}
        diffuseColor.rgb=col;
        vec3 bump=-(g1*1.5+g2*mix(.35,1.5,near));`).replace("#include <normal_fragment_maps>","#include <normal_fragment_maps>\n normal=normalize(normal+(viewMatrix*vec4(bump,0.)).xyz);")};
    return m};
  const land=(xs,zs,kind)=>{const nx=xs.length,nz=zs.length,p=new Float32Array(nx*nz*3),ao=new Float32Array(nx*nz),ix=[];
    for(let j=0;j<nz;j++)for(let i=0;i<nx;i++)p.set([xs[i],heightAt(xs[i],zs[j]),zs[j]],(j*nx+i)*3);
    const hh=(i,j)=>p[(Math.min(nz-1,Math.max(0,j))*nx+Math.min(nx-1,Math.max(0,i)))*3+1];
    for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const h=hh(i,j);let s=0;for(const r of [2,6])s+=(h-(hh(i-r,j)+hh(i+r,j)+hh(i,j-r)+hh(i,j+r))/4)/r;
      ao[j*nx+i]=kind?.62+s*.32:.85;if(i<nx-1&&j<nz-1){const a=j*nx+i;ix.push(a,a+nx,a+1,a+1,a+nx,a+nx+1)}}
    const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.BufferAttribute(p,3));g.setAttribute("ao",new THREE.BufferAttribute(ao,1));g.setIndex(ix);g.computeVertexNormals();
    const m=new THREE.Mesh(g,surface(kind));m.receiveShadow=true;m.frustumCulled=false;return m};
  const line=(a,b,n)=>Array.from({length:n},(_,i)=>a+(b-a)*i/(n-1));
  scene.add(land(line(MX-150,MX+150,250),line(MZ-150,MZ+150,250),1));

  // ---- things that grow and lie around the walker, planted again at each stop
  const near=new THREE.Group();scene.add(near);
  const blade=(()=>{const g=new THREE.BufferGeometry(),p=[],c=[],ix=[];
    [[0,.5],[.35,.42],[.7,.26],[1,0]].forEach(([y,w])=>{const z=y*y*.32;p.push(-w,y,z,w,y,z);c.push(y,y,y,y,y,y)});
    for(let i=0;i<3;i++)ix.push(i*2,i*2+1,i*2+2,i*2+1,i*2+3,i*2+2);
    g.setAttribute("position",new THREE.Float32BufferAttribute(p,3));g.setAttribute("normal",new THREE.Float32BufferAttribute(p.map((_,i)=>i%3===1?1:0),3));g.setAttribute("tip",new THREE.Float32BufferAttribute(c.filter((_,i)=>i%3===0),1));g.setIndex(ix);return g})();
  const farBlade=(()=>{const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute([-.6,0,0,.6,0,0,0,1,.3],3));
    g.setAttribute("normal",new THREE.Float32BufferAttribute([0,1,0,0,1,0,0,1,0],3));g.setAttribute("tip",new THREE.Float32BufferAttribute([0,0,1],1));g.setIndex([0,1,2]);return g})();
  const sway=(m,key,extra="")=>{m.customProgramCacheKey=()=>key;m.onBeforeCompile=s=>{Object.assign(s.uniforms,U);
    s.vertexShader="uniform float uT;attribute float tip;varying float vTip;\n"+s.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
      vTip=tip;vec3 at=vec3(instanceMatrix[3]);float gust=sin(uT*1.4+at.x*.35+at.z*.22)+.5*sin(uT*3.1+at.x*1.3);
      transformed.z+=gust*.16*tip*tip;`);
    s.fragmentShader="varying float vTip;\n"+s.fragmentShader.replace("#include <color_fragment>","#include <color_fragment>\n"+extra)};return m};
  const grassMat=sway(new THREE.MeshLambertMaterial({color:0xffffff,side:THREE.DoubleSide}),"grass","diffuseColor.rgb*=.35+1.0*vTip;");
  const flower=(()=>{const p=[],t=[],n=[],ix=[];const add=(a,b,c)=>{const o=p.length/3;[a,b,c].forEach(v=>{p.push(...v);n.push(0,1,0);t.push(1)});ix.push(o,o+1,o+2)};
    for(let k=0;k<6;k++){const a=k*Math.PI/3,r=.5,q=(d,e,y)=>[Math.cos(a+d)*e,1+y,Math.sin(a+d)*e];add([0,1,0],q(-.36,r*.72,.1),q(0,r,.16));add([0,1,0],q(0,r,.16),q(.36,r*.72,.1))}
    const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(p,3));g.setAttribute("normal",new THREE.Float32BufferAttribute(n,3));g.setAttribute("tip",new THREE.Float32BufferAttribute(t,1));g.setIndex(ix);return g})();
  const flowerMat=sway(new THREE.MeshLambertMaterial({color:0xffffff,side:THREE.DoubleSide}),"flower");
  const stone=k=>{const g=new THREE.SphereGeometry(1,20,13),p=g.attributes.position;
    for(let i=0;i<p.count;i++){const v=V().fromBufferAttribute(p,i).normalize(),q=(a,b)=>noise(a*1.7+k*9+20,b*1.7+k*5+20);
      let r=.62+.55*q(v.x+v.y,v.z-v.y)+.16*noise(v.x*5+30+k,v.y*5+v.z*4+30);r=Math.min(r,.98-.18*Math.abs(v.x*.6+v.y*.7));p.setXYZ(i,v.x*r*1.25,v.y*r*.72,v.z*r)}
    g.computeVertexNormals();return g};
  const stones=[0,1,2].map(stone),stoneMat=surface(2);
  const plant=(geo,mat,items,shadow)=>{const m=new THREE.InstancedMesh(geo,mat,Math.max(1,items.length)),o=new THREE.Object3D(),c=new THREE.Color();m.count=items.length;
    items.forEach((q,i)=>{o.position.set(q.x,q.y,q.z);o.rotation.set(q.rx||0,q.r,0);o.scale.set(q.w,q.h,q.w2||q.w);o.updateMatrix();m.setMatrixAt(i,o.matrix);if(q.c)m.setColorAt(i,c.copy(q.c))});
    m.frustumCulled=false;m.receiveShadow=true;m.castShadow=!!shadow;near.add(m);return m};
  const PATCH=9,view=new THREE.Frustum(),viewM=new THREE.Matrix4();let patches=[];
  const plantPatches=(items,c)=>{const cells=new Map();
    for(const q of items){const i=Math.floor((q.x-c.x)/PATCH+.5),j=Math.floor((q.z-c.z)/PATCH+.5),k=i+","+j;if(!cells.has(k))cells.set(k,{i,j,list:[]});cells.get(k).list.push(q)}
    cells.forEach(({i,j,list})=>{const m=plant(Math.hypot(i,j)>1.1?farBlade:blade,grassMat,list);m.receiveShadow=Math.hypot(i,j)<=1.1;
      patches.push({m,ball:new THREE.Sphere(V(c.x+i*PATCH,list[0].y,c.z+j*PATCH),PATCH)})})};
  const wood=lin(0x6b4a2c);
  const sign=(text,x,z,turn)=>{const g=new THREE.Group(),c=document.createElement("canvas");c.width=512;c.height=160;const k=c.getContext("2d");
    k.fillStyle="#8a623c";k.fillRect(0,0,512,160);for(let i=0;i<170;i++){k.strokeStyle=`rgba(${i%2?"50,30,12":"190,145,95"},${.08+rnd(i)*.16})`;k.lineWidth=1+rnd(i+9)*2;const y=rnd(i+300)*160;k.beginPath();k.moveTo(0,y);k.bezierCurveTo(170,y+rnd(i+40)*14-7,340,y+rnd(i+80)*14-7,512,y+rnd(i+60)*8);k.stroke()}
    k.fillStyle="#2a1808";k.font="800 96px 'Baloo 2',sans-serif";k.textAlign="center";k.textBaseline="middle";k.fillText(text,257,92);k.fillStyle="#fff3da";k.fillText(text,255,88);
    const map=new THREE.CanvasTexture(c);map.encoding=THREE.sRGBEncoding;const side=new THREE.MeshStandardMaterial({color:wood,roughness:1});
    const post=new THREE.Mesh(new THREE.CylinderGeometry(.055,.07,1.7,10),side),board=new THREE.Mesh(new THREE.BoxGeometry(1.15,.36,.05),[side,side,side,side,new THREE.MeshStandardMaterial({map,roughness:.9}),side]);
    post.position.y=.7;board.position.set(0,1.32,.07);g.add(post,board);g.traverse(o=>o.castShadow=true);g.position.set(x,heightAt(x,z),z);g.rotation.y=turn;near.add(g)};
  const STOPS=[[0,"Talk"],[-62,"Read"],[-112,"Type"],[MZ,"Level"]];
  const spot=i=>i===3?V(MX,0,MZ+1):V(trail(STOPS[i][0]),0,STOPS[i][0]);
  const green=[lin(0x5f8a2c),lin(0x7da23a),lin(0x4b7526),lin(0xa9a050)],petals=[lin(0xffffff),lin(0xffd23f),lin(0x8a5be0),lin(0x6a3fc8),lin(0xf4f0ff)];
  let ground=null,solid=[];
  function settle(i){
    if(ground){scene.remove(ground);ground.geometry.dispose();ground.material.dispose()}
    while(near.children.length){const o=near.children.pop();o.traverse&&o.traverse(m=>{if(m.isInstancedMesh)m.dispose()})}
    const c=spot(i),grid=Array.from({length:241},(_,k)=>{const u=k/120-1,a=Math.abs(u);return Math.sign(u)*(a*26+a**5*1100)});
    ground=land(grid.map(v=>v+c.x),grid.map(v=>v+c.z),0);scene.add(ground);U.uP.value.copy(c);
    solid=[];const lush=[1,1,.75,0][i],g=[],f=[],r=[[],[],[]];
    for(let k=0;k<52000*lush;k++){const a=rnd(k)*6.283,d=Math.sqrt(rnd(k*3+40000))*26*(.3+.7*rnd(k*5+9000)),x=c.x+Math.cos(a)*d,z=c.z+Math.sin(a)*d,off=Math.abs(x-trail(z));
      if(off<.75+rnd(k+5)*.5)continue;const thick=fbm(x*.35,z*.35,2);if(rnd(k+77)>thick*1.7)continue;
      const tall=(.09+rnd(k+123)*.17)*(.6+thick);g.push({x,y:heightAt(x,z)-.02,z,r:rnd(k+3)*6.283,rx:(rnd(k+31)-.5)*.5,w:.018+rnd(k+8)*.014,w2:tall,h:tall,c:green[Math.floor(rnd(k+55)*3.35)]})}
    for(let k=0;k<1300*lush;k++){const n=k%53,a=rnd(n+700)*6.283+(rnd(k+61)-.5)*.35,d=2+rnd(n+800)*13+(rnd(k+62)-.5)*2.4,x=c.x+Math.cos(a)*d,z=c.z+Math.sin(a)*d;
      if(Math.abs(x-trail(z))<1.1)continue;const w=.075+rnd(k+4)*.05;f.push({x,y:heightAt(x,z)+.12+rnd(k+6)*.12,z,r:rnd(k)*6,rx:.25,w,h:w*1.2,c:petals[n%5]})}
    for(let k=0;k<(i===3?60:130);k++){const a=rnd(k+500)*6.283,d=(i===3?2.6:1.6)+rnd(k+600)**1.4*(i===3?4:32),x=c.x+Math.cos(a)*d,z=c.z+Math.sin(a)*d,w=(.08+rnd(k+650)**8)*(i===3?.7:1);
      if(i<3&&Math.abs(x-trail(z))<.5+w||(z>c.z+2&&d<13&&w>.14))continue;if(w>.22)solid.push([x,z,w*1.05+.22]);r[k%3].push({x,y:heightAt(x,z)+w*.12,z,r:rnd(k+2)*6,w,h:w*(.8+rnd(k+1)*.5)})}
    patches=[];if(g.length)plantPatches(g,c);if(f.length)plant(flower,flowerMat,f);r.forEach((q,k)=>plant(stones[k],stoneMat,q,true));
    if(i<3){const z=c.z-2.2;sign(STOPS[i][1],trail(z)+1.75,z,-.25);solid.push([trail(z)+1.75,z,.4])}
    else{const pole=new THREE.Mesh(new THREE.CylinderGeometry(.03,.04,3,10),new THREE.MeshStandardMaterial({color:lin(0x9a9a9a),metalness:.5,roughness:.5}));
      const x=c.x+1.3,z=c.z-1.2,y=heightAt(x,z);pole.position.set(x,y+1.4,z);pole.castShadow=true;near.add(pole);
      const cloth=new THREE.Mesh(new THREE.PlaneGeometry(1.25,.75,26,8),new THREE.MeshStandardMaterial({color:lin(0xd9432f),side:THREE.DoubleSide,roughness:.8}));cloth.position.set(x+.64,y+2.5,z);cloth.castShadow=true;cloth.name="cloth";cloth.material.vertexColors=true;cloth.geometry.setAttribute("color",new THREE.BufferAttribute(new Float32Array(27*9*3).fill(1),3));near.add(cloth)}
    near.updateMatrixWorld(true)}

  // ---- sky: sun or moon, drifting clouds and stars; follows the clock, then moves on with each step
  const SKY=[ // top, horizon, light, light strength, sky strength, stars, height, direction from the path
    [0x4f86cc,0xffd9b4,0xffc48c,2.4,.55,0,17,58],[0x1250a4,0xa9cdea,0xfff0d8,2.5,.62,0,44,72],[0x3f78bd,0xffe2b6,0xffcd88,2.5,.52,0,24,-66],
    [0x3b4a8c,0xff9a5a,0xff8c48,2.4,.5,.08,8,-30],[0x040a1e,0x22335c,0xa9c0ff,.75,.34,1,15,16]].map(a=>({top:lin(a[0]),hor:lin(a[1]),sun:lin(a[2]),p:a[3],amb:a[4],st:a[5],el:a[6]/57.3,az:a[7]/57.3}));
  const hour=new Date().getHours(),first=hour>=5&&hour<10?0:hour>=10&&hour<15?1:hour>=15&&hour<17?2:hour>=17&&hour<19?3:4;
  const sky0=SKY[first],mood={top:sky0.top.clone(),hor:sky0.hor.clone(),sun:sky0.sun.clone(),p:sky0.p,amb:sky0.amb,st:sky0.st,el:sky0.el,az:sky0.az},toSun=V(0,1,0);
  const domeU={tN:U.tN,uT:U.uT,top:{value:mood.top},hor:{value:mood.hor},sunC:{value:mood.sun},dir:{value:toSun},st:{value:0},cov:{value:0}};
  const dome=new THREE.Mesh(new THREE.SphereGeometry(2000,48,32),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms:domeU,
    vertexShader:"varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader:`uniform sampler2D tN;uniform float uT,st,cov;uniform vec3 top,hor,sunC,dir;varying vec3 vD;
      float hash(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
      void main(){vec3 d=normalize(vD);float y=max(d.y,0.),s=max(dot(d,dir),0.);
        vec3 c=mix(hor,top,pow(smoothstep(-.02,.6,y),.6));
        c+=sunC*(pow(s,7.)*.22+pow(s,60.)*.35)*(1.-st*.75);
        c=mix(c,vec3(1.)*mix(sunC*9.,vec3(1.5,1.55,1.62)*(.35+1.15*smoothstep(.2,.75,texture2D(tN,d.xy*3.1+.37).r)),st),smoothstep(mix(.99965,.99945,st),mix(.9998,.9996,st),s));
        vec2 q=d.xz/(y+.13);vec2 w=vec2(uT*.0045,uT*.0018);
        float n=texture2D(tN,q*.055+w).r*.6+texture2D(tN,q*.16+w*1.7).r*.28+texture2D(tN,q*.47+w*2.3).r*.12;
        float lit=texture2D(tN,(q+dir.xz*.55)*.055+w).r;
        float k=smoothstep(mix(.47,.40,st),mix(.66,.56,st),n)*smoothstep(.02,.16,y);
        vec3 cc=mix(mix(hor,top,.35)*.75,mix(vec3(1.),sunC,.45)*1.15,clamp(.55+(n-lit)*3.2,0.,1.))*mix(1.,.16,st);
        c=mix(c,cc,k*.9);
        // moonlight: a wide halo that fades as cloud slides over, and a silver edge on that cloud
        c+=st*sunC*(pow(s,350.)*.55+pow(s,45.)*.16)*(1.-cov*.8);
        c+=st*k*vec3(.55,.62,.8)*pow(s,160.)*.5;
        vec3 g=floor(d*210.);float h=hash(g);vec3 f=fract(d*210.)-.5;
        c+=st*step(.9905,h)*smoothstep(.42,.05,length(f))*(.4+.6*sin(uT*2.4+h*900.))*(1.-k)*smoothstep(.0,.12,y)*(.5+2.2*fract(h*7919.));
        // the brighter stars: a sharp heart, a soft glow, each breathing in its own time
        vec3 g2=floor(d*46.);float h2=hash(g2+7.);vec3 sd=normalize(g2+.5);float r2=length(d-sd)*46.;
        float tw=.35+.65*pow(.5+.5*sin(uT*(.9+2.2*fract(h2*571.))+h2*700.),1.5);
        vec3 tint=mix(vec3(.72,.83,1.),vec3(1.,.88,.7),fract(h2*331.));
        c+=st*step(.945,h2)*tint*tw*(1.9*exp(-r2*r2*260.)+.5*exp(-r2*r2*34.))*smoothstep(.48,.3,r2)*(1.-k)*smoothstep(.03,.14,y)*(1.-smoothstep(.985,.999,s));
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <encodings_fragment>
      }`}));dome.frustumCulled=false;dome.renderOrder=-1;scene.add(dome);
  // how much cloud is in front of the moon or sun right now (same sum the sky picture uses)
  const texel=(u,v)=>{u=(u-Math.floor(u))*N-.5;v=(v-Math.floor(v))*N-.5;const i=Math.floor(u),j=Math.floor(v),f=u-i,g=v-j,q=(a,b)=>tile[(((b+N)%N)*N+(a+N)%N)*4]/255;
    return (q(i,j)*(1-f)+q(i+1,j)*f)*(1-g)+(q(i,j+1)*(1-f)+q(i+1,j+1)*f)*g};
  const cloudAt=(d,t)=>{const y=Math.max(d.y,0),x=d.x/(y+.13),z=d.z/(y+.13),a=t*.0045,b=t*.0018;
    return sm(.47-.07*mood.st,.66-.1*mood.st,texel(x*.055+a,z*.055+b)*.6+texel(x*.16+a*1.7,z*.16+b*1.7)*.28+texel(x*.47+a*2.3,z*.47+b*2.3)*.12)};
  // night: bats and one owl. Day: small birds
  const wing=pts=>{const g=new THREE.ShapeGeometry(new THREE.Shape(pts.map(p=>new THREE.Vector2(...p))));g.rotateX(Math.PI/2);return g};
  const batWing=wing([[0,.13],[.34,.3],[.62,.24],[1,-.04],[.78,-.02],[.66,-.24],[.5,-.08],[.34,-.3],[.2,-.12],[0,-.2]]),
    birdWing=wing([[0,.12],[.36,.2],[.72,.1],[1.05,-.1],[.7,-.08],[.34,-.12],[0,-.14]]);
  const flock=[];for(let i=0;i<13;i++){const bat=i<7,owl=i===7,g=new THREE.Group(),m=new THREE.MeshLambertMaterial({color:lin(bat?0x1c1720:owl?0x4a4038:0x2b2a2c),side:THREE.DoubleSide,fog:false});
    const body=new THREE.Mesh(new THREE.SphereGeometry(1,12,8),m);body.scale.set(owl?.15:.09,owl?.14:.08,owl?.34:.22);g.add(body);
    if(bat)[-1,1].forEach(k=>{const e=new THREE.Mesh(new THREE.ConeGeometry(.035,.12,6),m);e.position.set(k*.05,.1,.17);g.add(e)});
    else{const t=new THREE.Mesh(new THREE.ConeGeometry(.12,.3,3),m);t.rotation.x=Math.PI/2;t.scale.y=1;t.position.z=-.38;g.add(t)}
    const wings=[1,-1].map(k=>{const p=new THREE.Group();p.add(new THREE.Mesh(bat?batWing:birdWing,m));p.scale.x=k;g.add(p);return p});
    g.scale.setScalar(bat?.42+rnd(i+5)*.2:owl?.95:.5);scene.add(g);flock.push({g,wings,bat,owl,night:i<8,s:rnd(i+91)*50})}
  const fly=(t,c,a)=>flock.forEach((f,i)=>{f.g.visible=f.night?mood.st>.4:mood.st<.4;if(!f.g.visible)return;
    const q=u=>{const v=u*(f.bat?.55:f.owl?.16:.24)+f.s,wide=f.owl?17:9+i%4*3;
      const x=Math.sin(v)*wide+(f.bat?Math.sin(v*3.7+i)*1.6:0),z=17+i%3*5+Math.cos(v*.8+i)*7,y=5.2+i%4*1.1+Math.sin(v*1.7)*1.3+(f.bat?Math.sin(v*5.3)*.7:0);
      return V(c.x+Math.cos(a)*x+Math.sin(a)*z,c.y+y,c.z+Math.sin(a)*x-Math.cos(a)*z)};
    const p=q(t),n=q(t+.08);f.g.position.copy(p);f.g.rotation.set(0,Math.atan2(n.x-p.x,n.z-p.z),0);
    const beat=f.bat?Math.sin(t*19+i*2)*.75+.15:Math.sin(t*(f.owl?5:9)+i)*.55*sm(-.3,.4,Math.sin(t*.7+i*2))+.12;
    f.wings[0].rotation.z=beat;f.wings[1].rotation.z=-beat});
  const hemi=new THREE.HemisphereLight(0xffffff,0x3a3a22,1);scene.add(hemi);
  const sun=new THREE.DirectionalLight(0xffffff,2);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.bias=-.0008;sun.shadow.normalBias=.03;
  Object.assign(sun.shadow.camera,{left:-13,right:13,top:13,bottom:-13,near:1,far:90});scene.add(sun,sun.target);
  // a sea of cloud below the summit
  const puff=document.createElement("canvas");puff.width=puff.height=128;{const g=puff.getContext("2d"),r=g.createRadialGradient(64,64,2,64,64,64);r.addColorStop(0,"rgba(255,255,255,.9)");r.addColorStop(.5,"rgba(255,255,255,.4)");r.addColorStop(1,"rgba(255,255,255,0)");g.fillStyle=r;g.fillRect(0,0,128,128)}
  const soft=new THREE.CanvasTexture(puff),sea=new THREE.Group(),seaMat=new THREE.SpriteMaterial({map:soft,transparent:true,opacity:.7,depthWrite:false,fog:false});
  for(let i=0;i<230;i++){const sp=new THREE.Sprite(seaMat),a=rnd(i+20)*6.283,d=75+rnd(i+21)*520,w=70+rnd(i+22)*110+d*.12;sp.position.set(MX+Math.cos(a)*d,34+rnd(i+23)*16,MZ+Math.sin(a)*d);sp.scale.set(w,w*.3,1);sea.add(sp)}
  sea.visible=false;scene.add(sea);

  // ---- the walker: a real human model with a recorded walk
  const hiker=new THREE.Group();scene.add(hiker);
  const people={boy:{x:-.48},girl:{x:.48}};let chosen=null,ready=0,whenReady=null;
  const loaded=()=>{if(++ready===2){if(whenReady)whenReady()}};
  const tex=n=>{const t=new THREE.TextureLoader().load(FILES+n);t.encoding=THREE.sRGBEncoding;t.anisotropy=8;return t},skins=pre=>({body:tex(pre+"body.jpg"),head:tex(pre+"head.jpg"),hair:tex(pre+"hair.png")});
  const fail=()=>loaded(); // the test still works without a walker
  const bring=(who,model,walkFile,skin,tall)=>new FBXLoader().load(FILES+model,man=>{if(ending.signal.aborted)return;const me=people[who];let mixer,standAt=0;
    man.traverse(o=>{if(!o.isMesh)return;o.castShadow=o.receiveShadow=true;o.frustumCulled=false;
      const dress=m=>{const n=(m.name||"").toLowerCase(),hair=n.includes("opacity");
        return new THREE.MeshStandardMaterial({map:hair?skin.hair:n.includes("head")?skin.head:skin.body,skinning:!!o.isSkinnedMesh,roughness:.82,transparent:hair,alphaTest:hair?.35:0,side:hair?THREE.DoubleSide:THREE.FrontSide})};
      o.material=Array.isArray(o.material)?o.material.map(dress):dress(o.material)});
    new FBXLoader().load(FILES+walkFile,walk=>{if(ending.signal.aborted)return;
      const clip=walk.animations[0],root=clip.tracks.find(t=>t.name.endsWith(".position"));
      clip.tracks=clip.tracks.filter(t=>!t.name.endsWith(".position")||t===root);
      if(root){const v=root.values,n=v.length/3,drift=[0,1,2].map(k=>v[(n-1)*3+k]-v[k]);for(let i=1;i<n;i++)for(let k=0;k<3;k++)v[i*3+k]-=drift[k]*i/(n-1)}
      mixer=new THREE.AnimationMixer(man);mixer.clipAction(clip).play();
      const rig=new THREE.Group();rig.add(man);
      const bone=re=>{let f=null;man.traverse(o=>{if(!f&&o.isBone&&re.test(o.name))f=o});return f},where=b=>{rig.updateMatrixWorld(true);return b.getWorldPosition(V())};
      const head=bone(/head$/i),lf=bone(/L[_ ]?Foot$/i),rf=bone(/R[_ ]?Foot$/i),toe=bone(/L[_ ]?Toe0?$/i);
      if(head&&lf&&rf&&toe){let best=1e9;for(let t=0;t<clip.duration;t+=clip.duration/40){mixer.setTime(t);const d=where(lf).distanceTo(where(rf));if(d<best){best=d;standAt=t}}
        mixer.setTime(standAt);const mid=()=>where(lf).add(where(rf)).multiplyScalar(.5);
        rig.quaternion.setFromUnitVectors(where(head).sub(mid()).normalize(),V(0,1,0));const f=where(toe).sub(where(lf));
        rig.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(V(0,1,0),-Math.atan2(f.x,f.z)));
        rig.scale.setScalar(tall/where(head).distanceTo(mid()));const m=mid();rig.position.set(-m.x,-where(toe).y+.035,-m.z)}
      const parts={jaw:bone(/MJaw$/i),head,arm:bone(/R[_ ]?UpperArm$/i),fore:bone(/R[_ ]?Forearm$/i),armL:bone(/L[_ ]?UpperArm$/i),foreL:bone(/L[_ ]?Forearm$/i),spine:bone(/Spine1$/i),smileL:bone(/LMouthCorner$/i),smileR:bone(/RMouthCorner$/i)};
      for(const h of "RL"){const limb=n=>bone(new RegExp("\\b"+h+"[_ ]?"+n+"$|_"+h+"[_ ]?"+n+"$","i"));for(const n of ["Clavicle","Hand","Thigh","Calf","Foot"])parts[h+n]=limb(n);
        for(let a=1;a<5;a++)for(const b of ["","1","2"])parts[h+a+b]=limb("Finger"+a+b)}
      const spotIn=new THREE.Group();spotIn.add(rig);hiker.add(spotIn);Object.assign(me,{mixer,standAt,parts,group:spotIn});loaded()},undefined,fail)},undefined,fail);
  bring("boy","boy.fbx","boy-walk.fbx",skins("boy-"),1.56);bring("girl","girl.fbx","girl-walk.fbx",skins("girl-"),1.46);

  // ---- talking: jaw, small nods and a hand that moves, laid over the standing pose
  const saved=new Map(),qa=new THREE.Quaternion(),qb=new THREE.Quaternion();let talking=false,talk=0,close=0,voice=0;
  const twist=(b,axis,angle)=>{if(!b)return;b.parent.getWorldQuaternion(qa);qb.setFromAxisAngle(axis,angle);
    b.quaternion.premultiply(qa.clone().invert().multiply(qb).multiply(qa));b.updateMatrixWorld(true)};
  const keep=b=>{if(b&&!saved.has(b))saved.set(b,{q:b.quaternion.clone(),p:b.position.clone()})};
  const unpose=()=>{saved.forEach((was,b)=>{b.quaternion.copy(was.q);b.position.copy(was.p)});saved.clear()};
  // ---- feelings: every level is a happy moment, and a higher one is a bigger moment
  const joy={t:0,len:0,p:0},happy=()=>joy.t<joy.len?sm(0,.45,joy.t)*(1-sm(joy.len-.8,joy.len,joy.t)):0;
  const lift=(b,by)=>{if(!b)return;const at=b.getWorldPosition(V());at.y+=by;b.position.copy(b.parent.worldToLocal(at));b.updateMatrixWorld(true)};
  const celebrate=e=>{const parts=chosen&&people[chosen].parts;if(e<.01||!parts||!parts.arm)return;for(const k in parts)keep(parts[k]);
    hiker.updateMatrixWorld(true);const t=joy.t,p=joy.p,y=hiker.rotation.y,side=V(Math.cos(y),0,-Math.sin(y)),front=V(Math.sin(y),0,Math.cos(y)),beat=Math.sin(t*8.4);
    // an arm the way a body lifts it: shoulder blade first, then out, then forward and up; the elbow is a hinge, so it only folds one way
    const raise=(h,{wide,flex,bend,roll=0,rock=0,fist=0})=>{const arm=h==="R"?parts.arm:parts.armL,fore=h==="R"?parts.fore:parts.foreL,at=b=>b.getWorldPosition(V());if(!arm||!fore)return;
      const s=Math.sign(at(arm).sub(hiker.position).dot(side))||1;twist(parts[h+"Clavicle"],front,s*.13*flex*e);
      const was=arm.getWorldQuaternion(new THREE.Quaternion()).invert();twist(arm,front,s*wide*e);twist(arm,side,-flex*e);twist(arm,at(fore).sub(at(arm)).normalize(),s*roll*e);
      const hinge=side.clone().applyQuaternion(arm.getWorldQuaternion(new THREE.Quaternion()).multiply(was));twist(fore,hinge,-bend*e);twist(fore,front,s*rock*e);
      if(fist&&parts[h+"1"]&&parts[h+"4"]){const across=at(parts[h+"4"]).sub(at(parts[h+"1"])).normalize();for(let a=1;a<5;a++){twist(parts[h+a],across,s*1.25*fist*e);twist(parts[h+a+"1"],across,s*1.5*fist*e);twist(parts[h+a+"2"],across,s*.9*fist*e)}}};
    const hop=still?0:Math.abs(Math.sin(t*4.2));
    if(p<.4)raise("R",{wide:.18,flex:.7+.15*hop,bend:1.95-.25*hop,fist:1}); // a small, proud fist
    else if(p<.5)raise("R",{wide:.6,flex:1.25,bend:1.65,roll:.35,rock:.3*beat}); // a big wave
    else{const high=1.75+.5*p+.2*hop,bend=1.25-.45*p-.25*hop;raise("R",{wide:.55,flex:high,bend,roll:.2,fist:1});raise("L",{wide:.5,flex:high-.12,bend:bend+.1,roll:.2,fist:1});
      const air=hop*p*e;for(const h of "RL"){const k=h==="R"?1:.7;twist(parts[h+"Thigh"],side,-.34*air*k);twist(parts[h+"Calf"],side,.75*air*k);twist(parts[h+"Foot"],side,.4*air)}} // both fists up, knees bend in the jump
    twist(parts.spine,side,-.07*p*e);twist(parts.head,side,(-.14*p+.05*beat)*e);
    lift(parts.smileL,.007*e);lift(parts.smileR,.007*e);twist(parts.jaw,side,(.05+.1*p)*e)};
  // ---- a shower of flowers and loose petals over the walker, and they stay on the ground around them
  const bloom=petals=>{const at=[],col=[],ix=[],N=5; // each petal is a small cupped patch, dark at its foot and light at its lip
    petals.forEach(({turn,lean,h,w,foot,from=[.42,.42,.42],to=[1,1,1]})=>{const base=at.length/3,c=Math.cos(turn),n=Math.sin(turn);
      for(let a=0;a<=N;a++)for(let b=0;b<=N;b++){const v=a/N,u=b/N*2-1,side=u*w*Math.pow(Math.sin(Math.PI*(.14+.68*v)),.7),curl=Math.pow(v,4)*h*.35;
        const out=foot+v*h*Math.sin(lean)+curl-side*side*(9-5*lean),up=v*h*Math.cos(lean)-curl*.5-Math.abs(u)*v*h*.12;
        at.push(out*c-side*n,up,out*n+side*c);for(let q=0;q<3;q++)col.push(from[q]+(to[q]-from[q])*v);
        if(a<N&&b<N){const q=base+a*(N+1)+b;ix.push(q,q+1,q+N+1,q+1,q+N+2,q+N+1)}}});
    const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(at,3));g.setAttribute("color",new THREE.Float32BufferAttribute(col,3));g.setIndex(ix);g.computeVertexNormals();return g};
  const rose=bloom(Array.from({length:15},(_,k)=>{const t=k/14;return{turn:k*2.4,lean:.05+1.2*t*t,h:.062+.012*t,w:.026+.026*t,foot:.004+.016*t}})),petal=bloom([{turn:0,lean:1.25,h:.075,w:.04,foot:-.035}]);
  const tone=hex=>lin(hex).toArray(),ring=(n,of)=>Array.from({length:n},(_,k)=>({turn:k/n*6.283,foot:.004,...of,lean:of.lean+(k%2)*.07,from:tone(of.from),to:tone(of.to)}));
  const heart=ring(8,{lean:.75,h:.017,w:.009,from:0xc98a00,to:0xffd23f}),red=[0xd0142c,0xb30d24,0xe8436a,0xf58fa8,0xfff0e6].map(lin),plain=[0xffffff,0xf3ece6].map(lin);
  const temple=bloom(ring(5,{lean:1.1,h:.078,w:.04,from:0xffb400,to:0xfffaf0})), // araliya: white with a yellow heart
    daisy=bloom([...ring(14,{lean:1.36,h:.066,w:.013,from:0xf0ead8,to:0xffffff}),...heart]),
    violet=bloom([...ring(5,{lean:1.2,h:.066,w:.038,from:0x3a1470,to:0xa884ff}),...heart]),
    hibiscus=bloom([...ring(5,{lean:1.05,h:.09,w:.05,from:0x8a0f3c,to:0xff7a59}),...heart]),
    marigold=bloom(Array.from({length:26},(_,k)=>{const t=k/25;return{turn:k*2.4,lean:.05+1.4*t,h:.034+.012*t,w:.013+.006*t,foot:.003+.012*t,from:tone(0xd95f00),to:tone(0xffb81f)}}));
  const LOOSE=150,bit=new THREE.Object3D();let PIECES=0;
  const shower=[[rose,24,red],[temple,15,plain],[daisy,13,plain],[violet,13,plain],[hibiscus,13,plain],[marigold,13,plain],[petal,LOOSE,[...red,lin(0xffc93c),lin(0xb79bff),lin(0xff8a5c)]]].map(([shape,many,shades])=>{const from=PIECES;PIECES+=many;
    const m=new THREE.InstancedMesh(shape,new THREE.MeshStandardMaterial({color:0xffffff,vertexColors:true,side:THREE.DoubleSide,roughness:.7}),many);
    for(let i=0;i<many;i++)m.setColorAt(i,shades[i%shades.length]);m.visible=false;m.frustumCulled=false;scene.add(m);return{m,many,from,big:shape!==petal}});
  let party=1e9,pieces=0;
  const rain=dt=>{if(!pieces||party>15)return;party+=dt;
    shower.forEach(({m,many,from,big})=>{m.visible=true;m.count=Math.round(many*pieces/PIECES);
      for(let n=0;n<m.count;n++){const i=n+from,t=party-rnd(i+70)*5,a=rnd(i+90)*6.283,fall=big?1.25+rnd(i+99)*.35:.7+rnd(i+99)*.35;
        const y=pos.y+3.4+rnd(i+80)*.9-Math.max(0,t)*fall,sway=big?.03:.16,body=.3*(1-sm(1.45,1.8,y-pos.y)); // near the walker they slide off the head and shoulders
        const r=Math.max(body,Math.pow(rnd(i+95),.8)*1.5),x=pos.x+Math.cos(a)*r+Math.sin(t*2.2+i)*sway,z=pos.z+Math.sin(a)*r+Math.cos(t*1.8+i)*sway;
        const rest=(y0,x0,z0)=>{bit.position.set(x0,y0+(big?.035:.012),z0);bit.rotation.set((rnd(i+31)-.5)*(big?1.1:.5),i,(rnd(i+33)-.5)*(big?1.1:.5))};
        const land=(3.4+rnd(i+80)*.9)/fall,lx=pos.x+Math.cos(a)*Math.max(.3,r)+Math.sin(land*2.2+i)*sway,lz=pos.z+Math.sin(a)*Math.max(.3,r)+Math.cos(land*1.8+i)*sway,ground=heightAt(lx,lz);
        if(y<=ground+.03||t>land+1)rest(ground,lx,lz);else{bit.position.set(x,y,z);bit.rotation.set(Math.sin(t*1.7+i)*(big?.7:1.2),t*(big?.8:1.6)+i,Math.cos(t*1.3+i)*(big?.7:1.2))}
        bit.scale.setScalar(t>0?(big?.85:.9)*(.85+.4*rnd(i+60)):0);bit.updateMatrix();m.setMatrixAt(n,bit.matrix)}
      m.instanceMatrix.needsUpdate=true})};
  const speak=t=>{const parts=chosen&&people[chosen].parts;const much=talk*voice;if(much<.01||!parts||!parts.jaw)return;for(const k in parts)keep(parts[k]);
    hiker.updateMatrixWorld(true);const y=hiker.rotation.y,side=V(Math.cos(y),0,-Math.sin(y)),up=V(0,1,0);
    const word=Math.max(0,Math.sin(t*2.3)*.5+.75),open=Math.abs(Math.sin(t*8.5)*.7+Math.sin(t*13.7)*.3)*word;
    twist(parts.jaw,side,.24*open*much);
    twist(parts.head,side,(.05*Math.sin(t*2.9)+.02*Math.sin(t*6.1))*much);twist(parts.head,up,.08*Math.sin(t*1.3)*much);
    twist(parts.arm,side,-.3*much);twist(parts.fore,side,(-1.0+.22*Math.sin(t*3.1))*much);twist(parts.fore,up,.16*Math.sin(t*2.2)*much)};

  // ---- walking on: a few metres, cloud drifts across, and the mountain is nearer
  const still=matchMedia("(prefers-reduced-motion: reduce)").matches,veil=document.createElement("div");
  veil.className="lt-veil";veil.innerHTML='<span class="glow-name"><i>L</i><i>u</i><i>m</i><i>i</i></span>';box.append(veil); // the name shows at the deepest point of every fade
  const LEG=5.5,PACE=1.5,PITCH=[5.5,8.5,14.5,-4];
  let arrived=null,place=0,leg=null,time=0,last=performance.now(),orbit=0,tilt=0,grab=null,pitch=PITCH[0],speed=1,yaw=0;
  const pos=V(0,0,0),put=(i,back)=>{const c=spot(i);if(i<3){c.z+=back;c.x=trail(c.z)}else c.z+=back*.25;pos.set(c.x,heightAt(c.x,c.z),c.z)};
  const ahead=()=>place===3?0:Math.atan2(MX-pos.x,-(MZ-pos.z));
  settle(0);put(0,0);yaw=ahead();
  on(box,"pointerdown",e=>grab=[e.clientX,e.clientY]);
  on(window,"pointermove",e=>{if(grab){orbit-=(e.clientX-grab[0])*.008;tilt=Math.max(-.12,Math.min(.55,tilt+(e.clientY-grab[1])*.004));grab=[e.clientX,e.clientY]}});
  ["pointerup","pointercancel"].forEach(n=>on(window,n,()=>grab=null));
  // arrow keys or W A S D walk the learner's character around, like a game
  const held={},KEYS={ArrowUp:"up",ArrowDown:"down",ArrowLeft:"left",ArrowRight:"right",w:"up",s:"down",a:"left",d:"right"},which=e=>KEYS[e.key]||KEYS[(e.key||"").toLowerCase()];
  const typing=t=>t&&t.closest&&t.closest("textarea,input,select,[contenteditable]");
  on(window,"keydown",e=>{const k=which(e);if(!k||typing(e.target)||e.ctrlKey||e.metaKey||e.altKey)return;e.preventDefault();held[k]=true});
  on(window,"keyup",e=>{const k=which(e);if(k)held[k]=false});
  on(window,"blur",()=>{for(const k in held)held[k]=false});
  let heading=null;
  const STRIDE=2.3,roam=dt=>{
    const f=(held.up?1:0)-(held.down?1:0),r=(held.right?1:0)-(held.left?1:0);if(!f&&!r)return false;
    const a=yaw+orbit,n=Math.hypot(f,r),dx=(Math.sin(a)*f+Math.cos(a)*r)/n,dz=(-Math.cos(a)*f+Math.sin(a)*r)/n;
    heading=Math.atan2(dx,dz);
    let x=pos.x+dx*STRIDE*dt*speed,z=pos.z+dz*STRIDE*dt*speed;
    for(const [sx,sz,w] of solid){const ox=x-sx,oz=z-sz,d=Math.hypot(ox,oz);if(d<w&&d>.001){x=sx+ox/d*w;z=sz+oz/d*w}}
    const c=spot(place),ox=x-c.x,oz=z-c.z,d=Math.hypot(ox,oz),max=place===3?2.4:20;if(d>max){x=c.x+ox/d*max;z=c.z+oz/d*max}
    pos.set(x,heightAt(x,z),z);return true};
  function size(){const w=box.clientWidth||1,h=box.clientHeight||1,wide=w/h>1;renderer.setSize(w,h);cam.aspect=w/h;cam.fov=w<h?62:50;cam.setViewOffset(w,h,wide?w*.21:0,h*.19,w,h);cam.updateProjectionMatrix()}
  const watch=new ResizeObserver(size);watch.observe(box);size();
  const arrive=i=>{place=i;heading=null;settle(i);sea.visible=i===3;yaw=ahead();pitch=PITCH[i]};
  // a slower computer gets a softer picture instead of a jerky one
  let sharp=Math.min(devicePixelRatio,1.25),slow=0,seen=0,raf=0,calmFrames=0;
  const ease=ms=>{if(ms>250||++seen<30)return;slow+=(ms-slow)*.05;if(slow>44&&sharp>.75){sharp=Math.max(.75,sharp*.8);renderer.setPixelRatio(sharp);size();slow=0;seen=0}};
  function frame(now){
    if(ending.signal.aborted)return;raf=requestAnimationFrame(frame);
    if(now-last<30)return;ease(now-last); // a steady 30 pictures a second
    const dt=Math.max(0,Math.min((now-last)/1000,.25));last=now;time+=dt;U.uT.value=time;
    let walking=false,roaming=false;
    if(!leg&&chosen)walking=roaming=roam(dt);
    if(leg){leg.t+=dt*speed;const half=LEG/PACE;walking=true;
      if(leg.t<half){heading=null;if(place<3){const z=pos.z-PACE*dt*speed,x=pos.x+(trail(z)-pos.x)*Math.min(1,dt*1.2);pos.set(x,heightAt(x,z),z)}veil.style.opacity=sm(half-1.5,half-.15,leg.t)}
      else{if(place!==leg.to)arrive(leg.to);const left=Math.max(0,LEG-(leg.t-half)*PACE);put(place,left);veil.style.opacity=1-sm(half+1.1,half+2.7,leg.t);if(!left){leg=null;walking=false;const f=arrived;arrived=null;if(f)setTimeout(f)}}
      orbit*=1-Math.min(1,dt*2);tilt*=1-Math.min(1,dt*2)}
    joy.t+=dt;const glad=walking?0:happy();rain(dt);
    hiker.position.copy(pos);if(!still&&joy.p>.55)hiker.position.y+=Math.abs(Math.sin(joy.t*4.2))*.26*(joy.p-.35)*glad;
    const dir=place===3?0:Math.atan2(trail(pos.z-1)-pos.x,1);
    const face=!chosen||glad>.05?-(yaw+orbit)+(chosen?.12:0):talking&&!walking?-(yaw+orbit)+.25:heading!==null?heading:walking?Math.PI-dir:Math.PI-yaw+2.45;
    hiker.rotation.y+=Math.atan2(Math.sin(face-hiker.rotation.y),Math.cos(face-hiker.rotation.y))*Math.min(1,dt*(roaming?10:walking?7:3));
    talk+=((talking&&!walking?1:0)-talk)*Math.min(1,dt*7);close+=((talking&&!walking?1:glad>.05?.8:chosen?0:.85)-close)*(still?1:Math.min(1,dt*2.2));
    {const loud=talking&&level()>.1?1:0;voice+=(loud-voice)*Math.min(1,dt*(loud?12:2.2))}
    unpose();for(const k in people){const p=people[k];if(!p.mixer)continue;p.group.visible=!chosen||chosen===k;p.group.position.x+=((chosen?0:p.x)-p.group.position.x)*(still?1:Math.min(1,dt*3));
      if(walking&&p.group.visible)p.mixer.update(dt*speed*(roaming?1.6:1.08));else p.mixer.setTime(p.standAt)}
    const want=SKY[(first+place)%5],k=still?1:Math.min(1,dt*1.3);
    mood.top.lerp(want.top,k);mood.hor.lerp(want.hor,k);mood.sun.lerp(want.sun,k);["p","amb","st","el","az"].forEach(n=>mood[n]+=(want[n]-mood[n])*k);
    toSun.set(Math.sin(mood.az)*Math.cos(mood.el),Math.sin(mood.el),-Math.cos(mood.az)*Math.cos(mood.el));domeU.st.value=mood.st;
    const cov=cloudAt(toSun,time);mood.cov=cov;domeU.cov.value=cov;sun.color.copy(mood.sun);sun.intensity=mood.p*(1-cov*(.35+.4*mood.st));fly(time,pos,yaw);sun.position.copy(pos).addScaledVector(toSun,45);sun.target.position.copy(pos);
    hemi.intensity=mood.amb*(1-cov*.22*mood.st);hemi.color.copy(mood.top).lerp(mood.hor,.55).multiplyScalar(1.15);
    scene.fog.color.copy(mood.hor).lerp(mood.top,.22);seaMat.color.copy(mood.hor).lerp(new THREE.Color(1,1,1),.4).multiplyScalar(1-mood.st*.45);
    veil.classList.toggle("on",veil.style.opacity>0);
    // the summit flag: waves run from the pole to the free end, stronger in a gust, and the folds catch the light
    const cloth=near.getObjectByName("cloth");if(cloth&&!still){const p=cloth.geometry.attributes.position,tint=cloth.geometry.attributes.color,gust=.75+.25*Math.sin(time*.9)+.2*Math.sin(time*2.3+1);
      for(let i=0;i<p.count;i++){const col=i%27,row=Math.floor(i/27),u=col/26,v=row/8,a=u*7.5-time*8+v*1.1,free=Math.pow(u,.8);
        p.setXYZ(i,-.625+1.25*u*(.93-.05*gust)+.03*free*Math.cos(a),.375-.75*v+.075*free*gust*Math.sin(a*.8+.6)-.16*u*u*(1.15-gust),.2*free*gust*Math.sin(a)+.05*free*Math.sin(a*2.1+v*3));const fold=1+.5*free*gust*Math.cos(a);tint.setXYZ(i,fold,fold,fold)}
      p.needsUpdate=tint.needsUpdate=true;cloth.geometry.computeVertexNormals()}
    celebrate(glad);if(glad<.01)speak(time);const a=yaw+orbit,dist=(cam.aspect<1?8.5:7.2)*(1-.5*close),e=.17+tilt,cx=pos.x-Math.sin(a)*dist*Math.cos(e),cz=pos.z+Math.cos(a)*dist*Math.cos(e);
    const cy=Math.max(pos.y+1.05+Math.sin(e)*dist,heightAt(cx,cz)+.5);
    cam.position.set(cx,cy,cz);
    const turnAway=.5-.5*Math.cos(orbit),up=(pitch*(1-turnAway)-6*turnAway)/57.3-tilt;
    cam.lookAt(cx+Math.sin(a)*Math.cos(up)*10,cy+Math.sin(up)*10,cz-Math.cos(a)*Math.cos(up)*10);
    dome.position.copy(cam.position);
    cam.updateMatrixWorld();view.setFromProjectionMatrix(viewM.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));for(const p of patches)p.m.visible=view.intersectsSphere(p.ball);
    // shadows are redrawn while somebody moves, and only now and then otherwise
    if(walking||talk>.02||!chosen||++calmFrames%12===0)renderer.shadowMap.needsUpdate=true;
    renderer.render(scene,cam);
  }
  raf=requestAnimationFrame(frame);
  return{
    pick(w){chosen=w},
    onReady(f){if(ready>=2)f();else whenReady=f},
    /** Walk to a stop; `arrived` runs when the walker is really there. */
    goTo(i,done){
      if(i===place&&!leg){done();return}
      arrived=done;
      if(leg)leg.to=i;else if(still){arrived=null;arrive(i);put(i,0);done()}else leg={to:i,t:0}},
    talk(v){talking=v},
    cheer(level,big){const p={A1:.35,A2:.45,B1:.6,B2:.75,C1:.9,C2:1}[level]||.45;Object.assign(joy,{t:0,len:big?6:3,p});if(big&&!still){party=0;pieces=Math.round(PIECES*p)}},
    hold(k,v){held[k]=v},
    dispose(){ending.abort();cancelAnimationFrame(raf);watch.disconnect();whenReady=arrived=null;
      scene.traverse(o=>{if(o.geometry)o.geometry.dispose();[].concat(o.material||[]).forEach(m=>{if(m.map)m.map.dispose();m.dispose()})});
      grain.dispose();renderer.dispose();renderer.forceContextLoss();box.replaceChildren()}};
}
