'use strict';

// ===== LOCATION GRID =====

document.querySelectorAll('.btn-city').forEach(function(btn) {
    btn.addEventListener('click', function() {
        document.querySelectorAll('.btn-city').forEach(function(b) {
            b.classList.remove('active');
        });
        btn.classList.add('active');
        loadLocation(btn.getAttribute('data-location'));
    });
});

function loadLocation(locationId) {
    var grid = document.getElementById('locationGrid');
    grid.innerHTML = '<p class="text-center py-3">Betöltés...</p>';

    fetch('/api/locations/' + locationId)
        .then(function(res) { return res.json(); })
        .then(function(data) { renderLocationGrid(data); })
        .catch(function() {
            grid.innerHTML = '<p class="text-center text-danger">Hiba a betöltés során.</p>';
        });
}

function renderLocationGrid(data) {
    var grid = document.getElementById('locationGrid');

    var html = '<div class="location-grid">';

    // 1. Várost ábrázoló kép
    html += '<div class="grid-item grid-photo grid-item-photo">';
    html += '<img src="./img/' + data.photo + '" alt="' + data.city + '">';
    html += '</div>';

    // 2. Cím
    html += '<div class="grid-item grid-address grid-item-address">';
    html += '<div class="address-line">' + data.zip_code + ' ' + data.city + ', ' + data.address + '</div>';
    html += '<div class="address-number">' + data.number + '</div>';
    html += '</div>';

    // 3. Térkép
    html += '<div class="grid-item grid-map grid-item-photo">';
    html += '<img src="./img/' + data.map + '" alt="Térkép">';
    html += '</div>';

    // 4. Mosógépek száma
    html += '<div class="grid-item grid-count-wm grid-item-count">';
    html += '<div>';
    html += '<div class="grid-item-number">' + data.number_of_washing_machines + '</div>';
    html += '<div class="grid-item-label">mosógép</div>';
    html += '</div>';
    html += '</div>';

    // 5. Mosógép kép
    html += '<div class="grid-item grid-wm-photo grid-item-photo">';
    html += '<img src="./img/mosogepek.jpg" alt="Mosógépek">';
    html += '</div>';

    // 6. Szárítógépek száma
    html += '<div class="grid-item grid-count-dryer grid-item-count">';
    html += '<div>';
    html += '<div class="grid-item-number">' + data.number_of_dryers + '</div>';
    html += '<div class="grid-item-label">szárítógép</div>';
    html += '</div>';
    html += '</div>';

    // 7. Szárítógép kép
    html += '<div class="grid-item grid-dryer-photo grid-item-photo">';
    html += '<img src="./img/szaritogep.jpg" alt="Szárítógép">';
    html += '</div>';

    html += '</div>';
    grid.innerHTML = html;
}

// ===== MACHINES TABLE =====

document.getElementById('refreshBtn').addEventListener('click', function() {
    var locationId = document.getElementById('citySelect').value;
    if (!locationId) {
        alert('Kérem válasszon várost!');
        return;
    }
    loadMachines(locationId);
});

function loadMachines(locationId) {
    var wrapper = document.getElementById('machineTableWrapper');
    wrapper.innerHTML = '<p>Betöltés...</p>';

    fetch('/api/locations/' + locationId + '/machines')
        .then(function(res) { return res.json(); })
        .then(function(data) { renderMachineTable(data); })
        .catch(function() {
            wrapper.innerHTML = '<p class="text-danger">Hiba a betöltés során.</p>';
        });
}

function renderMachineTable(machines) {
    var typeFilter = document.querySelector('input[name="machineType"]:checked').value;
    var freeOnly   = document.getElementById('freeOnly').checked;

    var filtered = machines.filter(function(m) {
        if (typeFilter !== 'all' && m.type !== typeFilter) return false;
        if (freeOnly && !m.free) return false;
        return true;
    });

    if (filtered.length === 0) {
        document.getElementById('machineTableWrapper').innerHTML = '<p>Nincs találat.</p>';
        return;
    }

    var html = '<div class="table-responsive">';
    html += '<table class="table table-striped align-middle">';
    html += '<thead><tr>';
    html += '<th>Sorszám</th><th>Típus</th><th>Méret</th><th>Szabad</th><th>Indítás</th>';
    html += '</tr></thead><tbody>';

    filtered.forEach(function(m) {
        var typeName   = m.type === 'washing-machine' ? 'Mosógép' : 'Szárítógép';
        var badgeClass = m.free ? 'bg-success' : 'bg-danger';
        var badgeText  = m.free ? 'szabad' : 'foglalt';
        var disabled   = m.free ? '' : ' disabled';

        html += '<tr>';
        html += '<td>' + m.number + '</td>';
        html += '<td>' + typeName + '</td>';
        html += '<td>' + m.size + ' kg</td>';
        html += '<td><span class="badge ' + badgeClass + '">' + badgeText + '</span></td>';
        html += '<td><button class="btn btn-refresh btn-sm start-btn"' + disabled + ' data-machine-id="' + m.id + '">Indítás</button></td>';
        html += '</tr>';
    });

    html += '</tbody></table></div>';
    document.getElementById('machineTableWrapper').innerHTML = html;

    document.querySelectorAll('.start-btn').forEach(function(btn) {
        btn.addEventListener('click', function() {
            document.getElementById('start_machine_id').value = btn.getAttribute('data-machine-id');
            new bootstrap.Modal(document.getElementById('startmodal')).show();
        });
    });
}

// ===== MACHINE START =====

document.getElementById('startBtn').addEventListener('click', function() {
    var machineId = document.getElementById('start_machine_id').value;
    var name      = document.getElementById('start_name').value.trim();
    var pincode   = document.getElementById('start_pincode').value.trim();

    if (!name || !pincode) { alert('Minden mező kitöltése kötelező!'); return; }

    var body = new URLSearchParams();
    body.append('name',       name);
    body.append('pincode',    pincode);
    body.append('machine_id', machineId);

    fetch('/api/machines/' + machineId + '/start', {
        method:  'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body:    body.toString()
    })
    .then(function(res) { return res.json(); })
    .then(function(data) {
        var m = bootstrap.Modal.getInstance(document.getElementById('startmodal'));
        if (m) m.hide();
        if (data.status === 'started') {
            alert('Sikeres indítás. Feladat vége: ' + data.ends);
        } else {
            alert('Az indítás közben hiba lépett fel!');
        }
    })
    .catch(function() { alert('Az indítás közben hiba lépett fel!'); });
});

// ===== REGISTRATION =====

document.getElementById('registerBtn').addEventListener('click', function() {
    var lastNameEl = document.getElementById('reg_last_name');
    var firstNameEl = document.getElementById('reg_first_name');
    var emailEl    = document.getElementById('reg_email');
    var phoneEl    = document.getElementById('reg_phone');
    var pinEl      = document.getElementById('reg_pin');
    var pinConfEl  = document.getElementById('reg_pin_confirmation');

    var phonePattern = /^\+36-\d{2}\/\d{3}-\d{2}-\d{2}$/;
    var valid = true;

    [lastNameEl, firstNameEl, emailEl, phoneEl, pinEl, pinConfEl].forEach(function(el) {
        el.classList.remove('is-invalid');
    });

    if (!lastNameEl.value.trim()  || lastNameEl.value.length  > 20) { lastNameEl.classList.add('is-invalid');  valid = false; }
    if (!firstNameEl.value.trim() || firstNameEl.value.length > 20) { firstNameEl.classList.add('is-invalid'); valid = false; }
    if (!emailEl.value.trim() || !emailEl.value.includes('@') || emailEl.value.length > 80) { emailEl.classList.add('is-invalid'); valid = false; }
    if (!phonePattern.test(phoneEl.value.trim())) { phoneEl.classList.add('is-invalid'); valid = false; }
    if (!pinEl.value.trim()     || pinEl.value.length     > 12) { pinEl.classList.add('is-invalid');     valid = false; }
    if (!pinConfEl.value.trim() || pinConfEl.value.length > 12) { pinConfEl.classList.add('is-invalid'); valid = false; }

    if (!valid) return;

    var body = new URLSearchParams();
    body.append('last_name',        lastNameEl.value.trim());
    body.append('first_name',       firstNameEl.value.trim());
    body.append('email',            emailEl.value.trim());
    body.append('phone',            phoneEl.value.trim());
    body.append('pin',              pinEl.value.trim());
    body.append('pin_confirmation', pinConfEl.value.trim());

    fetch('/api/users/register', {
        method:  'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body:    body.toString()
    })
    .then(function(res) { return res.json(); })
    .then(function(data) {
        var m = bootstrap.Modal.getInstance(document.getElementById('registrationmodal'));
        if (m) m.hide();
        if (data.name) {
            alert('Sikeres regisztráció: ' + data.name);
        } else {
            alert('A regisztráció közben hiba lépett fel!');
        }
    })
    .catch(function() { alert('A regisztráció közben hiba lépett fel!'); });
});
