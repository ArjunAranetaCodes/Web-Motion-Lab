const W = 920;
const H = 560;
const palettes = [
  ['#081b29','#527b80','#132b35','#e7a55f'],
  ['#152137','#a8bac9','#263a4b','#dce7e9'],
  ['#082024','#668f86','#123738','#f3d9a2'], ['#261c36','#bd6b50','#613642','#ffd29a'], ['#0a1631','#315d64','#102c3a','#afe0c2']
];

function surface(width,height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas.getContext('2d');
}

function random(seed) {
  return () => {
    seed = (Math.imul(seed,1664525)+1013904223) >>> 0;
    return seed/4294967296;
  };
}

function gradient(ctx,x,y,x2,y2,stops) {
  const fill = ctx.createLinearGradient(x,y,x2,y2);
  stops.forEach(([offset,color]) => fill.addColorStop(offset,color));
  return fill;
}

function disk(ctx,x,y,r,color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x,y,r,0,Math.PI*2);
  ctx.fill();
}

function polygon(ctx,color,points) {
  ctx.fillStyle = color;
  ctx.beginPath();
  points.forEach(([x,y],index) => index ? ctx.lineTo(x,y) : ctx.moveTo(x,y));
  ctx.closePath();
  ctx.fill();
}

function grain(ctx,width,height,rng,intensity=.13) {
  const image = ctx.getImageData(0,0,width,height);
  for (let i=0;i<image.data.length;i+=4) {
    const bias = (rng()-.5)*255*intensity;
    for(let channel=0;channel<3;channel++) image.data[i+channel] += bias;
  }
  ctx.putImageData(image,0,0);
}

export function carriage() {
  const ctx = surface(540,490);
  const rng = random(90);
  ctx.fillStyle = gradient(ctx,0,0,0,490,[[0,'#241a15'],[.075,'#533322'],[.16,'#805037'],[.35,'#67412c'],[.72,'#3c2820'],[.94,'#61402c'],[1,'#221c17']]);
  ctx.fillRect(0,0,540,490);
  for(const [y,size,color] of [[14,2,'#c0844d'],[25,8,'#30231a'],[40,2,'#ba7c4c'],[52,16,'#291f19'],[56,2,'#a16b47'],[397,3,'#bb8250'],[403,12,'#2a231b'],[418,2,'#a06e43'],[470,7,'#261f18'],[482,2,'#94603f']]){
    ctx.fillStyle=color;ctx.fillRect(0,y,540,size);
  }
  ctx.fillStyle=gradient(ctx,0,420,0,470,[[0,'#503224'],[1,'#35261d']]);
  ctx.fillRect(0,420,540,50);

  function rounded(x,y,w,h,r,color) {
    ctx.beginPath();
    ctx.roundRect(x,y,w,h,r);
    ctx.fillStyle=color;
    ctx.fill();
  }
  rounded(51,81,438,292,41,'#221b17');
  rounded(55,84,430,282,37,gradient(ctx,0,85,0,366,[[0,'#c18d57'],[.2,'#795135'],[.8,'#533921'],[1,'#bd8956']]));
  rounded(63,90,414,270,33,'#2a2019');
  rounded(72,97,396,253,29,'#a37852');
  rounded(77,103,386,244,25,'#281e18');

  for(const x of [11,26,508,527]){
    ctx.fillStyle= x%2 ? '#a06a4355' : '#25170f77';
    ctx.fillRect(x,69,2,324);
    for (let y=80;y<395;y+=31){
      disk(ctx,x,y,2.2,'#291c13');
      disk(ctx,x-.35,y-.55,1,'#d8a57277');
    }
  }
  for (let i=0;i<420;i++){
    const x=rng()*540,y=rng()*490;
    ctx.fillStyle=rng()>.54?'#ffd3a315':'#110c0b15';
    ctx.fillRect(x,y,4+rng()*30,1);
  }
  ctx.textAlign='center';
  ctx.font='bold 11px monospace';
  ctx.letterSpacing='3px';
  ctx.fillStyle='#ce9f74';
  ctx.fillText('N I G H T   S E R V I C E',270,450);
  grain(ctx,540,490,rng);
  ctx.globalCompositeOperation='destination-out';
  rounded(81,108,378,234,22,'#fff');
  return ctx.canvas;
}

function ridge(ctx,rng,base,amplitude,color,segments) {
  const points = [[0,H],[0,base]];
  for(let i=1;i<segments;i++) points.push([W*i/segments,base-rng()*amplitude]);
  points.push([W,base],[W,H]);
  polygon(ctx,color,points);
}

function city(ctx,rng) {
  for(let layer=0;layer<3;layer++){
    let x=-10;
    const bottom=320+layer*57;
    while(x<W){
      const width=20+rng()*62;
      const height=34+rng()*(155-layer*23);
      const top=bottom-height;
      ctx.fillStyle=['#294752','#1a3541','#112630'][layer];
      ctx.fillRect(x,top,width,bottom);
      if(rng()>.6){
        ctx.fillRect(x+width*.22,top-7,width*.5,8);
        ctx.fillRect(x+width*.47,top-19,2,15);
      }
      for(let xx=x+6;xx<x+width-5;xx+=9){
        for(let yy=top+9;yy<bottom-10;yy+=12){
          if(rng()<.38){
            ctx.fillStyle=rng()>.28?'#e5ad6eaa':'#78bfc786';
            ctx.fillRect(xx,yy,2+rng()*2,3);
          }
        }
      }
      x+=width+3+rng()*8;
    }
  }
  ctx.fillStyle=gradient(ctx,0,395,0,H,[[0,'#183842'],[1,'#0b1921']]);
  ctx.fillRect(0,395,W,H-395);
  for(let i=0;i<420;i++){
    const x=rng()*W,y=399+rng()*(H-399);
    ctx.fillStyle=rng()>.68?'#e8ad6a':'#70a3a6';
    ctx.globalAlpha=.06+rng()*.35;
    ctx.fillRect(x,y,2+rng()*35,1+rng()*2);
  }
  ctx.globalAlpha=1;
  ctx.strokeStyle='#bfdce64b';
  ctx.beginPath();
  for(let i=0;i<310;i++){
    const x=rng()*W,y=rng()*H,l=5+rng()*27;
    ctx.moveTo(x,y);
    ctx.lineTo(x-l*.27,y+l);
  }
  ctx.stroke();
}

function snow(ctx,rng) {
  ridge(ctx,rng,345,208,'#7a91a6',9);
  ridge(ctx,rng,373,124,'#566e86',13);
  ridge(ctx,rng,426,78,'#b0c5ce',10);
  for(let depth=0;depth<3;depth++){
    for(let i=0;i<34;i++){
      const x=rng()*W,y=365+depth*51+rng()*47,h=(22+rng()*68)*(1+depth*.32),w=h*.31;
      for(let branch=0;branch<3;branch++){
        const top=y-h+branch*h*.23;
        polygon(ctx,['#526e83','#355368','#203b4c'][depth],[[x,top],[x-w*(.65+branch*.19),top+h*.52],[x+w*(.65+branch*.19),top+h*.52]]);
        polygon(ctx,'#c7d9dc90',[[x,top],[x-w*(.65+branch*.19),top+h*.52],[x-2,top+h*.34],[x+w*.25,top+h*.45]]);
      }
    }
  }
  for(let i=0;i<240;i++) disk(ctx,rng()*W,rng()*H,.4+rng()*1.8,'#f2f8f3aa');
}

function coast(ctx,rng) {
  ridge(ctx,rng,330,75,'#375e59',9);
  ctx.fillStyle=gradient(ctx,0,290,0,H,[[0,'#446c62'],[1,'#123437']]);
  ctx.fillRect(0,305,W,H-305);
  for(let i=0;i<530;i++){
    const y=307+rng()*253,x=rng()*W;
    const lit=Math.abs(x-642)<(y-240)*.44;
    ctx.fillStyle=lit?'#dfc49c88':'#8eb3a349';
    ctx.globalAlpha=.22+rng()*.7;
    ctx.fillRect(x,y,4+rng()*(y-255)/5,1+rng()*1.6);
  }
  ctx.globalAlpha=1;
  polygon(ctx,'#0c2428',[[0,375],[93,360],[167,399],[248,422],[289,474],[426,560],[0,560]]);
  polygon(ctx,'#142e2c',[[920,400],[825,406],[772,449],[752,496],[654,560],[920,560]]);
  ctx.fillStyle='#112827';
  ctx.fillRect(136,302,10,65);
  ctx.fillRect(131,296,20,8);
  disk(ctx,141,294,4,'#f6d89a');
}

function desert(ctx,rng) {
  ridge(ctx,rng,388,175,'#753d43',13);
  polygon(ctx,'#472733',[[0,308],[115,302],[145,345],[269,345],[297,393],[434,414],[477,451],[920,520],[920,560],[0,560]]);
  polygon(ctx,'#69363a',[[920,337],[833,347],[782,383],[693,383],[653,430],[515,456],[411,515],[280,560],[920,560]]);
  polygon(ctx,'#302031',[[0,430],[185,448],[308,491],[461,501],[570,560],[0,560]]);
  for(let i=0;i<175;i++){
    const x=rng()*W,y=430+rng()*130;
    ctx.fillStyle='#f6ab7133';
    ctx.fillRect(x,y,4+rng()*25,1.1);
  }
}

function aurora(ctx,rng) {
  ctx.save();
  const glow=gradient(ctx,0,64,0,332,[[0,'#79e6b300'],[.57,'#79e6b380'],[1,'#b6b6e900']]);
  ctx.fillStyle=glow;
  ctx.beginPath();
  ctx.moveTo(0,213);
  ctx.bezierCurveTo(248,46,404,305,648,156);
  ctx.bezierCurveTo(781,74,867,89,920,70);
  ctx.lineTo(920,150);
  ctx.bezierCurveTo(850,151,785,159,658,238);
  ctx.bezierCurveTo(401,396,209,143,0,295);
  ctx.closePath();
  ctx.filter='blur(13px)';
  ctx.fill();
  ctx.restore();
  ridge(ctx,rng,395,113,'#1d3549',14);
  ridge(ctx,rng,426,92,'#102638',9);
  ctx.fillStyle=gradient(ctx,0,420,0,H,[[0,'#244544'],[1,'#0c232e']]);
  ctx.fillRect(0,420,W,H-420);
  for(let i=0;i<220;i++){
    const x=rng()*W,y=426+rng()*134;
    ctx.fillStyle=x>200&&x<710?'#90cdb13d':'#8facc829';
    ctx.fillRect(x,y,4+rng()*25,1);
  }
  polygon(ctx,'#102034',[[0,489],[185,505],[275,537],[370,560],[0,560]]);
}

export function landscape(index) {
  const ctx=surface(W,H);
  const rng=random(770+index*809);
  const [top,bottom,,light]=palettes[index];
  ctx.fillStyle=gradient(ctx,0,0,0,H,[[0,top],[.76,bottom],[1,bottom]]);
  ctx.fillRect(0,0,W,H);
  const glow=ctx.createRadialGradient(642,137,5,642,137,168);
  glow.addColorStop(0,light+'75');
  glow.addColorStop(1,light+'00');
  ctx.fillStyle=glow;
  ctx.fillRect(468,0,350,312);
  for(let i=0;i<120;i++) disk(ctx,rng()*W,rng()*310,.35+rng()*1.12,'#fff3d899');
  disk(ctx,642,137,[24,27,42,43,14][index],light);
  [city,snow,coast,desert,aurora][index](ctx,rng);
  grain(ctx,W,H,rng,.10);
  return ctx.canvas;
}
