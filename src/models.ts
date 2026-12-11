import * as T from "three";
type Pair = [number, number];
function metal(color: number, roughness = 0.32, metalness = 0.88) {
  const mat = new T.MeshStandardMaterial({ color, roughness, metalness });
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader =
      "varying vec3 metalPosition;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nmetalPosition=position;",
      );
    shader.fragmentShader =
      "varying vec3 metalPosition;\n" +
      shader.fragmentShader.replace(
        "#include <roughnessmap_fragment>",
        `#include <roughnessmap_fragment>
    float grain=fract(sin(dot(floor(metalPosition*250.),vec3(12.98,78.23,48.92)))*4375.85);
    float marks=smoothstep(.94,1.,sin(metalPosition.y*97.+sin(metalPosition.x*2.3)*2.))*smoothstep(.05,.8,grain);
    roughnessFactor=clamp(roughnessFactor+.045*grain+.07*marks,.09,.95);
    diffuseColor.rgb*=.89+.066*grain+.016*marks;`,
      );
  };
  return mat;
}
function polygon(points: Pair[], depth: number) {
  const s = new T.Shape();
  points.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  s.closePath();
  return new T.ExtrudeGeometry(s, {
    depth,
    bevelEnabled: true,
    bevelSize: 0.025,
    bevelThickness: 0.025,
    bevelSegments: 3,
    steps: 1,
  });
}
function mesh(g: T.BufferGeometry, m: T.Material, x = 0, y = 0, z = 0) {
  const o = new T.Mesh(g, m);
  o.position.set(x, y, z);
  o.castShadow = true;
  o.receiveShadow = true;
  return o;
}
export function mask() {
  const root = new T.Group(),
    silver = metal(0xb0bab6),
    iron = metal(0x303636, 0.53),
    gold = metal(0x8d7950),
    black = metal(0x111b16, 0.43),
    green = new T.MeshStandardMaterial({
      color: 0x204b36,
      emissive: 0x39d88c,
      emissiveIntensity: 0.9,
    });
  const depth = (x: number, y: number) => 0.38 - 0.39 * x * x - 0.12 * y * y;
  function plate(points: Pair[], m: T.Material, z = 0) {
    const g = polygon(points, 0.075);
    const a = g.attributes.position;
    for (let i = 0; i < a.count; i++)
      a.setZ(i, a.getZ(i) + depth(a.getX(i), a.getY(i)) + z);
    g.computeVertexNormals();
    g.computeBoundingBox();
    const c = g.boundingBox!.getCenter(new T.Vector3());
    g.translate(-c.x, -c.y, -c.z);
    const part = mesh(g, m, c.x, c.y, c.z);
    root.add(part);
  }
  for (const side of [-1, 1]) {
    const sym = (a: Pair[], m: T.Material = silver, z = 0) =>
      plate(
        a.map(([x, y]) => [side * x, y]),
        m,
        z,
      );
    sym(
      [
        [0.02, 1.52],
        [0.54, 1.44],
        [0.89, 1.13],
        [0.93, 0.64],
        [0.52, 0.71],
        [0.08, 0.5],
      ],
      silver,
    );
    sym(
      [
        [0.02, 0.52],
        [0.52, 0.73],
        [0.98, 0.64],
        [0.91, 0.39],
        [0.51, 0.43],
        [0.14, 0.27],
      ],
      silver,
      0.06,
    );
    sym(
      [
        [0.13, 0.22],
        [0.48, 0.39],
        [0.84, 0.35],
        [0.74, 0.19],
        [0.4, 0.13],
      ],
      black,
      -0.02,
    );
    sym(
      [
        [0.27, 0.215],
        [0.47, 0.29],
        [0.76, 0.29],
        [0.56, 0.235],
      ],
      green,
      0.005,
    );
    sym(
      [
        [0.12, 0.14],
        [0.48, 0.11],
        [0.9, 0.29],
        [0.93, -0.08],
        [0.61, -0.42],
        [0.23, -0.33],
      ],
      silver,
    );
    sym(
      [
        [0.95, 0.33],
        [1.04, 0.14],
        [0.95, -0.65],
        [0.67, -1.03],
        [0.62, -0.49],
        [0.94, -0.05],
      ],
      iron,
    );
    sym(
      [
        [0.22, -0.4],
        [0.59, -0.52],
        [0.64, -1.08],
        [0.34, -1.4],
        [0.13, -1.32],
        [0.18, -0.94],
      ],
      silver,
    );
    sym(
      [
        [0.035, 0.49],
        [0.13, 0.24],
        [0.2, -0.25],
        [0.13, -0.37],
        [0.015, -0.29],
      ],
      silver,
      0.19,
    );
    for (const [x, y] of [
      [0.81, 0.54],
      [0.79, -0.02],
      [0.48, -0.6],
      [0.45, 1.27],
      [0.31, -1.19],
    ])
      root.add(
        mesh(
          new T.SphereGeometry(0.044, 12, 8),
          gold,
          x * side,
          y,
          depth(x, y) + 0.11,
        ),
      );
  }
  plate(
    [
      [-0.19, -0.38],
      [0.19, -0.38],
      [0.29, -0.51],
      [0.22, -0.61],
      [-0.22, -0.61],
      [-0.29, -0.51],
    ],
    silver,
    0.05,
  );
  for (let i = -3; i <= 3; i++)
    root.add(
      mesh(new T.BoxGeometry(0.047, 0.38, 0.12), iron, i * 0.074, -0.8, 0.42),
    );
  plate(
    [
      [-0.28, -1.01],
      [0.28, -1.01],
      [0.29, -1.33],
      [0, -1.53],
      [-0.29, -1.33],
    ],
    silver,
    0.03,
  );
  const skull = mesh(new T.SphereGeometry(1, 40, 28), black, 0, 0.05, -0.32);
  skull.scale.set(0.83, 1.27, 0.46);
  root.add(skull);
  const chassis = new T.Group();
  const conduit = (
    points: number[][],
    radius: number,
    material: T.Material,
  ) => {
    const curve = new T.CatmullRomCurve3(
      points.map(([x, y, z]) => new T.Vector3(x, y, z)),
    );
    chassis.add(
      mesh(new T.TubeGeometry(curve, 16, radius, 6, false), material),
    );
  };
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const x = side * (0.29 + 0.075 * i);
      conduit(
        [
          [x, 0.88 - i * 0.02, -0.04],
          [x * 0.86, 0.53, 0.13],
          [side * 0.7, 0.06, 0.12],
          [side * (0.49 + 0.052 * i), -0.55, 0.14],
          [side * 0.29, -1.09, -0.03],
        ],
        0.015,
        i % 2 ? iron : gold,
      );
    }
    for (let j = 0; j < 3; j++) {
      const ring = mesh(
        new T.TorusGeometry(0.135 - j * 0.033, 0.018, 8, 32),
        j === 1 ? iron : gold,
        side * 0.39,
        0.25,
        0.15 + j * 0.02,
      );
      chassis.add(ring);
    }
    chassis.add(
      mesh(
        new T.SphereGeometry(0.049, 16, 10),
        green,
        side * 0.39,
        0.25,
        0.209,
      ),
    );
  }
  for (let j = 0; j < 9; j++) {
    const y = -0.15 - j * 0.09,
      w = 0.35 - 0.014 * j;
    conduit(
      [
        [-w, y - 0.025, 0.11],
        [0, y, 0.21],
        [w, y - 0.025, 0.11],
      ],
      0.018,
      j % 3 === 0 ? gold : iron,
    );
  }
  root.add(chassis);
  for (let i = 0; i < 8; i++) {
    const c = mesh(
      new T.TorusGeometry(0.58 + i * 0.023, 0.023, 6, 48),
      i % 2 ? gold : iron,
      0,
      -0.12,
      -0.24 - i * 0.065,
    );
    root.add(c);
  }
  root.children.forEach((o) => (o.userData.origin = o.position.clone()));
  return root;
}
export function hall() {
  const root = new T.Group(),
    stone = metal(0x3e4b47, 0.65, 0.44),
    trim = metal(0x807654),
    obsidian = metal(0x293430, 0.23),
    glass = new T.MeshStandardMaterial({
      color: 0x15372b,
      emissive: 0x1c7047,
      emissiveIntensity: 0.7,
    });
  const box = (
    x: number,
    y: number,
    z: number,
    a: number,
    b: number,
    c: number,
    m: T.Material,
  ) => root.add(mesh(new T.BoxGeometry(a, b, c), m, x, y, z));
  box(0, -2.5, -3, 12, 0.2, 28, obsidian);
  for (let k = 0; k < 5; k++) {
    const z = 4 - k * 3.3;
    for (const side of [-1, 1]) {
      box(side * 3.6, -0.2, z, 0.5, 4.7, 0.55, stone);
      for (const dx of [-0.19, 0, 0.19]) {
        root.add(
          mesh(
            new T.CylinderGeometry(0.12, 0.17, 4.4, 8),
            stone,
            side * 3.6 + dx,
            -0.16,
            z + 0.3,
          ),
        );
      }
      box(side * 3.6, -2.18, z, 0.84, 0.38, 0.89, obsidian);
      box(side * 3.6, 1.97, z, 0.74, 0.16, 0.8, trim);
      for (let j = 0; j < 3; j++) {
        const curve = new T.QuadraticBezierCurve3(
          new T.Vector3(side * (3.6 - j * 0.1), 2, z + j * 0.08),
          new T.Vector3(side * 3.4, 4.1, z),
          new T.Vector3(0, 5.7 - j * 0.13, z),
        );
        root.add(
          mesh(
            new T.TubeGeometry(curve, 16, 0.12, 6, false),
            j === 1 ? trim : stone,
          ),
        );
      }
      box(side * 3.6, 0.8, z - 1.4, 0.09, 4, 0.35, glass);
    }
  }
  for (let k = 0; k < 5; k++)
    box(0, -2.27 + k * 0.15, -7, 4.8 - k * 0.46, 0.19, 4.5 - k * 0.45, stone);
  const back = mesh(
    polygon(
      [
        [-0.84, -1.42],
        [0.84, -1.42],
        [0.8, 0.28],
        [0.54, 0.91],
        [0, 1.75],
        [-0.54, 0.91],
        [-0.8, 0.28],
      ],
      0.18,
    ),
    obsidian,
    0,
    0,
    -7.54,
  );
  root.add(back);
  for (const side of [-1, 1]) {
    const rail = new T.CatmullRomCurve3([
      new T.Vector3(side * 0.65, -1, -7.3),
      new T.Vector3(side * 0.68, 0.25, -7.3),
      new T.Vector3(0, 1.6, -7.3),
    ]);
    root.add(mesh(new T.TubeGeometry(rail, 16, 0.065, 8, false), trim));
    for (let i = 0; i < 3; i++) {
      const light = new T.MeshBasicMaterial({
        color: 0x77dba1,
        opacity: 0.022,
        transparent: true,
        depthWrite: false,
        side: T.DoubleSide,
        blending: T.AdditiveBlending,
      });
      const ray = mesh(
        new T.ConeGeometry(0.42, 6.4, 18, 1, true),
        light,
        side * 2.3,
        0.24,
        -3 * i,
      );
      ray.rotation.z = -side * 0.52;
      root.add(ray);
    }
  }
  const upholstery = metal(0x123d2c, 0.87, 0.06);
  box(0, -0.87, -6.95, 1.7, 0.21, 1.44, trim);
  box(0, -0.72, -6.94, 1.43, 0.16, 1.29, upholstery);
  for (const side of [-1, 1]) {
    for (const z of [-7.46, -6.4]) {
      const leg = mesh(
        new T.CylinderGeometry(0.105, 0.16, 0.77, 6),
        obsidian,
        side * 0.68,
        -1.25,
        z,
      );
      root.add(leg);
      root.add(
        mesh(
          new T.CylinderGeometry(0.16, 0.13, 0.08, 8),
          trim,
          side * 0.68,
          -1.58,
          z,
        ),
      );
    }
    box(side * 0.77, -0.49, -6.43, 0.14, 0.48, 0.15, trim);
    box(side * 0.77, -0.23, -6.98, 0.21, 0.16, 1.38, obsidian);
    root.add(
      mesh(new T.OctahedronGeometry(0.16), trim, side * 0.77, -0.2, -6.27),
    );
    for (let j = 0; j < 3; j++) {
      const x = side * (0.12 + j * 0.195),
        height = 1.35 - j * 0.26;
      const flute = mesh(
        new T.CylinderGeometry(0.025, 0.044, height + 1, 7),
        trim,
        x,
        (height - 1) * 0.5,
        -7.29,
      );
      root.add(flute);
    }
  }
  root.add(
    mesh(
      polygon(
        [
          [-0.52, -0.74],
          [0.52, -0.74],
          [0.52, 0.41],
          [0, 1.25],
          [-0.52, 0.41],
        ],
        0.07,
      ),
      upholstery,
      0,
      0,
      -7.38,
    ),
  );
  for (let k = -4; k <= 4; k++) {
    const h = 3.5 - Math.abs(k) * 0.33;
    box(k * 0.2, -1.6 + h / 2, -7.7, 0.17, h, 0.18, trim);
    root.add(
      mesh(new T.ConeGeometry(0.12, 0.55, 4), trim, k * 0.2, -1.32 + h, -7.7),
    );
  }
  return root;
}
export function emblem() {
  const g = new T.Group(),
    m = metal(0xb5b7ac, 0.24);
  g.add(mesh(new T.TorusGeometry(1.16, 0.11, 8, 90), m, 0, 0, -0.14));
  const bevel = metal(0x6b6447, 0.34);
  const live = new T.MeshBasicMaterial({ color: 0x7df6b1 });
  for (let i = 0; i < 12; i++) {
    const arc = mesh(
      new T.TorusGeometry(1.28, 0.015, 5, 20, 0.4),
      bevel,
      0,
      0,
      -0.14,
    );
    arc.rotation.z = (i * Math.PI) / 6;
    g.add(arc);
    const current = mesh(
      new T.TorusGeometry(1.255, 0.009, 5, 16, 0.13 + (i % 4) * 0.065),
      live,
      0,
      0,
      -0.11,
    );
    current.rotation.z = arc.rotation.z + 0.04;
    g.add(current);
  }
  const seam = (points: number[][]) => {
    const curve = new T.CurvePath<T.Vector3>();
    for (let i = 1; i < points.length; i++)
      curve.add(
        new T.LineCurve3(
          new T.Vector3(...points[i - 1]),
          new T.Vector3(...points[i]),
        ),
      );
    g.add(mesh(new T.TubeGeometry(curve, 32, 0.009, 4, false), live));
  };
  seam([
    [0.12, 1.27, 0.217],
    [0.25, 1.07, 0.217],
    [0.22, 0.97, 0.217],
    [0.38, 0.73, 0.217],
    [0.32, 0.61, 0.217],
    [0.55, 0.37, 0.217],
  ]);
  seam([
    [0.3, 0.85, 0.218],
    [0.4, 0.89, 0.218],
    [0.54, 0.77, 0.218],
  ]);
  g.add(
    mesh(
      polygon(
        [
          [-1.31, -1.4],
          [-0.88, -1.4],
          [0.12, 0.68],
          [0.12, -0.19],
          [-0.24, -0.19],
          [-0.46, -0.58],
          [0.12, -0.58],
          [0.12, -0.88],
          [0.82, -0.38],
          [0.58, -0.24],
          [0.58, 1.53],
          [0.1, 1.53],
        ],
        0.19,
      ),
      m,
    ),
  );
  return g;
}
export function fracture() {
  const root = new T.Group();
  const vein = new T.MeshBasicMaterial({
    color: 0x91f9c5,
    transparent: true,
    opacity: 0.68,
    depthWrite: false,
  });
  const edge = metal(0x376e5a, 0.2, 0.82);
  for (let i = 0; i < 31; i++) {
    const start = i * 2.39996,
      ring = i % 4;
    const radius = 1.72 + ring * 0.11,
      arc = 0.08 + 0.37 * ((i * 1.71) % 1);
    const points = Array.from({ length: 12 }, (_, j) => {
      const a = start + (arc * j) / 11,
        r = radius + 0.07 * Math.sin(9 * a) + 0.035 * Math.sin(22 * a + i);
      return new T.Vector3(
        Math.cos(a) * r,
        Math.sin(a) * r,
        (ring - 2) * 0.16 + 0.13 * Math.sin(3 * a),
      );
    });
    root.add(
      mesh(
        new T.TubeGeometry(
          new T.CatmullRomCurve3(points),
          20,
          i % 3 === 0 ? 0.009 : 0.022,
          4,
          false,
        ),
        i % 3 === 0 ? vein : edge,
      ),
    );
    if (i % 4 === 0) {
      const p = points[7];
      const shard = mesh(
        polygon(
          [
            [-0.065, -0.32],
            [0.065, -0.2],
            [0.04, 0.28],
            [-0.09, 0.08],
          ],
          0.035,
        ),
        edge,
        p.x * 1.13,
        p.y * 1.13,
        p.z + 0.18,
      );
      shard.rotation.set(i * 0.31, 0.39, i * 0.71);
      root.add(shard);
    }
  }
  return root;
}
export function dispose(root: T.Object3D) {
  const gs = new Set<T.BufferGeometry>(),
    ms = new Set<T.Material>();
  root.traverse((o) => {
    if (o instanceof T.Mesh || o instanceof T.Points) {
      gs.add(o.geometry);
      for (const m of [].concat(o.material as never)) ms.add(m);
    }
  });
  gs.forEach((g) => g.dispose());
  ms.forEach((m) => m.dispose());
}
