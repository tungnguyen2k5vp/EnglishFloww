package com.englishflow.mobile;

import android.app.Activity;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.media.AudioManager;
import android.media.MediaPlayer;
import android.media.MediaRecorder;
import android.net.Uri;
import android.os.Bundle;
import android.provider.DocumentsContract;
import android.speech.tts.TextToSpeech;
import android.view.View;
import android.view.WindowInsets;
import android.webkit.*;
import android.widget.Toast;
import android.widget.FrameLayout;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.*;

public final class MainActivity extends Activity {
    private static final String HOST = "appassets.androidplatform.net";
    private WebView web;
    private TextToSpeech tts;
    private volatile boolean speechReady;
    private ValueCallback<Uri[]> fileCallback;
    private byte[] exportBytes;
    private File exportFile;
    private String exportFileName;
    private boolean binaryFinishing;
    private MediaRecorder recorder;
    private MediaPlayer player;
    private AudioManager audioManager;
    private File recording;
    private boolean pendingRecord;
    private boolean pendingReminderPermission;
    private boolean destroyed;
    private final ExecutorService scoreWorker = Executors.newSingleThreadExecutor();
    private final AtomicInteger scoreGeneration = new AtomicInteger();
    private final AtomicBoolean scoreBusy = new AtomicBoolean();
    private Pronunciation pronunciation;
    private final AudioManager.OnAudioFocusChangeListener focusListener = change -> {
        if (change < 0) runOnUiThread(() -> { stopAudio(); audioEvent("stopped", "Âm thanh đã tạm dừng do ứng dụng khác sử dụng microphone hoặc loa."); });
    };

    @Override public void onCreate(Bundle saved) {
        super.onCreate(saved);
        audioManager = (AudioManager) getSystemService(AUDIO_SERVICE);
        pronunciation = new Pronunciation(this);
        // Keep the active clip out of evictable cache; discard it on the next launch or activity destruction.
        recording = new File(getFilesDir(), "shadowing.m4a");
        if (recording.isFile() && !recording.delete()) toast("Không xóa được bản ghi cũ. Hãy kiểm tra bộ nhớ ứng dụng.");
        getWindow().setStatusBarColor(Color.WHITE);
        getWindow().setNavigationBarColor(Color.WHITE);
        getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR);
        web = new WebView(this);
        WebView.setWebContentsDebuggingEnabled((getApplicationInfo().flags & android.content.pm.ApplicationInfo.FLAG_DEBUGGABLE) != 0);
        web.setBackgroundColor(Color.WHITE);
        FrameLayout content = new FrameLayout(this);
        content.addView(web, new FrameLayout.LayoutParams(FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT));
        content.setOnApplyWindowInsetsListener((v, insets) -> {
            if (android.os.Build.VERSION.SDK_INT >= 30) {
                android.graphics.Insets bars = insets.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.ime());
                v.setPadding(bars.left, bars.top, bars.right, bars.bottom);
                return WindowInsets.CONSUMED;
            }
            return insets;
        });
        setContentView(content);
        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(true);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setMediaPlaybackRequiresUserGesture(true);
        web.addJavascriptInterface(new Device(), "EnglishFlowDevice");
        web.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                if (!"https".equals(uri.getScheme()) || !HOST.equals(uri.getHost())) return blocked();
                String path = uri.getPath();
                if (path == null || path.contains("..") || path.contains("\\")) return blocked();
                if (path.equals("/")) path = "/mobile.html";
                try {
                    InputStream input = getAssets().open(path.substring(1));
                    long size = input.available(), start = 0, end = size - 1;
                    String range = request.getRequestHeaders().get("Range");
                    if (range == null) range = request.getRequestHeaders().get("range");
                    Map<String,String> headers = new HashMap<>();
                    headers.put("Content-Security-Policy", "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' blob:; font-src 'self' data:; connect-src 'self'; frame-src 'none'; object-src 'none'; base-uri 'none'");
                    headers.put("X-Content-Type-Options", "nosniff");
                    headers.put("Accept-Ranges", "bytes");
                    if (range != null) {
                        java.util.regex.Matcher match = java.util.regex.Pattern.compile("bytes=([0-9]*)-([0-9]*)").matcher(range);
                        try {
                            if (!match.matches() || match.group(1).isEmpty() && match.group(2).isEmpty()) throw new NumberFormatException();
                            start = match.group(1).isEmpty() ? Math.max(0,size-Long.parseLong(match.group(2))) : Long.parseLong(match.group(1));
                            end = !match.group(1).isEmpty() && !match.group(2).isEmpty() ? Math.min(size-1,Long.parseLong(match.group(2))) : size-1;
                            if (start < 0 || start >= size || end < start) throw new NumberFormatException();
                        } catch (NumberFormatException e) {
                            input.close();
                            headers.put("Content-Range", "bytes */" + size);
                            return new WebResourceResponse(mime(path), null, 416, "Range Not Satisfiable", headers, new ByteArrayInputStream(new byte[0]));
                        }
                    }
                    long length = Math.max(0,end-start+1);
                    headers.put("Content-Length", String.valueOf(length));
                    if (range != null) headers.put("Content-Range", "bytes " + start + "-" + end + "/" + size);
                    // Android WebView applies Range to this stream itself; pre-skipping would apply it twice.
                    return new WebResourceResponse(mime(path), null, range == null ? 200 : 206, range == null ? "OK" : "Partial Content", headers, range == null ? input : untilEnd(input,end+1));
                } catch (IOException e) { return blocked(); }
            }
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                if ("https".equals(uri.getScheme()) && HOST.equals(uri.getHost())) return false;
                if (request.isForMainFrame() && "https".equals(uri.getScheme())) {
                    try { startActivity(new Intent(Intent.ACTION_VIEW, uri)); }
                    catch (android.content.ActivityNotFoundException e) { toast("Không có trình duyệt để mở liên kết."); }
                }
                return true;
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
                if (fileCallback != null) fileCallback.onReceiveValue(null);
                fileCallback = callback;
                Intent pick = new Intent(Intent.ACTION_OPEN_DOCUMENT).setType("*/*").addCategory(Intent.CATEGORY_OPENABLE);
                for (String accept : params.getAcceptTypes()) {
                    if (accept.contains(".efpack") || accept.contains("application/octet-stream")) {
                        pick.putExtra(DocumentsContract.EXTRA_INITIAL_URI, Uri.parse("content://com.android.externalstorage.documents/document/primary%3ADownload"));
                        break;
                    }
                }
                try { startActivityForResult(pick, 10); }
                catch (android.content.ActivityNotFoundException e) { fileCallback.onReceiveValue(null); fileCallback = null; toast("Không mở được trình chọn tệp."); }
                return true;
            }
        });
        tts = new TextToSpeech(this, status -> {
            if (status == TextToSpeech.SUCCESS && !destroyed && tts != null) {
                int language = tts.setLanguage(Locale.US);
                speechReady = language != TextToSpeech.LANG_MISSING_DATA && language != TextToSpeech.LANG_NOT_SUPPORTED;
                tts.setSpeechRate(0.85f);
            }
        });
        tts.setOnUtteranceProgressListener(new android.speech.tts.UtteranceProgressListener() {
            @Override public void onStart(String id) { audioEvent("speech-started", null); }
            @Override public void onDone(String id) { audioManager.abandonAudioFocus(focusListener); audioEvent("speech-finished", null); }
            @Override public void onError(String id) { audioManager.abandonAudioFocus(focusListener); audioEvent("error", "Giọng đọc không khả dụng. Kiểm tra gói giọng tiếng Anh trong Android."); }
        });
        ReminderReceiver.schedule(this);
        web.loadUrl("https://" + HOST + "/mobile.html" + launchRoute(getIntent()));
    }

    private static String launchRoute(Intent intent) {
        String route = intent == null ? null : intent.getStringExtra("route");
        return "#review".equals(route) || "#vocabulary".equals(route) || VocabularyWidget.validRoute(route) ? route : "";
    }
    @Override protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        String route = launchRoute(intent);
        if (!route.isEmpty() && web != null) web.evaluateJavascript("location.hash=" + org.json.JSONObject.quote(route),null);
    }
    private void reminderEvent(String message) {
        if (destroyed || web == null) return;
        org.json.JSONObject detail = ReminderReceiver.status(this);
        try {
            if (pendingReminderPermission) detail.put("permission","pending");
            if (message != null) detail.put("message",message);
        } catch (org.json.JSONException ignored) { }
        String json = detail.toString();
        web.post(() -> { if (!destroyed) web.evaluateJavascript("window.dispatchEvent(new CustomEvent('ef-reminder',{detail:" + json + "}))",null); });
    }

    private WebResourceResponse blocked() {
        return new WebResourceResponse("text/plain", "UTF-8", 404, "Not Found", Collections.emptyMap(), new ByteArrayInputStream(new byte[0]));
    }
    // WebView skips the range start; this stream enforces only its inclusive end.
    private static InputStream untilEnd(InputStream input,long length) {
        return new FilterInputStream(input) {
            private long remaining=length;
            @Override public int read() throws IOException {if(remaining<=0)return -1;int n=in.read();if(n!=-1)remaining--;return n;}
            @Override public int read(byte[] data,int offset,int count) throws IOException {if(remaining<=0)return -1;int n=in.read(data,offset,(int)Math.min(count,remaining));if(n>0)remaining-=n;return n;}
            @Override public long skip(long count) throws IOException {long n=in.skip(Math.min(count,remaining));remaining-=n;return n;}
            @Override public int available() throws IOException {return (int)Math.min(in.available(),remaining);}
        };
    }
    private static String mime(String path) {
        if (path.endsWith(".html")) return "text/html";
        if (path.endsWith(".js")) return "application/javascript";
        if (path.endsWith(".css")) return "text/css";
        if (path.endsWith(".json")) return "application/json";
        if (path.endsWith(".svg")) return "image/svg+xml";
        String type = MimeTypeMap.getSingleton().getMimeTypeFromExtension(MimeTypeMap.getFileExtensionFromUrl(path));
        return type == null ? "application/octet-stream" : type;
    }
    private void toast(String message) { runOnUiThread(() -> Toast.makeText(this, message, Toast.LENGTH_LONG).show()); }
    private void audioEvent(String state, String message) {
        if (destroyed) return;
        try {
            org.json.JSONObject detail = new org.json.JSONObject().put("state", state);
            if (message != null) detail.put("message", message);
            String json = detail.toString();
            web.post(() -> { if (!destroyed) web.evaluateJavascript("window.dispatchEvent(new CustomEvent('ef-audio',{detail:" + json + "}))", null); });
        } catch (org.json.JSONException ignored) { toast("Không gửi được trạng thái âm thanh."); }
    }
    private boolean focus() {
        return audioManager.requestAudioFocus(focusListener, AudioManager.STREAM_MUSIC, AudioManager.AUDIOFOCUS_GAIN_TRANSIENT) == AudioManager.AUDIOFOCUS_REQUEST_GRANTED;
    }
    private void startRecording() {
        pendingRecord = false;
        stopAudio();
        if (!focus()) { audioEvent("error", "Âm thanh đang được ứng dụng khác sử dụng. Hãy thử lại."); return; }
        try {
            recorder = new MediaRecorder();
            recorder.setAudioSource(MediaRecorder.AudioSource.MIC);
            recorder.setOutputFormat(MediaRecorder.OutputFormat.MPEG_4);
            recorder.setAudioEncoder(MediaRecorder.AudioEncoder.AAC);
            recorder.setAudioEncodingBitRate(64000);
            recorder.setAudioSamplingRate(44100);
            recorder.setOutputFile(recording.getAbsolutePath());
            recorder.setMaxDuration(30000);
            recorder.setOnInfoListener((r, what, extra) -> { if (what == MediaRecorder.MEDIA_RECORDER_INFO_MAX_DURATION_REACHED) finishRecording(); });
            recorder.setOnErrorListener((r, what, extra) -> { stopAudio(); audioEvent("error", "Ghi âm bị gián đoạn. Hãy thử lại."); });
            recorder.prepare(); recorder.start();
            audioEvent("recording", null);
        } catch (IOException | RuntimeException e) { stopAudio(); audioEvent("error", "Không dùng được microphone. Kiểm tra quyền và thử lại."); }
    }
    private void finishRecording() {
        if (recorder == null) return;
        MediaRecorder active = recorder;
        recorder = null;
        boolean success = false;
        try { active.stop(); success = recording.isFile() && recording.length() > 0; }
        catch (RuntimeException e) { /* A recording shorter than one audio frame cannot be played. */ }
        finally { active.release(); audioManager.abandonAudioFocus(focusListener); }
        audioEvent(success ? "ready" : "error", success ? null : "Bản ghi quá ngắn. Hãy nói trong ít nhất một giây rồi thử lại.");
    }
    private void stopAudio() {
        scoreGeneration.incrementAndGet();
        pendingRecord = false;
        finishRecording();
        if (player != null) { player.release(); player = null; }
        if (tts != null) tts.stop();
        audioManager.abandonAudioFocus(focusListener);
    }

    public final class Device {
        @JavascriptInterface public String reminderStatus() { return ReminderReceiver.status(MainActivity.this).toString(); }
        @JavascriptInterface public boolean configureReminder(boolean enabled,String time,String end) {
            if (!ReminderSchedule.valid(time,end) || destroyed) return false;
            runOnUiThread(() -> {
                if (!ReminderReceiver.configure(MainActivity.this,enabled,time,end)) { reminderEvent("Không lưu được lịch nhắc. Hãy thử lại."); return; }
                if (!enabled) { pendingReminderPermission=false; reminderEvent("Đã tắt lịch nhắc và hủy thông báo đang hiển thị."); return; }
                if (android.os.Build.VERSION.SDK_INT>=33 && checkSelfPermission(android.Manifest.permission.POST_NOTIFICATIONS)!=PackageManager.PERMISSION_GRANTED) {
                    if (!pendingReminderPermission) {
                        pendingReminderPermission=true;
                        reminderEvent("Hãy chọn quyền thông báo trong hộp thoại Android.");
                        requestPermissions(new String[]{android.Manifest.permission.POST_NOTIFICATIONS},13);
                    }
                } else {
                    ReminderReceiver.schedule(MainActivity.this);
                    reminderEvent("granted".equals(ReminderReceiver.permission(MainActivity.this)) ? "Đã đặt lịch nhắc gần giờ bắt đầu. Android có thể trì hoãn; không gửi ngoài khung giờ." : "Thông báo đang bị chặn. Mở Cài đặt Android để cho phép; chưa có lịch hoạt động.");
                }
            });
            return true;
        }
        @JavascriptInterface public boolean updateVocabularyWidget(String json) { return VocabularyWidget.save(MainActivity.this,json); }
        @JavascriptInterface public void cancelAssessment() { scoreGeneration.incrementAndGet(); }
        @JavascriptInterface public void assessPronunciation(String text, String requestId) {
            if (destroyed || requestId == null || !requestId.matches("[a-zA-Z0-9-]{1,80}")) return;
            runOnUiThread(() -> {
                int generation = scoreGeneration.incrementAndGet();
                if (recorder != null || !scoreBusy.compareAndSet(false, true)) {
                    assessmentEvent(requestId, null, "Hãy dừng ghi âm và chờ lượt chấm trước kết thúc rồi thử lại."); return;
                }
                scoreWorker.execute(() -> {
                    try {
                        org.json.JSONObject result = pronunciation.assess(recording, text, () -> destroyed || generation != scoreGeneration.get());
                        if (generation == scoreGeneration.get()) assessmentEvent(requestId, result, null);
                    } catch (InterruptedException ignored) {
                        // A cancelled/navigation-obsolete attempt never publishes a score.
                    } catch (Exception | OutOfMemoryError error) {
                        if (generation == scoreGeneration.get()) assessmentEvent(requestId, null, error instanceof IOException ? error.getMessage() : "Chưa chạy được mô hình chấm trên thiết bị này. Đóng bớt ứng dụng và thử lại.");
                    } finally { scoreBusy.set(false); }
                });
            });
        }
        @JavascriptInterface public String readState() {
            return getSharedPreferences("englishflow", MODE_PRIVATE).getString("studyState", "");
        }
        @JavascriptInterface public String readDraft() {
            return getSharedPreferences("vocabularyDraft", MODE_PRIVATE).getString("answer", "");
        }
        @JavascriptInterface public boolean saveDraft(String json) {
            if (json == null || json.length() > 4000) return false;
            return getSharedPreferences("vocabularyDraft", MODE_PRIVATE).edit().putString("answer", json).commit();
        }
        @JavascriptInterface public boolean saveState(String json) {
            if (json == null || json.length() > 8_000_000) return false;
            try {
                if (new org.json.JSONObject(json).optInt("version") != 1) return false;
                // commit() finishes the private disk write before JavaScript publishes the new state.
                android.content.SharedPreferences prefs=getSharedPreferences("englishflow",MODE_PRIVATE);
                android.content.SharedPreferences.Editor edit=prefs.edit();
                String prior=prefs.getString("studyState","");
                if(!prior.isEmpty()&&!prefs.contains("beforeLearningV1")&&!new org.json.JSONObject(prior).has("learningVersion"))edit.putString("beforeLearningV1",prior);
                return edit.putString("studyState",json).commit();
            } catch (org.json.JSONException | RuntimeException e) { return false; }
        }
        @JavascriptInterface public boolean speak(String text) {
            return speakAccent(text, "en-US");
        }
        @JavascriptInterface public boolean speakAccent(String text, String accent) {
            if (text == null || text.trim().isEmpty() || text.length() > 2000 || !speechReady) return false;
            if (!"en-US".equals(accent) && !"en-GB".equals(accent)) return false;
            runOnUiThread(() -> {
                MainActivity.this.stopAudio();
                Locale locale = Locale.forLanguageTag(accent);
                Set<android.speech.tts.Voice> voices = tts.getVoices();
                android.speech.tts.Voice voice = voices == null ? null : voices.stream()
                    .filter(v -> !v.isNetworkConnectionRequired() && !v.getFeatures().contains(TextToSpeech.Engine.KEY_FEATURE_NOT_INSTALLED) && v.getLocale().getLanguage().equals("en") && v.getLocale().getCountry().equals(locale.getCountry()))
                    .sorted(Comparator.comparing(android.speech.tts.Voice::getName)).findFirst().orElse(null);
                if (voice == null || tts.setVoice(voice) == TextToSpeech.ERROR) {
                    audioEvent("error", "Chưa có giọng " + ("en-GB".equals(accent) ? "UK" : "US") + " ngoại tuyến. Hãy cài gói giọng tiếng Anh trong Android.");
                    return;
                }
                tts.setSpeechRate(0.85f);
                if (!focus() || tts.speak(text, TextToSpeech.QUEUE_FLUSH, null, "englishflow") == TextToSpeech.ERROR)
                    audioEvent("error", "Không phát được giọng mẫu. Hãy kiểm tra gói giọng tiếng Anh trong Android.");
            });
            return true;
        }
        @JavascriptInterface public void record() {
            runOnUiThread(() -> {
                if (checkSelfPermission(android.Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
                    pendingRecord = true;
                    requestPermissions(new String[]{android.Manifest.permission.RECORD_AUDIO}, 12);
                } else startRecording();
            });
        }
        @JavascriptInterface public void stopRecording() { runOnUiThread(() -> finishRecording()); }
        @JavascriptInterface public void stopAudio() { runOnUiThread(() -> MainActivity.this.stopAudio()); }
        @JavascriptInterface public void playRecording() {
            runOnUiThread(() -> {
                MainActivity.this.stopAudio();
                if (!recording.isFile() || recording.length() == 0) { audioEvent("error", "Chưa có bản ghi. Hãy ghi âm trước."); return; }
                if (!focus()) { audioEvent("error", "Âm thanh đang bận. Hãy thử lại."); return; }
                try {
                    player = new MediaPlayer();
                    player.setDataSource(recording.getAbsolutePath());
                    player.setOnCompletionListener(p -> { MainActivity.this.stopAudio(); audioEvent("ready", null); });
                    player.setOnErrorListener((p, what, extra) -> { MainActivity.this.stopAudio(); audioEvent("error", "Không phát được bản ghi. Hãy ghi lại."); return true; });
                    player.prepare(); player.start(); audioEvent("playing", null);
                } catch (IOException | RuntimeException e) { MainActivity.this.stopAudio(); audioEvent("error", "Không phát được bản ghi. Hãy ghi lại."); }
            });
        }
        @JavascriptInterface public synchronized boolean beginBinary(String name) {
            if(name==null||(!name.matches("[a-zA-Z0-9._-]{1,100}\\.efpack")&&!name.equals("englishflow-backup.json")&&!name.equals("englishflow-books.json"))||exportFile!=null||exportBytes!=null)return false;
            try{exportFile=File.createTempFile("ef-export-",".efpack",getCacheDir());exportFileName=name;binaryFinishing=false;return true;}catch(IOException e){return false;}
        }
        @JavascriptInterface public synchronized boolean writeBinary(String encoded) {
            if(exportFile==null||binaryFinishing||encoded==null||encoded.length()>50000)return false;
            try{byte[] chunk=android.util.Base64.decode(encoded,android.util.Base64.NO_WRAP);if(exportFile.length()+chunk.length>202_000_000)return false;try(FileOutputStream out=new FileOutputStream(exportFile,true)){out.write(chunk);}return true;}catch(IOException|IllegalArgumentException e){return false;}
        }
        @JavascriptInterface public synchronized boolean finishBinary() {
            if(exportFile==null||binaryFinishing)return false;binaryFinishing=true;
            runOnUiThread(()->{try{startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT).setType(exportFileName.endsWith(".json")?"application/json":"application/octet-stream").addCategory(Intent.CATEGORY_OPENABLE).putExtra(Intent.EXTRA_TITLE,exportFileName),11);}catch(android.content.ActivityNotFoundException e){if(exportFile!=null)exportFile.delete();exportFile=null;binaryFinishing=false;toast("Không mở được trình lưu tệp.");}});return true;
        }
        @JavascriptInterface public synchronized void cancelBinary() {if(!binaryFinishing&&exportFile!=null){exportFile.delete();exportFile=null;}}
        @JavascriptInterface public boolean download(String name, String text) {
            if (name == null || text == null || !name.matches("[a-zA-Z0-9._-]{1,100}") || text.length() > 8_000_000) return false;
            runOnUiThread(() -> {
                if (exportBytes != null || exportFile != null) { toast("Hãy lưu hoặc hủy tệp đang xuất trước."); return; }
                exportBytes = text.getBytes(StandardCharsets.UTF_8);
                String mime = name.endsWith(".csv") ? "text/csv" : name.endsWith(".txt") ? "text/plain" : "application/json";
                Intent save = new Intent(Intent.ACTION_CREATE_DOCUMENT).setType(mime).addCategory(Intent.CATEGORY_OPENABLE).putExtra(Intent.EXTRA_TITLE, name);
                try { startActivityForResult(save, 11); }
                catch (android.content.ActivityNotFoundException e) { exportBytes = null; toast("Không mở được trình lưu tệp."); }
            });
            return true;
        }
    }
    private void assessmentEvent(String id, org.json.JSONObject result, String error) {
        if (destroyed) return;
        try {
            org.json.JSONObject detail = new org.json.JSONObject().put("id", id);
            if (result != null) detail.put("result", result);
            if (error != null) detail.put("error", error);
            runOnUiThread(() -> { if (!destroyed) web.evaluateJavascript("window.dispatchEvent(new CustomEvent('ef-assessment',{detail:" + detail + "}))", null); });
        } catch (org.json.JSONException ignored) { }
    }
    @Override public void onRequestPermissionsResult(int request, String[] permissions, int[] results) {
        super.onRequestPermissionsResult(request, permissions, results);
        if (request == 13) {
            boolean requested=pendingReminderPermission;
            pendingReminderPermission=false;
            if (!requested) return;
            boolean granted=results.length>0 && results[0]==PackageManager.PERMISSION_GRANTED;
            if (!granted) ReminderReceiver.prefs(this).edit().putBoolean("enabled",false).commit();
            ReminderReceiver.schedule(this);
            reminderEvent(granted ? "Đã cho phép thông báo. Lịch nhắc chạy gần giờ bắt đầu khi có từ đến hạn." : "Chưa được cấp quyền thông báo. Lịch nhắc đã tắt; bạn vẫn có thể ôn trong ứng dụng.");
        }
        if (request == 12) {
            boolean requested = pendingRecord;
            pendingRecord = false;
            if (results.length > 0 && results[0] == PackageManager.PERMISSION_GRANTED) { if (requested) startRecording(); }
            else audioEvent("error", "Chưa được cấp quyền microphone. Bạn vẫn có thể nghe mẫu; cấp quyền trong Cài đặt Android để ghi âm.");
        }
    }
    @Override protected void onActivityResult(int request, int result, Intent data) {
        super.onActivityResult(request, result, data);
        if (request == 10 && fileCallback != null) {
            fileCallback.onReceiveValue(result == RESULT_OK && data != null && data.getData() != null ? new Uri[]{data.getData()} : null);
            fileCallback = null;
        }
        if (request == 11) {
            byte[] bytes = exportBytes;
            File file = exportFile;
            exportBytes = null;
            exportFile = null;
            binaryFinishing = false;
            if (result == RESULT_OK && data != null && data.getData() != null && (bytes != null || file != null)) {
                try (OutputStream output = getContentResolver().openOutputStream(data.getData(), "wt")) {
                    if (output == null) throw new IOException("No output stream");
                    if(file!=null){try(InputStream input=new FileInputStream(file)){byte[] chunk=new byte[32768];int n;while((n=input.read(chunk))!=-1)output.write(chunk,0,n);}}else output.write(bytes);
                    toast("Đã lưu tệp.");
                } catch (IOException e) { toast("Không lưu được tệp. Dữ liệu trong ứng dụng vẫn được giữ."); }
            }
            if(file!=null)file.delete();
        }
    }
    @Override public void onBackPressed() {
        web.evaluateJavascript("window.englishFlowBack ? window.englishFlowBack() : null", handled -> {
            if ("false".equals(handled)) finish();
            else if (!"true".equals(handled)) {
                if (web.canGoBack()) web.goBack(); else finish();
            }
        });
    }
    @Override protected void onPause() {
        super.onPause();
        web.onPause();
        web.evaluateJavascript("document.querySelectorAll('audio,video').forEach(m=>m.pause())", null);
        boolean permissionDialog = pendingRecord;
        stopAudio();
        pendingRecord = permissionDialog;
        scoreWorker.execute(() -> { try { pronunciation.close(); } catch (Exception ignored) { } });
        audioEvent("stopped", null);
    }
    @Override protected void onResume() { super.onResume(); if (web != null) { web.onResume(); ReminderReceiver.schedule(this); VocabularyWidget.refresh(this); reminderEvent(null); } }
    @Override protected void onDestroy() {
        stopAudio();
        destroyed = true;
        scoreWorker.execute(() -> { try { pronunciation.close(); } catch (Exception ignored) { } });
        scoreWorker.shutdown();
        if (fileCallback != null) fileCallback.onReceiveValue(null);
        if (tts != null) { speechReady = false; tts.stop(); tts.shutdown(); }
        web.removeJavascriptInterface("EnglishFlowDevice");
        web.destroy();
        if (recording.isFile() && !recording.delete()) recording.deleteOnExit();
        super.onDestroy();
    }
}
