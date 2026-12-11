import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree, useLoader } from "@react-three/fiber";
import { PerformanceMonitor } from "@react-three/drei";
import { EffectComposer, Bloom } from "@react-three/postprocessing";
import * as T from "three";
import { DDSLoader } from "three/examples/jsm/loaders/DDSLoader.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { mask, hall, emblem, fracture, dispose } from "./models";
import { progress } from "./story";
const smooth = T.MathUtils.smoothstep;
const vertex =
  "varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}";
const fragment = `
 varying vec2 v;
 uniform float t;
 uniform sampler2D worldMap;
 void main() {
   float angle = atan(v.y,v.x);
   float radius = length(v);
   float wrinkle = .032*sin(9.*angle+.7*sin(13.*angle+t)+t)+.013*sin(21.*angle-t);
   float distanceToRim = abs(radius-.57-wrinkle);
   float fire = .009/(distanceToRim+.006);
   float halo = exp(-distanceToRim*10.)*(.5+.5*cos(55.*radius+7.*angle-t*3.));
   float lens = 1.-smoothstep(.05,.6,radius);
   float theta = angle + lens*(1.35+.13*sin(t));
   vec2 uv = vec2(.57,.5)+vec2(cos(theta),sin(theta))*radius*(.55-.32*lens);
   vec3 world = texture2D(worldMap,uv).rgb;
   float split = abs(radius-.62-wrinkle*.8-.035*sin(angle*11.+t*.4));
   float filament = .002/(split+.004)*(.55+.45*sin(angle*4.-t));
   vec3 energy = vec3(.13,.83,.47)*(fire+halo*.32)+vec3(.54,.96,.78)*filament;
   float alpha = min(.98,fire+filament+halo*.36+lens*.95)*(1.-smoothstep(.8,1.,radius));
   gl_FragColor = vec4(world*lens*vec3(.27,.53,.44)+energy,alpha);
 }`;
function StandardFigure() {
  return <Figure tex={useLoader(T.TextureLoader, import.meta.env.BASE_URL + "art/figure.webp")} />;
}
function CompressedFigure() {
  return <Figure tex={useLoader(DDSLoader, import.meta.env.BASE_URL + "art/figure.dds")} />;
}
function OpeningFigure() {
  const gl = useThree((s) => s.gl);
  const [desktop] = useState(innerWidth >= 700);
  return gl.extensions.has("WEBGL_compressed_texture_s3tc_srgb") && desktop ? (
    <CompressedFigure />
  ) : (
    <StandardFigure />
  );
}
function Figure({ tex }: { tex: T.Texture }) {
  tex.colorSpace = T.SRGBColorSpace;
  const skin = useRef<T.MeshStandardMaterial>(null!);
  useFrame(() => {
    if (skin.current)
      skin.current.opacity = 1 - smooth(progress.value, 0.3, 0.82);
  });
  const geo = useMemo(() => {
    const g = new T.PlaneGeometry(1, 1, 160, 112),
      v = g.attributes.position,
      u = g.attributes.uv;
    for (let i = 0; i < v.count; i++) {
      const x = u.getX(i),
        y = 1 - u.getY(i),
        b = (cx: number, cy: number, rx: number, ry: number) =>
          Math.exp(-((x - cx) ** 2 / rx ** 2 + (y - cy) ** 2 / ry ** 2));
      const z =
        0.26 * b(0.48, 0.3, 0.13, 0.25) +
        0.17 * b(0.48, 0.31, 0.021, 0.085) +
        0.095 * b(0.43, 0.32, 0.03, 0.047) +
        0.095 * b(0.53, 0.32, 0.03, 0.047) +
        0.14 * b(0.5, 0.74, 0.32, 0.27) -
        0.09 * b(0.455, 0.26, 0.025, 0.02) -
        0.09 * b(0.51, 0.26, 0.025, 0.02);
      v.setZ(i, z);
    }
    g.computeVertexNormals();
    return g;
  }, []);
  useEffect(
    () => () => {
      geo.dispose();
      tex.dispose();
    },
    [geo, tex],
  );
  return (
    <mesh geometry={geo}>
      <meshStandardMaterial
        ref={skin}
        map={tex}
        onBeforeCompile={(shader) => {
          shader.fragmentShader = shader.fragmentShader.replace(
            "#include <map_fragment>",
            `#include <map_fragment>
            vec2 faceUV = (vMapUv - vec2(.483,.69)) / vec2(.095,.155);
            float face = exp(-dot(faceUV,faceUV));
            float key = smoothstep(.12,.56,vMapUv.x);
            vec3 grade = mix(vec3(.28,.41,.36),vec3(.49,.77,.59),key);
            grade = mix(grade,vec3(1.18,1.26,1.17),face);
            diffuseColor.rgb = pow(diffuseColor.rgb,vec3(1.07))*grade;
            `,
          );
        }}
        transparent
        alphaTest={0.025}
        roughness={0.8}
        metalness={0.05}
        envMapIntensity={0.16}
      />
    </mesh>
  );
}
type StageProps = { chapter: number; reduced: boolean; person: number };
function CharacterPortrait({
  person,
  reduced,
  pointer,
}: Pick<StageProps, "person" | "reduced"> & {pointer: React.RefObject<{x:number;y:number}>}) {
  const tex = useLoader(
    T.TextureLoader,
    [import.meta.env.BASE_URL + "art/thor-cut.webp", import.meta.env.BASE_URL + "art/cast1.webp", import.meta.env.BASE_URL + "art/cast2.webp"][person],
  );
  const group = useRef<T.Group>(null!);
  const surface = useRef<T.ShaderMaterial>(null!);
  const { size } = useThree();
  const uniforms = useMemo(
    () => ({ portrait: { value: tex }, fade: { value: 0 } }),
    [tex],
  );
  useFrame((_, dt) => {
    const mobile = size.width < 700;
    group.current.position.set(
      mobile ? 0 : (1.0 * size.width) / size.height,
      mobile ? 0.78 : 0.1,
      -0.2,
    );
    group.current.scale.setScalar(
      (mobile ? 2.55 : 4.05) * (person === 0 ? 1 : 0.88),
    );
    group.current.rotation.y = reduced ? 0 : -0.07 + pointer.current.x * 0.095;
    group.current.rotation.x = reduced ? 0 : pointer.current.y * 0.03;
    surface.current.uniforms.fade.value = reduced
      ? 1
      : Math.min(1, surface.current.uniforms.fade.value + dt * 2.3);
  });
  return (
    <group ref={group}>
      <mesh scale={[0.747, 1, 1]}>
        <planeGeometry args={[1, 1, 32, 32]} />
        <shaderMaterial
          ref={surface}
          transparent
          depthWrite={false}
          uniforms={uniforms}
          vertexShader={`varying vec2 v;void main(){v=uv;vec3 p=position;p.z=.09*(1.-4.*p.x*p.x);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`}
          fragmentShader={`varying vec2 v;uniform sampler2D portrait;uniform float fade;void main(){
        vec4 c=texture2D(portrait,v);
        float edge=smoothstep(0.,.19,v.x)*smoothstep(0.,.15,1.-v.x)*smoothstep(0.,.17,v.y)*smoothstep(0.,.06,1.-v.y);
        vec3 tone=pow(c.rgb,vec3(1.15))*mix(vec3(.68,.79,.81),vec3(1.13,1.10,1.03),v.x);
        gl_FragColor=vec4(tone,c.a*edge*fade);
      }`}
        />
      </mesh>
    </group>
  );
}
function World({ chapter, reduced, person }: StageProps) {
  const { gl, scene, camera, size } = useThree(),
    models = useMemo(() => [mask(), hall(), emblem(), fracture()], []),
    [helmet, room, logo, splinters] = models;
  const figure = useRef<T.Group>(null!),
    portal = useRef<T.Mesh>(null!),
    rocks = useRef<T.InstancedMesh>(null!),
    dust = useRef<T.Points>(null!),
    lamp = useRef<T.PointLight>(null!),
    ready = useRef(false);
  const worldMap = useLoader(T.TextureLoader, import.meta.env.BASE_URL + "art/ruins.webp");
  const stoneGrain = useLoader(T.TextureLoader, import.meta.env.BASE_URL + "art/stone-grain.webp");
  useEffect(() => {
    stoneGrain.wrapS = stoneGrain.wrapT = T.RepeatWrapping;
    stoneGrain.repeat.set(3, 5);
    room.traverse((o) => {
      if (o instanceof T.Mesh && o.material instanceof T.MeshStandardMaterial) {
        o.material.map = stoneGrain;
        o.material.bumpMap = stoneGrain;
        o.material.bumpScale = 0.046;
        o.material.needsUpdate = true;
      }
    });
  }, [room, stoneGrain]);
  const uniform = useMemo(
      () => ({ t: { value: 0 }, worldMap: { value: worldMap } }),
      [worldMap],
    ),
    dummy = useMemo(() => new T.Object3D(), []);
  const stars = useMemo(() => {
    let a = new Float32Array(360 * 3);
    for (let i = 0; i < a.length; i++)
      a[i] = ((Math.sin(i * 321.3 + 2) * 1246) % 1) * 10;
    return a;
  }, []);
  const pointer = useRef({ x: 0, y: 0 });
  useEffect(() => {
    const move = (e: PointerEvent) => {
      if (e.pointerType === "mouse") {
        pointer.current = {
          x: e.clientX / innerWidth - 0.5,
          y: e.clientY / innerHeight - 0.5,
        };
      }
    };
    window.addEventListener("pointermove", move);
    const gen = new T.PMREMGenerator(gl),
      env = new RoomEnvironment(),
      map = gen.fromScene(env);
    scene.environment = map.texture;
    return () => {
      window.removeEventListener("pointermove", move);
      scene.environment = null;
      env.dispose();
      map.dispose();
      gen.dispose();
      models.forEach(dispose);
    };
  }, [gl, scene, models]);
  useFrame(({ clock }, dt) => {
    const p = reduced ? chapter : progress.value,
      k = Math.floor(p),
      f = p - k,
      mobile = size.width < 700,
      t = reduced ? 0 : clock.elapsedTime,
      px = reduced ? 0 : pointer.current.x,
      py = reduced ? 0 : pointer.current.y;
    const explosion =
      k === 1 ? (reduced ? 0.63 : Math.sin(Math.PI * f) ** 1.2) : 0;
    const z =
      k === 1
        ? 6 - explosion * 0.85
        : k === 2
          ? 6 - f * 6.6
          : k === 4
            ? 5 - f * 5.8
            : 6;
    camera.position.set(
      px * 0.13 + (k === 1 ? explosion * 0.5 : 0),
      py * -0.07,
      z,
    );
    camera.rotation.set(0, 0, 0);
    const h = 2 * 6 * Math.tan(T.MathUtils.degToRad(40) / 2),
      width = (h * size.width) / size.height,
      x = mobile ? 0 : width * 0.205;
    figure.current.visible = k === 0 && p < 0.83;
    const heroScale = Math.max(width / 1.777, h) * (mobile ? 0.79 : 1.07);
    figure.current.scale.set(heroScale * 1.777, heroScale, 1);
    figure.current.position.set(
      mobile ? 0 : width * 0.22,
      mobile ? h * 0.06 : -0.08,
      -0.12 - p * 6,
    );
    figure.current.rotation.y = px * 0.052 + p * 0.26;
    helmet.visible = p > 0.26 && p < 2;
    helmet.position.set(x * (1 - explosion * 0.22), mobile ? 0.91 : 0, 0);
    helmet.rotation.set(
      0.04 + py * 0.04,
      -0.28 + px * 0.15 + explosion * 0.72,
      0,
    );
    helmet.scale.setScalar(
      (mobile ? 0.6 : 1.04) *
        (1 - explosion * 0.22) *
        smooth(p, 0.26, 0.83) *
        (1 - 0.8 * smooth(p, 1.89, 2)),
    );
    helmet.children.forEach((obj, i) => {
      const v = obj.userData.origin as T.Vector3;
      obj.position.copy(v);
      obj.position.x += v.x * explosion * 0.85;
      obj.position.y += v.y * explosion * 0.53;
      obj.position.z += (v.z * 2 + 0.35 * Math.sin(i * 7)) * explosion;
      obj.rotation.y = explosion * v.x * 0.39;
    });
    portal.current.visible = k === 2;
    portal.current.position.set(x * (1 - f), mobile ? 0.8 : 0, -0.2);
    portal.current.scale.setScalar(mobile ? 3 : 5.6);
    splinters.visible = k === 2;
    splinters.scale.setScalar(portal.current.scale.x / 6);
    splinters.position.copy(portal.current.position);
    splinters.rotation.set(
      0.09 * Math.sin(f * 3),
      0.19 * Math.cos(f * 4),
      t * 0.018 + f * 0.5,
    );

    (portal.current.material as T.ShaderMaterial).uniforms.t.value =
      t * 0.38 + f * 4;
    room.visible = k === 4;
    room.position.set(x * (1.4 - f * 0.4), mobile ? 0.72 : 0, 0);
    logo.visible = k === 5;
    logo.position.set(x, mobile ? 0.89 : 0.04, -0.24 + 0.24 * f);
    logo.scale.setScalar((mobile ? 0.62 : 1.01) * (1 + 0.12 * f));
    logo.rotation.y = -0.43 + 0.22 * f + px * 0.14 + Math.sin(t * 0.16) * 0.05;
    lamp.current.position.set(x + (k === 5 ? -1.5 : 2) + px * 2, 2 + py, 2);
    lamp.current.intensity =
      k === 4 ? 11 + 9 * Math.max(0, Math.sin(t * 2.3)) ** 20 : 9;
    rocks.current.visible = k === 2 || k === 5;
    for (let i = 0; i < (mobile ? 44 : 86) && rocks.current.visible; i++) {
      let a = i * 2.399 + t * 0.027 + f * 0.85,
        r = 1.5 + ((i * 1.72) % 4);
      dummy.position.set(
        x + Math.cos(a) * r,
        Math.sin(a) * r,
        -5 + ((i * 2.37) % 7),
      );
      dummy.rotation.set(a, i * 0.7 + t * 0.08, i);
      const s = 0.035 + ((i * 1.37) % 1) ** 3 * 0.24;
      dummy.scale.set(s * (0.4 + (i % 5) * 0.14), s * 0.36, s * 1.7);
      dummy.updateMatrix();
      rocks.current.setMatrixAt(i, dummy.matrix);
    }
    rocks.current.instanceMatrix.needsUpdate = true;
    dust.current.rotation.y = t * 0.009;
    dust.current.visible = k !== 3;
    if (!ready.current && dt >= 0) {
      ready.current = true;
      document.documentElement.dataset.scene = "ready";
    }
  });
  return (
    <>
      <fogExp2 attach="fog" args={["#0c1d16", 0.04]} />
      <ambientLight intensity={1.1} />
      <directionalLight
        position={[-3, 6, 6]}
        intensity={2.3}
        color="#f0f1da"
        castShadow
      />
      <directionalLight position={[4, 1, -2]} intensity={3} color="#82df9e" />
      <pointLight ref={lamp} color="#5dff9d" distance={20} />
      <group ref={figure}>
        <OpeningFigure />
      </group>
      {chapter === 3 && (
        <Suspense fallback={null}>
          <CharacterPortrait key={person} person={person} reduced={reduced} pointer={pointer}/>
        </Suspense>
      )}
      {models.map((m, i) => (
        <primitive object={m} key={i} />
      ))}
      <mesh ref={portal}>
        <planeGeometry />
        <shaderMaterial
          vertexShader={vertex}
          fragmentShader={fragment}
          uniforms={uniform}
          transparent
          depthWrite={false}
          blending={T.NormalBlending}
        />
      </mesh>
      <instancedMesh
        ref={rocks}
        args={[undefined, undefined, size.width < 700 ? 44 : 86]}
      >
        <icosahedronGeometry args={[1, 0]} />
        <meshStandardMaterial
          color="#3e4843"
          metalness={0.7}
          roughness={0.43}
        />
      </instancedMesh>
      <points ref={dust}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[stars, 3]} />
        </bufferGeometry>
        <pointsMaterial
          color="#83d99d"
          size={0.012}
          transparent
          opacity={0.6}
        />
      </points>
    </>
  );
}
export default function Stage(props: StageProps) {
  const [failed, fail] = useState(false),
    [quality, setQuality] = useState(innerWidth < 700 ? 1 : 1.35),
    [hidden, hide] = useState(document.hidden);
  useEffect(() => {
    const vis = () => hide(document.hidden);
    document.addEventListener("visibilitychange", vis);
    return () => document.removeEventListener("visibilitychange", vis);
  }, []);
  return failed ? null : (
    <div className="stage">
      <Canvas
        shadows={quality > 1 && props.chapter === 4}
        camera={{ fov: 40, position: [0, 0, 6] }}
        gl={{
          alpha: true,
          antialias: true,
          powerPreference: "high-performance",
        }}
        dpr={quality}
        frameloop={hidden ? "never" : props.reduced ? "demand" : "always"}
        onCreated={({ gl }) => {
          gl.setClearColor(0, 0);
          gl.domElement.addEventListener(
            "webglcontextlost",
            () => {
              document.documentElement.dataset.scene = "fallback";
              fail(true);
            },
            { once: true },
          );
        }}
      >
        <World {...props} />
        <PerformanceMonitor onDecline={() => setQuality(0.85)} />
        {quality > 1 && props.chapter === 2 && (
          <EffectComposer multisampling={0}>
            <Bloom luminanceThreshold={0.65} intensity={0.45} />
          </EffectComposer>
        )}
      </Canvas>
    </div>
  );
}
