import { supabase } from './supabase.js';

const RESET_REDIRECT_URL = 'https://gestordetareastfgraulsanromanduran.netlify.app/actualizar-password.html';

// --- REFERENCIAS AL DOM ---
const recoveryForm = document.getElementById('recovery-form');
const recoveryEmailInput = document.getElementById('recovery-email');
const recoveryBtn = document.getElementById('recovery-btn');
const toastNotification = document.getElementById('toast-notification');

// --- UTILIDAD DE NOTIFICACIONES ---
function showToast(message, type) {
    toastNotification.textContent = message;
    toastNotification.className = `toast show ${type}`;
    setTimeout(() => toastNotification.classList.remove('show'), 3500);
}

// --- ENVÍO DE CORREO DE RECUPERACIÓN ---
recoveryForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = recoveryEmailInput.value.trim();

    recoveryBtn.disabled = true;
    recoveryBtn.textContent = 'Enviando...';

    try {
        // 1. Verificar que la cuenta exista y tenga el correo confirmado antes de enviar el enlace
        const { data: isVerified, error: verifyError } = await supabase.rpc('is_email_verified', {
            target_email: email
        });
        if (verifyError) throw verifyError;

        if (!isVerified) {
            showToast('Falta verificar tu cuenta. Busca el enlace de activación en tu correo electrónico antes de cambiar la contraseña.', 'error');
            return;
        }

        // 2. Solicitar a Supabase el correo de restablecimiento de contraseña
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
            redirectTo: RESET_REDIRECT_URL
        });
        if (error) throw error;

        showToast('¡Correo de recuperación enviado con éxito! Revisa tu bandeja.', 'success');
        recoveryEmailInput.value = '';
    } catch (err) {
        showToast(err.message || 'No se pudo procesar la solicitud.', 'error');
    } finally {
        recoveryBtn.disabled = false;
        recoveryBtn.textContent = 'Enviar Enlace';
    }
});