(()=>{'use strict';
let active=null;
const AUTO_PAUSED='ep_desktop_autolink_paused', AUTO_TRIED='ep_desktop_autolink_tried';
function read(storage,key){try{return window[storage].getItem(key)}catch{return null}}
function set(storage,key,value){try{if(value===null)window[storage].removeItem(key);else window[storage].setItem(key,value)}catch{}}
function isDesktop(){return !!(window.electronAPI||/Electron\//i.test(navigator.userAgent)||window.__DISIPLIN_BRIDGE__?.isDesktop)}
function pauseAuto(){set('localStorage',AUTO_PAUSED,'1');set('sessionStorage',AUTO_TRIED,'1')}

const api=new URL('./desktop-login.php',location.href);
const pause=ms=>new Promise(r=>setTimeout(r,ms));
async function request(data){
 const r=await fetch(api,{method:'POST',credentials:'same-origin',cache:'no-store',headers:{'Content-Type':'application/json','X-EP-Desktop':'1'},body:JSON.stringify(data),signal:AbortSignal.timeout?AbortSignal.timeout(12000):undefined});
 const out=await r.json();if(!r.ok||!out.ok)throw Error(out.error||'Bağlantı kurulamadı.');return out;
}
function elem(tag,text,css){const el=document.createElement(tag);if(text)el.textContent=text;if(css)el.style.cssText=css;return el}
function btn(text,css,fn){const el=elem('button',text,'font:600 14px system-ui;cursor:pointer;padding:12px 15px;border-radius:10px;border:0;'+css);el.type='button';el.onclick=fn;return el}
function destroy(state){if(active!==state)return;active=null;state.root.remove();state.previous?.focus?.()}
async function stop(state){if(active!==state||state.redeeming)return;pauseAuto();destroy(state);if(state.id)try{await request({action:'cancel',id:state.id,secret:state.secret})}catch{}}
function external(state){
 if(!state.url)return;
 try{
  if(window.electronAPI?.openExternal){
   Promise.resolve(window.electronAPI.openExternal(state.url)).catch(()=>{state.status.textContent='Tarayıcı açılamadı. Adresi kopyalayıp Chrome veya Edge’de açın.'});
  }else if(/Electron\//i.test(navigator.userAgent)){
   state.status.textContent='Adresi kopyalayıp Chrome veya Edge’de açın.';
  }else{
   window.open(state.url,'_blank','noopener,noreferrer');
  }
 }catch{state.status.textContent='Tarayıcı açılamadı. Adresi kopyalayıp Chrome veya Edge’de açın.'}
}
function copy(state){
 const text=state.url||'';if(!text)return;
 if(navigator.clipboard?.writeText)navigator.clipboard.writeText(text).then(()=>{state.status.textContent='Adres kopyalandı. Chrome veya Edge’de açın.'}).catch(()=>{state.link.select();state.status.textContent='Adres seçildi. Ctrl+C ile kopyalayın.'});
 else{state.link.select();state.status.textContent='Adres seçildi. Ctrl+C ile kopyalayın.'}
}
async function open(mode='browser',returnUrl=null,automatic=false){
 mode='browser';
 if(!automatic)set('localStorage',AUTO_PAUSED,null);
 set('sessionStorage',AUTO_TRIED,'1');
 if(active){active.root.querySelector('button')?.focus();return}
 const root=elem('div','','position:fixed;inset:0;z-index:2147483000;display:grid;place-items:center;background:#0f172acc;padding:16px');
 const card=elem('section','','background:white;color:#18233a;border-radius:18px;width:min(100%,490px);max-height:90vh;overflow:auto;padding:24px;box-shadow:0 22px 70px #0006;font:15px system-ui;box-sizing:border-box');
 card.setAttribute('role','dialog');card.setAttribute('aria-modal','true');card.setAttribute('aria-label','Güvenli tarayıcı bağlantısı');
 const title=elem('h2','EvrakPlus hesabını bağla','font-size:21px;font-weight:750;margin:0 0 10px');
 const desc=elem('p','Tarayıcıda EvrakPlus oturumunuz açıksa yeniden şifre girmeniz gerekmez. Yalnızca ilk bağlantıda açılan sayfadaki cihaz onayını tıklayın.','color:#475569;line-height:1.5;margin:0 0 16px');
 const status=elem('p','Bağlantı hazırlanıyor…','color:#334155;line-height:1.45;min-height:42px;margin:12px 0');status.setAttribute('role','status');
 const state={root,status,previous:document.activeElement};active=state;
 const launch=btn('Tarayıcıyı aç','background:#1d4ed8;color:white;width:100%;margin-bottom:8px',()=>external(state));launch.disabled=true;
 const copyBtn=btn('Bağlantıyı kopyala (tarayıcı açılmazsa)','background:#eff6ff;color:#1d4ed8;width:100%',()=>copy(state));copyBtn.disabled=true;
 const link=elem('input','','display:block;width:100%;box-sizing:border-box;margin:9px 0;padding:9px;border:1px solid #cbd5e1;border-radius:7px;font-size:12px;color:#475569');link.readOnly=true;link.setAttribute('aria-label','Tarayıcı bağlantı adresi');state.link=link;
 const cancel=btn('Misafir olarak devam et','background:#f1f5f9;color:#334155;width:100%;margin-top:6px',()=>stop(state));
 root.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();stop(state)}});
 card.append(title,desc,launch,copyBtn,link,status,cancel);root.append(card);document.body.append(root);cancel.focus();
 try{
  if(!navigator.onLine)throw Error('İnternet bağlantısı yok. Mevcut çevrimdışı üyelik durumunuz değişmedi.');
  const result=await request({action:'start',mode,flow:'confirm-v2'});
  // If the user closed the dialog while creating it, cancel the grant instead.
  if(active!==state){try{await request({action:'cancel',id:result.id,secret:result.secret})}catch{}return}
  const url=new URL(result.url,location.href);
  const rootUrl=new URL('./',api);
  if(url.origin!==location.origin||url.pathname!==rootUrl.pathname||url.searchParams.get('desktop_pair')!==result.id)throw Error('Bağlantı adresi doğrulanamadı.');
  Object.assign(state,{id:result.id,secret:result.secret,url:url.href});
  link.value=url.href;launch.disabled=false;copyBtn.disabled=false;
  status.textContent='Tarayıcıdaki “Bu bilgisayarda Disiplin programını aç” düğmesini tıklayın.';
  if(window.electronAPI?.openExternal)external(state);
  const end=Date.now()+Math.min(300,result.expiresIn||300)*1000;
  while(active===state&&Date.now()<end){
   await pause(6000);if(active!==state)return;
   if(!navigator.onLine){status.textContent='İnternet bağlantısı bekleniyor…';continue}
   let r;
   try{r=await request({action:'poll',id:state.id,secret:state.secret})}catch(e){
    if(active!==state)return;status.textContent=e.message||'Bağlantı kesildi.';
    if(/Failed to fetch|NetworkError|aborted|timeout/i.test(e.message||''))continue;
    throw e;
   }
   if(active!==state)return;
   if(r.cancelled){pauseAuto();destroy(state);return}
   if(r.approved){
    cancel.disabled=true;launch.disabled=true;copyBtn.disabled=true;state.redeeming=true;
    try{r=await request({action:'redeem',id:state.id,secret:state.secret})}catch(e){state.redeeming=false;cancel.disabled=false;throw e}
   }
   if(r.connected){
    set('localStorage',AUTO_PAUSED,null);state.id=null;launch.disabled=true;copyBtn.disabled=true;cancel.disabled=true;
    status.textContent='Giriş başarılı! Program mevcut hesabınızla açılıyor…';
    if(window.EPOutput)window.EPOutput.clear();
    if(returnUrl){let dest=new URL(returnUrl,location.href);if(dest.origin===location.origin&&dest.pathname===new URL('./',api).pathname){location.replace(dest.href);return}}
    location.reload();return;
   }
   status.textContent='Tarayıcıdaki cihaz onayı bekleniyor.';
  }
  if(active===state)throw Error('Bağlantının süresi doldu. İptal edip yeniden deneyin.');
 }catch(e){
  if(active!==state)return;status.textContent=e.message||'Giriş tamamlanamadı.';launch.disabled=true;copyBtn.disabled=true;
 }
}
window.EPDesktopLogin={open,login:()=>{
 if(isDesktop()) return open('browser');
 const bridge=window.__DISIPLIN_BRIDGE__||{};
 location.assign(bridge.loginUrl||'./giris.php');
}};
function bindGate(){
 const b=document.getElementById('ep-desktop-start');
 if(b){b.onclick=()=>open('browser',b.dataset.return);b.click();return}
 // An existing authenticated shell or offline session opens normally, without new network traffic.
 // A guest EXE can open the browser once. Explicit logout/guest choice suppresses automatic reopening.
 const bridge=window.__DISIPLIN_BRIDGE__;
 if(!bridge||bridge.user?.id||!isDesktop()||!window.electronAPI?.openExternal||!navigator.onLine||read('localStorage',AUTO_PAUSED)||read('sessionStorage',AUTO_TRIED))return;
 let oldUser=false;try{oldUser=!!JSON.parse(read('localStorage','eokul_cloud_sync_config')||'null')?.user?.token}catch{}
 if(oldUser)return; // keep an existing legacy login and avoid an account conflict
 set('sessionStorage',AUTO_TRIED,'1');
 setTimeout(()=>{if(!active&&navigator.onLine&&!window.__DISIPLIN_BRIDGE__?.user?.id&&!read('localStorage',AUTO_PAUSED))open('browser',null,true)},800);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',bindGate,{once:true});else bindGate();
})();
