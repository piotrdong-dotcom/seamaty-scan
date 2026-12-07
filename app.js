import QrScanner from './vendor/qr-scanner.min.js';
import { findMatches } from './lookup.js';
import { messages, detectLanguage, translate } from './i18n.js';
const $ = id => document.getElementById(id);
let rows = [], scanner, busy = false, revision = 0, loaded = false;
let language = detectLanguage(navigator.languages || [navigator.language]);
try { const saved = localStorage.getItem('seamaty-language'); if (Object.hasOwn(messages, saved)) language = saved; } catch {}
let statusKey = 'loading', statusError = false, statusValues = {}, startKey = 'start';
const t = (key, values) => translate(language, key, values);
function renderDataInfo() {
  const missing = rows.filter(r => !r.lot).length;
  $('data-info').textContent = loaded ? t('dataReady', {count:rows.length-missing}) + (missing ? t('missing',{count:missing}) : '') : t('dataLoading');
}
function renderLanguage() {
  document.documentElement.lang = language === 'zh' ? 'zh-CN' : language;
  document.title = t('title');
  document.querySelectorAll('[data-i18n]').forEach(node => { node.textContent = t(node.dataset.i18n); });
  $('language').value = language; $('language-label').textContent = t('language');
  $('payload').placeholder = t('placeholder');
  document.querySelector('.camera').setAttribute('aria-label', t('camera'));
  $('video').setAttribute('aria-label', t('video'));
  $('start').textContent = t(startKey); renderDataInfo();
  status(statusKey, statusError, statusValues);
}
function status(key, error = false, values = {}) {
  statusKey = key; statusError = error; statusValues = values;
  $('status').textContent = t(key, values); $('status').classList.toggle('error', error);
}
$('language').addEventListener('change', event => {
  language = event.target.value;
  try { localStorage.setItem('seamaty-language', language); } catch {}
  renderLanguage();
});
renderLanguage();
function stop() { revision++; scanner?.stop(); $('stop').hidden = true; startKey = 'again'; $('start').textContent = t(startKey); }
function clearResult() { document.querySelector('.camera').hidden = false; $('result').hidden = true; $('reagent').textContent = ''; $('ref').textContent = ''; $('lot').textContent = ''; }
function show(payload) {
  stop(); clearResult();
  const matches = findMatches(payload, rows);
  if (!matches.length) { status('notFound', true); return; }
  if (matches.length > 1) { status('ambiguous', true, {lots:[...new Set(matches.map(r => r.lot))].join(', ')}); return; }
  const row = matches[0];
  $('reagent').textContent = row.reagent;
  $('ref').textContent = row.ref;
  $('lot').textContent = `LOT ${row.lot}`;
  document.querySelector('.camera').hidden = true;
  $('result').hidden = false;
  $('result').scrollIntoView({block:'nearest', behavior:'smooth'});
  status('found');
}
async function scanPhoto(file) {
  const url = URL.createObjectURL(file);
  const image = new Image();
  try {
    await new Promise((resolve, reject) => { image.onload = resolve; image.onerror = reject; image.src = url; });
    try { return await QrScanner.scanImage(image, {returnDetailedScanResult:true}); } catch {}
    // Retry central crops when a dense QR occupies only a small part of a photo.
    for (const fraction of [.7, .5, .35]) {
      const size = Math.round(Math.min(image.naturalWidth, image.naturalHeight) * fraction);
      for (const cy of [.5, .4, .6]) {
        try {
          return await QrScanner.scanImage(image, {returnDetailedScanResult:true, scanRegion:{
            x:Math.round((image.naturalWidth-size)/2),
            y:Math.max(0,Math.min(image.naturalHeight-size,Math.round(image.naturalHeight*cy-size/2))),
            width:size,height:size,downScaledWidth:800,downScaledHeight:800
          }});
        } catch {}
      }
    }
    throw new Error('No QR');
  } finally { URL.revokeObjectURL(url); }
}
async function start() {
  if (busy) return;
  clearResult();
  if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
    status('insecure', true); return;
  }
  busy = true; $('start').disabled = true;
  const attempt = ++revision;
  status('opening');
  try {
    scanner ??= new QrScanner($('video'), result => show(result.data), {
      preferredCamera: 'environment', returnDetailedScanResult: true,
      maxScansPerSecond: 8,
      calculateScanRegion: video => {
        const size = Math.round(Math.min(video.videoWidth, video.videoHeight) * .85);
        return {x:Math.round((video.videoWidth-size)/2),y:Math.round((video.videoHeight-size)/2),width:size,height:size,downScaledWidth:800,downScaledHeight:800};
      }
    });
    await scanner.start();
    if (attempt !== revision) { scanner.stop(); return; }
    $('stop').hidden = false; startKey = 'again'; $('start').textContent = t(startKey);
    status('scanning');
  } catch {
    if (attempt !== revision) return;
    scanner?.stop();
    status('cameraError', true);
  } finally { busy = false; $('start').disabled = false; }
}
$('start').addEventListener('click', start);
$('stop').addEventListener('click', () => { stop(); status('closed'); });
$('manual').addEventListener('submit', event => { event.preventDefault(); show($('payload').value); });
$('photo').addEventListener('change', async event => {
  const file = event.target.files[0];
  if (!file) return;
  stop(); clearResult(); $('photo').disabled = true; $('start').disabled = true; $('lookup').disabled = true;
  status('photoScanning');
  try { const result = await scanPhoto(file); show(result.data); }
  catch { status('photoError', true); }
  finally { $('photo').value = ''; $('photo').disabled = false; $('start').disabled = false; $('lookup').disabled = false; }
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden && scanner) { stop(); status('paused'); }
});
window.addEventListener('pagehide', stop);
try {
  const response = await fetch('./data.json', {cache:'no-store'});
  if (!response.ok) throw new Error('data');
  rows = await response.json();
  if (!Array.isArray(rows) || !rows.every(r => typeof r.lot === 'string' && typeof r.reagent === 'string' && typeof r.ref === 'string')) throw new Error('format');
  loaded = true; renderDataInfo();
  for (const id of ['start','photo','lookup']) $(id).disabled = false;
  await start();
} catch { status('dataError', true); $('data-info').textContent = t('dataUnavailable'); }
