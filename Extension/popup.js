const adultToggle = document.getElementById('adultToggle');
const shopToggle = document.getElementById('shopToggle');
const adultCard = document.getElementById('adultCard');
const shopCard = document.getElementById('shopCard');
const adultBadge = document.getElementById('adultBadge');
const shopBadge = document.getElementById('shopBadge');
const statusDot = document.getElementById('statusDot');
const customInput = document.getElementById('customInput');
const addBtn = document.getElementById('addBtn');
const errorMsg = document.getElementById('errorMsg');
const sitesList = document.getElementById('sitesList');
const totalCount = document.getElementById('totalCount');
const loading = document.getElementById('loading');

let state = { adultBlocked: false, shoppingBlocked: false, customSites: [] };

async function init() {
    showLoading(true);
    try {
        const res = await sendMessage({ action: 'getState' });
        if (res.success) {
            state = { adultBlocked: res.adultBlocked ?? false, shoppingBlocked: res.shoppingBlocked ?? false, customSites: res.customSites ?? [] };
            renderUI();
        }
    } finally { showLoading(false); }
}

function renderUI() {
    setAdultState(state.adultBlocked);
    setShopState(state.shoppingBlocked);
    renderCustomSites(state.customSites);
    updateStats();
    updateStatusDot();
}

function setAdultState(e) {
    adultToggle.checked = e;
    adultCard.className = 'card' + (e ? ' active-adult' : '');
    adultBadge.textContent = e ? 'ON' : 'OFF';
}

function setShopState(e) {
    shopToggle.checked = e;
    shopCard.className = 'card' + (e ? ' active-shop' : '');
    shopBadge.textContent = e ? 'ON' : 'OFF';
}

function updateStatusDot() {
    const any = state.adultBlocked || state.shoppingBlocked || state.customSites.length > 0;
    statusDot.className = 'status-dot' + (any ? ' active' : '');
}

function updateStats() {
    let c = 0;
    if (state.adultBlocked) c += 50;
    if (state.shoppingBlocked) c += 50;
    c += state.customSites.length;
    totalCount.textContent = c;
}

function renderCustomSites(sites) {
    sitesList.innerHTML = '';
    if (!sites.length) {
        sitesList.innerHTML = '<div class="empty-msg">No custom sites added yet</div>';
        return;
    }
    sites.forEach(domain => {
        const chip = document.createElement('div');
        chip.className = 'site-chip';
        chip.innerHTML = `<span class="site-chip-prefix">*.</span><span class="site-chip-domain">${escapeHtml(domain)}</span><button class="remove-btn" data-domain="${escapeHtml(domain)}">×</button>`;
        sitesList.appendChild(chip);
    });
    sitesList.querySelectorAll('.remove-btn').forEach(btn => btn.addEventListener('click', () => removeCustomSite(btn.dataset.domain)));
}

adultToggle.addEventListener('change', async () => {
    const enabled = adultToggle.checked;
    state.adultBlocked = enabled; setAdultState(enabled); updateStats(); updateStatusDot();
    const res = await sendMessage({ action: 'toggleAdult', enabled });
    if (!res.success) { state.adultBlocked = !enabled; setAdultState(!enabled); updateStats(); updateStatusDot(); }
});

shopToggle.addEventListener('change', async () => {
    const enabled = shopToggle.checked;
    state.shoppingBlocked = enabled; setShopState(enabled); updateStats(); updateStatusDot();
    const res = await sendMessage({ action: 'toggleShopping', enabled });
    if (!res.success) { state.shoppingBlocked = !enabled; setShopState(!enabled); updateStats(); updateStatusDot(); }
});

addBtn.addEventListener('click', addCustomSite);
customInput.addEventListener('keydown', e => { if (e.key === 'Enter') addCustomSite(); });

async function addCustomSite() {
    const raw = customInput.value.trim();
    if (!raw) return;
    errorMsg.textContent = '';
    addBtn.disabled = true;
    try {
        const res = await sendMessage({ action: 'addCustomSite', domain: raw });
        if (!res.success) { errorMsg.textContent = res.error || 'Failed'; return; }
        state.customSites.push(res.domain);
        customInput.value = '';
        renderCustomSites(state.customSites);
        updateStats(); updateStatusDot();
    } finally { addBtn.disabled = false; }
}

async function removeCustomSite(domain) {
    const res = await sendMessage({ action: 'removeCustomSite', domain });
    if (!res.success) return;
    state.customSites = state.customSites.filter(s => s !== domain);
    renderCustomSites(state.customSites);
    updateStats(); updateStatusDot();
}

function sendMessage(msg) {
    return new Promise((resolve, reject) => {
        chrome.runtime.sendMessage(msg, res => {
            if (chrome.runtime.lastError) reject(new Error(chrome.runtime.lastError.message));
            else resolve(res);
        });
    });
}

function showLoading(v) { loading.className = 'loading' + (v ? ' visible' : ''); }
function escapeHtml(s) { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }

init();