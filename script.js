const apiBase = '/api';

async function apiRequest(endpoint, data = {}, method = 'GET') {
    const url = `${apiBase}/${endpoint}`;
    if (method === 'GET') {
        const response = await fetch(url);
        return response.json();
    }

    const formData = new FormData();
    Object.entries(data).forEach(([key, value]) => formData.append(key, value));
    const response = await fetch(url, {
        method: 'POST',
        body: formData,
    });
    return response.json();
}

function formatCurrency(value) {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR' }).format(value);
}

function formatDate(timestamp) {
    if (!timestamp) return '—';
    return new Date(timestamp * 1000).toLocaleString('id-ID', {
        dateStyle: 'medium',
        timeStyle: 'short',
    });
}

function buildToyCard(toy) {
    const card = document.createElement('div');
    card.className = 'card';

    const statusLabel = toy.status === 'rented' ? 'Sedang disewa' : 'Tersedia';
    const overdue = toy.status === 'rented' && toy.due_at && toy.due_at * 1000 < Date.now();

    card.innerHTML = `
        <h3>${toy.name}</h3>
        <p>${toy.description}</p>
        <p><strong>Harga per jam:</strong> ${formatCurrency(toy.price_per_hour)}</p>
        <p><strong>Status:</strong> <span class="status ${toy.status}">${statusLabel}</span></p>
        ${toy.status === 'rented' ? `<p><strong>Durasi sewa:</strong> ${toy.rented_hours} jam</p>
        <p><strong>Mulai sewa:</strong> ${formatDate(toy.rented_at)}</p>
        <p><strong>Berakhir:</strong> ${formatDate(toy.due_at)}</p>
        <p><strong>${overdue ? 'Telah melewati batas waktu!' : 'Masih dalam durasi sewa.'}</strong></p>` : ''}
        <div class="actions">
            ${toy.status === 'available' ? `
                <label>Durasi (jam):
                    <input type="number" min="1" value="1" id="hours-${toy.id}" onchange="updateTotal(${toy.id}, ${toy.price_per_hour})" oninput="updateTotal(${toy.id}, ${toy.price_per_hour})" />
                </label>
                <p class="total-cost" id="total-${toy.id}">Total biaya: ${formatCurrency(toy.price_per_hour)}</p>
                <button onclick="rentToy(${toy.id})">Sewa</button>
            ` : `
                <button class="return-button" onclick="returnToy(${toy.id})">Kembalikan</button>
            `}
        </div>
    `;

    return card;
}

function updateTotal(toyId, pricePerHour) {
    const hoursInput = document.getElementById(`hours-${toyId}`);
    const totalLabel = document.getElementById(`total-${toyId}`);
    const hours = parseInt(hoursInput.value, 10) || 1;
    totalLabel.textContent = `Total biaya: ${formatCurrency(pricePerHour * hours)}`;
}

async function loadToys() {
    const toyCards = document.getElementById('toyCards');
    toyCards.innerHTML = 'Memuat daftar mainan...';

    const result = await apiRequest('toys');
    if (!result.success) {
        toyCards.innerHTML = '<p>Gagal memuat data mainan.</p>';
        return;
    }

    toyCards.innerHTML = '';
    result.toys.forEach((toy) => toyCards.appendChild(buildToyCard(toy)));
    updateNotifications(result.toys);
}

async function rentToy(toyId) {
    const hoursInput = document.getElementById(`hours-${toyId}`);
    const hours = parseInt(hoursInput.value, 10);
    if (!hours || hours < 1) {
        alert('Masukkan durasi sewa minimal 1 jam.');
        return;
    }

    const result = await apiRequest('rent', { toy_id: toyId, hours }, 'POST');
    alert(result.message);
    loadToys();
}

async function returnToy(toyId) {
    const result = await apiRequest('return', { toy_id: toyId }, 'POST');
    alert(result.message);
    loadToys();
}

async function updateNotifications(toys = null) {
    const notifications = document.getElementById('notificationContent');
    if (!toys) {
        const result = await apiRequest('toys');
        toys = result.success ? result.toys : [];
    }

    const now = Date.now();
    const overdue = toys.filter((toy) => toy.status === 'rented' && toy.due_at && toy.due_at * 1000 < now);
    if (!overdue.length) {
        notifications.innerHTML = '<p>Tidak ada pemberitahuan. Semua sewa masih dalam durasi.</p>';
        return;
    }

    notifications.innerHTML = `
        <p>Ada ${overdue.length} mainan yang telah melewati durasi sewa:</p>
        <ul>
            ${overdue.map((toy) => `<li><strong>${toy.name}</strong> - sewa berakhir ${formatDate(toy.due_at)}</li>`).join('')}
        </ul>
    `;
}

loadToys();
setInterval(loadToys, 30000);
