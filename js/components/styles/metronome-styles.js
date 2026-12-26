// ==========================================
// js/components/styles/metronome-styles.js
// 主节拍器样式串（R7 Step 3a：从 metronome.js 原样搬出，内容一字未改）
// ==========================================

export const metronomeCSS = `
  /* :host user-select/touch-callout/tap-highlight/字体/color/box-sizing 与表单恢复由 base-sheet 基线提供（D1）；
     主 Tab 保留 var(--bg0) 背景、全屏 flex 布局与 position:relative（供 .settings-mask 定位） */
  :host {
    display: flex;
    flex-direction: column;
    height: 100%;
    width: 100%;
    overflow: hidden;
    /* 2026-12-13 真机反馈：宿主底色与乐谱 / 记录（平 --bg0）、调音器（--bg2→--bg0）统一为 --bg0。
       原 linear-gradient(--bg1 → --grad-end) 的起点 --bg1 是最亮表面色（深 #1E1B18 / 浅 #FCF8F1），
       顶部明显偏浅、与其余 Tab 拉开一档；信息栏 .info-cell 仍为 --surface-deep 填充卡，靠底色差分层。 */
    background: var(--bg0);
    position: relative;
  }

  /* 删除全局 button{outline:none!important} 与 button:focus 双删（D6-3）：焦点环交基线 button:focus-visible；
     .settings-panel 内按钮/输入框的 !important 环由下方类级规则保留 */
  
  .main-inner {
    position: relative;
    display: flex;
    flex-direction: column;
    height: 100%;
    padding: 12px 16px calc(16px + env(safe-area-inset-bottom, 0px));
    overflow: hidden;
  }

  .info-bar { flex:0 0 auto;margin-top:0; display:flex;gap:1px; background:var(--line);border:1px solid var(--line);border-radius: var(--r-card); overflow:hidden; }
  .info-cell { flex:1 1 0;min-width:0;padding:8px 6px; background:var(--surface-deep);text-align:center; }
  .info-k { font-size: var(--fs-aux);color:var(--muted);letter-spacing:1px; margin-bottom:4px; }
  .info-v { font-size: var(--fs-main);font-weight:700;color: var(--heading); font-variant-numeric:tabular-nums; white-space:nowrap;overflow:hidden;text-overflow:ellipsis; line-height: 1.1; }
  .info-v small{font-size: var(--fs-micro);font-weight:500;color:var(--muted);margin-left:2px}
  .info-v.v-sm{font-size: var(--fs-main);padding-top:0;}

  .beat-block { flex:0 0 auto; width:fit-content; max-width:100%; margin:12px auto 4px; display:flex; flex-direction:column; align-items:center; gap:4px; }
  .dots { flex:0 0 auto;display:flex;flex-wrap:wrap;gap:var(--dot-gap,8px); justify-content:center;align-items:center; min-height: 26px;margin:0; }
  .beat-strip {
    position:relative; width:100%; height: var(--strip-height,24px); border-radius: var(--r-pill); overflow:hidden;
    background:transparent; visibility:hidden;
  }
  .beat-strip.has-progress { background:rgba(var(--primary-rgb),.10); }
  .beat-strip.show { visibility:visible; }
  .strip-track { position:absolute; left:0; right:0; height: 100%; display:none; }
  .strip-track.show { display:block; }
  .beat-strip.dual .strip-track { height: calc(50% - 1px); }
  .strip-track.timer { top:0; }
  .strip-track.ramp { bottom:0; }
  .strip-track.timer .strip-fill { background:linear-gradient(90deg,rgba(var(--primary-rgb),.35),var(--primary)); }
  .strip-track.ramp .strip-fill { background:linear-gradient(90deg,rgba(var(--accent-rgb),.35),var(--accent)); }
  .strip-fill { position:absolute; left:0; top:0; bottom:0; width:0%; border-radius: var(--r-pill); transition:width .12s linear; }
  .strip-flash { position:absolute; inset:0; border-radius: var(--r-pill); background:var(--beat-beat-on); opacity:0; pointer-events:none; }
  .strip-flash.flash-accent { background:var(--beat-accent-on); }
  .strip-flash.flash-sub { background:var(--beat-sub-on); }
  .strip-flash.flash-beat { background:var(--beat-beat-on); }
  .strip-flash.flash { animation:beatStripFlash .16s ease-out; }
  @keyframes beatStripFlash { 0% { opacity:.82; } 100% { opacity:0; } }
  .dot { width:var(--dot-size,22px);height: var(--dot-size,22px); border-radius: var(--r-chip);background:var(--surface-sunken);border:1px solid var(--line); transition:background .06s, box-shadow .06s, border-color .06s, transform .1s; }
  .dot.m-accent{background:var(--beat-accent-off);border-color:var(--beat-accent-line)}
  .dot.m-beat{background:var(--beat-beat-off);border-color:var(--beat-beat-line)}
  .dot.m-sub{background:var(--beat-sub-off);border-color:var(--beat-sub-line)}
  /* 静拍（mute）：只保留空心边框、不填充（2026-12-15 真机反馈）；边框用 --beat-mute-line，不叠 opacity 以免过淡 */
  .dot.m-mute{background:transparent;border-color:var(--beat-mute-line);opacity:1}
  /* 静拍播放态（2026-12-15 二次真机反馈，当日再修正）：与其他拍点同一套 on/off——drawLoop 播放到该拍统一切 on、
     到下一拍移除（见 drawLoop 的 classList.toggle）；静拍是空心块，on 时只把边框切到高亮色 --beat-mute-flash，
     即「亮一下」，不做循环/呼吸动画，下一拍恢复静态暗框。 */
  .dot.on.m-mute{border-color:var(--beat-mute-flash)}
  .dot.on.m-accent{background:var(--beat-accent-on);border-color:var(--beat-accent-on);box-shadow:0 0 20px rgba(var(--beat-accent-rgb),var(--beat-accent-glow))}
  .dot.on.m-beat{background:var(--beat-beat-on);border-color:var(--beat-beat-on);box-shadow:0 0 20px rgba(var(--beat-beat-rgb),var(--beat-beat-glow))}
  .dot.on.m-sub{background:var(--beat-sub-on);border-color:var(--beat-sub-on);box-shadow:0 0 20px rgba(var(--beat-sub-rgb),var(--beat-sub-glow))}

  .knob-wrap { flex:1 1 auto;min-height: 200px;margin:4px 0 0; display:flex;align-items:center;justify-content:center; position:relative; touch-action: none; }
  .knob-wrap canvas { display:block;touch-action:none;cursor:grab; }
  .knob-center { position:absolute;inset:0; display:flex;flex-direction:column; align-items:center;justify-content:center; pointer-events:none; gap:2px; }
  .knob-row { display:flex;align-items:center;gap:4px; pointer-events:auto; }
  
  /* base-override: 步进钮视觉 28（触控热区已由 .knob-step::before inset:-8px 补到 44），档位无 28 */
  .knob-step { position:relative; width:28px;height: 28px;border-radius: 50%; border:1px solid var(--line-strong);background:var(--surface-raised);color:var(--muted); font-size: var(--fs-main);cursor:pointer; display:flex;align-items:center;justify-content:center; padding:0; touch-action:none; user-select:none; -webkit-touch-callout:none; box-sizing:border-box; }
  .knob-step::before { content:''; position:absolute; inset:-8px; border-radius: 50%; }
  .knob-step:active{transform:scale(.9);background:rgba(var(--primary-rgb),.18)}
  
  /* base-override: 旋钮中央 BPM 内联数字（type=text 但非表单输入），保留无边框/透明底/34px 大数字；
     选择器提升为 input.knob-num（0,1,1）以压过基线 input[type=text] 控件样式（同特异性、组件 sheet 在后），
     并显式重置基线注入的 min-height/radius/line-height，避免被当成普通输入框（S5 补审 S0 漏审的特殊控件） */
  input.knob-num { width:64px;min-height: 0;padding:0;border:none;border-radius: 0;outline:none;background:transparent; text-align:center; font-size: 34px;font-weight:700;line-height: inherit;color: var(--heading); font-variant-numeric:tabular-nums; caret-color:var(--primary); pointer-events:auto; touch-action: manipulation; box-sizing:border-box; }
  .knob-unit { font-size: var(--fs-micro);letter-spacing:2px;color:var(--muted); margin-top:2px; }
  
  .play-in-knob { margin-top:10px; padding:0 28px; min-width:140px; height: var(--ctl-h-main); border-radius: var(--r-card); border:0; cursor:pointer; display:inline-flex; align-items:center; justify-content:center; font-size: var(--fs-main); font-weight:700; letter-spacing:5px; color:var(--on-primary); background:var(--primary); box-shadow:0 6px 16px rgba(var(--primary-rgb),.18); pointer-events:auto; }
  .play-in-knob #playBtnLabel { margin-right:-5px; }
  .play-in-knob.running { color:var(--on-danger); background:var(--danger); box-shadow:0 6px 16px rgba(var(--danger-rgb),.18); }

  .bottom-area { flex:0 0 auto; display:flex; flex-direction:column; gap:0; padding-top:0; margin-top:12px; margin-bottom:28px; }
  .bottom-row { display:flex; align-items:center; justify-content:space-between; gap:8px; height: var(--ctl-h-sub); padding:0; flex:0 0 auto; }
  .tap-btn, .bottom-settings { width:72px; height: var(--ctl-h-sub); border-radius: var(--r-list); display:flex; flex-direction:column; align-items:center; justify-content:center; cursor:pointer; flex:0 0 auto; }
  .tap-btn { border:1px solid var(--line-warm); background:linear-gradient(180deg,var(--tap-a),var(--tap-b)); color: var(--accent-text); font-size: var(--fs-sub); }
  .tap-btn:active, .tap-btn.pulse { transform:scale(.95); background:rgba(var(--primary-rgb),.28); }
  .bottom-settings { border:1px solid var(--line-warm); background:var(--surface-raised); color:var(--accent-text); font-family:inherit; padding:0; font-size: var(--fs-sub); font-weight:700; letter-spacing:.6px; gap:4px; flex-direction:row; }
  .bottom-settings span { white-space:nowrap; }
  .bottom-settings:active { transform:scale(.95); background:rgba(var(--primary-rgb),.10); }

  .settings-mask {
    position: absolute; inset: 0; /* D4-2 异名遮罩逐组件对齐基线：var(--mask)+blur2（原 shadow-rgb .6 / blur4） */ background: var(--mask); backdrop-filter: blur(2px);
    display: flex; align-items: flex-end; justify-content: center; z-index: 100;
    opacity: 0; pointer-events: none; transition: opacity .2s;
  }
  .settings-mask.show { opacity: 1; pointer-events: auto; }
  .settings-panel {
    background: var(--bg1); border: 1px solid var(--line); border-bottom: none;
    border-radius: var(--r-float) var(--r-float) 0 0;
    width: 90%; max-width: 400px; max-height: 80vh; max-height: 80dvh;
    padding: 0;
    display: flex; flex-direction: column; overflow: hidden; box-sizing: border-box;
    box-shadow: 0 -10px 30px rgba(var(--shadow-rgb),.5);
    transform: translateY(100%); transition: transform .22s ease; will-change: transform;
  }
  .settings-mask.show .settings-panel { transform: translateY(0); }
  .settings-panel.sheet-dragging { transition: none; user-select: none; -webkit-user-select: none; }
  .settings-grabber { flex: 0 0 auto; width: 44px; height: 4px; margin: 8px auto 0; border-radius: var(--r-pill); background: var(--line-strong); opacity: .75; touch-action: none; }
  .settings-head { flex:0 0 auto; display:flex; align-items:center; justify-content:space-between; gap:12px; padding:12px 16px; border-bottom:1px solid var(--line); background:var(--bg1); touch-action: none; }
  .settings-title-wrap { min-width:0; }
  .settings-panel h3 { margin: 0; font-size: var(--fs-main); color: var(--heading); text-align: left; letter-spacing: .5px; }
  .settings-sub { margin-top:3px; font-size: var(--fs-aux); line-height: 1.3; color:var(--muted); }
  .settings-done:focus-visible { outline:2px solid var(--accent) !important; outline-offset:2px !important; }
  .settings-panel button:focus-visible,
  .settings-panel .switch:focus-visible { outline:2px solid var(--accent) !important; outline-offset:2px !important; }
  .settings-content { flex:1 1 auto; min-height: 0; overflow-y:auto; overscroll-behavior:contain; -webkit-overflow-scrolling:touch; padding:16px; display:flex; flex-direction:column; gap:12px; }
  .settings-footer { flex:0 0 auto; padding:12px 16px calc(12px + env(safe-area-inset-bottom, 0px)); border-top:1px solid var(--line); background:var(--bg1); }
  .settings-done {
    width:100%; height: var(--ctl-h-main); border-radius: var(--r-list); border:1px solid var(--line-strong);
    background:var(--surface-raised); color:var(--heading); font-size: var(--fs-sub); font-weight:700;
    cursor:pointer; letter-spacing:.5px;
  }
  .settings-done:active { transform:scale(.98); background:var(--surface-hover); }
  .settings-card {
    display: flex; flex-direction: column; gap: 12px;
    background: var(--card-bg); border: 1px solid var(--line); border-radius: var(--r-card);
    padding: 12px;
  }
  .card-head { display: flex; align-items: center; gap: 8px; min-width: 0; }
  .card-ico {
    flex: 0 0 auto; width: 24px; height: 24px; border-radius: var(--r-chip);
    display: grid; place-items: center;
    background: rgba(var(--primary-rgb), .14); color: var(--accent-text); font-size: 13px;
  }
  .settings-card h4 { margin: 0; font-size: var(--fs-sub); font-weight: 700; color: var(--heading); letter-spacing: .4px; }
  .settings-group { display: flex; flex-direction: column; gap: 8px; }
  .settings-label { font-size: var(--fs-sub); color: var(--muted); }
  .label-hint { display: block; margin-top: 4px; font-size: var(--fs-aux); line-height: 1.4; color: var(--muted); opacity: .9; }
  
  .ts-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; }
  .ts-btn { height: var(--ctl-h-row); padding: 0 4px; border-radius: var(--r-input); border: 1px solid var(--line-strong); background: var(--surface-raised); color: var(--muted); cursor: pointer; font-size: var(--fs-sub); box-sizing: border-box; }
  .ts-btn.on { border-color: var(--primary); color: var(--heading); background: rgba(var(--primary-rgb),.18); }

  .ts-custom { display: flex; align-items: center; gap: 6px; }
  .ts-custom input {
    width: 0; flex: 1 1 0; min-width: 0; height: var(--ctl-h-sub); padding: 10px 12px; border-radius: var(--r-input);
    border: 1px solid var(--line-strong); background: var(--surface-raised); box-sizing: border-box;
    color: var(--heading); font-size: var(--fs-sub); text-align: center; outline: none;
  }
  .ts-custom input:focus { border-color: var(--primary); }
  .ts-custom .ts-sep { flex: 0 0 auto; color: var(--muted); font-size: var(--fs-sub); }
  .ts-custom .ts-apply {
    flex: 0 0 auto; height: var(--ctl-h-sub); padding: 0 12px; border-radius: var(--r-input); border: 1px solid var(--primary);
    background: rgba(var(--primary-rgb),.18); color: var(--heading); font-size: var(--fs-sub); cursor: pointer; box-sizing: border-box;
  }

  .sub-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; }
  .sub-btn {
    display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 1px;
    min-height: var(--ctl-h-sub); padding: 4px 2px; border-radius: var(--r-input); border: 1px solid var(--line-strong);
    background: var(--surface-raised); color: var(--muted); cursor: pointer; font-size: var(--fs-aux); box-sizing: border-box;
  }
  .sub-btn .sub-name { line-height: 1.25; }
  .sub-btn .sub-desc { font-size: var(--fs-micro); line-height: 1.25; opacity: 1; white-space: nowrap; }
  .sub-btn.on { border-color: var(--primary); color: var(--heading); background: rgba(var(--primary-rgb),.18); }
  .sub-btn.on .sub-desc { color: var(--accent-text); opacity: .9; }

  .timbre-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; }
  .timbre-btn { height: var(--ctl-h-row); padding: 0 4px; border-radius: var(--r-input); border: 1px solid var(--line-strong); background: var(--surface-raised); color: var(--muted); cursor: pointer; font-size: var(--fs-sub); box-sizing: border-box; }
  .timbre-btn.on { border-color: var(--primary); color: var(--heading); background: rgba(var(--primary-rgb),.18); }

  /* B 批：节奏型 / 音频跟练 / 震动 */
  .pattern-list { display: flex; flex-wrap: wrap; gap: 6px; max-height: 142px; overflow-y: auto; overscroll-behavior: contain; }
  .pattern-chip {
    display: flex; align-items: center; gap: 6px; max-width: 100%; min-height: var(--ctl-h-sub);
    padding: 8px; border-radius: var(--r-input); border: 1px solid var(--line-strong);
    background: var(--surface-raised); color: var(--heading); font-size: var(--fs-sub); box-sizing: border-box;
  }
  .pattern-chip .p-main { display: flex; flex-direction: column; gap: 1px; min-width: 0; cursor: pointer; }
  .pattern-chip .p-name { max-width: 128px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .pattern-chip .p-meta { font-size: var(--fs-micro); color: var(--muted); }
  .pattern-chip .p-del {
    position: relative; flex: 0 0 auto; width: 20px; height: 20px; border-radius: 50%; border: none;
    background: transparent; color: var(--muted); font-size: var(--fs-sub); line-height: 1; cursor: pointer;
  }
  .pattern-chip .p-del::before { content:''; position:absolute; inset:-12px; border-radius: 50%; }
  .pattern-chip .p-del:hover { color: var(--danger); background: rgba(var(--shadow-rgb),.12); }
  .pattern-save-row { display: flex; gap: 6px; }
  /* base-override: 节奏型名称输入（私有类，保留 var(--heading) 文字色与 flex 布局；提升为 input.pattern-name
     以平级压过基线 input[type=text]，与同面板 .ts-custom input 等「类+元素」选择器口径一致，S5 零回归） */
  input.pattern-name {
    flex: 1 1 0; min-width: 0; height: var(--ctl-h-sub); padding: 10px 12px; border-radius: var(--r-input); border: 1px solid var(--line-strong);
    background: var(--surface-raised); color: var(--heading); font-size: var(--fs-sub); outline: none; box-sizing: border-box;
  }
  .pattern-name:focus { border-color: var(--primary); }
  .pattern-save {
    flex: 0 0 auto; height: var(--ctl-h-sub); padding: 0 12px; border-radius: var(--r-list); border: 1px solid var(--primary);
    background: rgba(var(--primary-rgb),.18); color: var(--heading); font-size: var(--fs-sub); cursor: pointer; box-sizing: border-box;
  }
  .follow-row { display: flex; gap: 6px; }
  .follow-btn {
    flex: 1 1 0; height: var(--ctl-h-sub); padding: 0 12px; border-radius: var(--r-list); border: 1px solid var(--line-strong);
    background: var(--surface-raised); color: var(--heading); font-size: var(--fs-sub); cursor: pointer; box-sizing: border-box;
  }
  /* 边框色交给 .follow-btn 基类与文件末尾的任务3深色覆盖统一管理，ghost 只改文字色，避免深色下它单独留边 */
  .follow-btn.ghost { color: var(--muted); }
  .follow-info {
    min-height: 30px; padding: 6px 8px; border-radius: var(--r-chip); background: var(--surface-deep);
    border: 1px solid var(--line); color: var(--muted); font-size: var(--fs-aux); line-height: 1.4;
    overflow: hidden; text-overflow: ellipsis;
  }
  .follow-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
  .follow-grid label { display: flex; flex-direction: column; gap: 4px; font-size: var(--fs-aux); color: var(--muted); }
  .follow-grid input, .follow-grid .picker-trigger {
    width: 100%; height: var(--ctl-h-sub); padding: 10px 12px; border-radius: var(--r-input); border: 1px solid var(--line-strong);
    background: var(--surface-raised); color: var(--heading); font-size: var(--fs-sub); outline: none; box-sizing: border-box;
  }
  .follow-grid input:focus, .follow-grid .picker-trigger:focus { border-color: var(--primary); }
  /* 自定义选择器触发器：左值 + 右 chevron，外观对齐原 select；键盘焦点环走基线 button:focus-visible（D2-1 不叠输入框外环） */
  .picker-trigger { display: flex; align-items: center; justify-content: space-between; gap: 8px; text-align: left; cursor: pointer; -webkit-tap-highlight-color: transparent; }
  .picker-trigger .picker-value { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .picker-trigger .picker-chevron { flex: 0 0 auto; display: inline-flex; color: var(--muted); transition: transform .18s ease; }
  .picker-trigger[aria-expanded="true"] { border-color: var(--primary); }
  .picker-trigger[aria-expanded="true"] .picker-chevron { transform: rotate(180deg); }
  .follow-hint { font-size: var(--fs-aux); color: var(--muted); line-height: 1.4; }
  /* 预节拍选择器：锚定 trigger 的轻量下拉菜单，替代原生 select（透明捕获层不压暗、无标题/X、单列；真机反馈由底部 sheet 改此形态） */
  .prebeat-picker-mask {
    position: absolute; inset: 0; z-index: 200;
    background: transparent; pointer-events: none;
  }
  .prebeat-picker-mask[hidden] { display: none; }
  .prebeat-picker-mask.show { pointer-events: auto; }
  .prebeat-picker-sheet {
    position: absolute; z-index: 1; box-sizing: border-box;
    max-width: calc(100% - 16px); max-height: 240px;
    overflow-y: auto; -webkit-overflow-scrolling: touch;
    padding: 4px; border-radius: var(--r-icon); border: 1px solid var(--line-strong);
    background: var(--surface-raised);
    box-shadow: 0 10px 30px rgba(var(--shadow-rgb), .30), 0 2px 8px rgba(var(--shadow-rgb), .16);
    display: flex; flex-direction: column; gap: 2px; outline: none;
    opacity: 0; transform: translateY(-4px) scale(.98); transform-origin: top center;
    transition: opacity .16s ease, transform .16s ease;
  }
  .prebeat-picker-mask.show .prebeat-picker-sheet { opacity: 1; transform: translateY(0) scale(1); }
  /* 下拉无标题 / 关闭按钮：点选项、点外部透明层、Esc 或 Android 返回键关闭 */
  .prebeat-picker-list { display: flex; flex-direction: column; gap: 2px; }
  .prebeat-option {
    display: flex; align-items: center; justify-content: space-between; gap: 8px;
    width: 100%; min-height: var(--ctl-h-sub); padding: 0 10px 0 12px; box-sizing: border-box;
    border-radius: var(--r-chip); border: 1px solid transparent;
    background: transparent; color: var(--txt); font-family: inherit; font-size: var(--fs-sub); font-weight: 500;
    text-align: left; cursor: pointer;
  }
  .prebeat-option:active { background: var(--surface-hover); }
  @media (hover: hover) { .prebeat-option:hover { background: var(--surface-hover); } }
  .prebeat-option:focus-visible { outline: none; background: var(--surface-hover); }
  .prebeat-option.active { background: rgba(var(--primary-rgb), .14); color: var(--accent-text); font-weight: 600; }
  .prebeat-option-label { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .prebeat-option-check { flex: 0 0 auto; display: inline-flex; color: var(--accent); }
  .prebeat-option-check.is-placeholder { visibility: hidden; }
  .meter-guess { color: var(--heading); }
  .switch-row { display: flex; align-items: center; justify-content: space-between; gap: 10px; min-height: var(--ctl-h-sub); font-size: var(--fs-sub); color: var(--muted); padding: 4px 0; box-sizing: border-box; cursor: pointer; }
  .switch-row + .switch-row { border-top: 1px solid var(--line); margin-top: 0; }
  .switch-copy { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
  .switch-name { font-size: var(--fs-sub); color: var(--txt-soft); }
  .switch-desc { font-size: var(--fs-aux); line-height: 1.35; color: var(--muted); }
  /* base-override: 开关按 §6 已验收例外保留 44×26 观感（档位无 26），圆角引 --r-pill */
  .switch {
    position: relative; flex: 0 0 auto; width: 44px; height: 26px; border-radius: var(--r-pill);
    border: 1px solid var(--line-strong); background: var(--surface-raised); cursor: pointer;
    box-sizing: border-box; transition: background .15s, border-color .15s;
  }
  /* base-override: 开关滑块 20 随 44×26 例外，与 .switch 同档 */
  .switch::after {
    content: ''; position: absolute; left: 3px; top: 2px; width: 20px; height: 20px; border-radius: 50%;
    background: var(--muted); transition: left .15s, background .15s;
  }
  .switch.on { border-color: var(--primary); background: rgba(var(--primary-rgb),.24); }
  .switch.on::after { left: 21px; background: var(--primary); }

  /* 定时快捷档：一行 6 个，下面保留自定义输入 */
  .timer-presets { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 4px; }
  .timer-chip {
    min-width: 0; height: var(--ctl-h-row); padding: 0 2px; border-radius: var(--r-input); border: 1px solid var(--line-strong);
    background: var(--surface-raised); color: var(--muted); cursor: pointer;
    font-size: var(--fs-sub); line-height: 1.2; font-variant-numeric: tabular-nums; box-sizing: border-box;
  }
  .timer-chip.on { border-color: var(--primary); color: var(--heading); background: rgba(var(--primary-rgb),.18); }
  .timer-chip.on:not(.armed) { opacity: .55; }
  .timer-chip:disabled { opacity: .4; cursor: not-allowed; }
  .timer-custom { display: flex; align-items: center; gap: 6px; font-size: var(--fs-aux); color: var(--muted); }
  .timer-custom.is-disabled { opacity: .5; }
  .timer-custom input {
    width: 64px; height: var(--ctl-h-sub); padding: 10px 12px; border-radius: var(--r-input); border: 1px solid var(--line-strong);
    background: var(--surface-raised); color: var(--heading); font-size: var(--fs-sub); box-sizing: border-box;
    text-align: center; outline: none;
  }
  .timer-custom input:focus { border-color: var(--primary); }

  /* C4 练习工具 */
  .practice-hud {
    /* 永远占住同一块高度：开关 Swing / 变速 / 倒计时时，圆形旋钮不缩放、不位移 */
    display: flex; align-items: center; justify-content: center;
    height: var(--ctl-h-sub); box-sizing: border-box;
    margin-top: 8px; padding: 4px 8px; border-radius: var(--r-chip);
    background: transparent; border: 0;
    color: var(--accent-text); font-size: var(--fs-micro); line-height: 1.35; text-align: center;
    overflow: hidden; opacity: 0; visibility: hidden; pointer-events: none;
    transition: opacity .15s;
  }
  .practice-hud.show { opacity: 1; visibility: visible; }
  .practice-hud.two-line {
    flex-direction: column; align-items: stretch; justify-content: center;
    gap: 1px; text-align: left; padding: 3px 8px;
  }
  .hud-line { display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .hud-line.file { font-size: var(--fs-micro); }
  .hud-line.meta { font-size: var(--fs-micro); opacity: .9; }
  .audio-mode-row { display: flex; align-items: center; gap: 16px; flex-wrap: nowrap; }
  .audio-mode-row .check-row { font-size: var(--fs-sub); }
  .audio-mode-hint { font-size: var(--fs-aux); line-height: 1.4; color: var(--muted); }
  .settings-panel input:disabled, .settings-panel .picker-trigger:disabled {
    opacity: .45; cursor: not-allowed;
  }
  .accent-grid { display: grid; grid-template-columns: repeat(6, 1fr); gap: 6px; }
  .accent-btn {
    height: var(--ctl-h-row); padding: 0 2px; border-radius: var(--r-input); border: 1px solid var(--line-strong); background: var(--surface-raised);
    color: var(--muted); font-size: var(--fs-aux); cursor: pointer; white-space: nowrap; box-sizing: border-box;
  }
  .accent-btn.t-accent { border-color: var(--primary); color: var(--heading); background: rgba(var(--primary-rgb),.20); }
  .accent-btn.t-sub { border-color: var(--accent); color: var(--accent-text); background: rgba(var(--accent-rgb),.14); }
  .accent-btn.t-mute { border-color: var(--beat-mute-line); color: var(--muted); background: transparent; }
  .check-row { display: flex; align-items: center; gap: 8px; min-height: var(--ctl-h-sub); font-size: var(--fs-sub); color: var(--muted); cursor: pointer; box-sizing: border-box; }
  .check-row input[type="checkbox"] { width: 20px; height: 20px; accent-color: var(--primary); cursor: pointer; }
  .num-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; }
  .num-grid label { display: flex; flex-direction: column; gap: 4px; font-size: var(--fs-aux); color: var(--muted); }
  .num-grid input {
    width: 100%; height: var(--ctl-h-sub); padding: 10px 12px; border-radius: var(--r-input); border: 1px solid var(--line-strong);
    background: var(--surface-raised); color: var(--heading); font-size: var(--fs-sub); outline: none; box-sizing: border-box;
  }
  .num-grid input:focus { border-color: var(--primary); }
  .range { width: 100%; accent-color: var(--primary); }
  .m-toast {
    position: fixed; left: 50%; bottom: 86px; transform: translateX(-50%);
    background: var(--surface-raised); border: 1px solid var(--line-strong); border-radius: 22px;
    color: var(--heading); font-size: var(--fs-row); padding: 8px 14px; z-index: 30;
    opacity: 0; transition: opacity .2s; pointer-events: none; white-space: nowrap;
  }
  .m-toast.show { opacity: 1; }
  
  .close-btn { padding: 10px; border-radius: var(--r-input); border: none; background: var(--line-strong); color: var(--heading); cursor: pointer; margin-top: 8px; font-weight: bold; }

  /* 任务3 F2（2026-12-13 拍板 C 方案）：深色主题下填充选择格 / 圆钮默认不叠描边——只改 border-color、保留 1px 透明边占位防位移；用 :not(.on/.t-*) 把选中 / 激活 / 状态格排除，使其继续走各自的主色 / 强调边（:host-context 前缀特异性高于状态类，不能用 :where 归零，故用 :not 直接不匹配状态格）。浅色按 UI 规范 §2.1④ 保留边界，故仅在 deep 主题覆盖。底部「设置 / TAP」暖边（--line-warm）按拍板保留，不在此列。 */
  :host-context(html[data-theme="deep"]) .knob-step,
  :host-context(html[data-theme="deep"]) .ts-btn:not(.on),
  :host-context(html[data-theme="deep"]) .sub-btn:not(.on),
  :host-context(html[data-theme="deep"]) .timbre-btn:not(.on),
  :host-context(html[data-theme="deep"]) .accent-btn:not(.t-accent):not(.t-sub):not(.t-mute),
  :host-context(html[data-theme="deep"]) .timer-chip:not(.on),
  :host-context(html[data-theme="deep"]) .pattern-chip,
  :host-context(html[data-theme="deep"]) .follow-btn { border-color: transparent; }
`;
