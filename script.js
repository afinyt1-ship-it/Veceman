const GOOGLE_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbzlOa4LiXwAyp2-anJnJyowu92Bsb4KLsjTFGpummhc9X_b87JJQBwbj2VlfNft9h0p/exec";

let stockSesi1 = 0;
let stockSesi2 = 0;
let isAllSoldOut = false;

const pageLanding = document.getElementById('page-landing');
const pageForm = document.getElementById('page-form');
const btnToForm = document.getElementById('btn-to-form');

const stockDisplay = document.getElementById('ticket-stock');
const ticketForm = document.getElementById('ticket-form');
const sessionSelect = document.getElementById('session');
const qtySelect = document.getElementById('qty');
const submitBtn = document.getElementById('submit-btn');
const statusMessage = document.getElementById('status-message');

// Cek status tiket begitu web pertama kali dibuka
document.addEventListener('DOMContentLoaded', checkInitialStock);

function checkInitialStock() {
  // Ambil stok Sesi 1 & Sesi 2 bersamaan
  Promise.all([
    fetch(`${GOOGLE_SCRIPT_URL}?session=Sesi%201`).then(r => r.json()),
    fetch(`${GOOGLE_SCRIPT_URL}?session=Sesi%202`).then(r => r.json())
  ])
  .then(([data1, data2]) => {
    stockSesi1 = data1.stock;
    stockSesi2 = data2.stock;

    // Jika KEDUA sesi stoknya 0
    if (stockSesi1 <= 0 && stockSesi2 <= 0) {
      isAllSoldOut = true;
      btnToForm.textContent = "TIKET HABIS!";
      btnToForm.classList.add('sold-out');
    } else {
      isAllSoldOut = false;
      btnToForm.textContent = "BELI TIKET";
      btnToForm.classList.remove('sold-out');
    }
  })
  .catch(err => console.error("Error checking stock:", err));
}

// Klik tombol di Landing Page
btnToForm.addEventListener('click', () => {
  if (isAllSoldOut) {
    alert("Maaf banget, tiket untuk semua sesi sudah HABIS TERJUAL! 🙏");
    return;
  }

  pageLanding.classList.remove('active');
  pageForm.classList.add('active');
  fetchLatestStock();
});

// Ambil stok berdasarkan sesi yang dipilih di Form
function fetchLatestStock() {
  stockDisplay.textContent = "...";
  const selectedSession = sessionSelect.value;

  fetch(`${GOOGLE_SCRIPT_URL}?session=${encodeURIComponent(selectedSession)}`)
    .then(response => response.json())
    .then(data => {
      const currentStock = data.stock;
      updateStockUI(currentStock);
    })
    .catch(err => {
      console.error("Error fetching stock:", err);
      stockDisplay.textContent = "Error";
    });
}

sessionSelect.addEventListener('change', fetchLatestStock);

function updateStockUI(currentStock) {
  stockDisplay.textContent = currentStock;

  if (currentStock <= 0) {
    stockDisplay.textContent = "HABIS";
    stockDisplay.style.color = "#ef4444";
    submitBtn.disabled = true;
    submitBtn.textContent = "Tiket Sesi Ini Habis";
  } else {
    stockDisplay.style.color = "#8b5cf6";
    submitBtn.disabled = false;
    submitBtn.textContent = "Beli Tiket Sekarang";
  }
}

ticketForm.addEventListener('submit', function (e) {
  e.preventDefault();

  const requestedQty = parseInt(qtySelect.value);
  const currentStock = parseInt(stockDisplay.textContent) || 0;

  if (requestedQty > currentStock) {
    showMessage(`Gagal! Sisa tiket hanya ${currentStock}.`, 'error');
    return;
  }

  const formData = {
    name: document.getElementById('name').value,
    email: document.getElementById('email').value,
    phone: document.getElementById('phone').value,
    discord: document.getElementById('discord').value,
    session: sessionSelect.value,
    qty: requestedQty
  };

  submitBtn.disabled = true;
  submitBtn.textContent = "Mengirim Data...";

  fetch(GOOGLE_SCRIPT_URL, {
    method: 'POST',
    mode: 'no-cors',
    headers: {
      'Content-Type': 'text/plain;charset=utf-8'
    },
    body: JSON.stringify(formData)
  })
  .then(() => {
    showMessage(`Berhasil! ${requestedQty} tiket ${formData.session} dipesan.`, 'success');
    ticketForm.reset();
    setTimeout(() => {
      fetchLatestStock();
      checkInitialStock(); // Update status landing page
    }, 1500);
  })
  .catch(error => {
    console.error('Error:', error);
    showMessage('Terjadi kesalahan saat mengirim data.', 'error');
    fetchLatestStock();
  });
});

function showMessage(msg, type) {
  statusMessage.textContent = msg;
  statusMessage.className = `message ${type}`;
}