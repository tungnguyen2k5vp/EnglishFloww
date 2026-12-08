package com.englishflow.mobile;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.widget.RemoteViews;
import org.json.JSONArray;
import org.json.JSONObject;
import java.time.LocalDate;

public final class VocabularyWidget extends AppWidgetProvider {
    static boolean validRoute(String route) { return route != null && route.length()<=700 && route.matches("#(?:dictionary|collection)/[a-zA-Z0-9._~%+'-]{1,650}") && !java.util.regex.Pattern.compile("%(?![a-fA-F0-9]{2})").matcher(route).find(); }
    static boolean save(Context context,String json) {
        if (json == null || json.length()>65536) return false;
        try {
            JSONArray input = new JSONArray(json), clean = new JSONArray();
            if (input.length()>100) return false;
            for(int i=0;i<input.length();i++) {
                JSONObject item = input.getJSONObject(i);
                String term = item.getString("term").trim(), meaning = item.getString("meaning").trim(), route = item.getString("route");
                if (term.isEmpty()||term.length()>120||meaning.isEmpty()||meaning.length()>300||!validRoute(route)) return false;
                clean.put(new JSONObject().put("term",term).put("meaning",meaning).put("route",route));
            }
            if(!context.getSharedPreferences("vocabularyWidget",Context.MODE_PRIVATE).edit().putString("words",clean.toString()).commit())return false;
            refresh(context);return true;
        }catch(org.json.JSONException|RuntimeException error){return false;}
    }
    static void refresh(Context context) {
        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        render(context,manager,manager.getAppWidgetIds(new ComponentName(context,VocabularyWidget.class)));
    }
    private static void render(Context context,AppWidgetManager manager,int[] ids) {
        if(ids.length==0)return;
        String term="Từ vựng của bạn", meaning="Lưu từ trong EnglishFlow để hiển thị ở đây.", route="#vocabulary";
        try {
            JSONArray words = new JSONArray(context.getSharedPreferences("vocabularyWidget",Context.MODE_PRIVATE).getString("words","[]"));
            if(words.length()>0){JSONObject word=words.getJSONObject((int)Math.floorMod(LocalDate.now().toEpochDay(),words.length()));term=word.getString("term");meaning=word.getString("meaning");String candidate=word.getString("route");if(validRoute(candidate))route=candidate;}
        }catch(org.json.JSONException ignored){ }
        for(int id:ids) {
            RemoteViews views = new RemoteViews(context.getPackageName(),R.layout.vocabulary_widget);
            views.setTextViewText(R.id.widget_term,term);views.setTextViewText(R.id.widget_meaning,meaning);
            views.setContentDescription(R.id.widget_root,term + ". " + meaning + ". Chạm để mở trong EnglishFlow.");
            Intent open = new Intent(context,MainActivity.class).setAction("com.englishflow.mobile.OPEN_WORD."+id).putExtra("route",route).addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP|Intent.FLAG_ACTIVITY_SINGLE_TOP);
            PendingIntent tap=PendingIntent.getActivity(context,id,open,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
            views.setOnClickPendingIntent(R.id.widget_root,tap);
            manager.updateAppWidget(id,views);
        }
    }
    @Override public void onUpdate(Context context,AppWidgetManager manager,int[] ids){render(context,manager,ids);}
    @Override public void onEnabled(Context context){refresh(context);}
}
