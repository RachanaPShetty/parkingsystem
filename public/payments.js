const API = "/api/payments";

document.addEventListener("DOMContentLoaded", async () => {
  const vehicleSelect = document.getElementById("vehicleSelect");
  const amountInput = document.getElementById("amount");
  const paymentTableBody = document.getElementById("paymentTableBody");

  // ---------------- LOAD ACTIVE VEHICLES ----------------
  async function loadActiveVehicles() {
    try {
      const res = await fetch(`${API}/active`);
      const data = await res.json();

      vehicleSelect.innerHTML = ""; // clear dropdown

      if (data.length === 0) {
        const opt = document.createElement("option");
        opt.value = "";
        opt.text = "No active vehicles";
        vehicleSelect.add(opt);
        return;
      }

      const placeholder = document.createElement("option");
      placeholder.value = "";
      placeholder.text = "-- Select Vehicle --";
      vehicleSelect.add(placeholder);

      data.forEach(v => {
        const opt = document.createElement("option");
        opt.value = v.record_id;
        opt.text = `${v.vehicle_number} — Slot ${v.slot_number}`;
        vehicleSelect.add(opt);
      });

      // store active data for auto-fill
      vehicleSelect.activeData = data;

    } catch (err) {
      console.error("Error loading active vehicles:", err);
    }
  }

  // ---------------- AUTO-FILL AMOUNT ----------------
  vehicleSelect.addEventListener("change", () => {
    amountInput.value = "";
    const recordId = vehicleSelect.value;
    if (!recordId) return;

    const record = vehicleSelect.activeData.find(r => r.record_id == recordId);
    if (record) {
      const ratePerHour = 50;
      const entryTime = new Date(record.entry_time);
      const totalHours = Math.ceil((new Date() - entryTime) / (1000 * 60 * 60));
      amountInput.value = totalHours * ratePerHour;
    }
  });

  // ---------------- MAKE PAYMENT ----------------
  window.makePayment = async () => {
    const record_id = vehicleSelect.value;
    const amount = amountInput.value;
    const method = document.getElementById("method").value;

    if (!record_id || !amount) return alert("Select vehicle and enter amount");

    try {
      const res = await fetch(API, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ record_id, amount, method })
      });
      const data = await res.json();
      alert(data.message);

      amountInput.value = "";
      await loadActiveVehicles();
      await loadPayments();
    } catch (err) {
      console.error("Payment error:", err);
      alert("Error processing payment");
    }
  };

  // ---------------- LOAD PAYMENT HISTORY ----------------
  async function loadPayments() {
    try {
      const res = await fetch(API);
      const payments = await res.json();

      paymentTableBody.innerHTML = "";
      payments.forEach(p => {
        const row = document.createElement("tr");
        row.innerHTML = `
          <td>${p.payment_id}</td>
          <td>${p.vehicle_number}</td>
          <td>${p.owner_name}</td>
          <td>${p.slot_number}</td>
          <td>₹${p.amount}</td>
          <td>${p.method}</td>
          <td>${new Date(p.payment_time).toLocaleString()}</td>
        `;
        paymentTableBody.appendChild(row);
      });
    } catch (err) {
      console.error("Error loading payments:", err);
    }
  }

  // ---------------- INITIAL LOAD ----------------
  await loadActiveVehicles();
  await loadPayments();
});
