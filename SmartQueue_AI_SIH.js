/* ===== SMARTQUEUE AI — APP.JS ===== */

// ===== STATE =====
const state = {
  currentUser: null,
  loginAttempts: 0,
  isLocked: false,
  selectedHospital: null,
  selectedDoctor: null,
  selectedDate: null,
  selectedTime: null,
  selectedDept: null,
  bookingStep: 1,
  otpSent: false,
  otpCode: '123456', // Demo OTP
  notifications: [],
  appointments: [],
  countdownTimer: 30,
  queueUpdateInterval: null,
  notifInterval: null,
  notifTimers: {},
  aiPrediction: null,
};

// ===== DEMO DATA =====
const HOSPITALS = [
  { id: 'apollo', name: 'Apollo Hospital', location: 'New Delhi', beds: 450, rating: 4.8, wait: '~18 min', patients: 1247 },
  { id: 'max', name: 'Max Healthcare', location: 'Gurugram', beds: 320, rating: 4.7, wait: '~24 min', patients: 893 },
  { id: 'fortis', name: 'Fortis Hospital', location: 'Mumbai', beds: 280, rating: 4.6, wait: '~31 min', patients: 1124 },
  { id: 'aiims', name: 'AIIMS Delhi', location: 'New Delhi', beds: 1500, rating: 4.9, wait: '~45 min', patients: 3210 },
  { id: 'medanta', name: 'Medanta Medicity', location: 'Gurugram', beds: 1250, rating: 4.8, wait: '~22 min', patients: 1567 },
  { id: 'pgimer', name: 'PGI Chandigarh', location: 'Chandigarh', beds: 1800, rating: 4.7, wait: '~52 min', patients: 2890 },
];

const DOCTORS = [
  { id: 'd1', name: 'Dr. Priya Sharma',  spec: 'General Physician', exp: '12 yrs', available: true,  absent: false, absentReason: '', next: '10:30 AM', avgConsultMin: 7  },
  { id: 'd2', name: 'Dr. Ravi Kumar',    spec: 'Cardiologist',      exp: '18 yrs', available: true,  absent: false, absentReason: '', next: '11:00 AM', avgConsultMin: 10 },
  { id: 'd3', name: 'Dr. Anjali Singh',  spec: 'Neurologist',       exp: '9 yrs',  available: false, absent: true,  absentReason: 'Medical emergency leave', next: '2:00 PM',  avgConsultMin: 12 },
  { id: 'd4', name: 'Dr. Mukesh Patel',  spec: 'Orthopedist',       exp: '15 yrs', available: true,  absent: false, absentReason: '', next: '10:00 AM', avgConsultMin: 9  },
  { id: 'd5', name: 'Dr. Sunita Rao',    spec: 'Pediatrician',      exp: '11 yrs', available: true,  absent: false, absentReason: '', next: '09:30 AM', avgConsultMin: 6  },
  { id: 'd6', name: 'Dr. Arjun Mehra',   spec: 'Dermatologist',     exp: '8 yrs',  available: false, absent: true,  absentReason: 'Personal emergency', next: '3:00 PM',  avgConsultMin: 8  },
];

// ===== ABSENT DOCTORS — live-editable store =====
// Populated from DOCTORS on init, updated by admin toggle
const ABSENT_DOCTORS = DOCTORS.filter(d => d.absent).map(d => ({
  id: d.id, name: d.name, spec: d.spec, reason: d.absentReason, since: new Date().toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'})
}));

const TIME_SLOTS = ['09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '14:00', '14:30', '15:00', '15:30', '16:00', '16:30'];
const UNAVAILABLE_SLOTS = ['09:30', '10:30', '14:30'];

const DEMO_APPOINTMENTS = [
  { id: 1, doctor: 'Dr. Priya Sharma', hospital: 'Apollo Hospital', dept: 'General Medicine', date: 'Jun 2, 2025', time: '10:30 AM', token: 'A047', status: 'upcoming', wait: 24 },
  { id: 2, doctor: 'Dr. Ravi Kumar', hospital: 'Max Healthcare', dept: 'Cardiology', date: 'May 15, 2025', time: '11:00 AM', token: 'B023', status: 'completed', wait: 18 },
  { id: 3, doctor: 'Dr. Mukesh Patel', hospital: 'Fortis Hospital', dept: 'Orthopedics', date: 'May 8, 2025', time: '9:00 AM', token: 'C011', status: 'completed', wait: 31 },
];

const DEMO_NOTIFICATIONS = [
  { icon: '🔔', title: 'Appointment Reminder', text: 'Dr. Priya Sharma appointment in 20 minutes — Token A047', time: '10:10 AM' },
  { icon: '✅', title: 'Booking Confirmed', text: 'Your token A047 at Apollo Hospital has been confirmed.', time: 'Yesterday' },
  { icon: '⚡', title: 'Queue Update', text: 'You moved up — 3 patients ahead now. Est. wait: 18 min.', time: 'Yesterday' },
  { icon: '🏥', title: 'System Notice', text: 'Apollo Hospital is operating with slight delays today. +8 min.', time: 'May 24' },
];

const QUEUE_DATA = [
  { doctor: 'Dr. Priya Sharma', dept: 'General Medicine', current: 'A041', queue: 8, wait: 32 },
  { doctor: 'Dr. Ravi Kumar', dept: 'Cardiology', current: 'B019', queue: 4, wait: 16 },
  { doctor: 'Dr. Anjali Singh', dept: 'Neurology', current: 'C007', queue: 12, wait: 48 },
  { doctor: 'Dr. Mukesh Patel', dept: 'Orthopedics', current: 'D034', queue: 6, wait: 24 },
  { doctor: 'Dr. Sunita Rao', dept: 'Pediatrics', current: 'E012', queue: 3, wait: 12 },
  { doctor: 'Dr. Arjun Mehra', dept: 'Dermatology', current: 'F028', queue: 9, wait: 36 },
];

const CHAT_RESPONSES = {
  'book': 'To book an appointment, click the "Book Token" button in the top navigation. You can select your hospital, department, doctor, and preferred time slot.',
  'wait': 'Our AI analyzes real-time queue data, doctor consultation times, and emergency cases to predict your wait time with 98% accuracy.',
  'cancel': 'You can cancel an appointment from your Patient Dashboard. Open the side panel using your profile icon and go to "Appointments".',
  'notification': 'SmartQueue AI sends browser notifications, email alerts, and SMS simulations 20 minutes before your appointment.',
  'ocr': 'Our OCR system uses AI to scan your uploaded identity documents, extract text, and verify your ID number automatically.',
  'security': 'We use JWT authentication, encrypted password storage, Firebase security rules, and AI fraud detection to keep your data safe.',
  'default': "I can help you with booking appointments, queue status, wait time predictions, and account management. What would you like to know?",
};

// ===== INIT =====
window.addEventListener('DOMContentLoaded', () => {
  initParticles();
  initLoader();
  initStatCounters();
  renderHospitalGrid();
  renderHospitalSelector();
  renderDoctorsGrid();
  renderTimeSlotsGrid();
  renderQueueBoard();
  startQueueUpdates();
  checkStoredLogin();

  // Set min date for booking
  const today = new Date().toISOString().split('T')[0];
  const dateInput = document.getElementById('book-date');
  if (dateInput) { dateInput.min = today; dateInput.value = today; }
});

function initLoader() {
  setTimeout(() => {
    document.getElementById('loader').classList.add('fade-out');
  }, 2200);
}

function checkStoredLogin() {
  const stored = localStorage.getItem('sq_user');
  if (stored) {
    state.currentUser = JSON.parse(stored);
    // Restore saved appointments
    try {
      const savedAppts = localStorage.getItem('sq_appointments');
      if (savedAppts) {
        const parsed = JSON.parse(savedAppts);
        parsed.forEach(a => {
          if (!DEMO_APPOINTMENTS.find(d => d.id === a.id)) DEMO_APPOINTMENTS.unshift(a);
        });
      }
    } catch(e) {}
    showPage('dashboard');
    updateNavUser();
  }
}

// ===== PARTICLES =====
function initParticles() {
  const canvas = document.getElementById('particles-canvas');
  const ctx = canvas.getContext('2d');
  let w, h, particles = [];

  function resize() { w = canvas.width = window.innerWidth; h = canvas.height = window.innerHeight; }
  resize();
  window.addEventListener('resize', resize);

  function createParticle() {
    return { x: Math.random() * w, y: Math.random() * h, vx: (Math.random()-0.5)*0.3, vy: (Math.random()-0.5)*0.3, r: Math.random()*2+0.5, alpha: Math.random()*0.4+0.1 };
  }

  for (let i = 0; i < 80; i++) particles.push(createParticle());

  function draw() {
    ctx.clearRect(0, 0, w, h);
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    particles.forEach(p => {
      p.x += p.vx; p.y += p.vy;
      if (p.x < 0) p.x = w; if (p.x > w) p.x = 0;
      if (p.y < 0) p.y = h; if (p.y > h) p.y = 0;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI*2);
      ctx.fillStyle = isDark ? `rgba(96,165,250,${p.alpha})` : `rgba(59,130,246,${p.alpha})`;
      ctx.fill();
    });
    // Draw connections
    for (let i = 0; i < particles.length; i++) {
      for (let j = i+1; j < particles.length; j++) {
        const dx = particles[i].x - particles[j].x;
        const dy = particles[i].y - particles[j].y;
        const dist = Math.sqrt(dx*dx + dy*dy);
        if (dist < 120) {
          ctx.beginPath();
          ctx.moveTo(particles[i].x, particles[i].y);
          ctx.lineTo(particles[j].x, particles[j].y);
          const alpha = (1 - dist/120) * 0.08;
          ctx.strokeStyle = isDark ? `rgba(96,165,250,${alpha})` : `rgba(59,130,246,${alpha})`;
          ctx.lineWidth = 0.5;
          ctx.stroke();
        }
      }
    }
    requestAnimationFrame(draw);
  }
  draw();
}

// ===== THEME =====
function toggleTheme() {
  const html = document.documentElement;
  const current = html.getAttribute('data-theme');
  const next = current === 'dark' ? 'light' : 'dark';
  html.setAttribute('data-theme', next);
  document.getElementById('theme-icon-sun').classList.toggle('hidden', next === 'dark');
  document.getElementById('theme-icon-moon').classList.toggle('hidden', next === 'light');
  localStorage.setItem('sq_theme', next);
}

// ===== PAGE NAVIGATION =====
function showPage(page) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.getElementById(`page-${page}`).classList.add('active');
  if (page === 'dashboard') {
    updateNavUser();
    initStatCounters();
  }
}

// ===== LOGIN =====
function handleLogin() {
  if (state.isLocked) return;
  const id = document.getElementById('login-identifier').value.trim();
  const pass = document.getElementById('login-password').value;

  if (!id || !pass) { showLoginError('Please fill in all fields.'); return; }

  // Show loader
  const btn = document.querySelector('#page-login .btn-primary');
  btn.querySelector('.btn-text').classList.add('hidden');
  btn.querySelector('.btn-loader').classList.remove('hidden');

  setTimeout(() => {
    btn.querySelector('.btn-text').classList.remove('hidden');
    btn.querySelector('.btn-loader').classList.add('hidden');

    // Demo login: accept any credentials
    if (pass.length >= 6) {
      const user = { name: id.includes('@') ? id.split('@')[0] : id, email: id, role: id.includes('admin') ? 'admin' : 'patient' };
      state.currentUser = user;
      localStorage.setItem('sq_user', JSON.stringify(user));
      showPage('dashboard');
      showToast('success', '✅ Welcome back!', `Signed in as ${user.name}`);
    } else {
      state.loginAttempts++;
      if (state.loginAttempts >= 3) triggerLockout();
      else showLoginError(`Invalid credentials. ${3 - state.loginAttempts} attempts remaining.`);
    }
  }, 1200);
}

function demoLogin() {
  document.getElementById('login-identifier').value = 'demo@smartqueue.ai';
  document.getElementById('login-password').value = 'demo123';
  handleLogin();
}

function showLoginError(msg) {
  const el = document.getElementById('login-error');
  el.textContent = msg;
  el.classList.remove('hidden');
  el.style.animation = 'none';
  setTimeout(() => { el.style.animation = 'fadeIn 0.3s ease'; });
  setTimeout(() => el.classList.add('hidden'), 4000);
}

function triggerLockout() {
  state.isLocked = true;
  const lockout = document.getElementById('login-lockout');
  const timerEl = document.getElementById('lockout-timer');
  lockout.classList.remove('hidden');
  let t = 30;
  const iv = setInterval(() => {
    timerEl.textContent = --t;
    if (t <= 0) { clearInterval(iv); state.isLocked = false; state.loginAttempts = 0; lockout.classList.add('hidden'); }
  }, 1000);
}

function logout() {
  state.currentUser = null;
  localStorage.removeItem('sq_user');
  showPage('login');
  showToast('success', 'Logged out', 'See you next time!');
}

// ===== SIGNUP =====
let signupStep = 1;

function goToStep(n) {
  if (n > signupStep) {
    if (signupStep === 1 && !validateStep1()) return;
    if (signupStep === 2 && !validateStep2()) return;
  }
  document.getElementById(`signup-step-${signupStep}`).classList.add('hidden');
  document.getElementById(`step-${signupStep}-tab`).classList.remove('active');
  signupStep = n;
  document.getElementById(`signup-step-${n}`).classList.remove('hidden');
  document.getElementById(`step-${n}-tab`).classList.add('active');
}

function _baseValidateStep1() {
  const name = document.getElementById('signup-name').value.trim();
  const email = document.getElementById('signup-email').value.trim();
  const phone = document.getElementById('signup-phone').value.trim();
  if (!name) { showToast('error', 'Missing field', 'Please enter your full name.'); return false; }
  if (!email || !email.includes('@')) { showToast('error', 'Invalid email', 'Please enter a valid email address.'); return false; }
  if (!phone || phone.length < 10) { showToast('error', 'Invalid phone', 'Please enter a valid phone number.'); return false; }
  return true;
}

function _baseValidateStep2() {
  const pass = document.getElementById('signup-pass').value;
  const confirm = document.getElementById('signup-confirm-pass').value;
  const recaptcha = document.getElementById('recaptcha-check').checked;
  if (pass.length < 8) { showToast('error', 'Weak password', 'Password must be at least 8 characters.'); return false; }
  if (pass !== confirm) { showToast('error', 'Password mismatch', 'Passwords do not match.'); return false; }
  if (!recaptcha) { showToast('error', 'Security check', 'Please complete the reCAPTCHA.'); return false; }
  return true;
}

function sendOTP() {
  const phone = document.getElementById('signup-phone').value.trim();
  if (!phone || phone.length < 10) { showToast('error', 'Invalid phone', 'Enter a valid phone number first.'); return; }
  state.otpSent = true;
  document.getElementById('otp-group').classList.remove('hidden');
  document.getElementById('otp-status').textContent = `OTP sent to +91 ${phone}`;
  showToast('success', 'OTP Sent!', `Demo OTP: ${state.otpCode} (for testing)`);
}

function otpInput(el, idx) {
  if (el.value.length === 1) {
    const next = el.parentElement.children[idx + 1];
    if (next) next.focus();
    // Check OTP
    const boxes = document.querySelectorAll('.otp-box');
    const entered = Array.from(boxes).map(b => b.value).join('');
    if (entered.length === 6) {
      if (entered === state.otpCode) {
        document.getElementById('otp-status').textContent = '✅ Phone verified!';
        document.getElementById('otp-status').style.color = 'var(--success)';
      } else {
        document.getElementById('otp-status').textContent = '❌ Invalid OTP';
        document.getElementById('otp-status').style.color = 'var(--error)';
      }
    }
  } else if (el.value.length === 0) {
    const prev = el.parentElement.children[idx - 1];
    if (prev) prev.focus();
  }
}

function checkStrength(val) {
  const bar = document.getElementById('strength-bar');
  const label = document.getElementById('strength-label');
  let score = 0;
  if (val.length >= 8) score++;
  if (val.length >= 12) score++;
  if (/[A-Z]/.test(val)) score++;
  if (/[0-9]/.test(val)) score++;
  if (/[^A-Za-z0-9]/.test(val)) score++;

  const levels = [
    { width: '0%', color: 'transparent', text: '' },
    { width: '20%', color: 'var(--error)', text: '⚠️ Very Weak' },
    { width: '40%', color: '#f97316', text: '😐 Weak' },
    { width: '60%', color: 'var(--warning)', text: '🙂 Fair' },
    { width: '80%', color: '#22c55e', text: '✅ Strong' },
    { width: '100%', color: 'var(--success)', text: '🔒 Very Strong' },
  ];
  const level = levels[Math.min(score, 5)];
  bar.style.width = level.width;
  bar.style.background = level.color;
  label.textContent = level.text;
  label.style.color = level.color;
}

function handleDrop(event) {
  event.preventDefault();
  document.getElementById('upload-zone').classList.remove('drag-over');
  const file = event.dataTransfer.files[0];
  if (file) processDocFile(file);
}

function handleDocUpload(event) {
  const file = event.target.files[0];
  if (file) processDocFile(file);
}

function processDocFile(file) {
  const zone = document.getElementById('upload-zone');
  const progress = document.getElementById('ocr-progress');
  const statusEl = document.getElementById('ocr-status');
  const resultEl = document.getElementById('verification-result');
  const preview = document.getElementById('doc-preview');

  zone.classList.add('hidden');
  progress.classList.remove('hidden');
  resultEl.classList.add('hidden');

  // Preview image
  if (file.type.startsWith('image/')) {
    const reader = new FileReader();
    reader.onload = (e) => { preview.src = e.target.result; };
    reader.readAsDataURL(file);
  } else {
    preview.src = 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" width="200" height="120"><rect width="200" height="120" fill="%23e8eeff"/><text x="100" y="65" text-anchor="middle" fill="%233B82F6" font-size="14">PDF Document</text></svg>';
  }

  // Simulate OCR steps
  const steps = [
    { text: '🔍 Scanning document with AI OCR...', delay: 0 },
    { text: '📄 Extracting text from document...', delay: 1000 },
    { text: '🔐 Verifying document authenticity...', delay: 2000 },
    { text: '🤖 Running AI fraud detection...', delay: 3000 },
  ];

  steps.forEach(({ text, delay }) => {
    setTimeout(() => { if (statusEl) statusEl.textContent = text; }, delay);
  });

  setTimeout(() => {
    progress.classList.add('hidden');
    resultEl.classList.remove('hidden');
    const docNum = document.getElementById('doc-number').value.trim();
    const idType = document.getElementById('id-type').value;

    if (docNum && idType) {
      resultEl.innerHTML = '✅ <strong>Verified Successfully!</strong> Document is authentic and ID number matches.';
      resultEl.className = 'success';
    } else {
      resultEl.innerHTML = '⚠️ <strong>Missing Info:</strong> Please select ID type and enter document number first.';
      resultEl.className = 'error';
    }
    zone.classList.remove('hidden');
  }, 4500);
}

function _baseCreateAccount() {
  const name = document.getElementById('signup-name').value.trim();
  const email = document.getElementById('signup-email').value.trim();
  if (!name || !email) { showToast('error', 'Missing fields', 'Please complete all steps.'); return; }

  const btn = document.getElementById('create-account-btn');
  btn.textContent = '⏳ Creating account...';
  btn.disabled = true;

  setTimeout(() => {
    const user = { name, email, role: 'patient' };
    state.currentUser = user;
    localStorage.setItem('sq_user', JSON.stringify(user));
    showPage('dashboard');
    updateNavUser();
    showToast('success', '🎉 Account Created!', `Welcome to SmartQueue AI, ${name}!`);
    btn.textContent = 'Create Account 🚀';
    btn.disabled = false;
  }, 2000);
}

// ===== FORGOT PASSWORD =====
function showForgotPassword() {
  showToast('success', 'Reset link sent!', 'Check your email for password reset instructions. (Demo mode)');
}

// ===== NAV USER =====
function updateNavUser() {
  if (!state.currentUser) return;
  const name = state.currentUser.name;
  document.getElementById('nav-username').textContent = name.split(' ')[0] || 'User';
  document.getElementById('nav-avatar').textContent = (name[0] || 'U').toUpperCase();
}

function toggleMobileMenu() {
  document.getElementById('nav-links').classList.toggle('open');
}

// ===== LIVE CARD UPDATE =====
function updateLiveCard() {
  const tokens = ['A041','B019','C007','D034','E012','F028'];
  const current = tokens[Math.floor(Math.random() * tokens.length)];
  const prefix = current[0];
  const num = parseInt(current.slice(1));
  const yours = prefix + String(num + 6).padStart(3,'0');
  const ahead = Math.floor(Math.random() * 10) + 3;
  const wait = ahead * (Math.floor(Math.random() * 4) + 3);

  animateValue('current-token', current);
  animateValue('your-token', yours);
  animateValue('patients-ahead', ahead);
  animateValue('wait-time', `~${wait} min`);
}

function animateValue(id, val) {
  const el = document.getElementById(id);
  if (!el) return;
  el.style.transform = 'scale(1.1)';
  el.style.opacity = '0.5';
  setTimeout(() => {
    el.textContent = val;
    el.style.transform = 'scale(1)';
    el.style.opacity = '1';
  }, 200);
}

function startQueueUpdates() {
  let cd = 30;
  state.queueUpdateInterval = setInterval(() => {
    cd--;
    const el = document.getElementById('update-countdown');
    if (el) el.textContent = cd;
    if (cd <= 0) { cd = 30; updateLiveCard(); renderQueueBoard(); }
  }, 1000);
}

// ===== QUEUE BOARD =====
function renderQueueBoard() {
  const board = document.getElementById('queue-board');
  if (!board) return;
  board.innerHTML = QUEUE_DATA.map((q, i) => {
    const randomized = { ...q, queue: Math.max(1, q.queue + Math.floor(Math.random()*3)-1), wait: Math.max(4, q.wait + Math.floor(Math.random()*8)-4) };
    return `
    <div class="queue-item" style="animation-delay:${i*0.08}s">
      <div class="qi-header">
        <div>
          <div class="qi-doctor">${randomized.doctor}</div>
          <div class="qi-dept">${randomized.dept}</div>
        </div>
        <div class="qi-token">${randomized.current}</div>
      </div>
      <div class="qi-stats">
        <div class="qi-stat-item"><strong>${randomized.queue}</strong>in queue</div>
        <div class="qi-stat-item"><strong>${randomized.wait} min</strong>avg wait</div>
      </div>
      <div class="qi-wait">⏱️ Est. Wait: ~${randomized.wait} minutes</div>
    </div>`;
  }).join('');
}

// ===== HOSPITALS =====
function renderHospitalGrid() {
  const grid = document.getElementById('hospital-grid');
  if (!grid) return;
  grid.innerHTML = HOSPITALS.map(h => `
    <div class="hospital-card" onclick="openBookingWithHospital('${h.id}')">
      <div class="hospital-name">🏥 ${h.name}</div>
      <div class="hospital-location">📍 ${h.location}</div>
      <div class="hospital-stats">
        <div class="h-stat"><strong>${h.beds}+</strong>Beds</div>
        <div class="h-stat"><strong>★ ${h.rating}</strong>Rating</div>
        <div class="h-stat"><strong>${h.wait}</strong>Wait</div>
      </div>
    </div>
  `).join('');
}

// ===== BOOKING =====
function openBooking() {
  // Reset booking wizard to step 1 every time (prevents stale step crashes)
  state.bookingStep = 1;
  // Hide all step contents, show only step 1
  [1,2,3,4].forEach(s => {
    const el = document.getElementById('bstep-content-' + s);
    const tab = document.getElementById('bstep-' + s);
    if (el)  el.classList.toggle('hidden', s !== 1);
    if (tab) tab.classList.toggle('active', s === 1);
  });
  // Clear any lingering wait-time animation timer
  if (window._waitTimer) { clearInterval(window._waitTimer); window._waitTimer = null; }
  document.getElementById('booking-modal').classList.remove('hidden');
  renderHospitalSelector();
  renderDoctorsGrid();
  renderTimeSlotsGrid();
}
function openBookingWithHospital(id) {
  state.selectedHospital = id;
  openBooking();
}
function closeBooking() { document.getElementById('booking-modal').classList.add('hidden'); }
function closeModal(e) { if (e.target.classList.contains('modal-overlay')) { closeBooking(); } }

function renderHospitalSelector() {
  const sel = document.getElementById('hospital-selector');
  if (!sel) return;
  sel.innerHTML = HOSPITALS.slice(0,4).map(h => `
    <div class="hosp-opt ${state.selectedHospital === h.id ? 'selected':''}" onclick="selectHospital('${h.id}', this)">${h.name}</div>
  `).join('');
}

function selectHospital(id, el) {
  state.selectedHospital = id;
  document.querySelectorAll('.hosp-opt').forEach(o => o.classList.remove('selected'));
  el.classList.add('selected');
}

function renderDoctorsGrid() {
  const grid = document.getElementById('doctors-grid');
  if (!grid) return;
  // Auto-select first non-absent doctor
  const firstAvail = DOCTORS.findIndex(d => !d.absent);
  grid.innerHTML = DOCTORS.map((d, i) => {
    const initials = d.name.split(' ').slice(1).map(w => w[0]).join('').slice(0,2);
    const isAbsent = d.absent;
    const statusLabel = isAbsent
      ? `<span class="doctor-avail absent-badge">🔴 Absent</span>`
      : d.available
        ? `<span class="doctor-avail">🟢 Available</span>`
        : `<span class="doctor-avail busy-badge">🟡 Busy</span>`;
    const absentNote = isAbsent
      ? `<div class="absent-reason">⚠️ ${d.absentReason || 'Unavailable today'}</div>`
      : `<div class="consult-time-badge">⏱ Avg consult: <strong>${d.avgConsultMin} min</strong></div>`;
    return `
    <div class="doctor-card ${(!isAbsent && i === firstAvail) ? 'selected' : ''} ${isAbsent ? 'doctor-absent' : ''}"
         onclick="${isAbsent ? `showToast('error','Doctor Absent','${d.name} is unavailable today. Reason: ${d.absentReason || 'Emergency leave'}')` : `selectDoctor(${i}, this)`}">
      <div class="doctor-avatar" style="${isAbsent ? 'opacity:0.45;filter:grayscale(1)' : ''}">${initials}</div>
      <div class="doctor-info">
        <h4 style="${isAbsent ? 'color:var(--text-muted)' : ''}">${d.name}</h4>
        <p>${d.spec} · ${d.exp} experience</p>
        ${absentNote}
      </div>
      ${statusLabel}
    </div>`;
  }).join('');
  if (firstAvail !== -1) state.selectedDoctor = DOCTORS[firstAvail];
}

function selectDoctor(i, el) {
  state.selectedDoctor = DOCTORS[i];
  document.querySelectorAll('.doctor-card').forEach(c => c.classList.remove('selected'));
  el.classList.add('selected');
}

function renderTimeSlotsGrid() {
  const container = document.getElementById('time-slots');
  if (!container) return;
  container.innerHTML = TIME_SLOTS.map(slot => `
    <div class="time-slot ${UNAVAILABLE_SLOTS.includes(slot)?'unavailable':''} ${slot==='10:00'?'selected':''}"
      onclick="${UNAVAILABLE_SLOTS.includes(slot) ? 'return false' : `selectTime('${slot}', this)`}"
    >${slot}</div>
  `).join('');
  state.selectedTime = '10:00';
}

function selectTime(time, el) {
  state.selectedTime = time;
  document.querySelectorAll('.time-slot').forEach(s => s.classList.remove('selected'));
  el.classList.add('selected');
}

function _baseGoBookingStep(n) {
  // Null-guarded — never crashes on missing DOM elements
  const prevContent = document.getElementById('bstep-content-' + state.bookingStep);
  const prevTab     = document.getElementById('bstep-' + state.bookingStep);
  if (prevContent) prevContent.classList.add('hidden');
  if (prevTab)     prevTab.classList.remove('active');
  state.bookingStep = n;
  const nextContent = document.getElementById('bstep-content-' + n);
  const nextTab     = document.getElementById('bstep-' + n);
  if (nextContent) nextContent.classList.remove('hidden');
  if (nextTab)     nextTab.classList.add('active');
  if (n === 4) buildBookingSummary();
}

function buildBookingSummary() {
  const hospital = HOSPITALS.find(h => h.id === state.selectedHospital) || HOSPITALS[0];
  const doctor = state.selectedDoctor || DOCTORS[0];
  const date = document.getElementById('book-date').value || new Date().toISOString().split('T')[0];
  const dept = document.getElementById('book-dept').value || 'General Medicine';
  const time = state.selectedTime || '10:00';

  state.selectedDate = date; state.selectedDept = dept;

  document.getElementById('summary-details').innerHTML = `
    <div class="summary-row"><span>Hospital</span><span>🏥 ${hospital.name}</span></div>
    <div class="summary-row"><span>Department</span><span>${dept}</span></div>
    <div class="summary-row"><span>Doctor</span><span>${doctor.name}</span></div>
    <div class="summary-row"><span>Date</span><span>${date}</span></div>
    <div class="summary-row"><span>Time Slot</span><span>${time}</span></div>
  `;

  // ===== AI WAIT TIME PREDICTION ENGINE =====
  const avgConsult   = doctor.avgConsultMin || 8;
  const patientsAhead = Math.floor(Math.random() * 8) + 2;
  const delayPct      = Math.floor(Math.random() * 25) + 5;
  const emergencyRisk = Math.random() < 0.2 ? 'Medium' : 'Low';
  const emergencyBuff = emergencyRisk === 'Medium' ? Math.floor(Math.random()*8)+3 : 0;
  const baseWait      = patientsAhead * avgConsult;
  const delayBuff     = Math.round(baseWait * delayPct / 100);
  const totalWait     = baseWait + delayBuff + emergencyBuff;

  // Predicted consultation start time
  const [slotH, slotM] = time.split(':').map(Number);
  const consultDate = new Date();
  consultDate.setHours(slotH, slotM + totalWait, 0, 0);
  const consultTime = consultDate.toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'});

  state.aiPrediction = { patientsAhead, avgConsult, delayPct, emergencyRisk, emergencyBuff, totalWait, consultTime };

  // Animate the number
  let displayNum = 0;
  const target = totalWait;
  const el = document.getElementById('predicted-wait');
  if (window._waitTimer) clearInterval(window._waitTimer);
  window._waitTimer = setInterval(() => {
    displayNum = Math.min(displayNum + 2, target);
    if (el) el.textContent = displayNum;
    if (displayNum >= target) clearInterval(window._waitTimer);
  }, 30);

  // Show consult time
  const consultEl = document.getElementById('consult-start-time');
  if (consultEl) consultEl.textContent = consultTime;

  const delayBarPct = Math.min(delayPct, 100);
  const emergPct    = emergencyRisk === 'Medium' ? 40 : 8;
  const queuePct    = Math.min((patientsAhead / 10) * 100, 100);

  const factors = [
    { label: 'Patients ahead of you', val: `${patientsAhead}`,        pct: queuePct  },
    { label: 'Avg consultation time', val: `${avgConsult} min`,       pct: 50        },
    { label: 'Doctor delay probability', val: `${delayPct}%`,         pct: delayBarPct },
    { label: 'Emergency interruptions', val: emergencyRisk,           pct: emergPct  },
    { label: 'Buffer time added',      val: `+${delayBuff + emergencyBuff} min`, pct: 20 },
  ];

  document.getElementById('prediction-factors').innerHTML = factors.map(f => `
    <div class="pred-factor">
      <span class="pred-label">${f.label}</span>
      <div class="pred-bar"><div class="pred-bar-fill" style="width:${f.pct}%"></div></div>
      <span class="pred-val">${f.val}</span>
    </div>
  `).join('');
}

function confirmBooking() {
  const hospital   = HOSPITALS.find(h => h.id === state.selectedHospital) || HOSPITALS[0];
  const doctor     = state.selectedDoctor || DOCTORS[0];
  const token      = generateToken();
  const prediction = state.aiPrediction || { totalWait: 20, consultTime: '--:--', patientsAhead: 3, avgConsult: 7, delayPct: 10, emergencyRisk: 'Low' };

  closeBooking();
  state.bookingStep = 1;
  // Reset step UI so next openBooking() starts fresh
  [1,2,3,4].forEach(s => {
    const el  = document.getElementById('bstep-content-' + s);
    const tab = document.getElementById('bstep-' + s);
    if (el)  el.classList.toggle('hidden', s !== 1);
    if (tab) tab.classList.toggle('active', s === 1);
  });

  // Show token modal
  document.getElementById('token-modal').classList.remove('hidden');
  document.getElementById('your-token-display').textContent = token;
  document.getElementById('token-details').innerHTML = `
    <div class="token-detail-row"><span>Hospital</span><span>${hospital.name}</span></div>
    <div class="token-detail-row"><span>Doctor</span><span>${doctor.name}</span></div>
    <div class="token-detail-row"><span>Date</span><span>${state.selectedDate}</span></div>
    <div class="token-detail-row"><span>Slot</span><span>${state.selectedTime}</span></div>
    <div class="token-detail-row ai-row"><span>🤖 Est. consult time</span><span style="color:var(--primary);font-weight:700">${prediction.consultTime}</span></div>
    <div class="token-detail-row ai-row"><span>⏱ Total wait</span><span style="color:var(--secondary);font-weight:700">~${prediction.totalWait} min</span></div>
  `;

  // QR Code
  document.getElementById('qr-code').innerHTML = generateQRDisplay(token);

  // Save appointment with AI fields
  const appt = {
    id: Date.now(),
    doctor:      doctor.name,
    doctorId:    doctor.id,
    hospital:    hospital.name,
    dept:        state.selectedDept,
    date:        state.selectedDate,
    time:        state.selectedTime,
    token,
    status:      'upcoming',
    wait:        prediction.totalWait,
    consultTime: prediction.consultTime,
    patientsAhead: prediction.patientsAhead,
    avgConsult:  prediction.avgConsult,
    delayPct:    prediction.delayPct,
    emergencyRisk: prediction.emergencyRisk,
  };
  state.appointments.unshift(appt);
  DEMO_APPOINTMENTS.unshift(appt);
  persistAppointments();

  scheduleNotification(appt);
  showToast('success', '🎉 Token Booked!', `Token ${token} at ${hospital.name} · Est. consult: ${prediction.consultTime}`);
}

function persistAppointments() {
  try { localStorage.setItem('sq_appointments', JSON.stringify(DEMO_APPOINTMENTS)); } catch(e) {}
}

function generateToken() {
  const prefix = ['A','B','C','D','E'][Math.floor(Math.random()*5)];
  const num = String(Math.floor(Math.random()*100)+1).padStart(3,'0');
  return prefix + num;
}

function generateQRDisplay(token) {
  // Simple SVG QR-style visual
  const cells = [];
  for (let i = 0; i < 8; i++) {
    for (let j = 0; j < 8; j++) {
      if (Math.random() > 0.4) cells.push(`<rect x="${j*14+4}" y="${i*14+4}" width="12" height="12" fill="#0f172a" rx="1"/>`);
    }
  }
  return `<svg width="120" height="120" viewBox="0 0 120 120">${cells.join('')}<text x="60" y="115" text-anchor="middle" fill="#64748b" font-size="9">${token}</text></svg>`;
}

function closeTokenModal() {
  document.getElementById('token-modal').classList.add('hidden');
  showPanel('patient');
}

// ===== NOTIFICATIONS =====

/**
 * Requests browser notification permission once.
 * Called eagerly on first booking so the permission dialog appears in context.
 */
function requestNotifPermission(cb) {
  if (!('Notification' in window)) { if (cb) cb(false); return; }
  if (Notification.permission === 'granted') { if (cb) cb(true); return; }
  if (Notification.permission === 'denied')  { if (cb) cb(false); return; }
  Notification.requestPermission().then(p => { if (cb) cb(p === 'granted'); });
}

/**
 * Fire a browser push notification (if permitted) AND an in-app toast.
 */
function firePushNotif(title, body, tag) {
  showToast('warning', title, body);
  if (Notification && Notification.permission === 'granted') {
    try {
      new Notification(title, { body, tag: tag || 'sq-notif', icon: 'data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%2264%22 height=%2264%22><circle cx=%2232%22 cy=%2232%22 r=%2230%22 fill=%22%233B82F6%22/><text x=%2232%22 y=%2240%22 text-anchor=%22middle%22 font-size=%2228%22>🏥</text></svg>' });
    } catch(e) {}
  }
}

/**
 * Schedules the 15–20 min reminder for an appointment.
 * For demo: fires after 8 seconds so user sees it immediately.
 * In production replace DEMO_DELAY_MS with real ms calculation:
 *   const realMs = consultMs - Date.now() - 17 * 60 * 1000;
 */
const DEMO_DELAY_MS = 8000; // 8 s demo delay (simulates "17 min before consult")

function scheduleNotification(appt) {
  // Add to notification center
  const notif = {
    icon: '🔔',
    title: 'Appointment Booked',
    text: `${appt.doctor} at ${appt.hospital} — Token ${appt.token}. Consult ~${appt.consultTime}, wait ~${appt.wait} min`,
    time: 'Just now'
  };
  DEMO_NOTIFICATIONS.unshift(notif);

  // Clear any old timer for this appointment
  if (state.notifTimers[appt.id]) {
    clearTimeout(state.notifTimers[appt.id]);
  }

  // Request permission first, then schedule
  requestNotifPermission((granted) => {
    if (!granted) {
      showToast('info', '🔔 Notifications', 'Allow browser notifications to receive your appointment reminder.');
    }
    // 17-min reminder (demo = 8 s)
    state.notifTimers[appt.id] = setTimeout(() => {
      // Don't fire if already cancelled
      const live = DEMO_APPOINTMENTS.find(a => a.id === appt.id);
      if (!live || live.status === 'cancelled') return;

      firePushNotif(
        '⏰ Appointment in ~17 Minutes!',
        `Token ${appt.token} · ${appt.doctor} · ${appt.hospital} · Consult at ${appt.consultTime}`,
        `sq-reminder-${appt.token}`
      );
      // Update notification center
      DEMO_NOTIFICATIONS.unshift({
        icon: '⏰',
        title: 'Reminder — 17 min to go',
        text: `Token ${appt.token} · Consult at ${appt.consultTime}`,
        time: new Date().toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'})
      });

      // Second ping at 5 min (demo = another 5 s)
      state.notifTimers[appt.id + '_5m'] = setTimeout(() => {
        const liveCheck = DEMO_APPOINTMENTS.find(a => a.id === appt.id);
        if (!liveCheck || liveCheck.status === 'cancelled') return;
        firePushNotif(
          '🚨 Your Turn is Near!',
          `Token ${appt.token} · Please proceed to ${appt.hospital} reception.`,
          `sq-urgent-${appt.token}`
        );
      }, 5000);

    }, DEMO_DELAY_MS);
  });
}

// ===== PANELS =====
function showPanel(type) {
  const panelId = `panel-${type}`;
  document.getElementById(panelId).classList.remove('hidden');
  if (type === 'patient') renderPatientPanel();
  if (type === 'admin') renderAdminPanel();
}

function closePanel() {
  document.querySelectorAll('.side-panel').forEach(p => p.classList.add('hidden'));
}

function switchPanelTab(tab) {
  document.querySelectorAll('.panel-tab').forEach(t => t.classList.remove('active'));
  document.querySelectorAll('.panel-tab-content').forEach(c => c.classList.add('hidden'));
  event.target.classList.add('active');
  document.getElementById(`panel-tab-${tab}`).classList.remove('hidden');
}

function renderPatientPanel() {
  const user = state.currentUser;
  if (!user) return;

  // ---- Appointments with Cancel button + AI consult time ----
  document.getElementById('my-appointments').innerHTML = DEMO_APPOINTMENTS.length
    ? DEMO_APPOINTMENTS.map(a => {
        const isCancellable = a.status === 'upcoming';
        const consultRow = a.consultTime
          ? `<div class="appt-consult-row">🤖 AI consult time: <strong>${a.consultTime}</strong> &nbsp;·&nbsp; ⏱ Wait: <strong>~${a.wait} min</strong></div>`
          : '';
        const cancelBtn = isCancellable
          ? `<button class="btn-cancel-token" onclick="cancelToken(${a.id})">✕ Cancel Token</button>`
          : '';
        return `
        <div class="appt-card ${a.status === 'cancelled' ? 'appt-cancelled' : ''}" id="appt-${a.id}">
          <div class="appt-header">
            <div class="appt-doctor">${a.doctor}</div>
            <div class="appt-token">${a.token}</div>
          </div>
          <div class="appt-info">
            <span>🏥 ${a.hospital}</span>
            <span>📅 ${a.date}</span>
            <span>⏰ ${a.time}</span>
          </div>
          ${consultRow}
          <div class="appt-footer-row">
            <div class="appt-status status-${a.status}">${a.status.charAt(0).toUpperCase()+a.status.slice(1)}</div>
            ${cancelBtn}
          </div>
        </div>`;
      }).join('')
    : '<p style="color:var(--text-muted);text-align:center;padding:24px">No appointments yet. <button class="link-btn bold" onclick="closePanel();openBooking()">Book one now →</button></p>';

  // ---- Live queue for first upcoming ----
  const upcoming = DEMO_APPOINTMENTS.find(a => a.status === 'upcoming');
  document.getElementById('my-live-queue').innerHTML = upcoming ? `
    <div class="queue-item">
      <div class="qi-header">
        <div>
          <div class="qi-doctor">${upcoming.doctor}</div>
          <div class="qi-dept">${upcoming.dept || 'General'}</div>
        </div>
        <div class="qi-token">${upcoming.token}</div>
      </div>
      <div class="qi-stats">
        <div class="qi-stat-item"><strong>${upcoming.patientsAhead || 6}</strong>ahead of you</div>
        <div class="qi-stat-item"><strong>~${upcoming.wait} min</strong>estimated</div>
      </div>
      <div class="qi-wait">⏱️ AI Predicted Consult Time: <strong>${upcoming.consultTime || '--:--'}</strong></div>
      <div class="live-progress-wrap">
        <div class="live-progress-bar">
          <div class="live-progress-fill" id="live-prog-fill" style="width:${Math.max(5,100 - (upcoming.patientsAhead||6)*8)}%"></div>
        </div>
        <span class="live-prog-label">${Math.max(5,100-(upcoming.patientsAhead||6)*8)}% through queue</span>
      </div>
    </div>
    <div class="live-queue-actions">
      <button class="btn-secondary btn-sm" onclick="refreshLiveQueue()">🔄 Refresh</button>
      <button class="btn-cancel-token" onclick="cancelToken(${upcoming.id})">✕ Cancel This Token</button>
    </div>
  ` : '<p style="color:var(--text-muted);padding:20px;text-align:center">No active token in queue.</p>';

  // ---- Notifications ----
  document.getElementById('notifications-list').innerHTML = DEMO_NOTIFICATIONS.map(n => `
    <div class="notif-item">
      <div class="notif-icon">${n.icon}</div>
      <div class="notif-text">
        <strong>${n.title}</strong>
        <p>${n.text}</p>
        <div class="notif-time">${n.time}</div>
      </div>
    </div>
  `).join('');

  // ---- Profile ----
  document.getElementById('profile-view').innerHTML = `
    <div class="profile-header-card">
      <div class="profile-avatar-lg">${(user.name[0]||'U').toUpperCase()}</div>
      <div class="profile-info">
        <h3>${user.name}</h3>
        <p>${user.email}</p>
        <div class="verified-badge">✅ Identity Verified</div>
      </div>
    </div>
    <div class="form-group"><label>Full Name</label><input type="text" class="form-input" id="prof-name" value="${user.name}" style="padding-left:14px"></div>
    <div class="form-group"><label>Email</label><input type="email" class="form-input" id="prof-email" value="${user.email}" style="padding-left:14px"></div>
    <button class="btn-primary" onclick="saveProfile()">Save Changes</button>
  `;
}

function saveProfile() {
  const name  = document.getElementById('prof-name')?.value.trim();
  const email = document.getElementById('prof-email')?.value.trim();
  if (name && email && state.currentUser) {
    state.currentUser.name  = name;
    state.currentUser.email = email;
    localStorage.setItem('sq_user', JSON.stringify(state.currentUser));
    updateNavUser();
    showToast('success', 'Profile Updated', 'Your profile has been saved.');
  }
}

// ===== CANCEL TOKEN =====
function cancelToken(apptId) {
  const appt = DEMO_APPOINTMENTS.find(a => a.id === apptId);
  if (!appt) return;
  if (appt.status !== 'upcoming') { showToast('info','Cannot Cancel', 'This appointment is already ' + appt.status + '.'); return; }

  // Confirm dialog
  const confirmed = window.confirm(`Cancel token ${appt.token} with ${appt.doctor} at ${appt.hospital}?\n\nThis action cannot be undone.`);
  if (!confirmed) return;

  appt.status = 'cancelled';
  persistAppointments();

  // Clear scheduled notification timers
  if (state.notifTimers[apptId])        { clearTimeout(state.notifTimers[apptId]);        delete state.notifTimers[apptId]; }
  if (state.notifTimers[apptId+'_5m'])  { clearTimeout(state.notifTimers[apptId+'_5m']);  delete state.notifTimers[apptId+'_5m']; }

  DEMO_NOTIFICATIONS.unshift({
    icon: '❌',
    title: 'Token Cancelled',
    text: `Token ${appt.token} with ${appt.doctor} has been cancelled.`,
    time: new Date().toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'})
  });

  showToast('success', '✅ Token Cancelled', `Token ${appt.token} has been successfully cancelled.`);
  renderPatientPanel();
}

// ===== REFRESH LIVE QUEUE =====
function refreshLiveQueue() {
  const upcoming = DEMO_APPOINTMENTS.find(a => a.status === 'upcoming');
  if (!upcoming) return;
  // Simulate one patient served
  if (upcoming.patientsAhead > 0) {
    upcoming.patientsAhead = Math.max(0, (upcoming.patientsAhead || 1) - 1);
    upcoming.wait          = Math.max(4, upcoming.wait - (upcoming.avgConsult || 7));
  }
  showToast('info', '🔄 Queue Updated', `${upcoming.patientsAhead} patients ahead · ~${upcoming.wait} min remaining`);
  renderPatientPanel();
  switchPanelTab('queue');
}

function renderAdminPanel() {
  // Queue table
  document.getElementById('admin-queue-table').innerHTML = QUEUE_DATA.map(q => {
    const doctorObj = DOCTORS.find(d => d.name === q.doctor);
    const isAbsent  = doctorObj && doctorObj.absent;
    return `
    <div class="admin-queue-row ${isAbsent ? 'row-absent' : ''}">
      <span style="flex:2;font-weight:600">${q.doctor}${isAbsent ? ' <span class="absent-tag">ABSENT</span>' : ''}</span>
      <span style="flex:1;color:var(--text-muted)">${q.dept}</span>
      <span style="font-family:var(--font-mono);color:var(--primary)">${isAbsent ? '—' : q.current}</span>
      <span style="color:var(--text-muted)">${isAbsent ? '0 (paused)' : q.queue + ' in queue'}</span>
      <span style="color:var(--secondary);font-weight:600">${isAbsent ? 'N/A' : '~' + q.wait + ' min'}</span>
      <button style="padding:4px 12px;background:var(--gradient);color:white;border:none;border-radius:8px;font-size:12px;cursor:pointer" ${isAbsent ? 'disabled style="opacity:0.4"' : ''}>Next</button>
    </div>`;
  }).join('');

  // Doctors with absent toggle
  document.getElementById('admin-doctors').innerHTML = DOCTORS.map(d => {
    const initials = d.name.split(' ').slice(1).map(w=>w[0]).join('').slice(0,2);
    return `
    <div class="admin-dr-item ${d.absent ? 'admin-dr-absent' : ''}">
      <div class="doctor-avatar" style="width:36px;height:36px;font-size:13px;${d.absent?'opacity:0.45;filter:grayscale(1)':''}">${initials}</div>
      <div style="flex:1">
        <div style="font-weight:600;font-size:14px;${d.absent?'color:var(--text-muted)':''}">${d.name}</div>
        <div style="font-size:12px;color:var(--text-muted)">${d.spec}</div>
        ${d.absent ? `<div style="font-size:11px;color:var(--error);margin-top:2px">⚠️ ${d.absentReason||'Emergency leave'}</div>` : ''}
      </div>
      <button class="absent-toggle-btn ${d.absent ? 'mark-present' : 'mark-absent'}"
              onclick="toggleDoctorAbsent('${d.id}')">
        ${d.absent ? '✅ Mark Present' : '🔴 Mark Absent'}
      </button>
    </div>`;
  }).join('');

  renderAbsentList();
  // Update absent count badge
  const absentBadge = document.getElementById('absent-count-badge');
  if (absentBadge) absentBadge.textContent = DOCTORS.filter(d => d.absent).length;

  // Dynamic alerts
  const absentDoctors = DOCTORS.filter(d => d.absent);
  const baseAlerts = [
    { text: 'ℹ️ Cardiology dept queue above average (18 patients)', type: 'info' },
    { text: '🚨 Emergency case admitted — Orthopedics queue paused', type: 'warn' },
  ];
  const absentAlerts = absentDoctors.map(d => ({
    text: `🔴 ${d.name} is marked absent · Reason: ${d.absentReason || 'Emergency'}`,
    type: 'error'
  }));
  document.getElementById('admin-alerts-list').innerHTML = [...absentAlerts, ...baseAlerts]
    .map(a => `<div class="admin-alert-item" style="${a.type==='error'?'border-color:rgba(239,68,68,0.3);background:rgba(239,68,68,0.06)':''}">${a.text}</div>`)
    .join('');
}

// ===== DOCTOR ABSENT MANAGEMENT =====
function renderAbsentList() {
  const container = document.getElementById('admin-absent-list');
  if (!container) return;
  const absentDocs = DOCTORS.filter(d => d.absent);
  container.innerHTML = absentDocs.length
    ? absentDocs.map(d => `
      <div class="absent-list-item">
        <div>
          <div style="font-weight:700;font-size:14px;color:var(--error)">${d.name}</div>
          <div style="font-size:12px;color:var(--text-muted)">${d.spec} · Since ${new Date().toLocaleDateString()}</div>
          <div style="font-size:12px;color:var(--error);margin-top:2px">Reason: ${d.absentReason || 'Emergency leave'}</div>
        </div>
        <button class="absent-toggle-btn mark-present" onclick="toggleDoctorAbsent('${d.id}')">✅ Mark Present</button>
      </div>`).join('')
    : '<p style="color:var(--success);font-size:14px;padding:8px">✅ All doctors are present today.</p>';
}

function toggleDoctorAbsent(doctorId) {
  const doc = DOCTORS.find(d => d.id === doctorId);
  if (!doc) return;

  if (!doc.absent) {
    // Mark absent — prompt for reason
    const reason = window.prompt(`Mark ${doc.name} as absent.
Enter reason (e.g. Emergency leave, Personal):`, 'Emergency leave');
    if (reason === null) return; // user cancelled
    doc.absent       = true;
    doc.available    = false;
    doc.absentReason = reason.trim() || 'Emergency leave';

    // Add to ABSENT_DOCTORS
    ABSENT_DOCTORS.push({ id: doc.id, name: doc.name, spec: doc.spec, reason: doc.absentReason, since: new Date().toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'}) });

    // Notify affected patients
    const affected = DEMO_APPOINTMENTS.filter(a => a.doctorId === doctorId && a.status === 'upcoming');
    affected.forEach(a => {
      firePushNotif(
        '⚠️ Doctor Unavailable',
        `${doc.name} is absent today. Your appointment (Token ${a.token}) has been flagged. Please contact the hospital.`,
        `sq-absent-${a.token}`
      );
      DEMO_NOTIFICATIONS.unshift({
        icon: '⚠️',
        title: 'Doctor Absent',
        text: `${doc.name} is absent. Token ${a.token} may be rescheduled.`,
        time: new Date().toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'})
      });
    });

    showToast('warning', `${doc.name} Marked Absent`, `Reason: ${doc.absentReason}${affected.length ? ` · ${affected.length} patient(s) notified` : ''}`);
  } else {
    // Mark present
    doc.absent       = false;
    doc.available    = true;
    doc.absentReason = '';
    const idx = ABSENT_DOCTORS.findIndex(d => d.id === doctorId);
    if (idx !== -1) ABSENT_DOCTORS.splice(idx, 1);
    showToast('success', `${doc.name} is Back`, 'Doctor marked as present and available.');
  }

  renderAdminPanel();
  renderDoctorsGrid(); // update booking doctor list too
}

function addDoctorPrompt() {
  const name   = window.prompt('Enter doctor full name (e.g. Dr. Neha Gupta):');
  if (!name || !name.trim()) return;
  const spec   = window.prompt('Specialization (e.g. Ophthalmologist):') || 'General Physician';
  const exp    = window.prompt('Experience (e.g. 8 yrs):') || '5 yrs';
  const avgMin = parseInt(window.prompt('Avg consultation time in minutes (e.g. 8):') || '8', 10);
  const newDoc = {
    id: 'd' + (DOCTORS.length + 1),
    name: name.trim(), spec, exp,
    available: true, absent: false, absentReason: '',
    next: '10:00 AM', avgConsultMin: isNaN(avgMin) ? 8 : avgMin
  };
  DOCTORS.push(newDoc);
  showToast('success', 'Doctor Added', `${newDoc.name} (${spec}) has been added to the system.`);
  renderAdminPanel();
  renderDoctorsGrid();
}

function removeDoctorPrompt(doctorId) {
  const doc = DOCTORS.find(d => d.id === doctorId);
  if (!doc) return;
  if (!window.confirm(`Remove ${doc.name} from the system?`)) return;
  const idx = DOCTORS.findIndex(d => d.id === doctorId);
  if (idx !== -1) DOCTORS.splice(idx, 1);
  showToast('success', 'Doctor Removed', `${doc.name} has been removed.`);
  renderAdminPanel();
  renderDoctorsGrid();
}

// ===== STATS COUNTER =====
function initStatCounters() {
  document.querySelectorAll('.stat-number, .stat-num').forEach(el => {
    const target = parseFloat(el.getAttribute('data-target'));
    if (!target) return;
    let current = 0;
    const duration = 2000;
    const step = target / (duration / 16);
    const iv = setInterval(() => {
      current = Math.min(current + step, target);
      if (target >= 1000000) el.textContent = (current/1000000).toFixed(1);
      else if (target >= 1000) el.textContent = Math.round(current).toLocaleString();
      else if (Number.isInteger(target)) el.textContent = Math.round(current);
      else el.textContent = current.toFixed(1);
      if (current >= target) clearInterval(iv);
    }, 16);
  });
}

// ===== TOAST =====
function showToast(type, title, message) {
  const icons = { success: '✅', error: '❌', warning: '⚠️', info: 'ℹ️' };
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `
    <span class="toast-icon">${icons[type]||'ℹ️'}</span>
    <div class="toast-body"><strong>${title}</strong><p>${message}</p></div>
    <button class="toast-close" onclick="this.parentElement.remove()">✕</button>
  `;
  document.getElementById('toast-container').appendChild(toast);
  setTimeout(() => { toast.style.opacity = '0'; toast.style.transform = 'translateX(120px)'; setTimeout(() => toast.remove(), 300); }, 4000);
}

// ===== CHATBOT =====
function toggleChatbot() {
  document.getElementById('chatbot-window').classList.toggle('hidden');
}

function sendChat() {
  const input = document.getElementById('chat-input');
  const msg = input.value.trim();
  if (!msg) return;

  const messages = document.getElementById('chat-messages');
  messages.innerHTML += `<div class="chat-msg user">${msg}</div>`;
  input.value = '';

  setTimeout(() => {
    const lower = msg.toLowerCase();
    let response = CHAT_RESPONSES['default'];
    for (const key of Object.keys(CHAT_RESPONSES)) {
      if (lower.includes(key)) { response = CHAT_RESPONSES[key]; break; }
    }
    messages.innerHTML += `<div class="chat-msg bot">${response}</div>`;
    messages.scrollTop = messages.scrollHeight;
  }, 600);
  messages.scrollTop = messages.scrollHeight;
}

// ===== UTILITIES =====
function togglePass(id, btn) {
  const input = document.getElementById(id);
  if (!input) return;
  const isPass = input.type === 'password';
  input.type = isPass ? 'text' : 'password';
  btn.style.color = isPass ? 'var(--primary)' : 'var(--text-muted)';
}

function scrollTo(selector) {
  const el = document.querySelector(selector);
  if (el) el.scrollIntoView({ behavior: 'smooth' });
}

// Smooth scroll for nav links
document.addEventListener('click', (e) => {
  const link = e.target.closest('.nav-link');
  if (link) {
    const href = link.getAttribute('href');
    if (href?.startsWith('#')) {
      e.preventDefault();
      document.querySelector(href)?.scrollIntoView({ behavior: 'smooth' });
      document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));
      link.classList.add('active');
    }
  }
});

// Intersection observer for stats
const observer = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.querySelectorAll('.stat-number').forEach(el => {
        const target = parseFloat(el.getAttribute('data-target'));
        if (!target || el.dataset.animated) return;
        el.dataset.animated = true;
        let current = 0;
        const step = target / 120;
        const iv = setInterval(() => {
          current = Math.min(current + step, target);
          if (target >= 1000000) el.textContent = Math.round(current/1000).toLocaleString()+'K+';
          else el.textContent = Math.round(current);
          if (current >= target) clearInterval(iv);
        }, 16);
      });
    }
  });
}, { threshold: 0.3 });

document.querySelectorAll('.stats-section').forEach(el => observer.observe(el));

// Apply stored theme
const storedTheme = localStorage.getItem('sq_theme');
if (storedTheme) {
  document.documentElement.setAttribute('data-theme', storedTheme);
  if (storedTheme === 'dark') {
    document.getElementById('theme-icon-sun')?.classList.add('hidden');
    document.getElementById('theme-icon-moon')?.classList.remove('hidden');
  }
}

console.log('%c🏥 SmartQueue AI', 'color:#3B82F6;font-size:24px;font-weight:900');
console.log('%cAI-powered hospital queue management system', 'color:#06B6D4;font-size:14px');
console.log('%cDemo Login: any email + 6+ char password', 'color:#64748b;font-size:12px');

/* ================================================================
   SIH 2024 — BACKEND VALIDATION ENGINE
   All validation is centralised here. No invalid data passes through.
   ================================================================ */

// ===== REGISTERED USER STORE (duplicate detection) =====
const REGISTERED_USERS = JSON.parse(localStorage.getItem('sq_registered_users') || '[]');

function saveRegisteredUsers() {
  localStorage.setItem('sq_registered_users', JSON.stringify(REGISTERED_USERS));
}

/* ---- Validation helpers ---- */
const Validate = {

  email(val) {
    return /^[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}$/.test(val.trim());
  },

  phone(val) {
    const clean = val.replace(/\D/g, '');
    return clean.length >= 10 && clean.length <= 13;
  },

  age(val) {
    const n = parseInt(val, 10);
    return !isNaN(n) && n >= 1 && n <= 120;
  },

  weight(val) {
    const n = parseFloat(val);
    return !isNaN(n) && n >= 1 && n <= 300;
  },

  bloodPressure(val) {
    const n = parseInt(val, 10);
    return !isNaN(n) && n >= 60 && n <= 250;
  },

  bloodSugar(val) {
    if (!val || val === '') return true; // optional
    const n = parseInt(val, 10);
    return !isNaN(n) && n >= 40 && n <= 600;
  },

  name(val) {
    return val.trim().length >= 2 && /^[a-zA-Z\s.'-]+$/.test(val.trim());
  },

  password(val) {
    return val.length >= 8;
  },

  isDuplicateEmail(email) {
    return REGISTERED_USERS.some(u => u.email.toLowerCase() === email.toLowerCase().trim());
  },

  isDuplicatePhone(phone) {
    const clean = phone.replace(/\D/g, '');
    return REGISTERED_USERS.some(u => u.phone.replace(/\D/g, '') === clean);
  },

  isSlotConflict(doctorName, date, time) {
    return DEMO_APPOINTMENTS.some(a =>
      a.status === 'upcoming' &&
      a.doctor === doctorName &&
      a.date === date &&
      a.time === time
    );
  }
};

/* ---- Show / clear field errors ---- */
function showFieldError(inputId, errorId, show, msg) {
  const input = document.getElementById(inputId);
  const err   = document.getElementById(errorId);
  if (!input || !err) return;
  if (show) {
    input.classList.add('input-error');
    input.classList.remove('input-ok');
    err.textContent = msg || err.textContent;
    err.classList.remove('hidden');
  } else {
    input.classList.remove('input-error');
    input.classList.add('input-ok');
    err.classList.add('hidden');
  }
}

/* ---- Signup Step-1 validation (ENHANCED — calls _baseValidateStep1) ---- */
function validateStep1() {
  let ok = true;
  const name  = document.getElementById('signup-name').value.trim();
  const email = document.getElementById('signup-email').value.trim();
  const phone = document.getElementById('signup-phone').value.trim();

  if (!Validate.name(name)) {
    showToast('error', 'Invalid Name', 'Name must be at least 2 characters and contain only letters.');
    ok = false;
  }
  if (!Validate.email(email)) {
    showToast('error', 'Invalid Email', 'Please enter a valid email address (e.g. you@domain.com).');
    ok = false;
  } else if (Validate.isDuplicateEmail(email)) {
    showToast('error', 'Account Exists', 'An account with this email already exists. Please login instead.');
    ok = false;
  }
  if (!Validate.phone(phone)) {
    showToast('error', 'Invalid Phone', 'Enter a valid 10-digit phone number.');
    ok = false;
  } else if (Validate.isDuplicatePhone(phone)) {
    showToast('error', 'Phone Registered', 'This phone number is already linked to an account.');
    ok = false;
  }
  return ok;
}

/* ---- Signup Step-2 validation (ENHANCED) ---- */
function validateStep2() {
  const pass    = document.getElementById('signup-pass').value;
  const confirm = document.getElementById('signup-confirm-pass').value;
  const captcha = document.getElementById('recaptcha-check').checked;

  if (!Validate.password(pass)) {
    showToast('error', 'Weak Password', 'Password must be at least 8 characters long.'); return false;
  }
  if (pass !== confirm) {
    showToast('error', 'Password Mismatch', 'Passwords do not match. Please re-enter.'); return false;
  }
  if (!captcha) {
    showToast('error', 'Security Check', 'Please confirm the reCAPTCHA before continuing.'); return false;
  }
  return true;
}

/* ---- Account creation (ENHANCED — calls _baseCreateAccount) ---- */
function createAccount() {
  const name  = document.getElementById('signup-name').value.trim();
  const email = document.getElementById('signup-email').value.trim();
  const phone = document.getElementById('signup-phone').value.trim();

  if (!name || !email) {
    showToast('error', 'Missing Fields', 'Please complete all required steps before creating your account.');
    return;
  }

  const btn = document.getElementById('create-account-btn');
  btn.textContent = '⏳ Creating account...';
  btn.disabled = true;

  setTimeout(() => {
    const user = { name, email, phone, role: 'patient', createdAt: new Date().toISOString() };
    if (!Validate.isDuplicateEmail(email)) {
      REGISTERED_USERS.push(user);
      saveRegisteredUsers();
    }
    state.currentUser = user;
    localStorage.setItem('sq_user', JSON.stringify(user));
    showPage('dashboard');
    updateNavUser();
    showToast('success', '🎉 Account Created!', `Welcome to SmartQueue AI, ${name}!`);
    btn.textContent = 'Create Account 🚀';
    btn.disabled = false;
  }, 2000);
}

/* ---- Booking — slot conflict + date validation (calls _baseGoBookingStep) ---- */
function goBookingStep(n) {
  // Validate step 3 → 4 transition
  if (n === 4 && state.bookingStep === 3) {
    const doctor = state.selectedDoctor;
    const date   = document.getElementById('book-date').value;
    const time   = state.selectedTime;

    if (!date) { showToast('error', 'Missing Date', 'Please select an appointment date.'); return; }
    if (!time) { showToast('error', 'Missing Time Slot', 'Please tap a time slot before continuing.'); return; }

    const today  = new Date(); today.setHours(0,0,0,0);
    const picked = new Date(date);
    if (picked < today) {
      showToast('error', 'Invalid Date', 'You cannot book an appointment in the past.'); return;
    }
    if (doctor && Validate.isSlotConflict(doctor.name, date, time)) {
      showToast('error', '⚠️ Slot Already Taken',
        `${doctor.name} is already booked at ${time} on ${date}. Please choose a different time or doctor.`);
      return;
    }
  }
  // Safe: calls the renamed base function — NO recursion possible
  _baseGoBookingStep(n);
}

/* ================================================================
   SIH FEATURE 1 — POPULATION HEALTH ANALYTICS
   ================================================================ */

const CITY_DATA = [
  { city: 'Delhi',     patients: 3210, capacity: 2800, load: 'critical' },
  { city: 'Mumbai',    patients: 2940, capacity: 3200, load: 'high'     },
  { city: 'Bangalore', patients: 1820, capacity: 2100, load: 'medium'   },
  { city: 'Chennai',   patients: 1540, capacity: 1900, load: 'medium'   },
  { city: 'Kolkata',   patients: 2180, capacity: 2000, load: 'critical' },
  { city: 'Hyderabad', patients: 1260, capacity: 1800, load: 'low'      },
  { city: 'Pune',      patients:  980, capacity: 1400, load: 'low'      },
  { city: 'Jaipur',    patients: 1120, capacity: 1000, load: 'high'     },
  { city: 'Lucknow',   patients:  860, capacity: 1100, load: 'low'      },
  { city: 'Ahmedabad', patients: 1380, capacity: 1300, load: 'high'     },
  { city: 'Chandigarh',patients:  640, capacity:  900, load: 'low'      },
  { city: 'Kochi',     patients:  720, capacity:  950, load: 'low'      },
];

const CAPACITY_DATA = [
  { name: 'Apollo Hospital',    total: 450, occupied: 387 },
  { name: 'Max Healthcare',     total: 320, occupied: 274 },
  { name: 'Fortis Hospital',    total: 280, occupied: 241 },
  { name: 'AIIMS Delhi',        total: 1500,occupied: 1389 },
  { name: 'Medanta Medicity',   total: 1250,occupied: 890 },
  { name: 'PGI Chandigarh',     total: 1800,occupied: 1120 },
];

const DISEASE_TREND = {
  all:    { months:['Jan','Feb','Mar','Apr','May','Jun'], values:[420,510,380,620,580,710], color:'#3B82F6' },
  dengue: { months:['Jan','Feb','Mar','Apr','May','Jun'], values:[80, 60, 110, 240, 310, 280], color:'#F59E0B' },
  flu:    { months:['Jan','Feb','Mar','Apr','May','Jun'], values:[320,410,280,180,120,90],  color:'#06B6D4' },
  tb:     { months:['Jan','Feb','Mar','Apr','May','Jun'], values:[55, 60, 58, 63, 70, 67],  color:'#8B5CF6' },
  malaria:{ months:['Jan','Feb','Mar','Apr','May','Jun'], values:[30, 25, 80, 180, 220, 200],color:'#EF4444' },
};

const POPULATION_DATA = [
  { region: 'North India', demand: 78, capacity: 62 },
  { region: 'South India', demand: 54, capacity: 71 },
  { region: 'East India',  demand: 82, capacity: 48 },
  { region: 'West India',  demand: 66, capacity: 73 },
  { region: 'Central India',demand:71, capacity: 52 },
];

function renderHeatmap() {
  const grid = document.getElementById('heatmap-grid');
  if (!grid) return;
  const filter = document.getElementById('heatmap-filter')?.value || 'all';
  const loadClassMap = { low:'load-low', medium:'load-medium', high:'load-high', critical:'load-critical' };
  const loadLabel    = { low:'Normal', medium:'Moderate', high:'High', critical:'Critical' };
  grid.innerHTML = CITY_DATA.map(c => {
    const pct = Math.round((c.patients / c.capacity) * 100);
    return `<div class="heatmap-city ${loadClassMap[c.load]}" title="${c.city}: ${c.patients.toLocaleString()} patients">
      <div class="city-name">${c.city}</div>
      <div class="city-load">${pct}%</div>
      <div class="city-label">${loadLabel[c.load]}</div>
    </div>`;
  }).join('');
}

function renderCapacityChart() {
  const el = document.getElementById('capacity-chart');
  if (!el) return;
  const totalBeds     = CAPACITY_DATA.reduce((s,h) => s + h.total, 0);
  const totalOccupied = CAPACITY_DATA.reduce((s,h) => s + h.occupied, 0);
  const totalFree     = totalBeds - totalOccupied;

  // Animate KPI numbers
  animateCounter('cap-total',     totalBeds,     0);
  animateCounter('cap-occupied',  totalOccupied, 0);
  animateCounter('cap-available', totalFree,     0);

  el.innerHTML = CAPACITY_DATA.map(h => {
    const pct = Math.round((h.occupied / h.total) * 100);
    const cls = pct >= 90 ? 'critical' : pct >= 75 ? 'high' : 'normal';
    return `<div class="capacity-chart-item">
      <div class="cap-chart-label"><span>${h.name}</span><span>${h.occupied}/${h.total} (${pct}%)</span></div>
      <div class="cap-chart-bar-wrap"><div class="cap-chart-bar ${cls}" style="width:0%" data-target="${pct}"></div></div>
    </div>`;
  }).join('');

  // Animate bars after render
  setTimeout(() => {
    el.querySelectorAll('.cap-chart-bar').forEach(b => {
      b.style.width = b.dataset.target + '%';
    });
  }, 200);
}

function renderDiseaseTrend() {
  const el = document.getElementById('disease-trend-chart');
  if (!el) return;
  const filter = document.getElementById('disease-filter')?.value || 'all';
  const data = DISEASE_TREND[filter] || DISEASE_TREND.all;
  const max  = Math.max(...data.values);
  el.innerHTML = data.months.map((m,i) => {
    const pct = Math.round((data.values[i] / max) * 100);
    return `<div class="trend-row">
      <div class="trend-month">${m}</div>
      <div class="trend-bar-wrap">
        <div class="trend-bar" style="width:0%;background:${data.color}" data-target="${pct}">
          <span class="trend-bar-val">${data.values[i]}</span>
        </div>
      </div>
    </div>`;
  }).join('');
  setTimeout(() => {
    el.querySelectorAll('.trend-bar').forEach(b => { b.style.width = b.dataset.target + '%'; });
  }, 200);
}

function renderPopulationBars() {
  const el = document.getElementById('population-bars');
  if (!el) return;
  el.innerHTML = POPULATION_DATA.map(p => `
    <div class="pop-bar-row">
      <div class="pop-bar-header">
        <span>${p.region}</span>
        <small>Demand ${p.demand}% · Capacity ${p.capacity}%</small>
      </div>
      <div class="pop-bar-track" style="height:14px">
        <div class="pop-bar-demand" style="width:0%" data-target="${p.demand}"></div>
        <div class="pop-bar-capacity" style="width:0%" data-target="${p.capacity}"></div>
      </div>
    </div>`).join('');

  // Insight
  const overloaded = POPULATION_DATA.filter(p => p.demand > p.capacity);
  const insightEl  = document.getElementById('population-insight-text');
  if (insightEl) {
    insightEl.textContent = overloaded.length > 0
      ? `⚠️ ${overloaded.map(p=>p.region).join(', ')} ${overloaded.length===1?'is':'are'} facing demand exceeding capacity — infrastructure expansion is urgently recommended.`
      : '✅ All regions are currently operating within capacity. Proactive expansion recommended for sustained growth.';
  }

  setTimeout(() => {
    el.querySelectorAll('.pop-bar-demand, .pop-bar-capacity').forEach(b => { b.style.width = b.dataset.target + '%'; });
  }, 200);
}

function renderSIHKPIs() {
  animateCounter('kpi-efficiency', 43, 0, '%');
  animateCounter('kpi-early',      1284, 0);
  animateCounter('kpi-cities',     12, 0);
  animateCounter('kpi-response',   8, 0, 's');
}

function animateCounter(id, target, start, suffix) {
  const el = document.getElementById(id);
  if (!el) return;
  const sfx = suffix || '';
  let current = start || 0;
  const step  = Math.max(1, Math.round((target - current) / 60));
  const iv    = setInterval(() => {
    current = Math.min(current + step, target);
    el.textContent = current.toLocaleString() + sfx;
    if (current >= target) clearInterval(iv);
  }, 24);
}

function initAnalytics() {
  renderHeatmap();
  renderCapacityChart();
  renderDiseaseTrend();
  renderPopulationBars();
  renderSIHKPIs();
}

/* ================================================================
   SIH FEATURE 2 — SMART BED TRACKER
   ================================================================ */

const BED_DATA = [
  {
    id: 'apollo', name: 'Apollo Hospital', location: 'New Delhi',
    beds: { general: {total:200,occupied:174}, icu:{total:40,occupied:38}, emergency:{total:30,occupied:22}, ot:{total:12,occupied:8} }
  },
  {
    id: 'max', name: 'Max Healthcare', location: 'Gurugram',
    beds: { general: {total:150,occupied:101}, icu:{total:24,occupied:16}, emergency:{total:20,occupied:12}, ot:{total:8,occupied:4} }
  },
  {
    id: 'fortis', name: 'Fortis Hospital', location: 'Mumbai',
    beds: { general: {total:130,occupied:112}, icu:{total:22,occupied:20}, emergency:{total:18,occupied:15}, ot:{total:7,occupied:5} }
  },
  {
    id: 'aiims', name: 'AIIMS Delhi', location: 'New Delhi',
    beds: { general: {total:800,occupied:779}, icu:{total:120,occupied:118}, emergency:{total:80,occupied:76}, ot:{total:30,occupied:24} }
  },
  {
    id: 'medanta', name: 'Medanta Medicity', location: 'Gurugram',
    beds: { general: {total:600,occupied:420}, icu:{total:80,occupied:54}, emergency:{total:50,occupied:30}, ot:{total:20,occupied:12} }
  },
  {
    id: 'pgimer', name: 'PGI Chandigarh', location: 'Chandigarh',
    beds: { general: {total:900,occupied:640}, icu:{total:100,occupied:62}, emergency:{total:70,occupied:40}, ot:{total:24,occupied:14} }
  }
];

const BED_COLORS = {
  general:   { label:'General Ward',      color:'#3B82F6' },
  icu:       { label:'ICU',               color:'#EF4444' },
  emergency: { label:'Emergency',         color:'#F59E0B' },
  ot:        { label:'Operation Theatre', color:'#8B5CF6' }
};

function renderBedTracker() {
  const hospFilter = document.getElementById('bed-hospital-filter')?.value || 'all';
  const typeFilter = document.getElementById('bed-type-filter')?.value || 'all';

  const filtered = hospFilter === 'all' ? BED_DATA : BED_DATA.filter(h => h.id === hospFilter);

  // Summary row
  let totalBeds=0, totalOcc=0, totalICU=0, icuOcc=0;
  filtered.forEach(h => {
    Object.values(h.beds).forEach(b => { totalBeds += b.total; totalOcc += b.occupied; });
    totalICU += h.beds.icu.total; icuOcc += h.beds.icu.occupied;
  });

  const summaryEl = document.getElementById('bed-summary-row');
  if (summaryEl) {
    const avail = totalBeds - totalOcc;
    const icuAvail = totalICU - icuOcc;
    const occPct   = Math.round((totalOcc/totalBeds)*100);
    summaryEl.innerHTML = `
      <div class="bed-summary-card"><div class="bs-icon">🛏️</div><div class="bs-num">${totalBeds.toLocaleString()}</div><div class="bs-label">Total Beds</div></div>
      <div class="bed-summary-card critical-card"><div class="bs-icon">🔴</div><div class="bs-num">${totalOcc.toLocaleString()}</div><div class="bs-label">Occupied (${occPct}%)</div></div>
      <div class="bed-summary-card success-card"><div class="bs-icon">🟢</div><div class="bs-num">${avail.toLocaleString()}</div><div class="bs-label">Available</div></div>
      <div class="bed-summary-card ${icuAvail<=5?'critical-card':''}"><div class="bs-icon">💊</div><div class="bs-num">${icuAvail}</div><div class="bs-label">ICU Available</div></div>`;
  }

  // Bed cards
  const grid = document.getElementById('bed-grid');
  if (!grid) return;
  grid.innerHTML = filtered.map(h => {
    const types = typeFilter === 'all' ? Object.entries(h.beds) : Object.entries(h.beds).filter(([k]) => k === typeFilter);
    const allOcc  = Object.values(h.beds).reduce((s,b) => s + b.occupied, 0);
    const allTotal = Object.values(h.beds).reduce((s,b) => s + b.total, 0);
    const pct = Math.round((allOcc/allTotal)*100);
    const statusCls = pct >= 95 ? 'critical' : pct >= 80 ? 'limited' : 'available';
    const statusLbl = pct >= 95 ? '🔴 Critical' : pct >= 80 ? '🟡 Limited' : '🟢 Available';
    const now = new Date().toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});

    const typeRows = types.map(([key,b]) => {
      const bedPct = Math.round((b.occupied/b.total)*100);
      return `<div class="bed-type-row">
        <div class="bed-type-name">${BED_COLORS[key].label}</div>
        <div class="bed-type-bar-wrap"><div class="bed-type-bar" style="width:${bedPct}%;background:${BED_COLORS[key].color}"></div></div>
        <div class="bed-type-count">${b.occupied}/${b.total}</div>
      </div>`;
    }).join('');

    return `<div class="bed-card">
      <div class="bed-card-header">
        <div><div class="bed-hospital-name">🏥 ${h.name}</div><div class="bed-hospital-loc">📍 ${h.location} · ${pct}% occupied</div></div>
        <div class="bed-status-pill ${statusCls}">${statusLbl}</div>
      </div>
      <div class="bed-type-rows">${typeRows}</div>
      <div class="bed-update-time">🕐 Last updated: ${now}</div>
    </div>`;
  }).join('');
}

// Auto-refresh bed data every 60 seconds
setInterval(() => {
  // Simulate slight changes
  BED_DATA.forEach(h => {
    Object.keys(h.beds).forEach(key => {
      const b = h.beds[key];
      const delta = Math.floor(Math.random()*3) - 1;
      b.occupied = Math.max(0, Math.min(b.total, b.occupied + delta));
    });
  });
  if (document.getElementById('bed-grid') && !document.getElementById('bed-grid').closest('.hidden')) {
    renderBedTracker();
  }
}, 60000);

/* ================================================================
   SIH FEATURE 3 — AI HEALTH RISK PREDICTOR
   ================================================================ */

let riskStep = 1;

function openRiskPredictor() {
  document.getElementById('risk-modal').classList.remove('hidden');
  resetRiskPredictor();
}

function closeRiskModal(e) {
  // Allow close from button (no event) OR from backdrop click
  if (!e || (e.target && e.target.id === 'risk-modal')) {
    const modal = document.getElementById('risk-modal');
    if (modal) modal.classList.add('hidden');
  }
}

function resetRiskPredictor() {
  riskStep = 1;
  document.querySelectorAll('.risk-step').forEach((s,i) => {
    s.classList.toggle('hidden', i !== 0);
  });
  // Clear inputs
  ['risk-name','risk-age','risk-gender','risk-weight','risk-bp','risk-sugar','risk-duration'].forEach(id => {
    const el = document.getElementById(id);
    if (el) { el.value = ''; el.classList.remove('input-error','input-ok'); }
  });
  document.querySelectorAll('#symptom-grid input[type="checkbox"]').forEach(c => c.checked = false);
  document.getElementById('risk-result').classList.add('hidden');
  document.getElementById('risk-analysing').classList.remove('hidden');
  ['err-risk-name','err-risk-age','err-risk-gender','err-risk-weight','err-risk-bp','err-risk-sugar','err-risk-symptoms'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.classList.add('hidden');
  });
}

function riskNextStep(n) {
  if (n === 2) {
    // Validate step 1
    let ok = true;
    const name   = document.getElementById('risk-name').value.trim();
    const age    = document.getElementById('risk-age').value;
    const gender = document.getElementById('risk-gender').value;
    const weight = document.getElementById('risk-weight').value;
    const bp     = document.getElementById('risk-bp').value;
    const sugar  = document.getElementById('risk-sugar').value;

    if (!Validate.name(name)) {
      showFieldError('risk-name','err-risk-name',true,'Enter a valid full name (letters only)'); ok=false;
    } else showFieldError('risk-name','err-risk-name',false);

    if (!Validate.age(age)) {
      showFieldError('risk-age','err-risk-age',true,'Age must be between 1 and 120'); ok=false;
    } else showFieldError('risk-age','err-risk-age',false);

    if (!gender) {
      const el = document.getElementById('err-risk-gender');
      if (el) { el.classList.remove('hidden'); }
      document.getElementById('risk-gender').classList.add('input-error');
      ok=false;
    } else { document.getElementById('risk-gender').classList.remove('input-error'); document.getElementById('err-risk-gender')?.classList.add('hidden'); }

    if (!Validate.weight(weight)) {
      showFieldError('risk-weight','err-risk-weight',true,'Weight must be between 1 and 300 kg'); ok=false;
    } else showFieldError('risk-weight','err-risk-weight',false);

    if (!Validate.bloodPressure(bp)) {
      showFieldError('risk-bp','err-risk-bp',true,'Systolic BP must be between 60 and 250 mmHg'); ok=false;
    } else showFieldError('risk-bp','err-risk-bp',false);

    if (sugar && !Validate.bloodSugar(sugar)) {
      showFieldError('risk-sugar','err-risk-sugar',true,'Blood sugar must be between 40 and 600 mg/dL'); ok=false;
    } else showFieldError('risk-sugar','err-risk-sugar',false);

    if (!ok) return;
  }
  document.getElementById(`risk-step-${riskStep}`).classList.add('hidden');
  riskStep = n;
  document.getElementById(`risk-step-${riskStep}`).classList.remove('hidden');
}

function runAIRiskAnalysis() {
  // Validate symptoms
  const symptoms = Array.from(document.querySelectorAll('#symptom-grid input[type="checkbox"]:checked')).map(c => c.value);
  if (symptoms.length === 0) {
    const el = document.getElementById('err-risk-symptoms');
    if (el) el.classList.remove('hidden');
    return;
  }

  // Move to step 3
  document.getElementById('risk-step-2').classList.add('hidden');
  riskStep = 3;
  document.getElementById('risk-step-3').classList.remove('hidden');
  document.getElementById('risk-analysing').classList.remove('hidden');
  document.getElementById('risk-result').classList.add('hidden');
  document.getElementById('risk-result-actions').classList.add('hidden');

  // Collect data
  const age    = parseInt(document.getElementById('risk-age').value);
  const bp     = parseInt(document.getElementById('risk-bp').value);
  const sugar  = parseInt(document.getElementById('risk-sugar').value) || 90;
  const weight = parseFloat(document.getElementById('risk-weight').value);
  const gender = document.getElementById('risk-gender').value;
  const history= Array.from(document.querySelectorAll('.symptom-chip.hist input:checked')).map(c=>c.value);
  const duration = parseInt(document.getElementById('risk-duration').value) || 1;

  // AI analysis steps (simulated real ML pipeline)
  const steps = [
    'Initialising neural network model...',
    'Processing vitals & biometrics...',
    'Analysing symptom pattern matrix...',
    'Cross-referencing medical history...',
    'Running risk classification model...',
    'Generating specialist recommendation...',
    'Compiling health risk report...',
  ];
  let i = 0;
  const statusEl = document.getElementById('risk-analyse-text');
  const iv = setInterval(() => {
    if (statusEl) statusEl.textContent = steps[i] || 'Finalising...';
    i++;
    if (i >= steps.length) {
      clearInterval(iv);
      setTimeout(() => displayRiskResult(age,bp,sugar,weight,gender,symptoms,history,duration), 400);
    }
  }, 500);
}

function displayRiskResult(age,bp,sugar,weight,gender,symptoms,history,duration) {
  // ---- AI Risk Score Engine ----
  let score = 0;

  // Age factor
  if (age > 60)       score += 25;
  else if (age > 45)  score += 15;
  else if (age > 30)  score += 5;

  // BP factor
  if (bp > 180)       score += 30;
  else if (bp > 140)  score += 20;
  else if (bp > 120)  score += 8;

  // Blood sugar factor
  if (sugar > 200)    score += 25;
  else if (sugar > 140) score += 15;
  else if (sugar > 110) score += 5;

  // BMI (rough estimate)
  const bmi = weight / Math.pow(1.7, 2); // assume avg height 1.7m
  if (bmi > 35)       score += 15;
  else if (bmi > 27)  score += 8;

  // Symptoms
  const highRiskSymptoms = ['chest_pain','shortness_breath','swelling'];
  highRiskSymptoms.forEach(s => { if (symptoms.includes(s)) score += 20; });
  const medSymptoms = ['headache','dizziness','vision'];
  medSymptoms.forEach(s => { if (symptoms.includes(s)) score += 10; });
  const lowSymptoms = ['fever','joint_pain','fatigue','nausea','cough'];
  lowSymptoms.forEach(s => { if (symptoms.includes(s)) score += 5; });

  // History
  if (history.includes('heart_disease')) score += 30;
  if (history.includes('diabetes'))      score += 15;
  if (history.includes('hypertension'))  score += 15;
  if (history.includes('kidney'))        score += 10;
  if (history.includes('asthma'))        score += 8;

  // Duration
  if (duration >= 14) score += 15;
  else if (duration >= 7) score += 8;

  score = Math.min(score, 100);

  // Risk level
  let level, emoji, cls, title, sub;
  if (score >= 65) {
    level='High'; emoji='🚨'; cls='high-risk';
    title='High Health Risk Detected';
    sub='Immediate medical consultation is strongly recommended.';
  } else if (score >= 35) {
    level='Medium'; emoji='⚠️'; cls='medium-risk';
    title='Moderate Health Risk';
    sub='Schedule an appointment within the next few days.';
  } else {
    level='Low'; emoji='✅'; cls='low-risk';
    title='Low Health Risk';
    sub='Maintain your health routine. Preventive care recommended.';
  }

  // Specialist mapping
  const specialistMap = [];
  if (symptoms.includes('chest_pain') || symptoms.includes('shortness_breath') || bp > 140 || history.includes('heart_disease'))
    specialistMap.push({ icon:'❤️', name:'Cardiologist', reason:'Based on cardiac symptoms & elevated BP' });
  if (sugar > 140 || history.includes('diabetes'))
    specialistMap.push({ icon:'🩸', name:'Endocrinologist / Diabetologist', reason:'Based on blood sugar levels' });
  if (symptoms.includes('headache') || symptoms.includes('dizziness') || symptoms.includes('vision'))
    specialistMap.push({ icon:'🧠', name:'Neurologist', reason:'Based on neurological symptoms' });
  if (symptoms.includes('joint_pain') || symptoms.includes('swelling'))
    specialistMap.push({ icon:'🦴', name:'Orthopedist / Rheumatologist', reason:'Based on musculoskeletal symptoms' });
  if (symptoms.includes('cough') || history.includes('asthma'))
    specialistMap.push({ icon:'🫁', name:'Pulmonologist', reason:'Based on respiratory symptoms' });
  if (specialistMap.length === 0)
    specialistMap.push({ icon:'👨‍⚕️', name:'General Physician', reason:'General health assessment recommended' });

  // Risk factors breakdown
  const bpFactor    = Math.min(100, Math.round((bp-60)/190*100));
  const ageFactor   = Math.min(100, Math.round(age/120*100));
  const sugarFactor = Math.min(100, Math.round((sugar-40)/560*100));
  const symFactor   = Math.min(100, symptoms.length*12);

  // Render
  document.getElementById('risk-result-header').className = `risk-result-header ${cls}`;
  document.getElementById('risk-result-header').innerHTML =
    `<div class="risk-level-emoji">${emoji}</div>
     <div class="risk-level-title" style="color:${cls==='high-risk'?'var(--error)':cls==='medium-risk'?'var(--warning)':'var(--success)'}">${title}</div>
     <div class="risk-level-sub">${sub}</div>
     <div style="font-family:var(--font-mono);font-size:2rem;font-weight:800;margin-top:8px;color:${cls==='high-risk'?'var(--error)':cls==='medium-risk'?'var(--warning)':'var(--success)'}">${score}/100</div>`;

  document.getElementById('risk-breakdown').innerHTML =
    [['Blood Pressure', bpFactor, '#EF4444'],
     ['Age Factor',     ageFactor,'#F59E0B'],
     ['Blood Sugar',    sugarFactor,'#8B5CF6'],
     ['Symptom Load',  symFactor, '#3B82F6']].map(([label,pct,color]) => `
    <div class="risk-factor-row">
      <span class="risk-factor-label">${label}</span>
      <div class="risk-factor-bar-wrap"><div class="risk-factor-bar" style="width:${pct}%;background:${color}"></div></div>
      <span class="risk-factor-val">${pct}%</span>
    </div>`).join('');

  document.getElementById('risk-specialist').innerHTML = specialistMap.slice(0,2).map(s => `
    <div class="specialist-rec">
      <div class="spec-icon">${s.icon}</div>
      <div><div class="spec-name">${s.name}</div><div class="spec-reason">${s.reason}</div></div>
    </div>`).join('');

  // Show result
  document.getElementById('risk-analysing').classList.add('hidden');
  document.getElementById('risk-result').classList.remove('hidden');
  document.getElementById('risk-result-actions').classList.remove('hidden');

  // Log to notifications
  DEMO_NOTIFICATIONS.unshift({
    icon: emoji,
    title: `Risk Assessment: ${level} Risk`,
    text: `Score ${score}/100 · Recommended: ${specialistMap[0].name}`,
    time: new Date().toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})
  });
}

/* ================================================================
   INIT — wire analytics into DOMContentLoaded
   ================================================================ */
const _origDOMReady = window.onDOMReady;

// Extend the existing DOMContentLoaded safely using a second listener
window.addEventListener('DOMContentLoaded', () => {
  // Init analytics after loader finishes (2.5s)
  setTimeout(() => {
    try { initAnalytics(); } catch(e) { console.warn('Analytics init:', e); }
    try { renderBedTracker(); } catch(e) { console.warn('BedTracker init:', e); }
  }, 2600);

  // IntersectionObserver — debounced, each section observed once
  let analyticsInited = false;
  const sihSections = ['health-analytics', 'bed-tracker'];
  sihSections.forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    const sihObs = new IntersectionObserver(entries => {
      entries.forEach(e => {
        if (e.isIntersecting && !analyticsInited) {
          analyticsInited = true;
          try { initAnalytics(); } catch(err) {}
          try { renderBedTracker(); } catch(err) {}
          sihObs.disconnect();
        }
      });
    }, { threshold: 0.05 });
    sihObs.observe(el);
  });
});