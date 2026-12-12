/* HEXA NAVIGATION - shared client module. Load after hexa-header.js on every page. */
(function () {
  'use strict';
  const DEFAULT = ['hexcatalog', 'fui', 'news', 'my-development'];
  const FIXED = ['daily-maintenance', 'backlog-monitoring', 'settings'];
 
  const CATALOG = [
    ['hexcatalog', 'HEXCatalog', ['hex-catalog','catalog']],
    ['hexventory', 'HEXVentory', ['hex-ventory','inventory']],
    ['fui', 'FUI', []],
    ['news', 'News', []],
    ['my-development', 'My Development', ['development']],
    ['rotable', 'Rotable', []],
    ['hexa-games', 'HEXA Games', ['games']],
    ['daily-outstanding','Daily Outstanding',[]],
    ['unit-history','Unit History',[]],
    ['start-inspection','Start Inspection',[]],
    ['register-backlog','Register Backlog',[]],
    ['purchasing-monitoring','Purchasing Monitoring',[]],
    ['smart-schematic','Smart Schematic',['schematic']]
  ];

  ];
  const API = typeof SETTINGS_API_URL !== 'undefined' ? SETTINGS_API_URL :
    'https://script.google.com/macros/s/AKfycbxB6yiEnjsE95F_5FlNhjY731u7CG0KQrPmPu5t2bKFHCaWAx0y2ioicLALH7LX6NeKFg/exec';
  const canon = x => String(x || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const lookup = id => CATALOG.find(x => [x[0],...x[2]].some(v => canon(v) === canon(id)));
  const keyOf = id => (lookup(id) || [id])[0];
  const allMenus = () => Array.isArray(window.HEXA_MENU) ? window.HEXA_MENU : [];
  function resolve(id) {
    const entry = lookup(id), candidates = entry ? [entry[0], ...entry[2],entry[1]] : [id];
    return allMenus().find(m => m && candidates.some(v => canon(v) === canon(m.id) || canon(v) === canon(m.name)));
  }
  function user() { try { return JSON.parse(sessionStorage.getItem('hexaUser') || 'null'); } catch (_) { return null; } }
  function identity() { const u=user(); return u && u.uniqId ? String(u.uniqId) : ''; }
  function cacheKey() { return 'hexaNavSlots:' + identity(); }
  function valid(slots) { return Array.isArray(slots) && slots.length === 4 && slots.every(x => typeof x === 'string' && lookup(x)) && new Set(slots.map(keyOf)).size === 4; }
  function stored() { try { const s=JSON.parse(localStorage.getItem(cacheKey())); return valid(s) ? s.map(keyOf) : DEFAULT.slice(); } catch (_) { return DEFAULT.slice(); } }
  function cache(slots) { if (identity()) localStorage.setItem(cacheKey(), JSON.stringify(slots)); }
  function buildMenuList(menus) {
    if (!identity()) return menus;
    const fixed = FIXED.map(resolve).filter(Boolean);
    const slots = stored().map(resolve).filter(Boolean);
    // Keep fixed menus even if source list is incomplete; never invent unknown routes.
    return [...fixed.filter(m => m.id !== 'settings'), ...slots.filter(m => !fixed.some(f => f.id === m.id)), ...fixed.filter(m => m.id === 'settings')];
  }
  async function post(action, fields) {
    const r=await fetch(API,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({action,...fields})});
    if(!r.ok) throw new Error('HTTP '+r.status);
    const result=await r.json(); if(!result || result.success !== true) throw new Error(result?.message || 'API gagal'); return result;
  }
  function refreshHeader() {
    const id=identity(); if(!id) return;
    post('getUserNavigation',{uniqId:id}).then(result => {
      const slots=valid(result.slots) ? result.slots.map(keyOf) : DEFAULT.slice();
      const previous=stored();
      cache(slots);
      // Reload only when server settings differ from rendered cache, to preserve original header events.
      const menu=document.getElementById('hexaNavMenu');
      if(menu && JSON.stringify(slots)!==JSON.stringify(previous)) {
        window.__hexaNavRenderedSlots=slots;
        window.location.reload();
      }
    }).catch(err=>console.warn('HEXA navigation sync:',err.message));
  }
  function initSettings() {
    const host=document.getElementById('hexaNavSlots'); if(!host || !identity()) return;
    const toggle=document.getElementById('hexaNavCardToggle');
    const panel=document.getElementById('hexaNavCardPanel');
    if(toggle && panel) toggle.addEventListener('click',()=>{
      const expanded=toggle.getAttribute('aria-expanded')==='true';
      toggle.setAttribute('aria-expanded',String(!expanded));panel.hidden=expanded;
    });
    let draft=stored();
    const status=document.getElementById('hexaNavStatus');
    const save=document.getElementById('hexaNavSave'),reset=document.getElementById('hexaNavReset');
    function message(msg,err) {status.textContent=msg;status.dataset.error=err?'true':'false';}
    function render() {
      host.replaceChildren();
      draft.forEach((selected,i)=>{
        const wrap=document.createElement('div');wrap.className='hexa-nav-slot';
        const label=document.createElement('label');label.textContent='Custom Menu '+(i+1);label.htmlFor='hexa-nav-slot-'+i;
        const select=document.createElement('select');select.id=label.htmlFor;
        CATALOG.forEach(item=>{
          const opt=document.createElement('option');opt.value=item[0];opt.textContent=item[1];
          const route=resolve(item[0]); opt.disabled=(!route || !route.url) || (draft.includes(item[0]) && selected!==item[0]);
          opt.selected=item[0]===selected;select.append(opt);
        });
        select.addEventListener('change',()=>{draft[i]=select.value;message('Perubahan belum disimpan.');render();});
        wrap.append(label,select);host.append(wrap);
      });
    }
    render();
    post('getUserNavigation',{uniqId:identity()}).then(result=>{
      draft=valid(result.slots)?result.slots.map(keyOf):DEFAULT.slice();cache(draft);render();
    }).catch(()=>message('Mode offline: menampilkan pengaturan lokal. Sinkronisasi database belum tersedia.',true));
    save.addEventListener('click',async()=>{
      if(!valid(draft) || draft.some(id=>{const m=resolve(id);return !m || !m.url;})) return message('Ada pilihan yang URL-nya belum terdaftar di hexa-menu.js.',true);
      save.disabled=true;message('Menyimpan...');
      try {await post('saveUserNavigation',{uniqId:identity(),slots:draft});cache(draft);message('Tersimpan. Menu header diperbarui.');window.location.reload();}
      catch(e){message('Gagal menyimpan ke database: '+e.message,true);}finally{save.disabled=false;}
    });
    reset.addEventListener('click',()=>{draft=DEFAULT.slice();render();message('Default dipilih. Klik Save Changes untuk menyimpan.');});
  }
  window.HEXA_NAV={DEFAULT,buildMenuList,refreshHeader,initSettings};
})();
