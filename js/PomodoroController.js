import {
  createInitialSessionState,
  advanceMode,
  formatCountdown
} from './sessionState.js';

export class PomodoroController {
  constructor({ board, soundEngine, settings, now = () => new Date(), onCycleComplete = null, onFocus = null }) {
    this.board = board;
    this.soundEngine = soundEngine;
    this.settings = settings;
    this.now = now;
    this.onFocus = onFocus;
    this.onCycleComplete = onCycleComplete;
    this.state = createInitialSessionState(settings);
    this._interval = null;
  }

  startPrelaunch() {
    this.stop();
    this.state = createInitialSessionState(this.settings);
    this.updateBoard();

    this._lastTick = this.now().getTime();
    this._interval = window.setInterval(() => {
      this.syncTime();
    }, 1000);
  }

  pauseToggle() {
    this.syncTime();
    if (this.state.prestartSeconds != null) {
      return;
    }

    if (this._interval == null) return;
    this.state.isPaused = !this.state.isPaused;
    this.updateBoard();
  }

  reset() {
    this.startPrelaunch();
  }

  stop() {
    if (this._interval) {
      clearInterval(this._interval);
      this._interval = null;
    }
  }

  syncTime() {
    if (this._interval == null) return;
    const now = this.now().getTime();
    const elapsed = Math.max(0, Math.floor((now - this._lastTick) / 1000));
    this._lastTick += elapsed * 1000;
    if (elapsed) this._handleTick(elapsed);
  }

  _handleTick(elapsed = 1) {
    if (this.state.prestartSeconds != null) {
      const used = Math.min(elapsed, this.state.prestartSeconds);
      this.state.prestartSeconds = this.state.prestartSeconds - used || null;
      elapsed -= used;
    }

    // Consume whole phases after background throttling or sleep.
    while (elapsed > 0 && !this.state.isPaused) {
      const used = Math.min(elapsed, this.state.remainingSeconds);
      this.state.remainingSeconds -= used;
      elapsed -= used;
      if (this.state.remainingSeconds > 0) break;
      if (this.state.mode === 'longBreak') {
        this.stop();
        this.onCycleComplete?.();
        return;
      }
      if (this.state.mode === 'focus') {
        this.onFocus?.(this.settings.focusMinutes, new Date(this.now().getTime() - elapsed * 1000));
      }
      this.state = advanceMode(this.state, this.settings);
    }
    this.updateBoard();
  }

  updateBoard() {
    const { prestartSeconds, remainingSeconds, isPaused, completedFocusSessions } = this.state;
    this.board.displayRows({
      value: formatCountdown(prestartSeconds ?? remainingSeconds),
      status: isPaused ? 'Paused' : this._getModeLabel(),
      completed: completedFocusSessions,
      prestart: prestartSeconds != null,
      paused: isPaused
    });
  }

  _getModeLabel() {
    if (this.state.prestartSeconds != null) {
      return 'Starting';
    }

    if (this.state.mode === 'shortBreak') {
      return 'SHORT BREAK';
    }

    if (this.state.mode === 'longBreak') {
      return 'LONG BREAK';
    }

    return 'FOCUS';
  }
}
