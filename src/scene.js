// Renderizador, câmera e luzes.
export function createScene(container) {
  const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0);
  scene.fog = new THREE.Fog(0x000000, 3, 13);

  const camera = new THREE.PerspectiveCamera(72, 1, .05, 40);
  camera.rotation.order = 'YXZ';
  scene.add(camera);

  const ambient = new THREE.HemisphereLight(0x55607a, 0x100a06, .1);
  const lantern = new THREE.PointLight(0xffa850, 1.6, 9, 1.3);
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
