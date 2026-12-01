/* Configurable contour field. The deck owns the only animation clock and
   logical 1440 × 810 stage; this layer owns its framebuffer, never CSS size.
   Transition distances are the same logical-pixel geometry used by DOM masks. */
(() => {
  'use strict';

  // Scene colors come from each slide's computed CSS variables. Geometry and
  // field profiles are metadata; refreshPalette() resamples without a new clock.
  const DEFAULT_GROUND=[240/255,237/255,230/255];
  const DEFAULT_INK=[34/255,42/255,48/255];
  const DEFAULT_ACCENT=[175/255,87/255,55/255];
  const VERTEX = `#version 300 es
    void main() {
      vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
      gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
    }
  `;
  const FRAGMENT = `#version 300 es
    precision highp float;
    uniform vec2 u_resolution;
    uniform vec4 u_scene_a;
    uniform vec4 u_scene_b;
    uniform vec4 u_profile_a;
    uniform vec4 u_profile_b;
    uniform vec3 u_ground_a;
    uniform vec3 u_ground_b;
    uniform vec3 u_ink_a;
    uniform vec3 u_ink_b;
    uniform vec3 u_accent_a;
    uniform vec3 u_accent_b;
    uniform vec2 u_strength;
    uniform vec2 u_ages;
    uniform float u_time;
    // kind, eased progress, edge distance, logical-pixel softness
    uniform vec4 u_transition;
    uniform vec2 u_center;
    uniform vec3 u_line;
    uniform float u_bands[5];
    out vec4 outColor;

    float grain(vec2 p) {
      // Static grain: no new noise, twinkle, or accumulated simulation per frame.
      vec3 p3 = fract(vec3(p.xyx) * 0.1031);
      p3 += dot(p3, p3.yzx + 33.33);
      return fract((p3.x + p3.y) * p3.z) - 0.5;
    }

    float contour(float phase, float width) {
      float distanceInPixels = abs(fract(phase) - 0.5) / max(fwidth(phase), 0.00001);
      return 1.0 - smoothstep(width, width + 1.0, distanceInPixels);
    }

    vec3 field(vec2 p, vec4 scene, vec4 profile, vec3 ground, vec3 ink,
               vec3 accent, float strength, float age) {
      vec2 q = p - scene.xy;
      q.x *= profile.y;
      float radial = length(q);
      float bend = sin(q.y * 0.0043 + sin(q.x * 0.0024 + scene.w) * 0.7) * profile.z;
      float metric = radial + bend;
      if (scene.z > 0.5 && scene.z < 1.5) {
        // Three broad lobes form a soft, living bowl around the product anchor.
        float angle = atan(q.y, q.x + 0.0001);
        metric = radial + sin(angle * 3.0 + scene.w + u_time * 0.035) * profile.z
                 * smoothstep(20.0, 220.0, radial) + bend * 0.45;
      } else if (scene.z > 1.5) {
        // Long grazing currents for the linear and contact-sheet scenes.
        metric = abs(q.x * 0.68 + q.y * 0.72 + bend)
                 + sin(q.y * 0.0028 + scene.w) * profile.z * 0.6;
      }
      metric = max(metric, 0.0);

      // Two speeds give the field depth: contours drift, a caustic travels over
      // their surface, and a single radial pulse marks a fresh scene entry.
      float phase = metric / profile.x - u_time * 0.115;
      float hairline = contour(phase, 0.45);
      float fine = contour(phase * 0.5 + 0.12, 0.18);
      float tide = 0.5 + 0.5 * sin(metric * 0.0075 - u_time * 0.72 + scene.w);
      float caustic = tide * tide * tide * tide;
      caustic *= caustic;
      float pulseDistance = (metric - age * 490.0 - 45.0) / 125.0;
      float pulse = exp(-pulseDistance * pulseDistance) * exp(-age * 0.22);
      float reveal = smoothstep(-160.0, 280.0, age * 760.0 - metric);
      float centerFade = smoothstep(30.0, 150.0, radial);
      float copyProtection = mix(0.36, 1.0, smoothstep(0.20, 0.78, p.x / 1440.0));
      float amplitude = strength * profile.w * copyProtection * centerFade * reveal;
      float lines = hairline * (0.62 + caustic * 1.15 + pulse * 1.45)
                  + fine * 0.18;
      vec3 lineColor = mix(ink, accent, clamp(caustic * 0.65 + pulse * 0.7, 0.0, 1.0));
      vec3 color = mix(ground, lineColor, clamp(lines * amplitude, 0.0, 0.84));
      // A broad, low-opacity wash gives pulses a body without flattening the base.
      color = mix(color, accent, amplitude * (caustic * 0.055 + pulse * 0.16));
      return color;
    }

    float transitionDistance(vec2 p) {
      if (u_transition.x < 1.5) return u_transition.z - length(p - u_center);
      if (u_transition.x < 2.5) return u_line.z - dot(u_line.xy, p);
      if (u_transition.x < 3.5) {
        int band = int(floor(clamp(p.y / 810.0, 0.0, 0.99999) * 5.0));
        float edge = u_bands[band];
        return (band % 2 == 0) ? edge - p.x : p.x - (1440.0 - edge);
      }
      return u_transition.z - abs(dot(u_line.xy, p) - u_line.z);
    }

    void main() {
      vec2 uv = vec2(gl_FragCoord.x, u_resolution.y - gl_FragCoord.y) / u_resolution;
      vec2 p = uv * vec2(1440.0, 810.0);
      vec3 color;
      // These branches are uniform over the frame. Settled slides evaluate one
      // scene, while a transition evaluates two within the same draw call.
      if (u_transition.y >= 1.0) {
        color = field(p, u_scene_b, u_profile_b, u_ground_b, u_ink_b,
                      u_accent_b, u_strength.y, u_ages.y);
      } else if (u_transition.y <= 0.0) {
        color = field(p, u_scene_a, u_profile_a, u_ground_a, u_ink_a,
                      u_accent_a, u_strength.x, u_ages.x);
      } else {
        vec3 fromColor = field(p, u_scene_a, u_profile_a, u_ground_a, u_ink_a,
                              u_accent_a, u_strength.x, u_ages.x);
        vec3 toColor = field(p, u_scene_b, u_profile_b, u_ground_b, u_ink_b,
                            u_accent_b, u_strength.y, u_ages.y);
        if (u_transition.x < 0.5) {
          color = mix(fromColor, toColor, u_transition.y);
        } else {
          float distance = transitionDistance(p);
          float aa = max(fwidth(distance), max(u_transition.w, 0.35));
          float incoming = smoothstep(-aa * 0.5, aa * 0.5, distance);
          color = mix(fromColor, toColor, incoming);
          // Thin accent rim and soft wake follow exactly the DOM mask boundary.
          // They decorate the geometric event; the whole palette never crossfades.
          float rim = 1.0 - smoothstep(1.2, 1.2 + aa, abs(distance));
          float wake = exp(-abs(distance) / 48.0);
          float envelope = sin(u_transition.y * 3.14159265);
          vec3 rimColor = mix(u_accent_a, u_accent_b, incoming);
          color = mix(color, rimColor, wake * envelope * 0.16);
          color = mix(color, rimColor, rim * envelope * 0.90);
        }
      }
      color += grain(floor(p * 1.5)) * 0.0017;
      outColor = vec4(clamp(color, 0.0, 1.0), 1.0);
    }
  `;

  const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
  const finite = (value, fallback) => Number.isFinite(value) ? value : fallback;
  const mix = (a, b, k) => a + (b - a) * k;

  class World {
    constructor(canvas) {
      if (!canvas || typeof canvas.getContext !== 'function') {
        throw new TypeError('DeckWorld requires a canvas element.');
      }
      this.canvas = canvas;
      this.gl = null;
      this.program = null;
      this.uniforms = null;
      this.disposed = false;
      this.contextLost = false;
      this.size = { width: 1, height: 1, dpr: 1 };
      this.lastFrame = null;
      this.currentScene = null;
      this.previousScene = 0;
      this.ground = new Float32Array(3);
      this.transition = new Float32Array(4);
      this.center = new Float32Array(2);
      this.line = new Float32Array(3);
      this.bands = new Float32Array(5);
      this.fallback = null;
      this.initialHidden = canvas.hidden;
      this.onContextLost = event => {
        event.preventDefault();
        if (this.disposed) return;
        this.contextLost = true;
        this.program = null;
        this.uniforms = null;
        this.showFallback();
      };
      this.onContextRestored = () => {
        if (this.disposed) return;
        this.contextLost = false;
        this.initialize();
        if (this.lastFrame) this.draw(this.lastFrame);
      };
      canvas.addEventListener('webglcontextlost', this.onContextLost);
      canvas.addEventListener('webglcontextrestored', this.onContextRestored);
      this.refreshPalette(false);
      this.initialize();
    }

    refreshPalette(redraw = true) {
      const probe=document.createElement('canvas');probe.width=probe.height=1;
      const context=probe.getContext('2d',{willReadFrequently:true});
      const color=(value,fallback)=>{
        if(!context)return new Float32Array(fallback);
        context.clearRect(0,0,1,1);context.fillStyle=`rgb(${fallback.map(v=>Math.round(v*255)).join(',')})`;
        context.fillStyle=value||context.fillStyle;context.fillRect(0,0,1,1);
        const rgba=context.getImageData(0,0,1,1).data;
        return new Float32Array(fallback.map((base,i)=>rgba[i]/255*(rgba[3]/255)+base*(1-rgba[3]/255)));
      };
      const elements=Array.from(document.querySelectorAll('#stage .slide'));
      this.scenes=elements.map((element,index)=>{
        const style=getComputedStyle(element),token=name=>style.getPropertyValue(name).trim();
        const focus=(element.dataset.focus||element.dataset.anchor||'1080 405').split(/[ ,]+/).map(Number);
        const profile=(element.dataset.profile||'96 .9 48 .9').split(/[ ,]+/).map(Number);
        return {theme:element.dataset.theme||'paper',ground:color(token('--ground'),DEFAULT_GROUND),
          ink:color(token('--ink'),DEFAULT_INK),accent:color(token('--accent'),DEFAULT_ACCENT),
          strength:clamp(finite(parseFloat(token('--field-strength')),.16),0,1),
          field:new Float32Array([finite(focus[0],1080),finite(focus[1],405),({rings:0,lobes:1,flow:2})[element.dataset.scene]||0,index*.65]),
          profile:new Float32Array([finite(profile[0],96),finite(profile[1],.9),finite(profile[2],48),finite(profile[3],.9)])};
      });
      if(!this.scenes.length)this.scenes=[{theme:'paper',ground:new Float32Array(DEFAULT_GROUND),ink:new Float32Array(DEFAULT_INK),accent:new Float32Array(DEFAULT_ACCENT),strength:.16,field:new Float32Array([1080,405,0,0]),profile:new Float32Array([96,.9,48,.9])}];
      if(redraw&&this.lastFrame)this.draw(this.lastFrame);
    }

    initialize() {
      if (this.disposed) return;
      let gl;
      let vertex = null;
      let fragment = null;
      let program = null;
      try {
        gl = this.canvas.getContext('webgl2', {
          alpha: false, antialias: false, depth: false, stencil: false,
          preserveDrawingBuffer: false, powerPreference: 'low-power'
        });
        if (!gl) throw new Error('WebGL2 unavailable');
        this.gl = gl;
        const compile = (type, source) => {
          const shader = gl.createShader(type);
          if (!shader) throw new Error('Unable to allocate a background shader');
          gl.shaderSource(shader, source);
          gl.compileShader(shader);
          if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
            const reason = gl.getShaderInfoLog(shader) || 'Background shader compilation failed';
            gl.deleteShader(shader);
            throw new Error(reason);
          }
          return shader;
        };
        vertex = compile(gl.VERTEX_SHADER, VERTEX);
        fragment = compile(gl.FRAGMENT_SHADER, FRAGMENT);
        program = gl.createProgram();
        if (!program) throw new Error('Unable to allocate the background program');
        gl.attachShader(program, vertex);
        gl.attachShader(program, fragment);
        gl.linkProgram(program);
        if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
          throw new Error(gl.getProgramInfoLog(program) || 'Background program linking failed');
        }
        this.uniforms = Object.fromEntries(
          ['resolution', 'scene_a', 'scene_b', 'profile_a', 'profile_b',
            'ground_a', 'ground_b', 'ink_a', 'ink_b', 'accent_a', 'accent_b',
            'strength', 'time', 'ages', 'transition', 'center', 'line', 'bands[0]']
            .map(name => [name, gl.getUniformLocation(program, `u_${name}`)])
        );
        this.program = program;
        gl.disable(gl.DEPTH_TEST);
        gl.disable(gl.BLEND);
        gl.disable(gl.CULL_FACE);
        this.clearFallback();
        this.canvas.hidden = false;
        this.canvas.dataset.renderer = 'webgl';
        this.resize(this.size.width, this.size.height, this.size.dpr);
      } catch (error) {
        if (gl && program) gl.deleteProgram(program);
        this.program = null;
        this.uniforms = null;
        this.showFallback();
        console.info('Using the solid presentation background:', error.message);
      } finally {
        if (gl && vertex) gl.deleteShader(vertex);
        if (gl && fragment) gl.deleteShader(fragment);
      }
    }

    resize(cssWidth, cssHeight, dpr = 1) {
      if (this.disposed) return;
      this.size = {
        width: Math.max(1, finite(cssWidth, 1)),
        height: Math.max(1, finite(cssHeight, 1)),
        dpr: clamp(finite(dpr, 1), 1, 2)
      };
      const width = Math.max(1, Math.round(this.size.width * this.size.dpr));
      const height = Math.max(1, Math.round(this.size.height * this.size.dpr));
      if (this.canvas.width !== width || this.canvas.height !== height) {
        this.canvas.width = width;
        this.canvas.height = height;
      }
      if (this.gl && this.program && !this.contextLost) this.gl.viewport(0, 0, width, height);
    }

    draw(frame = {}) {
      if (this.disposed) return;
      const sceneIndex = Math.max(0, Math.floor(finite(frame.toScene, finite(frame.scene, 0))));
      if (this.currentScene === null) {
        this.currentScene = sceneIndex;
        this.previousScene = sceneIndex;
      } else if (sceneIndex !== this.currentScene) {
        this.previousScene = this.currentScene;
        this.currentScene = sceneIndex;
      }
      const fromIndex = Math.max(0, Math.floor(finite(frame.fromScene,
        finite(frame.previousScene, this.previousScene))));
      const theme=this.scenes[sceneIndex%this.scenes.length].theme;
      const previousTheme=this.scenes[fromIndex%this.scenes.length].theme;
      const geometry = frame.transitionFrame || {};
      const k = frame.still ? 1 : clamp(finite(geometry.progress, finite(frame.transition, 1)), 0, 1);
      const time = frame.still ? 0 : Math.max(0, finite(frame.time, 0));
      const age = frame.still ? 8 : Math.max(0, finite(frame.age, finite(frame.sceneAge, 8)));
      const fromAge = frame.still ? 8 : Math.max(0, finite(frame.fromAge, finite(frame.previousSceneAge, 8)));
      this.transition[0] = clamp(Math.floor(finite(geometry.kind, 0)), 0, 4);
      this.transition[1] = k;
      this.transition[2] = finite(geometry.edge, 0);
      this.transition[3] = Math.max(0.35, finite(geometry.softness, 1.25));
      this.center[0] = finite(geometry.center?.[0], 720);
      this.center[1] = finite(geometry.center?.[1], 405);
      this.line[0] = finite(geometry.line?.[0], 1);
      this.line[1] = finite(geometry.line?.[1], 0);
      this.line[2] = finite(geometry.line?.[2], 0);
      for (let i = 0; i < 5; i += 1) {
        this.bands[i] = clamp(finite(geometry.bandEdges?.[i], k * 1440), 0, 1440);
      }
      // Snapshot the supplied geometry so restoring a lost context redraws the
      // same frame even if the caller reuses and mutates its frame objects.
      this.lastFrame = {
        time, theme, previousTheme, scene: sceneIndex, toScene: sceneIndex,
        fromScene: fromIndex, age, fromAge, transition: k, still: Boolean(frame.still),
        transitionFrame: {
          kind: this.transition[0], progress: k, edge: this.transition[2], softness: this.transition[3],
          center: Array.from(this.center), line: Array.from(this.line), bandEdges: Array.from(this.bands)
        }
      };
      const from=this.scenes[fromIndex%this.scenes.length];
      const to=this.scenes[sceneIndex%this.scenes.length];
      const fromScene=from.field;
      const toScene=to.field;
      for (let i = 0; i < 3; i += 1) {
        this.ground[i] = mix(from.ground[i], to.ground[i], k);
      }
      if (!this.gl || !this.program || this.contextLost) {
        this.showFallback();
        return;
      }
      const gl = this.gl;
      const u = this.uniforms;
      gl.useProgram(this.program);
      gl.uniform2f(u.resolution, this.canvas.width, this.canvas.height);
      gl.uniform4fv(u.scene_a, fromScene);
      gl.uniform4fv(u.scene_b, toScene);
      gl.uniform4fv(u.profile_a, from.profile);
      gl.uniform4fv(u.profile_b, to.profile);
      gl.uniform3fv(u.ground_a, from.ground);
      gl.uniform3fv(u.ground_b, to.ground);
      gl.uniform3fv(u.ink_a, from.ink);
      gl.uniform3fv(u.ink_b, to.ink);
      gl.uniform3fv(u.accent_a, from.accent);
      gl.uniform3fv(u.accent_b, to.accent);
      gl.uniform2f(u.strength, from.strength, to.strength);
      gl.uniform2f(u.ages, fromAge, age);
      gl.uniform1f(u.time, time);
      gl.uniform4fv(u.transition, this.transition);
      gl.uniform2f(u.center, this.center[0], this.center[1]);
      gl.uniform3fv(u.line, this.line);
      gl.uniform1fv(u['bands[0]'], this.bands);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    showFallback() {
      this.canvas.dataset.renderer = 'css';
      // A lost opaque WebGL buffer cannot reliably show a CSS canvas background.
      // Expose the parent's solid color instead, retaining its prior inline value.
      if (!this.fallback) {
        const target = this.canvas.parentElement;
        if (target) this.fallback = { target, original: target.style.backgroundColor, applied: '' };
      }
      if (this.fallback) {
        const rgb = this.lastFrame ? this.ground : this.scenes[0].ground;
        const color = `rgb(${Array.from(rgb, c => Math.round(c * 255)).join(', ')})`;
        this.fallback.target.style.backgroundColor = color;
        this.fallback.applied = this.fallback.target.style.backgroundColor;
        this.canvas.hidden = true;
      }
    }

    clearFallback() {
      if (!this.fallback) return;
      const { target, original, applied } = this.fallback;
      if (target.style.backgroundColor === applied) target.style.backgroundColor = original;
      this.fallback = null;
    }

    dispose() {
      if (this.disposed) return;
      this.disposed = true;
      this.canvas.removeEventListener('webglcontextlost', this.onContextLost);
      this.canvas.removeEventListener('webglcontextrestored', this.onContextRestored);
      if (this.gl && this.program && !this.contextLost) this.gl.deleteProgram(this.program);
      this.program = null;
      this.uniforms = null;
      this.lastFrame = null;
      this.clearFallback();
      this.canvas.hidden = this.initialHidden;
      this.canvas.dataset.renderer = 'css';
      this.gl = null;
    }
  }

  // Both DeckWorld(canvas) and new DeckWorld(canvas) share the same contract.
  window.DeckWorld = function DeckWorld(canvas) { return new World(canvas); };
})();
