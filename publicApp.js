(function(){
  const $ = s => document.querySelector(s);
  const $$ = s => [...document.querySelectorAll(s)];
  const state = { activeTabs: {promos:0, combos:0, menu:0, bebidas:0, extras:0},
    data: { items: [], settings: {} },
    cart: []
  };

  
  const TAB_LIMITS = { promos:10, combos:10, menu:20, bebidas:10, extras:10 };

  function buildFilters(sec){
    const limit = TAB_LIMITS[sec];
    const wrap = document.querySelector(`.filters[data-sec="${sec}"]`);
    if(!wrap) return;
    let html = `<button class="filter-chip ${state.activeTabs[sec]===0?'active':''}" data-sec="${sec}" data-tab="0">Todo</button>`;
    for(let i=1;i<=limit;i++){
      html += `<button class="filter-chip ${state.activeTabs[sec]===i?'active':''}" data-sec="${sec}" data-tab="${i}">Pestaña ${i}</button>`;
    }
    wrap.innerHTML = html;
  }

  document.addEventListener('click', (e)=>{
    const t = e.target;
    if(t.classList.contains('filter-chip')){
      const sec = t.getAttribute('data-sec');
      const tab = Number(t.getAttribute('data-tab'));
      state.activeTabs[sec] = tab;
      render();
    }
  });

  // --- Storage helpers
  const LS_KEY = 'grill_site_data_v1';
  const CART_KEY = 'grill_cart_v1';
  const initialUrl = 'data/initial_backup.json'; // preload if exists

  function currency(n){ return `$${(n||0).toFixed(2)}`; }

  async function loadData(){
    const inLS = localStorage.getItem(LS_KEY);
    if(inLS){
      state.data = JSON.parse(inLS);
    }else{
      try{
        const res = await fetch(initialUrl, {cache:'no-store'});
        if(res.ok){
          const raw = await res.json();
          // Map uploaded backup to a flat items array and settings
          const items = [];
          const sections = {promo:[], combo:[], menu:[], extras:[]};
          if(raw.items){
            // already normalized
          }
          // From provided backup structure
          if(raw.items === undefined && Array.isArray(raw.items) === false && Array.isArray(raw) === false){
            // use fields from uploaded JSON
          }
          const list = raw.items || raw || [];
          // If file has 'items' key? else derive from provided schema:
          const providedItems = raw.items ? raw.items : (raw.items === undefined && raw.tabs ? (raw.items || raw) : (raw.items || raw));
          // We'll build from known keys seen in your backup
          const arr = Array.isArray(raw.items) ? raw.items :
                      (Array.isArray(raw) ? raw :
                        (Array.isArray(raw.items) ? raw.items : (raw.items || [])));

          // Because schema may vary, just parse well-known keys from your backup file:
          const big = raw.items ? raw.items : (raw.items === undefined ? (raw || []) : raw.items);
          // Safer: read known arrays from backup_grill
          const backed = raw
          let parsed = [];
          if (raw && raw.items === undefined && raw.tabs){
            // Use categories from snippet
            const mapCategory = (o)=>{
              const cat = (o.category||'menu').toLowerCase();
              let section = 'menu';
              if(cat.includes('promo')) section='promo';
              else if(cat.includes('combo')) section='combo';
              else if(cat.includes('extra')) section='extras';
              else if(cat.includes('bebidas')||cat.includes('hot')||cat.includes('hamburguesas')||cat.includes('al barril')||cat.includes('pepitos')) section='menu';
              return section;
            };
            const itemsFromSnippet = (raw.itemsArray||raw.items||[]);
          }
          // Fall back: try common keys present in your uploaded backup
          parsed = [];
          if (raw && raw.items === undefined && raw.tabs && Array.isArray(raw.items)===false){
            // The backup we saw has an 'items' array at top-level in the real file; do a second attempt:
            if (raw && raw.items === undefined && raw.tabs){
              // try to build items from known top-level array 'items' in your backup (will be filled by fetch)
            }
          }
          // Simpler: try to read a known structure of your backup using defensive parsing:
          try{
            // Your backup appears to store an 'items' array at top-level. We'll read it if present
            if (Array.isArray(raw.items)) parsed = raw.items;
          }catch(e){}
          // If still empty, leave parsed empty; admin can import again.
          state.data.items = parsed;
          state.data.settings = raw.settings || {bizName:'Tu Marca', waNumber:'', insta:'', fb:'', primary:'#f97316', pin: (window.__PIN_DEFAULT__||'0000')};
          localStorage.setItem(LS_KEY, JSON.stringify(state.data));
        }else{
          state.data = { items: [], settings: {bizName:'Tu Marca', waNumber:'', insta:'', fb:'', primary:'#f97316', pin:(window.__PIN_DEFAULT__||'0000')} };
        }
      }catch(e){
        state.data = { items: [], settings: {bizName:'Tu Marca', waNumber:'', insta:'', fb:'', primary:'#f97316', pin:(window.__PIN_DEFAULT__||'0000')} };
      }
    }
  }

  function saveData(){ localStorage.setItem(LS_KEY, JSON.stringify(state.data)); }
  function loadCart(){ state.cart = JSON.parse(localStorage.getItem(CART_KEY)||'[]'); }
  function saveCart(){ localStorage.setItem(CART_KEY, JSON.stringify(state.cart)); }

  function applySettings(){
    const s = state.data.settings || {};
    document.documentElement.style.setProperty('--primary', s.primary||'#f97316');
    $('#brandName').textContent = s.bizName || 'Tu Marca';
    $('#footerBrand').textContent = s.bizName || 'Tu Marca';
    if(s.waNumber){
      $('#footerPhone').textContent = 'WhatsApp: +' + (s.waNumber.startsWith('+')? s.waNumber.slice(1) : s.waNumber);
      $('#footerPhone').href = `https://wa.me/${s.waNumber.replace(/\D/g,'')}`;
    }
    if(s.insta) $('#footerInsta').href = s.insta;
    if(s.fb) $('#footerFb').href = s.fb;
    const wa = s.waNumber ? `https://wa.me/${s.waNumber.replace(/\D/g,'')}` : '#';
    $('#waFloat').href = wa;
  }

  function render(){ buildFilters('promos'); buildFilters('combos'); buildFilters('menu'); buildFilters('bebidas'); buildFilters('extras');
    const q = ($('#search').value||'').toLowerCase();
    const promos = state.data.items.filter(i=> (i.section||i.category)==='promo');
    const combos = state.data.items.filter(i=> (i.section||i.category)==='combo');
    const combos = state.data.items.filter(i=> (i.section||i.category)==='combo');
    const menu = state.data.items.filter(i=> (i.section||i.category)==='menu');
    const bebidas = state.data.items.filter(i=> (i.section||i.category)==='bebidas');
    const extras = state.data.items.filter(i=> (i.section||i.category)==='extras');
    
    const tabOk = (it, sec) => {
      const current = state.activeTabs[sec];
      if(!current) return true; // 0 = Todo
      const val = Number(it.tab||1);
      return val === current;
    };

    const renderCard = (i) => {
      if(q && !(`${i.name} ${i.desc||''}`.toLowerCase().includes(q))) return '';
      const img = i.img || i.imgUrl || '';
      return `<article class="card">
        ${img ? `<img src="${img}" alt="${i.name}">` : ''}
        <div class="cbody">
          <strong>${i.name||''}</strong>
          <small class="muted">${i.desc||''}</small>
          <div class="row">
            <span class="price">${currency(Number(i.price||0))}</span>
            <div class="qty">
              <button data-add='${i.id}'>+</button>
            </div>
          </div>
        </div>
      </article>`;
    };
    $('#promosGrid').innerHTML = promos.filter(i=>tabOk(i,'promos')).map(renderCard).join('');
    $('#combosGrid').innerHTML = combos.filter(i=>tabOk(i,'combos')).map(renderCard).join('');
    $('#menuGrid').innerHTML   = menu.filter(i=>tabOk(i,'menu')).map(renderCard).join('');
    $('#extrasGrid').innerHTML = extras.filter(i=>tabOk(i,'extras')).map(renderCard).join('');
    $('#cartCount').textContent = state.cart.reduce((a,c)=>a+c.qty,0);
  }

  function addToCart(id){
    const item = state.data.items.find(x=> String(x.id)===String(id));
    if(!item) return;
    const found = state.cart.find(c=> String(c.id)===String(id));
    if(found) found.qty+=1; else state.cart.push({id:item.id,name:item.name,price:Number(item.price||0),qty:1});
    saveCart(); updateCart();
  }

  function updateCart(){
    $('#cartItems').innerHTML = state.cart.map(c=>{
      const subtotal = c.price*c.qty;
      return `<div class="ci">
        <div>${c.name}</div>
        <div class="muted">x${c.qty}</div>
        <div>${currency(subtotal)}</div>
        <div class="row" style="grid-column:1/-1;gap:.4rem">
          <button data-dec='${c.id}'>-</button>
          <button data-inc='${c.id}'>+</button>
          <button data-del='${c.id}'>Eliminar</button>
        </div>
      </div>`;
    }).join('');
    const total = state.cart.reduce((a,c)=>a+(c.price*c.qty),0);
    $('#cartTotal').textContent = currency(total);
    $('#cartCount').textContent = state.cart.reduce((a,c)=>a+c.qty,0);
  }

  function openCart(){ $('#cart').classList.add('open'); updateCart(); }
  function closeCart(){ $('#cart').classList.remove('open'); }

  // Events
  document.addEventListener('click', (e)=>{
    const add = e.target.getAttribute('data-add');
    if(add){ addToCart(add); }
    const inc = e.target.getAttribute('data-inc');
    if(inc){ const r = state.cart.find(x=> String(x.id)===String(inc)); if(r){r.qty++; saveCart(); updateCart();} }
    const dec = e.target.getAttribute('data-dec');
    if(dec){ const r = state.cart.find(x=> String(x.id)===String(dec)); if(r){r.qty=Math.max(0,r.qty-1); if(r.qty===0){state.cart=state.cart.filter(z=>String(z.id)!==String(dec));} saveCart(); updateCart();} }
    const del = e.target.getAttribute('data-del');
    if(del){ state.cart = state.cart.filter(z=> String(z.id)!==String(del)); saveCart(); updateCart(); }
  });
  $('#openCart').addEventListener('click', openCart);
  $('#closeCart').addEventListener('click', closeCart);
  $('#checkout').addEventListener('click', ()=>{
    const s = state.data.settings||{};
    const num = (s.waNumber||'').replace(/\D/g,'');
    if(!num){ alert('Configura un número de WhatsApp en Ajustes del Admin.'); return; }
    const txt = state.cart.map(c=>`• ${c.name} x${c.qty} — ${currency(c.price*c.qty)}`).join('%0A');
    const total = state.cart.reduce((a,c)=>a+(c.price*c.qty),0);
    const url = `https://wa.me/${num}?text=Hola,%20quiero%20hacer%20este%20pedido:%0A${txt}%0A%0ATotal:%20${currency(total)}`;
    window.open(url, '_blank');
  });
  $('#search').addEventListener('input', render);

  // Init
  (async function(){
    await loadData();
    loadCart();
    applySettings();
    render();
  })();
})();
    document.querySelector('#bebidasGrid').innerHTML = bebidas.filter(i=>tabOk(i,'bebidas')).map(renderCard).join('');

  document.getElementById('keepShopping').addEventListener('click', ()=>{
    document.getElementById('cart').classList.remove('open');
    location.hash = '#menu';
    document.getElementById('menu').scrollIntoView({behavior:'smooth'});
  });
