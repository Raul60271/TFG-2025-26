import { supabase } from './supabase.js';

const DARK_MODE_STORAGE_KEY = 'app_dark_mode';

// --- REFERENCIAS AL DOM ---
const userNameSpan = document.getElementById('user-name');
const logoutBtn = document.getElementById('logout-btn');
const profileTrigger = document.getElementById('profile-trigger');
const profileDropdown = document.getElementById('profile-dropdown');
const toastNotification = document.getElementById('toast-notification');
const darkModeSwitch = document.getElementById('dark-mode-switch');

let currentUserId = null;

// --- UTILIDADES DE TEMA OSCURO Y NOTIFICACIONES ---
function getSavedDarkMode() {
    return localStorage.getItem(DARK_MODE_STORAGE_KEY) === 'true';
}

function applyDarkMode(enabled) {
    document.body.classList.toggle('dark-mode', Boolean(enabled));
}

function showToast(message, type = 'success') {
    if (!toastNotification) return;
    toastNotification.textContent = message;
    toastNotification.className = `toast show ${type}`;
    setTimeout(() => toastNotification.classList.remove('show'), 3000);
}

async function syncDarkModeToDb(isDark) {
    if (!currentUserId) return;
    await supabase
        .from('users')
        .update({ dark_mode: Boolean(isDark) })
        .eq('id', currentUserId);
}

// --- AUTENTICACIÓN Y CARGA DE PERFIL ---
function renderHeaderAvatar(username, avatarUrl) {
    if (userNameSpan) userNameSpan.textContent = username;

    const avatarPlaceholder = document.getElementById('avatar-placeholder');
    const userAvatar = document.getElementById('user-avatar');
    if (!avatarPlaceholder) return;

    if (avatarUrl && userAvatar) {
        userAvatar.src = avatarUrl;
        userAvatar.classList.remove('hidden');
        avatarPlaceholder.classList.add('hidden');
    } else {
        avatarPlaceholder.textContent = username.charAt(0);
    }
}

async function checkAuthAndLoadProfile() {
    const { data: { session }, error: sessionError } = await supabase.auth.getSession();
    if (!session || sessionError) {
        window.location.href = 'index.html';
        return null;
    }

    if (!session.user?.email_confirmed_at) {
        await supabase.auth.signOut();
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
        renderHeaderAvatar(userData.username, userData.profile_picture_url);

        // Sincronizar preferencia de modo oscuro desde la base de datos si está definida
        if (typeof userData.dark_mode === 'boolean') {
            localStorage.setItem(DARK_MODE_STORAGE_KEY, String(userData.dark_mode));
            applyDarkMode(userData.dark_mode);
            if (darkModeSwitch) darkModeSwitch.checked = userData.dark_mode;
        }
    }

    return currentUserId;
}

// --- EVENTOS DE NAVEGACIÓN Y CONFIGURACIÓN ---
profileTrigger?.addEventListener('click', (e) => {
    e.stopPropagation();
    profileDropdown?.classList.toggle('hidden');
});

document.addEventListener('click', (event) => {
    if (
        profileTrigger &&
        profileDropdown &&
        !profileTrigger.contains(event.target) &&
        !profileDropdown.contains(event.target)
    ) {
        profileDropdown.classList.add('hidden');
    }
});

logoutBtn?.addEventListener('click', async (e) => {
    e.preventDefault();
    const { error } = await supabase.auth.signOut();
    if (!error) {
        window.location.href = 'index.html';
    }
});

darkModeSwitch?.addEventListener('change', async (e) => {
    const isDark = Boolean(e.target.checked);
    localStorage.setItem(DARK_MODE_STORAGE_KEY, String(isDark));
    applyDarkMode(isDark);
    await syncDarkModeToDb(isDark);
    showToast(isDark ? 'Modo oscuro activado' : 'Modo normal activado', 'success');
});

// --- INICIALIZACIÓN ---
window.addEventListener('DOMContentLoaded', async () => {
    const initialDark = getSavedDarkMode();
    if (darkModeSwitch) darkModeSwitch.checked = initialDark;
    applyDarkMode(initialDark);
    await checkAuthAndLoadProfile();
});