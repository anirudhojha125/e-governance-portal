// E-Governance Portal - Citizen Portal JavaScript

// API runs on same origin as static content (Python Flask)
const API_BASE_URL = window.location.origin + '/api';
let currentUser = null;
let currentAdmin = null;
let currentLoginType = 'citizen';
let map = null;
let marker = null;

// Initialize
document.addEventListener('DOMContentLoaded', function() {
    initMap();
    initEventListeners();
    checkAuthStatus();
    loadDashboardStats();
    loadAlerts();
});

// Map Initialization
function initMap() {
    // Default to India center
    map = L.map('map').setView([20.5937, 78.9629], 5);
    
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors'
    }).addTo(map);
    
    map.on('click', function(e) {
        setLocation(e.latlng.lat, e.latlng.lng);
    });
}

function setLocation(lat, lng) {
    document.getElementById('latitude').value = lat;
    document.getElementById('longitude').value = lng;
    
    if (marker) {
        map.removeLayer(marker);
    }
    
    marker = L.marker([lat, lng]).addTo(map);
    map.setView([lat, lng], 15);
    
    // Reverse geocoding (simplified - in production use proper geocoding service)
    document.getElementById('locationAddress').value = `Lat: ${lat.toFixed(6)}, Lng: ${lng.toFixed(6)}`;
}

function getCurrentLocation() {
    if (navigator.geolocation) {
        showLoading(true);
        navigator.geolocation.getCurrentPosition(
            function(position) {
                setLocation(position.coords.latitude, position.coords.longitude);
                showLoading(false);
                showToast('Location detected successfully', 'success');
            },
            function(error) {
                showLoading(false);
                showToast('Unable to get location: ' + error.message, 'error');
            }
        );
    } else {
        showToast('Geolocation is not supported by this browser', 'error');
    }
}

// Event Listeners
function initEventListeners() {
    // Navigation
    document.querySelectorAll('.nav-menu a').forEach(link => {
        link.addEventListener('click', function(e) {
            if (this.getAttribute('href').startsWith('#')) {
                e.preventDefault();
                const target = document.querySelector(this.getAttribute('href'));
                if (target) {
                    target.scrollIntoView({ behavior: 'smooth' });
                }
            }
        });
    });
    
    // Modals
    document.querySelectorAll('.close').forEach(close => {
        close.addEventListener('click', closeModals);
    });
    
    window.addEventListener('click', function(e) {
        if (e.target.classList.contains('modal')) {
            closeModals();
        }
    });
    
    // Forms
    document.getElementById('loginForm').addEventListener('submit', handleLogin);
    document.getElementById('registerForm').addEventListener('submit', handleRegister);
    document.getElementById('authorityRegisterForm').addEventListener('submit', handleAuthorityRegister);
    document.getElementById('complaintForm').addEventListener('submit', handleComplaintSubmit);
    
    // Image preview
    document.getElementById('issueImage').addEventListener('change', handleImagePreview);
    
    // Mobile menu
    document.querySelector('.hamburger').addEventListener('click', toggleMobileMenu);
    
    // Login and Register buttons in nav
    document.querySelector('.btn-login').addEventListener('click', function(e) {
        e.preventDefault();
        showLogin();
    });
    
    document.querySelector('.btn-register').addEventListener('click', function(e) {
        e.preventDefault();
        showRegister();
    });
}

// Authentication
function checkAuthStatus() {
    const user = localStorage.getItem('user');
    if (user) {
        currentUser = JSON.parse(user);
        showAuthenticatedUI();
    }
}

function showAuthenticatedUI() {
    document.getElementById('authLinks').style.display = 'none';
    document.getElementById('userProfile').style.display = 'flex';
    document.getElementById('userName').textContent = currentUser.fullName;
    loadUserComplaints();
}

function showLogin() {
    closeModals();
    document.getElementById('loginModal').style.display = 'block';
    document.body.classList.add('modal-open');
    // Reset to citizen login by default
    switchLoginType('citizen');
}

function switchLoginType(type) {
    currentLoginType = type;
    
    // Update button styles
    document.querySelectorAll('.login-type-btn').forEach(btn => {
        btn.classList.remove('active');
        if (btn.dataset.type === type) {
            btn.classList.add('active');
        }
    });
    
    // Update title
    const title = type === 'citizen' ? 'Citizen Login' : 'Admin Login';
    document.getElementById('loginTitle').innerHTML = `<i class="fas fa-sign-in-alt"></i> ${title}`;
    
    // Show/hide fields
    if (type === 'citizen') {
        document.getElementById('citizenFields').style.display = 'block';
        document.getElementById('adminFields').style.display = 'none';
        document.getElementById('citizenLink').style.display = 'block';
        document.getElementById('adminLink').style.display = 'none';
        document.getElementById('loginEmail').required = true;
        document.getElementById('loginUsername').required = false;
        document.getElementById('loginDepartment').required = false;
    } else {
        document.getElementById('citizenFields').style.display = 'none';
        document.getElementById('adminFields').style.display = 'block';
        document.getElementById('citizenLink').style.display = 'none';
        document.getElementById('adminLink').style.display = 'block';
        document.getElementById('loginEmail').required = false;
        document.getElementById('loginUsername').required = true;
        document.getElementById('loginDepartment').required = true;
    }
}

function showRegister() {
    closeModals();
    document.getElementById('registerModal').style.display = 'block';
    document.body.classList.add('modal-open');
}

function showAuthorityRegister() {
    closeModals();
    document.getElementById('authorityRegisterModal').style.display = 'block';
    document.body.classList.add('modal-open');
}

function closeModals() {
    document.querySelectorAll('.modal').forEach(modal => {
        modal.style.display = 'none';
    });
    document.body.classList.remove('modal-open');
}

async function handleLogin(e) {
    e.preventDefault();
    showLoading(true);
    
    const password = document.getElementById('loginPassword').value;
    
    try {
        if (currentLoginType === 'citizen') {
            // Citizen Login
            const email = document.getElementById('loginEmail').value;
            
            const response = await fetch(`${API_BASE_URL}/auth/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password })
            });
            
            const data = await response.json();
            
            if (data.success) {
                currentUser = data;
                localStorage.setItem('user', JSON.stringify(data));
                showAuthenticatedUI();
                closeModals();
                showToast('Login successful!', 'success');
            } else {
                showToast(data.message || 'Login failed', 'error');
            }
        } else {
            // Admin Login
            const username = document.getElementById('loginUsername').value;
            const department = document.getElementById('loginDepartment').value;
            
            const response = await fetch(`${API_BASE_URL}/auth/admin/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username, password, department })
            });
            
            const data = await response.json();
            
            if (data.success) {
                currentAdmin = data;
                localStorage.setItem('admin', JSON.stringify(data));
                showToast('Admin login successful! Redirecting...', 'success');
                // Redirect to admin dashboard
                window.location.href = '/admin';
            } else {
                showToast(data.message || 'Admin login failed', 'error');
            }
        }
    } catch (error) {
        showToast('Network error. Please try again.', 'error');
    }
    
    showLoading(false);
}

// Validation Functions
function validateEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
}

function validatePhone(phone) {
    const phoneRegex = /^\d{10}$/;
    return phoneRegex.test(phone);
}

function validatePassword(password) {
    // Must be longer than 8 characters
    if (password.length <= 8) return { valid: false, message: 'Password must be longer than 8 characters' };
    
    // Must contain at least one uppercase letter
    if (!/[A-Z]/.test(password)) return { valid: false, message: 'Password must contain at least one uppercase letter' };
    
    // Must contain at least one lowercase letter
    if (!/[a-z]/.test(password)) return { valid: false, message: 'Password must contain at least one lowercase letter' };
    
    // Must contain at least one special character
    if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) {
        return { valid: false, message: 'Password must contain at least one special character (!@#$%^&* etc.)' };
    }
    
    return { valid: true };
}

// Phone input validation with real-time feedback
function validatePhoneInput(input) {
    const phone = input.value;
    const validationMsg = document.getElementById('phoneValidation');
    
    // Remove non-digit characters
    input.value = phone.replace(/\D/g, '');
    
    if (!validationMsg) return;
    
    if (input.value.length === 0) {
        validationMsg.style.display = 'none';
        input.style.borderColor = '#e2e8f0';
    } else if (input.value.length === 10) {
        validationMsg.innerHTML = '<span style="color: #22c55e;"><i class="fas fa-check-circle"></i> Valid phone number</span>';
        validationMsg.style.display = 'block';
        input.style.borderColor = '#22c55e';
    } else {
        validationMsg.innerHTML = `<span style="color: #f59e0b;"><i class="fas fa-exclamation-circle"></i> ${input.value.length}/10 digits</span>`;
        validationMsg.style.display = 'block';
        input.style.borderColor = '#f59e0b';
    }
}

// Password Strength Checker with visual feedback
function checkPasswordStrength(password) {
    const strengthDiv = document.getElementById('passwordStrength');
    if (!strengthDiv) return;
    
    if (!password) {
        strengthDiv.innerHTML = '';
        return;
    }
    
    let strength = 0;
    let checks = [];
    
    if (password.length > 8) {
        strength++;
        checks.push('<span style="color: #22c55e;"><i class="fas fa-check"></i> 9+ characters</span>');
    } else {
        checks.push('<span style="color: #ef4444;"><i class="fas fa-times"></i> 9+ characters</span>');
    }
    
    if (/[A-Z]/.test(password)) {
        strength++;
        checks.push('<span style="color: #22c55e;"><i class="fas fa-check"></i> Uppercase</span>');
    } else {
        checks.push('<span style="color: #ef4444;"><i class="fas fa-times"></i> Uppercase</span>');
    }
    
    if (/[a-z]/.test(password)) {
        strength++;
        checks.push('<span style="color: #22c55e;"><i class="fas fa-check"></i> Lowercase</span>');
    } else {
        checks.push('<span style="color: #ef4444;"><i class="fas fa-times"></i> Lowercase</span>');
    }
    
    if (/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) {
        strength++;
        checks.push('<span style="color: #22c55e;"><i class="fas fa-check"></i> Special char</span>');
    } else {
        checks.push('<span style="color: #ef4444;"><i class="fas fa-times"></i> Special char</span>');
    }
    
    const colors = ['#ef4444', '#ef4444', '#f59e0b', '#22c55e', '#22c55e'];
    const labels = ['Very Weak', 'Weak', 'Fair', 'Good', 'Strong'];
    
    strengthDiv.innerHTML = `
        <div style="margin-top: 8px;">
            <div style="display: flex; gap: 4px; margin-bottom: 6px;">
                ${[1,2,3,4].map(i => `<div style="flex: 1; height: 4px; border-radius: 2px; background: ${i <= strength ? colors[strength] : '#e2e8f0'};"></div>`).join('')}
            </div>
            <div style="display: flex; justify-content: space-between; align-items: center;">
                <span style="font-size: 0.85rem; color: ${colors[strength]}; font-weight: 600;">${labels[strength]}</span>
                <span style="font-size: 0.75rem; color: #64748b;">${password.length} chars</span>
            </div>
            <div style="display: flex; flex-wrap: wrap; gap: 8px; margin-top: 6px; font-size: 0.75rem;">
                ${checks.join('')}
            </div>
        </div>
    `;
}

async function handleRegister(e) {
    e.preventDefault();
    
    // Get form values
    const email = document.getElementById('regEmail').value.trim();
    const phone = document.getElementById('regPhone').value.trim();
    const password = document.getElementById('regPassword').value;
    const fullName = document.getElementById('regFullName').value.trim();
    
    // Validation
    if (!fullName) {
        showToast('Please enter your full name', 'error');
        return;
    }
    
    if (!validateEmail(email)) {
        showToast('Please enter a valid email address', 'error');
        document.getElementById('regEmail').focus();
        return;
    }
    
    if (!validatePhone(phone)) {
        showToast('Phone number must be exactly 10 digits', 'error');
        document.getElementById('regPhone').focus();
        return;
    }
    
    const passwordCheck = validatePassword(password);
    if (!passwordCheck.valid) {
        showToast(passwordCheck.message, 'error');
        document.getElementById('regPassword').focus();
        return;
    }
    
    showLoading(true);
    
    const userData = {
        fullName: fullName,
        email: email,
        phone: phone,
        password: password,
        address: document.getElementById('regAddress').value,
        city: document.getElementById('regCity').value,
        pincode: document.getElementById('regPincode').value
    };
    
    try {
        const response = await fetch(`${API_BASE_URL}/auth/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(userData)
        });
        
        const data = await response.json();
        
        if (data.success) {
            closeModals();
            showToast('Registration successful! Please login.', 'success');
            showLogin();
        } else {
            showToast(data.message || 'Registration failed', 'error');
        }
    } catch (error) {
        showToast('Network error. Please try again.', 'error');
    }
    
    showLoading(false);
}

// Authority Registration Handler
async function handleAuthorityRegister(e) {
    e.preventDefault();
    
    // Get form values
    const fullName = document.getElementById('authRegFullName').value.trim();
    const username = document.getElementById('authRegUsername').value.trim();
    const email = document.getElementById('authRegEmail').value.trim();
    const department = document.getElementById('authRegDepartment').value;
    const password = document.getElementById('authRegPassword').value;
    
    // Validation
    if (!fullName) {
        showToast('Please enter your full name', 'error');
        return;
    }
    
    if (!username || username.length < 4) {
        showToast('Username must be at least 4 characters', 'error');
        document.getElementById('authRegUsername').focus();
        return;
    }
    
    if (!validateEmail(email)) {
        showToast('Please enter a valid email address', 'error');
        document.getElementById('authRegEmail').focus();
        return;
    }
    
    if (!department) {
        showToast('Please select a department', 'error');
        return;
    }
    
    // Password validation
    if (password.length <= 8) {
        showToast('Password must be longer than 8 characters', 'error');
        document.getElementById('authRegPassword').focus();
        return;
    }
    
    if (!/[A-Z]/.test(password)) {
        showToast('Password must contain at least one uppercase letter', 'error');
        document.getElementById('authRegPassword').focus();
        return;
    }
    
    if (!/[a-z]/.test(password)) {
        showToast('Password must contain at least one lowercase letter', 'error');
        document.getElementById('authRegPassword').focus();
        return;
    }
    
    if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) {
        showToast('Password must contain at least one special character', 'error');
        document.getElementById('authRegPassword').focus();
        return;
    }
    
    showLoading(true);
    
    const adminData = {
        fullName: fullName,
        username: username,
        email: email,
        department: department,
        password: password
    };
    
    try {
        const response = await fetch(`${API_BASE_URL}/auth/admin/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(adminData)
        });
        
        const data = await response.json();
        
        if (data.success) {
            closeModals();
            showToast('Authority registration submitted! Pending superadmin verification.', 'success');
            showLogin();
        } else {
            showToast(data.message || 'Registration failed', 'error');
        }
    } catch (error) {
        showToast('Network error. Please try again.', 'error');
    }
    
    showLoading(false);
}

// Password strength checker for authority registration
function checkAuthorityPasswordStrength(password) {
    const strengthDiv = document.getElementById('authPasswordStrength');
    if (!strengthDiv) return;
    
    if (!password) {
        strengthDiv.innerHTML = '';
        return;
    }
    
    let strength = 0;
    let checks = [];
    
    if (password.length > 8) {
        strength++;
        checks.push('<span style="color: #22c55e;"><i class="fas fa-check"></i> 9+ characters</span>');
    } else {
        checks.push('<span style="color: #ef4444;"><i class="fas fa-times"></i> 9+ characters</span>');
    }
    
    if (/[A-Z]/.test(password)) {
        strength++;
        checks.push('<span style="color: #22c55e;"><i class="fas fa-check"></i> Uppercase</span>');
    } else {
        checks.push('<span style="color: #ef4444;"><i class="fas fa-times"></i> Uppercase</span>');
    }
    
    if (/[a-z]/.test(password)) {
        strength++;
        checks.push('<span style="color: #22c55e;"><i class="fas fa-check"></i> Lowercase</span>');
    } else {
        checks.push('<span style="color: #ef4444;"><i class="fas fa-times"></i> Lowercase</span>');
    }
    
    if (/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) {
        strength++;
        checks.push('<span style="color: #22c55e;"><i class="fas fa-check"></i> Special char</span>');
    } else {
        checks.push('<span style="color: #ef4444;"><i class="fas fa-times"></i> Special char</span>');
    }
    
    const colors = ['#ef4444', '#ef4444', '#f59e0b', '#22c55e', '#22c55e'];
    const labels = ['Very Weak', 'Weak', 'Fair', 'Good', 'Strong'];
    
    strengthDiv.innerHTML = `
        <div style="margin-top: 8px;">
            <div style="display: flex; gap: 4px; margin-bottom: 6px;">
                ${[1,2,3,4].map(i => `<div style="flex: 1; height: 4px; border-radius: 2px; background: ${i <= strength ? colors[strength] : '#e2e8f0'};"></div>`).join('')}
            </div>
            <div style="display: flex; justify-content: space-between; align-items: center;">
                <span style="font-size: 0.85rem; color: ${colors[strength]}; font-weight: 600;">${labels[strength]}</span>
                <span style="font-size: 0.75rem; color: #64748b;">${password.length} chars</span>
            </div>
            <div style="display: flex; flex-wrap: wrap; gap: 8px; margin-top: 6px; font-size: 0.75rem;">
                ${checks.join('')}
            </div>
        </div>
    `;
}

function logout() {
    currentUser = null;
    localStorage.removeItem('user');
    document.getElementById('authLinks').style.display = 'flex';
    document.getElementById('userProfile').style.display = 'none';
    document.getElementById('complaintsList').innerHTML = '';
    document.getElementById('noComplaints').style.display = 'block';
    showToast('Logged out successfully', 'info');
}

// Complaint Handling
async function handleComplaintSubmit(e) {
    e.preventDefault();
    
    if (!currentUser) {
        showToast('Please login to submit a complaint', 'error');
        showLogin();
        return;
    }
    
    const lat = document.getElementById('latitude').value;
    const lng = document.getElementById('longitude').value;
    
    if (!lat || !lng) {
        showToast('Please select a location on the map', 'error');
        return;
    }
    
    showLoading(true);
    
    const formData = new FormData();
    formData.append('userId', currentUser.userId);
    formData.append('title', document.getElementById('issueTitle').value);
    formData.append('description', document.getElementById('issueDescription').value);
    formData.append('category', document.getElementById('issueCategory').value);
    formData.append('severity', document.getElementById('issueSeverity').value);
    formData.append('latitude', lat);
    formData.append('longitude', lng);
    formData.append('address', document.getElementById('locationAddress').value);
    
    const imageFile = document.getElementById('issueImage').files[0];
    if (imageFile) {
        formData.append('image', imageFile);
    }
    
    try {
        const response = await fetch(`${API_BASE_URL}/complaints/create`, {
            method: 'POST',
            body: formData
        });
        
        const data = await response.json();
        
        if (data.success) {
            document.getElementById('complaintForm').reset();
            if (marker) {
                map.removeLayer(marker);
                marker = null;
            }
            document.getElementById('imagePreview').innerHTML = '';
            showToast('Complaint submitted successfully!', 'success');
            loadUserComplaints();
            loadDashboardStats();
        } else {
            showToast(data.message || 'Failed to submit complaint', 'error');
        }
    } catch (error) {
        showToast('Network error. Please try again.', 'error');
    }
    
    showLoading(false);
}

function handleImagePreview(e) {
    const file = e.target.files[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = function(e) {
            document.getElementById('imagePreview').innerHTML = 
                `<img src="${e.target.result}" alt="Preview">`;
        };
        reader.readAsDataURL(file);
    }
}

async function loadUserComplaints() {
    if (!currentUser) return;
    
    try {
        const response = await fetch(`${API_BASE_URL}/complaints/user/${currentUser.userId}`);
        const data = await response.json();
        
        const container = document.getElementById('complaintsList');
        container.innerHTML = '';
        
        if (data.complaints && data.complaints.length > 0) {
            document.getElementById('noComplaints').style.display = 'none';
            
            data.complaints.forEach(complaint => {
                const card = createComplaintCard(complaint);
                container.appendChild(card);
            });
        } else {
            document.getElementById('noComplaints').style.display = 'block';
        }
    } catch (error) {
        console.error('Error loading complaints:', error);
    }
}

function createComplaintCard(complaint) {
    const div = document.createElement('div');
    div.className = 'complaint-card';
    
    const statusClass = `status-${complaint.status.toLowerCase()}`;
    
    div.innerHTML = `
        <div class="complaint-header">
            <div class="complaint-title">${complaint.title}</div>
            <span class="complaint-status ${statusClass}">${complaint.status}</span>
        </div>
        <div class="complaint-category">${complaint.category}</div>
        <div class="complaint-description">${complaint.description}</div>
        <div class="complaint-meta">
            <span><i class="fas fa-calendar"></i> ${new Date(complaint.createdAt).toLocaleDateString()}</span>
            <span><i class="fas fa-exclamation-circle"></i> ${complaint.severity}</span>
            ${complaint.imagePath ? '<span><i class="fas fa-image"></i> Has Image</span>' : ''}
        </div>
    `;
    
    return div;
}

// Alerts
async function loadAlerts() {
    try {
        const response = await fetch(`${API_BASE_URL}/alerts/active`);
        const data = await response.json();
        
        const container = document.getElementById('alertsList');
        container.innerHTML = '';
        
        if (data.alerts && data.alerts.length > 0) {
            data.alerts.forEach(alert => {
                const card = createAlertCard(alert);
                container.appendChild(card);
            });
        } else {
            container.innerHTML = '<p style="text-align:center; color:white;">No active alerts</p>';
        }
    } catch (error) {
        console.error('Error loading alerts:', error);
    }
}

function createAlertCard(alert) {
    const div = document.createElement('div');
    div.className = `alert-card ${alert.category.toLowerCase()}`;
    
    const icons = {
        'INFO': 'fa-info-circle',
        'WARNING': 'fa-exclamation-triangle',
        'DANGER': 'fa-exclamation-circle',
        'SUCCESS': 'fa-check-circle'
    };
    
    div.innerHTML = `
        <div class="alert-header">
            <i class="fas ${icons[alert.category] || 'fa-bell'}"></i>
            <div class="alert-title">${alert.title}</div>
        </div>
        <div class="alert-message">${alert.message}</div>
        <div class="alert-meta">
            <i class="fas fa-map-marker-alt"></i> ${alert.area || 'General'} | 
            ${new Date(alert.createdAt).toLocaleDateString()}
        </div>
    `;
    
    return div;
}

// Dashboard Stats
async function loadDashboardStats() {
    try {
        const response = await fetch(`${API_BASE_URL}/dashboard/stats`);
        const data = await response.json();
        
        if (data.stats) {
            const total = data.stats.totalPending + data.stats.totalInProgress + 
                         data.stats.totalResolved + data.stats.totalRejected;
            
            animateNumber('totalComplaints', total);
            animateNumber('resolvedComplaints', data.stats.totalResolved);
            animateNumber('activeUsers', data.stats.totalUsers);
        }
    } catch (error) {
        console.error('Error loading stats:', error);
    }
}

function animateNumber(elementId, target) {
    const element = document.getElementById(elementId);
    if (!element) return;
    
    let current = 0;
    const increment = target / 50;
    const timer = setInterval(() => {
        current += increment;
        if (current >= target) {
            element.textContent = target;
            clearInterval(timer);
        } else {
            element.textContent = Math.floor(current);
        }
    }, 30);
}

// Utilities
function showToast(message, type = 'info') {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.className = `toast ${type} show`;
    
    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}

function showLoading(show) {
    const loading = document.getElementById('loading');
    if (show) {
        loading.classList.add('show');
    } else {
        loading.classList.remove('show');
    }
}

function toggleMobileMenu() {
    document.querySelector('.nav-menu').classList.toggle('active');
}
