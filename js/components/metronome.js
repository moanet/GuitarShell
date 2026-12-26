// ==========================================
// 主节拍器组件
// 样式串在 styles/metronome-styles.js，结构串在 metronome-markup.js，
// 预节拍选择器在 metronome-prebeat.js；本文件只留组件骨架与逻辑。
// ==========================================
import { audioEngine } from '../services/audio/audio.js';
import { analyzeAudioBuffer, decodeAudioBuffer } from '../services/audio/audio-analysis.js';
import { wakeLock } from '../services/app/wakelock.js';
import { showConfirm } from './app-dialog.js';
import { registerLayer, bindBackdrop } from '../services/ui/ui-layer.js';
import { bindSheetSwipe } from '../services/ui/sheet-swipe.js';
import { themeColor, onThemeChange, drawDialArc } from '../services/app/theme.js';
import { dbService } from '../services/storage/db.js';
import { icon } from '../services/ui/icons.js';
import { adoptBase } from '../ui/base-sheet.js';
import { metronomeCSS } from './styles/metronome-styles.js';
import { metronomeHTML } from './metronome-markup.js';
import { createMetronomePrebeat } from './metronome-prebeat.js';

// ==========================================
// 逻辑区域
// ==========================================
class GuitarMetronome extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    
    this.bpm = 120;
    this.timeSigNum = 4;
    this.timeSigDen = 4;
    this.currentSubId = 'q';
    this.currentSlots = [1];
    this.accents = ['accent', 'beat', 'beat', 'beat'];
    this.currentTimbre = 'sine';
    
    this.isRunning = false;
    this.metronomeHandle = null;
    this._settingsLayerOff = null;
    this.queue = [];
    this.slotQueue = [];
    this.dotEls = [];

    // C4 练习工具状态
    this.swing = 0;
    this.swingEnabled = false;
    this.flashEnabled = true;
    this.ramp = { enabled: false, start: 120, target: 160, step: 5, every: 2 };
    this.timer = { enabled: false, minutes: 15 };
    this.rampBars = 0;
    this.rampHolding = false;
    this.rampHoldBars = 0;
    this.countdownEndAt = 0;
    this.countdownTimer = null;
    this.stripFlashTimer = null;
    this.session = null;

    // B 批：节奏型 / 音频跟练 / 震动
    this.patterns = [];
    this.vibrationEnabled = false;
    this.dialSoundEnabled = true;   // 旋钮齿轮音默认开（任务6，lab A 金属齿轮）
    this._dialLastTickAt = 0;       // 上次齿轮音时间戳（30ms 节流）
    this._dialLastTickedBpm = null; // 上次响齿轮音时的整数 BPM（键盘提交去重）
    this.audioMode = 'off';
    this.followAudio = {
      buffer: null,
      name: '',
      duration: 0,
      offsetMs: 0,
      loop: false,
      prebeatBars: 0,
      prebeatEveryLoop: false,
      analysis: null,
      handle: null,
      generation: 0,
      analysisToken: 0,
      loading: false,
      meterGuess: null
    };
    this.meterSuggestion = null;
    this.tsInputDirty = false;

    this.currentBeatDur = 60 / this.bpm;
    this.currentSlotDurs = [this.currentBeatDur];

    // 定义全局 BPM 监听的函数
    this.handleGlobalBpmChange = (e) => {
      if (e.detail.bpm !== this.bpm) {
        this.setBpm(e.detail.bpm, true); // 传入 true 表示来自外部同步
      }
    };

    // 切走「节拍器」页就立刻停，不留背景噪音（以前只有开 mini 才会停）
    this.handleTabChange = (e) => {
      if (!e.detail || e.detail.target !== 'view-metronome') this.stop();
    };
  }

  connectedCallback() {
    // 纯 HTML 先入 DOM；基线 + 组件 CSS 由 adoptBase 统一注入（现代双 adopted 数组 / 降级双 <style>），
    // 必须在 innerHTML 之后调用（降级 prepend 的基线才不会被覆盖），对齐 app-dialog S2 范式。
    this.shadowRoot.innerHTML = metronomeHTML;
    adoptBase(this.shadowRoot, metronomeCSS);
    this.initLogic();
    
    // 监听来自其他组件的 BPM 广播
    window.addEventListener('bpm-changed', this.handleGlobalBpmChange);
    window.addEventListener('app-tab-changed', this.handleTabChange);
    // T1：阅读器 mini 快速拍号反向同步（handler 在 initLogic 内定义并挂 this）
    window.addEventListener('metronome-settings', this.handleExternalMetronomeSettings);
    this.offTheme = onThemeChange(() => { if (this.drawKnob) this.drawKnob(); });
  }

  disconnectedCallback() {
    this.stop();
    if (this._settingsLayerOff) { this._settingsLayerOff(); this._settingsLayerOff = null; }
    if (this._settingsSwipeOff) { this._settingsSwipeOff(); this._settingsSwipeOff = null; }
    if (this._prebeatPickerLayerOff) { this._prebeatPickerLayerOff(); this._prebeatPickerLayerOff = null; }
    if (this._prebeatPickerEscHandler) { document.removeEventListener('keydown', this._prebeatPickerEscHandler); this._prebeatPickerEscHandler = null; }
    if (this._fitSettingsPanel) { window.removeEventListener('resize', this._fitSettingsPanel); this._fitSettingsPanel = null; }
    // 移除监听
    window.removeEventListener('bpm-changed', this.handleGlobalBpmChange);
    window.removeEventListener('app-tab-changed', this.handleTabChange);
    if (this.handleExternalMetronomeSettings) window.removeEventListener('metronome-settings', this.handleExternalMetronomeSettings);
    if (this.offTheme) { this.offTheme(); this.offTheme = null; }
  }

  initLogic() {
    const $ = (id) => this.shadowRoot.getElementById(id);
    
    const bpmInput   = $('bpmInput');
    const knobMinus  = $('knobMinus');
    const knobPlus   = $('knobPlus');
    const knobWrap   = $('knobWrap');
    const knobCanvas = $('knobCanvas');
    const infoBpm    = $('infoBpm');
    const infoTs     = $('infoTs');
    const infoSub    = $('infoSub');
    const dotsWrap   = $('dots');
    const beatStrip  = $('beatStrip');
    const stripTimerTrack = $('stripTimerTrack'), stripRampTrack = $('stripRampTrack');
    const stripTimerFill = $('stripTimerFill'), stripRampFill = $('stripRampFill');
    const stripFlash = $('stripFlash');
    const playBtn    = $('playBtn');
    const playLabel  = $('playBtnLabel');
    const tapBtn     = $('tapBtn');
    const tapHint    = $('tapHint');
    
    const settingsMask = $('settingsMask');
    const settingsPanel = $('settingsPanel');
    const settingsHead = $('settingsHead');
    const settingsGrabber = $('settingsGrabber');
    const btnSettings = $('btnSettings');
    const btnDoneSettings = $('btnDoneSettings');
    const settingsContent = $('settingsContent');
    const tsGrid = $('tsGrid');
    const tsNumInput = $('tsNumInput'), tsDenInput = $('tsDenInput'), tsApply = $('tsApply');
    const subGrid = $('subGrid');
    const timbreGrid = $('timbreGrid');
    const accentGrid = $('accentGrid');
    const swingRange = $('swingRange');
    const swingVal = $('swingVal');
    const swingOn = $('swingOn');
    const swingHint = $('swingHint');
    const practiceHud = $('practiceHud');
    const rampOn = $('rampOn'), rampStart = $('rampStart'), rampTarget = $('rampTarget');
    const rampStep = $('rampStep'), rampEvery = $('rampEvery');
    const timerOn = $('timerOn'), timerMin = $('timerMin'), timerPresets = $('timerPresets');
    const timerCustom = timerMin.closest('.timer-custom');
    const patternList = $('patternList'), patternName = $('patternName'), patternSave = $('patternSave');
    const followAudioFile = $('followAudioFile');
    const followAudioPick = $('followAudioPick'), followAudioClear = $('followAudioClear');
    const followAudioInfo = $('followAudioInfo');
    const followAudioOffset = $('followAudioOffset');
    const followAudioPrebeat = $('followAudioPrebeat');
    const followAudioPrebeatMode = $('followAudioPrebeatMode');
    const followAudioPrebeatModeRow = $('followAudioPrebeatModeRow');
    const prebeatPickerMask = $('prebeatPickerMask');
    const prebeatPickerSheet = $('prebeatPickerSheet');
    const prebeatPickerList = $('prebeatPickerList');
    const followAudioLoop = $('followAudioLoop');
    const audioFollowMode = $('audioFollowMode'), audioTempoMode = $('audioTempoMode');
    const audioModeHint = $('audioModeHint');
    const meterGuess = $('meterGuess');
    const flashSwitch = $('flashSwitch');
    const vibrationSwitch = $('vibrationSwitch');
    const dialSoundSwitch = $('dialSoundSwitch');

    // Swing 启用与数值分开：关闭时保留滑杆值，但引擎实际收到 0
    const swingAmount = () => (this.swingEnabled ? this.swing : 0);
    const paintSwingUI = () => {
      const audioFollow = this.audioMode === 'follow';
      swingRange.value = this.swing;
      swingVal.textContent = this.swing + '%';
      swingOn.checked = this.swingEnabled;
      swingOn.disabled = audioFollow;
      swingRange.disabled = audioFollow || !this.swingEnabled;
      swingHint.textContent = audioFollow
        ? '音频跟练期间关闭'
        : (this.swingEnabled ? '拖动即生效' : '勾选后生效，数值会保留');
    };

    const showToast = (msg) => {
      const el = document.createElement('div');
      el.className = 'm-toast';
      el.textContent = msg;
      this.shadowRoot.appendChild(el);
      requestAnimationFrame(() => el.classList.add('show'));
      setTimeout(() => {
        el.classList.remove('show');
        setTimeout(() => el.remove(), 250);
      }, 1600);
    };

    const MIN_BPM = 30, MAX_BPM = 250;
    const DIAL_THROTTLE_MS = 30; // 旋钮齿轮音高速拖动节流（lab 1.3 锁定 30ms）
    const START_ANG = 0.75 * Math.PI, SWEEP_ANG = 1.5 * Math.PI;
    // 非线性锚点：120 在顶部中心，60–180 占约 75% 弧长，两端压缩。
    const BPM_ANCHORS = [
      [30, 0], [60, 34], [90, 78], [120, 135],
      [150, 192], [180, 236], [250, 270]
    ];
    const BPM_LABELS = [30, 60, 90, 120, 150, 180, 250];
    const bpmAngle = (bpm) => {
      const v = Math.min(MAX_BPM, Math.max(MIN_BPM, bpm));
      for (let i = 1; i < BPM_ANCHORS.length; i++) {
        const [b0, a0] = BPM_ANCHORS[i - 1];
        const [b1, a1] = BPM_ANCHORS[i];
        if (v <= b1) return a0 + (v - b0) / (b1 - b0) * (a1 - a0);
      }
      return 270;
    };
    const angleBpm = (deg) => {
      const d = Math.min(270, Math.max(0, deg));
      for (let i = 1; i < BPM_ANCHORS.length; i++) {
        const [b0, a0] = BPM_ANCHORS[i - 1];
        const [b1, a1] = BPM_ANCHORS[i];
        if (d <= a1) return Math.round(b0 + (d - a0) / (a1 - a0) * (b1 - b0));
      }
      return MAX_BPM;
    };
    const knob = { ctx: knobCanvas.getContext('2d'), size: 0, cx: 0, cy: 0, r: 0 };

    const TIME_SIGS = [
      { num:2, den:4 }, { num:3, den:4 }, { num:4, den:4 }, { num:5, den:4 },
      { num:6, den:8 }, { num:7, den:8 }, { num:9, den:8 }, { num:12, den:8 }
    ];
    const SUBDIVISIONS = [
      { id:'q', short:'四分', desc:'每拍 1 个', full:'四分音符，每拍 1 个', slots:[1] },
      { id:'e', short:'八分', desc:'每拍 2 个', full:'八分音符，每拍 2 个', slots:[1,1] },
      { id:'t', short:'三连', desc:'每拍 3 个', full:'三连音，每拍 3 个', slots:[1,1,1] },
      { id:'t1', short:'三·休1', desc:'第 1 位休止', full:'三连音，第 1 位休止', slots:[0,1,1] },
      { id:'t2', short:'三·休2', desc:'第 2 位休止', full:'三连音，第 2 位休止', slots:[1,0,1] },
      { id:'t3', short:'三·休3', desc:'第 3 位休止', full:'三连音，第 3 位休止', slots:[1,1,0] },
      { id:'s', short:'十六', desc:'每拍 4 个', full:'十六分音符，每拍 4 个', slots:[1,1,1,1] },
      { id:'s1', short:'十·休1', desc:'第 1 位休止', full:'十六分音符，第 1 位休止', slots:[0,1,1,1] },
      { id:'s2', short:'十·休2', desc:'第 2 位休止', full:'十六分音符，第 2 位休止', slots:[1,0,1,1] },
      { id:'s3', short:'十·休3', desc:'第 3 位休止', full:'十六分音符，第 3 位休止', slots:[1,1,0,1] },
      { id:'s4', short:'十·休4', desc:'第 4 位休止', full:'十六分音符，第 4 位休止', slots:[1,1,1,0] }
    ];
    const TIMER_PRESETS = [3, 5, 10, 15, 20, 30];
    const TIMBRES = [
      { id:'sine', label:'正弦' }, { id:'square', label:'方波' }, { id:'triangle', label:'三角' },
      { id:'woodblock', label:'木鱼' }, { id:'electronic', label:'电子' }, { id:'beep', label:'短促' }
    ];
    const DEFAULT_PATTERNS = [
      { name:'4/4 流行', tsNum:4, tsDen:4, accents:['accent','beat','beat','beat'], subId:'e' },
      { name:'4/4 摇滚', tsNum:4, tsDen:4, accents:['accent','sub','beat','sub'], subId:'e' },
      { name:'3/4 圆舞曲', tsNum:3, tsDen:4, accents:['accent','beat','beat'], subId:'q' },
      { name:'6/8 摇篮', tsNum:6, tsDen:8, accents:['accent','beat','beat','sub','beat','beat'], subId:'q' },
      { name:'7/8 复合', tsNum:7, tsDen:8, accents:['accent','beat','sub','beat','sub','beat','beat'], subId:'q' },
      { name:'Swing 4/4', tsNum:4, tsDen:4, accents:['accent','beat','beat','beat'], subId:'t' }
    ];

    const normalizeAccents = (list, len) => {
      const valid = ['accent', 'sub', 'beat', 'mute'];
      const out = Array.from({ length: len }, (_, i) => (
        Array.isArray(list) && valid.includes(list[i]) ? list[i] : 'beat'
      ));
      if (!out.includes('accent')) out[0] = 'accent';
      return out;
    };

    const makeDefaultPatterns = () => DEFAULT_PATTERNS.map((p, i) => ({
      id: 'pat_' + i,
      name: p.name,
      tsNum: p.tsNum,
      tsDen: p.tsDen,
      accents: p.accents.slice(),
      subId: p.subId
    }));

    const saveSettings = () => {
      const data = {
        bpm: this.bpm, tsNum: this.timeSigNum, tsDen: this.timeSigDen,
        subId: this.currentSubId, timbre: this.currentTimbre,
        accents: this.accents.slice(), swing: this.swing, swingEnabled: this.swingEnabled,
        ramp: { ...this.ramp }, timer: { ...this.timer },
        flash: this.flashEnabled,
        patterns: this.patterns.map(p => ({
          ...p,
          accents: Array.isArray(p.accents) ? p.accents.slice() : null
        })),
        vibration: this.vibrationEnabled,
        dialSound: this.dialSoundEnabled,
        audioMode: this.audioMode,
        followAudio: {
          loop: this.followAudio.loop,
          prebeatBars: this.followAudio.prebeatBars,
          prebeatEveryLoop: this.followAudio.prebeatEveryLoop,
          offsetMs: this.followAudio.offsetMs
        }
      };
      localStorage.setItem('guitar_metronome_settings', JSON.stringify(data));
    };

    // 把音色 / 重音 / Swing 广播出去：读谱页的 mini 节拍器据此保持同一套风格
    const broadcastSettings = () => {
      window.dispatchEvent(new CustomEvent('metronome-settings', {
        detail: {
          source: 'main',
          tsNum: this.timeSigNum,
          tsDen: this.timeSigDen,
          timbre: this.currentTimbre,
          accents: this.accents.slice(),
          swing: swingAmount()
        }
      }));
    };
    
    const loadSettings = () => {
      try {
        const raw = localStorage.getItem('guitar_metronome_settings');
        if (raw) {
          const d = JSON.parse(raw);
          if (Number.isFinite(d.bpm)) this.bpm = Math.min(MAX_BPM, Math.max(MIN_BPM, Math.round(d.bpm)));
          if (Number.isFinite(d.tsNum)) this.timeSigNum = Math.min(32, Math.max(1, Math.round(d.tsNum)));
          if (Number.isFinite(d.tsDen)) this.timeSigDen = Math.min(64, Math.max(1, Math.round(d.tsDen)));
          if (d.subId && SUBDIVISIONS.some(s => s.id === d.subId)) this.currentSubId = d.subId;
          if (d.timbre && TIMBRES.some(t => t.id === d.timbre)) this.currentTimbre = d.timbre;
          if (Number.isFinite(d.swing)) this.swing = Math.min(100, Math.max(0, Math.round(d.swing)));
          // 旧存档没有 swingEnabled：数值保留，启用状态默认关闭
          if (typeof d.swingEnabled === 'boolean') this.swingEnabled = d.swingEnabled;
          if (Array.isArray(d.accents)) {
            const valid = ['accent', 'sub', 'beat', 'mute'];
            this.accents = Array.from({ length: this.timeSigNum }, (_, i) => {
              return valid.includes(d.accents[i]) ? d.accents[i] : 'beat';
            });
            if (!this.accents.includes('accent')) this.accents[0] = 'accent';
          }
          if (d.ramp && typeof d.ramp === 'object') this.ramp = { ...this.ramp, ...d.ramp };
          if (d.timer && typeof d.timer === 'object') this.timer = { ...this.timer, ...d.timer };
          if (typeof d.flash === 'boolean') this.flashEnabled = d.flash;

          if (Array.isArray(d.patterns) && d.patterns.length) {
            this.patterns = d.patterns
              .filter(p => p && typeof p.name === 'string' && p.name.trim())
              .map((p, i) => {
                const num = Math.min(32, Math.max(1, Math.round(Number(p.tsNum) || 4)));
                const den = Math.min(64, Math.max(1, Math.round(Number(p.tsDen) || 4)));
                return {
                  id: typeof p.id === 'string' && p.id ? p.id : 'pat_' + i,
                  name: p.name.trim().slice(0, 16),
                  tsNum: num,
                  tsDen: den,
                  accents: normalizeAccents(p.accents, num),
                  subId: SUBDIVISIONS.some(s => s.id === p.subId) ? p.subId : 'q'
                };
              });
          }
          if (!this.patterns.length) this.patterns = makeDefaultPatterns();

          if (typeof d.vibration === 'boolean') this.vibrationEnabled = d.vibration;
          // 旧存档没有该字段时保持默认开
          if (typeof d.dialSound === 'boolean') this.dialSoundEnabled = d.dialSound;
          if (d.audioMode === 'follow' || d.audioMode === 'tempo') this.audioMode = d.audioMode;

          if (d.followAudio && typeof d.followAudio === 'object') {
            const fa = d.followAudio;
            if (typeof fa.loop === 'boolean') this.followAudio.loop = fa.loop;
            if (Number.isFinite(fa.prebeatBars)) {
              // 下拉仅提供 0/1/2 小节；旧版 4 小节值收敛到新上限 2
              const bars = Math.min(2, Math.max(0, Math.round(fa.prebeatBars)));
              this.followAudio.prebeatBars = [0, 1, 2].includes(bars) ? bars : 0;
            }
            if (typeof fa.prebeatEveryLoop === 'boolean') {
              this.followAudio.prebeatEveryLoop = fa.prebeatEveryLoop;
            }
            if (Number.isFinite(fa.offsetMs)) {
              this.followAudio.offsetMs = Math.min(3000, Math.max(-3000, Math.round(fa.offsetMs / 10) * 10));
            }
          }
        }
      } catch (e) {}
      if (!this.patterns.length) this.patterns = makeDefaultPatterns();
      // 无论有没有旧存档，都保证重音数组长度和拍号一致
      this.accents = this.accents.slice(0, this.timeSigNum);
      while (this.accents.length < this.timeSigNum) this.accents.push('beat');
      if (!this.accents.includes('accent')) this.accents[0] = 'accent';
    };
    loadSettings();

    const updateDurations = () => {
      this.currentBeatDur = 60 / this.bpm;
      const slotCount = this.currentSlots.length;
      this.currentSlotDurs = new Array(slotCount).fill(this.currentBeatDur / slotCount);
    };
    updateDurations();

    // 音频与调度都交给全局引擎：组件只负责“给参数 + 收节拍回调”
    const resetPlayUI = () => {
      playLabel.textContent = '开始';
      playBtn.classList.remove('running');
      this.dotEls.forEach(d => d.classList.remove('on'));
      stripFlash.classList.remove('flash');
    };

    const updateStripVisibility = () => {
      const show = this.flashEnabled || this.timer.enabled || this.ramp.enabled;
      const dual = this.timer.enabled && this.ramp.enabled;
      beatStrip.classList.toggle('show', show);
      beatStrip.classList.toggle('dual', dual);
      beatStrip.classList.toggle('has-progress', this.timer.enabled || this.ramp.enabled);
      stripTimerTrack.classList.toggle('show', this.timer.enabled);
      stripRampTrack.classList.toggle('show', this.ramp.enabled);
    };

    const updateStripProgress = () => {
      if (!beatStrip.classList.contains('show')) return;
      let timerPct = 0;
      if (this.timer.enabled && this.countdownEndAt) {
        const total = Math.max(60000, this.timer.minutes * 60000);
        const elapsed = total - Math.max(0, this.countdownEndAt - Date.now());
        timerPct = Math.max(0, Math.min(1, elapsed / total));
      }
      let rampPct = 0;
      if (this.ramp.enabled) {
        const from = Number(this.ramp.start) || this.bpm;
        const to = Number(this.ramp.target) || this.bpm;
        const span = to - from;
        rampPct = span ? (this.bpm - from) / span : (this.bpm >= to ? 1 : 0);
        rampPct = Math.max(0, Math.min(1, rampPct));
      }
      stripTimerFill.style.width = `${(timerPct * 100).toFixed(1)}%`;
      stripRampFill.style.width = `${(rampPct * 100).toFixed(1)}%`;
    };

    const flashStrip = (ev) => {
      if (!this.flashEnabled || !beatStrip.classList.contains('show')) return;
      const style = ev && ev.style;
      // 静拍（mute）不发声、不震动、色块不点亮，灯条同步不闪；其余三档与节拍块点亮同色（2b）
      if (style === 'mute') return;
      const flashClass = style === 'accent' || style === 'sub' || style === 'beat' ? ' flash-' + style : ' flash-beat';
      stripFlash.className = 'strip-flash' + flashClass;
      void stripFlash.offsetWidth;
      stripFlash.classList.add('flash');
      if (this.stripFlashTimer) clearTimeout(this.stripFlashTimer);
      this.stripFlashTimer = setTimeout(() => {
        stripFlash.classList.remove('flash');
        this.stripFlashTimer = null;
      }, 170);
    };

    this.drawLoop = () => {
      const now = audioEngine.currentTime;
      while (this.queue.length && this.queue[0].time <= now + 0.005) {
        const ev = this.queue.shift();
        for (let i = 0; i < this.dotEls.length; i++) {
          this.dotEls[i].classList.toggle('on', i === ev.beat);
        }
      }
      while (this.slotQueue.length && this.slotQueue[0].time <= now + 0.005) {
        const ev = this.slotQueue.shift();
        flashStrip(ev);
      }
      updateStripProgress();
      this.rafId = requestAnimationFrame(this.drawLoop);
    };

    const resizeKnob = () => {
      const rect = knobWrap.getBoundingClientRect();
      if (rect.width < 10) return;
      const size = Math.floor(Math.min(rect.width, rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      knobCanvas.width = size * dpr;
      knobCanvas.height = size * dpr;
      knobCanvas.style.width = size + 'px';
      knobCanvas.style.height = size + 'px';
      knob.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      knob.size = size; knob.cx = size / 2; knob.cy = size / 2; knob.r = size / 2 - size * 0.12; 
      drawKnob();
    };

    const drawKnob = () => {
      const ctx = knob.ctx;
      if (!ctx || knob.size < 10) return;
      const { cx, cy, r } = knob;
      ctx.clearRect(0, 0, knob.size, knob.size);

      const lineW = Math.max(10, r * 0.13);
      const curA = START_ANG + bpmAngle(this.bpm) * Math.PI / 180;
      const trackColor = themeColor('--line', '#2c2622');
      const handleColor = themeColor('--heading', '#f3e8d6');
      const tickColor = themeColor('--muted', '#8b7d70');
      const labelSize = Math.max(8, Math.min(10, r * 0.072));

      ctx.beginPath(); ctx.arc(cx, cy, r, START_ANG, START_ANG + SWEEP_ANG);
      ctx.strokeStyle = trackColor; ctx.lineWidth = lineW; ctx.lineCap = 'round'; ctx.stroke();

      // 2d：对角线渐变改沿弧分段插值（方案 A），颜色跟随 --dial-grad-* token，新外观补 token 即跟随
      const dialArc = drawDialArc(ctx, { cx, cy, r, startAngle: START_ANG, endAngle: curA, lineWidth: lineW });

      // 非线性刻度：每 10 BPM 一格，30 的整数倍加长；关键数值标在环外。
      ctx.save();
      ctx.strokeStyle = tickColor;
      ctx.lineWidth = 1;
      ctx.lineCap = 'butt';
      for (let bpm = MIN_BPM; bpm <= MAX_BPM; bpm += 10) {
        const a = START_ANG + bpmAngle(bpm) * Math.PI / 180;
        const major = bpm % 30 === 0;
        const inner = r + lineW * 0.58;
        const outer = r + lineW * (major ? 0.92 : 0.78);
        ctx.globalAlpha = major ? 0.72 : 0.38;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner);
        ctx.lineTo(cx + Math.cos(a) * outer, cy + Math.sin(a) * outer);
        ctx.stroke();
      }
      ctx.fillStyle = tickColor;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `600 ${labelSize}px "Segoe UI", system-ui, sans-serif`;
      const labelR = r + lineW * 1.45;
      for (const bpm of BPM_LABELS) {
        const a = START_ANG + bpmAngle(bpm) * Math.PI / 180;
        ctx.globalAlpha = 0.92;
        ctx.fillText(String(bpm), cx + Math.cos(a) * labelR, cy + Math.sin(a) * labelR);
      }
      ctx.restore();

      const hx = cx + Math.cos(curA) * r, hy = cy + Math.sin(curA) * r;
      const hr = Math.max(6, lineW * 0.85);

      // 2d：手柄保留 --heading 高对比填充，描边/光晕对齐弧端 --dial-grad-2
      ctx.save();
      ctx.shadowColor = `rgba(${dialArc.endRgb}, 0.5)`;
      ctx.shadowBlur = Math.max(10, lineW * 0.9);
      ctx.beginPath(); ctx.arc(hx, hy, hr, 0, Math.PI * 2);
      ctx.fillStyle = handleColor; ctx.fill();
      ctx.restore();

      ctx.beginPath(); ctx.arc(hx, hy, hr, 0, Math.PI * 2);
      ctx.strokeStyle = dialArc.endColor; ctx.lineWidth = Math.max(2, hr * 0.35); ctx.stroke();
    };
    this.drawKnob = drawKnob;

    const buildDots = () => {
      dotsWrap.innerHTML = '';
      this.dotEls = [];
      const classOf = { accent: 'm-accent', sub: 'm-sub', beat: 'm-beat', mute: 'm-mute' };

      let size = 22;
      if (this.timeSigNum > 4) size = 20;
      if (this.timeSigNum > 6) size = 17;
      if (this.timeSigNum > 9) size = 14;
      if (this.timeSigNum > 12) size = 11;
      if (this.timeSigNum > 16) size = 9;
      dotsWrap.style.setProperty('--dot-size', size + 'px');
      beatStrip.style.setProperty('--strip-height', (size + 2) + 'px');
      dotsWrap.style.setProperty('--dot-gap', this.timeSigNum > 12 ? '4px' : (this.timeSigNum > 8 ? '5px' : '7px'));

      for (let i = 0; i < this.timeSigNum; i++) {
        const d = document.createElement('div');
        const type = this.accents[i] || (i === 0 ? 'accent' : 'beat');
        d.className = 'dot ' + (classOf[type] || 'm-beat');
        dotsWrap.appendChild(d);
        this.dotEls.push(d);
      }
    };

    // ==================== C4 练习工具：HUD / Swing / 变速 / 倒计时 ====================
    const fmtClock = (ms) => {
      const total = Math.max(0, Math.ceil(ms / 1000));
      return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
    };

    const updateHud = () => {
      updateStripVisibility();
      updateStripProgress();
      // 音频跟练：第一行文件名，第二行速度 / 调性 + 其他练习信息
      if (this.audioMode === 'follow') {
        const fa = this.followAudio;
        practiceHud.innerHTML = '';
        practiceHud.classList.add('two-line');

        const fileLine = document.createElement('span');
        fileLine.className = 'hud-line file';
        fileLine.textContent = fa.buffer ? (fa.name || '本地音频') : '音频跟练 · 未选择音频';

        const metaLine = document.createElement('span');
        metaLine.className = 'hud-line meta';
        let meta = '';
        if (!fa.buffer) {
          meta = '开始不会播放';
        } else {
          meta = '音频跟练';
          if (!fa.analysis) {
            meta += ' · 分析中…';
          } else {
            meta += fa.analysis.bpm ? ` · ${fa.analysis.bpm} BPM` : ' · 速度未识别';
            meta += fa.analysis.key ? ` · 调性 ${fa.analysis.key}` : ' · 调性未识别';
          }
        }
        if (this.timer.enabled) {
          meta += this.countdownEndAt ? ` · 倒计时 ${fmtClock(this.countdownEndAt - Date.now())}` : ` · 倒计时 ${this.timer.minutes}分`;
        }
        metaLine.textContent = meta;

        practiceHud.appendChild(fileLine);
        practiceHud.appendChild(metaLine);
        practiceHud.classList.add('show');
        return;
      }

      practiceHud.classList.remove('two-line');
      const parts = [];
      if (this.swingEnabled && this.swing > 0) parts.push(`Swing ${this.swing}%`);
      if (this.ramp.enabled) {
        let txt = `变速 ${this.ramp.start}→${this.ramp.target} · 每${this.ramp.every}小节`;
        if (this.rampHolding && this.bpm === this.ramp.target) {
          txt += ` · 保持 ${this.rampHoldBars}/${Math.max(1, this.ramp.every)}`;
        }
        parts.push(txt);
      }
      if (this.timer.enabled) {
        parts.push(this.countdownEndAt ? `倒计时 ${fmtClock(this.countdownEndAt - Date.now())}` : `倒计时 ${this.timer.minutes}分`);
      }
      if (parts.length) {
        practiceHud.textContent = parts.join('  ·  ');
        practiceHud.classList.add('show');
      } else {
        practiceHud.textContent = '';
        practiceHud.classList.remove('show');
      }
    };

    const stopCountdown = () => {
      if (this.countdownTimer) { clearInterval(this.countdownTimer); this.countdownTimer = null; }
      this.countdownEndAt = 0;
    };

    const finishSession = async (reason) => {
      const session = this.session;
      if (!session || session.recorded || !this.isRunning) return;
      session.recorded = true;

      const durationSec = Math.max(1, Math.round((Date.now() - session.startedAt) / 1000));
      const mode = reason === 'ramp' ? 'ramp' : 'timer';
      const name = mode === 'ramp' ? '节拍器 · 变速练习' : '节拍器 · 计时练习';
      const bpmStart = Math.round(session.startBpm);
      const bpmEnd = Math.round(this.bpm);
      const minutes = Math.max(1, Math.round(durationSec / 60));
      const plannedMinutes = mode === 'timer' ? Math.max(1, Math.round(this.timer.minutes)) : null;

      this.stop();

      try {
        await dbService.addLog({
          name,
          source: 'metronome',
          mode,
          auto: true,
          minutes,
          durationSec,
          bpm: Math.max(bpmStart, bpmEnd),
          bpmStart,
          bpmEnd,
          plannedMinutes
        });
        window.dispatchEvent(new CustomEvent('log-updated'));
        showToast(`${mode === 'ramp' ? '变速完成' : '计时完成'}，已记录 ${fmtClock(durationSec * 1000)}`);
      } catch (err) {
        showToast('练习结束，记录保存失败');
      }
    };

    const startCountdown = () => {
      stopCountdown();
      if (!this.timer.enabled) { updateHud(); return; }
      this.countdownEndAt = Date.now() + Math.max(1, this.timer.minutes) * 60000;
      this.countdownTimer = setInterval(() => {
        if (!this.isRunning) { stopCountdown(); updateHud(); return; }
        if (Date.now() >= this.countdownEndAt) {
          stopCountdown();
          updateHud();
          finishSession('timer');
          return;
        }
        updateHud();
      }, 500);
      updateHud();
    };

    // 变速练习：每 N 个小节向目标 BPM 靠近一次；抵达目标后再保持 N 小节才停
    // （N 就是用户填的「每几小节」，让目标速度听满一段再收工）
    const rampAdvance = () => {
      if (!this.ramp.enabled || !this.isRunning) return;
      this.rampBars += 1;
      // 第一拍只是「开跑」，要等一整小节走完才第一次加档
      if (this.rampBars <= 0) return;
      const target = this.ramp.target;
      const every = Math.max(1, this.ramp.every);

      // 已在目标：累计保持的小节，满 N 小节才停
      if (this.bpm === target) {
        this.rampHolding = true;
        this.rampHoldBars += 1;
        updateHud();
        if (this.rampHoldBars >= every) {
          setTimeout(() => {
            if (!this.isRunning) return;
            finishSession('ramp');
          }, 0);
        }
        return;
      }

      this.rampHolding = false;
      this.rampHoldBars = 0;
      if (this.rampBars % every !== 0) return;
      const step = Math.max(1, this.ramp.step);
      const dir = Math.sign(target - this.bpm);
      if (!dir) return;
      let next = this.bpm + dir * step;
      if (dir > 0 ? next >= target : next <= target) next = target;
      this.setBpm(next, true);
      this.rampHolding = next === target;
      this.rampHoldBars = 0;
      updateHud();
    };

    const updateUI = () => {
      bpmInput.value = this.bpm;
      infoBpm.textContent = this.bpm;
      infoTs.textContent = this.timeSigNum + '/' + this.timeSigDen;
      const sub = SUBDIVISIONS.find(s => s.id === this.currentSubId) || SUBDIVISIONS[0];
      this.currentSubId = sub.id;
      infoSub.textContent = sub.short;
      this.currentSlots = sub.slots.slice();
      
      updateDurations();
      drawKnob();
      buildDots();
      updateHud();
      paintSwingUI();
      saveSettings();
    };

    // ==================== B 批：音频跟练 ====================
    const fmtAudioDuration = (sec) => {
      const total = Math.max(0, Math.round(sec));
      return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
    };

    const disableRampForAudio = () => {
      this.ramp.enabled = false;
      this.rampBars = 0;
      this.rampHolding = false;
      this.rampHoldBars = 0;
      rampOn.checked = false;
    };

    const disableSwingForAudio = () => {
      // 跟练期间强制关闭，但保留滑杆数值，退出跟练后可再勾选恢复
      this.swingEnabled = false;
      paintSwingUI();
      if (this.metronomeHandle) this.metronomeHandle.setSwing(0);
      broadcastSettings();
    };

    const applyAudioAnalysisBpm = () => {
      if (this.audioMode !== 'follow' && this.audioMode !== 'tempo') return;
      const bpm = this.followAudio.analysis && this.followAudio.analysis.bpm;
      if (bpm) this.setBpm(bpm, true);
    };

    const updateMeterUI = () => {
      const analysis = this.followAudio.analysis;
      const m = this.meterSuggestion || (analysis && analysis.meter);
      if (!analysis && !m) {
        meterGuess.textContent = '拍号推测：未分析';
        return;
      }
      if (!m || !m.num || !m.den || (m.confidence || 0) < 0.55) {
        meterGuess.textContent = '拍号推测：不确定';
        return;
      }
      meterGuess.textContent = `拍号推测：${m.num}/${m.den}（置信度 ${Math.round(m.confidence * 100)}%）`;
    };

    const applyMeterSuggestion = (result) => {
      const m = result && result.meter;
      if (!m || !m.num || !m.den || (m.confidence || 0) < 0.55) {
        this.meterSuggestion = null;
        updateMeterUI();
        return;
      }
      this.meterSuggestion = { num: m.num, den: m.den, confidence: m.confidence };
      if (!this.tsInputDirty) {
        tsNumInput.value = m.num;
        tsDenInput.value = m.den;
      }
      updateMeterUI();
    };

    const updateAudioModeUI = () => {
      const isFollow = this.audioMode === 'follow';
      const isTempo = this.audioMode === 'tempo';
      const hasBuffer = !!this.followAudio.buffer;

      audioFollowMode.checked = isFollow;
      audioTempoMode.checked = isTempo;

      // 跟练专属控件：只有跟练模式可用
      [followAudioOffset, followAudioPrebeat, followAudioLoop, followAudioPrebeatMode]
        .forEach(el => { el.disabled = !isFollow; });

      // 跟练关闭变速 + Swing；测速关闭变速（否则开始会从起始 BPM 重爬）
      [rampOn, rampStart, rampTarget, rampStep, rampEvery]
        .forEach(el => { el.disabled = isFollow || isTempo; });
      paintSwingUI();

      if (isFollow) {
        audioModeHint.textContent = hasBuffer
          ? '音频跟练已开启 · 开始播放音频 · 变速/Swing 已关闭'
          : '音频跟练已开启 · 请选择音频 · 开始不会播放';
      } else if (isTempo) {
        audioModeHint.textContent = hasBuffer
          ? '音频测速已开启 · 只调整 BPM · 开始不播放音频'
          : '音频测速已开启 · 请选择音频 · 开始不播放音频';
      } else {
        audioModeHint.textContent = '未启用音频 · 开始仅播放节拍器';
      }
    };

    const setAudioMode = (mode) => {
      if (mode !== 'follow' && mode !== 'tempo') mode = 'off';
      if (mode === this.audioMode) {
        updateFollowAudioUI();
        return;
      }

      const previous = this.audioMode;
      if (mode === 'follow') {
        disableRampForAudio();
        disableSwingForAudio();
      } else if (mode === 'tempo') {
        disableRampForAudio();
      }

      this.audioMode = mode;

      // 退出跟练时立即停音频；进入跟练不半途插入，等下一次“开始”再对齐
      if (previous === 'follow' && mode !== 'follow') this.stopFollowAudio();

      updateFollowAudioUI();
      updateHud();
      saveSettings();
      applyAudioAnalysisBpm();

      if (mode === 'follow') {
        if (!this.followAudio.buffer) {
          showToast('音频跟练已开启；请选择音频，开始不会播放');
        } else if (this.isRunning) {
          showToast('音频跟练已开启；重新开始后播放音频');
        } else {
          showToast('音频跟练已开启；变速练习和 Swing 已关闭');
        }
      } else if (mode === 'tempo') {
        showToast('音频测速已开启；开始不播放音频');
      } else {
        showToast('音频已关闭；开始仅播放节拍器');
      }
    };

    // 预节拍选择器字段配置（②专项，真机反馈由底部 sheet 改为锚定 trigger 的下拉）：bars=预节拍小节（number 0/1/2），mode=预节拍模式（boolean）
    const PREBEAT_OPTIONS = {
      bars: {
        title: '预节拍（小节）',
        options: [
          { value: 0, label: '无' },
          { value: 1, label: '1 小节' },
          { value: 2, label: '2 小节' }
        ],
        current: () => this.followAudio.prebeatBars,
        apply: (v) => { this.followAudio.prebeatBars = v; }
      },
      mode: {
        title: '预节拍模式',
        options: [
          { value: 'first', label: '仅第一遍' },
          { value: 'every', label: '每次循环' }
        ],
        current: () => (this.followAudio.prebeatEveryLoop ? 'every' : 'first'),
        apply: (v) => { this.followAudio.prebeatEveryLoop = v === 'every'; }
      }
    };
    const prebeatOptionLabel = (field) => {
      const cfg = PREBEAT_OPTIONS[field];
      if (!cfg) return '';
      const hit = cfg.options.find((o) => o.value === cfg.current());
      return hit ? hit.label : '';
    };
    // 把两个 trigger 按钮的文本 / aria-label 同步到当前状态（替代原 select.value 回填）
    const syncPrebeatPickerUI = () => {
      const barsLabel = prebeatOptionLabel('bars');
      const modeLabel = prebeatOptionLabel('mode');
      const barsVal = followAudioPrebeat ? followAudioPrebeat.querySelector('.picker-value') : null;
      const modeVal = followAudioPrebeatMode ? followAudioPrebeatMode.querySelector('.picker-value') : null;
      if (barsVal) barsVal.textContent = barsLabel;
      if (modeVal) modeVal.textContent = modeLabel;
      if (followAudioPrebeat) followAudioPrebeat.setAttribute('aria-label', `预节拍（小节），当前：${barsLabel}`);
      if (followAudioPrebeatMode) followAudioPrebeatMode.setAttribute('aria-label', `预节拍模式，当前：${modeLabel}`);
    };

    const updateFollowAudioUI = () => {
      const fa = this.followAudio;
      if (fa.loading) {
        followAudioInfo.textContent = '正在读取并解码音频…';
      } else if (!fa.buffer) {
        followAudioInfo.textContent = '未选择音频';
      } else {
        const bits = [fa.name || '本地音频', fmtAudioDuration(fa.duration)];
        if (fa.analysis) {
          bits.push(fa.analysis.bpm ? `${fa.analysis.bpm} BPM` : 'BPM 未识别');
          if (fa.analysis.key) bits.push(`调性 ${fa.analysis.key}`);
        } else {
          bits.push('分析中…');
        }
        followAudioInfo.textContent = bits.join(' · ');
      }
      followAudioLoop.checked = fa.loop;
      followAudioOffset.value = fa.offsetMs;
      syncPrebeatPickerUI();
      followAudioPrebeatModeRow.style.display = (this.audioMode === 'follow' && fa.loop && fa.prebeatBars > 0) ? '' : 'none';
      updateAudioModeUI();
      updateMeterUI();
      updateHud();
    };

    this.stopFollowAudio = () => {
      const fa = this.followAudio;
      fa.generation += 1;
      if (fa.handle) {
        const handle = fa.handle;
        fa.handle = null;
        try { handle.stop(); } catch (err) {}
      }
    };

    this.startFollowAudio = (when) => {
      const fa = this.followAudio;
      if (this.audioMode !== 'follow' || !fa.buffer || !this.isRunning) return;

      this.stopFollowAudio();
      const generation = fa.generation;
      const manualLoop = fa.loop && fa.prebeatEveryLoop && fa.prebeatBars > 0;
      const playOnce = (at, first) => {
        if (!this.isRunning || fa.generation !== generation) return;

        const prebeatSec = (first || fa.prebeatEveryLoop)
          ? fa.prebeatBars * this.timeSigNum * (60 / this.bpm)
          : 0;
        const audioAt = Math.max(audioEngine.currentTime + 0.02, at + prebeatSec);
        const offsetSec = fa.offsetMs / 1000;
        if (offsetSec >= fa.buffer.duration) return;

        // 正偏移：延后开始，留出静音；负偏移：跳过音频开头
        const startAt = offsetSec > 0 ? audioAt + offsetSec : audioAt;
        const startOffset = offsetSec < 0 ? -offsetSec : 0;

        fa.handle = audioEngine.playBuffer(fa.buffer, {
          when: startAt,
          offset: startOffset,
          loop: fa.loop && !manualLoop,
          volume: 0.7,
          onEnded: () => {
            if (!manualLoop || !this.isRunning || fa.generation !== generation) return;
            fa.handle = null;
            playOnce(audioEngine.currentTime + 0.08, false);
          }
        });
      };

      playOnce(when || (audioEngine.currentTime + 0.08), true);
    };

    this.runFollowAudioAnalysis = (buffer) => {
      const token = ++this.followAudio.analysisToken;
      // 先让 UI 显示「分析中」，避免解码后卡一帧
      updateFollowAudioUI();

      setTimeout(() => {
        const fa = this.followAudio;
        if (fa.buffer !== buffer || fa.analysisToken !== token) return;

        let result = { bpm: null, key: null };
        try { result = analyzeAudioBuffer(buffer); } catch (err) {}
        if (fa.buffer !== buffer || fa.analysisToken !== token) return;

        fa.analysis = result;
        applyMeterSuggestion(result);
        updateFollowAudioUI();
        saveSettings();

        const wasRunning = this.isRunning;
        if (this.audioMode === 'follow' && wasRunning) {
          // 保持跟练原来的行为：运行中载入新音频后，重新对齐并开始播放
          this.stop();
          applyAudioAnalysisBpm();
          this.start();
        } else if (this.audioMode === 'follow' || this.audioMode === 'tempo') {
          applyAudioAnalysisBpm();
        }
        updateHud();

        if (result.bpm) {
          if (this.audioMode === 'off') {
            showToast(`分析：${result.bpm} BPM${result.key ? ' · ' + result.key : ''}（未启用，未改 BPM）`);
          } else {
            let msg = `分析：${result.bpm} BPM${result.key ? ' · ' + result.key : ''}`;
            if (this.audioMode === 'follow' && !wasRunning) msg += '；开始后播放音频';
            showToast(msg);
          }
        } else {
          showToast('未能识别 BPM，可用 TAP 或手动设置');
        }
      }, 80);
    };

    this.loadFollowAudioFile = async (file) => {
      if (!file) return;
      const fa = this.followAudio;
      fa.loading = true;
      updateFollowAudioUI();

      try {
        const ctx = await audioEngine.resume();
        const arrayBuffer = await file.arrayBuffer();
        const buffer = await decodeAudioBuffer(ctx, arrayBuffer);
        if (!buffer || !buffer.duration) throw new Error('音频为空');

        this.stopFollowAudio();
        fa.buffer = buffer;
        fa.name = file.name || '本地音频';
        fa.duration = buffer.duration;
        fa.analysis = null;
        fa.loading = false;
        this.meterSuggestion = null;
        this.tsInputDirty = false;
        tsNumInput.value = this.timeSigNum;
        tsDenInput.value = this.timeSigDen;
        updateFollowAudioUI();
        saveSettings();
        showToast('音频已载入，正在分析 BPM / 调性…');
        this.runFollowAudioAnalysis(buffer);
      } catch (err) {
        fa.loading = false;
        updateFollowAudioUI();
        showToast('音频载入失败：' + (err && err.message ? err.message : '格式不支持'));
      }
    };

    const clearFollowAudio = () => {
      this.stopFollowAudio();
      this.followAudio.analysisToken += 1;
      this.followAudio.buffer = null;
      this.followAudio.name = '';
      this.followAudio.duration = 0;
      this.followAudio.analysis = null;
      this.followAudio.loading = false;
      this.meterSuggestion = null;
      this.tsInputDirty = false;
      tsNumInput.value = this.timeSigNum;
      tsDenInput.value = this.timeSigDen;
      updateFollowAudioUI();
      saveSettings();
      showToast('已清除跟练音频');
    };

    followAudioPick.onclick = () => followAudioFile.click();
    audioFollowMode.onchange = () => setAudioMode(audioFollowMode.checked ? 'follow' : 'off');
    audioTempoMode.onchange = () => setAudioMode(audioTempoMode.checked ? 'tempo' : 'off');
    followAudioFile.onchange = () => {
      const file = followAudioFile.files && followAudioFile.files[0];
      followAudioFile.value = '';
      if (file) this.loadFollowAudioFile(file);
    };
    followAudioClear.onclick = clearFollowAudio;

    followAudioOffset.oninput = () => {
      const v = Math.min(3000, Math.max(-3000, Math.round((parseInt(followAudioOffset.value, 10) || 0) / 10) * 10));
      this.followAudio.offsetMs = v;
      saveSettings();
    };
    followAudioOffset.onchange = () => { followAudioOffset.value = this.followAudio.offsetMs; };

    followAudioLoop.onchange = () => {
      this.followAudio.loop = !!followAudioLoop.checked;
      updateFollowAudioUI();
      saveSettings();
      if (this.isRunning && this.followAudio.buffer) showToast('循环设置将在下次开始生效');
    };
    // 预节拍选择器全在 metronome-prebeat.js，这里只创建模块（绑定在模块内完成）
    createMetronomePrebeat({
      reader: this, PREBEAT_OPTIONS, prebeatPickerMask, prebeatPickerSheet, prebeatPickerList,
      followAudioPrebeat, followAudioPrebeatMode,
      updateFollowAudioUI, saveSettings, showToast
    });

    // ==================== B 批：震动 ====================
    const updateFlashUI = () => {
      flashSwitch.classList.toggle('on', this.flashEnabled);
      flashSwitch.setAttribute('aria-checked', this.flashEnabled ? 'true' : 'false');
    };

    const toggleFlash = () => {
      this.flashEnabled = !this.flashEnabled;
      updateFlashUI();
      saveSettings();
      updateHud();
      if (this.flashEnabled) {
        flashStrip({ style: 'accent' });
        showToast('节拍闪光条已开启');
      } else {
        showToast('节拍闪光条已关闭');
      }
    };
    flashSwitch.onclick = toggleFlash;
    flashSwitch.onkeydown = (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggleFlash(); }
    };

    const updateVibrationUI = () => {
      vibrationSwitch.classList.toggle('on', this.vibrationEnabled);
      vibrationSwitch.setAttribute('aria-checked', this.vibrationEnabled ? 'true' : 'false');
    };

    this.vibrateFor = (beatIdx) => {
      if (!this.vibrationEnabled || typeof navigator.vibrate !== 'function') return;
      const mode = this.accents[beatIdx] || 'beat';
      if (mode === 'mute') return;
      const ms = mode === 'accent' ? 40 : (mode === 'sub' ? 30 : 18);
      try { navigator.vibrate(ms); } catch (err) {}
    };

    const toggleVibration = () => {
      this.vibrationEnabled = !this.vibrationEnabled;
      updateVibrationUI();
      saveSettings();
      if (!this.vibrationEnabled) {
        showToast('震动已关闭');
        return;
      }
      if (typeof navigator.vibrate === 'function') {
        try { navigator.vibrate(30); } catch (err) {}
        showToast('震动已开启');
      } else {
        showToast('当前设备不支持震动');
      }
    };
    vibrationSwitch.onclick = toggleVibration;
    vibrationSwitch.onkeydown = (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggleVibration(); }
    };

    // 旋钮齿轮音开关（默认开；开启时给一声试听，直接走引擎、不受拖动节流限制）
    const updateDialSoundUI = () => {
      dialSoundSwitch.classList.toggle('on', this.dialSoundEnabled);
      dialSoundSwitch.setAttribute('aria-checked', this.dialSoundEnabled ? 'true' : 'false');
    };
    const toggleDialSound = () => {
      this.dialSoundEnabled = !this.dialSoundEnabled;
      updateDialSoundUI();
      saveSettings();
      if (this.dialSoundEnabled) {
        audioEngine.dialTick();
        showToast('旋钮音效已开启');
      } else {
        showToast('旋钮音效已关闭');
      }
    };
    dialSoundSwitch.onclick = toggleDialSound;
    dialSoundSwitch.onkeydown = (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggleDialSound(); }
    };

    // 整行可点：点标题/描述也能切换，开关本体不重复触发
    settingsContent.querySelectorAll('.switch-row').forEach((row) => {
      row.addEventListener('click', (e) => {
        const sw = row.querySelector('.switch');
        if (!sw || e.target === sw || sw.contains(e.target)) return;
        sw.click();
      });
    });

    updateFollowAudioUI();
    updateVibrationUI();
    updateFlashUI();
    updateDialSoundUI();


    // 旋钮齿轮音：仅用户手势且整数 BPM 实际变化时响；30ms 节流，高速拖动跳过的步不排队。
    // 键盘逐键实时输入走 silentDial（不响），提交（change）时再按 _dialLastTickedBpm 补一声。
    this.requestDialTick = (bpm) => {
      if (!this.dialSoundEnabled) return;
      const now = performance.now();
      if (now - (this._dialLastTickAt || 0) < DIAL_THROTTLE_MS) return;
      this._dialLastTickAt = now;
      this._dialLastTickedBpm = (bpm == null ? this.bpm : bpm);
      audioEngine.dialTick();
    };

    this.setBpm = (v, isSync, opts = {}) => {
      v = Math.round(v);
      if (!isFinite(v)) return;
      v = Math.min(MAX_BPM, Math.max(MIN_BPM, v));
      if (v === this.bpm) return;
      
      this.bpm = v;
      bpmInput.value = this.bpm;
      infoBpm.textContent = this.bpm;
      updateDurations();
      drawKnob();
      saveSettings();

      // 正在响就同步变速（引擎会把还没排进 Web Audio 的下一个拍点提前）
      if (this.metronomeHandle) this.metronomeHandle.setBpm(this.bpm);

      // 如果不是同步过来的（是用户手动改的），就向全局发广播
      if (!isSync) {
        window.dispatchEvent(new CustomEvent('bpm-changed', { detail: { bpm: this.bpm } }));
        // 外部同步 / 变速 ramp / 音频分析走 isSync=true 不响；键盘实时输入 silentDial 不响
        if (!opts.silentDial) this.requestDialTick(v);
      }
    };

    this.start = () => {
      this.isRunning = true;
      this.queue = [];
      this.slotQueue = [];
      // 变速练习从设定的起始 BPM 开跑（不要把上一轮爬到的 BPM 当成起点）
      if (this.ramp.enabled) {
        this.setBpm(this.ramp.start, true);
        this.rampBars = -1;
        this.rampHolding = false;
        this.rampHoldBars = 0;
      }
      this.session = { startedAt: Date.now(), startBpm: this.bpm, recorded: false };
      this.metronomeHandle = audioEngine.startMetronome({
        bpm: this.bpm,
        // 细分是「每拍切成几个 slot」，拍号是「每小节几拍」，二者在引擎里按 slot 推进
        slots: this.currentSlots,
        accents: this.accents,
        timbre: this.currentTimbre,
        swing: swingAmount(),
        onBeat: (ev) => {
          this.queue.push(ev);
          this.vibrateFor(ev.beat);
          if (ev.beat === 0) rampAdvance();
        },
        onSlot: (ev) => {
          // 色块最多做到八分音符：四分/八分逐 slot 闪，其他细分回退为每拍一次
          const flashSlots = this.currentSubId === 'e' ? 2 : 1;
          if (ev.slot < flashSlots) this.slotQueue.push(ev);
        },
        // 只有被迷你节拍器抢占时才会走到这里；用户自己点停会先把 isRunning 置 false
        onStop: () => {
          this.stopFollowAudio();
          if (!this.isRunning) return;
          this.isRunning = false;
          this.session = null;
          wakeLock.release('metronome');
          stopCountdown();
          cancelAnimationFrame(this.rafId);
          this.queue = [];
          this.slotQueue = [];
          resetPlayUI();
          updateHud();
        }
      });
      this.rafId = requestAnimationFrame(this.drawLoop);
      startCountdown();
      wakeLock.acquire('metronome');
      playLabel.textContent = '停止';
      playBtn.classList.add('running');

      // 音频跟练：仅 follow 模式与节拍器首拍同一个 startTime 起跑；测速/未启用不播
      if (this.audioMode === 'follow' && this.metronomeHandle) {
        this.startFollowAudio(this.metronomeHandle.startTime);
      }
    };

    this.stop = () => {
      this.isRunning = false;
      this.session = null;
      this.stopFollowAudio();
      wakeLock.release('metronome');
      if (this.metronomeHandle) {
        const handle = this.metronomeHandle;
        this.metronomeHandle = null;
        handle.stop('user');
      }
      stopCountdown();
      cancelAnimationFrame(this.rafId);
      this.queue = [];
      this.slotQueue = [];
      resetPlayUI();
      updateHud();
    };

    const applyTimeSignature = (num, den) => {
      this.meterSuggestion = null;
      this.tsInputDirty = false;
      const nextNum = Math.min(32, Math.max(1, Math.round(Number(num) || this.timeSigNum)));
      const nextDen = Math.min(64, Math.max(1, Math.round(Number(den) || this.timeSigDen)));
      if (nextNum === this.timeSigNum && nextDen === this.timeSigDen) {
        renderSettings();
        return;
      }

      const numChanged = nextNum !== this.timeSigNum;
      this.timeSigNum = nextNum;
      this.timeSigDen = nextDen;
      if (numChanged) {
        this.accents = new Array(nextNum).fill('beat');
        this.accents[0] = 'accent';
      } else {
        this.accents = this.accents.slice(0, nextNum);
        while (this.accents.length < nextNum) this.accents.push('beat');
        if (!this.accents.includes('accent')) this.accents[0] = 'accent';
      }

      updateUI();
      renderSettings();
      broadcastSettings();
      if (this.isRunning) { this.stop(); this.start(); }
    };

    const applyPattern = (pat) => {
      if (!pat) return;
      this.meterSuggestion = null;
      this.tsInputDirty = false;
      const nextNum = Math.min(32, Math.max(1, Math.round(Number(pat.tsNum) || 4)));
      const nextDen = Math.min(64, Math.max(1, Math.round(Number(pat.tsDen) || 4)));
      const sub = SUBDIVISIONS.find(s => s.id === pat.subId) || SUBDIVISIONS[0];

      this.timeSigNum = nextNum;
      this.timeSigDen = nextDen;
      this.accents = normalizeAccents(pat.accents, nextNum);
      this.currentSubId = sub.id;

      updateUI();
      renderSettings();
      broadcastSettings();
      if (this.isRunning) { this.stop(); this.start(); }
      showToast(`已应用「${pat.name}」`);
    };

    const renderPatterns = () => {
      patternList.innerHTML = '';
      this.patterns.forEach((pat) => {
        const chip = document.createElement('div');
        chip.className = 'pattern-chip';

        const main = document.createElement('div');
        main.className = 'p-main';
        const name = document.createElement('span');
        name.className = 'p-name';
        name.textContent = pat.name;
        const sub = SUBDIVISIONS.find(s => s.id === pat.subId) || SUBDIVISIONS[0];
        const meta = document.createElement('span');
        meta.className = 'p-meta';
        meta.textContent = `${pat.tsNum}/${pat.tsDen} · ${sub.short}`;
        main.appendChild(name);
        main.appendChild(meta);
        main.onclick = () => applyPattern(pat);

        const del = document.createElement('button');
        del.className = 'p-del';
        del.type = 'button';
        del.title = '删除节奏型';
        del.textContent = '×';
        del.onclick = async (e) => {
          e.stopPropagation();
          const ok = await showConfirm({
            title: '删除节奏型',
            message: '这个自定义节奏型会从本机删除。',
            details: [{ label: '节奏型', value: pat.name }],
            confirmText: '删除',
            danger: true
          });
          if (!ok) return;
          this.patterns = this.patterns.filter(p => p.id !== pat.id);
          saveSettings();
          renderPatterns();
          showToast('已删除节奏型');
        };

        chip.appendChild(main);
        chip.appendChild(del);
        patternList.appendChild(chip);
      });
    };

    const saveCurrentPattern = () => {
      const name = patternName.value.trim().slice(0, 16);
      if (!name) {
        patternName.focus();
        showToast('先填写节奏型名称');
        return;
      }
      const data = {
        tsNum: this.timeSigNum,
        tsDen: this.timeSigDen,
        accents: this.accents.slice(),
        subId: this.currentSubId
      };
      const existing = this.patterns.find(p => p.name === name);
      if (existing) {
        Object.assign(existing, data);
      } else {
        this.patterns.push({
          id: 'pat_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
          name,
          ...data
        });
      }
      patternName.value = '';
      saveSettings();
      renderPatterns();
      showToast(existing ? '已更新节奏型' : '已保存节奏型');
    };
    patternSave.onclick = saveCurrentPattern;
    patternName.onkeydown = (e) => {
      if (e.key === 'Enter') { e.preventDefault(); saveCurrentPattern(); }
    };

    const updateTimerPresetUI = () => {
      const editable = this.timer.enabled;
      timerPresets.classList.toggle('is-disabled', !editable);
      timerMin.disabled = !editable;
      if (timerCustom) timerCustom.classList.toggle('is-disabled', !editable);
      timerPresets.querySelectorAll('.timer-chip').forEach(b => {
        const selected = Number(b.dataset.min) === this.timer.minutes;
        b.disabled = !editable;
        b.classList.toggle('on', selected);
        b.classList.toggle('armed', selected && this.timer.enabled);
      });
    };

    const setTimerMinutes = (minutes, { syncInput = true, restart = false } = {}) => {
      const next = Math.min(180, Math.max(1, parseInt(minutes, 10) || 15));
      const changed = next !== this.timer.minutes;
      const wasEnabled = this.timer.enabled;
      this.timer.minutes = next;
      // 只改分钟，不碰 timerOn：是否启用只由复选框决定，避免点预设就误开倒计时
      if (syncInput) timerMin.value = this.timer.minutes;
      updateTimerPresetUI();
      saveSettings();
      if (this.isRunning && this.timer.enabled && (restart || changed || !wasEnabled)) startCountdown();
      else updateHud();
    };

    const commitTimerMinutes = () => {
      const value = parseInt(timerMin.value, 10);
      if (!Number.isFinite(value)) {
        timerMin.value = this.timer.minutes;
        updateTimerPresetUI();
        return;
      }
      setTimerMinutes(value, { restart: false });
    };

    const renderTimerPresets = () => {
      timerPresets.innerHTML = '';
      TIMER_PRESETS.forEach(min => {
        const b = document.createElement('button');
        b.className = 'timer-chip';
        b.dataset.min = String(min);
        b.textContent = String(min);
        b.title = `${min} 分钟`;
        b.setAttribute('aria-label', `倒计时 ${min} 分钟`);
        b.onclick = () => setTimerMinutes(min, { restart: true });
        timerPresets.appendChild(b);
      });
      updateTimerPresetUI();
    };

    const renderSettings = () => {
      tsGrid.innerHTML = '';
      TIME_SIGS.forEach(ts => {
        const b = document.createElement('button');
        b.className = 'ts-btn' + (ts.num === this.timeSigNum && ts.den === this.timeSigDen ? ' on' : '');
        b.textContent = `${ts.num}/${ts.den}`;
        b.onclick = () => applyTimeSignature(ts.num, ts.den);
        tsGrid.appendChild(b);
      });

      subGrid.innerHTML = '';
      SUBDIVISIONS.forEach(s => {
        const b = document.createElement('button');
        b.className = 'sub-btn' + (s.id === this.currentSubId ? ' on' : '');
        b.title = s.full;
        b.setAttribute('aria-label', `${s.short}（${s.full}）`);
        const name = document.createElement('span');
        name.className = 'sub-name';
        name.textContent = s.short;
        const desc = document.createElement('span');
        desc.className = 'sub-desc';
        desc.textContent = s.desc;
        b.appendChild(name);
        b.appendChild(desc);
        b.onclick = () => {
          this.currentSubId = s.id;
          updateUI(); renderSettings();
          if (this.isRunning) { this.stop(); this.start(); }
        };
        subGrid.appendChild(b);
      });

      timbreGrid.innerHTML = '';
      TIMBRES.forEach(t => {
        const b = document.createElement('button');
        b.className = 'timbre-btn' + (t.id === this.currentTimbre ? ' on' : '');
        b.textContent = t.label;
        b.onclick = () => {
          this.currentTimbre = t.id;
          updateUI(); renderSettings();
          broadcastSettings();
          // 音色在启动时快照给引擎，响着换音色要重启一次调度（不会重复发声，引擎内是同一路）
          if (this.isRunning) { this.stop(); this.start(); }
        };
        timbreGrid.appendChild(b);
      });

      // 逐拍重音：点一下在 重音→次重音→普通→静音 之间循环
      const ACCENT_ORDER = ['accent', 'sub', 'beat', 'mute'];
      const ACCENT_LABEL = { accent: '重', sub: '次', beat: '常', mute: '静' };
      accentGrid.innerHTML = '';
      for (let i = 0; i < this.timeSigNum; i++) {
        const type = this.accents[i] || 'beat';
        const b = document.createElement('button');
        b.className = 'accent-btn t-' + type;
        b.textContent = `${i + 1}·${ACCENT_LABEL[type]}`;
        b.onclick = () => {
          const idx = ACCENT_ORDER.indexOf(this.accents[i] || 'beat');
          this.accents[i] = ACCENT_ORDER[(idx + 1) % ACCENT_ORDER.length];
          buildDots();
          if (this.metronomeHandle) this.metronomeHandle.setAccents(this.accents);
          broadcastSettings();
          saveSettings();
          renderSettings();
        };
        accentGrid.appendChild(b);
      }

      // 把 C4 控件回填成当前状态（打开设置面板时总是显示真实值）
      if (this.meterSuggestion && !this.tsInputDirty) {
        tsNumInput.value = this.meterSuggestion.num;
        tsDenInput.value = this.meterSuggestion.den;
      } else {
        tsNumInput.value = this.timeSigNum;
        tsDenInput.value = this.timeSigDen;
      }
      paintSwingUI();
      rampOn.checked = this.ramp.enabled;
      rampStart.value = this.ramp.start;
      rampTarget.value = this.ramp.target;
      rampStep.value = this.ramp.step;
      rampEvery.value = this.ramp.every;
      timerOn.checked = this.timer.enabled;
      timerMin.value = this.timer.minutes;
      renderTimerPresets();

      renderPatterns();
      updateFollowAudioUI();
      updateVibrationUI();
      updateFlashUI();
    };

    const applyCustomTimeSignature = () => {
      applyTimeSignature(tsNumInput.value, tsDenInput.value);
      // 回填被 clamp 后的真实值
      tsNumInput.value = this.timeSigNum;
      tsDenInput.value = this.timeSigDen;
      updateMeterUI();
    };
    tsApply.onclick = applyCustomTimeSignature;
    [tsNumInput, tsDenInput].forEach(el => {
      el.addEventListener('input', () => { this.tsInputDirty = true; });
      el.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') { e.preventDefault(); applyCustomTimeSignature(); }
      });
    });

    // T1：接收阅读器 mini 快速拍号（source=mini）反向同步主节拍器；外部路径只更新状态 / UI / 引擎，不回广播，避免事件循环
    this.handleExternalMetronomeSettings = (e) => {
      const d = e && e.detail;
      if (!d || d.source !== 'mini') return;
      this.meterSuggestion = null;
      this.tsInputDirty = false;
      if (Number.isFinite(d.tsNum)) this.timeSigNum = Math.min(32, Math.max(1, Math.round(d.tsNum)));
      if (Number.isFinite(d.tsDen)) this.timeSigDen = Math.min(64, Math.max(1, Math.round(d.tsDen)));
      if (Array.isArray(d.accents)) this.accents = d.accents.slice(0, this.timeSigNum);
      while (this.accents.length < this.timeSigNum) this.accents.push('beat');
      if (!this.accents.includes('accent')) this.accents[0] = 'accent';
      if (infoTs) infoTs.textContent = this.timeSigNum + '/' + this.timeSigDen;
      if (tsNumInput) tsNumInput.value = this.timeSigNum;
      if (tsDenInput) tsDenInput.value = this.timeSigDen;
      buildDots();
      renderSettings();
      // 主节拍器正在播放时热更新重音（拍号分母不参与发声调度，无需重启）
      if (this.metronomeHandle) this.metronomeHandle.setAccents(this.accents);
    };

    // Swing：勾选后才生效；拖动滑杆即时改变（二连音后半拍位置 0.5 → 0.75）
    swingRange.oninput = () => {
      this.swing = Math.min(100, Math.max(0, parseInt(swingRange.value, 10) || 0));
      swingVal.textContent = this.swing + '%';
      if (this.swingEnabled) {
        if (this.metronomeHandle) this.metronomeHandle.setSwing(this.swing);
        broadcastSettings();
      }
      updateHud();
      saveSettings();
    };

    swingOn.onchange = () => {
      this.swingEnabled = swingOn.checked;
      // 首次勾选且数值还是 0 时给一个可感知的起点
      if (this.swingEnabled && this.swing === 0) this.swing = 25;
      paintSwingUI();
      if (this.metronomeHandle) this.metronomeHandle.setSwing(swingAmount());
      updateHud();
      saveSettings();
      broadcastSettings();
    };

    // 变速练习参数
    const readRampFields = () => {
      const clamp = (v, min, max, dflt) => Math.min(max, Math.max(min, parseInt(v, 10) || dflt));
      this.ramp.start = clamp(rampStart.value, MIN_BPM, MAX_BPM, this.ramp.start);
      this.ramp.target = clamp(rampTarget.value, MIN_BPM, MAX_BPM, this.ramp.target);
      this.ramp.step = clamp(rampStep.value, 1, 30, this.ramp.step);
      this.ramp.every = clamp(rampEvery.value, 1, 32, this.ramp.every);
      saveSettings();
      updateHud();
    };
    [rampStart, rampTarget, rampStep, rampEvery].forEach(el => { el.oninput = readRampFields; });
    rampOn.onchange = () => {
      this.ramp.enabled = rampOn.checked;
      saveSettings();
      if (this.isRunning && this.ramp.enabled) {
        this.rampBars = -1;
        this.rampHolding = false;
        this.rampHoldBars = 0;
        this.setBpm(this.ramp.start, true);
        if (this.session) this.session.startBpm = this.bpm;
      }
      updateHud();
    };

    // 倒计时
    timerMin.onchange = commitTimerMinutes;
    timerMin.onblur = commitTimerMinutes;
    timerMin.onkeydown = (e) => {
      if (e.key !== 'Enter') return;
      e.preventDefault();
      commitTimerMinutes();
      timerMin.blur();
    };
    timerOn.onchange = () => {
      this.timer.enabled = timerOn.checked;
      saveSettings();
      updateTimerPresetUI();
      if (this.isRunning) {
        if (this.timer.enabled) startCountdown();
        else { stopCountdown(); updateHud(); }
      } else {
        updateHud();
      }
    };

    const closeSettings = () => {
      if (this._settingsLayerOff) { this._settingsLayerOff(); this._settingsLayerOff = null; }
      settingsMask.classList.remove('show');
    };
    // 顶部最多到拍点闪动模块上沿，再留 6px；矮屏仍保证面板可用高度
    const fitSettingsPanel = () => {
      if (!settingsMask.classList.contains('show') || !dotsWrap) return;
      const blockTop = dotsWrap.getBoundingClientRect().top;
      if (!blockTop) return;
      const topLimit = Math.max(120, blockTop - 6);
      const height = Math.min(window.innerHeight - 8, Math.max(240, window.innerHeight - topLimit));
      settingsPanel.style.maxHeight = `${Math.round(height)}px`;
    };
    this._fitSettingsPanel = fitSettingsPanel;
    window.addEventListener('resize', fitSettingsPanel);
    btnSettings.onclick = () => {
      renderSettings();
      settingsMask.classList.add('show');
      fitSettingsPanel();
      if (settingsContent) settingsContent.scrollTop = 0;
      if (!this._settingsLayerOff) {
        this._settingsLayerOff = registerLayer({
          id: 'metronome-settings',
          close: closeSettings
        });
      }
    };
    btnDoneSettings.onclick = closeSettings;
    bindBackdrop(settingsMask, closeSettings);
    this._settingsSwipeOff = bindSheetSwipe({
      sheet: settingsPanel,
      scrollEl: settingsContent,
      grabEls: [settingsGrabber, settingsHead],
      onClose: closeSettings
    });

    playBtn.onclick = () => this.isRunning ? this.stop() : this.start();
    
    bpmInput.addEventListener('input', () => {
      const v = parseInt(bpmInput.value.replace(/[^\d]/g, ''), 10);
      // 逐键实时更新表盘，但不响齿轮音（提交时才补一声）
      if (isFinite(v)) this.setBpm(v, false, { silentDial: true });
    });
    // 键盘提交（Enter / 失焦）：若相对上次齿轮音的 BPM 确实变了，补一声
    bpmInput.addEventListener('change', () => {
      const v = parseInt(bpmInput.value.replace(/[^\d]/g, ''), 10);
      if (isFinite(v)) this.setBpm(v, false, { silentDial: true });
      if (this.dialSoundEnabled && this.bpm !== this._dialLastTickedBpm) {
        this.requestDialTick(this.bpm);
      }
    });
    bpmInput.addEventListener('blur', () => bpmInput.value = this.bpm);

    // Android 返回键只收键盘、不派发 blur：用可视视口高度变化补一次失焦，
    // 避免原生文本手柄停在 BPM 标签上；点按输入框以外也主动失焦。
    let bpmHadKeyboard = false;
    const releaseBpmFocusOnKeyboardClose = () => {
      const vv = window.visualViewport;
      if (!vv) return;
      const keyboardOpen = vv.height < window.innerHeight - 80;
      if (document.activeElement !== bpmInput) {
        bpmHadKeyboard = false;
        return;
      }
      if (keyboardOpen) {
        bpmHadKeyboard = true;
      } else if (bpmHadKeyboard) {
        bpmHadKeyboard = false;
        bpmInput.blur();
      }
    };
    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', releaseBpmFocusOnKeyboardClose);
    }
    this.shadowRoot.addEventListener('pointerdown', (e) => {
      if (document.activeElement === bpmInput && e.target !== bpmInput) {
        bpmInput.blur();
      }
    }, true);

    // BPM +/−：点一下走 1 格；按住 350ms 后连续步进，松手立即停
    const bindHoldStep = (btn, delta) => {
      let holdTimer = null, repeatTimer = null;
      let didRepeat = false, active = false, pointerId = null;

      const clearTimers = () => {
        if (holdTimer) { clearTimeout(holdTimer); holdTimer = null; }
        if (repeatTimer) { clearInterval(repeatTimer); repeatTimer = null; }
      };
      const step = () => this.setBpm(this.bpm + delta, false);
      const finish = (applyStep) => {
        if (!active) return;
        active = false;
        clearTimers();
        if (applyStep && !didRepeat) step();
        if (pointerId != null) {
          try { btn.releasePointerCapture(pointerId); } catch (err) {}
          pointerId = null;
        }
      };

      btn.addEventListener('pointerdown', (e) => {
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        if (active) return;
        e.preventDefault();
        active = true;
        didRepeat = false;
        pointerId = e.pointerId;
        try { btn.setPointerCapture(e.pointerId); } catch (err) {}
        holdTimer = setTimeout(() => {
          if (!active) return;
          didRepeat = true;
          step();
          repeatTimer = setInterval(step, 70);
        }, 350);
      });

      btn.addEventListener('pointerup', () => finish(true));
      btn.addEventListener('pointercancel', () => finish(false));
      btn.addEventListener('lostpointercapture', () => finish(false));

      // 键盘 Enter / Space 触发 click(detail=0) 时保留单击能力；
      // 指针点击已经由 pointerup 处理，避免一次点击加两格
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        if (e.detail === 0) step();
      });
    };

    bindHoldStep(knobMinus, -1);
    bindHoldStep(knobPlus, 1);

    let isDragging = false;
    const pointerToBpm = (e) => {
      const rect = knobCanvas.getBoundingClientRect();
      const x = e.clientX - rect.left - knob.cx;
      const y = e.clientY - rect.top - knob.cy;
      let deg = Math.atan2(y, x) * 180 / Math.PI;
      if (deg < 0) deg += 360;
      if (deg < 45) deg += 360;
      if (deg < 135) deg = (deg < 90) ? 405 : 135;
      return angleBpm(deg - 135);
    };

    knobWrap.addEventListener('pointerdown', (e) => {
      if (e.target.closest('.knob-center')) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      
      const rect = knobCanvas.getBoundingClientRect();
      const x = e.clientX - rect.left - knob.cx;
      const y = e.clientY - rect.top - knob.cy;
      const dist = Math.sqrt(x * x + y * y);
      const lineW = Math.max(10, knob.r * 0.13);
      
      if (dist < knob.r - lineW * 2.2 || dist > knob.r + lineW * 1.6) return;

      e.preventDefault();
      isDragging = true;
      try { knobWrap.setPointerCapture(e.pointerId); } catch (err) {}
      knobCanvas.style.cursor = 'grabbing';
      
      this.setBpm(pointerToBpm(e), false); // 来自拖拽
    });

    knobWrap.addEventListener('pointermove', (e) => {
      if (!isDragging) return;
      e.preventDefault();
      this.setBpm(pointerToBpm(e), false);
    });

    const onPointerUp = (e) => {
      if (!isDragging) return;
      isDragging = false;
      knobCanvas.style.cursor = '';
      try { knobWrap.releasePointerCapture(e.pointerId); } catch (err) {}
    };

    knobWrap.addEventListener('pointerup', onPointerUp);
    knobWrap.addEventListener('pointercancel', onPointerUp);

    let tapTimes = [];
    let tapResetTimer = null;
    tapBtn.onclick = () => {
      const now = performance.now();
      if (tapTimes.length && now - tapTimes[tapTimes.length - 1] > 2000) tapTimes = [];
      tapTimes.push(now);
      if (tapTimes.length > 8) tapTimes.shift();

      tapBtn.classList.add('pulse');
      setTimeout(() => tapBtn.classList.remove('pulse'), 100);

      if (tapTimes.length >= 2) {
        let sum = 0;
        for (let i = 1; i < tapTimes.length; i++) sum += (tapTimes[i] - tapTimes[i-1]);
        this.setBpm(Math.round(60000 / (sum / (tapTimes.length - 1))), false);
        tapHint.textContent = `${tapTimes.length} 次`;
      } else {
        tapHint.textContent = '继续…';
      }

      clearTimeout(tapResetTimer);
      tapResetTimer = setTimeout(() => {
        tapTimes = [];
        tapHint.textContent = '测速';
      }, 2500);
    };

    setTimeout(() => { resizeKnob(); updateUI(); }, 50);
    new ResizeObserver(resizeKnob).observe(knobWrap);
  }
}

customElements.define('guitar-metronome', GuitarMetronome);