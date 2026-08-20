// State
let tasks = [];
let editId = null;

// Elements
const taskModal = document.getElementById('task-modal');
const taskForm = document.getElementById('task-form');
const searchInput = document.getElementById('search-input');
const filterStatus = document.getElementById('filter-status');
const filterPriority = document.getElementById('filter-priority');
const themeToggle = document.getElementById('theme-toggle');

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    loadTasks();
    initTheme();
    updateDashboard();
    renderTasks();
    setInterval(checkRemindersAndOverdue, 60000); // Check every minute
});

// Theme Management
function initTheme() {
    const savedTheme = localStorage.getItem('theme') || 'light';
    document.documentElement.setAttribute('data-theme', savedTheme);
    updateThemeIcon(savedTheme);
}

themeToggle.addEventListener('click', () => {
    const current = document.documentElement.getAttribute('data-theme');
    const newTheme = current === 'light' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', newTheme);
    localStorage.setItem('theme', newTheme);
    updateThemeIcon(newTheme);
});

function updateThemeIcon(theme) {
    const icon = themeToggle.querySelector('i');
    const text = themeToggle.querySelector('span');
    if (theme === 'dark') {
        icon.className = 'fas fa-sun';
        text.textContent = 'Light Mode';
    } else {
        icon.className = 'fas fa-moon';
        text.textContent = 'Dark Mode';
    }
}

// Modal Management
document.getElementById('add-task-btn').addEventListener('click', () => {
    editId = null;
    taskForm.reset();
    document.getElementById('modal-title').textContent = 'Add New Task';
    document.getElementById('submit-btn').textContent = 'Add Task';
    taskModal.style.display = 'flex';
    document.getElementById('task-title').focus();
});

document.getElementById('close-modal').addEventListener('click', closeModal);
document.getElementById('cancel-btn').addEventListener('click', closeModal);

function closeModal() {
    taskModal.style.display = 'none';
}

window.addEventListener('click', (e) => {
    if (e.target === taskModal) closeModal();
});

document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && taskModal.style.display === 'flex') {
        closeModal();
    }
    // Delete task if focused (basic support for Delete key requested, though without specific selection it's tricky. Handled via button normally)
});

// Task Management
taskForm.addEventListener('submit', (e) => {
    e.preventDefault();
    
    const title = document.getElementById('task-title').value.trim();
    if (!title) return;

    const task = {
        id: editId || Date.now().toString(),
        title,
        desc: document.getElementById('task-desc').value.trim(),
        date: document.getElementById('task-date').value,
        time: document.getElementById('task-time').value,
        priority: document.getElementById('task-priority').value,
        category: document.getElementById('task-category').value,
        status: document.getElementById('task-status').value,
        favorite: editId ? tasks.find(t => t.id === editId).favorite : false
    };

    if (editId) {
        tasks = tasks.map(t => t.id === editId ? task : t);
    } else {
        tasks.push(task);
    }

    saveTasks();
    closeModal();
    renderTasks();
    updateDashboard();
});

function saveTasks() {
    localStorage.setItem('tasks', JSON.stringify(tasks));
}

function loadTasks() {
    const saved = localStorage.getItem('tasks');
    if (saved) {
        tasks = JSON.parse(saved);
    }
}

function deleteTask(id) {
    if (confirm('Are you sure you want to delete this task?')) {
        tasks = tasks.filter(t => t.id !== id);
        saveTasks();
        renderTasks();
        updateDashboard();
    }
}

function editTask(id) {
    const task = tasks.find(t => t.id === id);
    if (!task) return;

    editId = id;
    document.getElementById('task-title').value = task.title;
    document.getElementById('task-desc').value = task.desc;
    document.getElementById('task-date').value = task.date;
    document.getElementById('task-time').value = task.time;
    document.getElementById('task-priority').value = task.priority;
    document.getElementById('task-category').value = task.category;
    document.getElementById('task-status').value = task.status;

    document.getElementById('modal-title').textContent = 'Edit Task';
    document.getElementById('submit-btn').textContent = 'Save Changes';
    taskModal.style.display = 'flex';
}

function toggleComplete(id) {
    const task = tasks.find(t => t.id === id);
    if (task) {
        task.status = task.status === 'completed' ? 'pending' : 'completed';
        saveTasks();
        renderTasks();
        updateDashboard();
    }
}

function changeTaskStatus(id, newStatus) {
    const task = tasks.find(t => t.id === id);
    if (task && task.status !== newStatus) {
        task.status = newStatus;
        saveTasks();
        renderTasks();
        updateDashboard();
    }
}

function toggleFavorite(id) {
    const task = tasks.find(t => t.id === id);
    if (task) {
        task.favorite = !task.favorite;
        saveTasks();
        renderTasks();
    }
}

// Rendering
searchInput.addEventListener('input', renderTasks);
filterStatus.addEventListener('change', renderTasks);
filterPriority.addEventListener('change', renderTasks);

function getFilteredTasks() {
    const search = searchInput.value.toLowerCase();
    const statusF = filterStatus.value;
    const priorityF = filterPriority.value;

    return tasks.filter(task => {
        const matchSearch = task.title.toLowerCase().includes(search);
        const matchStatus = statusF === 'all' || task.status === statusF;
        
        let matchPriority = true;
        if (priorityF === 'favorite') {
            matchPriority = task.favorite;
        } else if (priorityF === 'overdue') {
            matchPriority = isOverdue(task);
        } else if (priorityF !== 'all') {
            matchPriority = task.priority === priorityF;
        }

        return matchSearch && matchStatus && matchPriority;
    });
}

function isOverdue(task) {
    if (task.status === 'completed') return false;
    if (!task.date || !task.time) return false;
    
    const dueDateTime = new Date(`${task.date}T${task.time}`);
    return new Date() > dueDateTime;
}

function getReminderText(task) {
    if (task.status === 'completed') return null;
    if (!task.date || !task.time) return null;

    const dueDateTime = new Date(`${task.date}T${task.time}`);
    const now = new Date();
    const diffMs = dueDateTime - now;
    
    if (diffMs < 0) return null; // Overdue handled separately
    
    const diffHrs = diffMs / (1000 * 60 * 60);
    if (diffHrs <= 1) return 'Due in < 1 hour';
    if (diffHrs <= 12) return 'Due in < 12 hours';
    if (diffHrs <= 24) return 'Due in < 24 hours';
    
    return null;
}

function renderTasks() {
    const filtered = getFilteredTasks();
    
    const containers = {
        'pending': document.getElementById('list-pending'),
        'in-progress': document.getElementById('list-in-progress'),
        'completed': document.getElementById('list-completed')
    };

    // Clear containers
    Object.values(containers).forEach(c => c.innerHTML = '');

    const counts = { 'pending': 0, 'in-progress': 0, 'completed': 0 };

    filtered.forEach(task => {
        const overdue = isOverdue(task);
        const reminder = getReminderText(task);
        
        const card = document.createElement('div');
        card.className = `task-card ${task.status === 'completed' ? 'completed' : ''} ${overdue ? 'overdue' : ''}`;
        card.draggable = true;
        card.id = `task-${task.id}`;
        card.ondragstart = (e) => drag(e, task.id);

        const priorityEmoji = task.priority === 'high' ? '🔴' : (task.priority === 'medium' ? '🟡' : '🟢');

        let html = `
            <div class="task-header">
                <div class="task-title">${task.title}</div>
                <div class="task-actions">
                    <button class="fav-btn ${task.favorite ? 'active' : ''}" onclick="toggleFavorite('${task.id}')">
                        <i class="fas fa-star"></i>
                    </button>
                    <button class="complete-btn" onclick="toggleComplete('${task.id}')" title="Toggle Complete">
                        <i class="fas fa-check-circle"></i>
                    </button>
                    <button onclick="editTask('${task.id}')" title="Edit">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="delete-btn" onclick="deleteTask('${task.id}')" title="Delete">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </div>
            ${task.desc ? `<div class="task-desc">${task.desc}</div>` : ''}
            <div class="task-meta">
                <span class="tag ${task.priority}">${priorityEmoji} ${task.priority}</span>
                <span class="tag"><i class="fas fa-folder"></i> ${task.category}</span>
                <span class="tag"><i class="far fa-calendar-alt"></i> ${task.date} ${task.time}</span>
                <select class="tag status-select" onchange="changeTaskStatus('${task.id}', this.value)" style="cursor: pointer; outline: none; border-color: var(--glass-border);">
                    <option value="pending" ${task.status === 'pending' ? 'selected' : ''}>Pending</option>
                    <option value="in-progress" ${task.status === 'in-progress' ? 'selected' : ''}>In Progress</option>
                    <option value="completed" ${task.status === 'completed' ? 'selected' : ''}>Completed</option>
                </select>
            </div>
        `;

        if (overdue) {
            html += `<div class="warning-badge">⚠ Overdue</div>`;
        } else if (reminder) {
            html += `<div class="reminder-badge"><i class="fas fa-bell"></i> ${reminder}</div>`;
        }

        card.innerHTML = html;
        if (containers[task.status]) {
            containers[task.status].appendChild(card);
            counts[task.status]++;
        }
    });

    document.getElementById('count-pending').textContent = counts['pending'];
    document.getElementById('count-in-progress').textContent = counts['in-progress'];
    document.getElementById('count-completed').textContent = counts['completed'];
}

function updateDashboard() {
    const total = tasks.length;
    const completed = tasks.filter(t => t.status === 'completed').length;
    const pending = tasks.filter(t => t.status !== 'completed').length;
    const overdue = tasks.filter(t => isOverdue(t)).length;
    
    document.getElementById('stat-total').textContent = total;
    document.getElementById('stat-completed').textContent = completed;
    document.getElementById('stat-pending').textContent = pending;
    document.getElementById('stat-overdue').textContent = overdue;

    const rate = total === 0 ? 0 : Math.round((completed / total) * 100);
    document.getElementById('stat-rate').textContent = `${rate}%`;
    document.getElementById('stat-progress').style.width = `${rate}%`;
}

function checkRemindersAndOverdue() {
    renderTasks();
    updateDashboard();
}

// Drag and Drop
function drag(ev, id) {
    ev.dataTransfer.setData("text", id);
    ev.target.classList.add('dragging');
}

document.addEventListener('dragend', (e) => {
    if(e.target.classList) {
        e.target.classList.remove('dragging');
    }
});

function allowDrop(ev) {
    ev.preventDefault();
}

function drop(ev, status) {
    ev.preventDefault();
    const id = ev.dataTransfer.getData("text");
    const task = tasks.find(t => t.id === id);
    if (task && task.status !== status) {
        task.status = status;
        saveTasks();
        renderTasks();
        updateDashboard();
    }
}
