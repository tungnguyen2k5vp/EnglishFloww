import { useEffect, useRef, useState, type ReactNode } from "react";
import { device } from "./native";

type Phase = "idle" | "requesting" | "recording" | "saving" | "playing";
type Controls = {
  phase: Phase;
  ready: boolean;
  clip: number;
  error: string;
  start: () => void;
  stop: () => void;
  play: () => void;
  stopPlayback: () => void;
};

export function ShadowRecorder({ onDone, onCapture, pauseModel, render }: {
  onDone: () => void;
  onCapture: (active: boolean) => void;
  pauseModel: () => void;
  render: (controls: Controls) => ReactNode;
}) {
  const [phase, setPhase] = useState<Phase>("idle");
  const [ready, setReady] = useState(false);
  const [clip, setClip] = useState(0);
  const [error, setError] = useState("");
  const current = useRef<Phase>("idle");
  const request = useRef(0);
  const recorder = useRef<MediaRecorder>();
  const stream = useRef<MediaStream>();
  const playback = useRef<HTMLAudioElement>();
  const url = useRef("");
  const done = useRef(onDone);
  done.current = onDone;

  function transition(next: Phase) {
    current.current = next;
    setPhase(next);
    onCapture(next === "requesting" || next === "recording" || next === "saving");
  }

  function cancel() {
    request.current++;
    const active = current.current;
    current.current = "idle";
    if (active !== "idle") device()?.stopAudio();
    if (recorder.current?.state === "recording") recorder.current.stop();
    stream.current?.getTracks().forEach(track => track.stop());
    stream.current = undefined;
    playback.current?.pause();
    playback.current = undefined;
  }

  function fail(message: string) {
    cancel();
    transition("idle");
    setError(message);
  }

  function finish() {
    transition("idle");
    setReady(true);
    done.current();
  }

  useEffect(() => {
    function receive(event: Event) {
      const detail = (event as CustomEvent<{ state?: string; message?: string }>).detail;
      const active = current.current;
      if (!device() || !detail || active === "idle") return;
      if (detail.state === "recording" && active === "requesting") transition("recording");
      if (detail.state === "ready") {
        if (active === "recording" || active === "saving") finish();
        if (active === "playing") transition("idle");
      }
      if (detail.state === "error" || detail.state === "stopped") fail(detail.message ?? "Ghi âm bị gián đoạn. Hãy thử lại.");
    }
    function hide() {
      // Android handles activity backgrounding and the native permission dialog.
      if (document.hidden && !device() && current.current !== "idle") {
        cancel();
        transition("idle");
      }
    }
    function modelPlaying() {
      if (current.current === "playing") stopPlayback();
    }
    window.addEventListener("ef-audio", receive);
    window.addEventListener("englishflow-exercise-model-playing", modelPlaying);
    document.addEventListener("visibilitychange", hide);
    return () => {
      window.removeEventListener("ef-audio", receive);
      window.removeEventListener("englishflow-exercise-model-playing", modelPlaying);
      document.removeEventListener("visibilitychange", hide);
      cancel();
      onCapture(false);
      if (url.current) URL.revokeObjectURL(url.current);
    };
  }, [onCapture]);

  useEffect(() => {
    if (phase !== "recording") return;
    // ponytail: cap each practice clip at 30 seconds; persist longer takes only if practice needs them.
    const limit = setTimeout(stop, 30_000);
    return () => clearTimeout(limit);
  }, [phase]);

  async function start() {
    if (current.current === "requesting" || current.current === "saving" || current.current === "recording") return;
    cancel();
    pauseModel();
    setError("");
    setReady(false);
    setClip(value => value + 1);
    if (url.current) URL.revokeObjectURL(url.current);
    url.current = "";
    const bridge = device();
    if (!bridge && (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder)) {
      setError("Thiết bị này chưa hỗ trợ ghi âm. Hãy dùng ứng dụng Android hoặc trình duyệt có microphone.");
      return;
    }
    transition("requesting");
    if (bridge) { bridge.record(); return; }

    const id = request.current;
    try {
      const captured = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (id !== request.current) {
        captured.getTracks().forEach(track => track.stop());
        return;
      }
      stream.current = captured;
      const active = new MediaRecorder(captured);
      const chunks: BlobPart[] = [];
      recorder.current = active;
      active.ondataavailable = event => { if (event.data.size) chunks.push(event.data); };
      active.onerror = () => { if (id === request.current) fail("Ghi âm bị gián đoạn. Hãy thử lại."); };
      active.onstop = () => {
        captured.getTracks().forEach(track => track.stop());
        if (id !== request.current) return;
        stream.current = undefined;
        recorder.current = undefined;
        const take = new Blob(chunks, { type: active.mimeType });
        if (!take.size) { fail("Bản ghi trống. Hãy nói lâu hơn rồi thử lại."); return; }
        url.current = URL.createObjectURL(take);
        finish();
      };
      active.start();
      transition("recording");
    } catch {
      if (id === request.current) fail("Không dùng được microphone. Kiểm tra quyền và thử lại.");
    }
  }

  function stop() {
    if (current.current !== "recording") return;
    transition("saving");
    device()?.stopRecording();
    if (recorder.current?.state === "recording") recorder.current.stop();
  }

  function stopPlayback() {
    if (current.current !== "playing") return;
    cancel();
    transition("idle");
  }

  function play() {
    if (!ready || current.current !== "idle") return;
    pauseModel();
    setError("");
    transition("playing");
    const bridge = device();
    if (bridge) { bridge.playRecording(); return; }
    if (!url.current) { fail("Chưa có bản ghi. Hãy ghi âm trước."); return; }
    const player = new Audio(url.current);
    playback.current = player;
    player.onended = stopPlayback;
    player.play().catch(() => {
      if (playback.current === player) fail("Không phát được bản ghi. Hãy thử lại.");
    });
  }

  return render({ phase, ready, clip, error, start, stop, play, stopPlayback });
}
