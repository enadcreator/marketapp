const LS_PRODS = 'pos_products_v2';
const LS_CATS = 'pos_categories_v2';
const LS_SALES = 'pos_sales_v2';

let categories = JSON.parse(localStorage.getItem(LS_CATS)) || [{id: '1', name: 'Ushqime'}, {id: '2', name: 'Pije'}];
let products = JSON.parse(localStorage.getItem(LS_PRODS)) || [];
let salesHistory = JSON.parse(localStorage.getItem(LS_SALES)) || [];
let cart = [];
let activeCat = '__all__';

const $ = id => document.getElementById(id);

function init() {
    renderCatList();
    renderProducts();
    renderAdminTable();
    renderAdminCatTable();
    updateCatSelect();
    updateDashboard();
    setInterval(() => { $('clock').textContent = new Date().toLocaleTimeString('sq-AL'); }, 1000);
}

// KATEGORITE
function renderCatList() {
    const list = $('cat-list');
    list.innerHTML = `<button class="cat-btn ${activeCat==='__all__'?'active':''}" onclick="setActiveCat('__all__')">Të gjitha</button>`;
    categories.forEach(c => {
        const div = document.createElement('div');
        div.className = 'cat-item-wrapper';
        div.innerHTML = `
            <button class="cat-btn ${activeCat===c.id?'active':''}" onclick="setActiveCat('${c.id}')">${c.name}</button>`;
        list.appendChild(div);
    });
}

function setActiveCat(id) { activeCat = id; renderCatList(); renderProducts(); }

function deleteCat(id) { if(confirm("Fshi kategorinë?")) { categories = categories.filter(c => c.id !== id); save(); renderCatList(); updateCatSelect(); renderAdminCatTable(); } }

function editCat(id) {
    const c = categories.find(x => x.id === id);
    const n = prompt("Emri i ri:", c.name);
    if(n) { c.name = n; save(); renderCatList(); updateCatSelect(); renderAdminCatTable(); }
}

$('btn-add-cat').onclick = () => {
    const v = $('new-cat-name').value;
    if(v) { categories.push({id: 'c_'+Date.now(), name: v}); $('new-cat-name').value = ''; save(); renderCatList(); updateCatSelect(); renderAdminCatTable(); }
};

function renderAdminCatTable() {
    const b = $('admin-cat-tbody');
    if(!b) return;
    b.innerHTML = '';
    categories.forEach(c => {
        b.innerHTML += `<tr><td>${c.name}</td><td><button onclick="editCat('${c.id}')">✎</button> <button onclick="deleteCat('${c.id}')">✕</button></td></tr>`;
    });
}

// PRODUKTET & DASHBOARD
function renderProducts() {
    const grid = $('prod-grid');
    grid.innerHTML = '';
    const filtered = activeCat === '__all__' ? products : products.filter(p => p.catId === activeCat);
    filtered.forEach(p => {
        const d = document.createElement('div');
        d.className = 'pcard';
        d.innerHTML = p.name;
        d.onclick = () => openCartModal(p);
        grid.appendChild(d);
    });
}

// NDRYSHIMI 1: Shfaq emrin e produktit te Modali
function openCartModal(p) {
    $('modal-product-name').innerText = p.name; // Këtu vendoset emri
    $('ov-cart').classList.add('open');
    $('ci-price').value = ''; 
    $('ci-qty').value = '';
    $('ci-price').focus();

    $('ci-confirm').onclick = () => {
        const q = parseFloat($('ci-qty').value) || 0;
        const pr = parseFloat($('ci-price').value) || 0;
        // Ruajmë çmimin që vendosi shitësi brenda objektit të shportës
        cart.push({ ...p, qty: q, price: pr, total: q * pr });
        renderCart();
        $('ov-cart').classList.remove('open');
    };
}

// NDRYSHIMI 2: Shfaq detajet Sasia x Cmimi = Totali te Shporta
function renderCart() {
    const cont = $('cart-items');
    cont.innerHTML = '';
    let total = 0;
    cart.forEach((item, idx) => {
        total += item.total;
        cont.innerHTML += `
            <div class="cart-line">
                <div style="flex:1">
                    <strong>${item.name}</strong><br>
                    <small style="color:var(--ink2)">${item.qty} x ${item.price} L</small>
                </div>
                <div style="font-weight:bold; text-align:right;">
                    ${item.total} L 
                    <span onclick="cart.splice(${idx},1);renderCart()" style="color:var(--red); cursor:pointer; margin-left:8px">✕</span>
                </div>
            </div>`;
    });
    $('cart-total').innerText = total + " L";
}

function updateDashboard() {
    const sot = new Date().toLocaleDateString();
    const shitjetSot = salesHistory.filter(s => new Date(s.date).toLocaleDateString() === sot);
    let totali = 0; let counts = {};
    shitjetSot.forEach(s => {
        totali += s.total;
        s.items.forEach(i => counts[i.name] = (counts[i.name] || 0) + i.qty);
    });
    if($('stat-total')) $('stat-total').innerText = totali + " L";
    if($('stat-count')) $('stat-count').innerText = shitjetSot.length;
    if($('stat-top')) $('stat-top').innerText = Object.keys(counts).reduce((a, b) => counts[a] > counts[b] ? a : b, "-");
}

// KONFIRMIMI & WA
$('btn-pre-checkout').onclick = () => {
    if(cart.length === 0) return;
    let h = `<h3>Fatura POS</h3><hr>`;
    cart.forEach(i => h += `<div style="display:flex; justify-content:space-between"><span>${i.name} (${i.qty}x${i.price})</span> <span>${i.total} L</span></div>`);
    h += `<hr><div style="text-align:right; font-weight:bold">TOTALI: ${$('cart-total').innerText}</div>`;
    $('receipt-body').innerHTML = h;
    $('ov-receipt').classList.add('open');
};

$('btn-wa-share').onclick = () => {
    let msg = `*FATURA POS*\n----------\n`;
    cart.forEach(i => msg += `• ${i.name} (${i.qty}x${i.price}) = ${i.total} L\n`);
    msg += `----------\n*TOTALI: ${$('cart-total').innerText}*`;
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank');
    salesHistory.push({ date: new Date().toISOString(), items: [...cart], total: parseFloat($('cart-total').innerText) });
    localStorage.setItem(LS_SALES, JSON.stringify(salesHistory));
    cart = []; renderCart(); updateDashboard();
    $('ov-receipt').classList.remove('open');
    document.querySelectorAll('.nav-tab, .app-view').forEach(el => el.classList.remove('active'));
    document.querySelector('[data-view="pos"]').classList.add('active');
    $('view-pos').classList.add('active');
};

$('btn-finish-print').onclick = () => {
    salesHistory.push({ date: new Date().toISOString(), items: [...cart], total: parseFloat($('cart-total').innerText) });
    localStorage.setItem(LS_SALES, JSON.stringify(salesHistory));
    window.print();
    cart = []; renderCart(); updateDashboard();
    $('ov-receipt').classList.remove('open');
    document.querySelectorAll('.nav-tab, .app-view').forEach(el => el.classList.remove('active'));
    document.querySelector('[data-view="pos"]').classList.add('active');
    $('view-pos').classList.add('active');
};
// BUTONI I RI PA PRINTIM
$('btn-finish-noprint').onclick = () => {
    salesHistory.push({
        date: new Date().toISOString(),
        items: [...cart],
        total: parseFloat($('cart-total').innerText)
    });

    localStorage.setItem(LS_SALES, JSON.stringify(salesHistory));

    cart = [];
    renderCart();
    updateDashboard();

    $('ov-receipt').classList.remove('open');

    // Kalo te pamja Shitje
    document.querySelectorAll('.nav-tab, .app-view').forEach(el => el.classList.remove('active'));
    document.querySelector('[data-view="pos"]').classList.add('active');
    $('view-pos').classList.add('active');
};

// ADMIN & BACKUP
function renderAdminTable() {
    const b = $('admin-tbody'); b.innerHTML = '';
    products.forEach((p, idx) => {
        const c = categories.find(x => x.id === p.catId)?.name || '-';
        b.innerHTML += `<tr><td>${p.name}</td><td>${c}</td><td><button onclick="editProd(${idx})">✎</button> <button onclick="delProd(${idx})">✕</button></td></tr>`;
    });
}

function delProd(i) { products.splice(i,1); save(); renderAdminTable(); renderProducts(); }
function editProd(i) { const n = prompt("Emri i ri:", products[i].name); if(n) { products[i].name = n; save(); renderAdminTable(); renderProducts(); } }

$('ad-save').onclick = () => {
    const n = $('ad-name').value; const c = $('ad-cat').value;
    if(n) { products.push({id: 'p_'+Date.now(), name: n, catId: c}); $('ad-name').value = ''; save(); renderAdminTable(); renderProducts(); }
};

$('btn-export').onclick = () => {
    let csv = "Emri,Kategoria\n";
    products.forEach(p => csv += `"${p.name}","${categories.find(x => x.id === p.catId)?.name || ''}"\n`);
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], {type: 'text/csv'}));
    a.download = `Backup_${new Date().toLocaleDateString().replace(/\//g,'-')}.csv`; a.click();
    localStorage.setItem('last_backup', Date.now());
};

$('theme-toggle').onclick = () => { document.body.classList.toggle('light-mode'); };

// SHORTCUTS (Enter & F2)
window.onkeydown = (e) => {
    if(e.key === 'Enter' && $('ov-cart').classList.contains('open')) {
        e.preventDefault();
        $('ci-confirm').click();
    }
    if(e.key === 'F2') { e.preventDefault(); $('p-search').focus(); }
    if(e.key === 'Escape') document.querySelectorAll('.overlay').forEach(o => o.classList.remove('open'));
};

function save() { localStorage.setItem(LS_PRODS, JSON.stringify(products)); localStorage.setItem(LS_CATS, JSON.stringify(categories)); }
function updateCatSelect() { $('ad-cat').innerHTML = categories.map(c => `<option value="${c.id}">${c.name}</option>`).join(''); }

document.querySelectorAll('.nav-tab').forEach(t => t.onclick = () => {
    document.querySelectorAll('.nav-tab, .app-view').forEach(el => el.classList.remove('active'));
    t.classList.add('active'); $('view-'+t.dataset.view).classList.add('active');
});

document.querySelectorAll('[data-close]').forEach(b => b.onclick = () => b.closest('.overlay').classList.remove('open'));

// --- KODI PER IMPORTIN E PRODUKTEVE NGA CSV ---

$('btn-import').onchange = function(e) {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function(e) {
        const content = e.target.result;
        const lines = content.split('\n');
        
        // Fillojmë nga rreshti i dytë (i=1) për të anashkaluar titujt (Header)
        for (let i = 1; i < lines.length; i++) {
            let line = lines[i].trim();
            if (line === "") continue; 

            // Ndajmë kolonat me presje
            const columns = line.split(',');
            const name = columns[0]?.replace(/"/g, '').trim();
            const catName = columns[1]?.replace(/"/g, '').trim();

            if (name) {
                // Kontrollojmë nëse kategoria ekziston në listën tonë
                let cat = categories.find(c => c.name.toLowerCase() === catName?.toLowerCase());
                
                // Nëse kategoria nuk gjendet, përdorim ID-në e parë si default
                let catId = cat ? cat.id : (categories[0] ? categories[0].id : '1');

                // Shtojmë produktin në array-n e produkteve
                products.push({
                    id: 'p_' + Date.now() + Math.random(),
                    name: name,
                    catId: catId
                });
            }
        }

        save(); // Ruajmë ndryshimet në LocalStorage
        renderAdminTable(); // Rifreskojmë tabelën te Menaxhimi
        renderProducts();   // Rifreskojmë grid-in te Shitjet
        
        alert("Importimi u krye me sukses!");
        e.target.value = ''; // Resetojmë butonin që të lejojë import të ri
    };

    reader.readAsText(file);
};

init();

// Funksioni i kërkimit (Search)
$('p-search').addEventListener('input', (e) => {
    const term = e.target.value.toLowerCase();
    const filtered = products.filter(p => {
        // Kontrollojmë nëse emri i produktit përmban tekstin e kërkuar
        const matchesName = p.name.toLowerCase().includes(term);
        // Filtrimi bëhet edhe sipas kategorisë aktive (nëse nuk jemi te "Të gjitha")
        const matchesCat = (activeCat === '__all__' || p.catId === activeCat);
        
        return matchesName && matchesCat;
    });

    renderFilteredProducts(filtered);
});

// Funksion ndihmës për të shfaqur vetëm produktet e filtruara
function renderFilteredProducts(filteredList) {
    const grid = $('prod-grid');
    grid.innerHTML = '';
    
    filteredList.forEach(p => {
        const d = document.createElement('div');
        d.className = 'pcard';
        d.innerHTML = p.name;
        d.onclick = () => {
            openCartModal(p);
            // Opsionale: Pastro search-in pasi zgjedh produktin
            $('p-search').value = '';
            renderProducts(); 
        };
        grid.appendChild(d);
    });
}