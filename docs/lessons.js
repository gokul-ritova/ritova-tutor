import {pause} from './player.js';
const $ = id => document.getElementById(id);

export function numberTask(id, prompt, accept, messages, state = {tries:[]}, done = () => {}) {
  const form = document.createElement('form'), label = document.createElement('label');
  const input = document.createElement('input'), send = document.createElement('button');
  const note = document.createElement('p');
  input.type = 'number';
  input.step = 'any';
  input.required = true;
  label.append(prompt,input);
  send.textContent = 'See answer';
  send.className = 'primary';
  note.setAttribute('role','status');
  form.append(label,send);
  $(id).append(form,note);
  function show() {
    if (!state.tries.length) return;
    form.hidden = state.done;
    note.textContent = messages[state.right ? 0 : state.done ? 2 : 1];
    send.textContent = 'Try again';
  }
  form.onsubmit = e => {
    e.preventDefault();
    if (state.done) return;
    state.tries.push(input.valueAsNumber);
    state.right = accept(input.valueAsNumber);
    state.done = state.right || state.tries.length === 2;
    show();
    if (!state.done) { input.focus(); input.select(); }
    done(state);
  };
  show();
}

function selection(id, answer, messages, finish) {
  const form = $(id);
  let tried = false;
  form.onsubmit = e => {
    e.preventDefault();
    const values = Array.from(form.querySelectorAll('select'), el => el.value);
    const right = values.join('') === answer;
    form.nextElementSibling.textContent = messages[right ? 0 : tried ? 2 : 1];
    if (right || tried) {
      form.hidden = true;
      finish();
    } else {
      tried = true;
      form.querySelector('button').textContent = 'Try again';
      form.querySelector('select').focus();
    }
  };
}

function orbit(finish) {
  const svg = $('orbit'), angle = $('angle');
  let guessing = false;
  function draw(degrees) {
    const rad = degrees * Math.PI / 180, c = Math.cos(rad);
    $('satellite').setAttribute('transform','translate(' + (137+91*c) + ' ' + (122-91*Math.sin(rad)) + ')');
    const side = degrees <= 180 ? 1 : 0;
    $('lit').setAttribute('d','M394 64 A58 58 0 0 ' + side + ' 394 180 A' +
      Math.abs(58*c) + ' 58 0 0 ' + (c < 0 ? side : 1-side) + ' 394 64Z');
    $('phase').textContent = guessing ? 'The Moon is marked below Earth.' :
      degrees === 180 ? 'Full moon. We see the whole bright face.' :
      degrees % 180 === 90 ? 'Quarter moon. Half the disc looks bright.' :
      degrees % 360 === 0 ? 'New moon. The bright side faces away.' :
      c > 0 ? 'A bright crescent.' : 'More than half looks bright.';
    $('lit').toggleAttribute('hidden',guessing);
    $('cover').toggleAttribute('hidden',!guessing);
  }
  function move() {
    draw(+angle.value);
    svg.dispatchEvent(new CustomEvent('discover',{detail:+angle.value}));
  }
  angle.oninput = move;
  function drag(e) {
    if (guessing) return;
    const p = new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse());
    angle.value = Math.round(((Math.atan2(122-p.y,p.x-137)*180/Math.PI + 360)%360)/5)*5;
    move();
  }
  svg.onpointerdown = e => { svg.setPointerCapture(e.pointerId); drag(e); };
  svg.onpointermove = e => { if (svg.hasPointerCapture(e.pointerId)) drag(e); };
  draw(0);
  $('predict').onclick = () => {
    pause();
    angle.disabled = guessing = true;
    angle.value = 270;
    draw(270);
    $('predict').hidden = true;
    $('prediction').hidden = false;
    $('prediction').querySelector('select').focus();
  };
  selection('prediction','Half a bright disc',[
    'Yes. You see half a bright disc.',
    'Not yet. Picture the sunlight coming from the right as you look down from Earth.',
    'Half a bright disc. From Earth we see equal parts of the light and dark sides.'
  ],() => { angle.disabled = guessing = false; draw(270); finish('moon'); });
}

export function initLessons(record) {
  const buttons = [...document.querySelectorAll('[data-open]')];
  function expand() {
    buttons.forEach(b => b.hidden = false);
    $('more').hidden = true;
  }
  $('more').onclick = expand;
  buttons.forEach(b => b.onclick = () => {
    pause();
    buttons.forEach(other => {
      $(other.dataset.open).hidden = other !== b;
      other.setAttribute('aria-pressed',other === b);
    });
    $('finished').replaceChildren();
    $('lessonPick').scrollIntoView();
  });
  function finish(id) {
    record(id);
    expand();
    $('finished').textContent = 'Lesson finished. ';
    for (const b of buttons.filter(b => b.dataset.open !== id)) {
      const option = b.cloneNode(true);
      option.onclick = () => { b.click(); b.focus(); };
      $('finished').append(option,' ');
    }
  }
  numberTask('last','10 °C: 18 + 32 = ? (°F)', n => n === 50, [
    'Yes, 50 °F.', 'Not yet. Add 30 to 18, then add 2.', '18 + 32 = 50 °F.'
  ],undefined,state => { $('convert').hidden = !state.done; });
  numberTask('convert','Convert 30 °C to °F',n => n === 86, [
    'Yes, 86 °F.', 'Not yet. Subtract a tenth of the doubled number before adding 32.', '60 − 6 + 32 = 86 °F.'
  ],undefined,state => { if (state.done) finish('heat'); });
  selection('sort','scc',[
    'Yes. Mass stays the same. Weight and stretch both change.',
    'Not yet. The pull changes, but nothing leaves the suitcase.',
    'Mass stays the same. Less pull means less weight and less stretch.'
  ],() => finish('mass'));
  orbit(finish);
}
