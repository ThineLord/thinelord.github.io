// Hanzhi You, drawn in pen order. Each cubic ends with a nib pressure.
function makeSignature(paper) {
  // Keep the paper rectangle and the projected pen position in the same
  // coordinate system, independent of screen size and display density.
  const left = .135, top = .79, span = .66;
  const width = 500, height = 150, scale = span/width;
  const percent = fraction => fraction*100 + '%';
  Object.assign(paper.style, {
    left: percent(left), top: percent(top),
    width: percent(span), height: percent(height*scale)
  });
  const strokes = [
    // H, entry and crossbar
    [[15,62,.32], [4,43,73,-5,65,24,.72], [59,45,31,82,25,102,1], [24,106,26,108,33,99,.06]],
    [[8,89,.12], [27,70,99,49,143,55,.24]],
    // Second stem into "anzhi"
    [[108,14,.13], [103,26,87,52,77,73,.95], [66,96,62,107,86,84,.39],
     [98,72,113,60,118,70,.26], [111,57,86,91,95,93,.85], [101,96,118,73,121,68,.27],
     [116,78,109,95,120,89,.57], [130,82,139,67,141,66,.21],
     [143,66,130,86,129,91,.76], [141,77,154,64,159,66,.25],
     [165,69,145,89,156,89,.74], [164,88,170,70,179,67,.3],
     [188,64,192,71,173,86,.62], [167,91,169,86,179,84,.24],
     [190,82,199,93,185,108,.65], [168,128,162,111,199,76,.24],
     [225,50,248,11,238,19,.4], [227,27,197,82,196,89,.97],
     [198,88,219,63,224,66,.21], [230,69,211,90,223,88,.67],
     [233,86,244,69,246,65,.23], [240,76,230,91,244,87,.74],
     [251,85,264,73,270,70,.03]],
    [[256,47,.22], [255,49,252,51,252,53,1.07]],
    // Y with a returning loop
    [[264,50,.18], [265,36,312,-2,304,24,.55],
     [299,39,276,76,298,68,.95], [314,62,349,24,355,14,.23],
     [346,33,322,81,302,104,1.04], [268,145,242,130,282,105,.26],
     [301,93,342,72,365,65,.15]],
    // "ou" and the exit flick
    [[367,66,.38], [361,53,333,89,350,90,.85], [362,90,379,57,364,66,.33],
     [363,71,372,77,389,64,.2], [385,71,368,92,383,88,.92],
     [393,86,407,66,409,62,.27], [403,74,389,96,413,86,.61],
     [431,79,452,59,490,64,.01]]
  ];

  // Sample the curves by distance so that motion and ink share one timeline.
  const track = [];
  let elapsed = 0;
  for (const [start, ...curves] of strokes) {
    let [x,y,p] = start;
    if (track.length) elapsed += .134;
    track.push({time:elapsed, x,y,p, start:true});
    for (const [a,b,c,d,u,v,w] of curves) {
      const length = Math.hypot(a-x,b-y) + Math.hypot(c-a,d-b) + Math.hypot(u-c,v-d);
      const count = Math.ceil(length*3);
      for (let i = 1; i <= count; i++) {
        const t = i/count, k = 1-t;
        const cubic = (x0,x1,x2,x3) => k*k*k*x0 + 3*k*k*t*x1 + 3*k*t*t*x2 + t*t*t*x3;
        const next = {x:cubic(x,a,c,u), y:cubic(y,b,d,v), p:p+(w-p)*t*t*(3-2*t)};
        const prev = track[track.length-1];
        elapsed += Math.hypot(next.x-prev.x,next.y-prev.y) * (.8 + next.p*.45) / 472;
        next.time = elapsed;
        track.push(next);
      }
      x=u; y=v; p=w;
    }
  }

  for (const point of track) point.y += 6 - .052*(point.x-234) + 2*Math.sin(point.x*.052);
  const ctx = paper.getContext('2d');
  let cursor = 0, night;
  // Use a tilted broad nib. A little dry grain breaks the wider strokes,
  // while a fine edge continues past the pen on a fast upstroke.
  function deposit(i) {
    const {x,y,p} = track[i];
    const grain = Math.sin(i*29.6)*Math.sin(i*7.91);
    const radius = (.82 + 3.2*p) * (1 + .15*grain) * Math.min(1,(490-x)/27);
    ctx.globalAlpha = .37 + .32*p + .16*grain;
    ctx.beginPath();
    ctx.ellipse(x,y, radius, .54*radius, -.32, 0, Math.PI*2);
    ctx.fill();
    if (p > .46 && grain > -.45) {
      ctx.globalAlpha = .33;
      ctx.fillRect(x-radius-1.4, y+.6, .84, 1.4+grain);
      ctx.globalCompositeOperation = 'destination-out';
      ctx.globalAlpha = .17 + .09*grain;
      ctx.fillRect(x+radius*.66, y-.25, .68, 1.3);
      ctx.globalCompositeOperation = 'source-over';
    }
  }

  return {
    duration:elapsed,
    // Keep the backing image close to twice the displayed pixel size.
    // Excessive downsampling can lose the crossbar and hairlines.
    resize(scenePixels) {
      const pixels = Math.min(1000, Math.ceil(scenePixels*span*2/10)*10);
      if (paper.width === pixels && paper.height === pixels*height/width) return;
      paper.width = pixels;
      paper.height = pixels*height/width;
      ctx.scale(pixels/width,pixels/width);
      night = null;
    },
    write(time, dark) {
      if (night !== dark || (cursor && time < track[cursor-1].time)) {
        cursor = 0;
        ctx.clearRect(0,0,width,height);
        night = dark;
        const wash = ctx.createLinearGradient(0,14,20,119);
        wash.addColorStop(0, dark ? '#f4f7ff' : '#0a1427');
        wash.addColorStop(.55, dark ? '#b8cfea' : '#233e60');
        wash.addColorStop(1, dark ? '#e1ebfd' : '#080e19');
        ctx.fillStyle = wash;
      }
      while (cursor < track.length && track[cursor].time <= time) deposit(cursor++);
      const a = track[Math.max(0,cursor-1)], b = track[cursor] || a;
      const t = b.start && cursor ? (time-a.time)/(b.time-a.time) : 0;
      const ease = t*t*(3-2*t);
      const x = a.x + (b.x-a.x)*ease;
      const y = a.y + (b.y-a.y)*ease;
      return {
        x:left+x*scale, y:top+y*scale - .035*Math.sin(t*Math.PI),
        pressure:(b.start || time > elapsed) ? 0 : a.p
      };
    }
  };
}
