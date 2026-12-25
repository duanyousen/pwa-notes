const KEY = 'pwa-notes-items';
let deferredPrompt = null;

const $ = (id) => document.getElementById(id);
const netStatus = $('net-status');
const installBtn = $('install-btn');
const noteInput = $('note-input');
const noteList = $('note-list');
const countEl = $('count');
const swStatus = $('sw-status');

function loadNotes() {
  try { return JSON.parse(localStorage.getItem(KEY) || '[]'); }
  catch { return []; }
}
function saveNotes(notes) {
  localStorage.setItem(KEY, JSON.stringify(notes));
}
function render() {
  const notes = loadNotes();
  countEl.textContent = notes.length + ' 条';
  noteList.innerHTML = '';
  if (!notes.length) {
    const li = document.createElement('li');
    li.className = 'empty';
    li.textContent = '还没有笔记，写第一条吧';
    noteList.appendChild(li);
    return;
  }
  notes.forEach((item, index) => {
    const li = document.createElement('li');
    const text = document.createElement('span');
    text.textContent = item.text;
    const del = document.createElement('button');
    del.className = 'del';
    del.textContent = '删除';
    del.onclick = () => {
      const next = loadNotes();
      next.splice(index, 1);
      saveNotes(next);
      render();
    };
    li.append(text, del);
    noteList.appendChild(li);
  });
}
function addNote() {
  const text = noteInput.value.trim();
  if (!text) return;
  const notes = loadNotes();
  notes.unshift({ text, at: Date.now() });
  saveNotes(notes);
  noteInput.value = '';
  render();
}

$('add-btn').addEventListener('click', addNote);
noteInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') addNote(); });

function updateNetStatus() {
  const online = navigator.onLine;
  netStatus.textContent = online ? '在线' : '离线可用';
  netStatus.classList.toggle('offline', !online);
}
window.addEventListener('online', updateNetStatus);
window.addEventListener('offline', updateNetStatus);

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredPrompt = e;
  installBtn.hidden = false;
});
installBtn.addEventListener('click', async () => {
  if (!deferredPrompt) return;
  deferredPrompt.prompt();
  await deferredPrompt.userChoice;
  deferredPrompt = null;
  installBtn.hidden = true;
});
window.addEventListener('appinstalled', () => {
  installBtn.hidden = true;
  deferredPrompt = null;
});

$('notify-btn').addEventListener('click', async () => {
  if (!('Notification' in window)) { alert('当前浏览器不支持通知'); return; }
  const permission = await Notification.requestPermission();
  if (permission === 'granted') {
    new Notification('离线随手记', { body: '通知能力已就绪（需在 HTTPS / 已安装环境下使用）' });
  } else {
    alert('通知权限未授予：' + permission);
  }
});

if ('serviceWorker' in navigator) {
  window.addEventListener('load', async () => {
    try {
      const reg = await navigator.serviceWorker.register('./sw.js');
      swStatus.textContent = 'Service Worker 已激活 · scope ' + reg.scope;
      reg.addEventListener('updatefound', () => {
        const installing = reg.installing;
        installing.addEventListener('statechange', () => {
          if (installing.state === 'installed' && navigator.serviceWorker.controller) {
            if (confirm('有新版本可用，是否立即更新？')) {
              installing.postMessage('SKIP_WAITING');
            }
          }
        });
      });
      navigator.serviceWorker.addEventListener('controllerchange', () => location.reload());
    } catch (err) {
      swStatus.textContent = '注册失败：' + err.message + '（请使用 HTTPS 或 localhost）';
    }
  });
} else {
  swStatus.textContent = '浏览器不支持 Service Worker';
}

updateNetStatus();
render();
