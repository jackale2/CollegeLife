let Haptics: any = null;

async function loadHaptics() {
    if (!Haptics) {
        try {
            Haptics = require('expo-haptics');
        } catch {
            Haptics = null;
        }
    }
    return Haptics;
}

export async function triggerHaptic(
    type: 'light' | 'medium' | 'heavy' | 'success' | 'warning' | 'error' = 'light'
) {
    const h = await loadHaptics();
    if (!h) return;
    try {
        switch (type) {
            case 'success':
                await h.notificationAsync(h.NotificationFeedbackType.Success);
                break;
            case 'warning':
                await h.notificationAsync(h.NotificationFeedbackType.Warning);
                break;
            case 'error':
                await h.notificationAsync(h.NotificationFeedbackType.Error);
                break;
            case 'heavy':
                await h.impactAsync(h.ImpactFeedbackStyle.Heavy);
                break;
            case 'medium':
                await h.impactAsync(h.ImpactFeedbackStyle.Medium);
                break;
            default:
                await h.impactAsync(h.ImpactFeedbackStyle.Light);
        }
    } catch {}
}

export async function selectionHaptic() {
    const h = await loadHaptics();
    if (!h) return;
    try {
        await h.selectionAsync();
    } catch {}
}
