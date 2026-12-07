import { supabase } from './supabase.js';
import { refreshNotificationsPanel } from './notifications.js';

const DARK_MODE_STORAGE_KEY = 'app_dark_mode';
const WEEKDAY_ORDER = [1, 2, 3, 4, 5, 6, 0];

// --- CONSTANTES DE COLORES, DÍAS Y MESES ---
const TASK_COLORS = {
    blanco: { bg: '#ffffff', text: '#333333', border: '#cccccc' },
    negro: { bg: '#212529', text: '#ffffff', border: '#111416' },
    gris: { bg: '#6c757d', text: '#ffffff', border: '#545b62' },
    marron: { bg: '#854d0e', text: '#ffffff', border: '#713f12' },
    rojo: { bg: '#dc3545', text: '#ffffff', border: '#bd2130' },
    naranja: { bg: '#fd7e14', text: '#ffffff', border: '#e86a02' },
    amarillo: { bg: '#ffc107', text: '#212529', border: '#d39e00' },
    verde: { bg: '#28a745', text: '#ffffff', border: '#1e7e34' },
    'verde oscuro': { bg: '#155724', text: '#ffffff', border: '#0f3d19' },
    azul: { bg: '#007bff', text: '#ffffff', border: '#0056b3' },
    'azul oscuro': { bg: '#004085', text: '#ffffff', border: '#002752' },
    morado: { bg: '#6f42c1', text: '#ffffff', border: '#59339d' },
    rosa: { bg: '#e83e8c', text: '#ffffff', border: '#d91a72' }
};

const WEEKDAY_SHORT_NAMES = { 1: 'L', 2: 'M', 3: 'X', 4: 'J', 5: 'V', 6: 'S', 0: 'D' };
const MONTH_NAMES = [
    'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
    'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
];

// --- REFERENCIAS AL DOM ---
const userNameSpan = document.getElementById('user-name');
const logoutBtn = document.getElementById('logout-btn');
const profileTrigger = document.getElementById('profile-trigger');
const profileDropdown = document.getElementById('profile-dropdown');
const toastNotification = document.getElementById('toast-notification');

const createTaskForm = document.getElementById('create-task-form');
const taskTitleInput = document.getElementById('task-title');
const taskDescInput = document.getElementById('task-desc');
const taskDateInput = document.getElementById('task-date');
const taskListContainer = document.getElementById('task-list');

const userNotesTextarea = document.getElementById('user-notes-textarea');
const saveNotesBtn = document.getElementById('save-notes-btn');
const notesStatusSpan = document.getElementById('notes-status');

const openFilesModalBtn = document.getElementById('open-files-modal-btn');
const filesCountDisplay = document.getElementById('files-count-display');
const taskFilesModal = document.getElementById('task-files-modal');
const taskFileInput = document.getElementById('task-file-input');
const modalSelectedFilesList = document.getElementById('modal-selected-files-list');
const cancelFilesModalBtn = document.getElementById('cancel-files-modal-btn');
const acceptFilesModalBtn = document.getElementById('accept-files-modal-btn');
const triggerSelectFileBtn = document.getElementById('trigger-select-file-btn');

const openRecurrenceModalBtn = document.getElementById('open-recurrence-modal-btn');
const taskRecurrenceInput = document.getElementById('task-recurrence-value');
const taskRecurrencePreviewText = document.getElementById('task-recurrence-preview-text');
const recurrenceModal = document.getElementById('recurrence-modal');
const modalRecurrenceSelect = document.getElementById('modal-recurrence-select');
const modalWeeklyDaysPanel = document.getElementById('modal-weekly-days-panel');
const cancelRecurrenceBtn = document.getElementById('cancel-recurrence-btn');
const saveRecurrenceBtn = document.getElementById('save-recurrence-btn');

const searchTaskInput = document.getElementById('search-task');
const filterFileSelect = document.getElementById('filter-file');
const filterDateInput = document.getElementById('filter-date');
const clearFiltersBtn = document.getElementById('clear-filters-btn');

const taskTagTrigger = document.getElementById('task-tag-trigger');
const taskTagDropdown = document.getElementById('task-tag-dropdown');
const taskTagInput = document.getElementById('task-tag-value');
const taskTagPreviewDot = document.getElementById('task-tag-preview-dot');
const taskTagPreviewText = document.getElementById('task-tag-preview-text');

const filterTagTrigger = document.getElementById('filter-tag-trigger');
const filterTagDropdown = document.getElementById('filter-tag-dropdown');
const filterTagInput = document.getElementById('filter-tag-value');
const filterTagPreviewText = document.getElementById('filter-tag-preview-text');

const createTagModal = document.getElementById('create-tag-modal');
const createTagForm = document.getElementById('create-tag-form');
const newTagNameInput = document.getElementById('new-tag-name');
const newTagColorGrid = document.getElementById('new-tag-color-grid');
const newTagColorInput = document.getElementById('new-tag-color-value');
const cancelCreateTagBtn = document.getElementById('cancel-create-tag-btn');
const saveNewTagBtn = document.getElementById('save-new-tag-btn');

const deleteTagModal = document.getElementById('delete-tag-modal');
const confirmDeleteTagBtn = document.getElementById('confirm-delete-tag-btn');
const cancelDeleteTagBtn = document.getElementById('cancel-delete-tag-btn');

const calendarGrid = document.getElementById('calendar-grid');
const calendarMonthName = document.getElementById('calendar-month-name');
const calendarYearInput = document.getElementById('calendar-year-input');
const prevMonthBtn = document.getElementById('prev-month-btn');
const nextMonthBtn = document.getElementById('next-month-btn');

const deleteModal = document.getElementById('delete-modal');
const confirmDeleteBtn = document.getElementById('confirm-delete-btn');
const cancelDeleteBtn = document.getElementById('cancel-delete-btn');

// --- ESTADO DE LA APLICACIÓN ---
let currentUserId = null;
let allTasks = [];
let userTags = [];
let savedNotesValue = '';
let confirmedPendingFiles = [];
let tempPendingFiles = [];
let editingTaskForFiles = null;
let savedWeeklyDays = [];
let tempWeeklyDays = [];
let currentCalendarDate = new Date();
let tagToDeleteId = null;
let taskToDelete = null;

// --- UTILIDADES GENERALES Y FECHAS ---
function getSavedDarkMode() {
    return localStorage.getItem(DARK_MODE_STORAGE_KEY) === 'true';
}

function applyDarkMode(enabled) {
    document.body.classList.toggle('dark-mode', Boolean(enabled));
}

function showToast(message, type) {
    toastNotification.textContent = message;
    toastNotification.className = `toast show ${type}`;
    setTimeout(() => toastNotification.classList.remove('show'), 3500);
}

function parseLocalDate(dateStr) {
    const [y, m, d] = dateStr.split('-').map(Number);
    return new Date(y, m - 1, d);
}

function formatLocalDate(dateObj) {
    const y = dateObj.getFullYear();
    const m = String(dateObj.getMonth() + 1).padStart(2, '0');
    const d = String(dateObj.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
}

function isLeapYear(year) {
    return (year % 4 === 0 && year % 100 !== 0) || (year % 400 === 0);
}

function addDays(dateStr, days) {
    const d = parseLocalDate(dateStr);
    d.setDate(d.getDate() + days);
    return formatLocalDate(d);
}

function getNextWeeklyDate(fromDateStr, selectedDays, inclusive = false) {
    if (!selectedDays?.length) return fromDateStr;
    const base = parseLocalDate(fromDateStr);
    for (let offset = inclusive ? 0 : 1; offset <= 7; offset++) {
        const candidate = new Date(base);
        candidate.setDate(base.getDate() + offset);
        if (selectedDays.includes(candidate.getDay())) return formatLocalDate(candidate);
    }
    return fromDateStr;
}

function getNextYearlyDate(currentDateStr, anchorDateStr) {
    const current = parseLocalDate(currentDateStr);
    const anchor = parseLocalDate(anchorDateStr || currentDateStr);
    const nextYear = current.getFullYear() + 1;
    const targetMonth = anchor.getMonth();
    let targetDay = anchor.getDate();

    if (targetMonth === 1 && targetDay === 29 && !isLeapYear(nextYear)) targetDay = 28;
    return formatLocalDate(new Date(nextYear, targetMonth, targetDay));
}

function calculateNextOccurrence(currentDueDateStr, recurrenceType, recurrenceDays, anchorDateStr) {
    const baseDate = currentDueDateStr || formatLocalDate(new Date());
    switch (recurrenceType) {
        case 'daily': return addDays(baseDate, 1);
        case 'weekly': return getNextWeeklyDate(baseDate, recurrenceDays, false);
        case 'monthly': return addDays(baseDate, 30);
        case 'yearly': return getNextYearlyDate(baseDate, anchorDateStr || baseDate);
        default: return baseDate;
    }
}

function getUpcomingDate(dateStr, recurrenceType, recurrenceDays, anchorDateStr, minDateStr) {
    if (!dateStr || !recurrenceType || recurrenceType === 'none') return dateStr;
    if (recurrenceType === 'weekly') {
        const days = Array.isArray(recurrenceDays) ? recurrenceDays : [];
        return days.length > 0 && dateStr < minDateStr
            ? getNextWeeklyDate(minDateStr, days, true)
            : dateStr;
    }

    let current = dateStr;
    const anchor = anchorDateStr || dateStr;
    let guard = 0;
    while (current < minDateStr && guard++ < 500) {
        current = calculateNextOccurrence(current, recurrenceType, recurrenceDays, anchor);
    }
    return current;
}

function doesTaskOccurOnDate(task, targetDateStr) {
    if (!task.due_date) return false;
    if (task.due_date === targetDateStr) return true;

    const type = task.recurrence_type || 'none';
    if (type === 'none' || task.is_completed) return false;

    const start = parseLocalDate(task.due_date);
    const target = parseLocalDate(targetDateStr);
    if (target < start) return false;

    if (type === 'daily') return true;
    if (type === 'weekly') return (task.recurrence_days || []).includes(target.getDay());
    if (type === 'monthly') {
        const diffDays = Math.round((target.getTime() - start.getTime()) / 86400000);
        return diffDays >= 0 && diffDays % 30 === 0;
    }
    if (type === 'yearly') {
        const anchor = parseLocalDate(task.recurrence_anchor_date || task.due_date);
        const anchorMonth = anchor.getMonth();
        let expectedDay = anchor.getDate();
        if (anchorMonth === 1 && expectedDay === 29 && !isLeapYear(target.getFullYear())) expectedDay = 28;
        return target.getMonth() === anchorMonth && target.getDate() === expectedDay;
    }
    return false;
}

function formatWeeklyDaysLabel(days) {
    const list = Array.isArray(days) ? days : [];
    return WEEKDAY_ORDER.filter(d => list.includes(d)).map(d => WEEKDAY_SHORT_NAMES[d]);
}

function getRecurrenceBadgeText(task) {
    const type = task.recurrence_type || 'none';
    if (type === 'none') return '';
    if (type === 'daily') return '🔁 1 vez al día';
    if (type === 'weekly') {
        const labels = formatWeeklyDaysLabel(task.recurrence_days);
        return labels.length ? `🔁 Semanal (${labels.join(', ')})` : '🔁 1 vez a la semana';
    }
    if (type === 'monthly') return '🔁 Cada 30 días';
    if (type === 'yearly') return '🔁 1 vez al año';
    return '';
}

// --- AUTENTICACIÓN, PERFIL Y CABECERA ---
async function checkAuthAndLoadProfile() {
    const { data: { session }, error: sessionError } = await supabase.auth.getSession();
    if (!session || sessionError || !session.user?.email_confirmed_at) {
        if (session) await supabase.auth.signOut();
        window.location.href = 'index.html';
        return null;
    }

    currentUserId = session.user.id;
    const { data: userData, error: userError } = await supabase
        .from('users')
        .select('username, profile_picture_url, dark_mode')
        .eq('id', currentUserId)
        .single();

    if (userData && !userError) {
        userNameSpan.textContent = userData.username;
        const avatarPlaceholder = document.getElementById('avatar-placeholder');
        const userAvatar = document.getElementById('user-avatar');

        if (userData.profile_picture_url) {
            userAvatar.src = userData.profile_picture_url;
            userAvatar.classList.remove('hidden');
            avatarPlaceholder.classList.add('hidden');
        } else {
            avatarPlaceholder.textContent = userData.username.charAt(0);
            userAvatar.classList.add('hidden');
            avatarPlaceholder.classList.remove('hidden');
        }

        if (typeof userData.dark_mode === 'boolean') {
            localStorage.setItem(DARK_MODE_STORAGE_KEY, String(userData.dark_mode));
            applyDarkMode(userData.dark_mode);
        }
    }
    return currentUserId;
}

profileTrigger.addEventListener('click', () => profileDropdown.classList.toggle('hidden'));
document.addEventListener('click', (event) => {
    if (!profileTrigger.contains(event.target) && !profileDropdown.contains(event.target)) {
        profileDropdown.classList.add('hidden');
    }
    if (!taskTagDropdown?.contains(event.target) && !taskTagTrigger?.contains(event.target)) {
        taskTagDropdown?.classList.add('hidden');
    }
    if (!filterTagDropdown?.contains(event.target) && !filterTagTrigger?.contains(event.target)) {
        filterTagDropdown?.classList.add('hidden');
    }
});

logoutBtn.addEventListener('click', async (e) => {
    e.preventDefault();
    const { error } = await supabase.auth.signOut();
    if (!error) window.location.href = 'index.html';
});

// --- NOTAS PERSONALES ---
async function loadUserNotes(userId) {
    if (!userNotesTextarea) return;
    const { data, error } = await supabase.from('users').select('notes').eq('id', userId).single();
    if (error) {
        if (notesStatusSpan) notesStatusSpan.textContent = 'Error al cargar';
        return;
    }
    const loadedNotes = typeof data?.notes === 'string' ? data.notes : '';
    savedNotesValue = loadedNotes;
    userNotesTextarea.value = loadedNotes;
    if (notesStatusSpan) notesStatusSpan.textContent = 'Guardado';
}

async function saveUserNotes() {
    if (!userNotesTextarea || !currentUserId) return;
    const notesToSave = userNotesTextarea.value;
    if (saveNotesBtn) {
        saveNotesBtn.disabled = true;
        saveNotesBtn.textContent = 'Guardando...';
    }
    try {
        const { error } = await supabase
            .from('users')
            .update({ notes: notesToSave, updated_at: new Date().toISOString() })
            .eq('id', currentUserId);
        if (error) throw error;
        savedNotesValue = notesToSave;
        if (notesStatusSpan) notesStatusSpan.textContent = 'Guardado';
        showToast('Notas guardadas con éxito', 'success');
    } catch (err) {
        if (notesStatusSpan) notesStatusSpan.textContent = 'Error al guardar';
        showToast('Error al guardar las notas: ' + err.message, 'error');
    } finally {
        if (saveNotesBtn) {
            saveNotesBtn.disabled = false;
            saveNotesBtn.textContent = 'Guardar';
        }
    }
}

function initNotesWidget() {
    if (!userNotesTextarea || !saveNotesBtn) return;
    userNotesTextarea.addEventListener('input', () => {
        if (notesStatusSpan) {
            notesStatusSpan.textContent = userNotesTextarea.value !== savedNotesValue ? 'Sin guardar' : 'Guardado';
        }
    });
    saveNotesBtn.addEventListener('click', saveUserNotes);
}

// --- STORAGE Y ARCHIVOS ADJUNTOS ---
function extractStoragePath(fileRecord) {
    if (!fileRecord) return null;
    if (fileRecord.path) return fileRecord.path;
    if (fileRecord.url) {
        const parts = fileRecord.url.split('/task_files/');
        if (parts.length === 2) return parts[1];
    }
    return null;
}

async function deleteFilesFromStorage(fileRecords) {
    if (!Array.isArray(fileRecords) || !fileRecords.length) return;
    const paths = fileRecords.map(extractStoragePath).filter(Boolean);
    if (paths.length > 0) await supabase.storage.from('task_files').remove(paths);
}

async function uploadSingleFileToStorage(userId, file) {
    const fileExt = file.name.split('.').pop();
    const filePath = `${userId}/${Date.now()}_${Math.random().toString(36).substring(7)}.${fileExt}`;
    const { error: uploadError } = await supabase.storage.from('task_files').upload(filePath, file);
    if (uploadError) throw new Error(`Error al subir "${file.name}"`);
    const { data: publicUrlData } = supabase.storage.from('task_files').getPublicUrl(filePath);
    return { name: file.name, url: publicUrlData.publicUrl, path: filePath };
}

function updateFilesCountDisplay() {
    if (!filesCountDisplay) return;
    if (!confirmedPendingFiles.length) filesCountDisplay.textContent = 'Ningún archivo...';
    else if (confirmedPendingFiles.length === 1) filesCountDisplay.textContent = `1 archivo listo (${confirmedPendingFiles[0].name})`;
    else filesCountDisplay.textContent = `${confirmedPendingFiles.length} archivos listos`;
}

function renderTempFilesList() {
    if (!modalSelectedFilesList) return;
    modalSelectedFilesList.innerHTML = '';
    if (!tempPendingFiles.length) {
        modalSelectedFilesList.innerHTML = '<li style="padding: 12px; text-align: center; color: #888; font-size: 13px; font-style: italic;">Ningún archivo seleccionado todavía.</li>';
        return;
    }
    tempPendingFiles.forEach((item, index) => {
        const li = document.createElement('li');
        li.style.cssText = 'display: flex; justify-content: space-between; align-items: center; padding: 8px 12px; border-bottom: 1px solid #eee; font-size: 13px; color: #333; background: #fff;';
        const nameSpan = document.createElement('span');
        nameSpan.textContent = `📄 ${item.name}${item.kind === 'existing' ? ' (guardado)' : ''}`;
        nameSpan.style.cssText = 'overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 85%;';
        nameSpan.title = item.name;

        const removeBtn = document.createElement('button');
        removeBtn.type = 'button';
        removeBtn.textContent = '✕';
        removeBtn.title = 'Quitar archivo';
        removeBtn.style.cssText = 'background: none; border: none; color: #dc3545; font-weight: bold; cursor: pointer; font-size: 14px; padding: 2px 6px; border-radius: 4px;';
        removeBtn.addEventListener('click', () => {
            tempPendingFiles.splice(index, 1);
            renderTempFilesList();
        });

        li.append(nameSpan, removeBtn);
        modalSelectedFilesList.appendChild(li);
    });
}

function openFilesModalForCreate() {
    editingTaskForFiles = null;
    tempPendingFiles = confirmedPendingFiles.map(file => ({ kind: 'new', file, name: file.name }));
    renderTempFilesList();
    taskFilesModal.classList.remove('hidden');
}

function openFilesModalForTask(task) {
    editingTaskForFiles = task;
    tempPendingFiles = (Array.isArray(task.files) ? task.files : []).map(rec => ({
        kind: 'existing', record: rec, name: rec.name
    }));
    renderTempFilesList();
    taskFilesModal.classList.remove('hidden');
}

function closeFilesModal() {
    tempPendingFiles = [];
    editingTaskForFiles = null;
    taskFileInput.value = '';
    renderTempFilesList();
    taskFilesModal.classList.add('hidden');
}

function resetPendingFiles() {
    confirmedPendingFiles = [];
    closeFilesModal();
    updateFilesCountDisplay();
}

function initFilesModal() {
    if (!openFilesModalBtn || !taskFilesModal) return;
    openFilesModalBtn.addEventListener('click', openFilesModalForCreate);
    triggerSelectFileBtn.addEventListener('click', () => {
        taskFileInput.value = '';
        taskFileInput.click();
    });
    taskFileInput.addEventListener('change', (e) => {
        Array.from(e.target.files || []).forEach(file => {
            const exists = tempPendingFiles.some(item => item.kind === 'new'
                ? item.file.name === file.name && item.file.size === file.size && item.file.lastModified === file.lastModified
                : item.record.name === file.name);
            if (!exists) tempPendingFiles.push({ kind: 'new', file, name: file.name });
        });
        renderTempFilesList();
    });
    acceptFilesModalBtn.addEventListener('click', async () => {
        if (editingTaskForFiles) {
            await saveEditedTaskFiles(editingTaskForFiles, [...tempPendingFiles]);
            closeFilesModal();
            return;
        }
        confirmedPendingFiles = tempPendingFiles.filter(item => item.kind === 'new').map(item => item.file);
        updateFilesCountDisplay();
        closeFilesModal();
    });
    cancelFilesModalBtn.addEventListener('click', closeFilesModal);
}

// --- RECURRENCIA PERIÓDICA ---
function syncModalWeeklyButtons() {
    modalWeeklyDaysPanel?.querySelectorAll('.weekday-toggle-btn').forEach(btn => {
        const dayNum = parseInt(btn.getAttribute('data-day'), 10);
        btn.classList.toggle('active', tempWeeklyDays.includes(dayNum));
    });
}

function updateRecurrencePreviewLabel() {
    const val = taskRecurrenceInput.value;
    if (val === 'daily') taskRecurrencePreviewText.textContent = '1 vez al día';
    else if (val === 'weekly') {
        const labels = formatWeeklyDaysLabel(savedWeeklyDays);
        taskRecurrencePreviewText.textContent = labels.length ? `Semanal (${labels.join(',')})` : '1 vez a la semana';
    } else if (val === 'monthly') taskRecurrencePreviewText.textContent = '1 vez al mes';
    else if (val === 'yearly') taskRecurrencePreviewText.textContent = '1 vez al año';
    else taskRecurrencePreviewText.textContent = 'No repetir';
}

function resetRecurrencePicker() {
    if (!taskRecurrenceInput) return;
    taskRecurrenceInput.value = 'none';
    savedWeeklyDays = [];
    tempWeeklyDays = [];
    updateRecurrencePreviewLabel();
}

function initRecurrenceModal() {
    if (!openRecurrenceModalBtn || !recurrenceModal) return;
    openRecurrenceModalBtn.addEventListener('click', () => {
        const currentType = taskRecurrenceInput.value || 'none';
        modalRecurrenceSelect.value = currentType;
        tempWeeklyDays = [...savedWeeklyDays];
        modalWeeklyDaysPanel?.classList.toggle('hidden', currentType !== 'weekly');
        syncModalWeeklyButtons();
        recurrenceModal.classList.remove('hidden');
    });
    modalRecurrenceSelect.addEventListener('change', () => {
        modalWeeklyDaysPanel?.classList.toggle('hidden', modalRecurrenceSelect.value !== 'weekly');
    });
    modalWeeklyDaysPanel?.querySelectorAll('.weekday-toggle-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const dayNum = parseInt(btn.getAttribute('data-day'), 10);
            tempWeeklyDays = tempWeeklyDays.includes(dayNum)
                ? tempWeeklyDays.filter(d => d !== dayNum)
                : [...tempWeeklyDays, dayNum];
            syncModalWeeklyButtons();
        });
    });
    cancelRecurrenceBtn.addEventListener('click', () => recurrenceModal.classList.add('hidden'));
    saveRecurrenceBtn.addEventListener('click', () => {
        const chosenType = modalRecurrenceSelect.value;
        if (chosenType === 'weekly' && !tempWeeklyDays.length) {
            showToast('Selecciona al menos un día de la semana para repetir', 'error');
            return;
        }
        taskRecurrenceInput.value = chosenType;
        savedWeeklyDays = chosenType === 'weekly' ? [...tempWeeklyDays] : [];
        updateRecurrencePreviewLabel();
        recurrenceModal.classList.add('hidden');
    });
}

// --- ETIQUETAS ---
function initNewTagColorGrid() {
    if (!newTagColorGrid) return;
    newTagColorGrid.innerHTML = '';
    Object.keys(TASK_COLORS).forEach(colorName => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `color-swatch-btn ${colorName === 'azul' ? 'selected' : ''}`;
        btn.style.backgroundColor = TASK_COLORS[colorName].bg;
        if (colorName === 'blanco' || colorName === 'amarillo') btn.style.border = '1px solid #adb5bd';
        btn.title = colorName.charAt(0).toUpperCase() + colorName.slice(1);
        btn.addEventListener('click', () => {
            newTagColorGrid.querySelectorAll('.color-swatch-btn').forEach(s => s.classList.remove('selected'));
            btn.classList.add('selected');
            newTagColorInput.value = colorName;
        });
        newTagColorGrid.appendChild(btn);
    });
}

function selectCreationTag(tag) {
    if (!tag) {
        taskTagInput.value = '';
        taskTagPreviewDot.style.backgroundColor = '#ffffff';
        taskTagPreviewDot.style.border = '1px solid #ccc';
        taskTagPreviewText.textContent = 'Sin etiqueta';
    } else {
        const style = TASK_COLORS[tag.color] || TASK_COLORS.blanco;
        taskTagInput.value = tag.id;
        taskTagPreviewDot.style.backgroundColor = style.bg;
        taskTagPreviewDot.style.border = `1px solid ${style.border}`;
        taskTagPreviewText.textContent = tag.name;
    }
    renderTagDropdowns();
}

function renderTagDropdowns() {
    if (taskTagDropdown) {
        taskTagDropdown.innerHTML = '';
        const addNewBtn = document.createElement('button');
        addNewBtn.type = 'button';
        addNewBtn.className = 'tag-add-new-btn';
        addNewBtn.innerHTML = '➕ Añadir nueva etiqueta';
        addNewBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            taskTagDropdown.classList.add('hidden');
            createTagForm.reset();
            newTagColorInput.value = 'azul';
            initNewTagColorGrid();
            createTagModal.classList.remove('hidden');
            setTimeout(() => newTagNameInput.focus(), 50);
        });
        taskTagDropdown.appendChild(addNewBtn);

        const noneItem = document.createElement('button');
        noneItem.type = 'button';
        noneItem.className = `tag-option-item ${taskTagInput.value === '' ? 'selected' : ''}`;
        noneItem.innerHTML = '<span class="tag-color-dot" style="background-color: #ffffff; border: 1px solid #ccc;"></span><span>Sin etiqueta</span>';
        noneItem.addEventListener('click', () => {
            selectCreationTag(null);
            taskTagDropdown.classList.add('hidden');
        });
        taskTagDropdown.appendChild(noneItem);

        userTags.forEach(tag => {
            const style = TASK_COLORS[tag.color] || TASK_COLORS.blanco;
            const row = document.createElement('div');
            row.className = `tag-option-row ${taskTagInput.value === tag.id ? 'selected' : ''}`;

            const itemBtn = document.createElement('button');
            itemBtn.type = 'button';
            itemBtn.className = 'tag-option-item';
            itemBtn.innerHTML = `<span class="tag-color-dot" style="background-color: ${style.bg}; border: 1px solid ${style.border};"></span><span>${tag.name}</span>`;
            itemBtn.addEventListener('click', () => {
                selectCreationTag(tag);
                taskTagDropdown.classList.add('hidden');
            });

            const deleteTagBtn = document.createElement('button');
            deleteTagBtn.type = 'button';
            deleteTagBtn.className = 'tag-delete-btn';
            deleteTagBtn.title = 'Eliminar etiqueta';
            deleteTagBtn.textContent = '🗑️';
            deleteTagBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                taskTagDropdown.classList.add('hidden');
                tagToDeleteId = tag.id;
                deleteTagModal.classList.remove('hidden');
            });

            row.append(itemBtn, deleteTagBtn);
            taskTagDropdown.appendChild(row);
        });
    }

    if (filterTagDropdown) {
        filterTagDropdown.innerHTML = '';
        const options = [
            { value: 'all', label: '🏷️ Etiquetas (Todas)', html: '<span>🏷️ Etiquetas (Todas)</span>' },
            { value: 'none', label: '🏷️ Sin etiqueta', html: '<span class="tag-color-dot" style="background-color: #ffffff; border: 1px solid #ccc;"></span><span>Sin etiqueta</span>' },
            ...userTags.map(tag => {
                const style = TASK_COLORS[tag.color] || TASK_COLORS.blanco;
                return {
                    value: tag.id,
                    label: `🏷️ ${tag.name}`,
                    html: `<span class="tag-color-dot" style="background-color: ${style.bg}; border: 1px solid ${style.border};"></span><span>${tag.name}</span>`
                };
            })
        ];

        options.forEach(opt => {
            const item = document.createElement('button');
            item.type = 'button';
            item.className = `tag-option-item ${filterTagInput.value === opt.value ? 'selected' : ''}`;
            item.innerHTML = opt.html;
            item.addEventListener('click', () => {
                filterTagInput.value = opt.value;
                filterTagPreviewText.textContent = opt.label;
                filterTagDropdown.classList.add('hidden');
                renderTagDropdowns();
                applyFiltersAndRender();
            });
            filterTagDropdown.appendChild(item);
        });
    }
}

async function loadUserTags(userId) {
    const { data, error } = await supabase.from('tags').select('*').eq('user_id', userId).order('created_at', { ascending: true });
    if (error) {
        showToast('Error al cargar etiquetas', 'error');
        return;
    }
    userTags = data || [];
    renderTagDropdowns();
}

taskTagTrigger?.addEventListener('click', (e) => {
    e.stopPropagation();
    filterTagDropdown?.classList.add('hidden');
    taskTagDropdown?.classList.toggle('hidden');
});

filterTagTrigger?.addEventListener('click', (e) => {
    e.stopPropagation();
    taskTagDropdown?.classList.add('hidden');
    filterTagDropdown?.classList.toggle('hidden');
});

cancelCreateTagBtn.addEventListener('click', () => createTagModal.classList.add('hidden'));

createTagForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const tagName = newTagNameInput.value.trim();
    const tagColor = newTagColorInput.value || 'azul';
    if (!tagName || !currentUserId) return;

    saveNewTagBtn.disabled = true;
    saveNewTagBtn.textContent = 'Guardando...';
    try {
        const { data: createdTag, error } = await supabase
            .from('tags')
            .insert([{ name: tagName, color: tagColor, user_id: currentUserId }])
            .select()
            .single();
        if (error) throw error;
        showToast('¡Etiqueta creada con éxito!', 'success');
        createTagModal.classList.add('hidden');
        await loadUserTags(currentUserId);
        if (createdTag) selectCreationTag(createdTag);
    } catch (err) {
        showToast('Error al crear etiqueta: ' + err.message, 'error');
    } finally {
        saveNewTagBtn.disabled = false;
        saveNewTagBtn.textContent = 'Crear Etiqueta';
    }
});

cancelDeleteTagBtn.addEventListener('click', () => {
    deleteTagModal.classList.add('hidden');
    tagToDeleteId = null;
});

confirmDeleteTagBtn.addEventListener('click', async () => {
    if (!tagToDeleteId) return;
    try {
        const { error } = await supabase.from('tags').delete().eq('id', tagToDeleteId);
        if (error) throw error;
        showToast('Etiqueta eliminada', 'success');
        if (taskTagInput.value === tagToDeleteId) selectCreationTag(null);
        if (filterTagInput.value === tagToDeleteId) {
            filterTagInput.value = 'all';
            filterTagPreviewText.textContent = '🏷️ Etiquetas (Todas)';
        }
        await loadUserTags(currentUserId);
        await loadTasks(currentUserId);
    } catch (err) {
        showToast('Error al eliminar etiqueta: ' + err.message, 'error');
    } finally {
        deleteTagModal.classList.add('hidden');
        tagToDeleteId = null;
    }
});

// --- TAREAS, CALENDARIO Y FILTROS ---
async function syncRecurringTasksToUpcomingDates(tasks) {
    const todayStr = formatLocalDate(new Date());
    for (const task of tasks) {
        const recType = task.recurrence_type || 'none';
        if (recType !== 'none' && task.due_date && task.due_date < todayStr) {
            const anchor = task.recurrence_anchor_date || task.due_date;
            const upcomingDate = getUpcomingDate(task.due_date, recType, task.recurrence_days, anchor, todayStr);
            if (upcomingDate !== task.due_date) {
                const { error } = await supabase
                    .from('personal_tasks')
                    .update({ due_date: upcomingDate, recurrence_anchor_date: anchor, is_completed: false })
                    .eq('id', task.id);
                if (!error) {
                    task.due_date = upcomingDate;
                    task.recurrence_anchor_date = anchor;
                    task.is_completed = false;
                }
            }
        }
    }
    return tasks;
}

async function loadTasks(userId) {
    const { data: tasks, error } = await supabase
        .from('personal_tasks')
        .select('*, tags(id, name, color), personal_task_files(id_file, task_id, name, url, path, created_at)')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

    if (error) {
        showToast('Error al cargar tareas', 'error');
        return;
    }

    const normalizedTasks = (tasks || []).map(t => ({
        ...t,
        files: Array.isArray(t.personal_task_files) ? t.personal_task_files : []
    }));

    allTasks = await syncRecurringTasksToUpcomingDates(normalizedTasks);
    applyFiltersAndRender();
    renderCalendar();
    await refreshNotificationsPanel(userId);
}

function renderCalendar() {
    if (!calendarGrid) return;
    calendarGrid.innerHTML = '';

    const year = currentCalendarDate.getFullYear();
    const month = currentCalendarDate.getMonth();
    calendarMonthName.textContent = MONTH_NAMES[month];
    if (calendarYearInput && document.activeElement !== calendarYearInput) calendarYearInput.value = year;

    const firstDayIndex = new Date(year, month, 1).getDay();
    const adjustedFirstDay = firstDayIndex === 0 ? 6 : firstDayIndex - 1;
    const totalDays = new Date(year, month + 1, 0).getDate();
    const todayStr = formatLocalDate(new Date());
    const selectedDateFilter = filterDateInput.value;

    for (let i = 0; i < adjustedFirstDay; i++) {
        const emptyCell = document.createElement('div');
        emptyCell.className = 'calendar-day empty';
        calendarGrid.appendChild(emptyCell);
    }

    for (let day = 1; day <= totalDays; day++) {
        const dayCell = document.createElement('div');
        dayCell.className = 'calendar-day';
        const dateString = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        dayCell.textContent = day;

        if (dateString === todayStr) dayCell.classList.add('today');
        if (dateString === selectedDateFilter) dayCell.classList.add('selected');
        if (allTasks.some(task => doesTaskOccurOnDate(task, dateString))) dayCell.classList.add('has-task');

        dayCell.addEventListener('click', () => {
            filterDateInput.value = filterDateInput.value === dateString ? '' : dateString;
            applyFiltersAndRender();
            renderCalendar();
        });
        calendarGrid.appendChild(dayCell);
    }
}

calendarYearInput?.addEventListener('input', (e) => {
    const typedYear = parseInt(e.target.value, 10);
    if (typedYear >= 1970 && typedYear <= 2100) {
        currentCalendarDate.setFullYear(typedYear);
        renderCalendar();
    }
});

prevMonthBtn?.addEventListener('click', () => {
    currentCalendarDate.setMonth(currentCalendarDate.getMonth() - 1);
    renderCalendar();
});

nextMonthBtn?.addEventListener('click', () => {
    currentCalendarDate.setMonth(currentCalendarDate.getMonth() + 1);
    renderCalendar();
});

function applyFiltersAndRender() {
    const searchTerm = searchTaskInput.value.toLowerCase().trim();
    const fileFilter = filterFileSelect.value;
    const tagFilter = filterTagInput ? filterTagInput.value : 'all';
    const dateFilter = filterDateInput.value;

    const filteredTasks = allTasks.filter(task => {
        const matchesTitle = task.title.toLowerCase().includes(searchTerm);
        const hasFiles = Array.isArray(task.files) && task.files.length > 0;
        const matchesFile = fileFilter === 'all' || (fileFilter === 'with' ? hasFiles : !hasFiles);
        const matchesTag = tagFilter === 'all' || (tagFilter === 'none' ? !task.tag_id : task.tag_id === tagFilter);
        const matchesDate = !dateFilter || doesTaskOccurOnDate(task, dateFilter);
        return matchesTitle && matchesFile && matchesTag && matchesDate;
    });

    renderTasks(filteredTasks);
}

function renderTasks(tasks) {
    taskListContainer.innerHTML = '';
    if (!tasks.length) {
        taskListContainer.innerHTML = '<p class="empty-state">No se encontraron tareas con los filtros seleccionados.</p>';
        return;
    }

    const todayStr = formatLocalDate(new Date());

    tasks.forEach(task => {
        const taskElement = document.createElement('div');
        taskElement.className = `task-item ${task.is_completed ? 'completed' : ''}`;
        const styleConfig = TASK_COLORS[task.tags?.color] || TASK_COLORS.blanco;
        taskElement.style.backgroundColor = styleConfig.bg;
        taskElement.style.color = styleConfig.text;
        taskElement.style.borderLeft = `4px solid ${styleConfig.border}`;

        const tagBadgeMarkup = task.tags?.name
            ? `<span style="font-size: 11px; padding: 2px 8px; border-radius: 12px; font-weight: 600; display: inline-flex; align-items: center; gap: 4px; background: rgba(0,0,0,0.08); color: inherit; border: 1px solid rgba(0,0,0,0.15);">🏷️ ${task.tags.name}</span>`
            : '';

        const recText = getRecurrenceBadgeText(task);
        const recurrenceBadgeMarkup = recText
            ? `<span style="font-size: 11px; padding: 2px 8px; border-radius: 12px; font-weight: 600; display: inline-flex; align-items: center; gap: 4px; background: rgba(0,0,0,0.08); color: inherit; border: 1px solid rgba(0,0,0,0.15);">${recText}</span>`
            : '';

        let dueDateMarkup = '';
        if (task.due_date) {
            const isOverdue = task.due_date < todayStr && !task.is_completed;
            const dateStyle = isOverdue
                ? 'background: #ffe6e6; color: #dc3545; border: 1px solid #f5c6cb;'
                : 'background: rgba(0,0,0,0.05); color: inherit; border: 1px solid rgba(0,0,0,0.1);';
            dueDateMarkup = `<span style="font-size: 11px; padding: 2px 8px; border-radius: 12px; font-weight: 500; display: inline-flex; align-items: center; gap: 4px; ${dateStyle}" title="${isOverdue ? '¡Fecha límite vencida!' : 'Próxima fecha'}">📅 ${task.due_date} ${isOverdue ? '⚠️' : ''}</span>`;
        }

        const taskFiles = Array.isArray(task.files) ? task.files : [];
        const filesMarkup = taskFiles.length > 0
            ? `<div style="margin-top: 8px; display: flex; flex-wrap: wrap; gap: 12px;">${taskFiles.map(f => `<a href="${f.url}" target="_blank" rel="noopener noreferrer" style="font-size: 13px; color: inherit; text-decoration: underline; opacity: 0.9; display: inline-flex; align-items: center; gap: 4px;">🖇️ ${f.name}</a>`).join('')}</div>`
            : '';

        const isRecurring = task.recurrence_type && task.recurrence_type !== 'none';
        taskElement.innerHTML = `
            <div class="task-content" style="color: inherit;">
                <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap; margin-bottom: 4px;">
                    <h4 class="task-title" style="margin: 0; color: inherit;">${task.title}</h4>
                    ${tagBadgeMarkup}
                    ${recurrenceBadgeMarkup}
                    ${dueDateMarkup}
                </div>
                ${task.description ? '<p class="task-description-text" style="color: inherit; opacity: 0.85;"></p>' : ''}
                ${filesMarkup}
            </div>
            <div class="task-actions">
                <button type="button" class="btn-icon edit-files-btn" title="${taskFiles.length > 0 ? 'Gestionar archivos' : 'Añadir archivos'}" style="cursor:pointer; color: inherit;">🔄</button>
                <button type="button" class="btn-icon complete-btn" title="${isRecurring ? 'Completar y programar siguiente fecha' : (task.is_completed ? 'Desmarcar' : 'Completar')}" style="color: inherit;">${task.is_completed ? '✅' : '⬜'}</button>
                <button type="button" class="btn-icon delete-btn" title="Borrar" style="color: inherit;">🗑️</button>
            </div>
        `;

        if (task.description) {
            const descEl = taskElement.querySelector('.task-description-text');
            if (descEl) descEl.textContent = task.description;
        }

        taskElement.querySelector('.complete-btn').addEventListener('click', () => toggleTaskCompletion(task));
        taskElement.querySelector('.delete-btn').addEventListener('click', () => {
            taskToDelete = task;
            deleteModal.classList.remove('hidden');
        });
        taskElement.querySelector('.edit-files-btn').addEventListener('click', () => openFilesModalForTask(task));
        taskListContainer.appendChild(taskElement);
    });
}

searchTaskInput.addEventListener('input', applyFiltersAndRender);
filterFileSelect.addEventListener('change', applyFiltersAndRender);
filterDateInput.addEventListener('change', () => {
    applyFiltersAndRender();
    renderCalendar();
});

clearFiltersBtn.addEventListener('click', () => {
    searchTaskInput.value = '';
    filterFileSelect.value = 'all';
    if (filterTagInput) filterTagInput.value = 'all';
    if (filterTagPreviewText) filterTagPreviewText.textContent = '🏷️ Etiquetas (Todas)';
    renderTagDropdowns();
    filterDateInput.value = '';
    applyFiltersAndRender();
    renderCalendar();
});

// --- CREACIÓN, EDICIÓN DE ARCHIVOS, COMPLETADO Y BORRADO ---
createTaskForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const recurrenceType = taskRecurrenceInput ? taskRecurrenceInput.value : 'none';
    if (recurrenceType === 'weekly' && !savedWeeklyDays.length) {
        showToast('Selecciona al menos un día de la semana para repetir', 'error');
        return;
    }

    const submitBtn = createTaskForm.querySelector('button[type="submit"]');
    const originalBtnText = submitBtn.textContent;
    submitBtn.textContent = 'Subiendo...';
    submitBtn.disabled = true;

    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
        submitBtn.textContent = originalBtnText;
        submitBtn.disabled = false;
        return;
    }

    const todayStr = formatLocalDate(new Date());
    let dueDate = taskDateInput.value || null;
    let anchorDate = null;

    if (recurrenceType !== 'none') {
        const baseDate = dueDate || todayStr;
        dueDate = recurrenceType === 'weekly' ? getNextWeeklyDate(baseDate, savedWeeklyDays, true) : baseDate;
        anchorDate = dueDate;
        dueDate = getUpcomingDate(dueDate, recurrenceType, savedWeeklyDays, anchorDate, todayStr);
    }

    const uploadedRecords = [];
    try {
        for (const file of [...confirmedPendingFiles]) {
            uploadedRecords.push(await uploadSingleFileToStorage(session.user.id, file));
        }

        const { data: createdTask, error: insertError } = await supabase
            .from('personal_tasks')
            .insert([{
                user_id: session.user.id,
                title: taskTitleInput.value,
                description: taskDescInput.value || null,
                tag_id: taskTagInput?.value || null,
                due_date: dueDate,
                recurrence_type: recurrenceType,
                recurrence_days: recurrenceType === 'weekly' ? [...savedWeeklyDays] : null,
                recurrence_anchor_date: anchorDate
            }])
            .select()
            .single();
        if (insertError) throw new Error('Error al crear la tarea: ' + insertError.message);

        if (uploadedRecords.length > 0 && createdTask) {
            const { error: filesInsertError } = await supabase
                .from('personal_task_files')
                .insert(uploadedRecords.map(rec => ({ task_id: createdTask.id, ...rec })));
            if (filesInsertError) {
                throw new Error('La tarea se creó, pero falló al registrar los archivos: ' + filesInsertError.message);
            }
        }

        showToast('Tarea añadida con éxito', 'success');
        createTaskForm.reset();
        resetPendingFiles();
        selectCreationTag(null);
        resetRecurrencePicker();
        await loadTasks(session.user.id);
    } catch (err) {
        if (uploadedRecords.length > 0) await deleteFilesFromStorage(uploadedRecords);
        showToast(err.message || 'Error al guardar la tarea', 'error');
    } finally {
        submitBtn.textContent = originalBtnText;
        submitBtn.disabled = false;
    }
});

async function saveEditedTaskFiles(task, finalItems) {
    showToast('Actualizando archivos...', 'success');
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return;

    const currentExistingFiles = Array.isArray(task.files) ? task.files : [];
    const keptExistingRecords = finalItems.filter(item => item.kind === 'existing').map(item => item.record);
    const keptIds = new Set(keptExistingRecords.map(rec => rec.id_file));
    const removedExistingRecords = currentExistingFiles.filter(rec => !keptIds.has(rec.id_file));
    const newFilesToUpload = finalItems.filter(item => item.kind === 'new').map(item => item.file);
    const uploadedRecords = [];

    try {
        for (const file of newFilesToUpload) {
            uploadedRecords.push(await uploadSingleFileToStorage(session.user.id, file));
        }

        if (removedExistingRecords.length > 0) {
            const { error: deleteRowsError } = await supabase
                .from('personal_task_files')
                .delete()
                .in('id_file', removedExistingRecords.map(rec => rec.id_file));
            if (deleteRowsError) throw new Error('Error al quitar archivos eliminados');
            await deleteFilesFromStorage(removedExistingRecords);
        }

        if (uploadedRecords.length > 0) {
            const { error: insertError } = await supabase
                .from('personal_task_files')
                .insert(uploadedRecords.map(rec => ({ task_id: task.id, ...rec })));
            if (insertError) throw new Error('Error al guardar los nuevos archivos');
        }

        showToast('Archivos actualizados correctamente', 'success');
        await loadTasks(session.user.id);
    } catch (err) {
        if (uploadedRecords.length > 0) await deleteFilesFromStorage(uploadedRecords);
        showToast(err.message || 'Error al actualizar archivos', 'error');
    }
}

async function toggleTaskCompletion(task) {
    const recType = task.recurrence_type || 'none';
    if (recType !== 'none') {
        const todayStr = formatLocalDate(new Date());
        const nextDate = getUpcomingDate(
            calculateNextOccurrence(task.due_date, recType, task.recurrence_days, task.recurrence_anchor_date),
            recType,
            task.recurrence_days,
            task.recurrence_anchor_date,
            todayStr
        );
        const { error } = await supabase
            .from('personal_tasks')
            .update({ due_date: nextDate, is_completed: false })
            .eq('id', task.id);
        if (error) showToast('Error al reprogramar la tarea periódica', 'error');
        else {
            showToast(`🔁 Tarea completada. Próxima fecha: ${nextDate}`, 'success');
            const { data: { session } } = await supabase.auth.getSession();
            await loadTasks(session.user.id);
        }
        return;
    }

    const { error } = await supabase.from('personal_tasks').update({ is_completed: !task.is_completed }).eq('id', task.id);
    if (!error) {
        const { data: { session } } = await supabase.auth.getSession();
        await loadTasks(session.user.id);
    }
}

cancelDeleteBtn.addEventListener('click', () => {
    deleteModal.classList.add('hidden');
    taskToDelete = null;
});

confirmDeleteBtn.addEventListener('click', async () => {
    if (!taskToDelete) return;
    if (Array.isArray(taskToDelete.files) && taskToDelete.files.length > 0) {
        await deleteFilesFromStorage(taskToDelete.files);
    }
    const { error: deleteError } = await supabase.from('personal_tasks').delete().eq('id', taskToDelete.id);
    if (deleteError) showToast('Error al borrar la tarea', 'error');
    else {
        showToast('Tarea borrada', 'success');
        const { data: { session } } = await supabase.auth.getSession();
        await loadTasks(session.user.id);
    }
    deleteModal.classList.add('hidden');
    taskToDelete = null;
});

// --- INICIALIZACIÓN ---
window.addEventListener('DOMContentLoaded', async () => {
    applyDarkMode(getSavedDarkMode());
    initFilesModal();
    initRecurrenceModal();
    initNewTagColorGrid();
    initNotesWidget();
    renderCalendar();
    const userId = await checkAuthAndLoadProfile();
    if (userId) {
        await loadUserNotes(userId);
        await loadUserTags(userId);
        await loadTasks(userId);
    }
});