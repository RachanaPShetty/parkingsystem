const API_URL = '/api/owners';

// Load all owners
async function loadOwners() {
  const res = await fetch(API_URL);
  const data = await res.json();

  const tbody = document.getElementById('ownersList');
  tbody.innerHTML = '';

  data.forEach(owner => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${owner.owner_id}</td>
      <td>${owner.name}</td>
      <td>${owner.phone}</td>
      <td>${owner.email}</td>
      <td>
        <button onclick="editOwner(${owner.owner_id}, '${owner.name}', '${owner.phone}', '${owner.email}')" class="btn-edit">Edit</button>
        <button onclick="deleteOwner(${owner.owner_id})" class="btn-exit">Delete</button>
      </td>
    `;
    tbody.appendChild(tr);
  });
}

// Add owner
document.getElementById('ownerForm').addEventListener('submit', async e => {
  e.preventDefault();
  const name = document.getElementById('name').value;
  const phone = document.getElementById('phone').value;
  const email = document.getElementById('email').value;

  await fetch(API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, phone, email }),
  });

  showToast('✅ Owner added successfully!');
  e.target.reset();
  loadOwners();
});

// Delete owner
async function deleteOwner(id) {
  if (!confirm('Are you sure you want to delete this owner?')) return;
  await fetch(`${API_URL}/${id}`, { method: 'DELETE' });
  showToast('🗑️ Owner deleted successfully!');
  loadOwners();
}

// Edit owner (open prompt boxes)
async function editOwner(id, oldName, oldPhone, oldEmail) {
  const name = prompt('Enter new name:', oldName);
  if (name === null) return;
  const phone = prompt('Enter new phone:', oldPhone);
  if (phone === null) return;
  const email = prompt('Enter new email:', oldEmail);
  if (email === null) return;

  await fetch(`${API_URL}/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, phone, email }),
  });

  showToast('✏️ Owner updated successfully!');
  loadOwners();
}

// Toast
function showToast(message) {
  const toast = document.getElementById('toast');
  toast.textContent = message;
  toast.className = 'show';
  setTimeout(() => toast.className = toast.className.replace('show', ''), 3000);
}

loadOwners();
