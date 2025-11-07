(function(){
  const $ = s => document.querySelector(s);
  const $$ = s => [...document.querySelectorAll(s)];
  const LS_KEY = 'grill_site_data_v1';
  const PIN_KEY = 'grill_site_pin_v1';
  const initialUrl = 'data/initial_backup.json';

  const state = {
    data: { items: [], settings: {bizName:'Tu Marca', waNumber:'', insta:'', fb:'', primary:'#f97316', pin:'0000'} },
    tab: 'menu'
  };

  
  const TAB_LIMITS = { promos:10, combos:10, menu:20, bebidas:10, extras:10 };
  function validTabForSection(section, tab){
    const limit = TAB_LIMITS[section] || 20;
    return tab>=1 && tab<=limit;
  }

  function save(){ localStorage.setItem(LS_KEY, JSON.stringify(state.data)); }
  function currency(n){ return `$${(n||0).toFixed(2)}`; }

  // -------- Security (simple PIN front-end only)
  function gate(){
    const saved = JSON.parse(localStorage.getItem(LS_KEY)||'{}');
    const pin = (saved.settings && saved.settings.pin) || window.__PIN_DEFAULT__ || '0000';
    const ok = sessionStorage.getItem(PIN_KEY) === pin;
    if(!ok){
      $('#login').style.display='grid';
      $('#panel').hidden=true;
      $('#pinBtn').onclick = ()=>{
        const val = $('#pinInput').value.trim();
        if(val === pin){
          sessionStorage.setItem(PIN_KEY, val);
          $('#login').style.display='none';
          $('#panel').hidden=false;
          init();
        }else{
          alert('PIN incorrecto');
        }
      };
    }else{
      $('#login').style.display='none';
      $('#panel').hidden=false;
      init();
    }
  }

  async function init(){
    // Load data
    const inLS = localStorage.getItem(LS_KEY);
    if(inLS){
      state.data = JSON.parse(inLS);
    }else{
      try{
        const res = await fetch(initialUrl, {cache:'no-store'});
        if(res.ok){
          const raw = await res.json();
          normalizeFromBackup(raw);
        }else{
          state.data = { items: [], settings:{bizName:'Tu Marca', waNumber:'', insta:'', fb:'', primary:'#f97316', pin:'0000'} };
        }
      }catch(e){
        state.data = { items: [], settings:{bizName:'Tu Marca', waNumber:'', insta:'', fb:'', primary:'#f97316', pin:'0000'} };
      }
      save();
    }
    bind();
    render();
  }

  function normalizeFromBackup(raw){
    // Try to map the user's backup structure into flat items
    // Expect an array 'items' with fields: category/name/price/desc/menuSection
    const items = Array.isArray(raw.items) ? raw.items : (Array.isArray(raw) ? raw : []);
    const mapped = items.map((it, idx)=>{
      const cat = (it.category||'menu').toLowerCase();
      let section='menu';
      if(cat.includes('promo')) section='promo';
      else if(cat.includes('combo')) section='combo';
      else if(cat.includes('extra')) section='extras';
      else if(cat.includes('bebida')||cat.includes('drink')||cat.includes('beverage')) section='bebidas';
      else section='menu';
      return {
        id: it.id ?? (idx+1),
        name: it.name || 'Ítem',
        price: Number(it.price || 0),
        desc: it.desc || '',
        img: it.imgUrl || '',
        section
      };
    });
    const s = raw.settings || {};
    state.data = {
      items: mapped,
      settings: {
        bizName: s.bizName || 'Tu Marca',
        waNumber: (s.waNumber||'').replace(/\s/g,''),
        insta: s.insta || '',
        fb: s.fb || '',
        primary: s.primary || '#f97316',
        pin: s.pin || '0000'
      }
    };
  }

  // ------- UI
  function bind(){
    $$('.toolbar button[data-tab]').forEach(b=>{
      b.onclick = ()=>{ state.tab=b.dataset.tab; renderList(); };
    });
    $('#adminSearch').oninput = renderList;
    $('#addItem').onclick = ()=>{
      const nid = (state.data.items.reduce((m,i)=>Math.max(m, Number(i.id||0)),0) + 1);
      const rec = {id:nid, name:'Nuevo', price:0, desc:'', img:'', section:state.tab==='extras'?'extras':(state.tab||'menu'), tab:1};
      state.data.items.unshift(rec); save(); renderList(); edit(rec);
    };
    $('#saveItem').onclick = ()=>{
      const id = Number($('#f_id').value);
      const r = state.data.items.find(i=>Number(i.id)===id); if(!r) return;
      r.name = $('#f_name').value.trim();
      r.price = Number($('#f_price').value||0);
      r.desc = $('#f_desc').value.trim();
      r.section = $('#f_section').value;
      r.img = $('#f_img').value.trim();
      r.tab = Math.max(1, Number($('#f_tab').value||1));
      const sec = r.section;
      if(!validTabForSection(sec, r.tab)){
        alert(`La pestaña para ${sec} debe estar entre 1 y ${TAB_LIMITS[sec]}`);
        return;
      }
      save(); renderList();
      alert('Guardado');
    };
    $('#deleteItem').onclick = ()=>{
      const id = Number($('#f_id').value);
      if(confirm('¿Eliminar el ítem?')){
        state.data.items = state.data.items.filter(i=>Number(i.id)!==id);
        save(); renderList(); clearForm();
      }
    };
    // Settings
    $('#saveSettings').onclick = ()=>{
      state.data.settings.bizName = $('#s_brand').value.trim() || 'Tu Marca';
      state.data.settings.waNumber = $('#s_phone').value.trim();
      state.data.settings.insta = $('#s_insta').value.trim();
      state.data.settings.fb = $('#s_fb').value.trim();
      state.data.settings.primary = $('#s_primary').value || '#f97316';
      state.data.settings.pin = $('#s_pin').value.trim() || '0000';
      save(); alert('Ajustes guardados');
    };
    $('#resetData').onclick = async ()=>{
      if(!confirm('Esto borrará lo actual y recargará el backup inicial.')) return;
      const res = await fetch(initialUrl, {cache:'no-store'});
      if(res.ok){
        const raw = await res.json();
        normalizeFromBackup(raw);
        save(); render();
        alert('Se restauró el backup inicial.');
      }else alert('No se encontró el backup inicial.');
    };
    // Import/Export
    $('#btnExport').onclick = ()=>{
      const blob = new Blob([JSON.stringify(state.data, null, 2)], {type:'application/json'});
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'backup_export.json';
      a.click();
    };
    $('#fileImport').onchange = async (e)=>{
      const file = e.target.files[0];
      if(!file) return;
      const txt = await file.text();
      try{
        const raw = JSON.parse(txt);
        if(raw.items && raw.settings){
          state.data = raw;
        }else{
          // try normalize from your previous format
          normalizeFromBackup(raw);
        }
        save(); render();
        alert('Importado OK');
      }catch(err){ alert('Archivo inválido'); }
      e.target.value='';
    };
    // Logout
    $('#btnLogout').onclick = ()=>{
      sessionStorage.removeItem(PIN_KEY);
      location.reload();
    };
  }

  function render(){
    // Fill settings
    $('#s_brand').value = state.data.settings.bizName || '';
    $('#s_phone').value = state.data.settings.waNumber || '';
    $('#s_insta').value = state.data.settings.insta || '';
    $('#s_fb').value = state.data.settings.fb || '';
    $('#s_primary').value = state.data.settings.primary || '#f97316';
    $('#s_pin').value = state.data.settings.pin || '0000';
    renderList();
  }

  function renderList(){
    const q = ($('#adminSearch').value||'').toLowerCase();
    const tab = state.tab;
    const items = state.data.items.filter(i=>{
      const sec = i.section || i.category;
      const inTab = (tab==='extras' ? sec==='extras' : sec===tab);
      const matches = !q || (`${i.name} ${i.desc||''}`.toLowerCase().includes(q));
      return inTab && matches;
    });
    $('#itemList').innerHTML = items.map(i=>`
      <div class="item" data-id="${i.id}">
        <div class="flex">
          <span class="badge">${i.section||i.category}</span><span class="badge">Tab ${Number(i.tab||1)}</span>
          <strong>${i.name}</strong>
        </div>
        <div class="flex">
          <span>${currency(Number(i.price||0))}</span>
          <button class="btn ghost" data-edit="${i.id}">Editar</button>
        </div>
      </div>
    `).join('');
    $$('#itemList [data-edit]').forEach(b=> b.onclick = ()=>{
      const id = Number(b.getAttribute('data-edit'));
      const r = state.data.items.find(x=>Number(x.id)===id);
      if(r) edit(r);
    });
  }

  function edit(r){
    $('#f_id').value = r.id;
    $('#f_name').value = r.name||'';
    $('#f_price').value = Number(r.price||0);
    $('#f_desc').value = r.desc||'';
    $('#f_section').value = (r.section||r.category||'menu');
    $('#f_img').value = r.img||r.imgUrl||'';
    $('#f_tab').value = Number(r.tab||1);
  }

  function clearForm(){
    $('#itemForm').reset();
  }

  // Start
  gate();
})();