import { supabase } from './supabase.js';

// --- REFERENCIAS AL DOM ---
const toastNotification = document.getElementById('toast-notification');
const loginSection = document.getElementById('login-section');
const registerSection = document.getElementById('register-section');
const goToRegisterBtn = document.getElementById('go-to-register');
const goToLoginBtn = document.getElementById('go-to-login');
const loginForm = document.getElementById('login-form');
const registerForm = document.getElementById('register-form');

// --- UTILIDADES DE INTERFAZ Y ERRORES ---
function showToast(message, type) {
    toastNotification.textContent = message;
    toastNotification.className = `toast show ${type}`;
    setTimeout(() => toastNotification.classList.remove('show'), 4500);
}

function toggleAuthView(showRegister) {
    loginSection.classList.toggle('hidden', showRegister);
    registerSection.classList.toggle('hidden', !showRegister);
}

function mapAuthError(error, mode) {
    const msg = error?.message || '';
    if (msg.includes('rate limit')) {
        return mode === 'login'
            ? 'Demasiados intentos fallidos. Por tu seguridad, espera unos minutos.'
            : 'Has alcanzado el límite de registros. Por favor, espera unos minutos.';
    }
    if (mode === 'register') {
        if (msg.includes('foreign key constraint') || msg.includes('already registered')) {
            return 'Ese correo o nombre de usuario ya pertenecen a otra cuenta.';
        }
        if (msg.includes('Password should be at least')) {
            return 'Tu contraseña es muy corta. Usa al menos 6 caracteres.';
        }
        return msg ? `Error: ${msg}` : 'No hemos podido crear tu cuenta. Inténtalo más tarde.';
    }
    if (msg.includes('Email not confirmed')) {
        return 'Falta verificar tu cuenta. Busca el enlace de activación en tu correo electrónico.';
    }
    if (msg.includes('Invalid login credentials')) {
        return 'Correo o contraseña incorrectos. Revísalos e inténtalo de nuevo.';
    }
    return 'Ocurrió un error al intentar iniciar sesión.';
}

// --- NAVEGACIÓN ENTRE LOGIN Y REGISTRO ---
goToRegisterBtn.addEventListener('click', (e) => {
    e.preventDefault();
    toggleAuthView(true);
});

goToLoginBtn.addEventListener('click', (e) => {
    e.preventDefault();
    toggleAuthView(false);
});

// --- REGISTRO DE USUARIO ---
registerForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    const username = document.getElementById('register-username').value.trim();
    const email = document.getElementById('register-email').value.trim();
    const password = document.getElementById('register-password').value;
    const confirmPassword = document.getElementById('register-confirm-password').value;

    if (password !== confirmPassword) {
        showToast('Las contraseñas no coinciden. Por favor, escríbelas de nuevo.', 'error');
        return;
    }

    try {
        // 1. Crear cuenta en Supabase Auth y registrar perfil público en "users"
        const { data: authData, error: authError } = await supabase.auth.signUp({ email, password });
        if (authError) throw authError;

        if (authData.user) {
            const { error: dbError } = await supabase
                .from('users')
                .insert([{ id: authData.user.id, email, username }]);
            if (dbError) throw dbError;

            // Cerrar sesión si se abrió automáticamente antes de verificar el correo
            if (authData.session) await supabase.auth.signOut();

            showToast('¡Cuenta creada! Revisa tu bandeja de entrada y verifica tu correo para poder entrar.', 'success');
            registerForm.reset();
            toggleAuthView(false);
        }
    } catch (error) {
        console.error('Error en el registro:', error);
        showToast(mapAuthError(error, 'register'), 'error');
    }
});

// --- INICIO DE SESIÓN ---
loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    const email = document.getElementById('login-email').value.trim();
    const password = document.getElementById('login-password').value;

    try {
        const { data, error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;

        if (!data.user?.email_confirmed_at) {
            await supabase.auth.signOut();
            showToast('Falta verificar tu cuenta. Busca el enlace de activación en tu correo electrónico.', 'error');
            return;
        }

        window.location.href = 'dashboard.html';
    } catch (error) {
        console.error('Error en el inicio de sesión:', error);
        showToast(mapAuthError(error, 'login'), 'error');
    }
});