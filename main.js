const form = document.querySelector('#memberForm');
const cameraPhotoInput = document.querySelector('#cameraPhoto');
const galleryPhotoInput = document.querySelector('#galleryPhoto');
const photoPreview = document.querySelector('#photoPreview');
const photoName = document.querySelector('#photoName');
const recordType = document.querySelector('#recordType');
const recordsList = document.querySelector('#recordsList');
const searchInput = document.querySelector('#searchRecords');
const filterType = document.querySelector('#filterType');
const formMessage = document.querySelector('#formMessage');
const openCameraBtn = document.querySelector('#openCameraBtn');
const cameraModal = document.querySelector('#cameraModal');
const cameraVideo = document.querySelector('#cameraVideo');
const cameraCanvas = document.querySelector('#cameraCanvas');
const cameraStatus = document.querySelector('#cameraStatus');
const capturePhotoBtn = document.querySelector('#capturePhotoBtn');
const fallbackCameraBtn = document.querySelector('#fallbackCameraBtn');
let activeCameraStream = null;

let selectedPhoto = '';
let records = [];
try {
  records = JSON.parse(localStorage.getItem('zealRegistrationRecords') || '[]');
  if (!Array.isArray(records)) records = [];
} catch (_) { records = []; }

function escapeHTML(value) {
  return String(value ?? '').replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[char]));
}

function saveRecords() {
  try {
    localStorage.setItem('zealRegistrationRecords', JSON.stringify(records));
    return true;
  } catch (_) {
    return false;
  }
}

function updateTypeFields() {
  const isStudent = recordType.value === 'Student';
  document.querySelectorAll('.student-field').forEach(el => el.hidden = !isStudent);
  document.querySelectorAll('.member-field').forEach(el => el.hidden = isStudent);
}
recordType.addEventListener('change', updateTypeFields);
updateTypeFields();

function handlePhotoSelection(event) {
  const input = event.currentTarget;
  const file = input.files && input.files[0];
  if (!file) return;
  // Clear the other picker so choosing the same file later still triggers change.
  [cameraPhotoInput, galleryPhotoInput].forEach(other => {
    if (other !== input) other.value = '';
  });
  if (!file.type.startsWith('image/')) {
    formMessage.textContent = 'Please choose an image file.';
    input.value = '';
    return;
  }
  if (file.size > 12 * 1024 * 1024) {
    formMessage.textContent = 'Please choose an image smaller than 12 MB.';
    input.value = '';
    return;
  }
  const reader = new FileReader();
  reader.onerror = () => {
    formMessage.textContent = 'The selected image could not be read. Please try again.';
  };
  reader.onload = () => {
    const image = new Image();
    image.onload = () => {
      const maxSide = 900;
      const scale = Math.min(1, maxSide / Math.max(image.width, image.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(image.width * scale));
      canvas.height = Math.max(1, Math.round(image.height * scale));
      const context = canvas.getContext('2d');
      if (!context) {
        formMessage.textContent = 'Your browser could not process this image.';
        return;
      }
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      selectedPhoto = canvas.toDataURL('image/jpeg', 0.78);
      photoPreview.innerHTML = `<img src="${selectedPhoto}" alt="Selected profile photo">`;
      photoName.textContent = `${file.name} · Photo ready`;
      formMessage.textContent = '';
    };
    image.onerror = () => {
      formMessage.textContent = 'This image could not be opened. Try another photo.';
    };
    image.src = String(reader.result || '');
  };
  reader.readAsDataURL(file);
}
cameraPhotoInput.addEventListener('change', handlePhotoSelection);
galleryPhotoInput.addEventListener('change', handlePhotoSelection);


function stopCamera() {
  if (activeCameraStream) {
    activeCameraStream.getTracks().forEach(track => track.stop());
    activeCameraStream = null;
  }
  if (cameraVideo) cameraVideo.srcObject = null;
  if (capturePhotoBtn) capturePhotoBtn.disabled = true;
}
function closeCamera() {
  stopCamera();
  cameraModal.hidden = true;
}
async function startCamera() {
  cameraModal.hidden = false;
  cameraStatus.textContent = 'Starting camera…';
  capturePhotoBtn.disabled = true;
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    cameraStatus.textContent = 'Live camera is unavailable in this browser/editor. Use the device camera picker below.';
    return;
  }
  if (!window.isSecureContext && location.hostname !== 'localhost' && location.hostname !== '127.0.0.1') {
    cameraStatus.textContent = 'Live camera requires HTTPS or localhost. Use the device camera picker, or open this site over HTTPS.';
    return;
  }
  try {
    activeCameraStream = await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } }
    });
    cameraVideo.srcObject = activeCameraStream;
    await cameraVideo.play();
    cameraStatus.textContent = 'Camera ready. Position the person and tap Capture photo.';
    capturePhotoBtn.disabled = false;
  } catch (error) {
    let message = 'Camera could not open. Check browser camera permissions or use the device camera picker.';
    if (error && (error.name === 'NotAllowedError' || error.name === 'SecurityError')) message = 'Camera permission was blocked. Allow camera access in browser settings, then try again.';
    else if (error && error.name === 'NotFoundError') message = 'No camera was found. Choose an existing photo from the gallery.';
    else if (error && error.name === 'NotReadableError') message = 'The camera may be in use by another app. Close that app and try again.';
    cameraStatus.textContent = message;
  }
}
openCameraBtn.addEventListener('click', startCamera);
capturePhotoBtn.addEventListener('click', () => {
  if (!activeCameraStream || !cameraVideo.videoWidth) {
    cameraStatus.textContent = 'Camera is not ready. Wait a moment or use the device camera picker.';
    return;
  }
  const scale = Math.min(1, 900 / Math.max(cameraVideo.videoWidth, cameraVideo.videoHeight));
  cameraCanvas.width = Math.max(1, Math.round(cameraVideo.videoWidth * scale));
  cameraCanvas.height = Math.max(1, Math.round(cameraVideo.videoHeight * scale));
  const context = cameraCanvas.getContext('2d');
  if (!context) {
    cameraStatus.textContent = 'Could not capture this photo. Please use the device camera picker.';
    return;
  }
  context.drawImage(cameraVideo, 0, 0, cameraCanvas.width, cameraCanvas.height);
  selectedPhoto = cameraCanvas.toDataURL('image/jpeg', 0.82);
  photoPreview.innerHTML = `<img src="${selectedPhoto}" alt="Captured profile photo">`;
  photoName.textContent = 'Camera photo · Ready';
  formMessage.textContent = '';
  closeCamera();
});
fallbackCameraBtn.addEventListener('click', () => {
  closeCamera();
  cameraPhotoInput.click();
});
cameraModal.addEventListener('click', event => {
  if (event.target.closest('[data-camera-close]')) closeCamera();
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !cameraModal.hidden) closeCamera();
});
window.addEventListener('pagehide', stopCamera);

form.addEventListener('submit', event => {
  event.preventDefault();
  const name = document.querySelector('#fullName').value.trim();
  const age = Number(document.querySelector('#age').value);
  if (!name || !Number.isFinite(age) || age < 1 || age > 120) {
    formMessage.textContent = 'Enter a valid name and age.';
    return;
  }
  const record = {
    id: document.querySelector('#recordId').value.trim() || `REG-${Date.now().toString().slice(-8)}`,
    type: recordType.value,
    name,
    age,
    gender: document.querySelector('#gender').value,
    phone: document.querySelector('#phone').value.trim(),
    email: document.querySelector('#email').value.trim(),
    institution: document.querySelector('#institution').value.trim(),
    classLevel: document.querySelector('#classLevel').value.trim(),
    membership: document.querySelector('#membership').value.trim(),
    notes: document.querySelector('#notes').value.trim(),
    photo: selectedPhoto,
    createdAt: new Date().toISOString()
  };
  if (records.some(item => String(item.id).toLowerCase() === record.id.toLowerCase())) {
    formMessage.textContent = 'That registration ID already exists. Enter a unique ID.';
    return;
  }
  records.unshift(record);
  if (!saveRecords()) {
    records.shift();
    formMessage.textContent = 'Browser storage is full. Try a smaller profile photo.';
    return;
  }
  form.reset();
  selectedPhoto = '';
  photoPreview.innerHTML = '<i class="fa-solid fa-user"></i>';
  photoName.textContent = 'JPG, PNG or WEBP · Max 5 MB';
  updateTypeFields();
  formMessage.textContent = 'Registration saved successfully.';
  renderRecords();
});

form.addEventListener('reset', () => {
  setTimeout(() => {
    selectedPhoto = '';
    cameraPhotoInput.value = '';
    galleryPhotoInput.value = '';
    photoPreview.innerHTML = '<i class="fa-solid fa-user"></i>';
    photoName.textContent = 'JPG, PNG or WEBP · Max 5 MB';
    updateTypeFields();
  }, 0);
});

function getRecordDetails(record) {
  return [
    ['Registration ID', record.id], ['Record type', record.type], ['Full name', record.name],
    ['Age', record.age], ['Gender', record.gender], ['Phone number', record.phone],
    ['Email address', record.email], ['School / Institution', record.institution],
    ['Class / Level', record.classLevel], ['Membership category', record.membership],
    ['Address / Notes', record.notes],
    ['Date registered', record.createdAt ? new Date(record.createdAt).toLocaleString() : '']
  ].filter(([, value]) => value !== undefined && value !== null && String(value).trim() !== '');
}

function renderRecords() {
  const query = searchInput.value.trim().toLowerCase();
  const type = filterType.value;
  const visible = records.filter(record => {
    const matchesType = type === 'All' || record.type === type;
    const searchable = [record.name, record.id, record.institution, record.classLevel, record.membership, record.phone].join(' ').toLowerCase();
    return matchesType && searchable.includes(query);
  });
  document.querySelector('#recordCount').textContent = `${records.length} ${records.length === 1 ? 'record' : 'records'}`;
  if (!visible.length) {
    recordsList.innerHTML = `<div class="empty-state"><i class="fa-solid fa-address-card"></i><strong>${records.length ? 'No matching records' : 'No registrations yet'}</strong><span>${records.length ? 'Try another search or filter.' : 'New student and member records will appear here.'}</span></div>`;
    return;
  }
  recordsList.innerHTML = visible.map(record => `
    <article class="person-record clickable-record" role="button" tabindex="0" data-open-record="${escapeHTML(record.id)}" aria-label="View ${escapeHTML(record.name)} registration">
      <div class="person-photo">${record.photo ? `<img src="${record.photo}" alt="${escapeHTML(record.name)}">` : '<i class="fa-solid fa-user"></i>'}</div>
      <div class="person-details">
        <div class="person-title"><strong>${escapeHTML(record.name)}</strong><span class="type-chip ${record.type.toLowerCase()}">${escapeHTML(record.type)}</span></div>
        <span>${escapeHTML(record.id)} · Age ${escapeHTML(record.age)}</span>
        <span>${escapeHTML(record.type === 'Student' ? [record.institution, record.classLevel].filter(Boolean).join(' • ') : record.membership)}</span>
        <span>${escapeHTML(record.phone || record.email || 'No contact added')}</span>
        <small class="click-hint">Click to view details and download PDF</small>
      </div>
      <button class="delete-record" type="button" data-delete="${escapeHTML(record.id)}" aria-label="Delete ${escapeHTML(record.name)}"><i class="fa-solid fa-trash"></i></button>
    </article>`).join('');
}

function downloadRecordPDF(record) {
  if (!window.jspdf || !window.jspdf.jsPDF) {
    // Offline fallback: open a print-ready registration page so the browser
    // can save it as a PDF even when the external PDF library is unavailable.
    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      alert('Please allow pop-ups for this website, then click Download PDF again.');
      return;
    }
    const rows = getRecordDetails(record).map(([label, value]) =>
      `<tr><th>${escapeHTML(label)}</th><td>${escapeHTML(value)}</td></tr>`
    ).join('');
    printWindow.document.open();
    printWindow.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>Registration - ${escapeHTML(record.name)}</title><style>
      body{font-family:Arial,sans-serif;color:#1d2b45;margin:32px}
      header{background:#0753df;color:white;padding:22px;border-radius:12px}
      h1{font-size:22px;margin:0 0 7px}p{margin:0;font-size:12px}
      .photo{width:105px;height:105px;object-fit:cover;border-radius:50%;margin:22px 0 8px}
      table{width:100%;border-collapse:collapse;margin-top:14px}
      th,td{text-align:left;padding:11px 9px;border-bottom:1px solid #e2e7f0;vertical-align:top;font-size:12px}
      th{width:34%;color:#62718b}
      @media print{body{margin:16mm}header{print-color-adjust:exact;-webkit-print-color-adjust:exact}}
    </style></head><body><header><h1>Registration Record</h1><p>Student and Member Portal · ${escapeHTML(record.type)} profile</p></header>
    ${record.photo ? `<img class="photo" src="${record.photo}" alt="Profile photograph">` : ''}
    <table>${rows}</table><script>window.onload=function(){setTimeout(function(){window.print()},350)};<\/script></body></html>`);
    printWindow.document.close();
    return;
  }
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  doc.setFillColor(7, 83, 223);
  doc.rect(0, 0, pageWidth, 36, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text('REGISTRATION RECORD', 15, 17);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text('Student and Member Portal', 15, 26);
  let y = 48;
  if (record.photo) {
    try {
      doc.addImage(record.photo, 'JPEG', pageWidth - 48, 42, 30, 30, undefined, 'FAST');
    } catch (_) {}
  }
  doc.setTextColor(25, 39, 65);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.text(String(record.name || 'Registered person'), 15, y);
  y += 14;
  getRecordDetails(record).forEach(([label, value]) => {
    const wrapped = doc.splitTextToSize(String(value), 115);
    const rowHeight = Math.max(9, wrapped.length * 5 + 3);
    if (y + rowHeight > 275) { doc.addPage(); y = 20; }
    doc.setDrawColor(225, 231, 242);
    doc.line(15, y + rowHeight - 2, pageWidth - 15, y + rowHeight - 2);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(83, 99, 126);
    doc.text(String(label), 15, y + 4);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(30, 42, 65);
    doc.text(wrapped, 72, y + 4);
    y += rowHeight;
  });
  doc.setFontSize(8);
  doc.setTextColor(120, 132, 154);
  doc.text('Generated from the Registration Portal', 15, 288);
  const safeName = String(record.name || 'registration').replace(/[^a-z0-9-_]+/gi, '_');
  const safeId = String(record.id || 'record').replace(/[^a-z0-9-_]+/gi, '_');
  doc.save(`${safeName}_${safeId}.pdf`);
}

function openRecordDetails(record) {
  let modal = document.querySelector('#recordModal');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'recordModal';
    modal.className = 'record-modal';
    modal.innerHTML = `
      <section class="record-modal-panel" role="dialog" aria-modal="true" aria-labelledby="recordModalTitle">
        <button type="button" class="modal-close" aria-label="Close details"><i class="fa-solid fa-xmark"></i></button>
        <div id="recordModalContent"></div>
        <div class="modal-actions">
          <button type="button" class="primary-button" id="downloadRecordPdf"><i class="fa-solid fa-file-pdf"></i> Download PDF</button>
          <button type="button" class="secondary-button" id="closeRecordModal">Close</button>
        </div>
      </section>`;
    document.body.appendChild(modal);
    modal.addEventListener('click', event => {
      if (event.target === modal || event.target.closest('.modal-close') || event.target.closest('#closeRecordModal')) {
        modal.classList.remove('visible');
      }
    });
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape') modal.classList.remove('visible');
    });
  }
  const content = modal.querySelector('#recordModalContent');
  content.innerHTML = `
    <div class="modal-person-head">
      <div class="person-photo modal-person-photo">${record.photo ? `<img src="${record.photo}" alt="${escapeHTML(record.name)}">` : '<i class="fa-solid fa-user"></i>'}</div>
      <div><span class="step-label">REGISTRATION DETAILS</span><h2 id="recordModalTitle">${escapeHTML(record.name)}</h2><span class="type-chip ${record.type.toLowerCase()}">${escapeHTML(record.type)}</span></div>
    </div>
    <div class="detail-list">${getRecordDetails(record).map(([label, value]) => `<div class="detail-line"><span>${escapeHTML(label)}</span><strong>${escapeHTML(value)}</strong></div>`).join('')}</div>`;
  modal.querySelector('#downloadRecordPdf').onclick = () => downloadRecordPDF(record);
  modal.classList.add('visible');
}

recordsList.addEventListener('click', event => {
  const deleteButton = event.target.closest('[data-delete]');
  if (deleteButton) {
    event.stopPropagation();
    const id = deleteButton.dataset.delete;
    const record = records.find(item => item.id === id);
    if (!record || !confirm(`Delete the registration for ${record.name}?`)) return;
    records = records.filter(item => item.id !== id);
    saveRecords();
    renderRecords();
    return;
  }
  const card = event.target.closest('[data-open-record]');
  if (!card) return;
  const record = records.find(item => item.id === card.dataset.openRecord);
  if (record) openRecordDetails(record);
});

recordsList.addEventListener('keydown', event => {
  if (event.key !== 'Enter' && event.key !== ' ') return;
  const card = event.target.closest('[data-open-record]');
  if (!card) return;
  event.preventDefault();
  const record = records.find(item => item.id === card.dataset.openRecord);
  if (record) openRecordDetails(record);
});

searchInput.addEventListener('input', renderRecords);
filterType.addEventListener('change', renderRecords);
renderRecords();
