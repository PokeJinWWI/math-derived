// Clear glass faces, painted by three.js. One small off-screen picture is shared by every model on the board,
// so any number of models needs only one WebGL context.
import { WebGLRenderer, Scene, OrthographicCamera, Mesh, BufferGeometry, Float32BufferAttribute, ShaderMaterial, Vector3, Color, DoubleSide } from 'three';

let kit = null, dead = typeof document === 'undefined';
function start() {
  if (kit || dead) return kit;
  try {
    const canvas = document.createElement('canvas'), renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, premultipliedAlpha: true, preserveDrawingBuffer: true });
    canvas.addEventListener('webglcontextlost', () => { dead = true; kit = null; dispatchEvent(new Event('glass-lost')); });
    renderer.setPixelRatio(1); renderer.setClearColor(0x000000, 0);
    // Light passes straight through a face seen head on, and catches on faces seen at a slant.
    const material = new ShaderMaterial({
      side: DoubleSide, transparent: false,
      uniforms: { tint: { value: new Color() }, alpha: { value: 0.5 }, toEye: { value: new Vector3() }, light: { value: new Vector3() } },
      vertexShader: 'varying vec3 vN; void main() { vN = normal; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform vec3 tint, toEye, light; uniform float alpha; varying vec3 vN;
        void main() {
          vec3 n = normalize(vN); if (dot(n, toEye) < 0.0) n = -n;
          float slant = pow(1.0 - clamp(dot(n, toEye), 0.0, 1.0), 2.0), lit = 0.6 + 0.55 * max(dot(n, light), 0.0);
          float shine = pow(max(dot(n, normalize(light + toEye)), 0.0), 60.0);
          float a = clamp(alpha * (0.55 + 0.75 * slant) + 0.55 * shine, 0.0, 0.92);
          vec3 c = mix(tint * lit, vec3(1.0), clamp(0.12 + 0.85 * shine, 0.0, 1.0));
          gl_FragColor = vec4(c * a, a);
        }`,
    });
    const mesh = new Mesh(new BufferGeometry(), material), scene = new Scene(), camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
    mesh.frustumCulled = false; scene.add(mesh);
    kit = { canvas, renderer, material, mesh, scene, camera };
  } catch { dead = true; }
  return kit;
}
/**
 * faces: [{ p: polygon, n: normal, ns?: a normal for each corner }]. Returns a canvas to copy from, or null when WebGL is missing.
 * The camera matches the 2D drawing exactly, so edges and labels line up with the faces.
 */
export function glassLayer(faces, o) {
  const q = start();
  if (!q) return null;
  if (!faces.length) return q.canvas;
  const { renderer, material, mesh, scene, camera, canvas } = q, pos = [], nor = [];
  for (const { p, n, ns } of faces) for (let i = 2; i < p.length; i++) for (const j of [0, i - 1, i]) { pos.push(...p[j]); nor.push(...(ns ? ns[j] : n)); }
  if (!pos.length) return canvas;
  mesh.geometry.dispose(); mesh.geometry = new BufferGeometry();
  mesh.geometry.setAttribute('position', new Float32BufferAttribute(pos, 3)); mesh.geometry.setAttribute('normal', new Float32BufferAttribute(nor, 3));
  const u = material.uniforms, a = o.w / 2 / o.k, b = o.h / 2 / o.k, far = 4000;
  u.tint.value.setRGB(...o.rgb.map((v) => v / 255)); u.alpha.value = o.alpha; u.toEye.value.set(...o.back); u.light.value.set(...o.light);
  Object.assign(camera, { left: -a, right: a, top: b, bottom: -b, near: 0.1, far: 2 * far }); camera.updateProjectionMatrix();
  camera.up.set(...o.up); camera.position.set(...o.back).multiplyScalar(far); camera.lookAt(0, 0, 0);
  if (canvas.width !== o.W || canvas.height !== o.H) renderer.setSize(o.W, o.H, false);
  renderer.render(scene, camera);
  return dead ? null : canvas;
}
