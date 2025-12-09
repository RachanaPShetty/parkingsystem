const VEHICLE_API = '/api/vehicles';
const OWNER_API = '/api/owners';

// Load owners for dropdown
async function loadOwners() {
  const res = await fetch(OWNER_API);
  const owners = await res.json();

  const dropdown = document.getElementById('owner_id');
  dropdown.innerHTML = '';

  owners.forEach(o => {
    const option = document.createElement('option');
    option.value = o.owner_id;
    option.textContent = `${o.owner_id} - ${o.name}`;
    dropdown.appendChild(option);
  });
}

// Load all vehicles
async function loadVehicles() {
  const res = await fetch(VEHICLE_API);
  const data = await res.json();

  const tbody = document.getElementById('vehiclesList');
  tbody.innerHTML = '';

  data.forEach(v => {
    const tr = document.createElement('tr');

    tr.innerHTML = `
      <td>${v.vehicle_id}</td>
      <td>${v.owner_name}</td>
      <td>${v.vehicle_number}</td>
      <td>${v.vehicle_type}</td>
      <td>
        <button class="btn-edit" onclick="editVehicle(${v.vehicle_id}, '${v.vehicle_number}', '${v.vehicle_type}', ${v.owner_id})">Edit</button>
        <button class="btn-delete" onclick="deleteVehicle(${v.vehicle_id})">Delete</button>
      </td>
    `;

    tbody.appendChild(tr);
  });
}

// Add vehicle
document.getElementById('vehicleForm').addEventListener('submit', async e => {
  e.preventDefault();

  const vehicle = {
    owner_id: document.getElementById('owner_id').value,
    vehicle_number: document.getElementById('vehicle_number').value,
    vehicle_type: document.getElementById('vehicle_type').value
  };

  await fetch(VEHICLE_API, {
    method: 'POST',
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(vehicle)
  });

  showToast("🚗 Vehicle added!");

  e.target.reset();
  loadVehicles();
});

// Delete
async function deleteVehicle(id) {
  if (!confirm("Delete this vehicle?")) return;

  await fetch(`${VEHICLE_API}/${id}`, { method: "DELETE" });

  showToast("🗑️ Vehicle deleted!");
  loadVehicles();
}

// Edit
async function editVehicle(id, oldNumber, oldType, oldOwner) {
  const vehicle_number = prompt("Enter new number:", oldNumber);
  if (vehicle_number === null) return;

  const vehicle_type = prompt("Enter new type (Car/Bike):", oldType);
  if (vehicle_type === null) return;

  const owner_id = prompt("Enter new owner ID:", oldOwner);
  if (owner_id === null) return;

  await fetch(`${VEHICLE_API}/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ owner_id, vehicle_number, vehicle_type })
  });

  showToast("✏️ Vehicle updated!");
  loadVehicles();
}

// Toast
function showToast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.className = 'show';
  setTimeout(() => t.className = t.className.replace('show', ''), 3000);
}

loadOwners();
loadVehicles();
