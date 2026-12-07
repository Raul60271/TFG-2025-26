import { supabase } from './supabase.js';

const DARK_MODE_STORAGE_KEY = 'app_dark_mode';

// --- REFERENCIAS HTML ---
const headerUserName = document.getElementById('header-user-name');
const headerUserAvatar = document.getElementById('header-user-avatar');
const headerAvatarPlaceholder = document.getElementById('header-avatar-placeholder');
const profileTrigger = document.getElementById('profile-trigger');
const profileDropdown = document.getElementById('profile-dropdown');
const logoutBtn = document.getElementById('logout-btn');

const displayUsername = document.getElementById('display-username');
const displayEmail = document.getElementById('display-email');

// Referencias del Avatar principal
const avatarPreview = document.getElementById('avatar-preview');
const avatarPlaceholder = document.getElementById('avatar-placeholder');

const statTotalTasks = document.getElementById('stat-total-tasks');
const statCompletedTasks = document.getElementById('stat-completed-tasks');

// Modal 1: Editar Perfil (Nombre y Foto de Perfil)
const editModal = document.getElementById('edit-profile-modal');
const openEditBtn = document.getElementById('open-edit-modal-btn');
const cancelEditBtn = document.getElementById('cancel-edit-btn');
const editForm = document.getElementById('edit-profile-form');
const editUsernameInput = document.getElementById('edit-username');
const editAvatarInput = document.getElementById('edit-avatar');
const triggerAvatarUploadBtn = document.getElementById('trigger-avatar-upload-btn');
const editAvatarFilename = document.getElementById('edit-avatar-filename');
const editProfileError = document.getElementById('edit-profile-error');
const saveProfileBtn = document.getElementById('save-profile-btn');

// Modal 2: Actualizar Contraseña
const passwordModal = document.getElementById('update-password-modal');
const openPasswordBtn = document.getElementById('open-password-modal-btn');
const cancelPasswordBtn = document.getElementById('cancel-password-btn');
const passwordForm = document.getElementById('update-password-form');
const newPasswordInput = document.getElementById('new-password-input');
const confirmPasswordInput = document.getElementById('confirm-password-input');
const updatePasswordError = document.getElementById('update-password-error');
const savePasswordBtn = document.getElementById('save-password-btn');

// Modal de Borrado
const deleteModal = document.getElementById('delete-account-modal');
const openDeleteBtn = document.getElementById('open-delete-account-btn');
const cancelDeleteBtn = document.getElementById('cancel-delete-account');
const confirmDeleteBtn = document.getElementById('confirm-delete-account');

const toastNotification = document.getElementById('toast-notification');

let currentUserId = null;
let currentAvatarUrl = null;
let selectedAvatarFile = null;

// --- TEMA OSCURO ---
function getSavedDarkMode() {
    return localStorage.getItem(DARK_MODE_STORAGE_KEY) === 'true';
}

function applyDarkMode(enabled) {
    document.body.classList.toggle('dark-mode', Boolean(enabled));
}

// --- SISTEMA DE NOTIFICACIONES Y ERRORES EN MODAL ---
function showToast(message, type) {
    toastNotification.textContent = message;
    toastNotification.className = `toast show ${type}`;
    setTimeout(() => { toastNotification.classList.remove('show'); }, 4000);
}

function setFormError(el, message) {
    if (!el) return;
    if (message) {
        el.textContent = message;
        el.classList.remove('hidden');
    } else {
        el.textContent = '';
        el.classList.add('hidden');
    }
}

function resetAvatarSelection() {
    selectedAvatarFile = null;
    if (editAvatarInput) editAvatarInput.value = '';
    if (editAvatarFilename) {
        editAvatarFilename.textContent = 'Ningún archivo...';
        editAvatarFilename.title = '';
    }
}

// --- ACTUALIZAR AVATAR EN CABECERA Y PERFIL ---
function renderAvatars(username, avatarUrl) {
    const initial = (username || '?').charAt(0);

    if (headerUserName && username) {
        headerUserName.textContent = username;
    }

    if (avatarUrl) {
        avatarPreview.src = avatarUrl;
        avatarPreview.classList.remove('hidden');
        avatarPlaceholder.classList.add('hidden');

        if (headerUserAvatar && headerAvatarPlaceholder) {
            headerUserAvatar.src = avatarUrl;
            headerUserAvatar.classList.remove('hidden');
            headerAvatarPlaceholder.classList.add('hidden');
        }
    } else {
        avatarPlaceholder.textContent = initial;
        avatarPreview.classList.add('hidden');
        avatarPlaceholder.classList.remove('hidden');

        if (headerUserAvatar && headerAvatarPlaceholder) {
            headerAvatarPlaceholder.textContent = initial;
            headerUserAvatar.classList.add('hidden');
            headerAvatarPlaceholder.classList.remove('hidden');
        }
    }
}

// --- MENÚ DESPLEGABLE PERFIL Y CERRAR SESIÓN ---
if (profileTrigger && profileDropdown) {
    profileTrigger.addEventListener('click', (e) => {
        e.stopPropagation();
        profileDropdown.classList.toggle('hidden');
    });

    document.addEventListener('click', (e) => {
        if (!profileTrigger.contains(e.target) && !profileDropdown.contains(e.target)) {
            profileDropdown.classList.add('hidden');
        }
    });
}

if (logoutBtn) {
    logoutBtn.addEventListener('click', async (e) => {
        e.preventDefault();
        const { error } = await supabase.auth.signOut();
        if (!error) {
            window.location.href = 'index.html';
        }
    });
}

// --- 1. CARGAR DATOS DEL USUARIO Y ESTADÍSTICAS ---
async function loadProfileData() {
    const { data: { session }, error: sessionError } = await supabase.auth.getSession();
    if (!session || sessionError) {
        window.location.href = 'index.html';
        return;
    }

    if (!session.user?.email_confirmed_at) {
        await supabase.auth.signOut();
        window.location.href = 'index.html';
        return;
    }

    currentUserId = session.user.id;
    displayEmail.textContent = session.user.email;

    const { data: userData, error: userError } = await supabase
        .from('users')
        .select('username, profile_picture_url, dark_mode')
        .eq('id', currentUserId)
        .single();

    if (userData && !userError) {
        currentAvatarUrl = userData.profile_picture_url || null;
        displayUsername.textContent = userData.username;
        editUsernameInput.value = userData.username;
        renderAvatars(userData.username, currentAvatarUrl);

        if (typeof userData.dark_mode === 'boolean') {
            localStorage.setItem(DARK_MODE_STORAGE_KEY, String(userData.dark_mode));
            applyDarkMode(userData.dark_mode);
        }
    }

    const { count: totalTasks } = await supabase
        .from('personal_tasks')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', currentUserId);

    const { count: completedTasks } = await supabase
        .from('personal_tasks')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', currentUserId)
        .eq('is_completed', true);

    statTotalTasks.textContent = totalTasks || 0;
    statCompletedTasks.textContent = completedTasks || 0;
}

// --- 2. MODAL EDITAR PERFIL (NOMBRE Y FOTO DE PERFIL) ---
if (triggerAvatarUploadBtn && editAvatarInput) {
    triggerAvatarUploadBtn.addEventListener('click', () => {
        editAvatarInput.value = '';
        editAvatarInput.click();
    });

    editAvatarInput.addEventListener('change', (e) => {
        setFormError(editProfileError, '');
        const file = e.target.files?.[0];
        if (!file) return;

        if (!file.type || !file.type.startsWith('image/')) {
            const msg = 'Solo se permite subir un archivo de imagen.';
            resetAvatarSelection();
            setFormError(editProfileError, msg);
            showToast(msg, 'error');
            return;
        }

        selectedAvatarFile = file;
        if (editAvatarFilename) {
            editAvatarFilename.textContent = file.name;
            editAvatarFilename.title = file.name;
        }
    });
}

openEditBtn.addEventListener('click', () => {
    editUsernameInput.value = displayUsername.textContent;
    resetAvatarSelection();
    setFormError(editProfileError, '');
    editModal.classList.remove('hidden');
});

cancelEditBtn.addEventListener('click', () => {
    setFormError(editProfileError, '');
    resetAvatarSelection();
    editModal.classList.add('hidden');
});

editForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    setFormError(editProfileError, '');

    const newUsername = editUsernameInput.value.trim();
    const newAvatarFile = selectedAvatarFile || editAvatarInput.files?.[0] || null;

    if (!newUsername) {
        const msg = 'El nombre de usuario no puede estar vacío.';
        setFormError(editProfileError, msg);
        showToast(msg, 'error');
        return;
    }

    if (newAvatarFile && (!newAvatarFile.type || !newAvatarFile.type.startsWith('image/'))) {
        const msg = 'Solo se permite subir un archivo de imagen.';
        setFormError(editProfileError, msg);
        showToast(msg, 'error');
        return;
    }

    const originalBtnText = saveProfileBtn.textContent;
    saveProfileBtn.textContent = 'Guardando...';
    saveProfileBtn.disabled = true;

    let updatedAvatarUrl = currentAvatarUrl;

    try {
        if (newAvatarFile) {
            const fileExt = newAvatarFile.name.split('.').pop();
            const fileName = `${currentUserId}_${Date.now()}.${fileExt}`;

            const { error: uploadError } = await supabase.storage
                .from('avatars')
                .upload(fileName, newAvatarFile, { upsert: true });

            if (uploadError) throw new Error('No se pudo subir la foto de perfil.');

            const { data: publicUrlData } = supabase.storage
                .from('avatars')
                .getPublicUrl(fileName);

            updatedAvatarUrl = publicUrlData.publicUrl;
        }

        const { error: dbUpdateError } = await supabase
            .from('users')
            .update({
                username: newUsername,
                profile_picture_url: updatedAvatarUrl
            })
            .eq('id', currentUserId);

        if (dbUpdateError) {
            if (dbUpdateError.message.includes('unique constraint')) {
                throw new Error('Ese nombre de usuario ya está ocupado.');
            } else {
                throw new Error('Error al actualizar el perfil.');
            }
        }

        currentAvatarUrl = updatedAvatarUrl;
        displayUsername.textContent = newUsername;
        renderAvatars(newUsername, updatedAvatarUrl);

        showToast('¡Perfil actualizado con éxito!', 'success');
        editModal.classList.add('hidden');
        resetAvatarSelection();
        setFormError(editProfileError, '');
    } catch (error) {
        setFormError(editProfileError, error.message);
        showToast(error.message, 'error');
    } finally {
        saveProfileBtn.textContent = originalBtnText;
        saveProfileBtn.disabled = false;
    }
});

// --- 3. MODAL ACTUALIZAR CONTRASEÑA ---
openPasswordBtn.addEventListener('click', () => {
    newPasswordInput.value = '';
    confirmPasswordInput.value = '';
    setFormError(updatePasswordError, '');
    passwordModal.classList.remove('hidden');
});

cancelPasswordBtn.addEventListener('click', () => {
    newPasswordInput.value = '';
    confirmPasswordInput.value = '';
    setFormError(updatePasswordError, '');
    passwordModal.classList.add('hidden');
});

passwordForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    setFormError(updatePasswordError, '');

    const newPassword = newPasswordInput.value;
    const confirmPassword = confirmPasswordInput.value;

    if (!newPassword) {
        const msg = 'Debes introducir una nueva contraseña.';
        setFormError(updatePasswordError, msg);
        showToast(msg, 'error');
        return;
    }

    if (newPassword.length < 6) {
        const msg = 'La contraseña debe tener al menos 6 caracteres.';
        setFormError(updatePasswordError, msg);
        showToast(msg, 'error');
        return;
    }

    if (!confirmPassword) {
        const msg = 'Debes confirmar la nueva contraseña.';
        setFormError(updatePasswordError, msg);
        showToast(msg, 'error');
        return;
    }

    if (newPassword !== confirmPassword) {
        const msg = 'Las contraseñas no coinciden.';
        setFormError(updatePasswordError, msg);
        showToast(msg, 'error');
        return;
    }

    const originalBtnText = savePasswordBtn.textContent;
    savePasswordBtn.textContent = 'Guardando...';
    savePasswordBtn.disabled = true;

    try {
        const { error: authUpdateError } = await supabase.auth.updateUser({
            password: newPassword
        });

        if (authUpdateError) {
            throw new Error(authUpdateError.message || 'No se pudo actualizar la contraseña.');
        }

        showToast('¡Contraseña actualizada con éxito!', 'success');
        newPasswordInput.value = '';
        confirmPasswordInput.value = '';
        setFormError(updatePasswordError, '');
        passwordModal.classList.add('hidden');
    } catch (error) {
        setFormError(updatePasswordError, error.message);
        showToast(error.message, 'error');
    } finally {
        savePasswordBtn.textContent = originalBtnText;
        savePasswordBtn.disabled = false;
    }
});

// --- 4. CONTROL DEL MODAL DE BORRADO DE CUENTA ---
openDeleteBtn.addEventListener('click', () => {
    deleteModal.classList.remove('hidden');
});

cancelDeleteBtn.addEventListener('click', () => {
    deleteModal.classList.add('hidden');
});

confirmDeleteBtn.addEventListener('click', async () => {
    confirmDeleteBtn.textContent = 'Borrando...';
    confirmDeleteBtn.disabled = true;

    try {
        const { error: deleteError } = await supabase.rpc('delete_my_user');

        if (deleteError) throw new Error('No se pudo eliminar la cuenta del sistema.');

        await supabase.auth.signOut();
        window.location.href = 'index.html';

    } catch (error) {
        console.error(error);
        showToast('Error al borrar la cuenta: ' + error.message, 'error');
        confirmDeleteBtn.textContent = 'Sí, borrar cuenta';
        confirmDeleteBtn.disabled = false;
        deleteModal.classList.add('hidden');
    }
});

// --- INICIALIZACIÓN ---
window.addEventListener('DOMContentLoaded', () => {
    applyDarkMode(getSavedDarkMode());
    loadProfileData();
});