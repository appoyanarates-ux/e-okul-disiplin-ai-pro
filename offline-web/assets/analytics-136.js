/* EvrakPlus Disiplin — GA4, yalnızca izinli ve sabit modül adları. */
(function () {
  'use strict';
  const id = 'G-SBYEK3HGE3', key = 'ep_disiplin_analytics_v1';
  const names = {'/':'Kontrol Paneli','/students':'Öğrenci İşlemleri','/mesem':'MESEM Yönetimi','/incidents':'Olaylar','/written-warnings':'Yazılı Uyarılar','/penalties':'Disiplin Cezaları','/decisions':'Karar ve Evrak','/penalty-removal':'Ceza Silme ve İade','/document-center':'Belge Merkezi','/statistics':'İstatistikler','/export':'Rapor ve Dışa Aktar','/regulations':'Mevzuat Asistanı','/announcements':'Duyurular','/school-team':'Okul Ekibim','/settings':'Ayarlar','/help':'Yardım'};
  const tabs = {analysis:'AI Analiz',meeting:'Toplantı Yönetimi',forms:'Tutanak ve Formlar',decision:'Karar ve Tebligat'};
  let consent = '', loaded = false, last = '', previous = '', scheduled = false;
  try { consent = localStorage.getItem(key) || ''; } catch (_) {}
  const base = new URL('./', location.href); base.search=''; base.hash='';
  function route() {
    const raw = location.hash.slice(1).split('#')[0], [path, query=''] = raw.split('?');
    const p = Object.prototype.hasOwnProperty.call(names,path) ? path : '/';
    const tab = p === '/decisions' ? new URLSearchParams(query).get('tab') : '';
    const valid = Object.prototype.hasOwnProperty.call(tabs,tab);
    return {title:'EvrakPlus Disiplin | '+(valid?tabs[tab]:names[p]),url:base.href+'#'+p+(valid?'?tab='+tab:'')};
  }
  function g(){window.dataLayer.push(arguments);}
  function page(){
    if(consent!=='yes'||!loaded)return;
    const r=route(); if(r.url===last)return;
    g('set',{page_location:r.url,page_title:r.title,page_referrer:previous||base.href});
    g('event','page_view',{send_to:id,page_location:r.url,page_title:r.title,page_referrer:previous||base.href,app_name:'EvrakPlus Disiplin',app_version:'1.4.2'});
    previous=r.url; last=r.url;
  }
  function start(){
    if(location.protocol!=='https:' && location.protocol!=='http:')return;
    window['ga-disable-'+id]=false;
    if(loaded){g('consent','update',{analytics_storage:'granted'});page();return;}
    loaded=true; window.dataLayer=window.dataLayer||[];
    window.gtag=window.gtag||g;
    g('consent','default',{analytics_storage:'granted',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
    g('js',new Date());
    const r=route();
    g('config',id,{send_page_view:false,allow_google_signals:false,allow_ad_personalization_signals:false,page_location:r.url,page_title:r.title,page_referrer:base.href});
    const script=document.createElement('script');script.async=true;script.src='https://www.googletagmanager.com/gtag/js?id='+id;script.referrerPolicy='no-referrer';document.head.appendChild(script);
    page();
  }
  function queue(){if(scheduled)return;scheduled=true;setTimeout(()=>{scheduled=false;page();},0);}
  for(const method of ['pushState','replaceState']){const original=history[method];history[method]=function(...args){const result=original.apply(this,args);queue();return result;};}
  window.addEventListener('hashchange',queue);window.addEventListener('popstate',queue);
  function save(value){consent=value;try{localStorage.setItem(key,value);}catch(_){}if(value==='yes'){last='';start();}else{window['ga-disable-'+id]=true;if(loaded)g('consent','update',{analytics_storage:'denied'});last='';previous='';}render(false);}
  let box, toggle;
  function button(label,handler){const b=document.createElement('button');b.type='button';b.textContent=label;b.addEventListener('click',handler);return b;}
  function render(open){
    if(!box)return;box.hidden=!open;toggle.hidden=open;
  }
  function ui(){
    if(document.getElementById('ep-analytics-settings'))return;
    box=document.createElement('section');box.id='ep-analytics-settings';box.setAttribute('aria-label','Analitik tercihleri');
    const title=document.createElement('strong');title.textContent='Çerez ve analitik tercihleri';
    const p=document.createElement('p');p.textContent='İsteğe bağlı Google Analytics çerezleri, uygulama kullanımını ölçer. Öğrenci kayıtları ve belge içerikleri ölçüm koduna aktarılmaz. Tercihiniz programı kullanmanızı etkilemez.';
    const actions=document.createElement('div');actions.className='ep-ga-actions';actions.append(button('Kabul et',()=>save('yes')),button('Reddet',()=>save('no')));box.append(title,p,actions);
    toggle=button('Çerez tercihleri',()=>render(true));toggle.id='ep-analytics-toggle';
    document.body.append(box,toggle);render(consent!=='yes'&&consent!=='no');
  }
  if(consent==='yes')start();else window['ga-disable-'+id]=true;
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ui,{once:true});else ui();
})();
