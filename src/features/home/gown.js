/* A gown for the girl child: the model itself wears a T-shirt and trousers. The
 * skirt is one cloth tube, laid again around the hips and knees for every
 * picture, so it swings when she walks and folds over her lap when she sits. */
import * as THREE from "three";

const AROUND=56,DOWN=14;

/** `parts` are the bones by name. Call the result after the pose is set. */
export function addGown(group,parts){
  const need=["LThigh","RThigh","LCalf","RCalf","LFoot","RFoot","spine"];if(need.some(n=>!parts[n]))return()=>{};
  const at=new Float32Array(AROUND*(DOWN+1)*3),paint=new Float32Array(at.length),index=[];
  const cloth=new THREE.Color(0xc40fb8).convertSRGBToLinear(),white=new THREE.Color(0xfff4fb).convertSRGBToLinear();
  for(let j=0;j<=DOWN;j++)for(let i=0;i<AROUND;i++){(j===DOWN||j===0?white:cloth).toArray(paint,(j*AROUND+i)*3);
    if(j<DOWN){const a=j*AROUND+i,b=j*AROUND+(i+1)%AROUND;index.push(a,a+AROUND,b,b,a+AROUND,b+AROUND)}}
  const geo=new THREE.BufferGeometry();geo.setAttribute("position",new THREE.BufferAttribute(at,3));geo.setAttribute("color",new THREE.BufferAttribute(paint,3));geo.setIndex(index);
  const skirt=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.85,side:THREE.DoubleSide}));
  skirt.castShadow=skirt.receiveShadow=true;skirt.frustumCulled=false;group.add(skirt);
  const P=Object.fromEntries(need.map(n=>[n,new THREE.Vector3()])),v=()=>new THREE.Vector3(),
    s=v(),hip=v(),knee=v(),foot=v(),up=v(),thigh=v(),calf=v(),front=v(),lap=v(),shin=v(),mid=v(),out=v(),knees=v(),feet=v(),leg=v();
  // waist, hips, knees, hem: how far down the cloth, half its width and half its depth (thigh lengths)
  const HIPS=.25,KNEES=.68,mix=(a,b,k)=>a+(b-a)*k,ease=k=>k*k*(3-2*k);
  return()=>{
    group.updateWorldMatrix(true,true);for(const n of need)group.worldToLocal(parts[n].getWorldPosition(P[n]));
    hip.addVectors(P.LThigh,P.RThigh).multiplyScalar(.5);knee.addVectors(P.LCalf,P.RCalf).multiplyScalar(.5);foot.addVectors(P.LFoot,P.RFoot).multiplyScalar(.5);
    s.subVectors(P.RThigh,P.LThigh).normalize();up.subVectors(P.spine,hip).normalize();thigh.subVectors(knee,hip).normalize();calf.subVectors(foot,knee).normalize();
    front.crossVectors(up,s).normalize();lap.crossVectors(s,thigh).normalize();shin.crossVectors(s,calf).normalize();
    const long=hip.distanceTo(knee);
    // each side goes with its own knee and foot, forward and back only
    knees.subVectors(P.RCalf,P.LCalf).multiplyScalar(.4);knees.addScaledVector(s,-knees.dot(s));feet.subVectors(P.RFoot,P.LFoot).multiplyScalar(.3);feet.addScaledVector(s,-feet.dot(s));
    for(let j=0;j<=DOWN;j++){const t=j/DOWN;let wide,deep,a1=0,a2=0;
      if(t<HIPS){const k=t/HIPS;mid.copy(hip).addScaledVector(up,(1-k)*long*.42);out.copy(front);wide=mix(.36,.5,ease(k));deep=mix(.29,.42,ease(k))}
      else if(t<KNEES){const k=(t-HIPS)/(KNEES-HIPS);mid.lerpVectors(hip,knee,k);out.copy(front).lerp(lap,ease(Math.min(1,k*2)));if(k>.6)out.lerp(shin,(k-.6)*1.25);wide=mix(.5,.62,k);deep=mix(.42,.46,k);a1=k}
      else{const k=(t-KNEES)/(1-KNEES);mid.copy(knee).addScaledVector(calf,k*long*.5);out.copy(lap).lerp(shin,.5+.5*Math.min(1,k*2));wide=mix(.62,.7,k);deep=mix(.46,.54,k);a1=1-k;a2=k}
      out.normalize();
      for(let i=0;i<AROUND;i++){const a=i/AROUND*Math.PI*2,c=Math.cos(a),n=Math.sin(a),fold=(1+Math.sin(a*14)*.045*Math.max(0,t-HIPS))*long;
        leg.copy(mid).addScaledVector(s,c*wide*fold).addScaledVector(out,n*deep*fold).addScaledVector(knees,c*a1).addScaledVector(feet,c*a2);
        leg.toArray(at,(j*AROUND+i)*3)}}
    geo.attributes.position.needsUpdate=true;geo.computeVertexNormals()};
}
