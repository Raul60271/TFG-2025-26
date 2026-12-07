import { supabase } from './supabase.js';

// --- REFERENCIAS AL DOM ---
const updatePasswordForm = document.getElementById('update-password-form');
const newPasswordInput = document.getElementById('new-password');
const confirmNewPasswordInput = document.getElementById('confirm-new-password');
const updateBtn = document.getElementById('update-btn');
const toastNotification = document.getElementById('toast-notification');

// --- UTILIDADES DE INTERFAZ Y VALIDACIÓN ---
function showToast(message, type) {
    toastNotification.textContent = message;
    toastNotification.className = `toast show ${type}`;
    setTimeout(() => toastNotification.classList.remove('show'), 3500);
}

function validateNewPassword(password, confirmPassword) {
    if (password.length < 6) {
        return 'La contraseña debe tener al menos 6 caracteres.';
    }
    if (password !== confirmPassword) {
        return 'Las contraseñas no coinciden.';
    }
    return null;
}

// --- VERIFICACIÓN DE SESIÓN DE RECUPERACIÓN AL CARGAR ---
window.addEventListener('DOMContentLoaded', async () => {
    // Supabase procesa automáticamente el token de recuperación de la URL
    const { data: { session }, error } = await supabase.auth.getSession();

    if (error || !session) {
        showToast('El enlace de recuperación es inválido o ha caducado.', 'error');
        setTimeout(() => {
            window.location.href = 'index.html';
        }, 3500);
    }
});

// --- ACTUALIZACIÓN DE CONTRASEÑA ---
updatePasswordForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    const newPassword = newPasswordInput.value.trim();
    const confirmPassword = confirmNewPasswordInput.value.trim();

    const validationError = validateNewPassword(newPassword, confirmPassword);
    if (validationError) {
        showToast(validationError, 'error');
        return;
    }

    updateBtn.disabled = true;
    updateBtn.textContent = 'Actualizando...';

    try {
        const { error } = await supabase.auth.updateUser({ password: newPassword });
        if (error) throw error;

        showToast('¡Contraseña actualizada con éxito! Redirigiendo...', 'success');
        setTimeout(() => {
            window.location.href = 'dashboard.html';
        }, 2000);
    } catch (err) {
        showToast(err.message || 'Error al actualizar la contraseña.', 'error');
        updateBtn.disabled = false;
        updateBtn.textContent = 'Actualizar Contraseña';
    }
});