// شواهد الحروف: لكل حرف آيتان قصيرتان ساكنًا ومفتوحًا ومضمومًا ومكسورًا، بصوت الشيخ أيمن سويد (البيانات في data/shawahid.js)
const SH_STATES = { sukun: 'ساكن', fatha: 'مفتوح', damma: 'مضموم', kasra: 'مكسور' };
let shLetter = null, shBtn = null;
const shAudio = new Audio();
shAudio.addEventListener('ended', () => stopShahid());

// فيديوهات الحروف من Google Drive لكل حالة (data/sukun-videos.js و fatha-videos.js و damma-videos.js و kasra-videos.js): لا يُحمَّل الفيديو إلا عند الضغط، ويُغلق عند تشغيل صوت أو فيديو آخر
const SH_VIDEOS = {
  sukun: typeof TJW_SUKUN_VIDEOS !== 'undefined' ? TJW_SUKUN_VIDEOS : {},
  fatha: typeof TJW_FATHA_VIDEOS !== 'undefined' ? TJW_FATHA_VIDEOS : {},
  damma: typeof TJW_DAMMA_VIDEOS !== 'undefined' ? TJW_DAMMA_VIDEOS : {},
  kasra: typeof TJW_KASRA_VIDEOS !== 'undefined' ? TJW_KASRA_VIDEOS : {}
};

function closeDriveVideo() {
  const box = document.querySelector('#shawahid-box .sk-player');
  if (!box) return;
  const b = box.previousElementSibling;
  box.remove();
  b.textContent = '▶ شاهدي فيديو المخرج'; b.setAttribute('aria-expanded', 'false');
}

function toggleDriveVideo(btn) {
  const wasOpen = btn.getAttribute('aria-expanded') === 'true';
  stopShahid();
  if (wasOpen) return;
  document.querySelectorAll('#makharij-screen video').forEach(v => v.pause());
  const h = btn.dataset.h;
  const url = 'https://drive.google.com/file/d/' + SH_VIDEOS[h][shLetter];
  btn.insertAdjacentHTML('afterend', `<div class="sk-player">
      <iframe src="${url}/preview" title="فيديو حرف ${shLetter} ${SH_STATES[h]}" allow="autoplay; fullscreen" allowfullscreen></iframe>
      <a href="${url}/view" target="_blank" rel="noopener">إن لم يظهر الفيديو، افتحيه في Google Drive</a></div>`);
  btn.textContent = '✕ إغلاق الفيديو'; btn.setAttribute('aria-expanded', 'true');
}

function stopShahid() {
  closeDriveVideo();
  shAudio.pause();
  if (shBtn) { shBtn.textContent = '▶ استماع'; shBtn.classList.remove('on'); shBtn = null; }
}

function playShahid(file, btn) {
  if (shBtn === btn) return stopShahid();
  stopShahid();
  document.querySelectorAll('#makharij-screen video').forEach(v => v.pause());
  const err = btn.closest('.sh-item').querySelector('.sh-err');
  err.hidden = true;
  shBtn = btn; btn.textContent = '■ إيقاف'; btn.classList.add('on');
  shAudio.onerror = () => { err.hidden = false; stopShahid(); };
  shAudio.src = 'media/shawahid/' + file + '.mp3';
  shAudio.play().catch(() => {});
}

// يلوّن الحرف المقصود مع حركته داخل كلمته
function shAyah(wordIdx, at, text) {
  return text.split(' ').map((w, k) => {
    if (k !== wordIdx) return esc(w);
    let end = at + 1;
    while (end < w.length && !/[\u0621-\u063A\u0640-\u064A\u0671]/.test(w[end])) end++;
    return `<span class="w">${esc(w.slice(0, at))}<span class="l">${esc(w.slice(at, end))}</span>${esc(w.slice(end))}</span>`;
  }).join(' ');
}

function renderShawahid() {
  const box = document.getElementById('shawahid-box');
  if (!box || typeof TJW_SHAWAHID === 'undefined') return;
  stopShahid();
  const letters = [...new Set(TJW_SHAWAHID.map(r => r[0]))];
  if (!shLetter) shLetter = letters[0];
  const pad = n => String(n).padStart(3, '0');
  box.innerHTML = `
    <div class="section-label">شواهد الحروف</div>
    <div class="sh-letters" role="group" aria-label="اختاري الحرف">
      ${letters.map(l => `<button class="sh-lt" data-l="${l}" aria-pressed="${l === shLetter}">${l}</button>`).join('')}
    </div>
    ${Object.keys(SH_STATES).map(h => `<div class="sh-card"><div class="sh-state">${shLetter} ${SH_STATES[h]}</div>
      ${SH_VIDEOS[h] && SH_VIDEOS[h][shLetter] ? `<button class="sk-btn" data-h="${h}" aria-expanded="false">▶ شاهدي فيديو المخرج</button>` : ''}
      ${TJW_SHAWAHID.filter(r => r[0] === shLetter && r[1] === h).map(([, , s, a, name, w, at, t]) => `<div class="sh-item">
        <p class="sh-ayah">${shAyah(w, at, t)}</p>
        <div class="sh-row"><button class="sh-play" data-f="${pad(s)}${pad(a)}" aria-label="استماع: ${esc(name)} ${a}">▶ استماع</button><span class="sh-ref">${esc(name)} · ${a}</span></div>
        <div class="sh-err" hidden>لم يُفتح الصوت.</div>
      </div>`).join('')}</div>`).join('')}
    <p class="sh-src">التلاوة: الشيخ أيمن سويد، من موقع EveryAyah. نص الآيات: مجمع الملك فهد.</p>`;
  box.querySelectorAll('.sh-lt').forEach(b => b.onclick = () => { shLetter = b.dataset.l; renderShawahid(); box.querySelector(`[data-l="${shLetter}"]`).focus({ preventScroll: true }); });
  box.querySelectorAll('.sk-btn').forEach(b => b.onclick = () => toggleDriveVideo(b));
  box.querySelectorAll('.sh-play').forEach(b => b.onclick = () => playShahid(b.dataset.f, b));
}
