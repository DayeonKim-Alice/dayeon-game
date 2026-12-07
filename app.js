// ===== 다연이의 범인 찾기 게임 (웹 / 앱 버전) =====
// 사건 내용은 data.js 의 CASES 에 있어요.

const $ = (id) => document.getElementById(id);
let now = 0;                    // 지금 플레이 중인 사건 번호 (0~3)
let seen = [false, false, false];
let mapZoom = 1;

// ----- 저장 (해결한 사건, 소리 설정) -----
const store = {
  get(key, def) { try { return JSON.parse(localStorage.getItem(key)) ?? def; } catch { return def; } },
  set(key, val) { try { localStorage.setItem(key, JSON.stringify(val)); } catch {} },
};
let solved = store.get('solved', []);      // 맞힌 사건 번호 목록
let soundOn = store.get('soundOn', true);

// ----- 글자 처리 -----
function esc(s) {
  return s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
}
// '■'로 시작하면 제목, '•'로 시작하면 목록, 빈 줄은 간격
function toHtml(text) {
  return text.split('\n').map((line) => {
    const t = line.trim();
    if (!t) return '<div class="gap"></div>';
    if (t.startsWith('■')) return `<h3>${esc(t)}</h3>`;
    if (t.startsWith('•') || /^[①②③④⑤]/.test(t)) return `<p class="bullet">${esc(t)}</p>`;
    return `<p>${esc(t)}</p>`;
  }).join('');
}
// 이름 뒤에 은/는 (받침이 있으면 '은')
function eunNeun(name) {
  const code = name.charCodeAt(name.length - 1);
  if (code >= 0xAC00 && code <= 0xD7A3 && (code - 0xAC00) % 28 !== 0) return name + '은';
  return name + '는';
}

// ----- 화면 전환 -----
function show(name) {
  document.querySelectorAll('.screen').forEach((s) => s.classList.remove('active'));
  $('s-' + name).classList.add('active');
  const sc = $('s-' + name).querySelector('.scroll');
  if (sc) sc.scrollTop = 0;
}

function go(name) {
  if (name === 'genre') buildGenre();
  if (name === 'story' || name === 'alibi' || name === 'pick') fillCase();
  show(name);
}

// ----- 2. 장르 버튼 -----
function buildGenre() {
  $('genreGrid').innerHTML = CASES.map((c, i) => `
    <button class="btn genre-btn" data-case="${i}">
      ${i + 1}. ${esc(c.title)}
      ${solved.includes(i) ? '<span class="solved">✔ 해결</span>' : ''}
    </button>`).join('');
}

function startCase(i) {
  now = i;
  seen = [false, false, false];
  fillCase();
  show('story');
}

// ----- 3·4·5 화면 내용 채우기 -----
function fillCase() {
  const c = CASES[now];
  const story = $('s-story');
  story.style.setProperty('--genre-bg', c.bg);
  story.style.setProperty('--genre-fg', c.fg);
  $('storyTitle').textContent = c.title;
  $('storyText').innerHTML = toHtml(c.story);

  $('alibiTitle').textContent = `용의자 알리바이 요약 (${c.title})`;
  let html = c.note ? `<p class="note">${esc(c.note)}</p>` : '';
  c.suspects.forEach((s) => {
    html += `<p class="name">● ${esc(s.name)}</p>` + toHtml(s.info);
  });
  $('alibiText').innerHTML = html;

  $('clueBtns').innerHTML = [0, 1, 2].map((k) => `
    <button class="btn clue-btn ${seen[k] ? 'seen' : ''}" data-clue="${k}">
      단서 ${k + 1}${seen[k] ? ' ✔' : ''}
    </button>`).join('');

  $('pickTitle').textContent = `${c.who}은 누구일까요?`;
  $('suspectGrid').innerHTML = c.suspects.map((s, k) => `
    <button class="btn suspect-btn" data-suspect="${esc(s.name)}">
      ${PERSON_SVG}
      <small>용의자 ${k + 1}</small>
      ${esc(s.name)}
    </button>`).join('');
}

const PERSON_SVG = `<svg viewBox="0 0 64 64" aria-hidden="true">
  <circle cx="32" cy="21" r="12" fill="#C9A77C" stroke="#5A3B1E" stroke-width="2"/>
  <path d="M10 60c0-14 10-22 22-22s22 8 22 22" fill="#A07850" stroke="#5A3B1E" stroke-width="2"/>
</svg>`;

// ----- 단서 팝업 -----
function openClue(k) {
  seen[k] = true;
  const b = document.querySelector(`[data-clue="${k}"]`);
  b.classList.add('seen');
  b.textContent = `단서 ${k + 1} ✔`;
  $('clueTitle').textContent = `단서 ${k + 1}`;
  $('clueText').innerHTML = toHtml(CASES[now].clues[k]);
  $('clueText').scrollTop = 0;
  $('clueModal').hidden = false;
}

// ----- 구조도 팝업 -----
function openMap() {
  mapZoom = 1;
  $('mapTitle').textContent = CASES[now].title + ' 구조도';
  $('mapImg').src = CASES[now].map;
  applyZoom();
  $('mapModal').hidden = false;
}
function applyZoom() { $('mapImg').style.width = (mapZoom * 100) + '%'; }

function closeModals() {
  $('clueModal').hidden = true;
  $('mapModal').hidden = true;
}

// ----- 범인 지목 -----
function pick(name) {
  const c = CASES[now];
  if (name === c.answer) {
    if (!solved.includes(now)) { solved.push(now); store.set('solved', solved); }
    showAnswer(true);
  } else {
    $('wrongText').innerHTML = `${esc(eunNeun(name))} ${c.who}이 아니에요.<br>단서를 다시 살펴보세요!`;
    show('wrong');
  }
}

function showAnswer(correct) {
  const c = CASES[now];
  const head = $('answerHead');
  head.textContent = correct ? '정답입니다!' : '정답 공개';
  head.classList.toggle('reveal', !correct);
  $('answerLine').innerHTML = `${c.who}은 바로 <b>${esc(c.answer)}</b> 입니다!`;
  $('explainText').innerHTML = toHtml(c.explain);
  show('answer');
}

// ----- 음악 -----
const music = $('music');
music.volume = 0.6;
function updateSoundBtn() {
  $('soundBtn').textContent = soundOn ? '🔊' : '🔇';
  $('soundBtn').setAttribute('aria-label', soundOn ? '음악 끄기' : '음악 켜기');
}
function playMusic() { if (soundOn) music.play().catch(() => {}); }
$('soundBtn').addEventListener('click', () => {
  soundOn = !soundOn;
  store.set('soundOn', soundOn);
  updateSoundBtn();
  soundOn ? playMusic() : music.pause();
});
updateSoundBtn();

// ----- 버튼 클릭 처리 (한 곳에서) -----
document.addEventListener('click', (e) => {
  const t = e.target.closest('button, .modal');
  if (!t) return;
  if (t.classList.contains('modal') && e.target === t) { closeModals(); return; }   // 바깥 누르면 닫기
  if (t.dataset.go) {
    if (t.dataset.go === 'genre') playMusic();   // 브라우저는 첫 터치 뒤에만 소리를 낼 수 있음
    go(t.dataset.go);
  } else if (t.dataset.case) startCase(+t.dataset.case);
  else if (t.dataset.clue) openClue(+t.dataset.clue);
  else if (t.dataset.suspect) pick(t.dataset.suspect);
  else if (t.dataset.action) {
    const a = t.dataset.action;
    if (a === 'map') openMap();
    if (a === 'close') closeModals();
    if (a === 'reveal') showAnswer(false);
    if (a === 'zoomIn') { mapZoom = Math.min(3, mapZoom + 0.5); applyZoom(); }
    if (a === 'zoomOut') { mapZoom = Math.max(1, mapZoom - 0.5); applyZoom(); }
  }
});
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeModals(); });

// ----- 오프라인 실행 (앱처럼 설치했을 때) -----
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
