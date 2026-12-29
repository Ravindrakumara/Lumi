/* The birds of the 3D world, used on the home road and in the level test. */
import * as THREE from "three";

const V=(x,y,z)=>new THREE.Vector3(x,y,z);

/** Adds the birds. Call the result for every picture: seconds, centre, direction, time of day (0 morning ... 4 night). */
export function addBirds(scene,{lin,rnd,sm}){
  // Every time of day has its own birds: small songbirds in the morning, parrots by day, eagles and white egrets
  // in the afternoon, geese flying home at sunset, bats and an owl at night.
  const wing=pts=>{const g=new THREE.ShapeGeometry(new THREE.Shape(pts.map(p=>new THREE.Vector2(...p))));g.rotateX(Math.PI/2);return g};
  const batWing=wing([[0,.13],[.34,.3],[.62,.24],[1,-.04],[.78,-.02],[.66,-.24],[.5,-.08],[.34,-.3],[.2,-.12],[0,-.2]]),
    birdWing=wing([[0,.12],[.36,.2],[.72,.1],[1.05,-.1],[.7,-.08],[.34,-.12],[0,-.14]]);
  const BIRDS=[ // colours, how many, size, speed around, wing beats, how much they glide
    {of:[0x2f7fd0,0xe2643a,0xf0bd3c],n:9,big:.5,go:.34,beat:13,glide:.2},
    {of:[0x2f9e44,0xd63a2f,0x2f7fd0,0xf0bd3c],n:8,big:.72,go:.28,beat:9,glide:.3},
    {of:[0x5a3a20],n:2,big:1.7,go:.13,beat:3,glide:.85,high:2.5},{of:[0xf8f5ec],n:5,big:.9,go:.2,beat:5,glide:.4},
    {of:[0x2c2433],n:9,big:.85,beat:6,glide:0,geese:true},
    {of:[0x1c1720],n:7,big:.5,go:.55,beat:19,glide:0,bat:true},{of:[0x4a4038],n:1,big:.95,go:.16,beat:5,glide:.6,owl:true}],WHEN=[0,1,2,2,3,4,4];
  const flock=[];BIRDS.forEach((B,b)=>{for(let j=0;j<B.n;j++){const i=flock.length,{bat,owl}=B,g=new THREE.Group(),m=new THREE.MeshLambertMaterial({color:lin(B.of[j%B.of.length]),side:THREE.DoubleSide,fog:false});
    const body=new THREE.Mesh(new THREE.SphereGeometry(1,12,8),m);body.scale.set(owl?.15:.09,owl?.14:.08,owl?.34:.22);g.add(body);
    if(bat)[-1,1].forEach(k=>{const e=new THREE.Mesh(new THREE.ConeGeometry(.035,.12,6),m);e.position.set(k*.05,.1,.17);g.add(e)});
    else{const t=new THREE.Mesh(new THREE.ConeGeometry(.12,.3,3),m);t.rotation.x=Math.PI/2;t.position.z=-.38;g.add(t)}
    if(B.geese){const neck=new THREE.Mesh(new THREE.CylinderGeometry(.03,.05,.34,6),m);neck.rotation.x=Math.PI/2;neck.position.z=.34;g.add(neck)}
    const wings=[1,-1].map(k=>{const p=new THREE.Group();p.add(new THREE.Mesh(bat?batWing:birdWing,m));p.scale.x=k;g.add(p);return p});
    g.scale.setScalar(B.big*(B.geese?1:.85+rnd(i+5)*.35));g.visible=false;scene.add(g);flock.push({g,wings,B,j,at:WHEN[b],s:rnd(i+91)*50})}});
  const fly=(t,c,a,sky)=>flock.forEach((f,i)=>{const B=f.B;f.g.visible=f.at===sky;if(!f.g.visible)return;
    const row=Math.ceil(f.j/2),arm=f.j%2?1:-1,q=u=>{let x,y,z;
      if(B.geese){x=(u*2.6+6)%48-14-row*1.5;z=29+arm*row*1.2;y=13+Math.sin(u*.5+row)*.2}
      else{const v=u*B.go+f.s,wide=B.owl||B.high?17:9+i%4*3;
        x=Math.sin(v)*wide+(B.bat?Math.sin(v*3.7+i)*1.6:0);z=17+i%3*5+Math.cos(v*.8+i)*7;y=(B.bat||B.owl?5.2:7.6)+(B.high||0)+i%4*1.1+Math.sin(v*1.7)*1.3+(B.bat?Math.sin(v*5.3)*.7:0)}
      return V(c.x+Math.cos(a)*x+Math.sin(a)*z,c.y+y,c.z+Math.sin(a)*x-Math.cos(a)*z)};
    const p=q(t),n=q(t+.08);f.g.position.copy(p);f.g.rotation.set(0,Math.atan2(n.x-p.x,n.z-p.z),0);
    const beat=B.bat?Math.sin(t*B.beat+i*2)*.75+.15:Math.sin(t*B.beat+(B.geese?row*.7:i))*.55*sm(B.glide*2-1.3,B.glide*2-.6,Math.sin(t*.7+i*2))+.12;
    f.wings[0].rotation.z=beat;f.wings[1].rotation.z=-beat});
  fly.groups=flock.map(f=>f.g);
  return fly;
}
