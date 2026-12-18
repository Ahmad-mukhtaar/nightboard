export class ClockBoardController {
  constructor({ board, settings, weatherService, now = () => new Date() }) {
    this.board = board;
    this.settings = settings;
    this.weatherService = weatherService;
    this.now = now;
    this._tickTimeout = null;
    this._weatherInterval = null;
    this._request = null;
    this._weather = null;
    this._weatherError = '';
    this._loadingWeather = false;
  }

  start() {
    this.stop();
    this.syncTime();
    this.refreshWeather(true);
    this._weatherInterval = window.setInterval(() => {
      this.refreshWeather(false);
    }, 15 * 60 * 1000);
  }

  syncTime() {
    clearTimeout(this._tickTimeout);
    this.updateBoard();
    this._tickTimeout = window.setTimeout(() => this.syncTime(), 1000 - this.now().getMilliseconds());
  }

  startPrelaunch() {
    this.start();
  }

  stop() {
    this._request = null;
    this._loadingWeather = false;
    if (this._tickTimeout) {
      clearTimeout(this._tickTimeout);
      this._tickTimeout = null;
    }

    if (this._weatherInterval) {
      clearInterval(this._weatherInterval);
      this._weatherInterval = null;
    }
  }

  reset() {
    this.refreshWeather(true);
    this.updateBoard();
  }

  async refreshWeather(force) {
    const city = this.settings.city?.trim();
    if (!city || (this._loadingWeather && !force)) {
      return;
    }

    const request = Symbol();
    this._request = request;
    this._loadingWeather = true;
    if (!this._weather) {
      this.updateBoard();
    }

    try {
      const weather = await this.weatherService.fetchCityWeather(city);
      if (request !== this._request) return;
      this._weather = weather;
      this._weatherError = '';
    } catch (error) {
      if (request !== this._request) return;
      this._weatherError = error?.message === 'City not found'
        ? 'CITY NOT FOUND'
        : 'WEATHER UNAVAILABLE';
    } finally {
      if (request === this._request) {
        this._loadingWeather = false;
        this.updateBoard();
      }
    }
  }

  updateBoard() {
    const timezone = this._weather?.timezone;
    const now = this.now();
    this.board.displayRows({
      value: this._formatTime(now, timezone),
      city: this.settings.city ? this._formatCity() : 'Local time',
      date: this._formatDate(now, timezone),
      weather: this.settings.city ? this._formatWeather() : '',
      status: timezone ? 'City time' : 'Device time'
    });
  }

  _formatTime(now, timeZone) {
    return new Intl.DateTimeFormat('en-GB', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
      timeZone
    }).format(now);
  }

  _formatDate(now, timeZone) {
    return new Intl.DateTimeFormat('en-GB', {
      weekday: 'short',
      day: '2-digit',
      month: 'short',
      timeZone
    }).format(now).toUpperCase();
  }

  _formatCity() {
    if (this._weather?.city) {
      return this._weather.city.toUpperCase();
    }

    return (this.settings.city?.trim() || 'CITY').toUpperCase();
  }

  _formatWeather() {
    if (this._weatherError) {
      return this._weatherError;
    }

    if (this._loadingWeather && !this._weather) {
      return 'LOADING WEATHER';
    }

    if (!this._weather) {
      return 'WEATHER PENDING';
    }

    return `${this._weather.temperature} ${this._weather.condition}`;
  }
}
