import * as Notifications from "expo-notifications";
import { Platform } from "react-native";
import type { Expense } from "./api";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export async function requestNotifPermission(): Promise<boolean> {
  if (Platform.OS === "web") return false;
  try {
    const { status } = await Notifications.getPermissionsAsync();
    if (status === "granted") return true;
    const req = await Notifications.requestPermissionsAsync();
    return req.status === "granted";
  } catch {
    return false;
  }
}

export async function scheduleExpenseNotifications(expenses: Expense[]) {
  if (Platform.OS === "web") return;
  try {
    // Clear all scheduled to avoid duplicates
    await Notifications.cancelAllScheduledNotificationsAsync();

    for (const e of expenses) {
      if (e.status === "pago") continue;
      // Parse YYYY-MM-DD as local date
      const [y, m, d] = e.due_date.split("-").map(Number);
      if (!y || !m || !d) continue;
      // Schedule at 9:00 AM on the due date
      const trigger = new Date(y, m - 1, d, 9, 0, 0);
      if (trigger.getTime() <= Date.now()) continue; // past
      await Notifications.scheduleNotificationAsync({
        content: {
          title: "Vencimento hoje",
          body: `${e.title || "Despesa"} • R$ ${e.amount.toFixed(2)}`,
        },
        trigger: { type: "date", date: trigger } as any,
      });
      // Also schedule a 1-day-before reminder
      const remind = new Date(trigger.getTime() - 24 * 60 * 60 * 1000);
      if (remind.getTime() > Date.now()) {
        await Notifications.scheduleNotificationAsync({
          content: {
            title: "Vence amanhã",
            body: `${e.title || "Despesa"} • R$ ${e.amount.toFixed(2)}`,
          },
          trigger: { type: "date", date: remind } as any,
        });
      }
    }
  } catch (e) {
    console.warn("Notif error", e);
  }
}
