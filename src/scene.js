// Renderizador, câmera e luzes.
export function createScene(container) {
  const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0);
  scene.fog = new THREE.Fog(0x050201, 1.6, 10);

  const camera = new THREE.PerspectiveCamera(72, 1, 0.05, 22); // a névoa fecha em 10: o resto nem é desenhado
  camera.rotation.order = 'YXZ';
  scene.add(camera);

  const ambient = new THREE.HemisphereLight(0x3c4a70, 0x0a0503, 0.05);
  const lantern = new THREE.PointLight(0xff9a40, 2, 8, 1.6);
  scene.add(ambient, lantern);

  const resize = () => {
    renderer.setSize(innerWidth, innerHeight);
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
  };
  addEventListener('resize', resize);
  resize();

  return { renderer, scene, camera, ambient, lantern };
}
