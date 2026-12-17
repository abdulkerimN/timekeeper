
import { useCallback, useEffect, useRef, useState } from "react";
import type { ChangeEvent } from "react";

import {
  CheckCircle2,
  Coffee,
  Pause,
  Play,
  RotateCcw,
  Timer,
  Volume2,
  VolumeX,
  Square,
  Music2,
  SkipBack,
  SkipForward,
  Shuffle,
  Repeat,
  Repeat1,
  Upload,
  Trash2,
  Target,
  Sprout,
} from "lucide-react";

// ======================================================
// TYPES
// ======================================================

type TimerMode = "focus" | "break";
type RepeatMode = "off" | "all" | "one";

interface FocusSession {
  id: string;
  duration: number;
  completedAt: string;
}

interface AudioTrack {
  id: string;
  name: string;
  src: string;
}

interface ModeOption {
  id: TimerMode;
  label: string;
  icon: typeof Timer;
}

// ======================================================
// CONSTANTS
// ======================================================

const FOCUS_DURATIONS = [25, 45, 60];

const MODES: ModeOption[] = [
  { id: "focus", label: "Focus", icon: Timer },
  { id: "break", label: "Break", icon: Coffee },
];

const HISTORY_KEY = "timekeeper_focus_history";
const AUDIO_VOLUME_KEY = "timekeeper_focus_audio_volume";

const MAX_SESSIONS = 20;

// ======================================================
// HELPER FUNCTIONS
// ======================================================

const formatTime = (seconds: number): string => {
  const safeSeconds = Number.isFinite(seconds)
    ? Math.max(0, Math.floor(seconds))
    : 0;

  const minutes = Math.floor(safeSeconds / 60);
  const remainingSeconds = safeSeconds % 60;

  return `${String(minutes).padStart(2, "0")}:${String(
    remainingSeconds
  ).padStart(2, "0")}`;
};

const formatSessionDate = (date: string): string => {
  return new Date(date).toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
};

const getNextRepeatMode = (current: RepeatMode): RepeatMode => {
  if (current === "off") return "all";
  if (current === "all") return "one";

  return "off";
};

// ======================================================
// MAIN COMPONENT
// ======================================================

export default function Focus() {
  // ----------------------------------------------------
  // 1. TIMER STATE
  // ----------------------------------------------------

  const [mode, setMode] = useState<TimerMode>("focus");

  const [selectedDuration, setSelectedDuration] = useState(25);
  const [customDuration, setCustomDuration] = useState("30");
  const [breakDuration, setBreakDuration] = useState("5");

  const [remainingTime, setRemainingTime] = useState(25 * 60);
  const [isRunning, setIsRunning] = useState(false);

  // ----------------------------------------------------
  // 2. SESSION HISTORY STATE
  // ----------------------------------------------------

  const [sessions, setSessions] = useState<FocusSession[]>([]);

  // ----------------------------------------------------
  // 3. AUDIO STATE
  // ----------------------------------------------------

  const [playlist, setPlaylist] = useState<AudioTrack[]>([]);
  const [currentTrackIndex, setCurrentTrackIndex] = useState(0);

  const [volume, setVolume] = useState(50);
  const [isAudioPlaying, setIsAudioPlaying] = useState(false);

  const [audioError, setAudioError] = useState("");

  const [shuffleEnabled, setShuffleEnabled] = useState(false);
  const [repeatMode, setRepeatMode] = useState<RepeatMode>("all");

  const [audioDuration, setAudioDuration] = useState(0);
  const [audioCurrentTime, setAudioCurrentTime] = useState(0);

  // ----------------------------------------------------
  // 4. REFERENCES
  // ----------------------------------------------------

  const endTimeRef = useRef<number | null>(null);
  const completedRef = useRef(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const autoPlayNextRef = useRef(false);
  const objectUrlsRef = useRef<string[]>([]);

  // ----------------------------------------------------
  // 5. DERIVED VALUES
  // ----------------------------------------------------

  const breakMinutes = Number(breakDuration) || 5;

  const totalDuration =
    mode === "focus"
      ? selectedDuration * 60
      : breakMinutes * 60;

  const progress =
    totalDuration > 0
      ? ((totalDuration - remainingTime) / totalDuration) * 100
      : 0;

  const currentTrack = playlist[currentTrackIndex] || null;

  // ----------------------------------------------------
  // 6. SHARED STYLES
  // ----------------------------------------------------

  const inputClass =
    "w-full rounded-xl border border-border bg-surface-secondary px-4 py-3 text-sm font-semibold text-foreground outline-none transition placeholder:text-muted focus:border-brand focus:ring-2 focus:ring-brand/20 disabled:cursor-not-allowed disabled:opacity-50";

  const secondaryButtonClass =
    "flex items-center justify-center rounded-xl border border-border text-muted transition hover:bg-surface-secondary hover:text-foreground disabled:cursor-not-allowed disabled:opacity-40";

  // ======================================================
  // INITIALIZATION AND CLEANUP
  // ======================================================

  useEffect(() => {
    // Load saved focus sessions.
    try {
      const savedSessions = localStorage.getItem(HISTORY_KEY);

      if (savedSessions) {
        const parsedSessions = JSON.parse(savedSessions);

        if (Array.isArray(parsedSessions)) {
          setSessions(parsedSessions);
        }
      }
    } catch {
      setSessions([]);
    }

    // Load saved audio volume.
    try {
      const savedVolume = localStorage.getItem(AUDIO_VOLUME_KEY);

      if (savedVolume !== null) {
        const parsedVolume = Number(savedVolume);

        if (
          Number.isFinite(parsedVolume) &&
          parsedVolume >= 0 &&
          parsedVolume <= 100
        ) {
          setVolume(parsedVolume);
        }
      }
    } catch {
      // Keep the default volume.
    }

    // Release uploaded audio URLs when leaving the page.
    return () => {
      objectUrlsRef.current.forEach((url) => {
        URL.revokeObjectURL(url);
      });
    };
  }, []);

  // Save volume preference.
  useEffect(() => {
    localStorage.setItem(AUDIO_VOLUME_KEY, String(volume));
  }, [volume]);

  // Apply volume to the audio element.
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = volume / 100;
    }
  }, [volume]);

  // ======================================================
  // SESSION HISTORY
  // ======================================================

  const saveSession = useCallback((session: FocusSession) => {
    setSessions((previousSessions) => {
      const updatedSessions = [
        session,
        ...previousSessions,
      ].slice(0, MAX_SESSIONS);

      localStorage.setItem(
        HISTORY_KEY,
        JSON.stringify(updatedSessions)
      );

      return updatedSessions;
    });
  }, []);

  // ======================================================
  // NOTIFICATIONS
  // ======================================================

  const notifyCompletion = useCallback(
    (title: string, message: string) => {
      if (
        "Notification" in window &&
        Notification.permission === "granted"
      ) {
        new Notification(title, {
          body: message,
          icon: "/favicon.ico",
        });
      }
    },
    []
  );

  // ======================================================
  // AUDIO PLAYER - BASIC CONTROLS
  // ======================================================

  const handleAudioPlay = async () => {
    if (!audioRef.current || !currentTrack) return;

    try {
      setAudioError("");

      audioRef.current.volume = volume / 100;

      await audioRef.current.play();

      setIsAudioPlaying(true);
    } catch {
      setIsAudioPlaying(false);
      setAudioError("Unable to play this audio file.");
    }
  };

  const handleAudioPause = () => {
    if (!audioRef.current) return;

    audioRef.current.pause();
    setIsAudioPlaying(false);
  };

  const handleAudioStop = () => {
    if (!audioRef.current) return;

    autoPlayNextRef.current = false;

    audioRef.current.pause();
    audioRef.current.currentTime = 0;

    setAudioCurrentTime(0);
    setIsAudioPlaying(false);
  };

  // Seek to a specific position in the current track.
  const handleAudioSeek = (value: string) => {
    const audio = audioRef.current;
    const newTime = Number(value);

    if (!audio || !Number.isFinite(newTime)) return;

    audio.currentTime = newTime;
    setAudioCurrentTime(newTime);
  };

  // ======================================================
  // AUDIO PLAYER - TRACK MANAGEMENT
  // ======================================================

  const handleAudioUpload = (
    event: ChangeEvent<HTMLInputElement>
  ) => {
    const files = event.target.files;

    if (!files || files.length === 0) return;

    const uploadedTracks: AudioTrack[] = [];

    Array.from(files).forEach((file, index) => {
      if (!file.type.startsWith("audio/")) return;

      const audioUrl = URL.createObjectURL(file);

      objectUrlsRef.current.push(audioUrl);

      uploadedTracks.push({
        id: `${Date.now()}-${index}-${Math.random()}`,
        name: file.name,
        src: audioUrl,
      });
    });

    if (uploadedTracks.length === 0) {
      setAudioError("Please select a valid audio file.");
      event.target.value = "";
      return;
    }

    setPlaylist((previousPlaylist) => [
      ...previousPlaylist,
      ...uploadedTracks,
    ]);

    setAudioError("");
    event.target.value = "";
  };

  const handleSelectTrack = (index: number) => {
    if (index < 0 || index >= playlist.length) return;

    handleAudioStop();

    setCurrentTrackIndex(index);
    setAudioError("");
  };

  const handleRemoveTrack = (index: number) => {
    const track = playlist[index];

    if (!track) return;

    if (index === currentTrackIndex) {
      handleAudioStop();
    }

    URL.revokeObjectURL(track.src);

    objectUrlsRef.current = objectUrlsRef.current.filter(
      (url) => url !== track.src
    );

    const updatedPlaylist = playlist.filter(
      (_, trackIndex) => trackIndex !== index
    );

    setPlaylist(updatedPlaylist);

    if (updatedPlaylist.length === 0) {
      setCurrentTrackIndex(0);
      setAudioCurrentTime(0);
      setAudioDuration(0);
      return;
    }

    if (index < currentTrackIndex) {
      setCurrentTrackIndex(currentTrackIndex - 1);
    } else if (index === currentTrackIndex) {
      setCurrentTrackIndex(
        Math.min(currentTrackIndex, updatedPlaylist.length - 1)
      );
    }
  };

  // ======================================================
  // AUDIO PLAYER - NEXT AND PREVIOUS
  // ======================================================

  const handleNextTrack = () => {
    if (playlist.length <= 1) return;

    let nextIndex = currentTrackIndex + 1;

    if (shuffleEnabled) {
      const availableIndexes = playlist
        .map((_, index) => index)
        .filter((index) => index !== currentTrackIndex);

      nextIndex =
        availableIndexes[
          Math.floor(Math.random() * availableIndexes.length)
        ];
    } else if (nextIndex >= playlist.length) {
      nextIndex = 0;
    }

    autoPlayNextRef.current = isAudioPlaying;

    setCurrentTrackIndex(nextIndex);
  };

  const handlePreviousTrack = () => {
    if (!audioRef.current || playlist.length <= 1) return;

    // Restart current track if it has played for more than 3 seconds.
    if (audioRef.current.currentTime > 3) {
      audioRef.current.currentTime = 0;
      setAudioCurrentTime(0);
      return;
    }

    let previousIndex = currentTrackIndex - 1;

    if (previousIndex < 0) {
      previousIndex = playlist.length - 1;
    }

    autoPlayNextRef.current = isAudioPlaying;

    setCurrentTrackIndex(previousIndex);
  };

  // ======================================================
  // AUDIO PLAYER - TRACK COMPLETION AND REPEAT
  // ======================================================

  const handleTrackEnded = () => {
    if (playlist.length <= 1) {
      if (repeatMode === "all" && audioRef.current) {
        audioRef.current.currentTime = 0;

        audioRef.current.play()
          .then(() => setIsAudioPlaying(true))
          .catch(() => setIsAudioPlaying(false));
      } else {
        setIsAudioPlaying(false);
      }

      return;
    }

    // Handle the final track when shuffle is disabled.
    if (
      !shuffleEnabled &&
      currentTrackIndex === playlist.length - 1
    ) {
      if (repeatMode === "off") {
        setIsAudioPlaying(false);
        return;
      }

      autoPlayNextRef.current = true;
      setCurrentTrackIndex(0);

      return;
    }

    let nextIndex = currentTrackIndex + 1;

    if (shuffleEnabled) {
      const availableIndexes = playlist
        .map((_, index) => index)
        .filter((index) => index !== currentTrackIndex);

      nextIndex =
        availableIndexes[
          Math.floor(Math.random() * availableIndexes.length)
        ];
    } else if (nextIndex >= playlist.length) {
      nextIndex = 0;
    }

    autoPlayNextRef.current = true;
    setCurrentTrackIndex(nextIndex);
  };

  const handleRepeatChange = () => {
    setRepeatMode((previousMode) =>
      getNextRepeatMode(previousMode)
    );
  };

  // ======================================================
  // AUDIO PLAYER - SOURCE CHANGES
  // ======================================================

  useEffect(() => {
    const audio = audioRef.current;

    if (!audio) return;

    audio.pause();
    audio.currentTime = 0;

    setAudioCurrentTime(0);
    setAudioDuration(0);
    setAudioError("");
    setIsAudioPlaying(false);

    if (autoPlayNextRef.current && currentTrack) {
      autoPlayNextRef.current = false;

      audio.play()
        .then(() => {
          setIsAudioPlaying(true);
        })
        .catch(() => {
          setIsAudioPlaying(false);
          setAudioError("Unable to play the next audio track.");
        });
    }
  }, [currentTrack ? currentTrack.id : ""]);

  // ======================================================
  // TIMER - COMPLETION
  // ======================================================

  const handleCompletion = useCallback(() => {
    if (completedRef.current) return;

    completedRef.current = true;

    setIsRunning(false);
    endTimeRef.current = null;
    setRemainingTime(0);

    // Stop audio whenever either timer phase ends.
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }

    autoPlayNextRef.current = false;

    setIsAudioPlaying(false);
    setAudioCurrentTime(0);

    if (mode === "focus") {
      saveSession({
        id: `${Date.now()}`,
        duration: selectedDuration,
        completedAt: new Date().toISOString(),
      });

      notifyCompletion(
        "Focus session completed!",
        "Great work! Time to take a break."
      );

      setMode("break");
      setRemainingTime(breakMinutes * 60);
    } else {
      notifyCompletion(
        "Break completed!",
        "You're refreshed. Ready to focus again?"
      );

      setMode("focus");
      setRemainingTime(selectedDuration * 60);
    }
  }, [
    mode,
    selectedDuration,
    breakMinutes,
    saveSession,
    notifyCompletion,
  ]);

  // ======================================================
  // TIMER - COUNTDOWN
  // ======================================================

  useEffect(() => {
    if (!isRunning || endTimeRef.current === null) return;

    const updateTimer = () => {
      const difference = Math.ceil(
        (endTimeRef.current! - Date.now()) / 1000
      );

      if (difference <= 0) {
        handleCompletion();
      } else {
        setRemainingTime(difference);
      }
    };

    updateTimer();

    const interval = window.setInterval(updateTimer, 250);

    return () => window.clearInterval(interval);
  }, [isRunning, handleCompletion]);

  // ======================================================
  // TIMER - CONTROLS
  // ======================================================

  const handleStart = async () => {
    if (
      "Notification" in window &&
      Notification.permission === "default"
    ) {
      await Notification.requestPermission();
    }

    completedRef.current = false;

    endTimeRef.current = Date.now() + remainingTime * 1000;

    setIsRunning(true);
  };

  const handlePause = () => {
    if (endTimeRef.current !== null) {
      const difference = Math.max(
        0,
        Math.ceil((endTimeRef.current - Date.now()) / 1000)
      );

      setRemainingTime(difference);
    }

    endTimeRef.current = null;

    setIsRunning(false);
  };

  const handleReset = () => {
    endTimeRef.current = null;
    completedRef.current = false;

    setIsRunning(false);
    setRemainingTime(totalDuration);
  };

  const handleModeChange = (newMode: TimerMode) => {
    endTimeRef.current = null;
    completedRef.current = false;

    setIsRunning(false);
    setMode(newMode);

    if (newMode === "focus") {
      setRemainingTime(selectedDuration * 60);
    } else {
      setRemainingTime(breakMinutes * 60);
    }
  };

  // ======================================================
  // TIMER - DURATION SETTINGS
  // ======================================================

  const handleDurationChange = (duration: number) => {
    endTimeRef.current = null;
    completedRef.current = false;

    setIsRunning(false);
    setSelectedDuration(duration);

    if (mode === "focus") {
      setRemainingTime(duration * 60);
    }
  };

  const handleCustomDuration = () => {
    const duration = Number(customDuration);

    if (
      !Number.isInteger(duration) ||
      duration < 1 ||
      duration > 180
    ) {
      alert("Please enter a duration between 1 and 180 minutes.");
      return;
    }

    handleDurationChange(duration);
  };

  const handleBreakDurationChange = (value: string) => {
    setBreakDuration(value);

    const duration = Number(value);

    if (
      mode === "break" &&
      Number.isInteger(duration) &&
      duration >= 1 &&
      duration <= 60
    ) {
      setRemainingTime(duration * 60);
    }
  };

  // ======================================================
  // TIMER - STYLING
  // ======================================================

  const getModeButtonStyle = (
    selected: boolean,
    modeId: TimerMode
  ) => {
    if (!selected) {
      return "text-muted hover:bg-surface-secondary";
    }

    return modeId === "focus"
      ? "bg-orange-100 text-orange-700 dark:bg-orange-950/50 dark:text-orange-300"
      : "bg-green-100 text-green-700 dark:bg-green-950/50 dark:text-green-300";
  };

  // ======================================================
  // UI
  // ======================================================

  return (
    <div className="mx-auto max-w-5xl space-y-7 pb-10 text-foreground">

      {/* PAGE HEADER */}
      <div>
        <p className="mb-1 text-sm font-semibold text-brand">
          Take your time
        </p>

        <h1 className="flex items-center gap-2 font-heading text-3xl font-extrabold text-foreground">
          Focus Mode
          <Target size={27} className="text-brand" />
        </h1>

        <p className="mt-2 text-sm text-muted">
          One task at a time. Make every minute count.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_320px]">

        {/* ==================================================
            TIMER CARD
        ================================================== */}

        <div className="rounded-3xl border border-border bg-surface p-6 transition-colors duration-200 sm:p-8">

          {/* TIMER MODES */}
          <div className="flex flex-wrap items-center justify-center gap-2">
            {MODES.map((item) => {
              const Icon = item.icon;

              return (
                <button
                  key={item.id}
                  onClick={() => handleModeChange(item.id)}
                  className={`rounded-xl px-4 py-2.5 text-sm font-bold transition ${getModeButtonStyle(
                    mode === item.id,
                    item.id
                  )}`}
                >
                  <span className="flex items-center gap-2">
                    <Icon size={16} />
                    {item.label}
                  </span>
                </button>
              );
            })}
          </div>

          {/* TIMER DISPLAY */}
          <div className="my-8 flex flex-col items-center">
            <div className="relative flex h-64 w-64 items-center justify-center">

              <svg
                className="absolute inset-0 h-full w-full -rotate-90"
                viewBox="0 0 256 256"
              >
                <circle
                  cx="128"
                  cy="128"
                  r="112"
                  fill="none"
                  className="stroke-border"
                  strokeWidth="9"
                />

                <circle
                  cx="128"
                  cy="128"
                  r="112"
                  fill="none"
                  stroke={mode === "focus" ? "#F49B61" : "#79A982"}
                  strokeWidth="9"
                  strokeLinecap="round"
                  strokeDasharray={2 * Math.PI * 112}
                  strokeDashoffset={
                    2 * Math.PI * 112 * (1 - progress / 100)
                  }
                  className="transition-all duration-300"
                />
              </svg>

              <div className="text-center">
                <p className="text-sm font-semibold text-muted">
                  {mode === "focus"
                    ? "Time to focus"
                    : "Time to recharge"}
                </p>

                <p className="mt-2 font-heading text-5xl font-extrabold tabular-nums text-foreground">
                  {formatTime(remainingTime)}
                </p>

                <p className="mt-2 text-xs font-medium text-muted">
                  {isRunning ? "Stay focused..." : "Ready when you are"}
                </p>
              </div>
            </div>

            {/* TIMER CONTROLS */}
            <div className="mt-7 flex items-center gap-3">
              {!isRunning ? (
                <button
                  onClick={handleStart}
                  className="flex items-center gap-2 rounded-xl bg-brand px-8 py-3.5 font-bold text-white shadow-sm transition hover:bg-brand-dark"
                >
                  <Play size={18} fill="currentColor" />
                  Start
                </button>
              ) : (
                <button
                  onClick={handlePause}
                  className="flex items-center gap-2 rounded-xl bg-surface-secondary px-8 py-3.5 font-bold text-foreground transition hover:opacity-80"
                >
                  <Pause size={18} fill="currentColor" />
                  Pause
                </button>
              )}

              <button
                onClick={handleReset}
                title="Reset timer"
                className={`h-12 w-12 ${secondaryButtonClass}`}
              >
                <RotateCcw size={18} />
              </button>
            </div>
          </div>

          {/* FOCUS DURATION SETTINGS */}
          {mode === "focus" && (
            <div className="border-t border-border pt-6">
              <p className="mb-3 text-center text-xs font-bold uppercase tracking-wider text-muted">
                Choose focus duration
              </p>

              <div className="flex flex-wrap justify-center gap-3">
                {FOCUS_DURATIONS.map((duration) => (
                  <button
                    key={duration}
                    onClick={() => handleDurationChange(duration)}
                    disabled={isRunning}
                    className={`rounded-xl px-5 py-2.5 text-sm font-bold transition disabled:cursor-not-allowed disabled:opacity-50 ${
                      selectedDuration === duration
                        ? "bg-orange-100 text-orange-700 dark:bg-orange-950/50 dark:text-orange-300"
                        : "border border-border text-muted hover:bg-surface-secondary"
                    }`}
                  >
                    {duration} minutes
                  </button>
                ))}
              </div>

              {/* CUSTOM FOCUS DURATION */}
              <div className="mx-auto mt-5 max-w-sm">
                <label className="mb-2 block text-center text-xs font-bold text-muted">
                  Custom duration (1–180 minutes)
                </label>

                <div className="flex gap-2">
                  <input
                    type="number"
                    min="1"
                    max="180"
                    step="1"
                    value={customDuration}
                    onChange={(event) =>
                      setCustomDuration(event.target.value)
                    }
                    disabled={isRunning}
                    placeholder="Enter minutes"
                    className={`min-w-0 flex-1 ${inputClass}`}
                  />

                  <button
                    onClick={handleCustomDuration}
                    disabled={isRunning}
                    className="rounded-xl bg-brand px-5 py-3 text-sm font-bold text-white transition hover:bg-brand-dark disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Apply
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* BREAK DURATION SETTINGS */}
          <div className="mt-6 border-t border-border pt-6">
            <p className="mb-4 text-center text-xs font-bold uppercase tracking-wider text-muted">
              Break duration
            </p>

            <div className="mx-auto max-w-sm">
              <label className="mb-2 block text-center text-xs font-semibold text-muted">
                Break time (1–60 minutes)
              </label>

              <input
                type="number"
                min="1"
                max="60"
                step="1"
                value={breakDuration}
                disabled={isRunning}
                onChange={(event) =>
                  handleBreakDurationChange(event.target.value)
                }
                className={`text-center ${inputClass}`}
              />
            </div>

            <p className="mt-3 text-center text-xs text-muted">
              Your break starts automatically when your focus session ends.
            </p>
          </div>
        </div>

        {/* ==================================================
            AUDIO PLAYER CARD
        ================================================== */}

        <div className="rounded-3xl border border-border bg-surface p-5 transition-colors duration-200 sm:p-6">

          {/* AUDIO HEADER */}
          <div className="flex items-center gap-2">
            <Music2 size={19} className="text-brand" />

            <h2 className="font-heading text-lg font-extrabold text-foreground">
              Audio Player
            </h2>
          </div>

          <p className="mt-2 text-xs leading-5 text-muted">
            Upload your own audio and listen while you focus.
          </p>

          {/* AUDIO FILE INPUT */}
          <input
            ref={fileInputRef}
            type="file"
            accept="audio/*"
            multiple
            onChange={handleAudioUpload}
            className="hidden"
          />

          <button
            onClick={() => {
              if (fileInputRef.current) {
                fileInputRef.current.click();
              }
            }}
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-brand/60 bg-orange-50 px-4 py-3 text-sm font-bold text-orange-700 transition hover:bg-orange-100 dark:bg-orange-950/30 dark:text-orange-300 dark:hover:bg-orange-950/50"
          >
            <Upload size={17} />
            Upload Audio
          </button>

          {/* CURRENT TRACK */}
          <div className="mt-4 rounded-xl bg-surface-secondary p-4">
            {currentTrack ? (
              <>
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-orange-100 text-orange-700 dark:bg-orange-950/50 dark:text-orange-300">
                    <Music2 size={21} />
                  </div>

                  <div className="min-w-0 flex-1">
                    <p
                      className="truncate text-sm font-bold text-foreground"
                      title={currentTrack.name}
                    >
                      {currentTrack.name}
                    </p>

                    <p className="mt-1 text-xs text-muted">
                      {isAudioPlaying ? "Now playing" : "Ready to play"}
                    </p>
                  </div>

                  <span className="shrink-0 text-xs font-semibold text-muted">
                    {currentTrackIndex + 1}/{playlist.length}
                  </span>
                </div>

                {/* AUDIO SEEK BAR */}
                <div className="mt-5">
                  <input
                    type="range"
                    min="0"
                    max={audioDuration || 0}
                    step="0.1"
                    value={
                      audioDuration > 0
                        ? Math.min(audioCurrentTime, audioDuration)
                        : 0
                    }
                    onChange={(event) =>
                      handleAudioSeek(event.target.value)
                    }
                    disabled={audioDuration <= 0}
                    className="h-2 w-full cursor-pointer accent-brand disabled:cursor-not-allowed disabled:opacity-40"
                    aria-label="Seek audio position"
                    title="Click or drag to jump to any part of the audio"
                  />

                  <div className="mt-2 flex items-center justify-between text-xs font-semibold text-muted">
                    <span>{formatTime(audioCurrentTime)}</span>

                    <span>
                      {audioDuration > 0
                        ? formatTime(audioDuration)
                        : "--:--"}
                    </span>
                  </div>

                  <p className="mt-2 text-center text-[11px] text-muted">
                    Drag or click the bar to skip to any second.
                  </p>
                </div>
              </>
            ) : (
              <div className="py-5 text-center">
                <Music2
                  size={30}
                  className="mx-auto text-muted"
                />

                <p className="mt-3 text-sm font-bold text-foreground">
                  No audio selected
                </p>

                <p className="mt-1 text-xs text-muted">
                  Upload an audio file to get started.
                </p>
              </div>
            )}
          </div>

          {/* PLAYBACK CONTROLS */}
          <div className="mt-4 flex items-center justify-center gap-3">
            <button
              onClick={handlePreviousTrack}
              disabled={playlist.length <= 1}
              title="Previous track"
              className={`h-10 w-10 ${secondaryButtonClass}`}
            >
              <SkipBack size={17} />
            </button>

            {!isAudioPlaying ? (
              <button
                onClick={handleAudioPlay}
                disabled={!currentTrack}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-brand px-4 py-3 text-sm font-bold text-white transition hover:bg-brand-dark disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Play size={17} fill="currentColor" />
                Play
              </button>
            ) : (
              <button
                onClick={handleAudioPause}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-surface-secondary px-4 py-3 text-sm font-bold text-foreground transition hover:opacity-80"
              >
                <Pause size={17} fill="currentColor" />
                Pause
              </button>
            )}

            <button
              onClick={handleNextTrack}
              disabled={playlist.length <= 1}
              title="Next track"
              className={`h-10 w-10 ${secondaryButtonClass}`}
            >
              <SkipForward size={17} />
            </button>

            <button
              onClick={handleAudioStop}
              disabled={!currentTrack}
              title="Stop audio"
              className={`h-10 w-10 ${secondaryButtonClass}`}
            >
              <Square size={15} />
            </button>
          </div>

          {/* SHUFFLE AND REPEAT */}
          <div className="mt-3 flex items-center justify-between">
            <button
              onClick={() =>
                setShuffleEnabled((previous) => !previous)
              }
              className={`flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-bold transition ${
                shuffleEnabled
                  ? "bg-orange-100 text-orange-700 dark:bg-orange-950/50 dark:text-orange-300"
                  : "text-muted hover:bg-surface-secondary"
              }`}
            >
              <Shuffle size={15} />
              Shuffle
            </button>

            <button
              onClick={handleRepeatChange}
              className={`flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-bold transition ${
                repeatMode !== "off"
                  ? "bg-orange-100 text-orange-700 dark:bg-orange-950/50 dark:text-orange-300"
                  : "text-muted hover:bg-surface-secondary"
              }`}
              title={`Repeat: ${repeatMode}`}
            >
              {repeatMode === "one" ? (
                <Repeat1 size={15} />
              ) : (
                <Repeat size={15} />
              )}

              {repeatMode === "off"
                ? "Repeat off"
                : repeatMode === "all"
                  ? "Repeat all"
                  : "Repeat one"}
            </button>
          </div>

          {/* VOLUME */}
          <div className="mt-4">
            <div className="mb-2 flex items-center justify-between">
              <label className="flex items-center gap-2 text-xs font-bold text-muted">
                {volume === 0 ? (
                  <VolumeX size={15} />
                ) : (
                  <Volume2 size={15} />
                )}
                Volume
              </label>

              <span className="text-xs font-bold text-foreground">
                {volume}%
              </span>
            </div>

            <input
              type="range"
              min="0"
              max="100"
              value={volume}
              onChange={(event) =>
                setVolume(Number(event.target.value))
              }
              className="w-full accent-brand"
              aria-label="Audio volume"
            />
          </div>

          {/* PLAYLIST */}
          <div className="mt-5 border-t border-border pt-4">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wide text-muted">
                Your playlist
              </h3>

              <span className="text-xs text-muted">
                {playlist.length} {playlist.length === 1 ? "file" : "files"}
              </span>
            </div>

            {playlist.length === 0 ? (
              <p className="rounded-xl bg-surface-secondary p-4 text-center text-xs text-muted">
                Your playlist is empty.
              </p>
            ) : (
              <div className="max-h-64 space-y-2 overflow-y-auto">
                {playlist.map((track, index) => {
                  const isSelected = index === currentTrackIndex;

                  return (
                    <div
                      key={track.id}
                      className={`flex items-center gap-2 rounded-xl border p-2 transition ${
                        isSelected
                          ? "border-brand/50 bg-orange-50 dark:bg-orange-950/30"
                          : "border-border bg-surface"
                      }`}
                    >
                      <button
                        onClick={() => handleSelectTrack(index)}
                        className="flex min-w-0 flex-1 items-center gap-2 text-left"
                        title={track.name}
                      >
                        <Music2
                          size={17}
                          className="shrink-0 text-brand"
                        />

                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-xs font-bold text-foreground">
                            {track.name}
                          </span>

                          <span className="text-[11px] text-muted">
                            {isSelected ? "Selected" : `Track ${index + 1}`}
                          </span>
                        </span>
                      </button>

                      <button
                        onClick={() => handleRemoveTrack(index)}
                        title={`Remove ${track.name}`}
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted transition hover:bg-red-100 hover:text-red-600 dark:hover:bg-red-950/50 dark:hover:text-red-400"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* AUDIO ERROR */}
          {audioError && (
            <p className="mt-3 rounded-lg border border-red-200 bg-red-50 p-3 text-xs leading-5 text-red-600 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
              {audioError}
            </p>
          )}

          {/* AUDIO ELEMENT */}
          <audio
            ref={audioRef}
            src={currentTrack ? currentTrack.src : undefined}
            loop={repeatMode === "one"}
            preload="metadata"
            onLoadedMetadata={(event) => {
              setAudioDuration(event.currentTarget.duration);
              setAudioCurrentTime(event.currentTarget.currentTime);
            }}
            onTimeUpdate={(event) => {
              setAudioCurrentTime(event.currentTarget.currentTime);
            }}
            onEnded={handleTrackEnded}
            onError={() => {
              setIsAudioPlaying(false);
              setAudioError("Unable to load this audio file.");
            }}
            onPlay={() => setIsAudioPlaying(true)}
            onPause={() => setIsAudioPlaying(false)}
          />
        </div>
      </div>

      {/* ==================================================
          RECENT FOCUS SESSIONS
      ================================================== */}

      <div className="overflow-hidden rounded-2xl border border-border bg-surface transition-colors duration-200">

        {/* HISTORY HEADER */}
        <div className="flex items-center justify-between border-b border-border px-5 py-4 sm:px-6">
          <div className="flex items-center gap-2">
            <CheckCircle2 size={19} className="text-green-600 dark:text-green-400" />

            <h2 className="font-heading font-extrabold text-foreground">
              Recent focus sessions
            </h2>
          </div>

          <span className="rounded-full bg-green-100 px-3 py-1 text-xs font-bold text-green-700 dark:bg-green-950/50 dark:text-green-300">
            {sessions.length} completed
          </span>
        </div>

        {/* HISTORY CONTENT */}
        {sessions.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-5 py-12 text-center">
            <Sprout size={38} className="mb-3 text-green-600 dark:text-green-400" />

            <h3 className="font-bold text-foreground">
              Your focus journey starts here
            </h3>

            <p className="mt-2 text-sm text-muted">
              Completed focus sessions will appear here.
            </p>
          </div>
        ) : (
          <div className="max-h-80 divide-y divide-border overflow-y-auto">
            {sessions.map((session) => (
              <div
                key={session.id}
                className="flex items-center justify-between gap-4 px-5 py-4 transition hover:bg-surface-secondary sm:px-6"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-100 text-orange-700 dark:bg-orange-950/50 dark:text-orange-300">
                    <CheckCircle2 size={19} />
                  </div>

                  <div>
                    <p className="text-sm font-bold text-foreground">
                      Focus session completed
                    </p>

                    <p className="mt-1 text-xs text-muted">
                      {formatSessionDate(session.completedAt)}
                    </p>
                  </div>
                </div>

                <span className="shrink-0 rounded-full bg-surface-secondary px-3 py-1.5 text-xs font-bold text-muted">
                  {session.duration} minutes
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
