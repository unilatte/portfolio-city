(() => {
  // Inner edges of the blinds in the same 2048 x 1536 coordinates as the windows.
  // Each row gives left, top, right, top at right, drop, and optional foreground cutouts.
  const blinds = [
    [541,-25,634,21,56], [1203,-12,1264,18,55], [1923,51,1954,66,53],
    [1426,60,1499,47,56], [1610,104,1720,85,56],
    [0,74,71,109,54], [93,122,185,168,54,[[177,217],[177,193],[104,155],[103,180]]],
    [858,88,951,134,55], [1203,79,1264,109,55],
    [1389,149,1462,136,55], [8,170,70,201,50], [206,179,232,192,53],
    [1197,214,1289,259,55], [1543,260,1574,254,55],
    [207,264,232,276,54], [276,290,386,271,55,[[351,332],[351,316],[276,329]]],
    [1197,305,1289,350,54], [1612,337,1684,324,55], [1848,310,1909,340,54],
    [671,337,731,367,53], [1464,364,1499,358,55],
    [0,371,68,405,52], [810,389,921,369,55], [89,415,181,461,53],
    [1193,434,1286,480,54], [670,437,731,467,53], [1612,474,1723,455,55],
    [1391,517,1502,497,55], [1817,514,1910,560,53], [1544,569,1576,563,56],
    [1309,580,1336,593,52,[[1336,644],[1312,633],[1309,634]]],
    [80,631,172,677,53], [424,619,485,649,54], [569,679,680,659,55],
    [268,710,341,697,55], [422,730,483,760,53],
    [1649,772,1723,758,55,[[1723,808],[1649,821]]],
    [72,835,165,881,53],
    [782,902,854,889,55], [782,990,892,970,55],
    [1986,862,2040,889,54,[[2040,909],[1994,886],[1993,918]]],
    [1986,970,2040,1025,22,[[1986,1020]],[[1991,973],[1991,1001]]],
    [1980,1126,2039,1155,54]
  ];
  const unit = 6000 / 2048;
  const neighbors = new Set(['810,389','1610,104','89,415','1391,517','782,990','1817,514']);
  const hideouts = {'858,88':'upper','1612,474':'east','569,679':'west'};
  const fragment = document.createDocumentFragment();
  for (const [x,y,right,end,drop,cutout=[],upper=[]] of blinds) {
    const top = Math.min(y,end);
    const pane = document.createElement('div');
    pane.className = 'window-blind';
    if(neighbors.has(`${x},${y}`)) {
      pane.classList.add('neighbor-window');
      pane.style.setProperty('--neighbor-height',(drop-4)*unit+'px');
    }
    const framed=!cutout.length && right-x>85 && x!==72 && x!==0;
    const hideout=hideouts[`${x},${y}`];
    if(hideout) pane.dataset.hideout=hideout;
    const edge=framed ? right+1 : right;
    const corners = [[x,y],...upper,[edge,end],[edge,end+drop],...cutout,[x,y+drop]];
    const polygon = corners.map(([a,b]) => `${(a-x)*unit}px ${(b-top)*unit}px`).join(',');
    Object.assign(pane.style,{
      left:x*unit+'px', top:top*unit+'px', width:(edge-x)*unit+'px',
      height:(drop+Math.abs(end-y))*unit+'px', clipPath:`polygon(${polygon})`
    });
    // Slide a clean opening over the stationary artwork, never the clipped photo.
    const slope=(end-y)/(edge-x);
    pane.style.setProperty('--slant',Math.atan(slope)+'rad');
    pane.style.setProperty('--edge',(y-top)*unit+'px');
    pane.style.setProperty('--travel',(drop+3)*unit+'px');
    pane.style.setProperty('--lift','-6px');
    if(x===72 && y===835){
      // Trace the branches in native map pixels. This mask never moves.
      Object.assign(pane.style,{
        left:'210px',top:'2443px',width:'273px',height:'272px',
        clipPath:'polygon(0 0,273px 131px,273px 243px,260px 228px,254px 210px,249px 234px,235px 255px,234px 267px,160px 231px,147px 220px,136px 198px,132px 184px,140px 184px,103px 129px,88px 155px,75px 174px,84px 175px,73px 191px,71px 186px,36px 169px,0 151px)'
      });
      pane.style.setProperty('--travel','170px');
    }
    fragment.append(pane);
  }
  document.querySelector('#city').append(fragment);
  document.querySelectorAll('.window-blind,.garage-shutter').forEach(cover=>{
    cover.addEventListener('pointerenter',event=>{
      if(event.pointerType!=='touch') cover.classList.add('hovered');
    });
    cover.addEventListener('pointerleave',()=>cover.classList.remove('hovered'));
  });

  // Touch screens have no persistent hover. Keep one cover open until the next tap.
  let tapped;
  document.addEventListener('click',event=>{
    const cover=event.target.closest('.window-blind,.garage-shutter');
    const previous=tapped;
    tapped?.classList.remove('tapped');
    tapped=null;
    if(!cover || previous===cover || event.target.closest('.secret-letter')) return;
    if(event.pointerType==='touch' || matchMedia('(hover:none)').matches){
      tapped=cover;
      tapped.classList.add('tapped');
    }
  });
})();
