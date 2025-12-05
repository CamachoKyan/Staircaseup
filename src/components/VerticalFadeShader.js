// VerticalFadeShader.js
export const VerticalFadeShader = {
    uniforms: {
        uFadeStep: { value: 0 },   // 0 → invisible, 1 → visible
        uMinY: { value: 0 },
        uMaxY: { value: 1 },
        uMap: { value: null },
    },

    vertexShader: `
        varying float vY;
        varying vec2 vUv;

        void main() {
            vUv = uv;
            vY = (modelMatrix * vec4(position, 1.0)).y;
            gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0);
        }
    `,

    fragmentShader: `
        uniform float uFadeStep;
        uniform float uMinY;
        uniform float uMaxY;
        uniform sampler2D uMap;

        varying float vY;
        varying vec2 vUv;

        void main() {
            vec4 tex = texture2D(uMap, vUv);

            float range = uMaxY - uMinY;

            // borde que baja progresivamente
            float fadeBorder = mix(uMaxY, uMinY, uFadeStep);

            float d = clamp((vY - fadeBorder) / range, 0.0, 1.0);

            float finalOpacity = tex.a * d;

            if (finalOpacity <= 0.01) discard;

            gl_FragColor = vec4(tex.rgb, finalOpacity * 0.75); // mantiene tu estilo original
        }
    `,
};
