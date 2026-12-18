(() => {
  const panes = [...document.querySelectorAll('.neighbor-window')];
  const view = document.querySelector('#viewport');
  const AudioEngine = window.AudioContext || window.webkitAudioContext;
  if (!panes.length || !AudioEngine) return;
  let context, cry, source, timer;

  // A short rising "waaah" with vowel resonances, vibrato and a breath between calls.
  function makeCry() {
    const rate = 22050;
    const buffer = context.createBuffer(1, Math.round(rate * 1.65), rate);
    const samples = buffer.getChannelData(0);
    const wave = x => Math.sin(2 * Math.PI * x);
    let phase = 0;
    for (let i = 0; i < rate * 1.38; i++) {
      const t = i / rate;
      const pitch = 168 + 215 * Math.min(1,t/.14) - 92*t + 11*wave(6*t) + 4*wave(33*t);
      phase += pitch/rate;
      const envelope = Math.min(1,t/.055,(1.38-t)/.24);
      let voice = 0;
      for (let k = 1; k <= 14; k++) {
        const hz = pitch*k;
        const peak = (center,width) => Math.exp(-(((hz-center)/width)**2));
        voice += wave(phase*k) * (.28/k + peak(800,180) + .65*peak(1180,210) + .23*peak(2600,280));
      }
      samples[i] = .095 * envelope * Math.tanh(voice);
    }
    return buffer;
  }
  function play() {
    if (source || context?.state !== 'running' || !open()) return;
    cry ??= makeCry();
    source = context.createBufferSource();
    source.buffer = cry;
    source.loop = true;
    source.connect(context.destination);
    source.start();
  }
  function open() {
    return !document.hidden && !view.matches('.painting,.dragging') &&
      panes.some(pane=>pane.matches('.hovered,.tapped'));
  }
  function sync() {
    clearTimeout(timer);
    if (open()) {
      timer = setTimeout(play, 320);
    } else if (source) {
      source.stop();
      source.disconnect();
      source = null;
    }
  }
  function enableSound() {
    context ??= new AudioEngine();
    if (context.state !== 'running') context.resume().then(sync).catch(()=>{});
    else if (open() && !source) sync();
  }
  for (const pane of panes) pane.addEventListener('pointerenter',enableSound);
  for (const event of ['click','keydown','pointerup']) document.addEventListener(event,enableSound);
  const observer = new MutationObserver(sync);
  for (const el of [...panes,view]) observer.observe(el,{attributes:true,attributeFilter:['class']});
  document.addEventListener('visibilitychange',sync);
})();
