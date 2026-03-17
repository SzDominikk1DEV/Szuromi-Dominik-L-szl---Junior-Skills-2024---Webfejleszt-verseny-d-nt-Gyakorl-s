"use strict";

// ===== CONFIG =====
const API_BASE = '';

// ===== LOCATIONS =====
let currentLocationId = 1;

async function loadLocation(id) {
    currentLocationId = id;
    const container = document.getElementById('location-data');
    container.innerHTML = '<div class="text-center py-4"><div class="spinner-border" style="color:#ADD8E6"></div></div>';

    // Update active button
    document.querySelectorAll('.btn-city').forEach(btn => {
        btn.classList.toggle('active', parseInt(btn.dataset.id) === id);
    });

    try {
        const res = await fetch(`${API_BASE}/api/locations/${id}`);
        if (!res.ok) throw new Error('Network error');
        const loc = await res.json();
        renderLocation(loc);
    } catch (err) {
        container.innerHTML = `<p class="text-danger">Nem sikerült betölteni az adatokat.</p>`;
    }
}

function renderLocation(loc) {
    const container = document.getElementById('location-data');
    container.innerHTML = `
        <div class="location-grid">
            <div class="loc-card loc-photo">
                <img src="img/${loc.photo}" alt="${loc.city}" onerror="this.style.display='none'; this.parentElement.style.background='#333'; this.parentElement.innerHTML='<span style=\\'font-size:4rem\\'>🏙️</span>'">
            </div>
            <div class="loc-card loc-address">
                <div class="loc-name">${loc.name}</div>
                <p>${loc.zip_code} ${loc.city}</p>
                <p>${loc.address} ${loc.number}</p>
            </div>
            <div class="loc-card" style="flex-direction:column; gap:4px;">
                <div class="big-number">${loc.number_of_washing_machines}</div>
                <div class="label">Mosógép</div>
            </div>
            <div class="loc-card" style="flex-direction:column; gap:4px;">
                <div class="big-number">${loc.number_of_dryers}</div>
                <div class="label">Szárítógép</div>
            </div>
            <div class="loc-card loc-map">
                <img src="img/${loc.map}" alt="Térkép" onerror="this.style.display='none'; this.parentElement.style.background='#222'; this.parentElement.innerHTML='<span style=\\'font-size:3rem; color:#ADD8E6\\'>🗺️</span>'">
            </div>
        </div>
    `;
}

// ===== MACHINES =====
let allMachines = [];

async function loadMachines() {
    const locationId = document.getElementById('machine-location').value;
    const typeVal = document.querySelector('input[name="machine-type"]:checked')?.value || 'all';
    const onlyFree = document.getElementById('only-free').checked;
    const tbody = document.getElementById('machines-tbody');

    tbody.innerHTML = '<tr><td colspan="5" class="text-center"><div class="spinner-border spinner-border-sm" style="color:#ADD8E6"></div></td></tr>';

    try {
        const res = await fetch(`${API_BASE}/api/locations/${locationId}/machines`);
        if (!res.ok) throw new Error('Network error');
        allMachines = await res.json();
        filterAndRenderMachines(typeVal, onlyFree);
    } catch (err) {
        tbody.innerHTML = '<tr><td colspan="5" class="text-danger text-center">Nem sikerült betölteni.</td></tr>';
    }
}

function filterAndRenderMachines(typeVal, onlyFree) {
    const tbody = document.getElementById('machines-tbody');
    let filtered = allMachines;

    if (typeVal !== 'all') {
        filtered = filtered.filter(m => m.type === typeVal);
    }
    if (onlyFree) {
        filtered = filtered.filter(m => m.free);
    }

    if (filtered.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" class="text-center text-muted">Nincs találat.</td></tr>';
        return;
    }

    tbody.innerHTML = filtered.map(m => {
        const typeLabel = m.type === 'washing-machine' ? 'Mosógép' : 'Szárítógép';
        const freeLabel = m.free
            ? '<span class="badge bg-success">szabad</span>'
            : '<span class="badge bg-danger">foglalt</span>';
        const startDisabled = m.free ? '' : 'disabled';
        const dataAttrs = `data-machine-id="${m.id}" data-machine-type="${typeLabel}" data-machine-num="${m.number}"`;
        return `
            <tr>
                <td>${m.number}</td>
                <td>${typeLabel}</td>
                <td>${m.size} kg</td>
                <td>${freeLabel}</td>
                <td>
                    <button class="btn-start" ${startDisabled} onclick="openStartModal(${m.id}, '${typeLabel}', ${m.number})" ${m.free ? '' : 'disabled'}>
                        Indítás
                    </button>
                </td>
            </tr>
        `;
    }).join('');
}

// ===== START MODAL =====
let currentMachineId = null;

function openStartModal(machineId, typeLabel, machineNum) {
    currentMachineId = machineId;
    document.getElementById('start-machine-info').textContent = `${typeLabel} #${machineNum} (ID: ${machineId})`;
    document.getElementById('start-result').style.display = 'none';
    document.getElementById('start-result').textContent = '';
    const modal = new bootstrap.Modal(document.getElementById('startmodal'));
    modal.show();
}

async function startMachine() {
    const name = document.getElementById('start-name').value.trim();
    const pincode = document.getElementById('start-pin').value.trim();
    const resultEl = document.getElementById('start-result');

    if (!name || !pincode) {
        resultEl.style.display = 'block';
        resultEl.className = 'alert alert-danger';
        resultEl.textContent = 'Kérjük töltsd ki az összes mezőt!';
        return;
    }

    try {
        const res = await fetch(`${API_BASE}/api/machines/${currentMachineId}/start`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
            body: JSON.stringify({ name, pincode, machine_id: String(currentMachineId) })
        });
        const data = await res.json();
        if (res.ok) {
            resultEl.style.display = 'block';
            resultEl.className = 'alert alert-success';
            resultEl.textContent = `✅ Sikeresen elindítva! Befejezés: ${data.ends}`;
        } else {
            resultEl.style.display = 'block';
            resultEl.className = 'alert alert-danger';
            const errMsg = data.message || 'Hiba történt az indítás során.';
            resultEl.textContent = `❌ ${errMsg}`;
        }
    } catch (err) {
        resultEl.style.display = 'block';
        resultEl.className = 'alert alert-danger';
        resultEl.textContent = 'Hálózati hiba.';
    }
}

// ===== REGISTRATION =====
function validatePhone(phone) {
    return /^\+36-\d{2}\/\d{3}-\d{2}-\d{2}$/.test(phone);
}

async function registerUser() {
    const last_name = document.getElementById('reg-lastname').value.trim();
    const first_name = document.getElementById('reg-firstname').value.trim();
    const email = document.getElementById('reg-email').value.trim();
    const phone = document.getElementById('reg-phone').value.trim();
    const pin = document.getElementById('reg-pin').value.trim();
    const pin_confirmation = document.getElementById('reg-pin-confirm').value.trim();
    const resultEl = document.getElementById('registration-result');
    const phoneHelp = document.getElementById('phone-help');

    // Reset
    resultEl.style.display = 'none';
    if (phoneHelp) phoneHelp.style.display = 'none';

    // Frontend validation
    if (!last_name || !first_name || !email || !phone || !pin || !pin_confirmation) {
        resultEl.style.display = 'block';
        resultEl.className = 'alert alert-danger';
        resultEl.textContent = 'Minden mező kitöltése kötelező!';
        return;
    }
    if (last_name.length < 1 || last_name.length > 20) {
        resultEl.style.display = 'block'; resultEl.className = 'alert alert-danger';
        resultEl.textContent = 'A vezetéknév 1-20 karakter lehet.'; return;
    }
    if (first_name.length < 1 || first_name.length > 20) {
        resultEl.style.display = 'block'; resultEl.className = 'alert alert-danger';
        resultEl.textContent = 'A keresztnév 1-20 karakter lehet.'; return;
    }
    if (!email.includes('@') || email.length < 1 || email.length > 80) {
        resultEl.style.display = 'block'; resultEl.className = 'alert alert-danger';
        resultEl.textContent = 'Érvényes e-mail cím szükséges.'; return;
    }
    if (!validatePhone(phone)) {
        resultEl.style.display = 'block'; resultEl.className = 'alert alert-danger';
        resultEl.textContent = 'A telefonszám formátuma: +36-70/707-70-70';
        if (phoneHelp) phoneHelp.style.display = 'block';
        return;
    }
    if (pin.length < 1 || pin.length > 12) {
        resultEl.style.display = 'block'; resultEl.className = 'alert alert-danger';
        resultEl.textContent = 'A PIN kód 1-12 karakter lehet.'; return;
    }
    if (pin !== pin_confirmation) {
        resultEl.style.display = 'block'; resultEl.className = 'alert alert-danger';
        resultEl.textContent = 'A két PIN kód nem egyezik!'; return;
    }

    try {
        const res = await fetch(`${API_BASE}/api/users/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
            body: JSON.stringify({ last_name, first_name, email, phone, pin, pin_confirmation })
        });
        const data = await res.json();
        if (res.status === 201 || res.ok) {
            resultEl.style.display = 'block';
            resultEl.className = 'alert alert-success';
            resultEl.textContent = `✅ Sikeres regisztráció! Neved: ${data.name}, PIN: ${data.pin}`;
        } else {
            const errMsg = data.message || 'Hiba történt a regisztráció során.';
            resultEl.style.display = 'block';
            resultEl.className = 'alert alert-danger';
            resultEl.textContent = `❌ ${errMsg}`;
        }
    } catch (err) {
        resultEl.style.display = 'block';
        resultEl.className = 'alert alert-danger';
        resultEl.textContent = 'Hálózati hiba.';
    }
}

// ===== INIT =====
document.addEventListener('DOMContentLoaded', () => {
    // Load first location by default
    loadLocation(1);

    // City buttons
    document.querySelectorAll('.btn-city').forEach(btn => {
        btn.addEventListener('click', () => loadLocation(parseInt(btn.dataset.id)));
    });

    // Refresh button
    const refreshBtn = document.getElementById('btn-refresh');
    if (refreshBtn) {
        refreshBtn.addEventListener('click', loadMachines);
    }

    // Registration submit
    const regBtn = document.getElementById('btn-register-submit');
    if (regBtn) {
        regBtn.addEventListener('click', registerUser);
    }

    // Start submit
    const startBtn = document.getElementById('btn-start-submit');
    if (startBtn) {
        startBtn.addEventListener('click', startMachine);
    }
});
