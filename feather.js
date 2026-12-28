// A curved quill and two vanes, cut into swept, rounded glass barbs.
(() => {
  const control = document.querySelector('.feather');
  const canvas = control.querySelector('.quill');
  const paper = control.querySelector('.ink');
  const ink = makeSignature(paper);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const {sin, cos, PI, pow, sqrt} = Math;
  const clamp = (x, low = 0, high = 1) => Math.max(low, Math.min(high, x));
  const smooth = x => clamp(x) ** 2 * (3 - 2 * clamp(x));

  function makeFeather() {
    const vertices = [], indices = [];
    // Wrap a cross section around each strip. Normals follow the curvature
    // along the quill and around the polished edge of each cut.
    function strip(rows, columns, point) {
      const offset = vertices.length / 9;
      const difference = (a, b) => a.map((v, i) => v - b[i]);
      const cross = (a, b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
      for (let y = 0; y <= rows; y++) {
        const r = y / rows;
        for (let x = 0; x <= columns; x++) {
          const a = x * 2 * PI / columns;
          const [px, py, pz, ...v] = point(r, a);
          const dr = difference(point(clamp(r+.001), a), point(clamp(r-.001), a));
          const da = difference(point(r, a+.026), point(r, a-.026));
          const n = cross(da, dr);
          const length = Math.hypot(...n) || 1;
          vertices.push(px, py, pz, ...n.map(t => t / length), ...v);
          if (x && y) {
            const b = offset + y * (columns + 1) + x, t = b - columns - 1;
            indices.push(t-1, t, b, t-1, b, b-1);
          }
        }
      }
    }
    const spine = t => .114 * sin(PI*t) - .056 + .018*sin(2*PI*t);
    const height = t => .042 * sin(PI*t*1.32-.52);
    const radius = t => (.0105 + .0045 * sin(PI*t)) * pow(1-t, .64);
    // Root position along the shaft, depth of the split, width of the notch.
    const left = [
      [.145,1,0],[.164,.98,.007],[.2,.77,.011],[.234,.79,.017],
      [.286,.24,.003],[.335,.62,.013],[.394,.07,.002],[.45,.46,.012],
      [.505,.67,.016],[.558,.19,.004],[.62,.36,.005],[.678,.06,.002],
      [.713,.6,.012],[.773,.18,.003],[.843,.1,.002],[.909,.24,.004],[1,1,0]
    ];
    const right = [
      [.155,1,0],[.177,.92,.01],[.21,.76,.007],[.25,.34,.004],
      [.286,.9,.014],[.336,.28,.005],[.382,.11,.002],[.446,.66,.013],
      [.486,.18,.004],[.536,.69,.014],[.592,.17,.003],[.659,.21,.005],
      [.72,.07,.003],[.769,.63,.015],[.845,.23,.004],[.914,.14,.002],[1,1,0]
    ];
    function vane(cuts, side) {
      for (let i = 1; i < cuts.length; i++) {
        const [start,d1,g1] = cuts[i-1], [end,d2,g2] = cuts[i];
        strip(40, 36, (r, a) => {
          const f = sin(r * PI / 2);
          const u = (1 + cos(a)) / 2;
          const gap = (depth, width) => width * smooth((depth-.15)/.57)*pow(clamp((f - 1 + depth) / depth), 1.5);
          const t = clamp(start + (end-start)*u + (1-u)*gap(d1,g1) - u*gap(d2,g2), .1, .99998);
          const k = (t-cuts[0][0]) / (1-cuts[0][0]);
          const w = (side > 0 ? .163 : .18) * pow(Math.max(.0001,sin(PI*k)),.87) * (1.53-1.2*k);
          const sweep = (.075 + .645*t) * (1-t);
          const s = t + sweep * f * (.74 + .26*f);
          const nick = (.014+.22*pow(d1,3))*pow(1-u,3) + .012*pow(u,8);
          const spread = f*w * (1 - nick*pow(f, 5)) * (1 + .04*sin(t*19+side*2.4));
          const curve = spread * (.32 - .52*f + side*.77*(s-.5) + .076*sin(10*s+side)
            + .031*sin(34*t+side)*f*f);
          const tip = .08 + .92*sqrt(Math.max(0, 1 - f**10));
          const split = .18 + .82 * smooth((f + (1-u)*d1 + u*d2 - .84)*4);
          const round = pow(Math.abs(sin(a)),.58);
          const thickness = (.0026+.0054*sin(PI*k)) * tip * (1-split+split*round);
          return [s-.5, spine(s)+spread*side, height(s)+curve - (a<PI ? 1 : -1)*side*thickness, t, 1-split+split*Math.abs(sin(a)), f];
        });
      }
    }
    vane(left,1);
    vane(right,-1);
    // Shorter separated barbs sweep outward from the base.
    function wisp(root, reach, width, side, bend, taper = 1) {
      strip(35,12,(f, a) => {
        const s = root + reach*f;
        const w = .0036 * taper * (1-f**2) * (.55 + .45*sin(PI*f));
        const y = f*width * (1 + bend*sin(f*PI));
        return [s-.5, spine(s) + side*y+w*cos(a), height(s)-.018*f+w*sin(a), -.6, Math.abs(sin(a)), f];
      });
    }
    wisp(.149,.118,.044,1,.52);
    wisp(.16,.159,.057,1,.20);
    wisp(.16,.14,.055,-1,.29);
    wisp(.15,.119,.047,-1,.21);
    wisp(.134,.078,.034,1,.29,.56);
    wisp(.144,.146,.051,1,.55,.64);
    wisp(.137,.099,.038,-1,.11,.56);
    wisp(.157,.168,.065,-1,.32,.65);
    // Curved split nib with a rolled shoulder, arched face and a pair of
    // turned collars. Keep the point aligned to the pen path as it rolls.
    strip(48, 28, (r, a) => {
      const t = r*.088;
      const shoulder = .001 + .019*pow(smooth(r/.59),.64) - .009*smooth((r-.56)/.39);
      const y = cos(a)*shoulder;
      const z = .68*radius(t)*r + r*(.01 - .006*cos(a)**2) + .005*sin(a)*sqrt(r);
      return [t-.5,spine(t)+y,height(t)+z,-2,cos(a),t];
    });
    for (const joint of [.086,.099]) {
      strip(12, 28, (r,a) => {
        const t = joint + (r-.5)*.012;
        const w = radius(t) + .003*sin(PI*r);
        return [t-.5,spine(t)+w*cos(a),height(t)+w*sin(a)+.68*radius(t),-2,cos(a),t];
      });
    }
    strip(110, 32, (r, a) => {
      const t = .071 + r*.92899;
      const w = radius(t)*smooth(r/.015);
      return [t-.5, spine(t)+w*cos(a), height(t)+w*(sin(a)+.68), -1, Math.abs(sin(a)), 0];
    });
    return [new Float32Array(vertices), new Uint16Array(indices)];
  }

  const vertex = `#version 300 es
    layout(location=0) in vec3 position;
    layout(location=1) in vec3 normal;
    layout(location=2) in vec3 groove;
    centroid out vec3 N, P;
    centroid out vec3 layer;
    uniform vec4 pose;
    uniform vec3 offset;
    uniform vec2 gust;
    mat2 rot(float a) { return mat2(cos(a),sin(a),-sin(a),cos(a)); }
    vec3 turn(vec3 p, float roll) {
      p.yz=rot(roll)*p.yz;
      p.xz=rot(pose.y)*p.xz;
      p.xy=rot(pose.x)*p.xy;
      return p;
    }
    void main() {
      // A twist travels along the vanes, leaving the point pinned. Its
      // slope changes the surface normal as well as the silhouette.
      float s=position.x+.5;
      float d=(s-gust.x)/.32;
      float crest=max(0.,1.-d*d);
      float twist=gust.y*s*crest*crest;
      float roll=pose.z+position.x*pose.w+twist;
      float slope=pose.w+gust.y*crest*(crest-12.5*d*s);
      vec3 norm=normal;
      norm.x-=slope*dot(norm.yz,vec2(-position.z,position.y));
      P=turn(position,roll);
      N=turn(norm,roll);
      layer=groove;
      gl_Position=vec4((P.xy+offset.xy)*offset.z,-P.z,1.);
    }`;

  const fragment = `#version 300 es
    precision highp float;
    centroid in vec3 N, P;
    centroid in vec3 layer;
    out vec4 color;
    uniform vec2 studio;
    uniform vec3 lamp;
    float strip(float x,float w,float blur) {
      return 1.-smoothstep(w,w+blur,abs(x));
    }
    // The convex glass sees long light strips and a dark studio ceiling.
    vec3 environment(vec3 direction, vec3 p) {
      vec3 d=normalize(direction + 1.48*p);
      float x=d.x + d.y*.43 + studio.x;
      float y=d.y - d.x*.27;
      vec3 key=vec3(.78,.89,1.);
      vec3 light=vec3(.011,.016,.028);
      light+=key*.44*smoothstep(.45,.86,y);
      light+=key*strip(x+.76,.02,.06)*5.;
      light+=vec3(1.15,1.1,1.04)*strip(y-.82,.012,.138)*8.2;
      light+=key*strip(x-.69,.012,.048)*8.3;
      light+=key*strip(x-.55,.008,.055)*.99;
      light+=vec3(.87,.96,1.1)*strip(x-.11,.009,.064)*smoothstep(.28,.88,d.z)*10.2;
      light+=key*strip(y+.88,.016,.095)*7.2;
      light+=key*strip(y+.45,.017,.051)*smoothstep(.43,.89,d.z)*2.1;
      if(lamp.z<=0.) return light;
      // A narrow reflected filament and the softer glow of the lamp shade.
      vec3 ray=normalize(direction+.72*p);
      float along=dot(ray,vec3(lamp.xy*.8,.6));
      float across=dot(ray.xy,vec2(lamp.y,-lamp.x));
      float filament=strip(across,.018,.064)*smoothstep(.78,.96,along);
      float glow=strip(across,.035,.22)*smoothstep(.68,.98,along);
      light+=lamp.z*vec3(1.,.56,.19)*(17.*filament+2.7*glow);
      return light;
    }
    void main() {
      float t=layer.x;
      vec3 n=normalize(N);
      if(n.z<0.) n=-n;
      float shaft=step(t, -.5);
      // Anti-aliased, unequal filaments within each glass barb.
      float fiber=t*608.+sin(t*92.+layer.z*1.3)*.94;
      float grain=sin(fiber)+.38*sin(fiber*1.87);
      float fade=(1.-smoothstep(1.,3.7,fwidth(fiber)))*(1.-shaft);
      n=normalize(n+vec3(.004,.006,0.)*grain*fade);
      vec3 eye=vec3(0.,0.,1.);
      float facing=clamp(n.z,0.,1.);
      vec3 r=reflect(-eye,n), b=refract(-eye,n,1./1.51);
      vec3 reflection=environment(r,P);
      if (t < -1.5) {
        // Satin champagne gold, with an engraved line around the shoulders,
        // a breather hole and the ink channel between the two tines.
        float u=abs(layer.y), v=layer.z;
        vec3 gold=vec3(1.,.68,.31);
        vec3 metal=gold*(.075+.22*facing+.56*reflection+.32*strip(r.x+.2,.09,.44));
        float edge=strip(u-.79,.015,.085);
        float hole=length(vec2(layer.y*4.7,(v-.048)*245.));
        metal+=vec3(1.,.82,.55)*(.64*edge+.52*strip(hole-1.23,.08,.34));
        float slit=strip(u,.018,.09)*step(v,.048);
        metal=mix(metal,vec3(.008,.013,.025),max(slit,1.-smoothstep(.68,1.14,hole)));
        color=vec4(sqrt(metal/(1.+metal*.72)),1.);
        return;
      }
      float fresnel=.047+.942*pow(1.-facing,5.);
      float rim=clamp(max(1.-layer.y, pow(max(0.,layer.z), 4.)),0.,1.);
      float thickness=1.-.88*pow(rim,1.16);
      float clear=strip(layer.z-.87,.028,.16)*.12 + .23*shaft;
      float density=5.9*(thickness-clear)+grain*.79*fade;
      vec3 transmission=exp(-max(.15,density)*vec3(1.21,1.04,.91));
      vec3 inner=reflect(b,vec3(-n.xy,n.z));
      vec3 interior=environment(inner,P)*.63+vec3(.75,.85,.98);
      vec3 light=mix(transmission*interior,reflection,fresnel);
      // The fine barbules of a raven feather catch teal and violet at
      // different angles. Keep the anthracite core behind the clear rim.
      float sheen=strip(r.y+.46*r.x-.15,.01,.6);
      vec3 ink=mix(vec3(.026,.015,.057),vec3(.003,.062,.09),.5+.5*cos(r.x*4.+t*10.));
      float filament=pow(.5+.5*sin(fiber),7.)*fade;
      light+=ink*sheen*(.36+.67*layer.z+.28*filament);
      light+=vec3(.016,.023,.042)*filament;
      light+=vec3(.036,.054,.079)*strip(rim-.76,.011,.17);
      light+=vec3(.002,.004,.008)*studio.y;
      float alpha=1.-(.49-.32*studio.y)*clamp(.48*clear+smoothstep(.045,.94,rim),0.,1.)*(1.-fresnel);
      vec3 rgb=sqrt(max(vec3(0.),light/(1.+light*.28)));
      color=vec4(min(rgb,vec3(1.))*alpha,alpha);
    }`;


  function renderer(gl) {
    const program = gl.createProgram();
    function compile(type, source) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
    }
    compile(gl.VERTEX_SHADER, vertex);
    compile(gl.FRAGMENT_SHADER, fragment);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    const [points, indices] = makeFeather();
    function buffer(target, data) {
      gl.bindBuffer(target, gl.createBuffer());
      gl.bufferData(target, data, gl.STATIC_DRAW);
    }
    buffer(gl.ARRAY_BUFFER, points);
    buffer(gl.ELEMENT_ARRAY_BUFFER, indices);
    for (const [loc, count, offset] of [[0,3,0],[1,3,12],[2,3,24]]) {
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, count, gl.FLOAT, false, 36, offset);
    }
    gl.enable(gl.DEPTH_TEST);
    const uniform = name => gl.getUniformLocation(program, name);
    const pose = uniform('pose'), center = uniform('offset'), studio = uniform('studio'), lamp = uniform('lamp');
    const gust = uniform('gust');
    return (angle, pitch, roll, twist, x, y, zoom, light) => {
      gl.viewport(0,0,canvas.width,canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniform4f(pose, angle, pitch, roll, twist);
      gl.uniform3f(center, x, y, zoom);
      const night = document.documentElement.dataset.theme === 'dark';
      const {power = 1, aim = 0} = window.deskLight || {};
      const tilt = (30 + 10*aim) * PI/180;
      const level = reduced.matches ? Number(night) : power;
      gl.uniform2f(studio, light, level);
      gl.uniform3f(lamp, -cos(tilt), sin(tilt), level);
      gl.uniform2f(gust, wave, breeze);
      gl.drawElements(gl.TRIANGLES, indices.length, gl.UNSIGNED_SHORT, 0);
    };
  }

  // Spring coordinates describe the airflow imparted by the pointer.
  const axis = () => ({value: 0, velocity: 0, goal: 0});
  const horizontal = axis(), vertical = axis(), pressure = axis();
  let drag, moved = false, flight = 1, lift = 0, flutter = 0;
  const fadeTime = .28;
  let writing = reduced.matches ? ink.duration : -1, rewind = 0;
  let wave = 2, breeze = 0;

  function rustle(strength) {
    wave = -.05;
    breeze = strength;
  }
  function follow(event) {
    if (!event.isPrimary) return;
    if (drag) moved ||= Math.hypot(event.clientX-drag.x, event.clientY-drag.y) > 5;
    if (reduced.matches) return;
    const box = control.getBoundingClientRect();
    if (drag) {
      horizontal.goal = clamp((event.clientX-drag.x)*3 / box.width + drag.turn, -1, 1);
      vertical.goal = clamp((drag.y-event.clientY)*3 / box.height + drag.tilt, -1, 1);
    } else {
      horizontal.goal = ((event.clientX - box.left)/box.width - .5)*.85;
      vertical.goal = (.5 - (event.clientY - box.top)/box.height)*.85;
    }
  }
  function release(event) {
    if (event?.type === 'pointerup' && drag && moved && !reduced.matches) {
      // Match the departing hand. The spring settles after the vanes.
      const flick = horizontal.velocity*.07 + horizontal.value*.28;
      rustle(clamp(flick || .24,-.49,.49));
    }
    drag = null;
    pressure.goal = horizontal.goal = vertical.goal = 0;
  }
  control.addEventListener('pointerenter', event => {
    if (!reduced.matches && !drag && event.pointerType !== 'touch') rustle(.16);
  });
  control.addEventListener('pointermove', follow);
  control.addEventListener('pointerdown', event => {
    if (event.button !== 0 || !event.isPrimary || drag) return;
    control.setPointerCapture(event.pointerId);
    moved = false;
    drag = {x:event.clientX, y:event.clientY, turn:horizontal.value, tilt:vertical.value};
    if (!reduced.matches) pressure.goal = 1;
  });
  control.addEventListener('pointerleave', () => { if (!drag) release(); });
  for (const type of ['pointerup','pointercancel','lostpointercapture']) control.addEventListener(type, release);
  window.addEventListener('blur', release);
  control.addEventListener('click', event => {
    if (moved && event.detail) return;
    if (reduced.matches) {
      // An explicit replay traces only the ink, with a still quill.
      writing = 0;
      visible();
      return;
    }
    flight = 0;
    rustle(.24);
    if (!rewind) rewind = fadeTime;
  });

  // Project the base of the quill using the same rotations as the vertex
  // shader. The tip can follow the ink even when the vane rolls or flexes.
  function nib(angle, pitch, roll, twist) {
    const a = roll - .5*twist;
    const y = -.056*cos(a) + .0202*sin(a);
    const z = -.056*sin(a) - .0202*cos(a);
    const x = -.5*cos(pitch) - z*sin(pitch);
    return [x*cos(angle) - y*sin(angle), x*sin(angle) + y*cos(angle)];
  }

  // The transparent still uses the same mesh, with its point at 14.2%, 86%.
  function fallback(angle, pitch, roll, twist, x, y, zoom) {
    const [u,v] = nib(angle,pitch,roll,twist);
    const dx = .5 + (u+x)*zoom/2 - .142;
    const dy = .5 - (v+y)*zoom/2 - .86;
    canvas.style.transform = `translate(${dx*100}%, ${dy*100}%) rotate(${.758-angle}rad)
      scale(${zoom/2.08}) rotateY(${roll*.45}rad) rotateX(${pitch}rad)`;
  }

  // Only render the visible scene. Keep the phase when switching sections.
  let draw, frame, last, time = 0;
  function tick(now) {
    const dt = clamp((now-last)/1000, 0, .1);
    last = now;
    if (!reduced.matches) time += dt;
    wave = Math.min(2, wave+dt*1.68);
    flight = Math.min(1, flight + dt/1.7);
    // A slow frame must not stretch the handwriting. Substep only the
    // spring forces so a flick is stable on a software WebGL renderer.
    const steps = Math.max(1, Math.ceil(dt*60)), step = dt/steps;
    for (const a of [horizontal, vertical, pressure]) {
      const speed = drag ? 19 : 10;
      for (let i = 0; i < steps; i++) {
        a.velocity += ((a.goal-a.value)*speed**2 - 1.45*speed*a.velocity)*step;
        a.value += a.velocity*step;
      }
    }
    const x = horizontal.value, y = vertical.value, press = pressure.value;
    const arc = PI*(1-(1-flight)**1.65);
    // Ease into another toss without snapping back to the resting pose.
    const blend = 1 - Math.exp(-18*dt);
    lift += (sin(arc)**2-lift)*blend;
    flutter += (sin(2*arc)*sin(arc)-flutter)*blend;
    const swing = sin(time*.86);
    let roll = .26*sin(time*1.13-.74) + .09*sin(time*.51) + x*.98 + flutter*1.15;
    let pitch = .12*sin(time*.95+.7) - y*.34 + lift*.28;
    let angle = .723 + .064*swing + y*.082 - x*.046 + flutter*.072 - lift*.063;
    let sway = -.022 + .014*sin(time*.79) + x*.032 - flutter*.024;
    let rise = .063 + .021*cos(time*1.45) + .008*sin(time*.7) + y*.024 + lift*.053 - press*.018;
    let zoom = 1.97-.085*press-.19*lift;
    const twist = .62+.19*cos(time*.93);
    // Leave air above the capital H even at the bottom of a swing.
    const base = nib(angle,pitch,roll,twist);
    const floor = -base[1] - .59/zoom;
    rise = (rise + floor + Math.hypot(rise-floor, .025))/2;

    if (rewind > 0) {
      rewind = Math.max(0, rewind-dt);
      paper.style.opacity = rewind ? smooth(rewind/fadeTime) : 1;
      if (!rewind) writing = -.81;
    } else if (!drag && press < .001) {
      writing += dt;
    }
    const pen = ink.write(writing, document.documentElement.dataset.theme === 'dark');
    const contact = reduced.matches ? 0 : smooth((writing+.69)/.69) * smooth((ink.duration+.95-writing)/.95)
      * (1-smooth(press)) * (rewind ? smooth(rewind/fadeTime) : 1);
    if (contact > 0) {
      const px = pen.x, py = pen.y;
      // Let the plume pivot above the writing hand. The broad end travels
      // only a little while the nib draws loops and lifts between strokes.
      const dx = .711 - .82*px, dy = .738 + .34*(py-.86);
      const mix = (from,to) => from + (to-from)*contact;
      const tipX = mix(.5+(base[0]+sway)*zoom/2, px);
      const tipY = mix(.5-(base[1]+rise)*zoom/2, py) - .19*contact*(1-contact);
      angle = mix(angle, Math.atan2(dy,dx));
      pitch = mix(pitch, .12*sin(time*1.4) - y*.16 - pen.pressure*.06);
      roll = mix(roll, .17*sin(time*1.9) + .42*x + pen.pressure*.09);
      zoom = mix(zoom, 2*Math.hypot(dx,dy)) - .36*contact*(1-contact);
      const [u,v] = nib(angle,pitch,roll,twist);
      sway = (tipX-.5)*2/zoom-u;
      rise = (.5-tipY)*2/zoom-v;
    }
    draw(angle, pitch, roll, twist, sway, rise, zoom, .1*swing+x*.19);
    // The soft pool under the plume contracts to the nib as it touches down.
    const castX = sway*.5*(1-contact) + (pen.x-.49)*contact;
    const castY = (pen.y-.84)*contact;
    const spread = 1 - contact*.78 - lift*.12;
    control.style.setProperty('--cast',
      `translate(${(castX/.66*100).toFixed(2)}%,${(castY/.12*100).toFixed(2)}%) scale(${spread.toFixed(3)})`);
    control.style.setProperty('--shade-strength', (.4+.45*contact-.27*lift).toFixed(3));
    if (!reduced.matches) frame = requestAnimationFrame(tick);
    else if (writing < ink.duration) frame = requestAnimationFrame(trace);
    else writing = ink.duration + 1;
  }
  // In reduced motion, replay only the 2D strokes. The glass stays still.
  function trace(now) {
    writing += clamp((now-last)/1000, 0, .1);
    last = now;
    ink.write(writing, document.documentElement.dataset.theme === 'dark');
    if (writing < ink.duration) frame = requestAnimationFrame(trace);
    else writing = ink.duration + 1;
  }
  function visible() {
    cancelAnimationFrame(frame);
    if (document.hidden || !inView || !control.clientWidth) {
      release();
      return;
    }
    if (!draw) start();
    ink.resize(control.clientWidth * devicePixelRatio);
    const size = Math.min(1080, Math.round(control.clientWidth * Math.max(2,devicePixelRatio)));
    if (canvas.width !== size || canvas.height !== size) canvas.width = canvas.height = size;
    last = performance.now();
    frame = requestAnimationFrame(tick);
  }
  function start() {
    draw = fallback;
    const gl = canvas.getContext('webgl2', {antialias:true, alpha:true});
    if (!gl) return;
    try {
      draw = renderer(gl);
      canvas.style.transform = '';
      control.classList.add('live');
    } catch (error) {
      console.warn('Using the feather still.', error);
    }
  }
  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    draw = fallback;
    control.classList.remove('live');
    visible();
  });
  canvas.addEventListener('webglcontextrestored', () => { start(); visible(); });
  reduced.addEventListener('change', () => {
    if (reduced.matches) {
      release();
      for (const a of [horizontal, vertical, pressure]) a.velocity = a.value = 0;
      wave = 2;
      flight = 1;
      time = lift = flutter = rewind = 0;
      paper.style.opacity = 1;
      writing = ink.duration + 1;
    }
    visible();
  });
  new MutationObserver(() => {
    if (reduced.matches) visible();
  }).observe(document.documentElement, {attributes:true,attributeFilter:['data-theme']});
  let inView = true;
  new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    visible();
  }).observe(control);
  document.addEventListener('visibilitychange', visible);
  new ResizeObserver(visible).observe(control);
})();
