const canvas = document.querySelector('canvas');
const ctx = canvas.getContext('2d');
const modelCanvas = document.querySelector('.pen-3d');
let drawModel;
try {
  drawModel = createPenRenderer(modelCanvas);
  modelCanvas.hidden = !drawModel;
} catch (error) {
  console.warn('The 3D pen preview could not start.', error);
}
modelCanvas.addEventListener('webglcontextlost', () => {
  modelCanvas.hidden = true;
  schedule();
});
const chapters = [...document.querySelectorAll('.chapters section')];
const navigation = [...document.querySelectorAll('nav a')];
const caption = document.querySelector('#view');
const progress = document.querySelector('#progress');
const replay = document.querySelector('#replay');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const labels = ['Assembled', 'Cap & clip', 'Nib & feed', 'Barrel & converter', 'On paper'];
let position = 0;
let frame = 0;
let previousTime = 0;
let replayStart = null;

function gradient(stops, radius) {
  const fill = ctx.createLinearGradient(0, -radius, 0, radius);
  stops.forEach(([offset, color]) => fill.addColorStop(offset, color));
  return fill;
}

function shape(outline, fill, stroke) {
  const path = new Path2D(outline);
  ctx.fillStyle = fill;
  ctx.fill(path);
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1;
    ctx.stroke(path);
  }
}

function band(x, width, radius, fill) {
  ctx.fillStyle = fill;
  ctx.fillRect(x, -radius, width, radius * 2);
}

function part(x, y, draw) {
  ctx.save();
  ctx.translate(x, y);
  draw();
  ctx.restore();
}

function lacquer(outline, fill) {
  shape(outline, fill, '#64728a');
  ctx.save();
  ctx.clip(new Path2D(outline));
  ctx.shadowColor = 'transparent';
  const sheen = ctx.createLinearGradient(-145, 0, 285, 0);
  sheen.addColorStop(0, 'rgba(219,233,255,0)');
  sheen.addColorStop(.2, 'rgba(219,233,255,.42)');
  sheen.addColorStop(.72, 'rgba(219,233,255,.17)');
  sheen.addColorStop(1, 'rgba(219,233,255,0)');
  shape('M-155 -17 Q-30 -20 108 -17 L289 -16 L289 -13 Q32 -15 -155 -14 Z', sheen);
  shape('M-155 19 Q40 21 289 16 L289 18 Q40 23 -155 21 Z', 'rgba(145,172,212,.15)');
  ctx.restore();
}

function render(value, stroke) {
  const pixelScale = Math.max(1, Math.min(2.5, devicePixelRatio * Math.min(canvas.clientWidth / 960, canvas.clientHeight / 590)));
  const pixelWidth = Math.round(960 * pixelScale);
  const pixelHeight = Math.round(590 * pixelScale);
  if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
    canvas.width = pixelWidth;
    canvas.height = pixelHeight;
  }
  ctx.setTransform(pixelWidth / 960, 0, 0, pixelHeight / 590, 0, 0);
  ctx.clearRect(0, 0, 960, 590);
  const gold = gradient([[0,'#765b3e'],[.18,'#d6b888'],[.29,'#fff0cc'],[.37,'#c9a678'],[.57,'#84664b'],[.77,'#d6b789'],[1,'#463421']], 30);
  const resin = gradient([[0,'#0a101d'],[.14,'#344763'],[.25,'#7287a6'],[.31,'#485e80'],[.46,'#20314e'],[.75,'#101a2b'],[.93,'#1f2e45'],[1,'#080e18']], 30);
  const black = gradient([[0,'#080c13'],[.26,'#404c5e'],[.39,'#283344'],[.7,'#151d29'],[1,'#060910']], 23);
  const cap = Math.min(1,value);
  const nib = Math.max(0,Math.min(1,value-1));
  const body = Math.max(0,Math.min(1,value-2));
  const paper = Math.max(0,Math.min(1,value-3));
  const apart = 1-paper;
  const spread = body * apart;
  const tipX = -266 - 58 * nib * apart;
  const writingX = 320 + 150 * stroke;
  const writingY = 355 - Math.sin(stroke * Math.PI * 2) * 31;

  if (paper > 0) {
    ctx.save();
    ctx.globalAlpha = paper;
    shape('M181 285 L790 285 L822 491 L151 491 Z', '#e7ddc9');
    ctx.strokeStyle = '#c5baa4';
    ctx.lineWidth = 1;
    for(let y=321;y<=466;y+=30){
      ctx.beginPath();
      ctx.moveTo(190,y);
      ctx.lineTo(783,y);
      ctx.stroke();
    }
    if(stroke > 0){
      ctx.beginPath();
      ctx.moveTo(320,355);
      for(let i=1;i<=Math.ceil(stroke*72);i++){
        const t=Math.min(stroke,i/72);
        ctx.lineTo(320+150*t,355-Math.sin(t*Math.PI*2)*31);
      }
      ctx.strokeStyle='#183b42';ctx.lineWidth=3;ctx.lineCap='round';ctx.stroke();
    }
    ctx.restore();
  }

  if (drawModel?.(value, paper, writingX, writingY)) return;

  ctx.save();
  const angle = -.27 - .29 * paper;
  // Rotate around the nib on paper so the stroke stays under its tip.
  ctx.translate(480*(1-paper)+writingX*paper, 315*(1-paper)+writingY*paper);
  ctx.rotate(angle);
  ctx.translate(266*paper,0);
  ctx.shadowColor='rgba(2,5,12,.66)';
  ctx.shadowOffsetY=12;
  ctx.shadowBlur=18;

  part(12 + 71*spread, 0, () => {
    lacquer('M-88 -24 L247 -22 Q279 -21 283 -5 L283 6 Q279 22 247 22 L-88 24 Z',resin);
    shape('M-88 -24 Q-97 0 -88 24 Q-79 0 -88 -24 Z', '#0a111e', '#748198');
    band(-77,4,23,gold);
    band(254,3,20,gold);
    ctx.shadowColor='transparent';
    ctx.fillStyle='#dbc39b';ctx.font='10px Georgia';ctx.letterSpacing='3px';ctx.fillText('FERRULE',119,4);
  });
  if (spread > 0) {
    ctx.save();
    ctx.globalAlpha=spread;
    part(29, -59*spread, () => {
      shape('M-106 -12 L88 -12 L100 -8 L100 8 L88 12 L-106 12 Z',gradient([[0,'#9db8ac'],[.27,'#d7ebe1'],[.54,'#324b46'],[1,'#8eaca1']],12),'#a9c9bd');
      band(-92,105,8,'#214e5a');band(56,40,10,black);band(-106,15,12,gold);
      ctx.strokeStyle='#d4c6a4';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(14,-3);ctx.lineTo(76,-3);ctx.stroke();
    });
    ctx.restore();
  }

  part(-106 - 11*spread,0,() => {
    shape('M-96 -11 Q-57 -18 -37 -21 L31 -24 L47 -17 L47 17 L31 24 L-37 21 Q-57 18 -96 11 Z',black,'#475669');
    band(24,5,23,gold);
    ctx.shadowColor='transparent';
    for(let x=32;x<46;x+=3) band(x,1,15,'#687268');
  });

  part(tipX + 12*nib*apart, 43*nib*apart, () => {
    shape('M4 0 Q43 -11 117 -10 L130 -5 L130 6 L115 11 Q59 13 4 0 Z',black,'#45534c');
    ctx.shadowColor='transparent';
    for(let x=42;x<117;x+=5) band(x,1.5,8,'#58665c');
  });
  part(tipX,0,() => {
    const nibMetal = gradient([[0,'#6b4e32'],[.16,'#f6dfab'],[.38,'#fff0d0'],[.49,'#ccb083'],[.52,'#a08056'],[.72,'#dab985'],[1,'#745737']],22);
    shape('M0 0 Q35 -14 61 -20 Q79 -23 117 -11 L124 0 L117 11 Q79 23 61 20 Q35 14 0 0 Z',nibMetal,'#c9ad7d');
    ctx.shadowColor='transparent';
    ctx.strokeStyle='#62472d';ctx.lineWidth=1.3;
    ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(59,0);ctx.stroke();
    ctx.beginPath();ctx.arc(59,0,4,0,Math.PI*2);ctx.fillStyle='#3c3226';ctx.fill();
    ctx.strokeStyle='#88623b';ctx.beginPath();ctx.moveTo(77,-8);ctx.quadraticCurveTo(96,0,77,8);ctx.stroke();
    shape('M0 0 Q1 -3 7 -3 L12 0 L7 3 Q1 3 0 0 Z', '#ddd8c7', '#796e60');
  });

  const capOpacity = 1 - Math.min(1,paper*2);
  if(capOpacity > 0){
    ctx.save();
    ctx.globalAlpha = capOpacity;
    part(-130 - 110*cap, -109*cap, () => {
      lacquer('M-151 -5 Q-150 -24 -125 -28 L61 -30 L66 -23 L66 23 L61 30 L-125 28 Q-150 24 -151 5 Z',resin);
      band(46,14,29,gold);
      band(40,2,29,gold);
      ctx.shadowColor='transparent';
      shape('M62 -27 Q75 0 62 27 Q55 0 62 -27 Z', '#0a101b', '#ac9271');
      shape('M-123 -30 Q-112 -39 -99 -34 L8 -17 Q20 -17 23 -12 L16 -7 Q8 -9 4 -11 L-101 -24 L-117 -22 Z',gold,'#d3ad79');
    });
    ctx.restore();
  }
  ctx.restore();
}

function update(time) {
  frame=0;
  const anchor=innerHeight*(innerWidth <= 700 ? .49 : .16);
  const tops=chapters.map(section=>section.getBoundingClientRect().top);
  let index=0;
  while(index<tops.length-1 && tops[index+1]<=anchor) index++;
  const next=tops[index+1];
  const mix=next===undefined ? 0 : Math.max(0,Math.min(1,(anchor-tops[index])/(next-tops[index])));
  const phase=index===0 ? Math.max(0,(mix-.48)/.52) : mix;
  const target=index+phase*phase*(3-2*phase);
  const elapsed=Math.min(45,time-(previousTime||time-16));
  previousTime=time;
  position=reduced.matches ? Math.round(target) : position+(target-position)*(1-Math.exp(-elapsed/120));
  const active=Math.round(position);
  const writing=active===4;
  replay.hidden=!writing || reduced.matches;
  let stroke=Math.max(0,Math.min(1,(position-3.67)/.32));
  if(replayStart!==null){
    stroke=Math.min(1,(time-replayStart)/1050);
    if(stroke===1) replayStart=null;
  }
  const label=labels[active];
  if(caption.textContent!==label){
    caption.textContent=label;
    navigation.forEach(link=>link.hash==='#'+chapters[active].id ? link.setAttribute('aria-current','location') : link.removeAttribute('aria-current'));
  }
  progress.style.setProperty('--progress',position/4*100+'%');
  render(position,stroke);
  if ((!reduced.matches && Math.abs(target-position)>.002)||replayStart!==null) schedule();
}
function schedule(){if(!frame)frame=requestAnimationFrame(update);}
if(ctx){
  replay.addEventListener('click',()=>{
    if(!reduced.matches) replayStart=performance.now();
    schedule();
  });
  window.addEventListener('scroll',schedule,{passive:true});
  window.addEventListener('resize',schedule);
  reduced.addEventListener('change',schedule);
  schedule();
}

if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.parentElement.classList.add('text-visible');
      observer.unobserve(entry.target);
    }
  }, { threshold: .15 });

  document.querySelector('.chapters').classList.add('chapter-motion');
  chapters.forEach(chapter => observer.observe(chapter.querySelector('.kicker')));
}

const chapterMenu = document.querySelector('.chapter-menu');
chapterMenu.addEventListener('click', event => {
  if (!event.target.closest('nav a')) return;
  chapterMenu.open = false;
});
document.addEventListener('click', event => {
  if (!chapterMenu.contains(event.target)) chapterMenu.open = false;
});
document.addEventListener('keydown', event => {
  if (event.key !== 'Escape' || !chapterMenu.open) return;
  chapterMenu.open = false;
  chapterMenu.querySelector('summary').focus();
});
