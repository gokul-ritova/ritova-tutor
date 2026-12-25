import {initLessons, numberTask} from './lessons.js';
import {initMedia, pause} from './player.js';
import {initModel} from './model.js';
const $ = id => document.getElementById(id);
const slides = Array.from(document.querySelectorAll('[data-notes]'));
const guide = $('guide');
const header = document.querySelector('header');
function measureHeader() {
  document.documentElement.style.setProperty('--bar', `${header.offsetHeight + 4}px`);
}
new ResizeObserver(measureHeader).observe(header);
const key = 'kb-visit';
let visit = {};
try { visit = JSON.parse(sessionStorage.getItem(key)) || {}; } catch {}
function save() {
  try { sessionStorage.setItem(key, JSON.stringify(visit)); } catch {}
  summary();
}
let deck = false, position = 0, back = null, openedLesson = false;
const names = ['Headline', 'Investor detail', 'Full diligence'];
function depth(level, explanation) {
  document.body.dataset.level = level;
  $('depthName').textContent = names[level];
  $('reason').hidden = !explanation;
  $('reason').textContent = explanation ? 'Showing ' + names[level] + ' ' + explanation + ' · Change above' : '';
  document.querySelectorAll('[data-depth]').forEach(b =>
    b.setAttribute('aria-pressed', Number(b.dataset.depth) === level));
  document.querySelectorAll('[data-open]').forEach((b,i) => b.hidden = i > 0 && level === 0);
  $('more').hidden = level !== 0;
  document.querySelectorAll('main details:not([data-player] details)').forEach(d => d.open = level === 2);
}
function current() {
  if (deck) return position;
  return slides.reduce((n, el, i) => el.getBoundingClientRect().top <= innerHeight * .45 ? i : n, 0);
}
function go(target, historyMode = 'replaceState') {
  const slide = $(target);
  if (!slides.includes(slide)) return;
  if (target !== 'depth') back = null;
  guide.open = false;
  pause();
  position = slides.indexOf(slide);
  if (historyMode && location.hash !== '#' + target) {
    history[historyMode](null, '', '#' + target);
  }
  if (deck) {
    slides.forEach(el => el.hidden = el !== slide);
    $('notes').textContent = slide.dataset.notes;
    $('prev').disabled = position === 0;
    $('next').disabled = position === slides.length - 1;
    visit.position = target;
    save();
  }
  slide.tabIndex = -1;
  slide.focus({preventScroll:true});
  measureHeader();
  slide.scrollIntoView();
}
document.addEventListener('click', e => {
  if (!guide.contains(e.target)) guide.open = false;
  const link = e.target.closest('a[href^="#"]');
  if (!link || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  if (link.closest('#offer')) {
    $('undo').hidden = false;
    $('undo').setAttribute('role','status');
  }
  if (link.closest('#undo')) $('undo').hidden = true;
  go(link.hash.slice(1), 'pushState');
});
document.addEventListener('focusin', e => {
  if (!guide.contains(e.target)) guide.open = false;
});
window.addEventListener('hashchange', () => go(location.hash.slice(1) || 'start', null));
$('change').onclick = () => {
  back = slides[current()].id;
  go('depth');
};
document.querySelectorAll('[data-depth]').forEach(b => b.onclick = () => {
  visit.depth = Number(b.dataset.depth);
  depth(visit.depth, 'because you chose it.');
  save();
  go(back && back !== 'depth' ? back : 'problem');
  back = null;
});
depth(visit.depth ?? 0, visit.depth == null ? '' : 'because you chose it.');
function present(on) {
  if (on === deck) return;
  const origin = current();
  deck = on;
  document.body.classList.toggle('deck',deck);
  $('deckbar').hidden = !deck;
  $('notes').hidden = true;
  $('present').lastElementChild.textContent = deck ? 'Exit' : 'Present';
  if (deck) {
    depth(1,'for this presentation.');
    document.documentElement.requestFullscreen?.().catch(()=>{});
  } else {
    if (document.fullscreenElement) document.exitFullscreen();
    slides.forEach(el => el.hidden = false);
    depth(visit.depth ?? 0,visit.depth == null ? '' : 'because you chose it.');
  }
  const resume = on && !location.hash && slides.some(slide => slide.id === visit.position);
  go(resume ? visit.position : slides[origin].id);
}
$('present').onclick = () => present(!deck);
document.onfullscreenchange = () => { if (!document.fullscreenElement) present(false); };
$('speaker').onclick = () => $('notes').hidden = !$('notes').hidden;
$('next').onclick = () => go(slides[position + 1].id);
$('prev').onclick = () => go(slides[position - 1].id);
document.addEventListener('keydown', e => {
  if (guide.open) {
    if (e.key === 'Escape') {
      guide.open = false;
      guide.querySelector('summary').focus();
    }
    return;
  }
  if (!deck || e.altKey || e.metaKey || e.ctrlKey) return;
  if (e.key === 'Escape') return present(false);
  if (e.target.matches?.('input, select, textarea')) return;
  const control = {ArrowRight:'next',ArrowLeft:'prev',ArrowDown:'next',ArrowUp:'prev',
    PageDown:'next',PageUp:'prev',p:'speaker',P:'speaker'}[e.key];
  if (control) { e.preventDefault(); $(control).click(); }
});

function summary() {
  const lines = [];
  if (visit.first) lines.push('You saw how to estimate doubling time.');
  if (visit.city?.done) lines.push(visit.city.right ? 'You worked out the city’s growth rate.' : 'You saw how to find the city’s growth rate.');
  if (visit.prices?.done) lines.push(visit.prices.right ? 'You found the doubling time for prices.' : 'You revisited the rule with prices.');
  const finished = (visit.finished ?? []).map(id => $(id).querySelector('h3').textContent);
  lines.push(finished.length ? 'Lessons you finished: ' + finished.join('; ') + '.' : openedLesson ? 'You opened a lesson. You can return to it whenever you like.' : 'You skipped the lesson. It’s still here if you’d like it.');
  $('summary').textContent = lines.join(' ');
}
function answer() {
  $('choices').hidden = true;
  $('years').textContent = '≈ 9 years';
  $('worked').hidden = false;
  $('worked').querySelector('strong').textContent = visit.first === '9' ? 'Yes, about 9 years.' :
    visit.first === '?' ? 'Fair. Here it is.' : 'About 9 years. Here’s the step.';
}
$('choices').onclick = e => {
  const b = e.target.closest('button');
  if (!b) return;
  visit.first = b.dataset.years;
  answer();
  save();
  $('worked').focus();
};
if (visit.first) answer();
function offer() {
  $('offer').hidden = !(visit.first === '9' && visit.city?.right && visit.city.tries.length === 1);
}
numberTask('rate', 'Yearly growth (%)', n => n >= 5.5 && n <= 6.5, [
  'Yes, about 6%. You worked that out yourself.',
  'Not yet. This one is harder than it looks, and you can do it. The step that decides it: 72 ÷ years gives the rate.',
  '72 ÷ 12 = 6% a year.'
], visit.city ??= {tries:[]}, () => { save(); offer(); });
numberTask('prices', 'Years', n => n >= 23 && n <= 25, [
  'Yes, about 24 years.', 'Not yet. Divide 72 by the yearly percentage.', '72 ÷ 3 = 24 years.'
], visit.prices ??= {tries:[]}, save);
offer();
summary();
initLessons(id => {
  visit.finished ??= [];
  if (!visit.finished.includes(id)) visit.finished.push(id);
  save();
});
$('lessonPick').addEventListener('click', e => {
  if (e.target.closest('[data-open]')) { openedLesson = true; summary(); }
});
initModel();
measureHeader();
initMedia().then(() => {
  if (location.hash) go(location.hash.slice(1), null);
});
const sources = [...$('sample').children];
const outline = ['Inner bottle and outer shell','The gap between the walls','Shiny surfaces','The lid'].map((title,i) => ({title,refs:[i]}));
function drawOutline(selected) {
  $('items').replaceChildren();
  sources.forEach((s,i) => s.classList.toggle('marked',selected?.refs.includes(i) ?? false));
  function changed(item) {
    drawOutline(item);
    $('updated').textContent = 'Updated: you changed this.';
  }
  outline.forEach((item,i) => {
    const row = document.createElement('div');
    $('items').append(row);
    function action(label,handler) {
      const b = document.createElement('button');
      b.textContent = label;
      b.onclick = handler;
      row.append(b);
      return b;
    }
    const select = action(item.title, () => drawOutline(item));
    select.setAttribute('aria-pressed', selected === item);
    if (selected === item) select.focus({preventScroll:true});
    action('Rename', () => {
      const label = document.createElement('label'), field = document.createElement('input');
      label.append('Idea name',field);
      field.maxLength = 80;
      field.value = item.title;
      row.replaceChildren(label);
      const apply = action('Save', () => {
        if (!field.value.trim()) return field.focus();
        item.title = field.value.trim();
        changed(item);
      });
      action('Cancel', () => drawOutline(item));
      field.onkeydown = e => { if (e.key === 'Enter') apply.click(); };
      field.focus();
    });
    if (outline.length > 1) {
      const j = i === outline.length - 1 ? i-1 : i+1;
      action(j > i ? 'Merge with next' : 'Merge with previous', () => {
        item.title += ' + ' + outline[j].title;
        item.refs.push(...outline.splice(j,1)[0].refs);
        changed(item);
      });
    }
    action('Remove', () => { outline.splice(i,1); changed(outline[i] || outline[i-1]); });
  });
}
$('outline').onclick = () => { $('outline').hidden = true; drawOutline(outline[0]); };
$('clear').onclick = () => {
  try { sessionStorage.removeItem(key); } catch {}
  location.reload();
};
