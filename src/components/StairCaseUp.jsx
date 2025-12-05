import { useEffect, useRef } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

export default function StairCaseUp() {
    const mountRef = useRef(null);

    useEffect(() => {
        const container = mountRef.current;

        // Renderer
        const renderer = new THREE.WebGLRenderer({ antialias: true });
        renderer.setSize(window.innerWidth, window.innerHeight);
        container.appendChild(renderer.domElement);

        // Scene
        const scene = new THREE.Scene();
        scene.background = new THREE.Color(0x111111);

        // Camera
        const camera = new THREE.PerspectiveCamera(
            60,
            window.innerWidth / window.innerHeight,
            0.1,
            100
        );
        camera.position.set(0, 1, 3);

        // Light
        const light = new THREE.DirectionalLight(0xffffff, 2);
        light.position.set(3, 5, 3);
        scene.add(light);

        // Loader
        const loader = new GLTFLoader();
        let model = null;

        loader.load(
            "/staircase up.glb",
            (gltf) => {
                model = gltf.scene;
                model.scale.set(0.5, 0.5, 0.5); 
                scene.add(model);
                console.log("Modelo cargado ✔");
            },
            undefined,
            (err) => {
                console.error("Error cargando GLTF:", err);
            }
        );

        // Luz ambiental
const ambient = new THREE.AmbientLight(0xffffff, 0.6);
scene.add(ambient);

// Luz direccional principal
const dir = new THREE.DirectionalLight(0xffffff, 1.2);
dir.position.set(4, 6, 4);
scene.add(dir);

// Luz de relleno para quitar sombras duras
const fill = new THREE.DirectionalLight(0xffffff, 0.5);
fill.position.set(-4, -2, -2);
scene.add(fill);

camera.position.set(0, 5, 2.5);
camera.lookAt(0, 5, 0);

scene.background = new THREE.Color("#141519");

// Crear estrellas
function createStars() {
  const starGeometry = new THREE.BufferGeometry();
  const starCount = 2000;

  const positions = new Float32Array(starCount * 3);

  for (let i = 0; i < starCount * 3; i++) {
    // Distribuidas como esfera alrededor del modelo
    positions[i] = (Math.random() - 0.5) * 200;
  }

  starGeometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));

  const starMaterial = new THREE.PointsMaterial({
    size: 1.2,
    color: "#ffffff",
  });

  const stars = new THREE.Points(starGeometry, starMaterial);
  return stars;
}

const stars = createStars();
scene.add(stars);







        // Render loop
        const animate = () => {
            requestAnimationFrame(animate);

            if (model) {
    model.rotation.y -= 0.05; // velocidad del giro
}



            renderer.render(scene, camera);
        };
        animate();

        // Resize
        const onResize = () => {
            renderer.setSize(window.innerWidth, window.innerHeight);
            camera.aspect = window.innerWidth / window.innerHeight;
            camera.updateProjectionMatrix();
        };
        window.addEventListener("resize", onResize);

        // Cleanup
        return () => {
            window.removeEventListener("resize", onResize);
            container.removeChild(renderer.domElement);
            renderer.dispose();
        };
    }, []);

    return (
        <div
            ref={mountRef}
            style={{
                width: "100vw",
                height: "100vh",
                position: "fixed",
                top: 0,
                left: 0,
                zIndex: -1
            }}
        />
    );
}
