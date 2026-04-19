/* =====================================================
   RailConnect — app.js
   Frontend logic for Railway Reservation System PBL
   ===================================================== */

const API = 'http://localhost:3000/api';

/* ============ GLOBAL STATE ============ */
let allStations = [];
let allTrains   = [];
let passengerCount = 0;

/* ============ INIT ============ */
document.addEventListener('DOMContentLoaded', async () => {
  setTodayDate();
  await Promise.all([
    loadStations(),
    loadTrains(),
    checkHealth(),
  ]);
  addPassenger(); // at least one passenger row in booking form
});

/* ====== DATE HELPERS ====== */
function setTodayDate() {
  const today = new Date().toISOString().split('T')[0];
  const fields = ['search-date', 'book-date'];
  fields.forEach(id => {
    const el = document.getElementById(id);
    if (el) { el.value = today; el.min = today; }
  });
}

/* ====== HEALTH CHECK ====== */
async function checkHealth() {
  const dot  = document.querySelector('.status-dot');
  const text = document.querySelector('.status-text');
  try {
    const res  = await fetch(`${API}/health`);
    const data = await res.json();
    if (data.status === 'ok') {
      dot.classList.add('connected');
      text.textContent = 'DB Connected';
    }
  } catch {
    dot.classList.add('error');
    text.textContent = 'Backend Offline';
    showAlert('db-status-notice', 'error',
      '⚠️ Cannot connect to backend. Make sure the server is running: <code>cd web/backend && npm start</code>');
  }
}

/* ====== LOAD STATIONS ====== */
async function loadStations() {
  try {
    const res  = await fetch(`${API}/stations`);
    const data = await res.json();
    allStations = data.stations || [];

    document.getElementById('stat-stations').textContent = allStations.length;

    const selects = ['search-src', 'search-dest', 'book-src', 'book-dest', 'station-select'];
    selects.forEach(id => {
      const el = document.getElementById(id);
      if (!el) return;
      const current = el.value;
      el.innerHTML = '<option value="">Select station...</option>';
      allStations.forEach(s => {
        const opt = document.createElement('option');
        opt.value = s.name;
        opt.textContent = `${s.name} — ${s.city}, ${s.state}`;
        el.appendChild(opt);
      });
      if (current) el.value = current;
    });
  } catch (e) {
    console.error('Failed to load stations:', e);
  }
}

/* ====== LOAD TRAINS ====== */
async function loadTrains() {
  try {
    const res  = await fetch(`${API}/trains`);
    const data = await res.json();
    allTrains = data.trains || [];

    document.getElementById('stat-trains').textContent = allTrains.length;

    const selects = ['schedule-train', 'book-train'];
    selects.forEach(id => {
      const el = document.getElementById(id);
      if (!el) return;
      el.innerHTML = '<option value="">Select train...</option>';
      allTrains.forEach(t => {
        const opt = document.createElement('option');
        opt.value = t.name;
        opt.textContent = `${t.name} (${t.total_seats} seats)`;
        el.appendChild(opt);
      });
    });
  } catch (e) {
    console.error('Failed to load trains:', e);
  }
}

/* ====== TAB SWITCHING ====== */
function switchTab(name) {
  document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-tab').forEach(t => t.classList.remove('active'));
  document.getElementById(`panel-${name}`).classList.add('active');
  document.getElementById(`tab-${name}`).classList.add('active');
}

/* ====== SWAP STATIONS ====== */
function swapStations(idA, idB) {
  const a = document.getElementById(idA);
  const b = document.getElementById(idB);
  const tmp = a.value;
  a.value = b.value;
  b.value = tmp;
}

/* ====== SEARCH TRAINS ====== */
async function searchTrains() {
  const src  = document.getElementById('search-src').value;
  const dest = document.getElementById('search-dest').value;
  const date = document.getElementById('search-date').value;
  const out  = document.getElementById('search-results');

  if (!src || !dest || !date) {
    showToast('Please fill in all fields', 'error');
    return;
  }
  if (src === dest) {
    showToast('Source and destination cannot be the same', 'error');
    return;
  }

  showLoading(true);
  try {
    const res  = await fetch(`${API}/trains/search?src=${enc(src)}&dest=${enc(dest)}&date=${date}`);
    const data = await res.json();
    showLoading(false);

    if (data.error) { showError(out, data.error); return; }

    const trains = data.trains || [];
    if (trains.length === 0) {
      out.innerHTML = emptyState('🚫', 'No Trains Found',
        `No trains available from <b>${src}</b> to <b>${dest}</b> on ${formatDate(date)}.`);
      return;
    }

    const cards = trains.map(t => {
      const [available, total] = (t.seats_available || '0/0').split('/');
      const avail = parseInt(available) || 0;
      const colorClass = avail > 10 ? 'accent-green' : avail > 0 ? 'accent-warn' : 'accent-red';
      return `
        <div class="train-result-card" onclick="quickViewSchedule('${t.train_name}')">
          <div class="train-info">
            <h3>🚂 ${t.train_name}</h3>
            <small>Train #${t.train_no} &nbsp;|&nbsp; ${src} → ${dest} &nbsp;|&nbsp; ${formatDate(date)}</small>
          </div>
          <div class="train-seats">
            <div class="seats-number" style="color: var(--${colorClass === 'accent-green' ? 'accent-3' : colorClass === 'accent-warn' ? 'accent-warning' : 'accent-danger'})">${available}</div>
            <span class="seats-label">of ${total} seats available</span>
          </div>
        </div>`;
    }).join('');

    out.innerHTML = `
      <div class="alert alert-info">
        ✅ Found <strong>${trains.length}</strong> train(s) for ${formatDate(date)}. Click any train to view its full schedule.
      </div>
      ${cards}`;

    showToast(`${trains.length} train(s) found`, 'success');
  } catch (e) {
    showLoading(false);
    showError(out, 'Failed to search trains. Is the backend running?');
  }
}

/* ====== GET SCHEDULE ====== */
async function getSchedule() {
  const train = document.getElementById('schedule-train').value;
  const out   = document.getElementById('schedule-results');

  if (!train) { showToast('Please select a train', 'error'); return; }

  showLoading(true);
  try {
    const res  = await fetch(`${API}/trains/schedule/${enc(train)}`);
    const data = await res.json();
    showLoading(false);

    if (data.error) { showError(out, data.error); return; }

    const schedule = data.schedule || [];
    if (schedule.length === 0) {
      out.innerHTML = emptyState('📋', 'No Schedule', 'No schedule found for this train.');
      return;
    }

    const rows = schedule.map((s, i) => `
      <tr>
        <td><strong>${i + 1}</strong></td>
        <td>${s.current_station || '—'}</td>
        <td>${s.next_station || '<span style="color:var(--text-muted)">Terminal</span>'}</td>
        <td>${formatTime(s.arrival_time)}</td>
        <td>${formatTime(s.departure_time)}</td>
        <td>${s.arrival_days || '—'}</td>
        <td>${formatDelay(s.delay_time)}</td>
      </tr>`).join('');

    out.innerHTML = `
      <div class="alert alert-info">📋 Schedule for <strong>${train}</strong> — ${schedule.length} stops</div>
      <div class="result-table-wrap">
        <table class="result-table">
          <thead>
            <tr>
              <th>#</th><th>Station</th><th>Next Station</th>
              <th>Arrival</th><th>Departure</th><th>Day</th><th>Delay</th>
            </tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
      </div>`;

    showToast('Schedule loaded', 'success');
  } catch (e) {
    showLoading(false);
    showError(out, 'Failed to fetch schedule. Is the backend running?');
  }
}

/* Quick-view schedule from search results */
function quickViewSchedule(trainName) {
  document.getElementById('schedule-train').value = trainName;
  switchTab('schedule');
  getSchedule();
}

/* ====== STATION BOARD ====== */
async function getStationBoard() {
  const station = document.getElementById('station-select').value;
  const out     = document.getElementById('station-results');

  if (!station) { showToast('Please select a station', 'error'); return; }

  showLoading(true);
  try {
    const res  = await fetch(`${API}/stations/${enc(station)}/trains`);
    const data = await res.json();
    showLoading(false);

    if (data.error) { showError(out, data.error); return; }

    const trains = data.trains || [];
    if (trains.length === 0) {
      out.innerHTML = emptyState('🏢', 'No Trains', `No trains found at ${station}.`);
      return;
    }

    const rows = trains.map(t => `
      <tr>
        <td><strong>${t.train_no}</strong></td>
        <td>${t.train_name}</td>
        <td>${t.source_station || '—'}</td>
        <td>${t.destination_station || '—'}</td>
        <td>${formatTime(t.arrival_time)}</td>
        <td>${formatTime(t.departure_time)}</td>
        <td>${t.arrival_days || '—'}</td>
        <td>${formatDelay(t.delay_time)}</td>
        <td>${t.total_seats}</td>
      </tr>`).join('');

    const now = new Date().toLocaleTimeString('en-IN');
    out.innerHTML = `
      <div class="station-board">
        <div class="station-board-header">
          <h3>🏢 ${station}</h3>
          <span class="board-time">Live Board — ${now}</span>
        </div>
        <div class="result-table-wrap">
          <table class="result-table">
            <thead>
              <tr>
                <th>Train #</th><th>Name</th><th>From</th><th>To</th>
                <th>Arrives</th><th>Departs</th><th>Day</th><th>Delay</th><th>Seats</th>
              </tr>
            </thead>
            <tbody>${rows}</tbody>
          </table>
        </div>
      </div>`;

    showToast(`${trains.length} train(s) at ${station}`, 'success');
  } catch (e) {
    showLoading(false);
    showError(out, 'Failed to fetch station board. Is the backend running?');
  }
}

/* ====== CHECK PNR ====== */
async function checkPNR() {
  const pnr = document.getElementById('pnr-input').value.trim();
  const out  = document.getElementById('pnr-results');

  if (!pnr) { showToast('Please enter a PNR number', 'error'); return; }

  showLoading(true);
  try {
    const res  = await fetch(`${API}/tickets/${enc(pnr)}`);
    const data = await res.json();
    showLoading(false);

    if (data.error) { showError(out, data.error); return; }

    const t = data.ticket;
    const statusBadge = getStatusBadge(t.booking_status);

    out.innerHTML = `
      <div class="ticket-card">
        <div class="ticket-header">
          <h3>🎫 Ticket Details</h3>
          <span class="ticket-pnr">${t.pnr}</span>
        </div>
        <div class="ticket-route">
          <div class="route-station">${t.source_station || '—'}</div>
          <div class="route-arrow"></div>
          <div class="route-station">${t.destination_station || '—'}</div>
        </div>
        <div class="ticket-body">
          <div class="ticket-field">
            <span class="ticket-label">Passenger</span>
            <span class="ticket-value">${t.passenger_name} (Age: ${t.passenger_age})</span>
          </div>
          <div class="ticket-field">
            <span class="ticket-label">Status</span>
            <span class="ticket-value">${statusBadge}</span>
          </div>
          <div class="ticket-field">
            <span class="ticket-label">Train</span>
            <span class="ticket-value">${t.train_name} (#${t.train_no})</span>
          </div>
          <div class="ticket-field">
            <span class="ticket-label">Journey Date</span>
            <span class="ticket-value">${formatDate(t.date)}</span>
          </div>
          <div class="ticket-field">
            <span class="ticket-label">Seat</span>
            <span class="ticket-value">${t.seat_no ? `#${t.seat_no} (${t.seat_type})` : '— Not Allocated'}</span>
          </div>
          <div class="ticket-field">
            <span class="ticket-label">Fare</span>
            <span class="ticket-value">₹${t.cost || '—'}</span>
          </div>
          <div class="ticket-field">
            <span class="ticket-label">Booked By</span>
            <span class="ticket-value">${t.user_name} (${t.user_email})</span>
          </div>
          <div class="ticket-field">
            <span class="ticket-label">Mobile</span>
            <span class="ticket-value">${t.user_mobile || '—'}</span>
          </div>
        </div>
      </div>`;

    showToast('PNR details loaded', 'success');
  } catch (e) {
    showLoading(false);
    showError(out, 'Failed to fetch PNR. Is the backend running?');
  }
}

/* ====== ADD PASSENGER ROW ====== */
function addPassenger() {
  passengerCount++;
  const id = passengerCount;
  const list = document.getElementById('passengers-list');

  const row = document.createElement('div');
  row.className = 'passenger-row';
  row.id = `passenger-${id}`;
  row.innerHTML = `
    <div class="form-group">
      <label>Passenger Name</label>
      <input type="text" class="form-control p-name" placeholder="Full Name" />
    </div>
    <div class="form-group">
      <label>Age</label>
      <input type="number" class="form-control p-age" placeholder="Age" min="1" max="120" />
    </div>
    <div class="form-group">
      <label>Seat Type</label>
      <select class="form-control p-seat">
        <option value="Sleeper">Sleeper</option>
        <option value="ThirdAC">3rd AC</option>
        <option value="SecondAC">2nd AC</option>
        <option value="FirstAC">1st AC</option>
        <option value="General">General</option>
      </select>
    </div>
    <div style="display:flex;align-items:flex-end;padding-bottom:2px">
      ${id > 1 ? `<button class="btn-danger" onclick="removePassenger(${id})">✕ Remove</button>` : ''}
    </div>`;

  list.appendChild(row);
}

function removePassenger(id) {
  const el = document.getElementById(`passenger-${id}`);
  if (el) el.remove();
}

/* ====== BOOK TICKET ====== */
async function bookTicket() {
  const email = document.getElementById('book-email').value.trim();
  const src   = document.getElementById('book-src').value;
  const dest  = document.getElementById('book-dest').value;
  const train = document.getElementById('book-train').value;
  const date  = document.getElementById('book-date').value;
  const out   = document.getElementById('book-results');

  if (!email || !src || !dest || !train || !date) {
    showToast('Please fill in all booking fields', 'error');
    return;
  }

  // Collect passengers
  const rows = document.querySelectorAll('.passenger-row');
  const names = [], ages = [], seatTypes = [];

  let valid = true;
  rows.forEach(row => {
    const name = row.querySelector('.p-name').value.trim();
    const age  = parseInt(row.querySelector('.p-age').value);
    const seat = row.querySelector('.p-seat').value;
    if (!name || !age) { valid = false; return; }
    names.push(name);
    ages.push(age);
    seatTypes.push(seat);
  });

  if (!valid || names.length === 0) {
    showToast('Please fill in all passenger details', 'error');
    return;
  }

  showLoading(true);
  try {
    const res  = await fetch(`${API}/tickets/book`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, names, ages, seatTypes, src, dest, train, date })
    });
    const data = await res.json();
    showLoading(false);

    if (data.error) { showError(out, data.error); return; }

    const ticketRows = (data.tickets || []).map(t => `
      <tr>
        <td style="font-family:monospace;font-size:0.8rem">${t.pnr}</td>
        <td>${t.name}</td>
        <td>${getStatusBadge(t.booking_status)}</td>
        <td>${formatDate(t.date)}</td>
        <td>${t.seat_type}</td>
      </tr>`).join('');

    out.innerHTML = `
      <div class="alert alert-success">
        ✅ ${data.message}
      </div>
      <div class="result-table-wrap">
        <table class="result-table">
          <thead>
            <tr><th>PNR</th><th>Passenger</th><th>Status</th><th>Date</th><th>Seat Type</th></tr>
          </thead>
          <tbody>${ticketRows || '<tr><td colspan="5" style="text-align:center;color:var(--text-muted)">Booking confirmed. Use PNR tab to check status.</td></tr>'}</tbody>
        </table>
      </div>`;

    showToast('Tickets booked successfully! 🎉', 'success');
  } catch (e) {
    showLoading(false);
    showError(out, 'Booking failed. Make sure the backend is running and your account exists.');
  }
}

/* ====== REGISTER USER ====== */
async function registerUser() {
  const name     = document.getElementById('reg-name').value.trim();
  const email    = document.getElementById('reg-email').value.trim();
  const age      = document.getElementById('reg-age').value;
  const mobile   = document.getElementById('reg-mobile').value.trim();
  const password = document.getElementById('reg-password').value;
  const out      = document.getElementById('register-results');

  if (!name || !email || !age || !mobile || !password) {
    showToast('Please fill in all fields', 'error');
    return;
  }

  showLoading(true);
  try {
    const res  = await fetch(`${API}/users/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: name, email, age, mobile, password })
    });
    const data = await res.json();
    showLoading(false);

    if (data.error) { showError(out, data.error); return; }

    out.innerHTML = `
      <div class="alert alert-success">
        ✅ ${data.message}
        <br/><br/>
        <strong>Your credentials:</strong><br/>
        Email: <code style="color:var(--accent-1)">${email}</code> &nbsp;|&nbsp;
        Password: <code style="color:var(--accent-1)">${password}</code>
        <br/><br/>
        You can now use these to <a href="#" onclick="switchTab('book')" style="color:var(--accent-2)">book tickets</a>.
      </div>`;

    // Clear form
    ['reg-name', 'reg-email', 'reg-age', 'reg-mobile', 'reg-password'].forEach(id => {
      document.getElementById(id).value = '';
    });

    showToast('Account created! 🎉', 'success');
  } catch (e) {
    showLoading(false);
    showError(out, 'Registration failed. Is the backend running?');
  }
}

/* ============ UTILITY FUNCTIONS ============ */

function showToast(msg, type = 'info') {
  const toast = document.getElementById('toast');
  toast.textContent = msg;
  toast.className = `toast ${type} show`;
  setTimeout(() => { toast.classList.remove('show'); }, 3500);
}

function showLoading(show) {
  document.getElementById('loading').classList.toggle('hidden', !show);
}

function showError(container, msg) {
  container.innerHTML = `<div class="alert alert-error">❌ ${msg}</div>`;
}

function emptyState(icon, title, msg) {
  return `<div class="empty-state">
    <div class="empty-icon">${icon}</div>
    <h3>${title}</h3>
    <p>${msg}</p>
  </div>`;
}

function getStatusBadge(status) {
  const map = {
    'Booked':    '<span class="badge badge-booked">✓ Confirmed</span>',
    'Waiting':   '<span class="badge badge-waiting">⏳ Waiting</span>',
    'Cancelled': '<span class="badge badge-cancelled">✕ Cancelled</span>',
  };
  return map[status] || `<span class="badge">${status}</span>`;
}

function formatDate(dateStr) {
  if (!dateStr) return '—';
  try {
    return new Date(dateStr).toLocaleDateString('en-IN', {
      weekday: 'short', day: '2-digit', month: 'short', year: 'numeric'
    });
  } catch { return dateStr; }
}

function formatTime(timeStr) {
  if (!timeStr) return '—';
  return timeStr.split(':').slice(0, 2).join(':');
}

function formatDelay(delay) {
  if (!delay || delay === '00:00:00' || delay === '0') return '<span style="color:var(--accent-3)">On Time</span>';
  return `<span style="color:var(--accent-warning)">+${delay}</span>`;
}

function enc(str) {
  return encodeURIComponent(str);
}
