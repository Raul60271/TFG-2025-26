import { supabase } from './supabase.js';

const DISMISSED_EXPIRING_KEY = 'dismissed_expiring_notifications_v1';

// --- UTILIDADES DE FECHA LOCAL ---
function formatLocalDate(dateObj) {
    const y = dateObj.getFullYear();
    const m = String(dateObj.getMonth() + 1).padStart(2, '0');
    const d = String(dateObj.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
}

function getOffsetLocalDateStr(offsetDays) {
    const d = new Date();
    d.setDate(d.getDate() + offsetDays);
    return formatLocalDate(d);
}

// --- GESTIÓN LOCAL DE AVISOS DE VENCIMIENTO DESCARTADOS ---
function getDismissedExpiringSet() {
    try {
        const arr = JSON.parse(localStorage.getItem(DISMISSED_EXPIRING_KEY) || '[]');
        return new Set(Array.isArray(arr) ? arr : []);
    } catch {
        return new Set();
    }
}

function dismissExpiringKey(key) {
    try {
        const setObj = getDismissedExpiringSet();
        setObj.add(key);
        localStorage.setItem(DISMISSED_EXPIRING_KEY, JSON.stringify([...setObj]));
    } catch {
        // Ignorar errores de almacenamiento local
    }
}

// --- OPERACIONES DE NOTIFICACIONES PERSISTENTES EN SUPABASE ---
export async function notifyGroupAdded(targetUserId, groupId, groupName) {
    if (!targetUserId || !groupId) return;
    await supabase.from('notifications').insert([{
        user_id: targetUserId,
        group_id: groupId,
        type: 'group_added',
        title: 'Nuevo grupo',
        message: `Te han añadido al grupo "${groupName}".`
    }]);
}

export async function notifyGroupTaskAssigned(targetUserId, groupId, taskId, groupName, taskTitle) {
    if (!targetUserId || !groupId || !taskId) return;
    await supabase.from('notifications').insert([{
        user_id: targetUserId,
        group_id: groupId,
        task_id: taskId,
        type: 'group_task_assigned',
        title: `Tarea en ${groupName}`,
        message: `Se te ha asignado la tarea "${taskTitle}".`
    }]);
}

export async function deleteNotificationsForUserInGroup(userId, groupId) {
    if (!userId || !groupId) return;
    await supabase.from('notifications').delete().eq('user_id', userId).eq('group_id', groupId);
}

export async function deleteNotificationsForGroup(groupId) {
    if (!groupId) return;
    await supabase.from('notifications').delete().eq('group_id', groupId);
}

// --- CONSTRUCCIÓN DE AVISOS POR PRÓXIMO VENCIMIENTO (HOY / MAÑANA) ---
function buildExpiringItems(tasks, targetDateStr, prefix, meta, dismissedSet) {
    return (tasks || [])
        .filter(t => t.due_date === targetDateStr)
        .map(t => {
            const key = `${prefix}_${t.id}_${t.due_date}`;
            if (dismissedSet.has(key)) return null;
            const scope = t.groups?.name || 'Personal';
            return {
                kind: 'expiring',
                dismissKey: key,
                icon: meta.icon,
                accentColor: meta.accentColor,
                title: `${meta.label} (${scope})`,
                message: `La tarea "${t.title}" vence ${meta.whenText} (${t.due_date}).`
            };
        })
        .filter(Boolean);
}

// --- CARGA Y RENDERIZADO DEL PANEL LATERAL DE NOTIFICACIONES ---
export async function refreshNotificationsPanel(userId) {
    const listEl = document.getElementById('notifications-list');
    const badgeEl = document.getElementById('notifications-count-badge');
    if (!listEl || !userId) return;

    const todayStr = getOffsetLocalDateStr(0);
    const tomorrowStr = getOffsetLocalDateStr(1);
    const targetDates = [todayStr, tomorrowStr];
    const dismissedExpiring = getDismissedExpiringSet();

    // Consultar notificaciones guardadas y tareas pendientes que vencen hoy o mañana
    const [
        { data: dbNotifications },
        { data: personalTasks },
        { data: groupTasks }
    ] = await Promise.all([
        supabase
            .from('notifications')
            .select('id, group_id, task_id, type, title, message, created_at')
            .eq('user_id', userId)
            .order('created_at', { ascending: false }),
        supabase
            .from('personal_tasks')
            .select('id, title, due_date, is_completed')
            .eq('user_id', userId)
            .eq('is_completed', false)
            .in('due_date', targetDates),
        supabase
            .from('group_tasks')
            .select('id, title, due_date, is_completed, group_id, groups(name)')
            .eq('assigned_to', userId)
            .eq('is_completed', false)
            .in('due_date', targetDates)
    ]);

    const todayMeta = { icon: '⚠️', accentColor: '#dc3545', label: 'Expira hoy', whenText: 'hoy' };
    const tomorrowMeta = { icon: '⏳', accentColor: '#fd7e14', label: 'Expira mañana', whenText: 'mañana' };

    const items = [
        ...buildExpiringItems(personalTasks, todayStr, 'personal', todayMeta, dismissedExpiring),
        ...buildExpiringItems(groupTasks, todayStr, 'group', todayMeta, dismissedExpiring),
        ...buildExpiringItems(personalTasks, tomorrowStr, 'personal', tomorrowMeta, dismissedExpiring),
        ...buildExpiringItems(groupTasks, tomorrowStr, 'group', tomorrowMeta, dismissedExpiring),
        ...(dbNotifications || []).map(n => {
            const isGroupAdded = n.type === 'group_added';
            return {
                kind: 'db',
                id: n.id,
                icon: isGroupAdded ? '👥' : '📌',
                accentColor: isGroupAdded ? '#28a745' : '#007bff',
                title: n.title,
                message: n.message
            };
        })
    ];

    if (badgeEl) badgeEl.textContent = String(items.length);

    listEl.innerHTML = '';
    if (items.length === 0) {
        listEl.innerHTML = '<li class="empty-state" style="font-size: 13px; color: #888; text-align: center; padding: 12px 0;">No tienes notificaciones.</li>';
        return;
    }

    items.forEach(item => {
        const li = document.createElement('li');
        li.className = 'notification-item';
        li.style.borderLeftColor = item.accentColor;

        li.innerHTML = `
            <div class="notification-body">
                <div class="notification-title">${item.icon} ${item.title}</div>
                <div class="notification-message">${item.message}</div>
            </div>
            <button type="button" class="notification-delete-btn" title="Eliminar notificación">✕</button>
        `;

        const delBtn = li.querySelector('.notification-delete-btn');
        delBtn.addEventListener('click', async () => {
            delBtn.disabled = true;
            if (item.kind === 'db') {
                await supabase.from('notifications').delete().eq('id', item.id);
            } else {
                dismissExpiringKey(item.dismissKey);
            }
            await refreshNotificationsPanel(userId);
        });

        listEl.appendChild(li);
    });
}