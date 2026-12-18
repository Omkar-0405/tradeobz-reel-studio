import * as THREE from "three";
import { BokehPass } from "three/addons/postprocessing/BokehPass.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";

const WhiteboardGradeShader = {
  uniforms: {
    tDiffuse: { value: null },
    uWhipBlur: { value: 0.0 },
    uVignette: { value: 0.06 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uWhipBlur;
    uniform float uVignette;
    varying vec2 vUv;

    void main() {
      vec4 col = texture2D(tDiffuse, vUv);

      if (uWhipBlur > 0.001) {
        vec2 dir = vUv - vec2(0.5);
        vec3 acc = vec3(0.0);
        const int SAMPLES = 8;
        for (int i = 0; i < SAMPLES; i++) {
          float f = float(i) / float(SAMPLES - 1);
          vec2 sampleUv = vUv - dir * (f * uWhipBlur * 0.12);
          acc += texture2D(tDiffuse, clamp(sampleUv, 0.001, 0.999)).rgb;
        }
        col.rgb = mix(col.rgb, acc / float(SAMPLES), clamp(uWhipBlur, 0.0, 1.0));
      }

      // Gentle studio whiteboard edge vignette (keeps #FAFAF5 crisp)
      vec2 centered = vUv - 0.5;
      float vig = smoothstep(0.45, 0.92, length(centered));
      col.rgb *= 1.0 - vig * uVignette;

      gl_FragColor = col;
    }
  `,
};

/**
 * Three.js PostPipeline: Render -> Optional Macro Bokeh DOF -> Subtle Bloom -> Grade -> OutputPass (ACES).
 */
export class PostPipeline {
  constructor(renderer, scene, camera, width, height) {
    this.renderer = renderer;
    this.scene = scene;
    this.camera = camera;

    const target = new THREE.WebGLRenderTarget(width, height, {
      type: THREE.HalfFloatType,
      samples: 4,
    });
    this.composer = new EffectComposer(renderer, target);
    this.composer.setSize(width, height);

    this.renderPass = new RenderPass(scene, camera);
    this.composer.addPass(this.renderPass);

    this.bokehPass = new BokehPass(scene, camera, {
      focus: 14.0,
      aperture: 0.00009,
      maxblur: 0.0035,
    });
    this.bokehPass.enabled = false;
    this.composer.addPass(this.bokehPass);

    // High threshold (1.75) guarantees #FAFAF5 studio whiteboard paper NEVER blooms/washes out dark ink
    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(width, height),
      0.08,
      0.22,
      1.75
    );
    this.composer.addPass(this.bloomPass);

    this.gradePass = new ShaderPass(WhiteboardGradeShader);
    this.composer.addPass(this.gradePass);

    this.outputPass = new OutputPass();
    this.composer.addPass(this.outputPass);
  }

  setEffects({
    dofEnabled = false,
    dofFocus = 14.0,
    dofAperture = 0.00009,
    bloomStrength = 0.08,
    whipBlur = 0.0,
    vignette = 0.04,
  } = {}) {
    this.bokehPass.enabled = dofEnabled;
    if (dofEnabled) {
      this.bokehPass.uniforms.focus.value = dofFocus;
      this.bokehPass.uniforms.aperture.value = dofAperture;
    }
    this.bloomPass.strength = bloomStrength;
    this.gradePass.uniforms.uWhipBlur.value = whipBlur;
    this.gradePass.uniforms.uVignette.value = vignette;
  }

  render() {
    this.composer.render();
  }
}
