import { useEffect, useRef, type RefObject } from "react";
import "./scene.css";

const VERTEX = "attribute vec2 a;varying vec2 v;void main(){v=a;gl_Position=vec4(a,0.,1.);}";

/** Ribbons of light round a dark glass sphere. `L` is how loud Lumi is. */
const FRAGMENT = `precision highp float;varying vec2 v;uniform float t,L;
    vec3 dirOf(float a,float b){return vec3(cos(a)*cos(b),sin(b),sin(a)*cos(b));}
    vec3 ribbons(vec3 n){vec3 c=vec3(0.);for(int i=0;i<5;i++){float k=float(i);
      vec3 a=dirOf(t*(.32+.07*k)+k*1.9,.9*sin(t*.23+k*2.3)),b=dirOf(k*2.7-t*.41,.7*cos(t*.31+k));
      float f=dot(n,a)+(.24+.12*L)*sin(dot(n,b)*2.6+t*(.8+.5*L)+k*1.3)+.05*sin(dot(n,b)*7.-t*1.7);
      float d=abs(f),lit=pow(.5+.5*sin(dot(n,b)*2.4+t*.9+k*2.1),1.6);
      c+=(vec3(.75,.92,1.)*pow(.010/(d+.010),1.5)+vec3(.10,.42,1.)*.34*exp(-d*13.)+vec3(.05,.2,.9)*.16*smoothstep(.0,.5,f)*exp(-f*2.5))*(.18+1.1*lit);}
      return c;}
    void main(){vec2 p=v*1.42;float r=length(p);vec3 c=vec3(0.);float al=0.;
      if(r<1.){float z=sqrt(1.-r*r);vec3 n=vec3(p,z);c=ribbons(n)+.38*ribbons(vec3(p,-z));
        c+=vec3(.16,.48,1.)*pow(r,9.)*(.75+.6*L)+vec3(.6,.85,1.)*pow(r,46.)*.8;c+=vec3(.01,.035,.13);c*=.26+1.5*L;al=.86*smoothstep(1.,.985,r);c*=smoothstep(1.,.985,r);}
      float o=max(r-.985,0.),h=(exp(-o*9.)*.55+exp(-o*4.)*.22)*(.04+1.5*L)*smoothstep(1.42,1.02,r)*step(.985,r);
      c+=vec3(.2,.55,1.)*h;al=max(al,h*.75);c=1.-exp(-c*1.35);gl_FragColor=vec4(c,clamp(max(al,max(c.r,c.b)*.9),0.,1.));}`;

/** Lumi as a glass ball: dark and quiet, and full of moving light only while
 * Lumi is speaking. */
export default function LightBall({ levelRef }: { levelRef: RefObject<number> }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const gl = canvasRef.current?.getContext("webgl", { premultipliedAlpha: true });
    if (!gl) return; // the button behind it still shows its own round shape
    const program = gl.createProgram();
    for (const [type, source] of [
      [gl.VERTEX_SHADER, VERTEX],
      [gl.FRAGMENT_SHADER, FRAGMENT],
    ] as const) {
      const shader = gl.createShader(type);
      if (!shader) return;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.bindAttribLocation(program, 0, "a");
    gl.linkProgram(program);
    gl.useProgram(program);
    const corners = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, corners);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const timeAt = gl.getUniformLocation(program, "t");
    const levelAt = gl.getUniformLocation(program, "L");

    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0;
    let last = performance.now();
    let time = 0;
    let glow = 0;
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      const voice = levelRef.current ?? 0;
      // Dark and slow needs few pictures; moving light needs more.
      if (now - last < (voice > 0.1 || glow > 0.02 ? 30 : 120)) return;
      const dt = Math.max(0, Math.min((now - last) / 1000, 0.13));
      last = now;
      const target = voice > 0.1 ? Math.min(1, 0.45 + voice * 0.7) : 0;
      glow += (target - glow) * Math.min(1, dt * (target > glow ? 12 : 3));
      time += dt * (calm ? 0.1 : 0.14 + glow * 2.1);
      gl.uniform1f(timeAt, time);
      gl.uniform1f(levelAt, glow);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      gl.deleteBuffer(corners);
      gl.deleteProgram(program);
    };
  }, [levelRef]);

  return <canvas ref={canvasRef} width={260} height={260} aria-hidden="true" className="lt-ball" />;
}
