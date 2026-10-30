/**
 * WhatsApp-style Presence & Last Active Formatter
 * Accurately formats last active timestamps with friendly relative terminology.
 */

export function formatLastActive(lastActiveAt) {
  if (!lastActiveAt) return null;

  try {
    const d = new Date(lastActiveAt);
    if (isNaN(d.getTime())) return null;

    const now = new Date();
    const diffMs = Math.max(0, now.getTime() - d.getTime());

    // 1. Within 3 minutes -> "Active now"
    if (diffMs < 3 * 60 * 1000) {
      return {
        status: 'online',
        isOnline: true,
        label: 'Active now',
        shortLabel: 'Active now',
      };
    }

    // 2. Within 60 minutes -> "Active Xm ago"
    if (diffMs < 60 * 60 * 1000) {
      const mins = Math.max(1, Math.floor(diffMs / (60 * 1000)));
      return {
        status: 'recent',
        isOnline: false,
        label: `Active ${mins}m ago`,
        shortLabel: `${mins}m ago`,
      };
    }

    const timeStr = d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });

    // 3. Today -> "Last active today at 3:15 PM"
    const isToday = d.toDateString() === now.toDateString();
    if (isToday) {
      return {
        status: 'today',
        isOnline: false,
        label: `Last active today at ${timeStr}`,
        shortLabel: `Today ${timeStr}`,
      };
    }

    // 4. Yesterday -> "Last active yesterday at 4:20 PM"
    const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    const isYesterday = d.toDateString() === yesterday.toDateString();
    if (isYesterday) {
      return {
        status: 'yesterday',
        isOnline: false,
        label: `Last active yesterday at ${timeStr}`,
        shortLabel: `Yest. ${timeStr}`,
      };
    }

    // 5. Within 6 days -> "Last active on Wed at 2:10 PM"
    if (diffMs < 6 * 24 * 60 * 60 * 1000) {
      const weekday = d.toLocaleDateString([], { weekday: 'short' });
      return {
        status: 'week',
        isOnline: false,
        label: `Last active on ${weekday} at ${timeStr}`,
        shortLabel: `${weekday} ${timeStr}`,
      };
    }

    // 6. Older date -> "Last active on Oct 24 at 10:15 AM"
    const dateStr = d.toLocaleDateString([], { month: 'short', day: 'numeric' });
    return {
      status: 'older',
      isOnline: false,
      label: `Last active on ${dateStr}`,
      shortLabel: dateStr,
    };
  } catch (e) {
    return null;
  }
}

