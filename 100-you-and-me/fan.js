// A rounded paper solid in an 800 × 800 camera frame. Coordinates increase down the page.
(() => {
  const canvas = document.querySelector('#scene');
  const fan = document.querySelector('#fan');
  const handle = document.querySelector('.stage');
  const hero = document.querySelector('.hero');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const gl = canvas.getContext('webgl2', { alpha:true, antialias:true, powerPreference:'low-power' });
  const paper = new Image();
  paper.src = 'assets/cards.webp';

  // A single indexed mesh, with a rounded bevel on the rim and a thin gilded edge.
  function mesh() {
    const points = [], triangles = [];
    const width = 262, height = 393, radius = 14;
    const ring = 44;
    points.push(0, 0, 4, 0, 0, 1);
    [[-1.4,4,0],[-.4,3.65,.56],[0,3.05,1],[0,-3.1,1],[-1,-4,.7]].forEach(([inset,z,n], j) => {
      for (let corner=0; corner<4; corner++) {
        const cx = (width/2-radius) * ([0,3].includes(corner) ? 1 : -1);
        const cy = (height/2-radius) * (corner<2 ? 1 : -1);
        for (let step=0; step<=10; step++) {
          const a = (corner + step/10) * Math.PI/2;
          const x = Math.cos(a), y = Math.sin(a);
          points.push(cx + x*(radius+inset), cy + y*(radius+inset), z, n*x, n*y, Math.sqrt(1-n*n));
          const i = corner*11+step, k = 1+j*ring+i, next = 1+j*ring+(i+1)%ring;
          if (!j) triangles.push(0,k,next);
          else triangles.push(k-ring,k,next,next,next-ring,k-ring);
        }
      }
    });
    const base = points.length/6;
    for (const y of [-300,300]) for (const x of [-234,234]) points.push(x,y,-5,0,0,1);
    triangles.push(base,base+1,base+2,base+2,base+1,base+3);
    return [new Float32Array(points), new Uint16Array(triangles)];
  }

  function renderer() {
    const vs = `#version 300 es
      in vec3 position, normal;
      uniform vec3 center, angle;
      uniform float scale;
      uniform bool shadow;
      out vec3 N, P;
      mat2 rot(float a) {
        float s = sin(a), c = cos(a);
        return mat2(c,s,-s,c);
      }
      vec3 spin(vec3 v){
        v.xy = rot(angle.z) * v.xy;
        v.yz = rot(angle.x) * v.yz;
        v.xz = rot(angle.y) * v.xz;
        return v;
      }
      void main() {
        P = position;
        N = spin(normal);
        vec3 p = spin(position) + center;
        if (shadow) p.xy += vec2(-6.,17.);
        gl_Position = vec4(p.xy * scale / vec2(456.,-456.), -p.z/700., 1.-p.z/1650.);
      }`;
    const fs = `#version 300 es
      precision highp float;
      in vec3 N, P;
      uniform vec3 tile;
      uniform sampler2D sheet;
      uniform bool shadow;
      uniform float sweep;
      out vec4 frag;
      void main() {
        vec2 uv = P.xy/vec2(262.,393.)+.5;
        if (shadow) {
          vec2 q = abs(P.xy) - vec2(112.,177.5);
          float d = max(length(max(q,0.))-14.,0.);
          float a = .14*exp(-.00053*d*d) + .17*exp(-.0029*d*d);
          frag = vec4(vec3(.022,.075,.082)*a,a);
          return;
        }
        vec3 ink = texture(sheet,(clamp(uv,.003,.997)+tile.xy)*tile.z).rgb;
        float foil = smoothstep(.36,.78,ink.g)*smoothstep(.56,.92,ink.r);
        vec3 n = normalize(N);
        vec3 light = normalize(vec3(.45,-.64,.8));
        float brightness = max(0.,dot(n, light));
        float phase = uv.x+.56*uv.y+.96*n.x-.64*n.y+sweep;
        float glow = pow(abs(cos(phase*2.4)),8.);
        float glint = pow(abs(cos(phase*2.4+.45)),70.);
        // Reflect the moving softbox most strongly in the metallic ink.
        vec3 lit = ink*(.86+.23*brightness-.05*uv.y);
        lit += vec3(1.,.97,.85)*(.095*glow + .035*glint + .05*(1.-uv.y));
        lit += foil*(vec3(.23,.23,.23)*glow+vec3(.14,.13,.19)*glint-vec3(.02,.04,.075));
        float edge = 1.-smoothstep(3.15,3.99,P.z);
        float layer = .78+.13*cos(P.z*3.9)+.08*cos(P.z*10.);
        vec3 metal = mix(vec3(.77,.54,.23),vec3(1.,.94,.73),layer);
        lit = mix(lit,metal*(.89+.34*brightness+.16*glow)*layer,edge);
        lit += vec3(1.,.84,.53)*smoothstep(3.1,3.65,P.z)*(1.-smoothstep(3.65,4.,P.z))*.49;
        frag = vec4(lit,1.);
      }`;
    const program = gl.createProgram();
    for (const [type,src] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader,src);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) return;
      gl.attachShader(program,shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program,gl.LINK_STATUS)) return;
    gl.useProgram(program);
    const uniform = {};
    for (const key of ['center','angle','scale','shadow','sweep','tile']) {
      uniform[key] = gl.getUniformLocation(program,key);
    }
    const [vertices,indices] = mesh();
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER,vertices,gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW);
    for (const [key,offset] of [['position',0],['normal',12]]) {
      const index = gl.getAttribLocation(program,key);
      gl.enableVertexAttribArray(index);
      gl.vertexAttribPointer(index,3,gl.FLOAT,false,24,offset);
    }
    function texture(image) {
      const id = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D,id);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
      return id;
    }
    const sheet = texture(paper);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    gl.enable(gl.DEPTH_TEST);
    const cards = [
      // x, y, z, roll, pitch, yaw, texture, column, row, tile size
      [-224,-26,-22,-.33,.05,-.18,sheet,1,0,.5],
      [ 224, 25,-36, .37,.16, .17,sheet,0,0,.5]
    ];
    return (x,y,spread,shine) => {
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform1f(uniform.scale,scale);
      for (const [dx,dy,z,roll,pitch,yaw,print,col,row,tileSize] of cards) {
        gl.clear(gl.DEPTH_BUFFER_BIT);
        gl.uniform3f(uniform.center,dx*spread+x*z*.29,dy*spread+y*z*.21,z);
        gl.uniform3f(uniform.angle,pitch-y*.22,yaw+x*.29,roll*spread+x*.055);
        gl.bindTexture(gl.TEXTURE_2D,print);
        gl.uniform3f(uniform.tile,col,row,tileSize);
        gl.uniform1f(uniform.sweep,shine+z*.002);
        gl.uniform1i(uniform.shadow,1);
        gl.depthMask(false);
        gl.drawElements(gl.TRIANGLES,6,gl.UNSIGNED_SHORT,2*(indices.length-6));
        gl.depthMask(true);
        gl.uniform1i(uniform.shadow,0);
        gl.drawElements(gl.TRIANGLES,indices.length-6,gl.UNSIGNED_SHORT,0);
      }
    };
  }

  let draw, frame, start = 0, before = 0, scale = 1, visible = true;
  let aimX=0, aimY=0, x=0, y=0, press, timer;
  function schedule() {
    if (!frame && visible && !document.hidden)
      frame = requestAnimationFrame(render);
  }
  function render(t) {
    frame = null;
    const elapsed = reduce.matches ? 1800 : Math.max(0,t-start);
    const k = 1-Math.exp(-Math.min(50,t-before)/105);
    before = t;
    x += (aimX-x)*k;
    y += (aimY-y)*k;
    const f = Math.min(1,elapsed/1180);
    const spread = 1-.42*(1-f)**3*Math.cos(5.2*f);
    const shine = Math.min(1,elapsed/1700);
    if (draw && !gl.isContextLost()) {
      draw(x,y,spread,1.31*(1-shine)**2);
      fan.classList.add('webgl');
    } else {
      fan.style.setProperty('--rx',(-y*12)+'deg');
      fan.style.setProperty('--ry',(x*16)+'deg');
    }
    if (elapsed<1700 || Math.abs(x-aimX)+Math.abs(y-aimY)>.002) schedule();
  }
  function size() {
    const dpr = Math.min(Math.max(devicePixelRatio,1.8),2.6,1550/fan.clientWidth);
    scale = fan.clientWidth<510 ? .92 : .96;
    if (gl && !gl.isContextLost()) {
      canvas.width = Math.round(canvas.clientWidth*dpr);
      canvas.height = Math.round(canvas.clientHeight*dpr);
      gl.viewport(0,0,canvas.width,canvas.height);
    }
    schedule();
  }
  function setup() {
    if (!gl || gl.isContextLost()) return;
    draw = renderer();
    start = performance.now();
    size();
  }
  canvas.addEventListener('webglcontextlost', e=>{
    e.preventDefault();
    draw = null;
    fan.classList.remove('webgl');
  });
  canvas.addEventListener('webglcontextrestored',setup);
  function reset() { aimX=aimY=0; schedule() }
  hero.addEventListener('pointermove', e=>{
    if (press && Math.abs(e.clientX-press.x)+Math.abs(e.clientY-press.y)>9) press.drag=true;
    if (reduce.matches || (e.pointerType!=='mouse' && !press)) return;
    const rect = fan.getBoundingClientRect();
    const clamp = n=>Math.max(-1,Math.min(1,n));
    aimX = clamp((e.clientX-rect.left)/rect.width*2-1);
    aimY = clamp((e.clientY-rect.top)/rect.height*2-1);
    schedule();
  });
  hero.addEventListener('pointerleave',reset);
  handle.addEventListener('pointerdown',e=>{
    clearTimeout(timer);
    press={x:e.clientX,y:e.clientY};
    handle.setPointerCapture(e.pointerId);
  });
  handle.addEventListener('click',e=>{
    if (e.detail && press?.drag) e.preventDefault();
  },true);
  handle.addEventListener('lostpointercapture',()=>{
    timer=setTimeout(()=>{press=null},300);
    reset();
  });
  reduce.addEventListener('change',reset);
  new ResizeObserver(size).observe(fan);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;schedule()}).observe(fan);
  document.addEventListener('visibilitychange',schedule);
  paper.decode().then(setup).catch(()=>fan.classList.remove('webgl'));
})();
