package py.minutri.app;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.widget.RemoteViews;
import java.text.SimpleDateFormat;
import java.util.Calendar;
import java.util.Locale;
import org.json.JSONObject;

/**
 * Widget de la pantalla del celular: calorías restantes, agua y racha.
 * Los datos los escribe la app (Preferences → SharedPreferences "CapacitorStorage", clave "widget").
 */
public class NutriWidget extends AppWidgetProvider {

    private static final Locale PY = new Locale("es", "PY");

    @Override
    public void onUpdate(Context context, AppWidgetManager manager, int[] ids) {
        for (int id : ids) manager.updateAppWidget(id, build(context));
    }

    /** La llama la app (plugin NutriWidget) cada vez que cambian los datos. */
    public static void updateAll(Context context) {
        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        int[] ids = manager.getAppWidgetIds(new ComponentName(context, NutriWidget.class));
        if (ids.length == 0) return;
        RemoteViews views = build(context);
        for (int id : ids) manager.updateAppWidget(id, views);
    }

    private static String day(int offset) {
        Calendar c = Calendar.getInstance();
        c.add(Calendar.DAY_OF_YEAR, offset);
        return new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(c.getTime());
    }

    private static String num(long n) {
        return String.format(PY, "%,d", n);
    }

    private static RemoteViews build(Context context) {
        RemoteViews v = new RemoteViews(context.getPackageName(), R.layout.widget_nutri);
        SharedPreferences prefs = context.getSharedPreferences("CapacitorStorage", Context.MODE_PRIVATE);
        String raw = prefs.getString("widget", null);

        if (raw == null) {
            v.setTextViewText(R.id.w_left, "—");
            v.setTextViewText(R.id.w_left_lbl, "Abrí Mi Nutri para empezar");
            v.setTextViewText(R.id.w_water, "—");
            v.setTextViewText(R.id.w_streak, "🔥 0");
            v.setProgressBar(R.id.w_kbar, 100, 0, false);
            v.setProgressBar(R.id.w_wbar, 100, 0, false);
        } else {
            try {
                JSONObject w = new JSONObject(raw);
                String date = w.optString("date");
                boolean isToday = day(0).equals(date);
                // Si la app no se abrió hoy, el día arranca de cero; la racha sigue viva si el último dato es de ayer.
                long goal = w.optLong("goal", 2000);
                long eaten = isToday ? w.optLong("eaten", 0) : 0;
                long water = isToday ? w.optLong("water", 0) : 0;
                long waterGoal = Math.max(1, w.optLong("waterGoal", 2500));
                long streak = isToday || day(-1).equals(date) ? w.optLong("streak", 0) : 0;
                boolean loggedToday = isToday && w.optBoolean("logged", false);
                long left = goal - eaten;

                v.setTextViewText(R.id.w_left, num(Math.abs(left)));
                v.setTextViewText(R.id.w_left_lbl, left >= 0 ? "kcal restantes" : "kcal de más");
                v.setProgressBar(R.id.w_kbar, 100, (int) Math.min(100, eaten * 100 / Math.max(1, goal)), false);
                v.setTextViewText(R.id.w_water, "💧 " + num(water) + " / " + num(waterGoal) + " ml");
                v.setProgressBar(R.id.w_wbar, 100, (int) Math.min(100, water * 100 / waterGoal), false);
                v.setTextViewText(R.id.w_streak, "🔥 " + streak);
                v.setTextViewText(R.id.w_hint, loggedToday ? "Racha a salvo hoy ✓" : "Registrá algo hoy para no cortar la racha");
            } catch (Exception e) {
                v.setTextViewText(R.id.w_left_lbl, "Abrí Mi Nutri para actualizar");
            }
        }

        int flags = PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE;
        Intent open = new Intent(context, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        v.setOnClickPendingIntent(R.id.w_root, PendingIntent.getActivity(context, 0, open, flags));
        v.setOnClickPendingIntent(R.id.w_scan, PendingIntent.getActivity(context, 1, action(context, "scan"), flags));
        v.setOnClickPendingIntent(R.id.w_add, PendingIntent.getActivity(context, 2, action(context, "water"), flags));
        return v;
    }

    private static Intent action(Context context, String what) {
        Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse("minutri://" + what), context, MainActivity.class);
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        return i;
    }
}
