(function(){
  const MODELS = [
    'auto','gemini-3.8-flash','gemini-omni-1.2-flash','gemini-omni-1.1-flash','gemini-flash-lite-latest','gemini-flash-latest','gemini-3.7-flash','gemini-3.6-flash','gemini-3.5-flash-lite','gemini-3.5-flash','gemini-3.1-flash-lite','gemini-2.5-flash-lite','gemini-2.5-flash','gemini-pro-latest','gemini-2.5-pro','gemini-transcribe-1','gemini-omni-flash-preview','gemini-nano-banana-3','gemini-nano-banana-2.1','gemini-4-neon','gemini-4-hydrogen','gemini-4-carbon','gemini-4-argon','gemini-3.5-transcribe','gemini-3.1-pro-preview-customtools','gemini-3.1-pro-preview','gemini-3.1-flash-lite-preview','gemini-3-flash-preview'
  ];
  const KEY_STORE = 'disiplin_working_gemini_keys';
  let timerInterval = null;
  let timerStart = 0;

  function qs(root, sel){ return (root || document).querySelector(sel); }
  function qsa(root, sel){ return Array.from((root || document).querySelectorAll(sel)); }
  function normalize(t){ return (t||'').replace(/\s+/g,' ').trim(); }
  function route(){ return location.hash || '#/'; }
  function isSettings(){ return route().includes('/settings'); }
  function isAnnouncements(){ return route().includes('/announcements'); }
  function isAbout(){ return route().includes('/about'); }
  function loadKeys(){ try { return JSON.parse(localStorage.getItem(KEY_STORE) || '[]'); } catch { return []; } }
  function saveKeys(keys){ localStorage.setItem(KEY_STORE, JSON.stringify(keys)); }
  function maskKey(k){ if(!k) return ''; return k.length <= 10 ? k : k.slice(0,6) + '...' + k.slice(-4); }

  function findModelSelect(){
    return qsa(document,'select').find(sel => qsa(sel,'option').some(o => normalize(o.textContent).includes('Otomatik seçim')));
  }

  function ensureAllModelOptions(){
    const sel = findModelSelect();
    if(!sel || sel.dataset.geminiEnhanced === '1') return;
    const existing = new Set(qsa(sel,'option').map(o => o.value));
    for(const id of MODELS){
      if(existing.has(id)) continue;
      const opt = document.createElement('option');
      opt.value = id;
      opt.textContent = id === 'auto' ? 'Otomatik seçim (önerilen)' : id;
      if(id === 'auto') sel.insertBefore(opt, sel.firstChild); else sel.appendChild(opt);
    }
    const wrap = sel.parentElement;
    if(wrap && !qs(wrap,'.gemini-auto-note')){
      const note = document.createElement('p');
      note.className = 'gemini-auto-note';
      note.style.cssText = 'font-size:12px;color:#475569;margin-top:6px;line-height:1.4;';
      note.textContent = 'Otomatik seçim, API anahtarınıza uygun çalışan modeli bulmaya çalışır. Bu işlem birkaç saniye sürebilir.';
      sel.insertAdjacentElement('afterend', note);
    }
    sel.dataset.geminiEnhanced = '1';
  }

  function findRefreshButton(){
    return qsa(document,'button').find(btn => normalize(btn.textContent).includes('Modelleri Güncelle'));
  }

  function ensureTimer(){
    const btn = findRefreshButton();
    if(!btn) return;
    let status = btn.parentElement && btn.parentElement.parentElement ? qs(btn.parentElement.parentElement,'.gemini-elapsed-status') : null;
    if(!status){
      status = document.createElement('div');
      status.className = 'gemini-elapsed-status';
      status.style.cssText = 'font-size:12px;color:#334155;background:#eef2ff;border:1px solid #c7d2fe;padding:8px 10px;border-radius:10px;margin-top:8px;display:none;';
      (btn.parentElement && btn.parentElement.parentElement ? btn.parentElement.parentElement : btn.parentElement || btn).appendChild(status);
    }
    if(!btn.dataset.timerBound){
      btn.addEventListener('click', () => {
        clearInterval(timerInterval);
        timerStart = Date.now();
        status.style.display = 'block';
        status.textContent = 'Model taraması başlatıldı... Geçen süre: 0.0 sn';
        timerInterval = setInterval(() => {
          const sec = ((Date.now() - timerStart)/1000).toFixed(1);
          const querying = normalize(btn.textContent).includes('Sorgulanıyor');
          if(querying || btn.disabled){
            status.textContent = 'Otomatik model kontrolü sürüyor... Geçen süre: ' + sec + ' sn';
          } else if(timerStart){
            status.textContent = 'Model kontrolü tamamlandı. Toplam süre: ' + sec + ' sn';
            clearInterval(timerInterval);
            timerInterval = null;
            timerStart = 0;
          }
        }, 100);
      });
      btn.dataset.timerBound = '1';
    }
  }

  function findGeminiKeyInput(){
    const inputs = qsa(document,'input');
    const candidate = inputs.find(inp => {
      const ph = normalize(inp.getAttribute('placeholder'));
      const val = normalize(inp.value);
      const type = (inp.getAttribute('type')||'').toLowerCase();
      if(type && !['text','password','search'].includes(type)) return false;
      return /gemini|api key|api anaht/i.test(ph) || /AIza/i.test(val);
    });
    if(candidate) return candidate;
    return inputs.find(inp => ['text','password','search',''].includes((inp.type||'').toLowerCase()));
  }

  function ensureKeyManager(){
    if(!isSettings()) return;
    const input = findGeminiKeyInput();
    if(!input) return;
    let anchor = input.parentElement;
    if(!anchor || anchor.dataset.geminiKeyManager === '1') return;
    anchor.dataset.geminiKeyManager = '1';

    const box = document.createElement('div');
    box.className = 'gemini-key-manager';
    box.style.cssText = 'margin-top:10px;padding:10px;border:1px solid #dbeafe;border-radius:12px;background:#f8fbff;display:flex;flex-direction:column;gap:8px;';
    box.innerHTML = '<div style="font-size:12px;font-weight:700;color:#1e3a8a;">Çalışan API Key Yönetimi</div><div style="font-size:12px;color:#475569;line-height:1.4;">Çalışan bir Gemini API key\'ini kaydedebilir ve daha sonra tek dokunuşla yeniden seçebilirsiniz. Kayıt bu cihazın tarayıcısında saklanır.</div>';

    const row = document.createElement('div');
    row.style.cssText = 'display:flex;flex-wrap:wrap;gap:8px;align-items:center;';
    const saveBtn = document.createElement('button');
    saveBtn.type = 'button';
    saveBtn.textContent = 'Çalışan API Key Ekle';
    saveBtn.style.cssText = 'padding:8px 12px;border-radius:10px;border:1px solid #2563eb;background:#2563eb;color:#fff;font-size:12px;font-weight:700;';

    const select = document.createElement('select');
    select.style.cssText = 'min-width:220px;max-width:100%;padding:8px 10px;border:1px solid #cbd5e1;border-radius:10px;background:#fff;font-size:12px;';
    const refreshSelect = () => {
      const keys = loadKeys();
      select.innerHTML = '<option value="">Kayıtlı çalışan API key seçin</option>' + keys.map((key,idx) => '<option value="'+idx+'">'+maskKey(key)+'</option>').join('');
    };
    refreshSelect();

    saveBtn.addEventListener('click', () => {
      const val = (input.value || '').trim();
      if(!val) { alert('Önce API key alanına bir anahtar girin.'); return; }
      const keys = loadKeys();
      if(!keys.includes(val)) keys.unshift(val);
      saveKeys(keys.slice(0,20));
      refreshSelect();
      select.value = '0';
    });

    select.addEventListener('change', () => {
      const idx = Number(select.value);
      const keys = loadKeys();
      if(Number.isNaN(idx) || !keys[idx]) return;
      input.value = keys[idx];
      input.dispatchEvent(new Event('input', { bubbles: true }));
      input.dispatchEvent(new Event('change', { bubbles: true }));
    });

    row.appendChild(saveBtn);
    row.appendChild(select);
    box.appendChild(row);
    anchor.appendChild(box);
  }

  function removeVersionHistory(){
    if(!isAbout()) return;
    const nodes = qsa(document,'div,section,article,h1,h2,h3,p,span,button');
    for(const node of nodes){
      const text = normalize(node.textContent);
      if(text.includes('Sürüm Geçmişi & Özellikler Kataloğu')){
        let target = node;
        for(let i=0;i<5 && target.parentElement;i++){
          if(target.getBoundingClientRect().height > 180){ break; }
          target = target.parentElement;
        }
        target.style.display = 'none';
      }
    }
  }

  function addAnnouncement(){
    if(!isAnnouncements()) return;
    if(document.getElementById('gemini-improvements-announcement')) return;
    const h1 = qsa(document,'h1,h2,h3').find(el => normalize(el.textContent).includes('Duyurular'));
    const container = h1 ? (h1.parentElement && h1.parentElement.parentElement ? h1.parentElement.parentElement : h1.parentElement) : document.querySelector('main');
    if(!container) return;
    const card = document.createElement('div');
    card.id = 'gemini-improvements-announcement';
    card.style.cssText = 'border:1px solid #bfdbfe;background:linear-gradient(135deg,#eff6ff,#f8fafc);border-radius:18px;padding:16px 18px;margin:12px 0;box-shadow:0 8px 20px rgba(37,99,235,.06);';
    card.innerHTML = '<div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;"><div style="font-size:16px;font-weight:800;color:#0f172a;">Yapay Zeka Gemini API Key İyileştirmeleri</div><div style="font-size:11px;font-weight:700;color:#1d4ed8;background:#dbeafe;padding:4px 8px;border-radius:999px;">Yeni duyuru</div></div><div style="margin-top:8px;font-size:13px;color:#334155;line-height:1.6;">Gemini model seçimi iyileştirildi. Tüm uygun modeller görüntülenebilir, <strong>otomatik seçim</strong> önerilen varsayılan olarak kullanılabilir ve model taraması sırasında <strong>geçen süre</strong> gösterilir.</div><div style="margin-top:8px;font-size:13px;color:#334155;line-height:1.6;">Ayrıca <strong>çalışan API key ekleme</strong> özelliği ile doğrulanan veya kullanılan anahtarları bu cihazda saklayıp daha sonra tekrar seçebilirsiniz.</div>';
    if(h1 && h1.parentElement){
      h1.parentElement.insertAdjacentElement('afterend', card);
    } else {
      container.prepend(card);
    }
  }

  function run(){
    if(isSettings()){ensureAllModelOptions();ensureTimer();ensureKeyManager();}
    addAnnouncement();
    removeVersionHistory();
  }

  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run, {once:true}); else run();
  const mo = new MutationObserver(() => run());
  mo.observe(document.documentElement, {subtree:true, childList:true});
  window.addEventListener('hashchange', () => setTimeout(run, 60));
  window.addEventListener('load', () => setTimeout(run, 120));
})();
