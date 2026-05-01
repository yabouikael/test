// Sample room data
const rooms = [
  { type: 'standard', price: 100, description: 'Cozy room with comfortable bed, modern amenities, and city views.' },
  { type: 'deluxe', price: 180, description: 'Spacious room with ocean view, premium bedding, and a relaxing lounge area.' },
  { type: 'suite', price: 300, description: 'Luxurious suite with separate living space, jacuzzi, and personalized service.' }
];

let currentReceipt = null;

// Load rooms on page load
document.addEventListener('DOMContentLoaded', () => {
  loadRooms();
  setupForm();
});

// Load room listings dynamically
function loadRooms() {
  const roomList = document.getElementById('roomList');
  rooms.forEach(room => {
    const roomCard = document.createElement('div');
    roomCard.className = 'room-card';
    roomCard.innerHTML = `
      <h3>${capitalizeFirst(room.type)} Room</h3>
      <p>${room.description}</p>
      <p class="room-price">$${room.price}/night</p>
      <p class="room-feature">Free breakfast • Beach access • High-speed Wi-Fi</p>
    `;
    roomList.appendChild(roomCard);
  });
}

// Setup reservation form submission
function setupForm() {
  const form = document.getElementById('reservationForm');
  form.addEventListener('submit', async function(e) {
    e.preventDefault();

    const name = document.getElementById('name').value.trim();
    const email = document.getElementById('email').value.trim();
    const checkin = document.getElementById('checkin').value;
    const checkout = document.getElementById('checkout').value;
    const room = document.getElementById('room').value;

    if (!validateDates(checkin, checkout)) {
      alert('Please select a valid check-in and check-out date.');
      return;
    }

    const reservation = {
      name,
      email,
      checkin,
      checkout,
      room,
    };

    try {
      const response = await fetch('/api/reservations', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(reservation)
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Reservation failed');
      }

      const result = await response.json();
      const roomInfo = rooms.find(r => r.type === room);
      const nights = calculateNights(checkin, checkout);
      const total = nights * roomInfo.price;
      const receipt = {
        id: result.reservationId,
        name,
        email,
        room: capitalizeFirst(room),
        checkin,
        checkout,
        nights,
        price: roomInfo.price,
        total,
        timestamp: new Date().toLocaleString(),
      };

          renderReceipt(receipt);
      form.reset();
    } catch (error) {
      console.error('Reservation error:', error);
      alert(`Unable to complete reservation: ${error.message}`);
    }
  });
}

function validateDates(checkin, checkout) {
  if (!checkin || !checkout) return false;
  const checkinDate = new Date(checkin);
  const checkoutDate = new Date(checkout);
  return checkoutDate > checkinDate;
}

function calculateNights(checkin, checkout) {
  const checkinDate = new Date(checkin);
  const checkoutDate = new Date(checkout);
  const diff = checkoutDate - checkinDate;
  return Math.max(1, Math.ceil(diff / (1000 * 60 * 60 * 24)));
}

function renderReceipt(receipt) {
  const receiptCard = document.getElementById('receiptCard');
  const receiptBody = document.getElementById('receiptBody');
  const downloadBtn = document.getElementById('downloadReceiptBtn');

  receiptCard.classList.remove('hidden');
  downloadBtn.classList.remove('hidden');

  receiptBody.innerHTML = `
    <div class="receipt-item"><span>Reservation ID</span><strong>${receipt.id}</strong></div>
    <div class="receipt-item"><span>Guest Name</span><strong>${receipt.name}</strong></div>
    <div class="receipt-item"><span>Email</span><strong>${receipt.email}</strong></div>
    <div class="receipt-item"><span>Room Type</span><strong>${receipt.room}</strong></div>
    <div class="receipt-item"><span>Check-in</span><strong>${receipt.checkin}</strong></div>
    <div class="receipt-item"><span>Check-out</span><strong>${receipt.checkout}</strong></div>
    <div class="receipt-item"><span>Nights</span><strong>${receipt.nights}</strong></div>
    <div class="receipt-item"><span>Price / Night</span><strong>$${receipt.price}</strong></div>
    <div class="receipt-item"><span>Issued</span><strong>${receipt.timestamp}</strong></div>
    <div class="receipt-total"><span>Total Amount</span><strong>$${receipt.total}</strong></div>
  `;

  currentReceipt = receipt;
  downloadBtn.textContent = 'Download PDF';
  downloadBtn.onclick = () => generateReceiptPDF();
}

function generateReceiptPDF() {
  if (!currentReceipt) return;

  const jsPDFConstructor = window.jspdf && window.jspdf.jsPDF;
  if (!jsPDFConstructor) {
    alert('PDF download is unavailable. Please try again later.');
    return;
  }

  const doc = new jsPDFConstructor({ unit: 'pt', format: 'letter' });
  const margin = 40;
  const pageWidth = doc.internal.pageSize.getWidth();
  let y = 50;

  // Header
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(22);
  doc.text('DreamStay Hotel', pageWidth / 2, y, { align: 'center' });
  y += 24;
  doc.setFontSize(12);
  doc.setFont('helvetica', 'normal');
  doc.text('Reservation Receipt', pageWidth / 2, y, { align: 'center' });
  y += 18;

  doc.setDrawColor(11, 87, 98);
  doc.setLineWidth(1);
  doc.line(margin, y, pageWidth - margin, y);
  y += 24;

  // Reservation summary
  doc.setFont('helvetica', 'bold');
  doc.text('Reservation Summary', margin, y);
  doc.setFont('helvetica', 'normal');
  y += 18;
  doc.text(`Reservation ID: ${currentReceipt.id}`, margin, y);
  doc.text(`Issued: ${currentReceipt.timestamp}`, pageWidth - margin, y, { align: 'right' });
  y += 20;
  doc.text(`Guest: ${currentReceipt.name}`, margin, y);
  y += 18;
  doc.text(`Email: ${currentReceipt.email}`, margin, y);
  y += 18;
  doc.text(`Room Type: ${currentReceipt.room}`, margin, y);
  y += 18;
  doc.text(`Check-in: ${currentReceipt.checkin}`, margin, y);
  y += 18;
  doc.text(`Check-out: ${currentReceipt.checkout}`, margin, y);
  y += 18;
  doc.text(`Nights: ${currentReceipt.nights}`, margin, y);
  y += 24;

  // Pricing
  doc.setFillColor(11, 87, 98);
  doc.setDrawColor(11, 87, 98);
  doc.rect(margin, y, pageWidth - margin * 2, 28, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.text('Payment Summary', margin + 10, y + 18);
  y += 40;

  doc.setTextColor(0, 0, 0);
  doc.setFont('helvetica', 'normal');
  doc.text(`Price / Night: $${currentReceipt.price}`, margin, y);
  y += 18;
  doc.text(`Total Amount: $${currentReceipt.total}`, margin, y);
  y += 24;

  // Footer contact
  doc.setDrawColor(223, 230, 232);
  doc.setLineWidth(0.5);
  doc.line(margin, y, pageWidth - margin, y);
  y += 20;
  doc.setFontSize(10);
  doc.text('DreamStay Hotel — Paradise Island', margin, y);
  y += 14;
  doc.text('123 Ocean View, Paradise Island | info@dreamstay.com | +1 (555) 123-4567', margin, y);

  doc.save(`DreamStay-Receipt-${currentReceipt.id}.pdf`);
}

// Helper to capitalize first letter
function capitalizeFirst(string) {
  return string.charAt(0).toUpperCase() + string.slice(1);
}