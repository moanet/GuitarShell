// ==========================================
// js/components/metronome-markup.js
// 主节拍器 HTML 结构串（R7 Step 3a：从 metronome.js 原样搬出，内容一字未改）
// 串内只有 icon() 一类模板插值，随 import 一并带过来。
// ==========================================

import { icon } from '../services/ui/icons.js';

export const metronomeHTML = `
<div class="main-inner">
  <div class="info-bar">
    <div class="info-cell">
      <div class="info-k">拍速</div>
      <div class="info-v"><span id="infoBpm">120</span><small>BPM</small></div>
    </div>
    <div class="info-cell">
      <div class="info-k">拍号</div>
      <div class="info-v"><span id="infoTs">4/4</span></div>
    </div>
    <div class="info-cell">
      <div class="info-k">细分</div>
      <div class="info-v v-sm"><span id="infoSub">四分</span></div>
    </div>
  </div>

  <div class="beat-block">
    <div class="dots" id="dots"></div>
    <div class="beat-strip" id="beatStrip">
      <div class="strip-track timer" id="stripTimerTrack"><div class="strip-fill" id="stripTimerFill"></div></div>
      <div class="strip-track ramp" id="stripRampTrack"><div class="strip-fill" id="stripRampFill"></div></div>
      <div class="strip-flash" id="stripFlash"></div>
    </div>
  </div>

  <div class="knob-wrap" id="knobWrap">
    <canvas id="knobCanvas"></canvas>
    <div class="knob-center">
      <div class="knob-row">
        <button class="knob-step" id="knobMinus" type="button" aria-label="降低 1 BPM">${icon('minus', 16)}</button>
        <input id="bpmInput" class="knob-num" type="text" inputmode="numeric" maxlength="3" value="120">
        <button class="knob-step" id="knobPlus" type="button" aria-label="升高 1 BPM">${icon('plus', 16)}</button>
      </div>
      <div class="knob-unit">BPM</div>
      <button class="play-in-knob" id="playBtn"><span id="playBtnLabel">开始</span></button>
    </div>
  </div>

  <div class="practice-hud" id="practiceHud"></div>

  <div class="bottom-area">
    <div class="bottom-row">
      <button class="bottom-settings" id="btnSettings">${icon('settings', 15)}<span>设置</span></button>
      <button class="tap-btn" id="tapBtn">
        <span style="font-size: var(--fs-sub);font-weight:700;letter-spacing:1.5px;">TAP</span>
        <span id="tapHint" style="font-size: var(--fs-micro);opacity:.85;">测速</span>
      </button>
    </div>
  </div>
</div>

<div class="settings-mask" id="settingsMask">
  <div class="settings-panel" id="settingsPanel">
    <div class="settings-grabber" id="settingsGrabber" aria-hidden="true"></div>
    <div class="settings-head" id="settingsHead">
      <div class="settings-title-wrap">
        <h3>节拍器设置</h3>
        <div class="settings-sub">修改即时生效</div>
      </div>
    </div>
    <div class="settings-content" id="settingsContent">
    <section class="settings-card">
      <div class="card-head"><span class="card-ico">${icon('metronome', 16)}</span><h4>基础节奏</h4></div>
      <div class="settings-group">
        <div class="settings-label">拍号</div>
        <div class="ts-grid" id="tsGrid"></div>
        <div class="ts-custom">
          <input id="tsNumInput" type="number" inputmode="numeric" min="1" max="32" step="1" value="4" aria-label="拍号分子">
          <span class="ts-sep">/</span>
          <input id="tsDenInput" type="number" inputmode="numeric" min="1" max="64" step="1" value="4" aria-label="拍号分母">
          <button class="ts-apply" id="tsApply">应用</button>
        </div>
      </div>
      <div class="settings-group">
        <div class="settings-label">拍内细分</div>
        <div class="sub-grid" id="subGrid"></div>
      </div>
      <div class="settings-group">
        <div class="settings-label">音色</div>
        <div class="timbre-grid" id="timbreGrid"></div>
      </div>
    </section>

    <section class="settings-card">
      <div class="card-head"><span class="card-ico">${icon('target', 16)}</span><h4>重音与反馈</h4></div>
      <div class="settings-group">
        <div class="settings-label">重音模式<span class="label-hint">点按拍位循环：重 → 次 → 常 → 静</span></div>
        <div class="accent-grid" id="accentGrid"></div>
      </div>
      <div class="settings-group">
        <div class="switch-row">
          <span class="switch-copy"><span class="switch-name">节拍闪光条</span><span class="switch-desc">随拍点同步闪烁</span></span>
          <div class="switch on" id="flashSwitch" role="switch" aria-checked="true" tabindex="0"></div>
        </div>
        <div class="switch-row">
          <span class="switch-copy"><span class="switch-name">震动反馈</span><span class="switch-desc">重音 40ms · 次重音 30ms · 普通 18ms</span></span>
          <div class="switch" id="vibrationSwitch" role="switch" aria-checked="false" tabindex="0"></div>
        </div>
        <div class="switch-row">
          <span class="switch-copy"><span class="switch-name">旋钮音效</span><span class="switch-desc">转动圆盘或点 ± 时的齿轮声</span></span>
          <div class="switch on" id="dialSoundSwitch" role="switch" aria-checked="true" tabindex="0"></div>
        </div>
      </div>
    </section>

    <section class="settings-card">
      <div class="card-head"><span class="card-ico">${icon('trending', 16)}</span><h4>高级练习</h4></div>
      <div class="settings-group">
        <div class="settings-label">Swing 摇摆 <span id="swingVal">0%</span></div>
        <label class="check-row"><input type="checkbox" id="swingOn"> 启用 Swing</label>
        <input type="range" id="swingRange" class="range" min="0" max="100" step="1" value="0" disabled aria-label="Swing 摇摆比例">
        <span class="label-hint" id="swingHint">勾选后生效，数值会保留</span>
      </div>
      <div class="settings-group">
        <label class="check-row"><input type="checkbox" id="rampOn"> 变速练习（到目标后保持 N 小节再停）</label>
        <div class="num-grid">
          <label>起始 BPM<input type="number" id="rampStart" min="30" max="250" step="1"></label>
          <label>目标 BPM<input type="number" id="rampTarget" min="30" max="250" step="1"></label>
          <label>每次±<input type="number" id="rampStep" min="1" max="20" step="1"></label>
          <label>每几小节<input type="number" id="rampEvery" min="1" max="16" step="1"></label>
        </div>
      </div>
      <div class="settings-group">
        <label class="check-row"><input type="checkbox" id="timerOn"> 倒计时自动停</label>
        <div class="timer-presets" id="timerPresets"></div>
        <div class="timer-custom">
          <span>自定义</span>
          <input type="number" id="timerMin" min="1" max="180" step="1">
          <span>分钟</span>
        </div>
      </div>
    </section>

    <section class="settings-card">
      <div class="card-head"><span class="card-ico">${icon('list', 16)}</span><h4>节奏型</h4></div>
      <div class="settings-group">
        <div class="pattern-list" id="patternList"></div>
        <div class="pattern-save-row">
          <input class="pattern-name" id="patternName" type="text" maxlength="16" placeholder="节奏型名称">
          <button class="pattern-save" id="patternSave">保存当前</button>
        </div>
      </div>
    </section>

    <section class="settings-card">
      <div class="card-head"><span class="card-ico">${icon('music', 16)}</span><h4>音频跟练与测速</h4></div>
      <div class="settings-group">
        <input id="followAudioFile" type="file" accept="audio/*" hidden>
        <div class="audio-mode-row">
          <label class="check-row"><input type="checkbox" id="audioFollowMode"> 音频跟练</label>
          <label class="check-row"><input type="checkbox" id="audioTempoMode"> 音频测速</label>
        </div>
        <div class="audio-mode-hint" id="audioModeHint">未启用音频 · 开始仅播放节拍器</div>
        <div class="settings-label">拍号推测</div>
        <div class="follow-info meter-guess" id="meterGuess">拍号推测：未分析</div>
        <div class="follow-row">
          <button class="follow-btn" id="followAudioPick">选择音频</button>
          <button class="follow-btn ghost" id="followAudioClear">清除</button>
        </div>
        <div class="follow-info" id="followAudioInfo">未选择音频</div>
        <div class="follow-grid">
          <label>首拍偏移（ms）<input id="followAudioOffset" type="number" inputmode="numeric" min="-3000" max="3000" step="10" value="0"></label>
          <label>预节拍（小节）
            <button type="button" class="picker-trigger" id="followAudioPrebeat" aria-haspopup="listbox" aria-expanded="false" aria-label="预节拍（小节）">
              <span class="picker-value">无</span>
              <span class="picker-chevron" aria-hidden="true">${icon('chevronDown', 16)}</span>
            </button>
          </label>
        </div>
        <label class="check-row"><input type="checkbox" id="followAudioLoop"> 单曲循环</label>
        <div class="follow-grid" id="followAudioPrebeatModeRow" style="grid-template-columns:1fr">
          <label>预节拍模式
            <button type="button" class="picker-trigger" id="followAudioPrebeatMode" aria-haspopup="listbox" aria-expanded="false" aria-label="预节拍模式">
              <span class="picker-value">仅第一遍</span>
              <span class="picker-chevron" aria-hidden="true">${icon('chevronDown', 16)}</span>
            </button>
          </label>
        </div>
        <div class="follow-hint">跟练：开始播放音频；测速：只分析并调整 BPM，开始不播放音频。分析结果仅供参考，可用 TAP 或手动修正。</div>
      </div>
    </section>
    </div>
    <div class="settings-footer">
      <button class="settings-done" id="btnDoneSettings" type="button">完成</button>
    </div>
  </div>
</div>

<div class="prebeat-picker-mask" id="prebeatPickerMask" hidden aria-hidden="true">
  <div class="prebeat-picker-sheet" id="prebeatPickerSheet">
    <div class="prebeat-picker-list" id="prebeatPickerList" role="listbox" aria-label="预节拍选项"></div>
  </div>
</div>
`;
