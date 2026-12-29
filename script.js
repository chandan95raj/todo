const STORAGE_KEY = 'taskflow_tasks_v1';
const THEME_KEY = 'taskflow_theme';

let tasks = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
let currentView = 'all';
let currentCategory = 'all';
let searchQuery = '';
let draggedId = null;
let editingTaskId = null;
let deletingTaskId = null;

// Elements
const taskList = document.getElementById('task-list');
const emptyState = document.getElementById('empty-state');
const taskForm = document.getElementById('quick-add-form');
const taskInput = document.getElementById('task-input');
const taskCategory = document.getElementById('task-category');
const taskPriority = document.getElementById('task-priority');
const taskDue = document.getElementById('task-due');
const searchInput = document.getElementById('search-input');
const clearSearchBtn = document.getElementById('clear-search');
const viewTitle = document.getElementById('view-title');
const dateSubtitle = document.getElementById('date-subtitle');
const progressText = document.getElementById('progress-text');
const progressPercent = document.getElementById('progress-percent');
const progressFill = document.getElementById('progress-fill');
const toastEl = document.getElementById('toast');

// Modal Elements
const editModal = document.getElementById('edit-modal');
const editForm = document.getElementById('edit-task-form');
const editText = document.getElementById('edit-task-text');
const editCategory = document.getElementById('edit-task-category');
const editPriority = document.getElementById('edit-task-priority');
const editDue = document.getElementById('edit-task-due');
const editCancelBtn = document.getElementById('edit-cancel-btn');

const deleteModal = document.getElementById('delete-modal');
const deletePreview = document.getElementById('delete-task-preview');
const deleteCancelBtn = document.getElementById('delete-cancel-btn');
const deleteConfirmBtn = document.getElementById('delete-confirm-btn');

// Init Date & Theme
const todayStr = new Date().toISOString().split('T')[0];
taskDue.value = todayStr;
dateSubtitle.textContent = new Date().toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
});

const savedTheme = localStorage.getItem(THEME_KEY) || 'light';
document.documentElement.setAttribute('data-theme', savedTheme);
updateThemeIcon(savedTheme);

function updateThemeIcon(theme) {
    const icon = document.getElementById('theme-icon');
    icon.setAttribute('data-lucide', theme === 'dark' ? 'sun' : 'moon');
    lucide.createIcons();
}

document.getElementById('theme-toggle').addEventListener('click', () => {
    const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem(THEME_KEY, next);
    updateThemeIcon(next);
});

// Helpers
function saveTasks() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    setTimeout(() => toastEl.classList.remove('show'), 2200);
}

function updateCounts() {
    const all = tasks.length;
    const completed = tasks.filter((t) => t.completed).length;
    const active = all - completed;
    const today = tasks.filter((t) => t.due === todayStr && !t.completed).length;

    document.getElementById('count-all').textContent = all;
    document.getElementById('count-today').textContent = today;
    document.getElementById('count-active').textContent = active;
    document.getElementById('count-completed').textContent = completed;

    const pct = all ? Math.round((completed / all) * 100) : 0;
    progressText.textContent = `${completed} of ${all} tasks done`;
    progressPercent.textContent = `${pct}%`;
    progressFill.style.width = `${pct}%`;
}

// Render Tasks
function render() {
    updateCounts();

    const filtered = tasks.filter((t) => {
        if (currentView === 'active' && t.completed) return false;
        if (currentView === 'completed' && !t.completed) return false;
        if (currentView === 'today' && t.due !== todayStr) return false;
        if (currentCategory !== 'all' && t.category !== currentCategory) return false;
        if (searchQuery && !t.text.toLowerCase().includes(searchQuery.toLowerCase())) return false;
        return true;
    });

    taskList.innerHTML = '';

    if (filtered.length === 0) {
        emptyState.hidden = false;
        return;
    }

    emptyState.hidden = true;

    filtered.forEach((task) => {
        const li = document.createElement('li');
        li.className = `task-item priority-${task.priority} ${task.completed ? 'completed' : ''}`;
        li.draggable = true;
        li.dataset.id = task.id;

        li.innerHTML = `
      <button class="check-btn" data-action="toggle" aria-label="Mark complete">
        ${task.completed ? '<i data-lucide="check" style="width:14px;height:14px"></i>' : ''}
      </button>
      <div class="task-body">
        <div class="task-text">${escapeHtml(task.text)}</div>
        <div class="task-meta">
          <span class="tag">${task.category}</span>
          <span class="due-tag">
            <i data-lucide="calendar" style="width:12px;height:12px"></i>
            ${task.due || 'No date'}
          </span>
        </div>
      </div>
      <div class="task-actions">
        <button class="action-btn" data-action="edit" title="Edit">
          <i data-lucide="pencil" style="width:15px;height:15px"></i>
        </button>
        <button class="action-btn delete" data-action="delete" title="Delete">
          <i data-lucide="trash-2" style="width:15px;height:15px"></i>
        </button>
      </div>
    `;

        // Drag & Drop Events
        li.addEventListener('dragstart', () => {
            draggedId = task.id;
            li.classList.add('dragging');
        });
        li.addEventListener('dragend', () => li.classList.remove('dragging'));
        li.addEventListener('dragover', (e) => e.preventDefault());
        li.addEventListener('drop', () => {
            if (!draggedId || draggedId === task.id) return;
            const fromIndex = tasks.findIndex((t) => t.id === draggedId);
            const toIndex = tasks.findIndex((t) => t.id === task.id);
            const [moved] = tasks.splice(fromIndex, 1);
            tasks.splice(toIndex, 0, moved);
            saveTasks();
            render();
        });

        taskList.appendChild(li);
    });

    lucide.createIcons();
}

function escapeHtml(str) {
    return str.replace(/[&<>"']/g, (m) => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    }[m]));
}

// Modal Controls
function openEditModal(task) {
    editingTaskId = task.id;
    editText.value = task.text;
    editCategory.value = task.category;
    editPriority.value = task.priority;
    editDue.value = task.due || '';
    editModal.hidden = false;
    lucide.createIcons();
    setTimeout(() => editText.focus(), 50);
}

function closeEditModal() {
    editModal.hidden = true;
    editingTaskId = null;
}

function openDeleteModal(task) {
    deletingTaskId = task.id;
    deletePreview.textContent = `"${task.text}" will be permanently removed.`;
    deleteModal.hidden = false;
    lucide.createIcons();
}

function closeDeleteModal() {
    deleteModal.hidden = true;
    deletingTaskId = null;
}

// Add Task
taskForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const text = taskInput.value.trim();
    if (!text) return;

    tasks.unshift({
        id: Date.now().toString(),
        text,
        category: taskCategory.value,
        priority: taskPriority.value,
        due: taskDue.value,
        completed: false,
    });

    taskInput.value = '';
    saveTasks();
    render();
    showToast('Task added!');
});

// Task Actions (Toggle, Edit Modal, Delete Modal)
taskList.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-action]');
    if (!btn) return;
    const id = btn.closest('.task-item').dataset.id;
    const task = tasks.find((t) => t.id === id);
    if (!task) return;

    const action = btn.dataset.action;
    if (action === 'toggle') {
        task.completed = !task.completed;
        saveTasks();
        render();
    } else if (action === 'edit') {
        openEditModal(task);
    } else if (action === 'delete') {
        openDeleteModal(task);
    }
});

// Edit Submit & Cancel
editForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const updatedText = editText.value.trim();
    if (!updatedText || !editingTaskId) return;

    tasks = tasks.map((t) =>
        t.id === editingTaskId
            ? {
                ...t,
                text: updatedText,
                category: editCategory.value,
                priority: editPriority.value,
                due: editDue.value,
            }
            : t
    );

    saveTasks();
    render();
    closeEditModal();
    showToast('Task updated');
});

editCancelBtn.addEventListener('click', closeEditModal);
editModal.addEventListener('click', (e) => {
    if (e.target === editModal) closeEditModal();
});

// Delete Confirm & Cancel
deleteConfirmBtn.addEventListener('click', () => {
    if (!deletingTaskId) return;
    tasks = tasks.filter((t) => t.id !== deletingTaskId);
    saveTasks();
    render();
    closeDeleteModal();
    showToast('Task deleted');
});

deleteCancelBtn.addEventListener('click', closeDeleteModal);
deleteModal.addEventListener('click', (e) => {
    if (e.target === deleteModal) closeDeleteModal();
});

document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        if (!editModal.hidden) closeEditModal();
        if (!deleteModal.hidden) closeDeleteModal();
    }
});

// View Navigation (Desktop & Mobile)
const viewTitles = {
    all: 'All Tasks',
    today: 'Today',
    active: 'Pending Tasks',
    completed: 'Completed',
};

document.querySelectorAll('[data-view]').forEach((btn) => {
    btn.addEventListener('click', () => {
        currentView = btn.dataset.view;
        viewTitle.textContent = viewTitles[currentView];
        document.querySelectorAll('[data-view]').forEach((el) =>
            el.classList.toggle('active', el.dataset.view === currentView)
        );
        render();
    });
});

// Category Filter (Desktop & Mobile)
document.querySelectorAll('[data-category]').forEach((chip) => {
    chip.addEventListener('click', () => {
        currentCategory = chip.dataset.category;
        document.querySelectorAll('[data-category]').forEach((el) =>
            el.classList.toggle('active', el.dataset.category === currentCategory)
        );
        render();
    });
});

// Search
searchInput.addEventListener('input', () => {
    searchQuery = searchInput.value.trim();
    clearSearchBtn.hidden = !searchQuery;
    render();
});

clearSearchBtn.addEventListener('click', () => {
    searchInput.value = '';
    searchQuery = '';
    clearSearchBtn.hidden = true;
    render();
});

// Mobile FAB focuses input smoothly
document.getElementById('fab-add').addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setTimeout(() => taskInput.focus(), 250);
});

// Share List
function shareList() {
    if (!tasks.length) return showToast('No tasks to share');
    const lines = tasks.map((t) => `${t.completed ? '✅' : '⬜'} ${t.text} (${t.category})`);
    const text = `My To-Do List:\n\n${lines.join('\n')}`;

    if (navigator.share) {
        navigator.share({ title: 'My To-Do List', text }).catch(() => { });
    } else {
        navigator.clipboard.writeText(text).then(() => showToast('List copied to clipboard!'));
    }
}

document.getElementById('btn-share').addEventListener('click', shareList);
document.getElementById('btn-share-mobile').addEventListener('click', shareList);

// Export Backup
function exportBackup() {
    const blob = new Blob([JSON.stringify(tasks, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `taskflow-backup-${todayStr}.json`;
    a.click();
    showToast('Backup downloaded!');
}

document.getElementById('btn-export').addEventListener('click', exportBackup);
document.getElementById('btn-backup-mobile').addEventListener('click', exportBackup);

// Import Backup
document.getElementById('import-file').addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
        try {
            const data = JSON.parse(reader.result);
            if (Array.isArray(data)) {
                tasks = data;
                saveTasks();
                render();
                showToast('Backup restored!');
            }
        } catch {
            showToast('Invalid backup file');
        }
    };
    reader.readAsText(file);
    e.target.value = '';
});

const host = location.hostname;
document.getElementById('dev-name').textContent =
    host === 'codeswithchandan.com' || host.endsWith('.codeswithchandan.com')
        ? 'Codes With Chandan'
        : 'Chandan Raj';

// Initial Render
render();