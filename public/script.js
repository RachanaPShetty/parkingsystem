// ------------------ Authentication ------------------
// Redirect if not logged in
if (!localStorage.getItem('isLoggedIn')) {
  window.location.href = 'login.html';
}

// Logout
function logout() {
  localStorage.removeItem('isLoggedIn');
  window.location.href = 'login.html';
}

// ------------------ Toast ------------------
function showToast(msg) {
  const toast = document.getElementById('toast');
  toast.textContent = msg;
  toast.className = 'show';
  setTimeout(() => toast.className = toast.className.replace('show', ''), 3000);
}

// ------------------ Section Switch ------------------
function showSection(sectionId) {
  const sections = document.querySelectorAll('.dashboard-section');
  sections.forEach(sec => sec.style.display = 'none');
  document.getElementById(sectionId).style.display = 'block';

  if (sectionId === 'slots') loadSlots();
  else if (sectionId === 'owners') loadOwners();
  else if (sectionId === 'vehicles') {
    populateOwnerDropdown();
    loadVehicles();
  }
  else if (sectionId === 'payments') loadPayments();
}

// ------------------ Slots ------------------
async function loadSlots() {
  const section = document.getElementById('slots');
  section.innerHTML = `<h2>Parking Slots</h2><div id="slots-grid" class="slots-grid"></div>`;
  const grid = document.getElementById('slots-grid');

  try {
    const res = await fetch('http://localhost:5000/api/slots');
    if (!res.ok) throw new Error('Failed to fetch slots');
    const slots = await res.json();

    if (!slots.length) grid.innerHTML = '<p>No parking slots available.</p>';

    slots.forEach(slot => {
      const div = document.createElement('div');
      div.className = 'slot-card';
      div.innerHTML = `
        <h3>Slot ${slot.slot_number}</h3>
        <p>Status: <strong>${slot.is_available ? 'Available' : 'Occupied'}</strong></p>
        ${
          slot.is_available
            ? `<button class="btn-park" onclick="parkVehicle(${slot.slot_id})">Park</button>`
            : `<button class="btn-exit" onclick="exitVehicle(${slot.slot_id})">Exit</button>`
        }
      `;
      grid.appendChild(div);
    });
  } catch (err) {
    console.error(err);
    grid.innerHTML = '<p>Error loading slots.</p>';
  }
}

async function parkVehicle(slotId) {
  const vehicleId = prompt('Enter Vehicle ID:');
  const vehicleIdNum = parseInt(vehicleId);

  if (!vehicleIdNum || vehicleIdNum <= 0) {
    showToast('❌ Please enter a valid Vehicle ID');
    return;
  }

  try {
    const res = await fetch('http://localhost:5000/api/parking/park', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ vehicle_id: vehicleIdNum, slot_id: slotId })
    });

    const data = await res.json();
    showToast(res.ok ? `✅ ${data.message}` : `❌ ${data.message}`);
    loadSlots();
    loadVehicles(); // refresh vehicles list
  } catch (err) {
    console.error(err);
    showToast('🚨 Error parking vehicle');
  }
}

async function exitVehicle(slotId) {
  const vehicleId = prompt('Enter Vehicle ID:');
  const vehicleIdNum = parseInt(vehicleId);

  if (!vehicleIdNum || vehicleIdNum <= 0) {
    showToast('❌ Please enter a valid Vehicle ID');
    return;
  }

  try {
    const res = await fetch('http://localhost:5000/api/parking/exit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ vehicle_id: vehicleIdNum })
    });

    const data = await res.json();
    if (res.ok) {
      showToast(`✅ ${data.message} | Hours: ${data.total_hours}, Amount: ₹${data.total_amount}`);
    } else {
      showToast(`❌ ${data.message}`);
    }
    loadSlots();
    loadVehicles(); // refresh vehicles list
  } catch (err) {
    console.error(err);
    showToast('🚨 Error exiting vehicle');
  }
}

// ------------------ Owners ------------------
async function loadOwners() {
  const section = document.getElementById('owners');
  section.innerHTML = `<h2>Owners</h2><div id="owners-grid" class="slots-grid"></div>`;
  const grid = document.getElementById('owners-grid');

  try {
    const res = await fetch('http://localhost:5000/api/owners');
    if (!res.ok) throw new Error('Failed to fetch owners');
    const owners = await res.json();

    if (!owners.length) grid.innerHTML = '<p>No owners found.</p>';

    owners.forEach(o => {
      const div = document.createElement('div');
      div.className = 'slot-card';
      div.innerHTML = `
        <p><strong>ID:</strong> ${o.owner_id}</p>
        <p><strong>Name:</strong> ${o.name}</p>
        <p><strong>Phone:</strong> ${o.phone}</p>
        <p><strong>Email:</strong> ${o.email}</p>
        <button class="btn-exit" onclick="deleteOwner(${o.owner_id})">Delete</button>
      `;
      grid.appendChild(div);
    });
  } catch (err) {
    console.error(err);
    grid.innerHTML = '<p>Error loading owners.</p>';
  }
}

// Delete owner
async function deleteOwner(ownerId) {
  if (!confirm('Are you sure you want to delete this owner?')) return;

  try {
    const res = await fetch(`http://localhost:5000/api/owners/${ownerId}`, { method: 'DELETE' });
    const data = await res.json();
    showToast(res.ok ? `✅ ${data.message}` : `❌ ${data.message}`);
    loadOwners();            // refresh owners list
    populateOwnerDropdown(); // refresh vehicle owner dropdown
  } catch (err) {
    console.error(err);
    showToast('🚨 Error deleting owner');
  }
}

// ------------------ Vehicles ------------------
async function loadVehicles() {
  const section = document.getElementById('vehicles');
  section.innerHTML = `<h2>Vehicles</h2><div id="vehicles-grid" class="slots-grid"></div>`;
  const grid = document.getElementById('vehicles-grid');

  try {
    const res = await fetch('http://localhost:5000/api/vehicles');
    if (!res.ok) throw new Error('Failed to fetch vehicles');
    const vehicles = await res.json();

    if (!vehicles.length) grid.innerHTML = '<p>No vehicles found.</p>';

    vehicles.forEach(v => {
      const div = document.createElement('div');
      div.className = 'slot-card';
      div.innerHTML = `
        <p><strong>ID:</strong> ${v.vehicle_id}</p>
        <p><strong>Owner:</strong> ${v.owner_name || v.owner_id}</p>
        <p><strong>Number:</strong> ${v.vehicle_number}</p>
        <p><strong>Type:</strong> ${v.vehicle_type || v.type}</p>
        <button onclick="deleteVehicle(${v.vehicle_id})">🗑️ Delete</button>
      `;
      grid.appendChild(div);
    });
  } catch (err) {
    console.error(err);
    grid.innerHTML = '<p>Error loading vehicles.</p>';
  }
}

// Add vehicle
const vehicleForm = document.getElementById('vehicleForm');
if (vehicleForm) {
  vehicleForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    const owner_id = document.getElementById('vehicleOwnerSelect').value;
    const vehicle_number = document.getElementById('vehicle_number').value.trim();
    const vehicle_type = document.getElementById('vehicle_type').value;

    if (!owner_id || !vehicle_number) {
      showToast("Please fill all fields!");
      return;
    }

    try {
      const res = await fetch('http://localhost:5000/api/vehicles', {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ owner_id, vehicle_number, type: vehicle_type })
      });

      const data = await res.json();
      showToast(res.ok ? data.message : data.error || data.message);
      if (res.ok) {
        vehicleForm.reset();
        loadVehicles();
      }
    } catch (err) {
      console.error(err);
      showToast('🚨 Error adding vehicle');
    }
  });
}

// Delete vehicle
async function deleteVehicle(vehicleId) {
  if (!confirm('Delete this vehicle?')) return;

  try {
    const res = await fetch(`http://localhost:5000/api/vehicles/${vehicleId}`, { method: 'DELETE' });
    const data = await res.json();
    showToast(res.ok ? data.message : data.error || data.message);
    loadVehicles();
  } catch (err) {
    console.error(err);
    showToast('🚨 Error deleting vehicle');
  }
}

// ------------------ Populate Vehicle Owner Dropdown ------------------
async function populateOwnerDropdown() {
  try {
    const res = await fetch('http://localhost:5000/api/owners');
    if (!res.ok) throw new Error('Failed to fetch owners');
    const owners = await res.json();

    const select = document.getElementById('vehicleOwnerSelect');
    if (!select) return;
    select.innerHTML = '<option value="">-- Select Owner --</option>'; // clear previous options

    owners.forEach(owner => {
      const option = document.createElement('option');
      option.value = owner.owner_id;
      option.text = owner.name;
      select.appendChild(option);
    });
  } catch (err) {
    console.error(err);
    showToast('🚨 Error loading owners for vehicle');
  }
}

// ------------------ Payments ------------------
async function loadPayments() {
  const section = document.getElementById('payments');
  section.innerHTML = `<h2>Payments</h2><div id="payments-grid" class="slots-grid"></div>`;
  const grid = document.getElementById('payments-grid');

  try {
    const res = await fetch('http://localhost:5000/api/payments');
    if (!res.ok) throw new Error('Failed to fetch payments');
    const payments = await res.json();

    if (!payments.length) grid.innerHTML = '<p>No payments found.</p>';

    payments.forEach(p => {
      const div = document.createElement('div');
      div.className = 'slot-card';
      div.innerHTML = `
        <p><strong>Payment ID:</strong> ${p.payment_id}</p>
        <p><strong>Amount:</strong> ₹${p.amount}</p>
        <p><strong>Method:</strong> ${p.method || 'N/A'}</p>
        <p><strong>Time:</strong> ${new Date(p.payment_time).toLocaleString()}</p>
      `;
      grid.appendChild(div);
    });
  } catch (err) {
    console.error(err);
    grid.innerHTML = '<p>Error loading payments.</p>';
  }
}

// ------------------ Initial Load ------------------
document.addEventListener('DOMContentLoaded', () => {
  showSection('owners'); // default section
});
