// E-Governance Portal - Admin Dashboard JavaScript

// API runs on same origin as static content (Python Flask)
const API_BASE_URL = window.location.origin + '/api';
let currentAdmin = null;
let complaints = [];
let categoryChart = null;
let statusChart = null;

// Initialize
document.addEventListener('DOMContentLoaded', function() {
    checkAdminAuth();
    initEventListeners();
});

// Check Authentication
function checkAdminAuth() {
    const admin = localStorage.getItem('admin');
    if (admin) {
        currentAdmin = JSON.parse(admin);
        showDashboard();
    }
}

function showDashboard() {
    document.getElementById('loginScreen').style.display = 'none';
    document.getElementById('dashboard').style.display = 'flex';
    document.getElementById('adminName').textContent = currentAdmin.fullName;
    document.getElementById('adminRole').textContent = currentAdmin.department;
    
    console.log('Current admin role:', currentAdmin.role);
    
    // Show superadmin-only elements if role is SUPER_ADMIN
    if (currentAdmin.role === 'SUPER_ADMIN') {
        alert('Superadmin detected! Showing Admin Approvals section.');
        const superadminSection = document.querySelector('.sidebar-section.superadmin-only');
        if (superadminSection) {
            superadminSection.style.display = 'block';
        }
        loadPendingApprovals();
    }
    
    loadDashboardData();
}

function initEventListeners() {
    document.getElementById('adminLoginForm').addEventListener('submit', handleAdminLogin);
    document.getElementById('alertForm').addEventListener('submit', handleAlertSubmit);
}

// Admin Login
async function handleAdminLogin(e) {
    e.preventDefault();
    showLoading(true);
    
    const username = document.getElementById('adminUsername').value;
    const password = document.getElementById('adminPassword').value;
    const department = document.getElementById('adminDepartment').value;
    
    try {
        const response = await fetch(`${API_BASE_URL}/auth/admin/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password, department })
        });
        
        const data = await response.json();
        
        if (data.success) {
            currentAdmin = data;
            localStorage.setItem('admin', JSON.stringify(data));
            showDashboard();
            showToast('Login successful!', 'success');
        } else {
            // Show specific message for pending verification
            if (data.status === 'PENDING_VERIFICATION') {
                showToast('Your account is pending superadmin verification. Please wait for approval.', 'warning', 5000);
            } else {
                showToast(data.message || 'Invalid credentials', 'error');
            }
        }
    } catch (error) {
        showToast('Network error. Please try again.', 'error');
    }
    
    showLoading(false);
}

function adminLogout() {
    currentAdmin = null;
    localStorage.removeItem('admin');
    document.getElementById('loginScreen').style.display = 'flex';
    document.getElementById('dashboard').style.display = 'none';
    showToast('Logged out successfully', 'info');
}

// Navigation
function showSection(sectionName) {
    // Hide all sections
    document.querySelectorAll('.content-section').forEach(section => {
        section.style.display = 'none';
    });
    
    // Show selected section
    document.getElementById(`${sectionName}-section`).style.display = 'block';
    
    // Update nav active state
    document.querySelectorAll('.nav-item').forEach(item => {
        item.classList.remove('active');
    });
    event.target.closest('.nav-item').classList.add('active');
    
    // Update page title
    const titles = {
        'overview': 'Dashboard Overview',
        'complaints': 'Complaints Management',
        'map-view': 'Geographic View',
        'alerts': 'Public Alerts',
        'analytics': 'Analytics & Reports',
        'users': 'Citizen Management',
        'approvals': 'Pending Admin Verifications'
    };
    document.getElementById('pageTitle').textContent = titles[sectionName] || 'Admin Dashboard';
    
    // Load section data
    if (sectionName === 'complaints') {
        loadComplaints();
    } else if (sectionName === 'map-view') {
        initMapView();
    } else if (sectionName === 'analytics') {
        loadAnalytics();
    } else if (sectionName === 'users') {
        loadUsers();
    } else if (sectionName === 'alerts') {
        loadAlertsHistory();
    } else if (sectionName === 'approvals') {
        if (currentAdmin && currentAdmin.role === 'SUPER_ADMIN') {
            loadPendingApprovals();
        } else {
            showToast('Unauthorized access', 'error');
            showSection('overview');
        }
    }
}

// Dashboard Data
async function loadDashboardData() {
    await loadStats();
    await loadRecentComplaints();
    await initCharts();
}

async function refreshData() {
    showLoading(true);
    await loadDashboardData();
    showToast('Data refreshed successfully', 'success');
    showLoading(false);
}

async function loadStats() {
    try {
        const response = await fetch(`${API_BASE_URL}/dashboard/stats`);
        const data = await response.json();
        
        if (data.stats) {
            animateNumber('statPending', data.stats.totalPending);
            animateNumber('statInProgress', data.stats.totalInProgress);
            animateNumber('statResolved', data.stats.totalResolved);
            animateNumber('statCritical', data.stats.criticalComplaints);
            
            // Update badge
            document.getElementById('pendingBadge').textContent = data.stats.totalPending;
        }
    } catch (error) {
        console.error('Error loading stats:', error);
    }
}

async function loadRecentComplaints() {
    try {
        const response = await fetch(`${API_BASE_URL}/complaints/all`);
        const data = await response.json();
        
        const container = document.getElementById('recentComplaintsList');
        container.innerHTML = '';
        
        if (data.complaints) {
            complaints = data.complaints;
            const recent = data.complaints.slice(0, 5);
            
            recent.forEach(complaint => {
                const item = createActivityItem(complaint);
                container.appendChild(item);
            });
        }
    } catch (error) {
        console.error('Error loading recent complaints:', error);
    }
}

function createActivityItem(complaint) {
    const div = document.createElement('div');
    div.className = 'activity-item';
    
    const icons = {
        'ROAD': 'fa-road',
        'GARBAGE': 'fa-trash',
        'STREETLIGHT': 'fa-lightbulb',
        'WATER': 'fa-tint',
        'CRIME': 'fa-shield-alt',
        'ACCIDENT': 'fa-car-crash',
        'HARASSMENT': 'fa-exclamation-triangle',
        'SUSPICIOUS': 'fa-eye'
    };
    
    const colors = {
        'PENDING': '#f59e0b',
        'IN_PROGRESS': '#3b82f6',
        'RESOLVED': '#22c55e',
        'REJECTED': '#ef4444'
    };
    
    div.innerHTML = `
        <div class="activity-icon" style="background: ${colors[complaint.status]}20; color: ${colors[complaint.status]}">
            <i class="fas ${icons[complaint.category] || 'fa-exclamation-circle'}"></i>
        </div>
        <div style="flex: 1;">
            <strong>${complaint.title}</strong>
            <p style="margin: 0; font-size: 0.85rem; color: #64748b;">
                ${complaint.category} • ${complaint.status} • ${new Date(complaint.createdAt).toLocaleDateString()}
            </p>
        </div>
    `;
    
    return div;
}

// Charts
async function initCharts() {
    try {
        const response = await fetch(`${API_BASE_URL}/dashboard/complaints/by-category`);
        const data = await response.json();
        
        if (data.categoryData) {
            const categories = Object.keys(data.categoryData);
            const counts = Object.values(data.categoryData);
            
            // Category Chart
            const ctx1 = document.getElementById('categoryChart').getContext('2d');
            categoryChart = new Chart(ctx1, {
                type: 'doughnut',
                data: {
                    labels: categories,
                    datasets: [{
                        data: counts,
                        backgroundColor: [
                            '#2563eb', '#0891b2', '#7c3aed', '#f59e0b',
                            '#ef4444', '#22c55e', '#ec4899', '#6366f1'
                        ]
                    }]
                },
                options: {
                    responsive: true,
                    plugins: {
                        legend: {
                            position: 'bottom'
                        }
                    }
                }
            });
            
            // Status Chart
            const ctx2 = document.getElementById('statusChart').getContext('2d');
            statusChart = new Chart(ctx2, {
                type: 'bar',
                data: {
                    labels: ['Pending', 'In Progress', 'Resolved', 'Rejected'],
                    datasets: [{
                        label: 'Complaints',
                        data: [
                            parseInt(document.getElementById('statPending').textContent) || 0,
                            parseInt(document.getElementById('statInProgress').textContent) || 0,
                            parseInt(document.getElementById('statResolved').textContent) || 0,
                            parseInt(document.getElementById('statCritical').textContent) || 0
                        ],
                        backgroundColor: ['#f59e0b', '#3b82f6', '#22c55e', '#ef4444']
                    }]
                },
                options: {
                    responsive: true,
                    scales: {
                        y: {
                            beginAtZero: true
                        }
                    }
                }
            });
        }
    } catch (error) {
        console.error('Error initializing charts:', error);
    }
}

// Complaints Management
async function loadComplaints() {
    showLoading(true);
    
    try {
        const response = await fetch(`${API_BASE_URL}/complaints/all`);
        const data = await response.json();
        
        const tbody = document.getElementById('complaintsTableBody');
        tbody.innerHTML = '';
        
        if (data.complaints) {
            complaints = data.complaints;
            
            // Apply filters
            const statusFilter = document.getElementById('filterStatus').value;
            const categoryFilter = document.getElementById('filterCategory').value;
            
            let filtered = complaints;
            if (statusFilter) {
                filtered = filtered.filter(c => c.status === statusFilter);
            }
            if (categoryFilter) {
                filtered = filtered.filter(c => c.category === categoryFilter);
            }
            
            filtered.forEach(complaint => {
                const row = createComplaintRow(complaint);
                tbody.appendChild(row);
            });
        }
    } catch (error) {
        console.error('Error loading complaints:', error);
    }
    
    showLoading(false);
}

function createComplaintRow(complaint) {
    const tr = document.createElement('tr');
    
    tr.innerHTML = `
        <td>#${complaint.id}</td>
        <td>${complaint.title}</td>
        <td><span class="complaint-category">${complaint.category}</span></td>
        <td>${complaint.address || 'N/A'}</td>
        <td><span class="severity-badge ${complaint.severity}">${complaint.severity}</span></td>
        <td><span class="status-badge ${complaint.status.toLowerCase()}">${complaint.status}</span></td>
        <td>${new Date(complaint.createdAt).toLocaleDateString()}</td>
        <td>
            <button class="btn-action btn-view" onclick="viewComplaint(${complaint.id})">
                <i class="fas fa-eye"></i> View
            </button>
        </td>
    `;
    
    return tr;
}

function searchComplaints() {
    const search = document.getElementById('searchComplaints').value.toLowerCase();
    const rows = document.querySelectorAll('#complaintsTableBody tr');
    
    rows.forEach(row => {
        const text = row.textContent.toLowerCase();
        row.style.display = text.includes(search) ? '' : 'none';
    });
}

async function viewComplaint(id) {
    const complaint = complaints.find(c => c.id === id);
    if (!complaint) return;
    
    const modal = document.getElementById('complaintModal');
    const detail = document.getElementById('complaintDetail');
    
    // Build full image URL
    let imageHtml = '';
    if (complaint.imagePath) {
        const imageUrl = complaint.imagePath.startsWith('http') 
            ? complaint.imagePath 
            : window.location.origin + complaint.imagePath;
        imageHtml = `
            <div style="margin-bottom: 1.5rem; border: 1px solid #e2e8f0; border-radius: 8px; padding: 1rem; background: #f8fafc;">
                <h4 style="margin-bottom: 0.5rem;"><i class="fas fa-image"></i> Attached Image</h4>
                <img src="${imageUrl}" style="max-width: 100%; max-height: 300px; border-radius: 8px; cursor: pointer;" 
                     onclick="window.open('${imageUrl}', '_blank')" title="Click to view full size">
            </div>
        `;
    }
    
    // Build location map link
    const mapLink = complaint.latitude && complaint.longitude 
        ? `https://www.google.com/maps?q=${complaint.latitude},${complaint.longitude}`
        : null;
    
    detail.innerHTML = `
        <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 1rem;">
            <h2 style="margin: 0;">${complaint.title}</h2>
            <span class="status-badge ${complaint.status.toLowerCase()}">${complaint.status}</span>
        </div>
        
        <div style="margin-bottom: 1rem;">
            <span class="severity-badge ${complaint.severity}">${complaint.severity}</span>
            <span class="complaint-category" style="margin-left: 0.5rem;">${complaint.category}</span>
        </div>
        
        <div style="margin-bottom: 1.5rem; padding: 1rem; background: #f8fafc; border-radius: 8px;">
            <h4 style="margin-bottom: 0.5rem;">Description</h4>
            <p style="margin: 0; line-height: 1.6;">${complaint.description}</p>
        </div>
        
        ${imageHtml}
        
        <div style="margin-bottom: 1.5rem;">
            <h4 style="margin-bottom: 0.5rem;"><i class="fas fa-map-marker-alt"></i> Location</h4>
            <p style="margin: 0;">${complaint.address || 'Not specified'}</p>
            ${mapLink ? `<a href="${mapLink}" target="_blank" style="color: var(--primary); font-size: 0.9rem;">
                <i class="fas fa-external-link-alt"></i> View on Google Maps
            </a>` : ''}
        </div>
        
        <div style="margin-bottom: 1.5rem; padding: 1rem; background: #f1f5f9; border-radius: 8px;">
            <h4 style="margin-bottom: 0.5rem;"><i class="fas fa-user"></i> Reported By</h4>
            <p style="margin: 0;"><strong>${complaint.user?.fullName || 'Unknown'}</strong></p>
            <p style="margin: 0; color: #64748b; font-size: 0.9rem;">${complaint.user?.phone || 'No phone'}</p>
        </div>
        
        <div style="margin-bottom: 1.5rem;">
            <h4 style="margin-bottom: 0.5rem;"><i class="fas fa-calendar"></i> Submitted</h4>
            <p style="margin: 0; color: #64748b;">${new Date(complaint.createdAt).toLocaleString()}</p>
        </div>
        
        <div style="border-top: 2px solid #e2e8f0; padding-top: 1.5rem; margin-top: 1rem;">
            <h4 style="margin-bottom: 1rem; color: var(--primary);"><i class="fas fa-edit"></i> Update Status</h4>
            <div style="display: flex; flex-wrap: wrap; gap: 0.5rem; align-items: center;">
                <select id="updateStatus" style="padding: 0.75rem; border: 2px solid #e2e8f0; border-radius: 8px; font-size: 1rem;">
                    <option value="PENDING" ${complaint.status === 'PENDING' ? 'selected' : ''}>⏳ Pending</option>
                    <option value="IN_PROGRESS" ${complaint.status === 'IN_PROGRESS' ? 'selected' : ''}>🔄 In Progress</option>
                    <option value="RESOLVED" ${complaint.status === 'RESOLVED' ? 'selected' : ''}>✅ Resolved</option>
                    <option value="REJECTED" ${complaint.status === 'REJECTED' ? 'selected' : ''}>❌ Rejected</option>
                </select>
                <input type="text" id="statusNotes" placeholder="Add admin notes..." 
                       style="flex: 1; min-width: 200px; padding: 0.75rem; border: 2px solid #e2e8f0; border-radius: 8px; font-size: 1rem;">
                <button onclick="updateComplaintStatus(${complaint.id})" 
                        style="padding: 0.75rem 1.5rem; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; border: none; border-radius: 8px; font-weight: 600; cursor: pointer;">
                    <i class="fas fa-save"></i> Update Status
                </button>
            </div>
        </div>
        
        ${complaint.adminNotes ? `<div style="margin-top: 1rem; padding: 1rem; background: #fef3c7; border-left: 4px solid #f59e0b; border-radius: 8px;">
            <h4 style="margin-bottom: 0.5rem;"><i class="fas fa-sticky-note"></i> Previous Admin Notes</h4>
            <p style="margin: 0;">${complaint.adminNotes}</p>
        </div>` : ''}
    `;
    
    modal.style.display = 'block';
}

function closeComplaintModal() {
    document.getElementById('complaintModal').style.display = 'none';
}

async function updateComplaintStatus(id) {
    const status = document.getElementById('updateStatus').value;
    const notes = document.getElementById('statusNotes').value;
    
    // Get admin ID from localStorage
    const adminData = localStorage.getItem('admin');
    const adminId = adminData ? JSON.parse(adminData).adminId : 1;
    
    try {
        const response = await fetch(`${API_BASE_URL}/complaints/${id}/status`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status, notes, adminId })
        });
        
        const data = await response.json();
        
        if (data.success) {
            showToast('Status updated successfully', 'success');
            closeComplaintModal();
            loadComplaints();
            loadStats();
        } else {
            showToast(data.message || 'Update failed', 'error');
        }
    } catch (error) {
        showToast('Network error', 'error');
    }
}

// Alerts
async function handleAlertSubmit(e) {
    e.preventDefault();
    
    if (!currentAdmin) {
        showToast('Please login first', 'error');
        return;
    }
    
    const alertData = {
        adminId: currentAdmin.adminId,
        title: document.getElementById('alertTitle').value,
        message: document.getElementById('alertMessage').value,
        category: document.getElementById('alertCategory').value,
        area: document.getElementById('alertArea').value,
        radiusKm: parseInt(document.getElementById('alertRadius').value)
    };
    
    try {
        const response = await fetch(`${API_BASE_URL}/alerts/create`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(alertData)
        });
        
        const data = await response.json();
        
        if (data.success) {
            document.getElementById('alertForm').reset();
            showToast('Alert sent successfully!', 'success');
            loadAlertsHistory();
        } else {
            showToast(data.message || 'Failed to send alert', 'error');
        }
    } catch (error) {
        showToast('Network error', 'error');
    }
}

async function loadAlertsHistory() {
    try {
        const response = await fetch(`${API_BASE_URL}/alerts/all`);
        const data = await response.json();
        
        const container = document.getElementById('alertsHistoryList');
        container.innerHTML = '';
        
        if (data.alerts) {
            data.alerts.forEach(alert => {
                const item = document.createElement('div');
                item.className = 'activity-item';
                item.innerHTML = `
                    <div style="flex: 1;">
                        <strong>${alert.title}</strong>
                        <span class="status-badge ${alert.category.toLowerCase()}">${alert.category}</span>
                        <p style="margin: 0.5rem 0; font-size: 0.9rem;">${alert.message}</p>
                        <small style="color: #64748b;">
                            ${alert.area} • ${new Date(alert.createdAt).toLocaleDateString()}
                        </small>
                    </div>
                `;
                container.appendChild(item);
            });
        }
    } catch (error) {
        console.error('Error loading alerts:', error);
    }
}

// Analytics
async function loadAnalytics() {
    // Resolution Chart
    const ctx1 = document.getElementById('resolutionChart').getContext('2d');
    new Chart(ctx1, {
        type: 'line',
        data: {
            labels: ['Week 1', 'Week 2', 'Week 3', 'Week 4'],
            datasets: [{
                label: 'Average Resolution Time (hours)',
                data: [48, 42, 36, 30],
                borderColor: '#2563eb',
                tension: 0.4
            }]
        },
        options: {
            responsive: true
        }
    });
    
    // Trends Chart
    const ctx2 = document.getElementById('trendsChart').getContext('2d');
    new Chart(ctx2, {
        type: 'bar',
        data: {
            labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
            datasets: [{
                label: 'New Complaints',
                data: [65, 78, 90, 85, 95, 110],
                backgroundColor: '#2563eb'
            }, {
                label: 'Resolved',
                data: [45, 60, 75, 80, 85, 95],
                backgroundColor: '#22c55e'
            }]
        },
        options: {
            responsive: true
        }
    });
    
    // Summary stats
    document.getElementById('avgResolutionTime').textContent = '36 hours';
    document.getElementById('resolutionRate').textContent = '78%';
}

// Users
async function loadUsers() {
    try {
        const response = await fetch(`${API_BASE_URL}/auth/users`);
        const data = await response.json();
        
        const container = document.getElementById('usersGrid');
        container.innerHTML = '';
        
        if (data.users) {
            data.users.forEach(user => {
                const card = document.createElement('div');
                card.className = 'user-card';
                card.innerHTML = `
                    <h4><i class="fas fa-user-circle"></i> ${user.fullName}</h4>
                    <p><i class="fas fa-envelope"></i> ${user.email}</p>
                    <p><i class="fas fa-phone"></i> ${user.phone}</p>
                    <p><i class="fas fa-map-marker-alt"></i> ${user.city || 'N/A'}</p>
                    <p><i class="fas fa-calendar"></i> Joined: ${new Date(user.createdAt).toLocaleDateString()}</p>
                `;
                container.appendChild(card);
            });
        }
    } catch (error) {
        console.error('Error loading users:', error);
    }
}

function searchUsers() {
    const search = document.getElementById('searchUsers').value.toLowerCase();
    const cards = document.querySelectorAll('.user-card');
    
    cards.forEach(card => {
        const text = card.textContent.toLowerCase();
        card.style.display = text.includes(search) ? '' : 'none';
    });
}

// Utilities
let toastTimeout;
function showToast(message, type = 'info', duration = 3000) {
    const toast = document.getElementById('adminToast');
    toast.textContent = message;
    toast.className = `toast ${type} show`;
    
    // Clear any existing timeout
    if (toastTimeout) clearTimeout(toastTimeout);
    
    toastTimeout = setTimeout(() => {
        toast.classList.remove('show');
    }, duration);
}

function showLoading(show) {
    const loading = document.getElementById('adminLoading');
    if (show) {
        loading.classList.add('show');
    } else {
        loading.classList.remove('show');
    }
}

function animateNumber(elementId, target) {
    const element = document.getElementById(elementId);
    if (!element) return;
    
    let current = 0;
    const increment = target / 30;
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

// ============================================
// MAP VIEW - Fresh Implementation
// ============================================

let complaintMap = null;
let complaintMarkers = [];
let mapInitialized = false;

const statusColors = {
    'PENDING': '#f59e0b',
    'IN_PROGRESS': '#3b82f6',
    'RESOLVED': '#22c55e',
    'REJECTED': '#ef4444'
};

function initMapView() {
    // Small delay to ensure DOM is ready
    setTimeout(() => {
        if (!mapInitialized) {
            createMap();
            mapInitialized = true;
        }
        refreshMap();
    }, 100);
}

function createMap() {
    const mapContainer = document.getElementById('adminMap');
    if (!mapContainer) {
        console.error('Map container not found');
        return;
    }
    
    // Clear any existing content
    mapContainer.innerHTML = '';
    
    // Initialize map centered on India
    complaintMap = L.map('adminMap').setView([20.5937, 78.9629], 5);
    
    // Add OpenStreetMap tile layer
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors',
        maxZoom: 19
    }).addTo(complaintMap);
    
    console.log('Map created successfully');
}

function clearAllMarkers() {
    complaintMarkers.forEach(marker => {
        if (complaintMap.hasLayer(marker)) {
            complaintMap.removeLayer(marker);
        }
    });
    complaintMarkers = [];
}

function refreshMap() {
    if (!complaintMap) {
        console.log('Map not ready yet');
        return;
    }
    
    // Clear existing markers
    clearAllMarkers();
    
    // Get filter values
    const categoryFilter = document.getElementById('mapFilterCategory')?.value || '';
    const statusFilter = document.getElementById('mapFilterStatus')?.value || '';
    
    // Filter complaints
    let filtered = complaints || [];
    
    if (categoryFilter) {
        filtered = filtered.filter(c => c.category === categoryFilter);
    }
    
    if (statusFilter) {
        filtered = filtered.filter(c => c.status === statusFilter);
    }
    
    // Only show complaints with valid coordinates
    const validComplaints = filtered.filter(c => {
        const lat = parseFloat(c.latitude);
        const lng = parseFloat(c.longitude);
        return !isNaN(lat) && !isNaN(lng) && lat !== 0 && lng !== 0;
    });
    
    // Update count display
    const countElement = document.getElementById('mapComplaintCount');
    if (countElement) {
        countElement.textContent = `${validComplaints.length} complaint${validComplaints.length !== 1 ? 's' : ''} shown on map`;
    }
    
    if (validComplaints.length === 0) {
        console.log('No complaints with valid coordinates to display');
        return;
    }
    
    // Add markers for each complaint
    validComplaints.forEach(complaint => {
        const lat = parseFloat(complaint.latitude);
        const lng = parseFloat(complaint.longitude);
        const color = statusColors[complaint.status] || '#64748b';
        
        // Create circle marker
        const marker = L.circleMarker([lat, lng], {
            radius: 12,
            fillColor: color,
            color: '#ffffff',
            weight: 3,
            opacity: 1,
            fillOpacity: 0.85
        }).addTo(complaintMap);
        
        // Create popup content
        const popupContent = `
            <div style="min-width: 220px; font-family: sans-serif;">
                <h4 style="margin: 0 0 8px 0; font-size: 1.1rem; color: #1e293b;">${complaint.title}</h4>
                <div style="margin-bottom: 8px;">
                    <span style="display: inline-block; padding: 2px 8px; border-radius: 4px; font-size: 0.75rem; font-weight: 600; background: ${color}20; color: ${color};">
                        ${complaint.status}
                    </span>
                    <span style="display: inline-block; padding: 2px 8px; border-radius: 4px; font-size: 0.75rem; background: #e2e8f0; color: #475569; margin-left: 4px;">
                        ${complaint.category}
                    </span>
                </div>
                <p style="margin: 0 0 8px 0; font-size: 0.9rem; color: #64748b; line-height: 1.4;">
                    ${complaint.address || 'No address provided'}
                </p>
                <p style="margin: 0 0 12px 0; font-size: 0.8rem; color: #94a3b8;">
                    <i class="fas fa-user"></i> ${complaint.user?.fullName || 'Unknown'} • 
                    ${new Date(complaint.createdAt).toLocaleDateString()}
                </p>
                <button onclick="viewComplaint(${complaint.id})" 
                        style="width: 100%; padding: 8px; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); 
                               color: white; border: none; border-radius: 6px; cursor: pointer; font-weight: 600;">
                    <i class="fas fa-eye"></i> View Details
                </button>
            </div>
        `;
        
        marker.bindPopup(popupContent);
        complaintMarkers.push(marker);
    });
    
    // Fit map to show all markers with padding
    if (complaintMarkers.length > 0) {
        const group = L.featureGroup(complaintMarkers);
        complaintMap.fitBounds(group.getBounds().pad(0.15));
    }
    
    console.log(`Added ${complaintMarkers.length} markers to map`);
}

function resetMapView() {
    if (!complaintMap) return;
    
    // Reset filters
    document.getElementById('mapFilterCategory').value = '';
    document.getElementById('mapFilterStatus').value = '';
    
    // Refresh map with all complaints
    refreshMap();
    
    // Reset to India view if no markers
    if (complaintMarkers.length === 0) {
        complaintMap.setView([20.5937, 78.9629], 5);
    }
}

// ============================================
// SUPERADMIN - Admin Verification Functions
// ============================================

async function loadPendingApprovals() {
    if (!currentAdmin || currentAdmin.role !== 'SUPER_ADMIN') return;
    
    try {
        const response = await fetch(`${API_BASE_URL}/auth/admin/pending`);
        const data = await response.json();
        
        if (data.success) {
            const pendingAdmins = data.admins || [];
            renderPendingApprovals(pendingAdmins);
            
            // Update badge
            const badge = document.getElementById('approvalBadge');
            if (badge) {
                badge.textContent = pendingAdmins.length;
                badge.style.display = pendingAdmins.length > 0 ? 'inline-block' : 'none';
            }
        }
    } catch (error) {
        console.error('Error loading pending approvals:', error);
    }
}

function renderPendingApprovals(admins) {
    const container = document.getElementById('approvalsList');
    if (!container) return;
    
    if (admins.length === 0) {
        container.innerHTML = `
            <div class="empty-state" style="text-align: center; padding: 3rem;">
                <i class="fas fa-check-circle" style="font-size: 3rem; color: #22c55e; margin-bottom: 1rem;"></i>
                <p style="color: #64748b; font-size: 1.1rem;">No pending verifications</p>
                <small style="color: #94a3b8;">All authority registrations have been processed</small>
            </div>
        `;
        return;
    }
    
    container.innerHTML = admins.map(admin => `
        <div class="approval-card" style="background: white; border-radius: 8px; padding: 1.5rem; margin-bottom: 1rem; box-shadow: 0 1px 3px rgba(0,0,0,0.1); border-left: 4px solid #f59e0b;">
            <div style="display: flex; justify-content: space-between; align-items: flex-start; flex-wrap: wrap; gap: 1rem;">
                <div>
                    <h4 style="margin: 0 0 0.5rem 0; color: #1e293b;">
                        <i class="fas fa-user-shield"></i> ${admin.fullName}
                    </h4>
                    <p style="margin: 0.25rem 0; color: #64748b; font-size: 0.9rem;">
                        <i class="fas fa-at"></i> ${admin.username}
                    </p>
                    <p style="margin: 0.25rem 0; color: #64748b; font-size: 0.9rem;">
                        <i class="fas fa-envelope"></i> ${admin.email}
                    </p>
                    <p style="margin: 0.25rem 0; color: #64748b; font-size: 0.9rem;">
                        <i class="fas fa-building"></i> ${admin.department}
                    </p>
                    <small style="color: #94a3b8;">
                        <i class="fas fa-clock"></i> Registered: ${new Date(admin.createdAt).toLocaleDateString()}
                    </small>
                </div>
                <div style="display: flex; gap: 0.5rem;">
                    <button onclick="verifyAdmin(${admin.id})" class="btn-approve" style="padding: 0.5rem 1rem; background: #22c55e; color: white; border: none; border-radius: 6px; cursor: pointer; font-weight: 600;">
                        <i class="fas fa-check"></i> Verify
                    </button>
                    <button onclick="rejectAdmin(${admin.id})" class="btn-reject" style="padding: 0.5rem 1rem; background: #ef4444; color: white; border: none; border-radius: 6px; cursor: pointer; font-weight: 600;">
                        <i class="fas fa-times"></i> Reject
                    </button>
                </div>
            </div>
        </div>
    `).join('');
}

async function verifyAdmin(adminId) {
    if (!currentAdmin || currentAdmin.role !== 'SUPER_ADMIN') {
        showToast('Unauthorized. Superadmin access required.', 'error');
        return;
    }
    
    if (!confirm('Are you sure you want to verify this admin? They will be able to access the admin dashboard immediately.')) {
        return;
    }
    
    try {
        const response = await fetch(`${API_BASE_URL}/auth/admin/verify/${adminId}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ superadminId: currentAdmin.adminId })
        });
        
        const data = await response.json();
        
        if (data.success) {
            showToast('Admin verified successfully!', 'success');
            loadPendingApprovals();
        } else {
            showToast(data.message || 'Verification failed', 'error');
        }
    } catch (error) {
        showToast('Network error. Please try again.', 'error');
    }
}

async function rejectAdmin(adminId) {
    if (!currentAdmin || currentAdmin.role !== 'SUPER_ADMIN') {
        showToast('Unauthorized. Superadmin access required.', 'error');
        return;
    }
    
    if (!confirm('Are you sure you want to reject this admin registration? This action cannot be undone.')) {
        return;
    }
    
    try {
        const response = await fetch(`${API_BASE_URL}/auth/admin/reject/${adminId}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ superadminId: currentAdmin.adminId })
        });
        
        const data = await response.json();
        
        if (data.success) {
            showToast('Admin registration rejected and removed.', 'success');
            loadPendingApprovals();
        } else {
            showToast(data.message || 'Rejection failed', 'error');
        }
    } catch (error) {
        showToast('Network error. Please try again.', 'error');
    }
}
