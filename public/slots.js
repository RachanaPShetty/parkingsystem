const API = "http://localhost:5000/api/slots"; // full backend URL
const VEHICLES_API = "http://localhost:5000/api/vehicles";

// ---------------- LOAD ALL SLOTS ----------------
async function loadSlots() {
    try {
        const res = await fetch(API);
        const slots = await res.json();

        const table = document.getElementById("slotsTable");
        table.innerHTML = `
            <tr>
                <th>ID</th>
                <th>Slot Number</th>
                <th>Status</th>
                <th>Actions</th>
            </tr>
        `;

        if (!slots || slots.length === 0) {
            table.innerHTML += `<tr><td colspan="4">No slots available</td></tr>`;
            return;
        }

        slots.forEach(s => {
            const row = `
                <tr>
                    <td>${s.slot_id}</td>
                    <td>${s.slot_number}</td>
                    <td>
                        <span class="badge ${s.is_available ? 'available' : 'occupied'}">
                            ${s.is_available ? 'Available' : 'Occupied'}
                        </span>
                    </td>
                    <td>
                        <button class="btn btn-warning" onclick="toggleSlot(${s.slot_id}, ${!s.is_available})">
                            ${s.is_available ? 'Mark Occupied' : 'Mark Available'}
                        </button>
                        <button class="btn btn-danger" onclick="deleteSlot(${s.slot_id})">Delete</button>
                    </td>
                </tr>
            `;
            table.innerHTML += row;
        });
    } catch (err) {
        console.error("Error fetching slots:", err);
        alert("Cannot fetch slots. Is the backend running?");
    }
}

// ---------------- ADD SLOT ----------------
async function addSlot() {
    const slotNumber = document.getElementById("slotNumber").value;
    if (!slotNumber) return alert("Slot number required");

    try {
        const res = await fetch(API, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ slot_number: slotNumber })
        });
        const data = await res.json();
        if (data.error) return alert(data.error);

        document.getElementById("slotNumber").value = "";
        loadSlots();
        loadDropdowns();
    } catch (err) {
        console.error("Error adding slot:", err);
    }
}

// ---------------- TOGGLE SLOT ----------------
async function toggleSlot(id, value) {
    try {
        await fetch(`${API}/${id}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ is_available: value })
        });
        loadSlots();
        loadDropdowns();
    } catch (err) {
        console.error("Error updating slot:", err);
    }
}

// ---------------- DELETE SLOT ----------------
async function deleteSlot(id) {
    try {
        const res = await fetch(`${API}/${id}`, { method: "DELETE" });
        const data = await res.json();
        if (data.error) alert(data.error);
        loadSlots();
        loadDropdowns();
    } catch (err) {
        console.error("Error deleting slot:", err);
    }
}

// ---------------- LOAD VEHICLES & AVAILABLE SLOTS ----------------
async function loadDropdowns() {
    try {
        // Vehicles
        const vRes = await fetch(VEHICLES_API);
        const vehicles = await vRes.json();
        const parkDD = document.getElementById("parkVehicleDropdown");
        const exitDD = document.getElementById("exitVehicleDropdown");
        parkDD.innerHTML = "";
        exitDD.innerHTML = "";
        vehicles.forEach(v => {
            const opt = `<option value="${v.vehicle_id}">${v.vehicle_number}</option>`;
            parkDD.innerHTML += opt;
            exitDD.innerHTML += opt;
        });

        // Available slots
        const sRes = await fetch(`${API}/available-slots`);
        const slots = await sRes.json();
        const slotDD = document.getElementById("availableSlotsDropdown");
        slotDD.innerHTML = "";
        slots.forEach(s => {
            slotDD.innerHTML += `<option value="${s.slot_id}">${s.slot_number}</option>`;
        });
    } catch (err) {
        console.error("Error loading dropdowns:", err);
    }
}

// ---------------- PARK VEHICLE ----------------
async function parkVehicle() {
    try {
        const vehicle_id = document.getElementById("parkVehicleDropdown").value;
        const slot_id = document.getElementById("availableSlotsDropdown").value;

        const res = await fetch(`${API}/park`, {
            method: "POST",
            headers: {"Content-Type": "application/json"},
            body: JSON.stringify({ vehicle_id, slot_id })
        });

        const data = await res.json();
        if (data.error || data.message) return alert(data.message || data.error);

        alert("Vehicle parked successfully");
        loadSlots();
        loadDropdowns();
        loadRecords();
    } catch (err) {
        console.error("Error parking vehicle:", err);
    }
}

// ---------------- EXIT VEHICLE ----------------
async function exitVehicle() {
    try {
        const vehicle_id = document.getElementById("exitVehicleDropdown").value;

        const res = await fetch(`${API}/exit`, {
            method: "POST",
            headers: {"Content-Type": "application/json"},
            body: JSON.stringify({ vehicle_id })
        });

        const data = await res.json();
        alert(`Exited Successfully\nHours: ${data.total_hours ?? "-"}\nAmount: ₹${data.total_amount ?? "-"}`);

        loadSlots();
        loadDropdowns();
        loadRecords();
    } catch (err) {
        console.error("Error exiting vehicle:", err);
    }
}

// ---------------- LOAD PARKING RECORDS ----------------
async function loadRecords() {
    try {
        const res = await fetch(`${API}/parking-records`);
        const records = await res.json();

        const table = document.getElementById("recordsTable");
        table.innerHTML = `
            <tr>
                <th>ID</th>
                <th>Vehicle</th>
                <th>Slot</th>
                <th>Entry</th>
                <th>Exit</th>
                <th>Hours</th>
                <th>Amount</th>
            </tr>
        `;

        if (!records || records.length === 0) {
            table.innerHTML += `<tr><td colspan="7">No records available</td></tr>`;
            return;
        }

        records.forEach(r => {
    table.innerHTML += `
        <tr>
            <td>${r.record_id}</td>
            <td>${r.vehicle_number}</td>
            <td>${r.slot_number}</td>
            <td>${r.entry_time}</td>
            <td>${r.exit_time ?? "-"}</td>
            <td>${r.total_hours ?? "-"}</td>
            <td>${r.total_amount ?? "-"}</td>
        </tr>
    `;
});

    } catch (err) {
        console.error("Error loading records:", err);
    }
}

// ---------------- INITIAL LOAD ----------------
document.addEventListener('DOMContentLoaded', async () => {
    await loadSlots();
    await loadDropdowns();
    await loadRecords();
});
