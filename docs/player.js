// Silent, still rendering of the scripted lines. Speech stays withheld until device checks are recorded.
function el(tag, text, parent) {
  const element = document.createElement(tag);
  element.textContent = text;
  parent.append(element);
  return element;
}
function steps(lines, start, parent) {
  const list = el('ol','',parent);
  list.className = 'story';
  list.start = start + 1;
  lines.forEach(line => el('li',line.caption || line.text,list));
}
function setup(panel, lines) {
  const scenes = [...panel.querySelectorAll('.scenes svg')];
  const label = el('p','Silent version · Still pictures with the full text.',panel);
  label.className = 'meta';
  panel.prepend(label);
  if (!scenes.length) return steps(lines, 0, panel);
  let next = 0;
  scenes.forEach((scene,i) => {
    const figure = document.createElement('figure');
    scene.replaceWith(figure);
    figure.append(scene);
    const count = Number(scene.dataset.lines);
    el('figcaption','Scene ' + (i+1) + ' of ' + scenes.length,figure);
    steps(lines.slice(next,next+count), next, figure);
    next += count;
  });
}
export async function initMedia() {
  const rows = await fetch('media/narration.json').then(r => r.json());
  document.querySelectorAll('[data-player]').forEach(panel =>
    setup(panel, rows.filter(r => r.screen === panel.dataset.player)));
}
