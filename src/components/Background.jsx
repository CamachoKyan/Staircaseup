import { useEffect, useRef } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { Water } from "three/examples/jsm/objects/Water.js";


export default function Background3D() {
  const mountRef = useRef(null);
  const NAVBAR_HEIGHT = 56; // altura del navbar fijo


  useEffect(() => {

    const container = mountRef.current;

    // Renderer
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(window.devicePixelRatio);
    
    const width = container.clientWidth;
    const height = container.clientHeight;

    renderer.setSize(width, height);

    container.appendChild(renderer.domElement);

    // Scene
    const scene = new THREE.Scene();
    // scene.background = new THREE.Color("#141519");
    // --------------------------------------------------
// 1. Crear canvas que generará el fondo
// --------------------------------------------------
const bgCanvas = document.createElement("canvas");
bgCanvas.width = container.clientWidth;
bgCanvas.height = container.clientHeight;
const bgCtx = bgCanvas.getContext("2d");

// Función para dibujar el fondo completo
function drawBackground() {
  const w = bgCanvas.width;
  const h = bgCanvas.height;

  bgCtx.clearRect(0, 0, w, h);

  // -----------------------------
  // LUNA
  // -----------------------------
  const moonX = w * 0.90;
  const moonY = h * 0.125;
  const moonSize = 100;

  // Fondo radial (iluminación alrededor de la luna)
  const gradient = bgCtx.createRadialGradient(
    moonX, moonY, moonSize * 0.2,
    moonX, moonY, w * 1.2
  );

  gradient.addColorStop(0.00, "rgba(48, 46, 46, 0.08)");
  gradient.addColorStop(0.1, "#1c1d27");
  gradient.addColorStop(0.60, "#141519");
  gradient.addColorStop(1.00, "#0b0c10");

  bgCtx.fillStyle = gradient;
  bgCtx.fillRect(0, 0, w, h);

  // Imagen de la luna
  const moonImg = new Image();
  moonImg.src = "/White Ball.png";

  moonImg.onload = () => {
    bgCtx.drawImage(
      moonImg,
      moonX - moonSize / 2,
      moonY - moonSize / 2,
      moonSize,
      moonSize
    );

    // Redibujar estrellas después de cargar la luna
    drawStars();
    bgTexture.needsUpdate = true;
  };

// ===== OCEANO REALISTA =====

// Geometría del mar (tamaño grande)
const waterGeometry = new THREE.PlaneGeometry(1212, 1212);

// Textura normal del agua (necesaria para el shader)
// Puedes usar esta normalmap gratuita:
const waterNormals = new THREE.TextureLoader().load(
  "https://threejs.org/examples/textures/waternormals.jpg",
  (texture) => {
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  }
);

// Crear el objeto Water
const water = new Water(waterGeometry, {
  textureWidth: 1024,
  textureHeight: 1024,
  waterNormals: waterNormals,
  sunDirection: new THREE.Vector3(0, 1, 0),
  sunColor: 0xffffff,
        waterColor: 0x001e0f,

  distortionScale: 3.5,
  fog: scene.fog !== undefined,
  
});

// Ajustar rotación para que sea horizontal
water.rotation.x = -Math.PI / 2;

// Posición bajo tu modelo
water.position.y = -1; // ajusta según tu modelo





scene.add(water);

// Guardar referencia global
window._water = water;



// 🌙 Light from the moon
const moonLight = new THREE.DirectionalLight("#cddaff", 1.5);
moonLight.position.set(14, 100, -6); // arriba derecha
scene.add(moonLight);

// Si tienes el agua en window._water:
if (window._water) {
    window._water.material.uniforms['sunDirection'].value.copy(
        moonLight.position.clone().normalize()
    );
}


  // -----------------------------
  // ESTRELLAS
  // -----------------------------
  function drawStars() {
    const starCount = 300;
    let rand = seededRandom(121212); // ⭐ SIEMPRE MISMAS ESTRELLAS

    for (let i = 0; i < starCount; i++) {
        const x = rand() * w;
        const y = rand() * h;
        const s = rand() * 1.2;

        bgCtx.globalAlpha = 0.7 + rand() * 0.3;
        bgCtx.beginPath();
        bgCtx.arc(x, y, s, 0, Math.PI * 2);
        bgCtx.fillStyle = "#ffffff";
        bgCtx.fill();
    }

    bgCtx.globalAlpha = 1.0;
}


  drawStars();
}
function seededRandom(seed) {
  return function() {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
}


// Dibujarlo al inicio
drawBackground();

// Convertirlo en textura para Three.js
const bgTexture = new THREE.CanvasTexture(bgCanvas);
bgTexture.colorSpace = THREE.SRGBColorSpace;

// --------------------------------------------------
// FIN bloque del fondo
// --------------------------------------------------



    scene.background = bgTexture;


    // Camera
    const camera = new THREE.PerspectiveCamera(
      60,
      container.clientWidth / container.clientHeight,
      0.1,
      100
    );
    camera.position.set(0, 2.375, 2.5);
    camera.lookAt(0, 2.375, 0);

    // Lights (conservadas)
    scene.add(new THREE.AmbientLight(0xffffff, 0.6));
    const dir = new THREE.DirectionalLight(0xffffff, 1.2);
    dir.position.set(4, 6, 4);
    scene.add(dir);
    const fill = new THREE.DirectionalLight(0xffffff, 0.5);
    fill.position.set(-4, -2, -2);
    scene.add(fill);
    const mainLight = new THREE.DirectionalLight(0xffffff, 2);
    mainLight.position.set(3, 5, 3);
    scene.add(mainLight);

    // Variables
    let model = null;
    let minY = 0;
    let maxY = 0;

    // fade settings (usa los valores que pusiste)
    const DURATION = 3.0; // segundos totales
    const STEPS = 30.125; // pasos totales
    let fadeTime = 0;
    let fadeActive = true;

    // rotation
    const baseRotationSpeed = 0.001;
    let scrollRotation = 0;
    let isScrolling = false;
    let scrollTimeout = null;

    // white fallback texture (if mesh has no map)
    const whitePixel = new Uint8Array([255, 255, 255, 255]);
    const whiteTex = new THREE.DataTexture(whitePixel, 1, 1, THREE.RGBAFormat);
    whiteTex.needsUpdate = true;

    // Loader
    const loader = new GLTFLoader();
    loader.load(
      "/SCU.glb",
      (gltf) => {
        model = gltf.scene;
        
        model.scale.set(0.5, 0.5, 0.5);

        // compute global bounds
        const bounds = new THREE.Box3().setFromObject(model);
        minY = bounds.min.y;
        maxY = bounds.max.y;
        //console.log("Model Y-range:", minY, "→", maxY);

        // For each mesh: modify material via onBeforeCompile to inject step-fade logic
        model.traverse((child) => {
          if (!child.isMesh) return;

          // keep original map if any
          const origMat = child.material;
          const map = origMat && origMat.map ? origMat.map : whiteTex;
          if (map && map.isTexture) {
            map.colorSpace = THREE.SRGBColorSpace;
            map.needsUpdate = true;
          }

          // ensure the material is MeshStandardMaterial so PBR lighting remains
          const mat = origMat.isMeshStandardMaterial
            ? origMat
            : new THREE.MeshStandardMaterial({
              map,
              color: origMat && origMat.color ? origMat.color.clone() : new THREE.Color(1, 1, 1),
              side: THREE.DoubleSide,
            });

          // base transparency flags
          mat.transparent = true;
          mat.depthWrite = false;
          mat.depthTest = true;
          mat.alphaTest = 0.0;
          mat.blending = THREE.NormalBlending;

          // Inject shader tweak keeping lighting (onBeforeCompile)
          mat.onBeforeCompile = (shader) => {
            // add uniforms
            shader.uniforms.uMinY = { value: minY };
            shader.uniforms.uMaxY = { value: maxY };
            shader.uniforms.uSteps = { value: STEPS };
            shader.uniforms.uReveal = { value: 0.0 };

            // add varying vY
            shader.vertexShader =
              "varying float vY;\n" +
              shader.vertexShader.replace(
                "void main() {",
                "void main() {\n    vY = (modelMatrix * vec4(position, 1.0)).y;"
              );

            // prepend uniforms/varying to fragment shader
            shader.fragmentShader =
              "uniform float uMinY;\nuniform float uMaxY;\nuniform float uSteps;\nuniform float uReveal;\nvarying float vY;\n" +
              shader.fragmentShader;

            // Inject stepped & per-step fade logic (replace final assignment)
            const token = "gl_FragColor = vec4( outgoingLight, diffuseColor.a );";
            const injected = `
                // --- vertical stepped reveal logic (gradual per-step) ---
                float range = max(0.0001, uMaxY - uMinY);
                float normFromTop = clamp((uMaxY - vY) / range, 0.0, 0.999999); // 0 top -> ~1 bottom
                float stepIdx = floor(normFromTop * uSteps);
                float revealed = uReveal * uSteps; // continuous number of revealed steps
                // progress of the current step (0..1): how much this step has progressed
                float stepProgress = clamp(revealed - stepIdx, 0.0, 1.0);
                // smooth the entrance of each step
                float visible = smoothstep(0.0, 1.0, stepProgress);
                float finalAlpha = diffuseColor.a * visible;
                gl_FragColor = vec4( outgoingLight, finalAlpha );
                // --- end injected logic ---
            `;

            if (shader.fragmentShader.indexOf(token) !== -1) {
              shader.fragmentShader = shader.fragmentShader.replace(token, injected);
            } else {
              // fallback injection near end
              shader.fragmentShader = shader.fragmentShader.replace(
                /(\}\s*$)/m,
                `
                // fallback injection (attempt)
                float range = max(0.0001, uMaxY - uMinY);
                float normFromTop = clamp((uMaxY - vY) / range, 0.0, 0.999999);
                float stepIdx = floor(normFromTop * uSteps);
                float revealed = uReveal * uSteps;
                float stepProgress = clamp(revealed - stepIdx, 0.0, 1.0);
                float visible = smoothstep(0.0, 1.0, stepProgress);
                if (gl_FragColor.a > 0.0) {
                  gl_FragColor.a *= visible;
                }
                }
                `
              );
            }

            // store reference to update uniforms later
            mat.userData._stepUniforms = shader.uniforms;
          };

          mat.needsUpdate = true;
          child.material = mat;

          // set renderOrder as requested
          child.renderOrder = 1;
        });

        
        scene.add(model);

        // start fade
        fadeTime = 0;
        fadeActive = true;
        //console.log(`Stepped fade (${STEPS} steps, ${DURATION}s) started ✔`);
      },
      undefined,
      (err) => {
        console.error("Error loading GLB:", err);
      }
    );

    // scroll handler
    const handleScroll = () => {
      if (!model) return;
      isScrolling = true;
      clearTimeout(scrollTimeout);
      scrollTimeout = setTimeout(() => {
        isScrolling = false;
      }, 120);

      const scrollMax = document.body.scrollHeight - container.clientHeight;
      const scrollPercent = scrollMax > 0 ? window.scrollY / scrollMax : 0;
      scrollRotation = scrollPercent * Math.PI * 0.375;
    };
    window.addEventListener("scroll", handleScroll);

    // animation loop
    let last = performance.now();
    const animate = () => {
      requestAnimationFrame(animate);

      const now = performance.now();
      const delta = (now - last) / 1000;
      last = now;
      if (window._water) {
    window._water.material.uniforms['time'].value += .05 / 60.0;
    window._water.position.y = -.5;

    window._water.material.uniforms["size"].value = 20.0;
     window._water.material.uniforms["waterColor"].value.set("#141519");
 window._water.material.uniforms["sunColor"].value.set("#4a4e6b"); // reflejo azul grisáceo


}


      // update fade progress
      if (model && fadeActive) {
        fadeTime += delta;
        const progress = Math.min(fadeTime / DURATION, 1.0); // 0..1
        // update all shader uniforms uReveal
        model.traverse((child) => {
          if (!child.isMesh) return;
          const u = child.material && child.material.userData && child.material.userData._stepUniforms;
          if (u && u.uReveal) {
            u.uReveal.value = progress;
            u.uSteps.value = STEPS;
            u.uMinY.value = minY;
            u.uMaxY.value = maxY;
          }
        });
        if (progress >= 1.0) {
          fadeActive = false;
          // once done, ensure final material settings (keeps PBR)
          model.traverse((child) => {
            if (!child.isMesh) return;
            const mat = child.material;
            // ensure final visibility (full)
            if (mat.userData && mat.userData._stepUniforms) {
              const u = mat.userData._stepUniforms;
              if (u.uReveal) u.uReveal.value = 1.0;
            }
            // keep material config you requested
            mat.transparent = true;
            mat.depthWrite = false;
            mat.depthTest = true;
            mat.alphaTest = 0.0;
            mat.blending = THREE.NormalBlending;
            child.renderOrder = 1;
            mat.needsUpdate = true;
          });
        }
      }

      // rotation behavior
      if (model && !fadeActive) {
        if (isScrolling) {
          model.rotation.y = scrollRotation;
        } else {
          model.rotation.y += baseRotationSpeed;
        }
      }

      renderer.render(scene, camera);
    };
    animate();

    // resize
    let lastWidth = container.clientWidth;

const onResize = () => {
  const newWidth = container.clientWidth;

  // Solo reaccionar si cambia el ancho (rotación o desktop resize)
  if (newWidth !== lastWidth) {
    lastWidth = newWidth;

    const width = container.clientWidth;
    const height = container.clientHeight;

    renderer.setSize(width, height);

    camera.aspect = width / height;
    camera.updateProjectionMatrix();

    bgCanvas.width = width;
    bgCanvas.height = height;

    drawBackground();
    bgTexture.needsUpdate = true;
  }
};

    window.addEventListener("resize", onResize);

    // cleanup
    return () => {
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", onResize);

      if (model) {
        model.traverse((child) => {
          if (child.isMesh && child.material) {
            if (child.material.dispose) child.material.dispose();
          }
        });
      }

      renderer.dispose();
      if (container && renderer.domElement) container.removeChild(renderer.domElement);
    };
  }, []);

  return (
    <div
      ref={mountRef}
      style={{
  position: "fixed",
  top: NAVBAR_HEIGHT + "px", // empieza debajo del navbar
  left: 0,
  width: "100%",
  height: "100%", // resta la altura del navbar
  zIndex: -1,
  pointerEvents: "none",
}}

    />
  );
}
