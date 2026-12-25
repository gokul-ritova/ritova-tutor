let active;
export function pause() { active?.(); }
function el(tag, text, parent) {
  const element = document.createElement(tag);
  element.textContent = text;
  parent.append(element);
  return element;
}
function setup(panel, lines, timings) {
  const name = panel.dataset.player;
  const scenes = [...panel.querySelectorAll('.scenes svg')];
  const steps = [...panel.querySelectorAll('.pad text')];
  const words = r => r.caption || r.text;
  const caption = el('p',words(lines[0]),panel);
  caption.className = 'caption';
  const controls = el('div','',panel);
  controls.className = 'row';
  const play = el('button','Play',controls);
  play.className = 'primary';
  el('small','Synthetic voice',controls);
  const cc = el('button','Captions',controls);
  cc.setAttribute('aria-pressed','true');
  cc.onclick = () => {
    caption.hidden = !caption.hidden;
    cc.setAttribute('aria-pressed',!caption.hidden);
  };
  const status = el('small','',controls);
  status.setAttribute('role','status');
  const read = el('details','',panel);
  el('summary','Read instead · Transcript',read);
  lines.forEach(line => el('p',words(line),read));
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const story = scenes.length ? el('button','Still storyboard',controls) : null;
  let all = motion.matches, index = 0;
  function draw() {
    caption.textContent = words(lines[index]);
    scenes.forEach((scene,i) => scene.toggleAttribute('hidden',!all && i !== (index<3 ? 0 : index<11 ? 1 : 2)));
    steps.forEach((step,i) => step.toggleAttribute('hidden', !all && !read.open && i>index));
    story?.setAttribute('aria-pressed',all);
  }
  if (story) story.onclick = () => { all = !all; draw(); };
  motion.onchange = () => { all = motion.matches; draw(); };
  read.ontoggle = () => { if (read.open) pause(); draw(); };
  draw();
  const firstMissing = lines.findIndex(r => timings[r.id]?.text !== r.text || timings[r.id]?.voice !== 'af_heart');
  const clips = lines.slice(0,firstMissing < 0 ? lines.length : firstMissing).map(r => timings[r.id]);
  if (firstMissing >= 0) {
    const availability = document.createElement('p');
    availability.className = 'meta';
    availability.textContent = clips.length ? 'Play the opening excerpt or read the full story below.' :
      'Text lesson · Follow the illustration and try the question below.';
    panel.insertBefore(availability, controls);
  }
  if (!clips.length) {
    controls.hidden = true;
    read.open = true;
    all = true;
    draw();
    return;
  }
  const audio = new Audio();
  audio.preload = 'none';
  const track = el('input','',controls);
  track.type = 'range';
  track.setAttribute('aria-label','Seek in seconds');
  track.min = 0;
  track.max = clips.at(-1).start + clips.at(-1).duration;
  track.step = .01;
  track.value = 0;
  let playing = false, offset = 0, loaded = -1, waiting = 0;
  function stop() {
    if (playing && loaded === index) offset = audio.currentTime;
    playing = false;
    audio.pause();
    play.textContent = 'Play';
    status.textContent = '';
    if (active === stop) active = null;
  }
  function error() {
    stop();
    status.textContent = 'Cannot play this clip. Read the transcript below.';
    read.open = true;
  }
  function run() {
    if (active !== stop) pause();
    active = stop;
    playing = true;
    waiting = 0;
    play.textContent = 'Pause';
    status.textContent = 'Loading audio';
    if (loaded !== index) {
      loaded = index;
      audio.src = 'media/audio/' + lines[index].id + '.wav';
    }
    audio.currentTime = offset;
    draw();
    audio.play().catch(e => { if (e.name !== 'AbortError') error(); });
  }

  play.onclick = () => {
    if (playing) {
      offset = audio.currentTime;
      stop();
    } else run();
  };
  audio.onplaying = () => status.textContent = '';
  audio.ontimeupdate = () => {
    if (playing && loaded === index) track.value = clips[index].start + audio.currentTime;
  };
  audio.onended = () => {
    if (!playing) return;
    index++;
    offset = 0;
    loaded = -1;
    if (index === clips.length) {
      stop();
      index = 0;
      track.value = 0;
      play.textContent = 'Replay';
      if (firstMissing >= 0) {
        read.open = true;
        all = true;
        draw();
      }
    } else if (name === 'moon' && (index === 3 || index === 5)) {
      stop();
      waiting = index === 3 ? 90 : 180;
      status.textContent = waiting === 90 ? 'Move to the top or press Play.' : 'Move to the left or press Play.';
      active = () => { waiting = 0; stop(); };
    } else run();
  };
  if (name === 'moon') panel.addEventListener('discover',e => {
    if (waiting && Math.abs(e.detail-waiting) <= 5) run();
  });
  track.oninput = () => {
    index = 0;
    while (clips[index+1]?.start <= +track.value) index++;
    offset = +track.value-clips[index].start;
    waiting = 0;
    draw();
    if (playing) run();
  };
}
export async function initMedia() {
  const rows = await fetch('media/narration.json').then(r => r.json());
  const timings = await fetch('media/audio/timing.json').then(r => r.json()).catch(() => ({}));
  document.querySelectorAll('[data-player]').forEach(panel =>
    setup(panel, rows.filter(r => r.screen === panel.dataset.player), timings));
}
