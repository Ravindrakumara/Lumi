/* The 3D world behind the learner's home: one long road up the mountain, with a
 * stop and a study place for every CEFR level, and the learner's own walker.
 *
 * Plain JavaScript on purpose: it is a self-contained drawing with no app state.
 * RoadScene.tsx is the only file that talks to it; see road.d.ts for its API.
 * On a slow computer the land is a still picture while nothing moves.
 * Walkers: Microsoft Rocketbox, MIT licence (public/level-test/LICENSE.txt). */
import * as THREE from "three";
import { addBirds } from "./birds";
import { addGown } from "./gown";
import { FBXLoader } from "three/examples/jsm/loaders/FBXLoader.js";


const FILES="/level-test/";

export function createWorld(box,{level=()=>0}={}){
  const V=(x,y,z)=>new THREE.Vector3(x,y,z),ending=new AbortController(),on=(target,type,fn)=>target.addEventListener(type,fn,{signal:ending.signal});
  const renderer=new THREE.WebGLRenderer({antialias:true,alpha:true,powerPreference:"high-performance"}); // throws without WebGL; the caller carries on without a scene
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.25));renderer.shadowMap.enabled=true;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  renderer.outputEncoding=THREE.sRGBEncoding;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=.86;
  const flat=document.createElement("canvas"),flatPen=flat.getContext("2d");flat.style.cssText="position:absolute;inset:0;width:100%;height:100%";renderer.domElement.style.position="relative";box.append(flat,renderer.domElement);renderer.setClearColor(0,0);
  const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(50,2,.2,2500);
  scene.fog=new THREE.FogExp2(0xcfe3f2,.0012);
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
  const STOPX=[0,8,-9,10,-6,0],GAP=84,LAST=5,MX=0,MZ=-GAP*LAST,TOP=103,LAKE=[-66,-146];
  const trail=z=>{let v=z>0?3*Math.sin(z*.05):0;for(let k=1;k<6;k++)v+=(STOPX[k]-v)*sm(0,1,(-z-(k-1)*GAP)/GAP);return v};
  const heightAt=(x,z)=>{
    const a=Math.abs(x-trail(z)),t=-z/(GAP*LAST),far=Math.hypot(x-MX,z-MZ),u=Math.max(0,Math.min(1,t)),off=sm(1.8,14,a);
    let h=96*(.35*u+.65*u*u)-Math.max(0,t-1)*380;
    h+=((fbm(x*.012,z*.012,2)-.5)*13+(fbm(x*.055,z*.055,2)-.5)*2.6)*off+(noise(x*.6,z*.6)-.5)*.2*off-(1-off)*.08;
    const high=sm(.62,.98,t),crag=ridged(x*.017+3,z*.017,5);
    h+=sm(34,130,a)*(crag*78-4)*(1-high)*sm(-120,60,-z);
    h+=(ridged(x*.05,z*.05,4)-.35)*20*sm(5,26,a)*sm(.5,.85,t)-high*Math.max(0,a-5)*.8;
    const l=Math.hypot(x-LAKE[0],z-LAKE[1]);h+=(11-h)*(1-sm(24,44,l));
    const top=sm(1.5,34,far);return h*top+TOP*(1-top)};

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
        float trailX(float z){float v=z>0.?3.*sin(z*.05):0.;v+=(8.-v)*smoothstep(0.,1.,(-z-0.)/84.);v+=(-9.-v)*smoothstep(0.,1.,(-z-84.)/84.);v+=(10.-v)*smoothstep(0.,1.,(-z-168.)/84.);v+=(-6.-v)*smoothstep(0.,1.,(-z-252.)/84.);v+=(0.-v)*smoothstep(0.,1.,(-z-336.)/84.);return v;}
        `+s.fragmentShader.replace("#include <color_fragment>",`
        float away=distance(vW.xz,uP.xz);
        ${kind===0?"if(away>=34.&&abs(vW.x)<228.&&vW.z>-578.&&vW.z<98.)discard;":kind===1?"if(away<33.)discard;":""}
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
        float snow=smoothstep(48.,60.,vW.y+(mid.r-.5)*26.+(fine.r-.5)*9.)*smoothstep(.52,.74,n.y+(fine.r-.5)*.2);
        col=mix(col,vec3(.60,.65,.72)*(.62+.42*mid.r+.3*fine.r)*mix(1.,.8+.35*tiny.r,near),snow);
        float off=abs(vW.x-trailX(vW.z)+(fine.r-.5)*.5);
        float dirt=(1.-smoothstep(1.0,1.75,off))*step(-414.,vW.z);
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
  scene.add(land(line(-230,230,210),line(-580,100,310),1));

  // ---- things that grow and lie around the walker, planted again at each stop
  const near=new THREE.Group();scene.add(near);
  const blade=(()=>{const g=new THREE.BufferGeometry(),p=[],c=[],ix=[];
    [[0,.5],[.35,.42],[.7,.26],[1,0]].forEach(([y,w])=>{const z=y*y*.32;p.push(-w,y,z,w,y,z);c.push(y,y,y,y,y,y)});
    for(let i=0;i<3;i++)ix.push(i*2,i*2+1,i*2+2,i*2+1,i*2+3,i*2+2);
    g.setAttribute("position",new THREE.Float32BufferAttribute(p,3));g.setAttribute("normal",new THREE.Float32BufferAttribute(p.map((_,i)=>i%3===1?1:0),3));g.setAttribute("tip",new THREE.Float32BufferAttribute(c.filter((_,i)=>i%3===0),1));g.setIndex(ix);return g})();
  const farBlade=(()=>{const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute([-.6,0,0,.6,0,0,0,1,.3],3));
    g.setAttribute("normal",new THREE.Float32BufferAttribute([0,1,0,0,1,0,0,1,0],3));g.setAttribute("tip",new THREE.Float32BufferAttribute([0,0,1],1));g.setIndex([0,1,2]);return g})();
  const sway=(m,key,push,extra="")=>{m.customProgramCacheKey=()=>key;m.onBeforeCompile=s=>{Object.assign(s.uniforms,U);
    s.vertexShader="uniform float uT;attribute float tip;varying float vTip,vWave;\n"+s.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
      vTip=tip;vec3 at=vec3(instanceMatrix[3]);float gust=sin(uT*1.4+at.x*.35+at.z*.22)+.5*sin(uT*3.1+at.x*1.3);
      transformed.z+=gust*.16*tip*tip;
      float run=at.x*.86+at.z*.5+sin(at.z*.21+at.x*.07)*1.6-uT*4.2;vWave=pow(.5+.5*sin(run*.34),5.);
      vec3 blow=vec3(.86,-.34,.5)*mat3(instanceMatrix);transformed+=blow/max(dot(blow,blow),1e-6)*length(blow)*PUSH*vWave*tip*tip;`.replace("PUSH",push));
    s.fragmentShader="varying float vTip,vWave;\n"+s.fragmentShader.replace("#include <color_fragment>","#include <color_fragment>\n"+extra)};return m};
  const grassMat=sway(new THREE.MeshLambertMaterial({color:0xffffff,side:THREE.DoubleSide}),"grass",".62","diffuseColor.rgb*=(.35+1.0*vTip)*(1.+.55*vWave*vTip);");
  const flower=(()=>{const p=[],t=[],n=[],ix=[];const add=(a,b,c)=>{const o=p.length/3;[a,b,c].forEach(v=>{p.push(...v);n.push(0,1,0);t.push(1)});ix.push(o,o+1,o+2)};
    for(let k=0;k<6;k++){const a=k*Math.PI/3,r=.5,q=(d,e,y)=>[Math.cos(a+d)*e,1+y,Math.sin(a+d)*e];add([0,1,0],q(-.36,r*.72,.1),q(0,r,.16));add([0,1,0],q(0,r,.16),q(.36,r*.72,.1))}
    const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(p,3));g.setAttribute("normal",new THREE.Float32BufferAttribute(n,3));g.setAttribute("tip",new THREE.Float32BufferAttribute(t,1));g.setIndex(ix);return g})();
  const flowerMat=sway(new THREE.MeshLambertMaterial({color:0xffffff,side:THREE.DoubleSide}),"flower","1.15","diffuseColor.rgb*=1.+.18*vWave;");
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
  const STOPS=["A1","A2","B1","B2","C1","C2"].map((n,k)=>[-GAP*k,n]);
  let along=0,lane=null;const spot=i=>{if(i===LAST)return V(MX,0,MZ+1);const z=STOPS[i][0]-along;return V(trail(z),0,z)};
  const PALM={};const matt=(hex,rough=.85)=>PALM[hex]||(PALM[hex]=new THREE.MeshStandardMaterial({color:lin(hex),roughness:rough}));
  const picture=(wide,high,draw)=>{const c=document.createElement("canvas");c.width=wide;c.height=high;draw(c.getContext("2d"),wide,high);const map=new THREE.CanvasTexture(c);map.encoding=THREE.sRGBEncoding;return new THREE.MeshStandardMaterial({map,roughness:.9})};
  const planks=(hex,rows)=>picture(256,256,(g,W)=>{g.fillStyle=hex;g.fillRect(0,0,W,W);const h=W/rows;for(let i=0;i<rows;i++){g.fillStyle=`rgba(${i%2?"255,225,180":"40,20,5"},${.05+rnd(i+7)*.1})`;g.fillRect(0,i*h,W,h);g.fillStyle="rgba(30,15,5,.65)";g.fillRect(0,i*h,W,3);for(let k=0;k<9;k++){g.fillStyle=`rgba(50,25,8,${.06+rnd(i*9+k)*.12})`;g.fillRect(rnd(i*13+k)*W*.6,i*h+5+rnd(k+i*5)*(h-9),W*.55,1.5)}}});
  const deckWood=planks("#a47a4c",9),logWood=planks("#8b5a30",7),glow=new THREE.MeshBasicMaterial({color:lin(0xffc65c)});
  const kit=()=>{const g=new THREE.Group(),put=(geo,mat,x,y,z,rx=0,ry=0,rz=0)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.rotation.set(rx,ry,rz);m.castShadow=m.receiveShadow=true;g.add(m);return m};
    const box=(w,h,d,mat,x,y,z,ry=0,rx=0,rz=0)=>put(new THREE.BoxGeometry(w,h,d),mat,x,y,z,rx,ry,rz),rod=(r,h,mat,x,y,z,rx=0,rz=0,top=r)=>put(new THREE.CylinderGeometry(top,r,h,14),mat,x,y,z,rx,0,rz);
    const paper=picture(256,160,(c,W,H)=>{c.fillStyle="#fffaf0";c.fillRect(0,0,W,H);c.fillStyle="#c9bfae";c.fillRect(W/2-2,0,4,H);c.fillStyle="#4b5563";for(let i=0;i<8;i++){c.fillRect(16,20+i*15,88-rnd(i)*30,4);c.fillRect(146,20+i*15,90-rnd(i+9)*34,4)}});
    const open=(x,y,z,ry=0,k=1)=>{box(.5*k,.03*k,.34*k,matt(0x9c2f2f),x,y,z,ry);box(.46*k,.045*k,.3*k,paper,x,y+.012,z,ry)};
    const pile=(x,y,z,k=1)=>[0xc2452d,0x1f7a8c,0xe0a100,0x5b3f8c].forEach((c,i)=>box((.36-.03*i)*k,.075*k,.26*k,matt(c),x+rnd(i+3)*.03,y+(.04+i*.078)*k,z,rnd(i+40)*.7-.3));
    const table=(x,z,w=1.5,d=.8)=>{box(w,.07,d,deckWood,x,.76,z);[-1,1].forEach(a=>[-1,1].forEach(b=>rod(.04,.74,matt(0x6b4a2c),x+a*(w/2-.1),.37,z+b*(d/2-.1))))};
    const bench=(x,z,w=1.4)=>{box(w,.07,.3,deckWood,x,.46,z);[-1,1].forEach(a=>box(.08,.44,.26,matt(0x6b4a2c),x+a*(w/2-.15),.22,z))};
    // a lantern; at night it lights the whole study place
    const lamp=(x,y,z)=>{const first=g.children.length;const iron=matt(0x3a3a3a);rod(.1,.035,iron,x,y+.018,z);const flame=put(new THREE.SphereGeometry(.09,16,12),glow,x,y+.13,z);flame.castShadow=false;rod(.105,.05,iron,x,y+.25,z,0,0,.04);for(const a of[0,1,2,3])rod(.008,.22,iron,x+Math.cos(a*1.571+.7)*.092,y+.13,z+Math.sin(a*1.571+.7)*.092);const ring=put(new THREE.TorusGeometry(.05,.008,6,18),iron,x,y+.32,z);ring.castShadow=false;g.userData.lamp=new THREE.Vector3(x,y+.13,z);g.userData.evening=g.children.slice(first)};
    const deck=(w,d)=>{box(w,1.4,d,deckWood,0,-.7,0)};
    return{g,put,box,rod,open,pile,table,bench,lamp,deck}};
  const STUDY=[
    k=>{ // A1: a picnic cloth with letter blocks and first books
      const cloth=picture(256,256,(c,W)=>{c.fillStyle="#fff6ea";c.fillRect(0,0,W,W);c.fillStyle="rgba(208,48,44,.62)";for(let i=0;i<8;i+=2){c.fillRect(i*32,0,32,W);c.fillRect(0,i*32,W,32)}});
      k.deck(4.2,3.4);k.box(3.3,.03,2.6,cloth,0,.02,0);
      [["A","#d9432f"],["B","#1f8578"],["C","#e0a100"]].forEach(([t,h],i)=>{const m=picture(128,128,(c,W)=>{c.fillStyle="#fff3da";c.fillRect(0,0,W,W);c.strokeStyle=h;c.lineWidth=14;c.strokeRect(7,7,114,114);c.fillStyle=h;c.font="800 92px 'Baloo 2',sans-serif";c.textAlign="center";c.textBaseline="middle";c.fillText(t,64,72)});k.box(.62,.62,.62,m,i<2?-1.15+i*.72:-.8,i<2?.35:.97,.1,[.15,-.12,.3][i])});
      k.bench(.6,-1.15,1.3);k.pile(1.5,.03,-.35,1.3);k.open(.6,.06,.2,-.1,1.5);k.put(new THREE.SphereGeometry(.13,16,12),matt(0xc4202a,.4),1.2,.16,.35);k.lamp(-.12,.03,-.4)},
    k=>{k.deck(4.2,3.6);k.table(0,-.2,2,.95);k.bench(0,.75,1.9);k.bench(0,-1.15,1.9);k.open(0,.82,-.4,.05);k.pile(.6,.79,-.3);k.lamp(-.8,.8,-.4)}, // A2: a forest table
    k=>{ // B1: an open house by the lake
      k.deck(4.8,4);for(const a of[-1,1])for(const b of[-1,1])k.rod(.085,2.5,matt(0x6b4a2c),a*2.05,1.25,b*1.65);
      for(const b of[-1,1])k.box(4.9,.1,2.35,logWood,0,2.98,b*1,0,b*.42);k.box(5,.12,.16,matt(0x5a3b20),0,3.47,0);
      k.table(0,-.2,2,.95);k.bench(0,.8,1.9);k.bench(0,-1.15,1.9);k.open(0,.82,-.4,-.05);k.pile(-.7,.79,-.3);k.lamp(.8,.8,-.35);k.box(1.6,.95,.06,matt(0x1d3b33),0,1.6,-1.6);k.box(1.7,.06,.1,deckWood,0,1.1,-1.57)},
    k=>{ // B2: a camp with a tent, a fire and a notebook
      k.deck(4.8,4);const t=new THREE.BufferGeometry(),w=1.45,h=1.95,d=1.35;t.setAttribute("position",new THREE.Float32BufferAttribute([-w,0,d,0,h,d*.86,0,h,-d,-w,0,d,0,h,-d,-w,0,-d, w,0,d,0,h,-d,0,h,d*.86,w,0,d,w,0,-d,0,h,-d, -w,0,-d,0,h,-d,w,0,-d],3));t.computeVertexNormals();
      const skin=matt(0xe0752b).clone();skin.side=THREE.DoubleSide;k.put(t,skin,-.75,.02,-.45);const dark=new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape([[-w*.86,0],[w*.86,0],[0,h*.9]].map(p=>new THREE.Vector2(...p)))),matt(0x4a2412));dark.position.set(-.75,.03,.72);k.g.add(dark);
      for(let i=0;i<8;i++){const a=i/8*6.283;k.put(new THREE.DodecahedronGeometry(.13),matt(0x77736c),1.45+Math.cos(a)*.42,.08,.75+Math.sin(a)*.42)}for(let i=0;i<3;i++)k.rod(.055,.6,matt(0x3c2413),1.45,.2,.75,.9,i*2.1);
      [[.2,.62,0xff7a1c],[.13,.46,0xffc23c]].forEach(([r,q,c])=>{const f=k.put(new THREE.ConeGeometry(r,q,9),new THREE.MeshBasicMaterial({color:lin(c)}),1.45,.18+q/2,.75);f.castShadow=false});
      k.rod(.2,1.3,matt(0x6b4a2c),1.55,.2,-.5,0,Math.PI/2);k.open(1.95,.42,-.5,.2,.8);k.pile(2.05,.02,.35);k.lamp(2.2,.02,-.1)},
    k=>{ // C1: a warm log house in the snow
      k.deck(5,4.4);k.box(3.7,2.1,2.7,logWood,0,1.05,-.45);const gable=new THREE.Shape([[-1.35,0],[1.35,0],[0,1.05]].map(p=>new THREE.Vector2(...p)));[-1.84,1.84].forEach(x=>{const m=k.put(new THREE.ShapeGeometry(gable),logWood.clone(),x,2.1,-.45,0,Math.PI/2);m.material.side=THREE.DoubleSide});
      for(const b of[-1,1]){k.box(4.3,.1,1.95,matt(0x5a3b20),0,2.62,-.45+b*.76,0,b*.66);k.box(4.36,.2,1.9,matt(0xf4f8ff),0,2.76,-.45+b*.76,0,b*.66)}
      k.box(.42,1.1,.42,matt(0x77706a),1.1,3.3,-.9);k.box(.5,.12,.5,matt(0xf4f8ff),1.1,3.9,-.9);k.box(.85,1.6,.07,matt(0x5a2f18),-.95,.8,.92);k.box(1.2,.85,.06,glow,.75,1.2,.9);
      k.box(1.32,.07,.1,matt(0xfff3da),.75,1.65,.93);k.box(1.32,.07,.1,matt(0xfff3da),.75,.75,.93);[.13,.75,1.37].forEach(x=>k.box(.06,.95,.1,matt(0xfff3da),x,1.2,.93));k.bench(.85,1.45,2);k.pile(.2,.5,1.45,.9);k.lamp(1.6,.5,1.45)},
    k=>{ // C2: a telescope and books beside the flag
      [0,2.1,4.2].forEach(a=>k.rod(.025,1.25,matt(0x6b4a2c),Math.cos(a)*.24,.55,Math.sin(a)*.24,Math.sin(a)*-.38,Math.cos(a)*.38));k.rod(.09,1.15,matt(0xc79a3b,.35),0,1.28,0,-1.0,0,.12);k.rod(.05,.3,matt(0x2b2b2b),0,.92,.56,-1.0);k.pile(.62,0,.3,1.2);k.open(.62,.42,.3,.2,1);k.bench(-.95,.2,.8);k.lamp(-.3,0,.5)}
  ];
  // where the learner sits at each place: the seat, how high it is, and the way in from the road (metres, seen from the place itself)
  const SEAT=[{x:.6,z:-1.15,way:[[-2.9,-.85]]},{x:0,z:-1.15,way:[[-2.9,-.8]]},{x:0,z:-1.15,way:[[-2.9,-.8]]},{x:1.2,z:-.5,h:.4,way:[[-2.9,1.7],[.85,1.5],[.86,.2]]},{x:.9,z:1.45,way:[[-3.1,2.1]]},{x:-.95,z:.2,way:[[1.3,1.5]]}];
  const study=STUDY.map(make=>{const k=kit();make(k);scene.add(k.g);return k.g});
  const PAD=[4.9,-3.6],padAt=(k,i)=>{if(k===LAST)return V(MX-1.9,0,MZ-.7);const z=STOPS[k][0]-(k===i?along:0)+PAD[1];return V(trail(z)+PAD[0],0,z)};
  const placeStudy=i=>{study.forEach((g,k)=>{const p=padAt(k,i);let y=heightAt(p.x,p.z);if(k<LAST){let hi=-1e9,all=0;for(const a of[-1,0,1])for(const b of[-1,0,1]){const q=heightAt(p.x+a*2,p.z+b*1.7);hi=Math.max(hi,q);all+=q/9}y=all*.55+hi*.45+.06}g.userData.at=p.set(p.x,y,p.z);g.rotation.y=k===LAST?.5:-.42;g.position.copy(p)});if(i<LAST)solid.push([study[i].position.x,study[i].position.z,2.7])};
  // seen from far away on the map, the places and the walker grow, so everybody can recognise them
  const grow=g=>{study.forEach((o,k)=>{o.scale.setScalar(1+g*(k===LAST?6:3.6));o.position.set(o.userData.at.x+g*(k===LAST?-9:13),o.userData.at.y+g*(k===LAST?-2:1.4),o.userData.at.z)})};
  const green=[lin(0x5f8a2c),lin(0x7da23a),lin(0x4b7526),lin(0xa9a050)],petals=[lin(0xffffff),lin(0xffd23f),lin(0x8a5be0),lin(0x6a3fc8),lin(0xf4f0ff)];
  let ground=null,solid=[];
  function settle(i){
    if(ground){scene.remove(ground);ground.geometry.dispose();ground.material.dispose()}
    while(near.children.length){const o=near.children.pop();o.traverse&&o.traverse(m=>{if(m.isInstancedMesh)m.dispose()})}
    const c=spot(i),grid=Array.from({length:241},(_,k)=>{const u=k/120-1,a=Math.abs(u);return Math.sign(u)*(a*26+a**5*1100)});
    ground=land(grid.map(v=>v+c.x),grid.map(v=>v+c.z),0);scene.add(ground);U.uP.value.copy(c);
    solid=[];placeStudy(i);const yard=(x,z,w)=>Math.hypot(x-study[i].position.x,z-study[i].position.z)<w,lush=[.8,.8,.75,.35,0,0][i],g=[],f=[],r=[[],[],[]];
    for(let k=0;k<52000*lush;k++){const a=rnd(k)*6.283,d=Math.sqrt(rnd(k*3+40000))*26*(.3+.7*rnd(k*5+9000)),x=c.x+Math.cos(a)*d,z=c.z+Math.sin(a)*d,off=Math.abs(x-trail(z));
      if(off<1.7+rnd(k+5)*.6||yard(x,z,2.9))continue;const thick=fbm(x*.35,z*.35,2);if(rnd(k+77)>thick*1.7)continue;
      const tall=(.09+rnd(k+123)*.17)*(.6+thick);g.push({x,y:heightAt(x,z)-.02,z,r:rnd(k+3)*6.283,rx:(rnd(k+31)-.5)*.5,w:.018+rnd(k+8)*.014,w2:tall,h:tall,c:green[Math.floor(rnd(k+55)*3.35)]})}
    for(let k=0;k<1300*lush;k++){const n=k%53,a=rnd(n+700)*6.283+(rnd(k+61)-.5)*.35,d=2+rnd(n+800)*13+(rnd(k+62)-.5)*2.4,x=c.x+Math.cos(a)*d,z=c.z+Math.sin(a)*d;
      if(Math.abs(x-trail(z))<2.1||yard(x,z,3))continue;const w=.075+rnd(k+4)*.05;f.push({x,y:heightAt(x,z)+.12+rnd(k+6)*.12,z,r:rnd(k)*6,rx:.25,w,h:w*1.2,c:petals[n%5]})}
    for(let k=0;k<(i===LAST?60:130);k++){const a=rnd(k+500)*6.283,d=(i===LAST?2.6:2.4)+rnd(k+600)**1.4*(i===LAST?4:32),x=c.x+Math.cos(a)*d,z=c.z+Math.sin(a)*d,w=(.08+rnd(k+650)**8)*(i===LAST?.7:1);
      if(yard(x,z,i===LAST?1:3.4)||i<LAST&&Math.abs(x-trail(z))<1.8+w||(z>c.z+2&&d<13&&w>.14))continue;if(w>.22)solid.push([x,z,w*1.05+.22]);r[k%3].push({x,y:heightAt(x,z)+w*.12,z,r:rnd(k+2)*6,w,h:w*(.8+rnd(k+1)*.5)})}
    if(i<LAST)for(let k=0;k<420;k++){const a=rnd(k+4100)*6.283,d=1.75+rnd(k+4200)**1.5*3.1,x=study[i].position.x+Math.cos(a)*d,z=study[i].position.z+Math.sin(a)*d;
      if(Math.abs(x-trail(z))<1.5)continue;const w=.07+rnd(k+4300)*.06;f.push({x,y:heightAt(x,z)+.1+rnd(k+4400)*.16,z,r:rnd(k+4500)*6,rx:.3,w,h:w*1.2,c:[...petals,lin(0xff7f9f),lin(0xff9a5a)][(n=>n%7)(Math.floor(rnd(k+4600)*7))]})}
    if(i<LAST)for(let k=0;k<620;k++){const z=c.z+9-rnd(k+5100)*36,side=k%2?1:-1,x=trail(z)+side*(1.85+rnd(k+5200)**1.8*3.4);if(yard(x,z,2.9)||rnd(Math.floor(z*.9)+side*7+5300)>.72)continue;
      const w=.07+rnd(k+5400)*.055;f.push({x,y:heightAt(x,z)+.1+rnd(k+5500)*.14,z,r:rnd(k+5600)*6,rx:.3,w,h:w*1.2,c:[...petals,lin(0xff7f9f),lin(0xff9a5a)][Math.floor(rnd(k+5700)*7)]})}
    patches=[];if(g.length)plantPatches(g,c);if(f.length)plant(flower,flowerMat,f);r.forEach((q,k)=>plant(stones[k],stoneMat,q,true));
    if(i<LAST){const z=c.z-2.2;sign(lane===LAST?STOPS[LAST][1]:STOPS[i][1],trail(z)-2.4,z,.25);solid.push([trail(z)-2.4,z,.4])}
    else{const pole=new THREE.Mesh(new THREE.CylinderGeometry(.03,.04,3,10),new THREE.MeshStandardMaterial({color:lin(0x9a9a9a),metalness:.5,roughness:.5}));
      const x=c.x+1.3,z=c.z-1.2,y=heightAt(x,z);pole.position.set(x,y+1.4,z);pole.castShadow=true;near.add(pole);
      const cloth=new THREE.Mesh(new THREE.PlaneGeometry(1.25,.75,26,8),new THREE.MeshStandardMaterial({color:lin(0xd9432f),side:THREE.DoubleSide,roughness:.8}));cloth.position.set(x+.64,y+2.5,z);cloth.castShadow=true;cloth.name="cloth";cloth.material.vertexColors=true;cloth.geometry.setAttribute("color",new THREE.BufferAttribute(new Float32Array(27*9*3).fill(1),3));near.add(cloth)}
    near.updateMatrixWorld(true)}

  // ---- sky: sun or moon, drifting clouds and stars; follows the clock, then moves on with each step
  const SKY=[ // top, horizon, light, light strength, sky strength, stars, height, direction from the path
    [0x4f86cc,0xffd9b4,0xffc48c,2.4,.55,0,17,58],[0x1250a4,0xa9cdea,0xfff0d8,2.5,.62,0,44,72],[0x3f78bd,0xffe2b6,0xffcd88,2.5,.52,0,24,-66],
    [0x3b4a8c,0xff9a5a,0xff8c48,2.4,.5,.08,8,-30],[0x040a1e,0x22335c,0xa9c0ff,.75,.34,1,15,16]].map(a=>({top:lin(a[0]),hor:lin(a[1]),sun:lin(a[2]),p:a[3],amb:a[4],st:a[5],el:a[6]/57.3,az:a[7]/57.3}));
  const hour=new Date().getHours(),first=hour>=5&&hour<10?0:hour>=10&&hour<15?1:hour>=15&&hour<17?2:hour>=17&&hour<19?3:4;
  let sky=first;const sky0=SKY[first],mood={top:sky0.top.clone(),hor:sky0.hor.clone(),sun:sky0.sun.clone(),p:sky0.p,amb:sky0.amb,st:sky0.st,el:sky0.el,az:sky0.az},toSun=V(0,1,0);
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
  const fly=addBirds(scene,{lin,rnd,sm});
  const hemi=new THREE.HemisphereLight(0xffffff,0x3a3a22,1);scene.add(hemi,new THREE.AmbientLight(0x808080,1));
  const sun=new THREE.DirectionalLight(0xffffff,2);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.bias=-.0008;sun.shadow.normalBias=.03;
  Object.assign(sun.shadow.camera,{left:-13,right:13,top:13,bottom:-13,near:1,far:90});scene.add(sun,sun.target);
  // a sea of cloud below the summit
  const puff=document.createElement("canvas");puff.width=puff.height=128;{const g=puff.getContext("2d"),r=g.createRadialGradient(64,64,2,64,64,64);r.addColorStop(0,"rgba(255,255,255,.9)");r.addColorStop(.5,"rgba(255,255,255,.4)");r.addColorStop(1,"rgba(255,255,255,0)");g.fillStyle=r;g.fillRect(0,0,128,128)}
  const soft=new THREE.CanvasTexture(puff),sea=new THREE.Group(),seaMat=new THREE.SpriteMaterial({map:soft,transparent:true,opacity:.7,depthWrite:false,fog:false});
  for(let i=0;i<230;i++){const sp=new THREE.Sprite(seaMat),a=rnd(i+20)*6.283,d=75+rnd(i+21)*520,w=70+rnd(i+22)*110+d*.12;sp.position.set(MX+Math.cos(a)*d,34+rnd(i+23)*16,MZ+Math.sin(a)*d);sp.scale.set(w,w*.3,1);sea.add(sp)}
  sea.visible=false;scene.add(sea);

  // ---- the walker: a real human model with a recorded walk
  const hiker=new THREE.Group();scene.add(hiker);
  const people={boy:{x:-.48,tall:1.56},girl:{x:.48,tall:1.46},"child-boy":{x:-.42,tall:1.14,child:true},"child-girl":{x:.42,tall:1.12,child:true},"older-boy":{x:-.48,tall:1.55},"older-girl":{x:.48,tall:1.45}};
  let chosen=null,shown=[],ready=0,whenReady=null; // `shown`: one walker, or a boy and a girl to choose from
  const allHere=()=>shown.length>0&&shown.every(k=>people[k].done);
  const loaded=who=>{people[who].done=true;ready++;wake();if(allHere()&&whenReady){const f=whenReady;whenReady=null;f()}};
  const tex=n=>{const t=new THREE.TextureLoader().load(FILES+n);t.encoding=THREE.sRGBEncoding;t.anisotropy=8;return t},skins=pre=>({body:tex(pre+"body.jpg"),head:tex(pre+"head.jpg"),hair:pre.startsWith("child")?null:tex(pre+"hair.png")});
  const bring=(who,model,walkFile,skin,tall)=>{const fail=e=>{console.error("The walker could not be shown:",who,e);loaded(who)};new FBXLoader().load(FILES+model,man=>{if(ending.signal.aborted)return;const me=people[who];let mixer,standAt=0;
    const own=[];man.traverse(o=>{if(o.isLight)own.push(o)});own.forEach(o=>o.parent.remove(o)); // only some models bring a light, and the world must look the same for everybody
    man.traverse(o=>{if(!o.isMesh)return;o.castShadow=o.receiveShadow=true;o.frustumCulled=false;o.geometry.morphAttributes={};o.updateMorphTargets();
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
      if(parts.LThigh&&parts.LCalf&&parts.LFoot){const hip=where(parts.LThigh),knee=where(parts.LCalf),foot=where(parts.LFoot);me.legs={hip:hip.y,thigh:hip.distanceTo(knee),knee:knee.distanceTo(foot)+foot.y}}
      const spotIn=new THREE.Group();spotIn.add(rig);hiker.add(spotIn);if(who==="child-girl")me.dress=addGown(spotIn,parts);
      let roll=null;if(head&&!/^(boy|girl)$/.test(who)){roll=[];const back=new THREE.Matrix4();for(let i=0;i<32;i++){mixer.setTime(i/32*clip.duration);spotIn.updateMatrixWorld(true);const h=head.getWorldPosition(V()).applyMatrix4(back.copy(spotIn.matrixWorld).invert());roll.push(Math.atan2(h.x,h.y)*.85)}mixer.setTime(standAt)}
      const upright=on=>{let a=0;if(on&&roll){const u=mixer.time/clip.duration%1*32,i=Math.floor(u);a=roll[i%32]+(roll[(i+1)%32]-roll[i%32])*(u-i)}spotIn.rotation.z=a};
      Object.assign(me,{mixer,standAt,parts,upright,group:spotIn});loaded(who)},undefined,fail)},undefined,fail)};
  /** Only the walkers that are needed are loaded. */
  const pickWalker=(who,stage)=>{const name=k=>stage==="young"?k:stage+"-"+k;chosen=who?name(who):null;shown=who?[chosen]:[name("boy"),name("girl")];
    for(const k of shown)if(!people[k].asked){people[k].asked=true;bring(k,k+".fbx",(k.endsWith("boy")?"boy":"girl")+"-walk.fbx",skins(k+"-"),people[k].tall)}
    if(allHere()&&whenReady){const f=whenReady;whenReady=null;f()}};

  // ---- talking: jaw, small nods and a hand that moves, laid over the standing pose
  const saved=new Map(),qa=new THREE.Quaternion(),qb=new THREE.Quaternion();let talking=false,talk=0,close=0,voice=0;
  const twist=(b,axis,angle)=>{if(!b)return;b.parent.getWorldQuaternion(qa);qb.setFromAxisAngle(axis,angle);
    b.quaternion.premultiply(qa.clone().invert().multiply(qb).multiply(qa));b.updateMatrixWorld(true)};
  const keep=b=>{if(b&&!saved.has(b))saved.set(b,{q:b.quaternion.clone(),p:b.position.clone()})};
  const unpose=()=>{saved.forEach((was,b)=>{b.quaternion.copy(was.q);b.position.copy(was.p)});saved.clear()};
  // ---- feelings: every level is a happy moment, and a higher one is a bigger moment
  const joy={t:0,len:0,p:0},happy=()=>joy.t<joy.len?sm(0,.45,joy.t)*(1-sm(joy.len-.8,joy.len,joy.t)):0;
  const lift=(b,by)=>{if(!b)return;const at=b.getWorldPosition(V());at.y+=by;b.position.copy(b.parent.worldToLocal(at));b.updateMatrixWorld(true)};
  // sitting: thighs forward, shins down, hands towards the book; e goes from standing (0) to seated (1)
  const HIP=.1,sitDown=(e,seatTop)=>{const me=chosen&&people[chosen];if(e<.001||!me||!me.legs)return 0;const parts=me.parts,L=me.legs;for(const k in parts)keep(parts[k]);
    hiker.updateMatrixWorld(true);const y=hiker.rotation.y,side=V(Math.cos(y),0,-Math.sin(y)),hip=seatTop+HIP,bend=Math.max(me.child?1.32:0,Math.acos(Math.max(-.1,Math.min(1,(hip-L.knee)/L.thigh))))*e;
    for(const h of "RL"){twist(parts[h+"Thigh"],side,-bend);twist(parts[h+"Calf"],side,bend);const right=h==="R";twist(right?parts.arm:parts.armL,side,-.42*e);twist(right?parts.fore:parts.foreL,side,-.95*e)}
    twist(parts.spine,side,.1*e);twist(parts.head,side,.16*e*(1-talk));return(hip-L.hip)*e};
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
  // ---- trees, more of them in the valley, white on top where the snow begins; and a lake beside the third stop
  const tree=(()=>{const p=[],c=[],n=[],ix=[],dark=lin(0x101d12),pale=lin(0x3c5230),bark=lin(0x4a3423);
    for(let L=0;L<10;L++){const y0=.09+L*.086,y1=y0+.17-L*.004,rad=.2*Math.pow(1-L/10.6,.8),base=p.length/3;
      for(let k=0;k<=18;k++){const j=k%18,a=j/18*6.283+L*1.3,q=rad*(j%2?.8+.4*rnd(L*18+j):.45);p.push(Math.cos(a)*q,y0-(j%2?.045*rnd(j+L*31)+.02:0),Math.sin(a)*q);n.push(Math.cos(a),.55,Math.sin(a));const m=dark.clone().lerp(pale,k%2?.75:.15);c.push(m.r,m.g,m.b)}
      p.push(0,y1,0);n.push(0,1,0);c.push(dark.r,dark.g,dark.b);for(let k=0;k<18;k++)ix.push(base+k+1,base+k,base+19)}
    const b=p.length/3;for(let k=0;k<=6;k++){const a=k/6*6.283;for(const y of [-.05,.2]){p.push(Math.cos(a)*.025,y,Math.sin(a)*.025);n.push(Math.cos(a),0,Math.sin(a));c.push(bark.r,bark.g,bark.b)}if(k<6)ix.push(b+k*2,b+k*2+1,b+k*2+2,b+k*2+1,b+k*2+3,b+k*2+2)}
    const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(p,3));g.setAttribute("normal",new THREE.Float32BufferAttribute(n,3));g.setAttribute("color",new THREE.Float32BufferAttribute(c,3));g.setIndex(ix);return g})();
  {const spots=[];for(let k=0;k<9000&&spots.length<620;k++){const x=(rnd(k+1000)-.5)*300,z=40-rnd(k+22000)*350,a=Math.abs(x-trail(z)),y=heightAt(x,z);
      const wood=z<-30&&z>-150?.62:z<=-150&&z>-262?.34:.2;if(a<11+rnd(k+3)*9||y>56||fbm(x*.03+9,z*.03,2)>wood||Math.hypot(x-LAKE[0],z-LAKE[1])<44||Math.abs(heightAt(x+2,z)-y)>2)continue;
      if(STOPX.some((sx,i)=>Math.hypot(x-sx,z+i*GAP+7)<24))continue;spots.push([x,y,z,5+rnd(k+7)*6.5])}
    // pines in the picture at every study place, on both sides of the road
    for(let i=1;i<LAST;i++)for(let k=0,n=0;k<900&&n<(i===4?20:34);k++){const x=STOPX[i]+(rnd(k+i*977+31000)-.5)*96,z=-i*GAP-6-rnd(k+i*977+33000)*62,y=heightAt(x,z);
      if(Math.abs(x-trail(z))<10||Math.hypot(x-STOPX[i],z+i*GAP+7)<19||Math.hypot(x-LAKE[0],z-LAKE[1])<44||Math.abs(heightAt(x+2,z)-y)>2.6||y>74)continue;
      if(spots.some(([a,,b])=>Math.hypot(a-x,b-z)<3.2))continue;spots.push([x,y,z,5+rnd(k+i*91)*5]);n++}
    const pine=new THREE.MeshLambertMaterial({vertexColors:true});pine.customProgramCacheKey=()=>"pine";
    pine.onBeforeCompile=s=>{Object.assign(s.uniforms,U);s.vertexShader="uniform float uT;\n"+s.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
      {mat3 M=mat3(instanceMatrix);vec3 at=vec3(instanceMatrix[3]);float high=length(M[1]),up=max(position.y,0.),out_=length(position.xz),own=at.x*1.7+at.z*2.3;
      float run=at.x*.86+at.z*.5+sin(at.z*.21+at.x*.07)*1.6-uT*4.2,gust=pow(.5+.5*sin(run*.17),3.);
      vec3 lean=vec3(.86,0.,.5)*high*up*up*(.03+.17*gust+.07*sin(uT*1.7+own)*(.5+gust));
      transformed+=(lean*M)/vec3(dot(M[0],M[0]),dot(M[1],M[1]),dot(M[2],M[2]));
      float beat=uT*3.4+own+floor(position.y*11.)*1.9+atan(position.z,position.x)*2.;transformed.y+=sin(beat)*out_*(.16+.4*gust);transformed.xz+=position.xz*cos(beat*.8)*(.07+.14*gust); }`)};
    const m=new THREE.InstancedMesh(tree,pine,spots.length),o=new THREE.Object3D();
    spots.forEach(([x,y,z,s],i)=>{o.position.set(x,y-.1,z);o.rotation.y=i;o.scale.set(s*(.85+rnd(i)*.4),s,s*(.85+rnd(i)*.4));o.updateMatrix();m.setMatrixAt(i,o.matrix);const w=.8+rnd(i+50)*.5,cold=sm(38,56,y)*2.2;m.setColorAt(i,new THREE.Color(w+cold,w+cold*1.05,w+cold*1.2))});m.frustumCulled=false;scene.add(m)}
  const water=new THREE.Mesh(new THREE.CircleGeometry(46,48),new THREE.ShaderMaterial({transparent:true,uniforms:{tN:U.tN,uT:U.uT,top:domeU.top,hor:domeU.hor,sunC:domeU.sunC,dir:domeU.dir,st:domeU.st},
    vertexShader:"varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}",
    fragmentShader:`uniform sampler2D tN;uniform float uT,st;uniform vec3 top,hor,sunC,dir;varying vec3 vW;void main(){vec2 r=texture2D(tN,vW.xz*.03+uT*.006).zw+texture2D(tN,vW.zx*.071-uT*.009).zw-1.;
      vec3 e=normalize(cameraPosition-vW),n=normalize(vec3(r.x*.35,1.,r.y*.35));float f=pow(1.-max(dot(e,n),0.),3.);vec3 q=reflect(-e,n);
      vec3 c=mix(vec3(.01,.06,.075)*(1.-st*.7),mix(hor,top,clamp(q.y*1.5,0.,1.)),.18+.75*f)+sunC*pow(max(dot(q,dir),0.),140.)*2.;gl_FragColor=vec4(c,.94);
      #include <tonemapping_fragment>
      #include <encodings_fragment>
    }`}));water.rotation.x=-Math.PI/2;water.position.set(LAKE[0],15.5,LAKE[1]);scene.add(water);

  const LEG=5.5,PACE=1.5,PITCH=[11,11,12,14,18,-5];
  let arrived=null,place=0,leg=null,time=0,last=performance.now(),orbit=0,tilt=0,grab=null,pitch=PITCH[0],speed=1,yaw=0;
  const pos=V(0,0,0),put=(i,back)=>{const c=spot(i);if(i<LAST){c.z+=back;c.x=trail(c.z)}else c.z+=back*.25;pos.set(c.x,heightAt(c.x,c.z),c.z)};
  const ahead=()=>place===LAST?0:Math.atan2(MX-pos.x,-(MZ-pos.z));
  settle(0);put(0,0);yaw=ahead();
  on(box,"pointerdown",e=>grab=[e.clientX,e.clientY]);
  on(window,"pointermove",e=>{if(grab){orbit-=(e.clientX-grab[0])*.008;tilt=Math.max(-.12,Math.min(.55,tilt+(e.clientY-grab[1])*.004));grab=[e.clientX,e.clientY]}});
  ["pointerup","pointercancel"].forEach(n=>on(window,n,()=>grab=null));
  // arrow keys or W A S D walk the learner's character around, like a game
  const held={},KEYS={ArrowUp:"up",ArrowDown:"down",ArrowLeft:"left",ArrowRight:"right",w:"up",s:"down",a:"left",d:"right"},which=e=>KEYS[e.key]||KEYS[(e.key||"").toLowerCase()];
  const typing=t=>t&&t.closest&&t.closest("textarea,input,select,button,main,details");
  on(window,"keydown",e=>{const k=which(e);if(!k||paused||typing(e.target)||e.ctrlKey||e.metaKey||e.altKey)return;e.preventDefault();held[k]=true});
  on(window,"keyup",e=>{const k=which(e);if(k)held[k]=false});
  on(window,"blur",()=>{for(const k in held)held[k]=false});
  let heading=null,looking=false,gaze=0;
  // ---- the way: gold behind the learner, white ahead, and a round sign over every stop
  const strip=(from,to,color,opacity,eye)=>{const p=[],ix=[],n=Math.max(2,Math.ceil((from-to)/3));
    for(let k=0;k<=n;k++){const z=from+(to-from)*k/n,x=trail(z),d=Math.abs(z-eye),half=.32+d*.006,y=heightAt(x,z)+.12+Math.min(1.6,d*.012);p.push(x-half,y,z,x+half,y,z);if(k<n)ix.push(k*2,k*2+1,k*2+2,k*2+1,k*2+3,k*2+2)}
    const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(p,3));g.setIndex(ix);
    const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:lin(color),transparent:true,opacity,depthWrite:false,fog:false,toneMapped:false,side:THREE.DoubleSide}));m.renderOrder=2;m.frustumCulled=false;return m};
  const signs=new THREE.Group();scene.add(signs);let marked="";
  const paint=(wide,high,draw)=>{const c=document.createElement("canvas");c.width=wide;c.height=high;draw(c.getContext("2d"));const map=new THREE.CanvasTexture(c);map.encoding=THREE.sRGBEncoding;
    const s=new THREE.Sprite(new THREE.SpriteMaterial({map,transparent:true,fog:false,toneMapped:false,depthTest:false,sizeAttenuation:false}));s.renderOrder=5;return s};
  // "You are here": it blinks over the walker's head, wherever the walker goes
  const callout=n=>g=>{g.clearRect(0,0,512,210);g.fillStyle="#ffd257";g.strokeStyle="#fff";g.lineWidth=10;g.lineJoin="round";const x=14,y=14,w=484,h=132,r=62;
    g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.lineTo(290,y+h);g.lineTo(256,196);g.lineTo(222,y+h);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath();g.stroke();g.fill();
    g.fillStyle="#17322d";g.font="800 58px 'Baloo 2',sans-serif";g.textAlign="center";g.textBaseline="middle";g.fillText("You are here",300,87);g.fillStyle="#17695f";g.beginPath();g.arc(80,80,50,0,7);g.fill();g.fillStyle="#fff";g.font="800 52px 'Baloo 2',sans-serif";g.fillText(STOPS[n][1],80,85)};
  const here=paint(512,210,callout(0));here.center.set(.5,0);scene.add(here);
  const rings=[0,.5].map(late=>{const m=new THREE.Mesh(new THREE.RingGeometry(.86,1,48),new THREE.MeshBasicMaterial({color:lin(0xffd257),transparent:true,depthWrite:false,fog:false,toneMapped:false}));m.rotation.x=-Math.PI/2;m.renderOrder=3;m.userData.late=late;scene.add(m);return m});
  const mark=(n,part)=>{const key=n+":"+part;if(key===marked)return;marked=key;callout(n)(here.material.map.image.getContext("2d"));here.material.map.needsUpdate=true;
    while(signs.children.length){const o=signs.children.pop();if(!o.isSprite)o.geometry.dispose();if(o.material.map)o.material.map.dispose();o.material.dispose()}
    const eye=-GAP*n-(n<LAST?part*GAP:0);if(n<LAST)signs.add(strip(eye-20,MZ+6,0xffffff,.6,eye));if(eye<-14)signs.add(strip(0,eye+9,0xffd257,1,eye));
    STOPS.forEach(([z,name],i)=>{if(i===n)return;const s=paint(160,160,g=>{g.beginPath();g.arc(80,80,68,0,7);g.fillStyle=i<n?"#17695f":"#fffdf6";g.fill();g.lineWidth=9;g.strokeStyle=i<n?"#ffd257":i===n+1?"#ffd257":"#17322d";g.stroke();
        g.fillStyle=i<n?"#fff":"#17322d";g.font="800 70px 'Baloo 2',sans-serif";g.textAlign="center";g.textBaseline="middle";g.fillText(name,80,87)});
      const x=i===LAST?MX:trail(z);s.position.set(x,heightAt(x,z)+4.5,z);s.center.set(.5,0);s.scale.setScalar((i===n+1?.066:.05)*(box.clientWidth>860?1:1.5));signs.add(s)})};
  const pin=t=>{const beat=still?1:.5+.5*Math.cos(t*4.2),small=box.clientWidth>860?1:1.45;const at=hiker.position;here.position.set(at.x,at.y+((chosen?people[chosen].tall:1.56)+.3)*hiker.scale.x,at.z);const k=(.17+.012*beat)*small;here.scale.set(k,k*210/512,1);here.material.opacity=.7+.3*beat;here.visible=lane===null&&!strip3&&(close<.35||gaze>.3);
    for(const m of rings){m.visible=lane===null&&!strip3;const u=still?.5:(t*.55+m.userData.late)%1;m.position.set(at.x,pos.y+.07+gaze*2,at.z);m.scale.setScalar((.35+u*1.5)*(1+gaze*9));m.material.opacity=(1-u)*.95}};
  // By itself the learner goes to the study place and sits down; a key makes them stand up and walk out to the road.
  // ---- pronunciation: seven lanterns beside the road, and each one lights when the learner has spoken
  const STEP=4.4,FIRST=5.5,lamps=new THREE.Group(),iron=new THREE.MeshStandardMaterial({color:lin(0x2b2f3a),roughness:.5,metalness:.5});scene.add(lamps);
  let lampSig="",goal=null,lampStart=0,gold=null,flame=null;
  const lampZ=k=>lampStart-FIRST-k*STEP,standZ=k=>Math.min(lampStart,lampZ(k)+2.6),stand=z=>{const x=trail(z);pos.set(x,heightAt(x,z),z)},along16=()=>Math.atan2(trail(pos.z-16)-pos.x,16);
  const free=o=>{o.geometry.dispose();if(o.material!==iron)o.material.dispose()};
  const clearLamps=()=>{lamps.traverse(o=>{if(o.isMesh)free(o);else if(o.isSprite)o.material.dispose()});lamps.clear();if(gold){scene.remove(gold);free(gold);gold=null}flame=goal=null;lampSig=""};
  const buildLamps=()=>{clearLamps();lampStart=pos.z;const glow=(color,o)=>({map:soft,color:lin(color),transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending,fog:false,...o});
    for(let k=0;k<7;k++){const g=new THREE.Group(),z=lampZ(k),x=trail(z)+(k%2?1:-1)*1.55,y=heightAt(x,z),add=(geo,mat,up,turn=0)=>{const m=new THREE.Mesh(geo,mat);m.position.y=up;m.rotation.y=turn;m.castShadow=true;g.add(m);return m};
      add(new THREE.CylinderGeometry(.035,.05,1.75,10),iron,.85);add(new THREE.CylinderGeometry(.09,.13,.14,10),iron,.05);add(new THREE.CylinderGeometry(.15,.11,.05,4),iron,1.74,.785);
      const glass=add(new THREE.CylinderGeometry(.17,.115,.36,4),new THREE.MeshBasicMaterial({color:lin(0x6f8fd8),fog:false}),1.95,.785);glass.castShadow=false;
      for(let q=0;q<4;q++){const a=q*Math.PI/2+.785,bar=add(new THREE.CylinderGeometry(.012,.012,.37,5),iron,1.95);bar.position.set(Math.sin(a)*.145,1.95,Math.cos(a)*.145);bar.rotation.set(Math.cos(a)*.15,0,-Math.sin(a)*.15)}
      add(new THREE.CylinderGeometry(.03,.23,.16,4),iron,2.21,.785);add(new THREE.SphereGeometry(.035,10,8),iron,2.32);
      const shine=new THREE.Sprite(new THREE.SpriteMaterial(glow(0xffa640)));shine.position.y=1.95;shine.scale.setScalar(2.6);g.add(shine);
      const ground=new THREE.PlaneGeometry(6,6,14,14);ground.rotateX(-Math.PI/2);const p=ground.attributes.position;for(let i=0;i<p.count;i++)p.setY(i,heightAt(x+p.getX(i),z+p.getZ(i))-y+.09); // the light lies on the slope
      const pool=new THREE.Mesh(ground,new THREE.MeshBasicMaterial(glow(0xff9a35)));g.add(pool);
      g.position.set(x,y,z);g.userData={glass,shine,pool};lamps.add(g)}};
  const light=(lit,next)=>{lampSig=lit.join()+"/"+next;flame=null;
    lamps.children.forEach((g,k)=>{const {glass,shine,pool}=g.userData,on=lit.includes(k),now=k===next;if(on)flame=g;
      glass.material.color.copy(lin(on?0xffe7a0:now?0xc4d8ff:0x6f8fd8));shine.material.color.copy(lin(on?0xffa640:0x5f8dff));shine.material.opacity=on?.85:now?.5:0;pool.material.opacity=on?.34:0});
    if(gold){scene.remove(gold);free(gold);gold=null}let run=0;while(lit.includes(run))run++;if(run){gold=strip(lampStart+1,lampZ(run-1),0xffd257,.9,lampStart-10);scene.add(gold)}wake()};
  /** One step towards the next lantern. Says whether the learner is walking. */
  const march=dt=>{yaw+=(along16()-yaw)*Math.min(1,dt*1.5);if(goal===null)return false;const left=pos.z-goal;if(left<.02){goal=null;return false}stand(still?goal:pos.z-Math.min(left,WALK*dt));heading=null;return true};
  let mode="road",sit=0,way=[],idle=0,going=0,onward=0,drop=0,strip3=false;
  const REST=6,WALK=1.7,toWorld=(x,z)=>{const g=study[place],c=Math.cos(g.rotation.y),n=Math.sin(g.rotation.y),at=g.userData.at;return V(at.x+x*c+z*n,0,at.z-x*n+z*c)};
  const seatTop=()=>SEAT[place].h||.495,front=()=>toWorld(SEAT[place].x,SEAT[place].z+.33),bottom=()=>toWorld(SEAT[place].x,SEAT[place].z+.02);
  const floor=(x,z)=>{const y=heightAt(x,z);if(place===LAST)return y;const g=study[place],c=Math.cos(g.rotation.y),n=Math.sin(g.rotation.y),dx=x-g.userData.at.x,dz=z-g.userData.at.z,lx=dx*c-dz*n,lz=dx*n+dz*c;return Math.abs(lx)<2.2&&Math.abs(lz)<2.05?Math.max(y,g.userData.at.y):y};
  const canSit=()=>lane===null&&chosen&&people[chosen].legs;
  const seatNow=()=>{mode="seat";sit=1;way=[];idle=0;const b=bottom();pos.set(b.x,floor(b.x,b.z),b.z);heading=study[place].rotation.y;hiker.rotation.y=heading};
  const facing=(to,least=.2)=>sm(least,least+.6,Math.cos(to-hiker.rotation.y));
  /** One step of the way in or out. Says whether the learner is walking. */
  const errand=(dt,keys)=>{
    if(!canSit()||leg)return false;const calm=!keys&&happy()<.01;
    if(mode==="road"){idle=keys||onward?0:idle+dt;if(idle<REST||!calm||gaze>.3||talking)return false;mode="in";going=0;way=[...SEAT[place].way.map(q=>toWorld(...q)),front()]}
    if(keys||onward&&calm){if(mode==="in"&&way.length>SEAT[place].way.length){mode="road";idle=0;return false}
      if(mode!=="out"){const back=SEAT[place].way.length+1-(mode==="in"?way.length:0);mode="out";way=SEAT[place].way.slice(0,Math.max(1,back)).map(q=>toWorld(...q)).reverse()}}
    if(mode==="seat"||mode==="out"&&sit>0){const up=mode==="out"||happy()>.01;if(!up&&!sit&&!still&&Math.cos(study[place].rotation.y-hiker.rotation.y)<.97){heading=study[place].rotation.y;return false}sit=Math.max(0,Math.min(1,sit+(up?-1:1)*dt/(still?.01:.75)));const a=bottom(),b=front(),e=sm(0,1,sit);pos.set(b.x+(a.x-b.x)*e,floor(b.x,b.z),b.z+(a.z-b.z)*e);heading=study[place].rotation.y;return false}
    going+=dt;const to=way[0];let dx=to.x-pos.x,dz=to.z-pos.z,d=Math.hypot(dx,dz);
    if(d<.08){way.shift();if(!way.length){if(mode==="in"){mode="seat";sit=0}else{mode="road";idle=0}}return true}
    const go=Math.min(d,WALK*dt*speed*facing(Math.atan2(dx,dz)));let x=pos.x+dx/d*go,z=pos.z+dz/d*go;
    if(mode==="in"&&way.length>SEAT[place].way.length&&going<14)for(const [sx,sz,w] of solid){const ox=x-sx,oz=z-sz,q=Math.hypot(ox,oz);if(q<w&&q>.001&&Math.hypot(to.x-sx,to.z-sz)>w){x=sx+ox/q*w+dz/d*.02;z=sz+oz/q*w-dx/d*.02}}
    heading=Math.atan2(dx,dz);const y=floor(x,z);pos.set(x,pos.y+(y-pos.y)*Math.min(1,dt*9),z);return true};
  // ---- the climb: stand up, walk out to the road, follow it from above, and walk the last metres to the new place
  let climb=null,aloft=false,waiting=[],near3=true;
  const atRest=()=>lane===null&&allHere()&&!leg&&!climb&&!onward&&happy()<.01;
  const onRoad=(z,k)=>{const x=pos.x+(trail(z)-pos.x)*k;pos.set(x,heightAt(x,z),z)};
  const climbOn=dt=>{const c=climb;c.t+=dt;orbit*=1-Math.min(1,dt*2);tilt*=1-Math.min(1,dt*2);
    if(c.phase==="out"){const w=errand(dt,true);if(mode==="road"||!canSit()){c.phase="lift";c.t=0}return w}
    heading=null;
    if(c.phase==="lift"){ // some steps on the road, and then the camera rises
      aloft=c.t>1.2;const end=c.to===LAST?MZ+1:STOPS[c.to][0]-c.along,z=Math.max(end+1,pos.z-PACE*dt*speed*facing(Math.PI)),go=z<pos.z||facing(Math.PI)<1;if(go)onRoad(z,Math.min(1,dt*1.5));
      if(gaze>.97){along=c.along;arrive(c.to);c.phase="air";c.t=0;c.from=pos.z}return go}
    const end=spot(place).z;
    if(c.phase==="air"){const far=Math.max(0,c.from-end-6),u=c.t/Math.min(7,Math.max(1,far/11));onRoad(c.from-far*sm(0,1,u),Math.min(1,dt*6));yaw=ahead();if(u>=1){c.phase="down";aloft=false;if(c.part!==undefined)mark(c.to,c.part)}return far>0}
    const z=Math.max(end,pos.z-PACE*dt*speed),go=z<pos.z;onRoad(z,Math.min(1,dt*3));
    if(!go&&(looking||gaze<.04)){climb=null;const f=arrived;arrived=null;if(f)setTimeout(f)}return go};
  // lantern light: comes on at sunset and is full at night. The light itself hangs between the flame and the learner, so their face and book are lit too.
  const lantern=new THREE.PointLight(0xffb45a,0,10,1.6),halo=new THREE.Sprite(new THREE.SpriteMaterial({map:soft,color:lin(0xffa640),transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending,fog:false}));halo.scale.setScalar(1.5);scene.add(lantern,halo);
  const lightUp=()=>{lantern.distance=lane===null?10:13;if(lane!==null){halo.visible=false;lantern.intensity=flame?4:0;if(flame){const f=flame.position;lantern.position.set(trail(f.z),f.y+2,f.z)}return}
    for(const s of study)for(const o of s.userData.evening||[])o.visible=mood.st>.04;
    const g=study[place],on=(.4*sm(0,.08,mood.st)+.6*sm(.08,.9,mood.st))*(1-sm(0,.3,gaze));g.localToWorld(halo.position.copy(g.userData.lamp));const by=toWorld(SEAT[place].x,SEAT[place].z+.75);lantern.position.copy(halo.position);lantern.position.x+=(by.x-lantern.position.x)*.6;lantern.position.z+=(by.z-lantern.position.z)*.6;lantern.position.y=Math.max(halo.position.y+.45,g.userData.at.y+1.25);
    lantern.intensity=3*on;halo.material.opacity=.6*on;halo.visible=on>.01;glow.color.copy(lin(0xffc65c)).multiplyScalar(1+.7*on)};
  // letters rise out of the open book on the lessons page
  const letters=new THREE.Group();letters.visible=false;scene.add(letters);
  const riseLetters=t=>{letters.visible=strip3&&mode==="seat"&&sit>.9;if(!letters.visible)return;
    if(!letters.children.length)[..."ABCabc?!"].forEach((ch,i)=>{const m=paint(128,128,g=>{g.font="800 104px 'Baloo 2',sans-serif";g.textAlign="center";g.textBaseline="middle";g.lineWidth=12;g.lineJoin="round";g.strokeStyle="#17322d";g.strokeText(ch,64,70);g.fillStyle=["#ffd257","#ff9a7d","#8fe3d0","#fff"][i%4];g.fillText(ch,64,70)});m.material.sizeAttenuation=true;m.material.depthTest=true;letters.add(m)});
    const from=toWorld(SEAT[place].x,SEAT[place].z+(SEAT[place].x>.7?.45:.75)),n=letters.children.length;
    letters.children.forEach((m,i)=>{const u=still?(i+.5)/n:(t*.13+i/n)%1,a=i*2.4+t*.5;m.position.set(from.x+Math.cos(a)*.75*u,pos.y+.85+u*1.9,from.z+Math.sin(a)*.5*u);m.scale.setScalar(.16+.2*u);m.material.opacity=sm(0,.12,u)*(1-sm(.72,1,u))})};
  const STRIDE=2.3,keysHeld=()=>!!(held.up||held.down||held.left||held.right),roam=dt=>{
    const f=(held.up?1:0)-(held.down?1:0),r=(held.right?1:0)-(held.left?1:0);if(!f&&!r)return false;
    const a=yaw+orbit,n=Math.hypot(f,r),dx=(Math.sin(a)*f+Math.cos(a)*r)/n,dz=(-Math.cos(a)*f+Math.sin(a)*r)/n;
    heading=Math.atan2(dx,dz);
    let x=pos.x+dx*STRIDE*dt*speed,z=pos.z+dz*STRIDE*dt*speed;
    for(const [sx,sz,w] of solid){const ox=x-sx,oz=z-sz,d=Math.hypot(ox,oz);if(d<w&&d>.001){x=sx+ox/d*w;z=sz+oz/d*w}}
    const c=spot(place),ox=x-c.x,oz=z-c.z,d=Math.hypot(ox,oz),max=place===LAST?2.4:20;if(d>max){x=c.x+ox/d*max;z=c.z+oz/d*max}
    pos.set(x,floor(x,z),z);return true};
  function size(){const w=box.clientWidth||1,h=box.clientHeight||1,wide=w/h>1;renderer.setSize(w,h);cam.aspect=w/h;cam.fov=w<h?62:55;const [ox,oy]=lane!==null?(wide?[.13,.02]:[0,.18]):strip3?(wide?[-.13,.5]:[-.17,.49]):[wide?.21:0,.19];cam.setViewOffset(w,h,w*ox,h*oy,w,h);cam.updateProjectionMatrix()}
  const watch=new ResizeObserver(()=>{size();wake()});watch.observe(box);size();
  const arrive=i=>{goal=null;place=i;mode="road";sit=idle=0;heading=null;settle(i);sea.visible=i===LAST;yaw=ahead();pitch=PITCH[i]};
  // a slower computer gets a softer picture instead of a jerky one
  const BEST=Math.min(devicePixelRatio,1.25);let sharp=Math.min(.6,BEST),raf=0,calmFrames=0,live=true,rest=false,calm=0,sum=0,seen=0,sig="",ratio=0;
  const setRatio=q=>{if(q!==ratio){ratio=q;renderer.setPixelRatio(q)}};
  // a fast computer climbs to full sharpness and stays fully alive; a slow one gets softer while it moves
  const ease=ms=>{if(rest||ms>1500)return;sum+=ms;if(++seen<12)return;const avg=sum/seen;sum=seen=0;if(avg<45){live=true;if(sharp<BEST)sharp=Math.min(BEST,sharp*1.3)}else if(avg>60){if(sharp>.5)sharp=Math.max(.5,sharp*.8);else if(avg>90)live=false}};
  const heldP=V(),heldQ=new THREE.Quaternion(),lastP=V(),lastQ=new THREE.Quaternion();let lastTurn=0,moving=null;
  const pass=(alive,run)=>{moving=moving||new Set([hiker,here,...rings,...fly.groups,...shower.map(q=>q.m),letters]);const was=[],hide=o=>{if(o.visible){o.visible=false;was.push(o)}},cloth=near.getObjectByName("cloth");
    for(const o of scene.children){if(o.isLight||o===sun.target||o===hiker)continue;if(o===near)near.children.forEach(c=>{if((c===cloth)!==alive)hide(c)});else if(moving.has(o)!==alive&&!(alive&&o===study[place]))hide(o)}
    if(alive)mask(true);run();if(alive)mask(false);was.forEach(o=>o.visible=true)};
  // only its depth is drawn, so legs under the table stay under the table
  const mask=on=>study[place].traverse(o=>{if(!o.isMesh)return;o.renderOrder=on?-9:0;[].concat(o.material).forEach(m=>m.colorWrite=!on)});
  const ghost=on=>hiker.traverse(o=>[].concat(o.material||[]).forEach(m=>{m.colorWrite=m.depthWrite=!on})); // only the walker's shadow goes into the still picture
  const settled=()=>{ // may the land rest now?
    const now=[lampSig,ready,place,chosen,marked,sky,strip3,mode,sit,box.clientWidth,box.clientHeight].join(),same=now===sig;sig=now;const want=SKY[sky],off=Math.abs(mood.el-want.el)+Math.abs(mood.st-want.st)+Math.abs(mood.p-want.p)+Math.abs(mood.top.b-want.top.b);
    const slid=lastP.distanceTo(cam.position),spun=lastQ.angleTo(cam.quaternion),turn=Math.abs(hiker.rotation.y-lastTurn);lastP.copy(cam.position);lastQ.copy(cam.quaternion);lastTurn=hiker.rotation.y;
    if(live||!same||leg||climb||onward||off>.03||grab){calm=0;return false}
    if(rest)return heldP.distanceTo(cam.position)<.1+gaze&&heldQ.angleTo(cam.quaternion)<.006&&turn<.05;
    calm=slid<.004+gaze*.1&&spun<.0008&&turn<.01?calm+1:0;return calm>5};
  const show=()=>{
    if(!rest||!settledNow){setRatio(settledNow?BEST:sharp)}
    const thin=!settledNow&&!live;if(thin!==thinned||patches!==thinnedOf){thinned=thin;thinnedOf=patches;for(const p of patches){p.full=p.full||p.m.count;p.m.count=Math.ceil(p.full*(thin?.22:1))}}
    if(thin&&++beat3%4)renderer.shadowMap.needsUpdate=false;
    if(!settledNow){rest=false;renderer.render(scene,cam);return}
    if(!rest){rest=true;heldP.copy(cam.position);heldQ.copy(cam.quaternion);ghost(true);renderer.shadowMap.needsUpdate=true;pass(false,()=>renderer.render(scene,cam));ghost(false);
      flat.width=renderer.domElement.width;flat.height=renderer.domElement.height;flatPen.drawImage(renderer.domElement,0,0)}
    renderer.shadowMap.needsUpdate=true;pass(true,()=>renderer.render(scene,cam))};
  let paused=false,settledNow=false,thinned=false,thinnedOf=null,beat3=0;
  function frame(now){
    if(ending.signal.aborted)return;raf=requestAnimationFrame(frame);
    if(now-last<30)return;ease(now-last); // a steady 30 pictures a second
    const dt=Math.max(0,Math.min((now-last)/1000,.25));last=now;time+=dt;U.uT.value=time;
    let walking=false,roaming=false;
    {const keys=keysHeld();walking=climb?climbOn(dt):errand(dt,keys);if(climb);else if(lane!==null)walking=march(dt);else if(!leg&&chosen&&mode==="road"&&!walking)walking=roaming=roam(dt)}
    if(!leg&&!climb&&onward&&chosen&&place<LAST&&happy()<.01&&(mode==="road"||!canSit())){along=Math.min(along+onward,GAP);if(still)leg={to:place,t:0,fresh:true};else{climb={to:place,along,phase:"lift",t:0};along=Math.max(0,along-onward)}onward=0}
    if(leg){leg.t+=dt*speed;const half=LEG/PACE;walking=true;
      if(leg.t<half){heading=null;if(place<LAST){const z=pos.z-PACE*dt*speed,x=pos.x+(trail(z)-pos.x)*Math.min(1,dt*1.2);pos.set(x,heightAt(x,z),z)}veil.style.opacity=sm(half-1.5,half-.15,leg.t)}
      else{if(place!==leg.to||leg.fresh){leg.fresh=false;arrive(leg.to)}const left=Math.max(0,LEG-(leg.t-half)*PACE);if(canSit()){walking=false;if(mode!=="seat")seatNow()}else put(place,left);veil.style.opacity=1-sm(half+1.1,half+2.7,leg.t);if(!left){leg=null;walking=false;const f=arrived;arrived=null;if(f)setTimeout(f)}}
      orbit*=1-Math.min(1,dt*2);tilt*=1-Math.min(1,dt*2)}
    if(waiting.length&&atRest())waiting.shift()();
    signs.visible=lane===null&&(near3||gaze>.3);
    joy.t+=dt;const glad=walking?0:happy();rain(dt);
    hiker.position.copy(pos);if(mode!=="road"&&gaze>.002){const c=spot(place),g=sm(0,1,gaze);hiker.position.set(pos.x+(c.x-pos.x)*g,pos.y+(heightAt(c.x,c.z)-pos.y)*g,pos.z+(c.z-pos.z)*g)}hiker.position.y+=drop;if(!still&&joy.p>.55)hiker.position.y+=Math.abs(Math.sin(joy.t*4.2))*.26*(joy.p-.35)*glad;
    const dir=place===LAST?0:Math.atan2(trail(pos.z-1)-pos.x,1);
    const face=mode==="seat"&&gaze<=.3?heading:!chosen||glad>.05||gaze>.3&&!climb?-(yaw+orbit)+(chosen?.12:0):talking&&!walking&&mode==="road"?-(yaw+orbit)+.25:heading!==null?heading:walking?Math.PI-dir:Math.PI-yaw+2.45;
    hiker.rotation.y+=Math.atan2(Math.sin(face-hiker.rotation.y),Math.cos(face-hiker.rotation.y))*Math.min(1,dt*(roaming?10:walking?7:3));
    talk+=((talking&&!walking?1:0)-talk)*Math.min(1,dt*7);close+=((talking&&!walking?1:glad>.05?.8:chosen?0:.85)-close)*(still?1:Math.min(1,dt*2.2));
    {const loud=talking&&level()>.1?1:0;voice+=(loud-voice)*Math.min(1,dt*(loud?12:2.2))}
    unpose();for(const k in people){const p=people[k];if(!p.mixer)continue;p.group.visible=shown.includes(k);p.group.position.x+=((chosen?0:p.x)-p.group.position.x)*(still?1:Math.min(1,dt*3));
      if(walking&&p.group.visible)p.mixer.update(dt*speed*(roaming?1.6:1.08)*(p.child?1.3:1));else p.mixer.setTime(p.standAt);p.upright(walking)}
    const want=SKY[sky],k=still?1:Math.min(1,dt*1.3);
    mood.top.lerp(want.top,k);mood.hor.lerp(want.hor,k);mood.sun.lerp(want.sun,k);["p","amb","st","el","az"].forEach(n=>mood[n]+=(want[n]-mood[n])*k);
    toSun.set(Math.sin(mood.az)*Math.cos(mood.el),Math.sin(mood.el),-Math.cos(mood.az)*Math.cos(mood.el));domeU.st.value=mood.st;
    const cov=cloudAt(toSun,time);mood.cov=cov;domeU.cov.value=cov;sun.color.copy(mood.sun);sun.intensity=mood.p*(1-cov*(.35+.4*mood.st));fly(time,pos,yaw,sky);sun.position.copy(pos).addScaledVector(toSun,45);sun.target.position.copy(pos);
    hemi.intensity=mood.amb*(1-cov*.22*mood.st);hemi.color.copy(mood.top).lerp(mood.hor,.55).multiplyScalar(1.15);
    scene.fog.color.copy(mood.hor).lerp(mood.top,.22);seaMat.color.copy(mood.hor).lerp(new THREE.Color(1,1,1),.4).multiplyScalar(1-mood.st*.45);
    veil.classList.toggle("on",veil.style.opacity>0);
    // the summit flag: waves run from the pole to the free end, stronger in a gust, and the folds catch the light
    const cloth=near.getObjectByName("cloth");if(cloth&&!still){const p=cloth.geometry.attributes.position,tint=cloth.geometry.attributes.color,gust=.75+.25*Math.sin(time*.9)+.2*Math.sin(time*2.3+1);
      for(let i=0;i<p.count;i++){const col=i%27,row=Math.floor(i/27),u=col/26,v=row/8,a=u*7.5-time*8+v*1.1,free=Math.pow(u,.8);
        p.setXYZ(i,-.625+1.25*u*(.93-.05*gust)+.03*free*Math.cos(a),.375-.75*v+.075*free*gust*Math.sin(a*.8+.6)-.16*u*u*(1.15-gust),.2*free*gust*Math.sin(a)+.05*free*Math.sin(a*2.1+v*3));const fold=1+.5*free*gust*Math.cos(a);tint.setXYZ(i,fold,fold,fold)}
      p.needsUpdate=tint.needsUpdate=true;cloth.geometry.computeVertexNormals()}
    drop=sitDown(sm(0,1,sit)*(1-sm(0,.3,gaze)),seatTop());celebrate(glad);if(glad<.01)speak(time);for(const k of shown)if(people[k].dress)people[k].dress();const a=yaw+orbit,dist=strip3?(cam.aspect<1?5.6:5.2):(cam.aspect<1?8.5:7.2)*(1-.5*close),e=(strip3?.05:.17)+tilt,cx=pos.x-Math.sin(a)*dist*Math.cos(e),cz=pos.z+Math.cos(a)*dist*Math.cos(e);
    const cy=Math.max(pos.y+1.05+Math.sin(e)*dist,heightAt(cx,cz)+.5);
    cam.position.set(cx,cy,cz);
    const turnAway=.5-.5*Math.cos(orbit),up=(pitch*(1-turnAway)-6*turnAway)/57.3-tilt;
    cam.lookAt(cx+Math.sin(a)*Math.cos(up)*10,cy+Math.sin(up)*10,cz-Math.cos(a)*Math.cos(up)*10);
    // Progress lifts the camera, so the whole road is in the picture
    gaze+=((looking||aloft?1:0)-gaze)*(still?1:Math.min(1,dt*1.8));if(gaze>.002){const g=sm(0,1,gaze),q=cam.quaternion.clone();cam.position.lerp(V(orbit*-60,150,150),g);cam.lookAt(0,box.clientWidth>860?84:104,-175);const w=cam.quaternion.clone();cam.quaternion.copy(q).slerp(w,g)}
    {const g=sm(0,1,gaze);grow(g);hiker.scale.setScalar(1+g*12)}
    pin(time);riseLetters(time);lightUp();
    settledNow=settled();if(settledNow&&rest){cam.position.copy(heldP);cam.quaternion.copy(heldQ)}
    dome.position.copy(cam.position);
    cam.updateMatrixWorld();view.setFromProjectionMatrix(viewM.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));for(const p of patches)p.m.visible=view.intersectsSphere(p.ball);
    // shadows are redrawn while somebody moves, and only now and then otherwise
    if(walking||talk>.02||sit>0&&sit<1||!chosen||++calmFrames%12===0)renderer.shadowMap.needsUpdate=true;
    show();
    if(paused&&!waiting.length&&allHere()&&!leg&&!climb&&(rest||live)){cancelAnimationFrame(raf);raf=0} // a page covers the land: draw nothing
  }
  const wake=()=>{if(!raf&&!ending.signal.aborted)raf=requestAnimationFrame(frame)};
  raf=requestAnimationFrame(frame);
  return{
    pick(w,stage){pickWalker(w,stage);wake()},
    /** Stop drawing while another page covers the picture; it stays as it is. */
    pause(v){paused=v;wake()},
    onReady(f){if(allHere())f();else whenReady=f},
    /** Walk to a stop; `arrived` runs when the walker is really there. */
    goTo(i,done,part=0){
      if(i===place&&!leg){done();return}
      if(!still&&!leg&&!climb&&chosen&&lane===null&&i>place){joy.t=joy.len;arrived=done;climb={to:i,along:part*GAP,part,phase:"out",t:0};wake();return}
      arrived=done;along=part*GAP;
      if(leg)leg.to=i;else if(still){arrived=null;arrive(i);put(i,0);done()}else leg={to:i,t:0}},
    whenFree(run){waiting.push(run);wake();return()=>{waiting=waiting.filter(f=>f!==run)}},
    /** The round level signs over the road; from above they always show. */
    signs(on){near3=on;wake()},
    talk(v){talking=v},
    cheer(level,big){const p={A1:.35,A2:.45,B1:.6,B2:.75,C1:.9,C2:1}[level]||.45;Object.assign(joy,{t:0,len:big?6:3,p});if(big&&!still){party=0;pieces=Math.round(PIECES*p)}},
    sky(i){sky=i;wake()},mark(n,part){mark(n,part);wake()},look(v){looking=v},walkOn(m){onward+=m;wake()},
    /** The lessons page shows the learner in a strip at the top. */
    strip(v){if(v!==strip3){strip3=v;size();wake()}},
    /** Begin with the name on the screen, then walk up to this stop. */
    begin(i,part=0){climb=null;aloft=false;along=part*GAP;arrive(i);if(still)put(i,0);else{put(i,LEG);leg={to:i,t:LEG/PACE}}},
    /** Night on the road with seven lanterns; the learner stands at number `at`. C2 is the walk up to the summit. */
    lanterns(n,at){climb=null;aloft=false;lane=n;along=n===LAST?46:0;onward=0;leg=arrived=null;veil.style.opacity=0;const i=Math.min(n,LAST-1);arrive(i);put(i,0);buildLamps();stand(standZ(at));yaw=along16();pitch=9;hiker.rotation.y=Math.PI;
      signs.visible=false;study.forEach(g=>g.visible=false);size();light([],at)},
    light(lit,next){if(lane!==null)light(lit,next)},
    walkTo(k){if(lane!==null){goal=Math.min(pos.z,standZ(k));wake()}},
    /** Back to the daily road; follow it with begin(). */
    leave(){if(lane===null)return;lane=null;clearLamps();study.forEach(g=>g.visible=true);signs.visible=true;size();wake()},
    hold(k,v){held[k]=v},
    dispose(){ending.abort();cancelAnimationFrame(raf);watch.disconnect();whenReady=arrived=null;waiting=[];
      scene.traverse(o=>{if(o.geometry)o.geometry.dispose();[].concat(o.material||[]).forEach(m=>{if(m.map)m.map.dispose();m.dispose()})});
      grain.dispose();renderer.dispose();renderer.forceContextLoss();box.replaceChildren()}};
}
