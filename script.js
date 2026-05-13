// ============================
// CODEC STRING PARSER
// Zero-dependency browser tool
// ============================

// ============================
// SAMPLES
// ============================

const SAMPLES = [
  { label: "H.264 High 4.0", codec: "avc1.640028" },
  { label: "H.264 Main 3.1", codec: "avc1.4d401f" },
  { label: "H.264 Baseline 3.0", codec: "avc1.42001e" },
  { label: "HEVC Main10 L5.1", codec: "hev1.2.4.L153.90" },
  { label: "HEVC Main L4.0", codec: "hev1.1.6.L120.90" },
  { label: "VP9 Profile 0", codec: "vp09.00.31.08" },
  { label: "VP9 Profile 2 HDR", codec: "vp09.02.31.10.01.09.16.09.01" },
  { label: "AV1 Main L4.0", codec: "av01.0.08M.08" },
  { label: "AV1 High L5.1 HDR", codec: "av01.1.13H.10.0.110.09.16.09.0" },
  { label: "AAC-LC", codec: "mp4a.40.2" },
  { label: "HE-AAC v2", codec: "mp4a.40.29" },
  { label: "xHE-AAC", codec: "mp4a.40.42" },
  { label: "Opus", codec: "opus" },
  { label: "AC-3", codec: "ac-3" },
  { label: "E-AC-3 (DD+)", codec: "ec-3" },
  { label: "FLAC", codec: "fLaC" },
  { label: "MIME Type", codec: 'video/mp4; codecs="avc1.640028, mp4a.40.2"' },
  { label: "Multi-codec", codec: "avc1.640028, mp4a.40.2, ec-3" },
];

// ============================
// HISTORY (#5)
// ============================

const HISTORY_KEY = "codec_parser_history";
const MAX_HISTORY = 20;

function getHistory() {
  try { return JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]"); }
  catch { return []; }
}

function addToHistory(input) {
  try {
    let history = getHistory();
    history = history.filter(h => h !== input);
    history.unshift(input);
    if (history.length > MAX_HISTORY) history = history.slice(0, MAX_HISTORY);
    localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
    renderHistory();
  } catch {}
}

function clearHistory() {
  try { localStorage.removeItem(HISTORY_KEY); } catch {}
  renderHistory();
}

function renderHistory() {
  const container = document.getElementById("historyList");
  if (!container) return;
  const history = getHistory();
  const wrapper = document.getElementById("historySection");
  if (history.length === 0) {
    if (wrapper) wrapper.style.display = "none";
    return;
  }
  if (wrapper) wrapper.style.display = "";
  container.innerHTML = "";
  history.forEach(item => {
    const btn = document.createElement("button");
    btn.className = "history-btn";
    btn.textContent = item.length > 50 ? item.slice(0, 47) + "..." : item;
    btn.title = item;
    btn.addEventListener("click", () => {
      document.getElementById("codecInput").value = item;
      parseInput();
    });
    container.appendChild(btn);
  });
}

// ============================
// AVC / H.264 PARSER
// ============================

const AVC_PROFILES = {
  0x42: "Baseline", 0x4d: "Main", 0x58: "Extended", 0x64: "High",
  0x6e: "High 10", 0x7a: "High 4:2:2", 0xf4: "High 4:4:4 Predictive",
  0x2c: "CAVLC 4:4:4 Intra",
  0x53: "Scalable Baseline", 0x56: "Scalable High",
  0x76: "Multiview High", 0x80: "Stereo High",
};

function parseAVC(codecStr) {
  const match = codecStr.match(/^(avc[13])\.([0-9a-fA-F]{2})([0-9a-fA-F]{2})([0-9a-fA-F]{2})$/);
  if (!match) return { error: "Invalid AVC codec string format. Expected: avc1.PPCCLL (e.g., avc1.640028)" };

  const container = match[1];
  const profileIdc = parseInt(match[2], 16);
  const constraintFlags = parseInt(match[3], 16);
  const levelIdc = parseInt(match[4], 16);
  const profileName = AVC_PROFILES[profileIdc] || "Unknown (0x" + profileIdc.toString(16) + ")";

  // Level 1b special case: level_idc=11 with constraint_set3_flag=1 (per ISO 14496-10 Table A-1)
  let level;
  if (levelIdc === 11 && (constraintFlags & 0x10)) {
    level = "1b";
  } else {
    level = (levelIdc / 10).toFixed(1);
  }

  const constraints = [];
  if (constraintFlags & 0x80) constraints.push("set0");
  if (constraintFlags & 0x40) constraints.push("set1");
  if (constraintFlags & 0x20) constraints.push("set2");
  if (constraintFlags & 0x10) constraints.push("set3");
  if (constraintFlags & 0x08) constraints.push("set4");
  if (constraintFlags & 0x04) constraints.push("set5");

  let effectiveProfile = profileName;
  if (profileIdc === 0x42 && (constraintFlags & 0x40)) effectiveProfile = "Constrained Baseline";
  if (profileIdc === 0x4d && (constraintFlags & 0x40)) effectiveProfile = "Constrained Main";
  if (profileIdc === 0x64 && (constraintFlags & 0x0c) === 0x0c) effectiveProfile = "Constrained High";

  const maxRes = getAVCMaxResolution(levelIdc);

  return {
    type: "video", family: "H.264 / AVC", familyShort: "H.264", color: "#4caf50",
    profile: effectiveProfile, level: level,
    bitDepth: profileIdc === 0x6e ? "10-bit" : "8-bit", isHDR: false,
    segments: [
      { text: container, label: "Container", color: "#4caf50" },
      { text: ".", label: "", color: "#666" },
      { text: match[2], label: "Profile IDC", color: "#ff9800" },
      { text: match[3], label: "Constraints", color: "#2196f3" },
      { text: match[4], label: "Level IDC", color: "#e91e63" },
    ],
    formatDiagram: container + ".<profile_idc><constraint_flags><level_idc>",
    formatParts: [
      { name: "container", values: "avc1 | avc3" },
      { name: "profile_idc", values: "2 hex digits (e.g., 64 = High)" },
      { name: "constraint_flags", values: "2 hex digits" },
      { name: "level_idc", values: "2 hex digits (e.g., 28 = Level 4.0)" },
    ],
    browser: { chrome: true, firefox: true, safari: true, edge: true, ios: true, android: true },
    fields: [
      { label: "Codec Family", value: "H.264 / AVC" },
      { label: "Container", value: container === "avc1" ? "avc1 (SPS/PPS in sample entry)" : "avc3 (SPS/PPS inband)" },
      { label: "Profile", value: effectiveProfile },
      { label: "Profile IDC", value: "0x" + profileIdc.toString(16).padStart(2, "0") + " (" + profileIdc + ")" },
      { label: "Constraint Flags", value: "0x" + constraintFlags.toString(16).padStart(2, "0") + (constraints.length > 0 ? " (" + constraints.join(", ") + ")" : "") },
      { label: "Level", value: level },
      { label: "Level IDC", value: levelIdc.toString() },
      { label: "Max Resolution", value: maxRes },
    ]
  };
}

function getAVCMaxResolution(levelIdc) {
  const map = {
    10: "176x144 (QCIF)", 11: "352x288 (CIF)", 12: "352x288 (CIF)", 13: "352x288 (CIF)",
    20: "352x288 (CIF)", 21: "352x576", 22: "720x576 (SD)",
    30: "720x576 (SD)", 31: "1280x720 (HD)", 32: "1280x720 (HD)",
    40: "1920x1080 (FHD)", 41: "1920x1080 (FHD)", 42: "2048x1088",
    50: "2560x1920", 51: "3840x2160 (4K)", 52: "4096x2304 (4K DCI)",
    60: "8192x4320 (8K)", 61: "8192x4320 (8K)", 62: "8192x4320 (8K)",
  };
  return map[levelIdc] || "Unknown";
}

// ============================
// HEVC / H.265 PARSER
// ============================

const HEVC_PROFILES = {
  1: "Main", 2: "Main 10", 3: "Main Still Picture", 4: "Range Extensions",
  5: "High Throughput", 6: "Multiview Main", 7: "Scalable Main", 8: "3D Main",
  9: "Screen Content Coding", 10: "Scalable Range Extensions", 11: "High Throughput Screen Content Coding",
};

function parseHEVC(codecStr) {
  const parts = codecStr.split(".");
  if (parts.length < 4) return { error: "Invalid HEVC codec string. Expected: hev1.P.CCCC.TXXX (e.g., hev1.2.4.L120.90)" };

  const container = parts[0];
  const profileRaw = parts[1];
  const compatFlags = parts[2];
  const tierLevel = parts[3];

  // Per ISO 14496-15: profile space encoded as letter prefix: A=1, B=2, C=3
  let profileSpace = 0, profileIdc;
  const psMatch = profileRaw.match(/^([ABC])?(\d+)$/i);
  if (psMatch) {
    if (psMatch[1]) { const ch = psMatch[1].toUpperCase(); profileSpace = ch === "A" ? 1 : ch === "B" ? 2 : 3; }
    profileIdc = parseInt(psMatch[2]);
  } else {
    profileIdc = parseInt(profileRaw) || 0;
  }
  const profileName = HEVC_PROFILES[profileIdc] || "Unknown (" + profileIdc + ")";

  const tierMatch = tierLevel.match(/^([LH])(\d+)$/);
  let tier = "Main", levelIdc = 0;
  if (tierMatch) { tier = tierMatch[1] === "H" ? "High" : "Main"; levelIdc = parseInt(tierMatch[2]); }
  else { levelIdc = parseInt(tierLevel) || 0; }
  const level = (levelIdc / 30).toFixed(1);

  const constraintParts = parts.slice(4);
  const constraintHex = constraintParts.map(p => parseInt(p, 16).toString(16).padStart(2, "0")).join("");

  const compatHex = parseInt(compatFlags, 16);
  const compatProfiles = [];
  for (let i = 0; i < 32; i++) { if (compatHex & (1 << i)) compatProfiles.push(i); }

  let bitDepth = "8-bit";
  if (profileIdc === 2 || profileIdc === 4) bitDepth = "10-bit";
  const maxRes = getHEVCMaxResolution(levelIdc);
  const isHDR = bitDepth === "10-bit" && (profileIdc === 2 || profileIdc === 4);

  const segments = [
    { text: container, label: "Container", color: "#2196f3" },
    { text: ".", label: "", color: "#666" },
    { text: parts[1], label: "Profile", color: "#ff9800" },
    { text: ".", label: "", color: "#666" },
    { text: compatFlags, label: "Compat Flags", color: "#9c27b0" },
    { text: ".", label: "", color: "#666" },
    { text: tierLevel, label: "Tier+Level", color: "#e91e63" },
  ];
  if (constraintParts.length > 0) {
    segments.push({ text: ".", label: "", color: "#666" });
    segments.push({ text: constraintParts.join("."), label: "Constraints", color: "#00bcd4" });
  }

  return {
    type: "video", family: "H.265 / HEVC", familyShort: "H.265", color: "#2196f3",
    profile: profileName, level: level, tier: tier, bitDepth: bitDepth, isHDR: isHDR,
    segments: segments,
    formatDiagram: container + ".<profile>.<compat_flags>.<tier><level>[.<constraints>]",
    formatParts: [
      { name: "container", values: "hev1 | hvc1" },
      { name: "profile", values: "1=Main, 2=Main10, 3=Still Pic, 4=Range Ext" },
      { name: "compat_flags", values: "Profile compatibility (hex)" },
      { name: "tier+level", values: "L=Main tier, H=High tier + level_idc (level\u00D730)" },
      { name: "constraints", values: "Constraint indicator flags (hex octets)" },
    ],
    browser: { chrome: true, firefox: false, safari: true, edge: true, ios: true, android: true },
    fields: [
      { label: "Codec Family", value: "H.265 / HEVC" },
      { label: "Container", value: container === "hev1" ? "hev1 (parameter sets inband + sample entry)" : "hvc1 (parameter sets in sample entry only)" },
      { label: "Profile", value: profileName },
      { label: "Profile IDC", value: profileIdc.toString() },
      { label: "Profile Space", value: profileSpace.toString() },
      { label: "Tier", value: tier },
      { label: "Level", value: level + " (idc: " + levelIdc + ")" },
      { label: "Compatibility Flags", value: "0x" + compatFlags + (compatProfiles.length > 0 ? " (profiles: " + compatProfiles.join(", ") + ")" : "") },
      { label: "Constraint Flags", value: constraintHex || "none" },
      { label: "Bit Depth", value: bitDepth },
      { label: "HDR Capable", value: isHDR ? "Yes" : "No" },
      { label: "Max Resolution", value: maxRes },
    ]
  };
}

function getHEVCMaxResolution(levelIdc) {
  const map = {
    30: "176x144 (QCIF)", 60: "352x288 (CIF)", 63: "352x288 (CIF)",
    90: "960x540 (qHD)", 93: "1280x720 (HD)",
    120: "1920x1080 (FHD)", 123: "2048x1080",
    150: "3840x2160 (4K)", 153: "4096x2160 (4K DCI)",
    180: "7680x4320 (8K)", 183: "8192x4320 (8K DCI)", 186: "8192x4320 (8K DCI)",
  };
  return map[levelIdc] || "Level " + (levelIdc / 30).toFixed(1);
}

// ============================
// VP9 PARSER
// ============================

const VP9_PROFILES = {
  0: { name: "Profile 0", depth: "8-bit", chroma: "4:2:0" },
  1: { name: "Profile 1", depth: "8-bit", chroma: "4:2:2 / 4:4:4" },
  2: { name: "Profile 2", depth: "10/12-bit", chroma: "4:2:0" },
  3: { name: "Profile 3", depth: "10/12-bit", chroma: "4:2:2 / 4:4:4" },
};
const VP9_LEVELS = { 10: "1.0", 11: "1.1", 20: "2.0", 21: "2.1", 30: "3.0", 31: "3.1", 40: "4.0", 41: "4.1", 50: "5.0", 51: "5.1", 52: "5.2", 60: "6.0", 61: "6.1", 62: "6.2" };
const VP9_BIT_DEPTHS = { 8: "8-bit", 10: "10-bit", 12: "12-bit" };
const VP9_CHROMA = { 0: "4:2:0 vertical", 1: "4:2:0 colocated", 2: "4:2:2", 3: "4:4:4" };

const COLOR_PRIMARIES = {
  1: "BT.709", 2: "Unspecified", 4: "BT.470M", 5: "BT.470BG", 6: "SMPTE 170M", 7: "SMPTE 240M",
  8: "Film", 9: "BT.2020", 10: "SMPTE ST 428", 11: "SMPTE RP 431", 12: "SMPTE EG 432", 22: "EBU Tech. 3213",
};
const TRANSFER_CHARS = {
  1: "BT.709", 2: "Unspecified", 4: "BT.470M", 5: "BT.470BG", 6: "SMPTE 170M", 7: "SMPTE 240M", 8: "Linear",
  9: "Logarithmic (100:1)", 10: "Logarithmic (316:1)", 11: "IEC 61966-2-4", 12: "BT.1361", 13: "sRGB / sYCC",
  14: "BT.2020 10-bit", 15: "BT.2020 12-bit", 16: "SMPTE ST 2084 (PQ)", 17: "SMPTE ST 428", 18: "ARIB STD-B67 (HLG)",
};
const MATRIX_COEFFS = {
  0: "Identity (RGB)", 1: "BT.709", 2: "Unspecified", 4: "FCC", 5: "BT.470BG", 6: "SMPTE 170M", 7: "SMPTE 240M",
  8: "YCgCo", 9: "BT.2020 NCL", 10: "BT.2020 CL", 11: "SMPTE ST 2085", 12: "Chroma NCL", 13: "Chroma CL", 14: "ICtCp",
};

function parseVP9(codecStr) {
  const parts = codecStr.split(".");
  if (parts.length < 4) return { error: "Invalid VP9 codec string. Expected: vp09.PP.LL.DD (e.g., vp09.00.31.08)" };

  const profile = parseInt(parts[1]);
  const level = parseInt(parts[2]);
  const bitDepth = parseInt(parts[3]);
  const profileInfo = VP9_PROFILES[profile] || { name: "Unknown (" + profile + ")", depth: "?", chroma: "?" };
  const levelName = VP9_LEVELS[level] || "Unknown (" + level + ")";
  const bitDepthName = VP9_BIT_DEPTHS[bitDepth] || bitDepth + "-bit";

  const fields = [
    { label: "Codec Family", value: "VP9" },
    { label: "Profile", value: profileInfo.name },
    { label: "Level", value: levelName + " (idc: " + level + ")" },
    { label: "Bit Depth", value: bitDepthName },
    { label: "Chroma Subsampling", value: profileInfo.chroma },
  ];

  const segments = [
    { text: "vp09", label: "Codec ID", color: "#ff9800" },
    { text: ".", label: "", color: "#666" },
    { text: parts[1], label: "Profile", color: "#4caf50" },
    { text: ".", label: "", color: "#666" },
    { text: parts[2], label: "Level", color: "#2196f3" },
    { text: ".", label: "", color: "#666" },
    { text: parts[3], label: "Bit Depth", color: "#e91e63" },
  ];

  let isHDR = false;
  // Per VP Codec ISOBMFF Binding: field order after bitDepth is chromaSubsampling, colourPrimaries, transferCharacteristics, matrixCoefficients, videoFullRangeFlag
  if (parts.length >= 5) { const cs = parseInt(parts[4]); fields.push({ label: "Chroma Subsampling", value: (VP9_CHROMA[cs] || "Unknown") + " (" + cs + ")" }); segments.push({ text: "." + parts[4], label: "Chroma", color: "#9c27b0" }); }
  if (parts.length >= 6) { const cp = parseInt(parts[5]); fields.push({ label: "Color Primaries", value: (COLOR_PRIMARIES[cp] || "Unknown") + " (" + cp + ")" }); segments.push({ text: "." + parts[5], label: "Primaries", color: "#00bcd4" }); }
  if (parts.length >= 7) { const tc = parseInt(parts[6]); fields.push({ label: "Transfer Characteristics", value: (TRANSFER_CHARS[tc] || "Unknown") + " (" + tc + ")" }); if (tc === 16 || tc === 18) isHDR = true; segments.push({ text: "." + parts[6], label: "Transfer", color: "#795548" }); }
  if (parts.length >= 8) { const mc = parseInt(parts[7]); fields.push({ label: "Matrix Coefficients", value: (MATRIX_COEFFS[mc] || "Unknown") + " (" + mc + ")" }); segments.push({ text: "." + parts[7], label: "Matrix", color: "#607d8b" }); }
  if (parts.length >= 9) { const vr = parseInt(parts[8]); fields.push({ label: "Video Range", value: vr === 1 ? "Full range" : "Limited range" }); }
  if (bitDepth >= 10 && isHDR) fields.push({ label: "HDR", value: "Yes (PQ/HLG)" });

  return {
    type: "video", family: "VP9", familyShort: "VP9", color: "#ff9800",
    profile: profileInfo.name, level: levelName, bitDepth: bitDepthName, isHDR: isHDR,
    segments: segments,
    formatDiagram: "vp09.<profile>.<level>.<bitDepth>[.<chroma>.<CP>.<TC>.<MC>.<range>]",
    formatParts: [
      { name: "profile", values: "00=Profile 0, 01=Profile 1, 02=Profile 2, 03=Profile 3" },
      { name: "level", values: "10\u201362 (e.g., 31 = Level 3.1)" },
      { name: "bitDepth", values: "08, 10, or 12" },
      { name: "chroma", values: "0=4:2:0 vert, 1=4:2:0 coloc, 2=4:2:2, 3=4:4:4" },
      { name: "CP/TC/MC", values: "Color primaries, transfer, matrix coefficients" },
    ],
    browser: { chrome: true, firefox: true, safari: false, edge: true, ios: false, android: true },
    fields: fields
  };
}

// ============================
// AV1 PARSER
// ============================

const AV1_PROFILES = { 0: "Main", 1: "High", 2: "Professional" };
const AV1_LEVELS = {
  0: "2.0", 1: "2.1", 2: "2.2", 3: "2.3", 4: "3.0", 5: "3.1", 6: "3.2", 7: "3.3",
  8: "4.0", 9: "4.1", 10: "4.2", 11: "4.3", 12: "5.0", 13: "5.1", 14: "5.2", 15: "5.3",
  16: "6.0", 17: "6.1", 18: "6.2", 19: "6.3", 20: "7.0", 21: "7.1", 22: "7.2", 23: "7.3",
};

function parseAV1(codecStr) {
  const parts = codecStr.split(".");
  if (parts.length < 4) return { error: "Invalid AV1 codec string. Expected: av01.P.LLT.DD (e.g., av01.0.08M.08)" };

  const profile = parseInt(parts[1]);
  const levelTier = parts[2];
  const bitDepth = parseInt(parts[3]);
  const profileName = AV1_PROFILES[profile] || "Unknown (" + profile + ")";

  const ltMatch = levelTier.match(/^(\d{2})([MH])$/);
  let levelIdx = 0, tier = "Main";
  if (ltMatch) { levelIdx = parseInt(ltMatch[1]); tier = ltMatch[2] === "H" ? "High" : "Main"; }
  else { levelIdx = parseInt(levelTier) || 0; }
  const levelName = AV1_LEVELS[levelIdx] || "Unknown (" + levelIdx + ")";
  const bitDepthName = bitDepth + "-bit";

  const fields = [
    { label: "Codec Family", value: "AV1" },
    { label: "Profile", value: profileName },
    { label: "Level", value: levelName + " (seq_level_idx: " + levelIdx + ")" },
    { label: "Tier", value: tier },
    { label: "Bit Depth", value: bitDepthName },
  ];

  const segments = [
    { text: "av01", label: "Codec ID", color: "#e91e63" },
    { text: ".", label: "", color: "#666" },
    { text: parts[1], label: "Profile", color: "#ff9800" },
    { text: ".", label: "", color: "#666" },
    { text: levelTier, label: "Level+Tier", color: "#4caf50" },
    { text: ".", label: "", color: "#666" },
    { text: parts[3], label: "Bit Depth", color: "#2196f3" },
  ];

  let isHDR = false;
  if (parts.length >= 5) { const mono = parseInt(parts[4]); fields.push({ label: "Monochrome", value: mono ? "Yes" : "No" }); }
  if (parts.length >= 6) { const css = parts[5]; let cn = css; if (css.startsWith("11")) cn = "4:2:0 (chroma_pos=" + (css[2] || "0") + ")"; else if (css === "100") cn = "4:2:2"; else if (css === "000") cn = "4:4:4"; fields.push({ label: "Chroma Subsampling", value: cn }); }
  if (parts.length >= 7) { const cp = parseInt(parts[6]); fields.push({ label: "Color Primaries", value: (COLOR_PRIMARIES[cp] || "Unknown") + " (" + cp + ")" }); }
  if (parts.length >= 8) { const tc = parseInt(parts[7]); fields.push({ label: "Transfer Characteristics", value: (TRANSFER_CHARS[tc] || "Unknown") + " (" + tc + ")" }); if (tc === 16 || tc === 18) isHDR = true; }
  if (parts.length >= 9) { const mc = parseInt(parts[8]); fields.push({ label: "Matrix Coefficients", value: (MATRIX_COEFFS[mc] || "Unknown") + " (" + mc + ")" }); }
  if (parts.length >= 10) { const fr = parseInt(parts[9]); fields.push({ label: "Video Range", value: fr === 1 ? "Full range" : "Limited range" }); }
  if (bitDepth >= 10 && isHDR) fields.push({ label: "HDR", value: "Yes" });

  return {
    type: "video", family: "AV1", familyShort: "AV1", color: "#e91e63",
    profile: profileName, level: levelName, tier: tier, bitDepth: bitDepthName, isHDR: isHDR,
    segments: segments,
    formatDiagram: "av01.<profile>.<level><tier>.<bitDepth>[.<mono>.<chroma>.<CP>.<TC>.<MC>.<range>]",
    formatParts: [
      { name: "profile", values: "0=Main, 1=High, 2=Professional" },
      { name: "level+tier", values: "00\u201323 + M(Main)/H(High)" },
      { name: "bitDepth", values: "08, 10, or 12" },
      { name: "optional", values: "mono, chroma, color primaries, transfer, matrix, range" },
    ],
    browser: { chrome: true, firefox: true, safari: true, edge: true, ios: "17+", android: true },
    fields: fields
  };
}

// ============================
// VP8 PARSER
// ============================

function parseVP8(codecStr) {
  return {
    type: "video", family: "VP8", familyShort: "VP8", color: "#ff5722",
    profile: "N/A", level: "N/A", bitDepth: "8-bit", isHDR: false,
    segments: [{ text: codecStr, label: "Codec ID", color: "#ff5722" }],
    formatDiagram: "vp8 (no parameters)",
    formatParts: [{ name: "codec", values: "VP8 has no profile/level encoding" }],
    browser: { chrome: true, firefox: true, safari: false, edge: true, ios: false, android: true },
    fields: [
      { label: "Codec Family", value: "VP8" },
      { label: "Profile", value: "N/A (VP8 has a single profile)" },
      { label: "Note", value: "VP8 codec strings do not carry profile/level information" },
    ]
  };
}

// ============================
// AAC PARSER
// ============================

const AAC_OBJECT_TYPES = {
  1: "AAC Main", 2: "AAC-LC (Low Complexity)", 3: "AAC-SSR (Scalable Sample Rate)",
  4: "AAC-LTP (Long Term Prediction)", 5: "HE-AAC (SBR)", 6: "AAC Scalable",
  23: "ER AAC-LD (Low Delay)", 29: "HE-AAC v2 (SBR + PS)",
  39: "ER AAC-ELD (Enhanced Low Delay)", 42: "xHE-AAC (USAC)",
};

function parseAAC(codecStr) {
  const parts = codecStr.split(".");
  if (parts.length < 3) {
    return {
      type: "audio", family: "MPEG-4 Audio", familyShort: "AAC", color: "#9c27b0",
      profile: "Unknown", level: "N/A", bitDepth: "N/A", isHDR: false,
      segments: [{ text: codecStr, label: "Incomplete", color: "#9c27b0" }],
      formatDiagram: "mp4a.40.<objectType>", formatParts: [],
      browser: { chrome: true, firefox: true, safari: true, edge: true, ios: true, android: true },
      fields: [{ label: "Codec Family", value: "MPEG-4 Audio (AAC)" }, { label: "Note", value: "Incomplete codec string \u2014 missing Audio Object Type" }]
    };
  }

  const oti = parseInt(parts[1], 16);
  const aot = parseInt(parts[2]);
  const aotName = AAC_OBJECT_TYPES[aot] || "Unknown Object Type (" + aot + ")";

  let features = [];
  if (aot === 5 || aot === 29) features.push("SBR (Spectral Band Replication)");
  if (aot === 29) features.push("PS (Parametric Stereo)");
  if (aot === 42) features.push("USAC (Unified Speech and Audio Coding)");
  if (aot === 39) features.push("ELD (Enhanced Low Delay)");
  if (aot === 23) features.push("LD (Low Delay)");

  const fields = [
    { label: "Codec Family", value: "MPEG-4 Audio" },
    { label: "Object Type Indication", value: "0x" + oti.toString(16).padStart(2, "0") + " (MPEG-4 Audio)" },
    { label: "Audio Object Type", value: aotName + " (" + aot + ")" },
  ];
  if (features.length > 0) fields.push({ label: "Features", value: features.join(", ") });

  let useCase = "";
  if (aot === 2) useCase = "Standard audio streaming, widest compatibility";
  else if (aot === 5) useCase = "Low bitrate streaming with enhanced bandwidth";
  else if (aot === 29) useCase = "Very low bitrate stereo (e.g., radio-quality at 32-48 kbps)";
  else if (aot === 42) useCase = "Adaptive streaming, MPEG-H 3D audio";
  else if (aot === 23 || aot === 39) useCase = "Real-time communication, low latency";
  if (useCase) fields.push({ label: "Typical Use", value: useCase });

  return {
    type: "audio", family: "MPEG-4 Audio", familyShort: "AAC", color: "#9c27b0",
    profile: aotName, level: "N/A", bitDepth: "N/A", isHDR: false,
    segments: [
      { text: "mp4a", label: "Codec ID", color: "#9c27b0" },
      { text: ".", label: "", color: "#666" },
      { text: parts[1], label: "OTI", color: "#ff9800" },
      { text: ".", label: "", color: "#666" },
      { text: parts[2], label: "Object Type", color: "#e91e63" },
    ],
    formatDiagram: "mp4a.<OTI>.<audioObjectType>",
    formatParts: [
      { name: "OTI", values: "40 = MPEG-4 Audio" },
      { name: "audioObjectType", values: "2=AAC-LC, 5=HE-AAC, 29=HE-AACv2, 42=xHE-AAC" },
    ],
    browser: { chrome: true, firefox: true, safari: true, edge: true, ios: true, android: true },
    fields: fields
  };
}

// ============================
// SIMPLE CODEC PARSERS
// ============================

function makeSimple(type, family, short, color, brw, fields) {
  return {
    type, family, familyShort: short, color,
    profile: "N/A", level: "N/A", bitDepth: "N/A", isHDR: false,
    segments: [{ text: short.toLowerCase(), label: "Codec ID", color }],
    formatDiagram: short.toLowerCase() + " (simple identifier)",
    formatParts: [{ name: "codec", values: "No additional parameters" }],
    browser: brw, fields
  };
}

function parseOpus() {
  return makeSimple("audio", "Opus", "Opus", "#00bcd4",
    { chrome: true, firefox: true, safari: "15+", edge: true, ios: "15+", android: true },
    [
      { label: "Codec Family", value: "Opus" }, { label: "Type", value: "Audio" },
      { label: "Sample Rates", value: "8, 12, 16, 24, 48 kHz" },
      { label: "Channels", value: "1\u2013255 (typically mono/stereo)" },
      { label: "Bitrate Range", value: "6 kbps \u2013 510 kbps" },
      { label: "Features", value: "Low latency, speech + music hybrid, open standard" },
      { label: "Typical Use", value: "WebRTC, streaming (WebM/DASH), VoIP" },
    ]);
}

function parseAC3() {
  return makeSimple("audio", "AC-3 (Dolby Digital)", "AC-3", "#607d8b",
    { chrome: false, firefox: false, safari: true, edge: false, ios: true, android: false },
    [
      { label: "Codec Family", value: "AC-3 (Dolby Digital)" }, { label: "Type", value: "Audio" },
      { label: "Channels", value: "Up to 5.1 surround" },
      { label: "Sample Rate", value: "32, 44.1, 48 kHz" },
      { label: "Bitrate", value: "64\u2013640 kbps (typical: 384\u2013448 kbps for 5.1)" },
      { label: "Typical Use", value: "Broadcast TV, Blu-ray, streaming surround audio" },
    ]);
}

function parseEAC3() {
  return makeSimple("audio", "E-AC-3 (Dolby Digital Plus)", "DD+", "#795548",
    { chrome: false, firefox: false, safari: true, edge: false, ios: true, android: false },
    [
      { label: "Codec Family", value: "E-AC-3 (Dolby Digital Plus)" }, { label: "Type", value: "Audio" },
      { label: "Channels", value: "Up to 15.1 (typically 5.1 or 7.1)" },
      { label: "Sample Rate", value: "32, 44.1, 48 kHz" },
      { label: "Bitrate", value: "32 kbps \u2013 6.144 Mbps" },
      { label: "Features", value: "Backward compatible with AC-3, supports Atmos metadata" },
      { label: "Typical Use", value: "OTT streaming (Netflix, Disney+), Dolby Atmos delivery" },
    ]);
}

function parseFLAC() {
  return makeSimple("audio", "FLAC", "FLAC", "#3f51b5",
    { chrome: true, firefox: true, safari: "14.1+", edge: true, ios: "14.5+", android: true },
    [
      { label: "Codec Family", value: "FLAC (Free Lossless Audio Codec)" },
      { label: "Type", value: "Audio (Lossless)" },
      { label: "Bit Depth", value: "4\u201332 bit" }, { label: "Sample Rate", value: "1 Hz \u2013 655,350 Hz" },
      { label: "Channels", value: "1\u20138" },
      { label: "Compression", value: "Lossless (typically 50\u201370% of original)" },
      { label: "Typical Use", value: "Hi-res audio streaming, archival" },
    ]);
}

function parseDTS() {
  return makeSimple("audio", "DTS", "DTS", "#8bc34a",
    { chrome: false, firefox: false, safari: false, edge: false, ios: false, android: false },
    [
      { label: "Codec Family", value: "DTS Digital Surround" }, { label: "Type", value: "Audio" },
      { label: "Channels", value: "Up to 5.1 (DTS-HD: 7.1)" },
      { label: "Typical Use", value: "Blu-ray, broadcast" },
    ]);
}

function parseVTT() {
  return makeSimple("subtitle", "WebVTT", "VTT", "#9e9e9e",
    { chrome: true, firefox: true, safari: true, edge: true, ios: true, android: true },
    [
      { label: "Codec Family", value: "WebVTT (wvtt)" }, { label: "Type", value: "Subtitle / Text" },
      { label: "Container", value: "ISOBMFF (fMP4)" },
      { label: "Typical Use", value: "DASH/HLS subtitles in fragmented MP4" },
    ]);
}

function parseSTTP() {
  return makeSimple("subtitle", "TTML (IMSC)", "TTML", "#9e9e9e",
    { chrome: true, firefox: true, safari: true, edge: true, ios: true, android: true },
    [
      { label: "Codec Family", value: "TTML / IMSC (stpp)" }, { label: "Type", value: "Subtitle / Text" },
      { label: "Container", value: "ISOBMFF (fMP4)" },
      { label: "Typical Use", value: "DASH subtitles, broadcast captions" },
    ]);
}

// ============================
// MIME TYPE EXTRACTION (#1)
// ============================

function extractFromMIME(input) {
  const m1 = input.match(/codecs\s*=\s*"([^"]+)"/i);
  if (m1) return m1[1];
  const m2 = input.match(/codecs\s*=\s*'([^']+)'/i);
  if (m2) return m2[1];
  return input;
}

// ============================
// MAIN PARSER
// ============================

function parseCodecString(codec) {
  const c = codec.trim();
  const lower = c.toLowerCase();

  if (lower.startsWith("avc1.") || lower.startsWith("avc3.")) return parseAVC(c);
  if (lower.startsWith("hev1.") || lower.startsWith("hvc1.")) return parseHEVC(c);
  if (lower.startsWith("vp09.") || lower.startsWith("vp9.")) return parseVP9(c);
  if (lower.startsWith("av01.")) return parseAV1(c);
  if (lower === "vp8" || lower.startsWith("vp08")) return parseVP8(c);
  if (lower.startsWith("mp4a.")) return parseAAC(c);
  if (lower === "opus") return parseOpus();
  if (lower === "ac-3") return parseAC3();
  if (lower === "ec-3") return parseEAC3();
  if (lower === "flac") return parseFLAC();
  if (lower.startsWith("dtsc") || lower.startsWith("dtsh") || lower.startsWith("dtse") || lower === "dts") return parseDTS();
  if (lower === "wvtt") return parseVTT();
  if (lower === "stpp") return parseSTTP();

  return {
    type: "unknown", family: "Unknown", familyShort: "?", color: "#666",
    profile: "N/A", level: "N/A", bitDepth: "N/A", isHDR: false,
    segments: [{ text: c, label: "Unknown", color: "#666" }],
    formatDiagram: "N/A", formatParts: [],
    browser: {},
    fields: [
      { label: "Codec String", value: c },
      { label: "Status", value: "Unrecognized codec string" },
      { label: "Note", value: "This codec format is not yet supported by the parser" },
    ]
  };
}

// ============================
// UI HELPERS
// ============================

function showError(msg) {
  const el = document.getElementById("errorMessage");
  el.textContent = msg;
  el.style.display = "block";
}

function clearError() {
  document.getElementById("errorMessage").style.display = "none";
}

function showToast(message) {
  let toast = document.querySelector(".toast");
  if (!toast) { toast = document.createElement("div"); toast.className = "toast"; document.body.appendChild(toast); }
  toast.textContent = message;
  toast.classList.remove("show");
  void toast.offsetWidth;
  toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"), 2000);
}

function createCopyButton(text, label) {
  const btn = document.createElement("button");
  btn.className = "copy-btn";
  btn.textContent = "\u{1F4CB}";
  btn.title = "Copy " + (label || "value");
  btn.addEventListener("click", (e) => {
    e.stopPropagation();
    navigator.clipboard.writeText(text).then(() => {
      btn.textContent = "\u2713";
      setTimeout(() => { btn.textContent = "\u{1F4CB}"; }, 1200);
    });
  });
  return btn;
}

// ============================
// VISUAL BREAKDOWN (#2)
// ============================

function renderSegments(segments, container) {
  const wrap = document.createElement("div");
  wrap.className = "visual-breakdown";
  const title = document.createElement("div");
  title.className = "breakdown-title";
  title.textContent = "Visual Breakdown";
  wrap.appendChild(title);

  const segs = document.createElement("div");
  segs.className = "seg-row";
  segments.forEach(seg => {
    if (!seg.label) {
      const dot = document.createElement("span");
      dot.className = "seg-dot";
      dot.textContent = seg.text;
      segs.appendChild(dot);
      return;
    }
    const group = document.createElement("span");
    group.className = "seg-group";
    const val = document.createElement("span");
    val.className = "seg-value";
    val.style.borderColor = seg.color;
    val.style.color = seg.color;
    val.textContent = seg.text;
    group.appendChild(val);
    const lbl = document.createElement("span");
    lbl.className = "seg-label";
    lbl.style.color = seg.color;
    lbl.textContent = seg.label;
    group.appendChild(lbl);
    segs.appendChild(group);
  });
  wrap.appendChild(segs);
  container.appendChild(wrap);
}

// ============================
// FORMAT DIAGRAM (#9)
// ============================

function renderFormatDiagram(parsed, container) {
  if (!parsed.formatDiagram || parsed.formatDiagram === "N/A") return;
  const section = document.createElement("div");
  section.className = "format-diagram";

  const header = document.createElement("div");
  header.className = "section-title";
  header.textContent = "Format Pattern";
  section.appendChild(header);

  const pattern = document.createElement("code");
  pattern.className = "format-pattern";
  pattern.textContent = parsed.formatDiagram;
  section.appendChild(pattern);

  if (parsed.formatParts && parsed.formatParts.length > 0) {
    const list = document.createElement("div");
    list.className = "format-parts";
    parsed.formatParts.forEach(p => {
      const row = document.createElement("div");
      row.className = "format-part-row";
      const name = document.createElement("code");
      name.className = "format-part-name";
      name.textContent = p.name;
      row.appendChild(name);
      const vals = document.createElement("span");
      vals.className = "format-part-vals";
      vals.textContent = " \u2014 " + p.values;
      row.appendChild(vals);
      list.appendChild(row);
    });
    section.appendChild(list);
  }
  container.appendChild(section);
}

// ============================
// BROWSER COMPAT (#7)
// ============================

const BROWSER_ICONS = {
  chrome: { icon: "\uD83C\uDF10", name: "Chrome" },
  firefox: { icon: "\uD83E\uDD8A", name: "Firefox" },
  safari: { icon: "\uD83E\uDDED", name: "Safari" },
  edge: { icon: "\uD83D\uDCD0", name: "Edge" },
  ios: { icon: "\uD83D\uDCF1", name: "iOS" },
  android: { icon: "\uD83E\uDD16", name: "Android" },
};

function renderBrowserCompat(browserData, container) {
  if (!browserData || Object.keys(browserData).length === 0) return;
  const section = document.createElement("div");
  section.className = "browser-compat";
  const header = document.createElement("div");
  header.className = "section-title";
  header.textContent = "Browser Compatibility";
  section.appendChild(header);

  const grid = document.createElement("div");
  grid.className = "compat-grid";

  Object.entries(BROWSER_ICONS).forEach(([key, info]) => {
    const val = browserData[key];
    if (val === undefined) return;
    const cell = document.createElement("div");
    cell.className = "compat-cell " + (val ? "compat-yes" : "compat-no");
    const icon = document.createElement("span");
    icon.className = "compat-icon";
    icon.textContent = info.icon;
    cell.appendChild(icon);
    const name = document.createElement("span");
    name.className = "compat-name";
    name.textContent = info.name;
    cell.appendChild(name);
    const status = document.createElement("span");
    status.className = "compat-status";
    if (val === true) status.textContent = "\u2713";
    else if (val === false) status.textContent = "\u2717";
    else status.textContent = String(val);
    cell.appendChild(status);
    grid.appendChild(cell);
  });

  section.appendChild(grid);
  container.appendChild(section);
}

// ============================
// COMPARISON TABLE (#3)
// ============================

function renderComparisonTable(parsedList, codecList) {
  const container = document.getElementById("comparisonTable");
  container.innerHTML = "";
  if (parsedList.length < 2) { container.style.display = "none"; return; }
  container.style.display = "";

  const card = document.createElement("div");
  card.className = "result-card comparison-card";

  const header = document.createElement("div");
  header.className = "result-header";
  const title = document.createElement("h3");
  title.className = "result-title";
  title.textContent = "Comparison Summary";
  header.appendChild(title);

  const exportBtn = document.createElement("button");
  exportBtn.className = "secondary-btn small-btn";
  exportBtn.textContent = "\u{1F4CB} Copy Table";
  exportBtn.addEventListener("click", () => {
    const rows = [["Codec", "Type", "Family", "Profile", "Level", "Bit Depth", "HDR"]];
    parsedList.forEach((p, i) => {
      rows.push([codecList[i], p.type || "", p.familyShort || "", p.profile || "N/A", p.level || "N/A", p.bitDepth || "N/A", p.isHDR ? "Yes" : "No"]);
    });
    navigator.clipboard.writeText(rows.map(r => r.join("\t")).join("\n")).then(() => showToast("Table copied!"));
  });
  header.appendChild(exportBtn);
  card.appendChild(header);

  const tableWrap = document.createElement("div");
  tableWrap.className = "table-wrap";
  const table = document.createElement("table");
  table.className = "comparison-table";
  const thead = document.createElement("thead");
  const headRow = document.createElement("tr");
  ["Codec", "Type", "Family", "Profile", "Level", "Bit Depth", "HDR"].forEach(h => {
    const th = document.createElement("th"); th.textContent = h; headRow.appendChild(th);
  });
  thead.appendChild(headRow);
  table.appendChild(thead);

  const tbody = document.createElement("tbody");
  parsedList.forEach((parsed, i) => {
    const tr = document.createElement("tr");
    const vals = [
      codecList[i],
      (parsed.type || "").charAt(0).toUpperCase() + (parsed.type || "").slice(1),
      parsed.familyShort || "?",
      parsed.profile || "N/A",
      parsed.level || "N/A",
      parsed.bitDepth || "N/A",
      parsed.isHDR ? "\u2713 HDR" : "\u2014",
    ];
    vals.forEach((v, ci) => {
      const td = document.createElement("td");
      if (ci === 0) { const code = document.createElement("code"); code.textContent = v; td.appendChild(code); }
      else { td.textContent = v; }
      if (ci === 6 && parsed.isHDR) td.classList.add("hdr-cell");
      tr.appendChild(td);
    });
    tbody.appendChild(tr);
  });
  table.appendChild(tbody);
  tableWrap.appendChild(table);
  card.appendChild(tableWrap);
  container.appendChild(card);
}

// ============================
// RESULT RENDERER
// ============================

let lastParsedResults = [];
let lastCodecList = [];

function renderResults(codecs) {
  const container = document.getElementById("results");
  container.innerHTML = "";
  lastParsedResults = [];
  lastCodecList = codecs;

  codecs.forEach(codec => {
    const parsed = parseCodecString(codec);
    lastParsedResults.push(parsed);
    const card = document.createElement("div");
    card.className = "result-card";

    // Header
    const header = document.createElement("div");
    header.className = "result-header";
    const badge = document.createElement("span");
    badge.className = "codec-badge";
    badge.style.backgroundColor = parsed.color || "#666";
    badge.textContent = parsed.familyShort || "?";
    header.appendChild(badge);
    const title = document.createElement("h3");
    title.className = "result-title";
    title.textContent = parsed.family || "Unknown";
    header.appendChild(title);
    const typeBadge = document.createElement("span");
    typeBadge.className = "type-badge type-" + (parsed.type || "unknown");
    typeBadge.textContent = (parsed.type || "unknown").charAt(0).toUpperCase() + (parsed.type || "unknown").slice(1);
    header.appendChild(typeBadge);
    card.appendChild(header);

    // Codec string display
    const codecDisplay = document.createElement("div");
    codecDisplay.className = "codec-string-display";
    const codeEl = document.createElement("code");
    codeEl.textContent = codec;
    codecDisplay.appendChild(codeEl);
    codecDisplay.appendChild(createCopyButton(codec, "codec string"));
    card.appendChild(codecDisplay);

    // Error
    if (parsed.error) {
      const errDiv = document.createElement("div");
      errDiv.className = "parse-error";
      errDiv.textContent = parsed.error;
      card.appendChild(errDiv);
      container.appendChild(card);
      return;
    }

    // Visual breakdown (#2)
    if (parsed.segments && parsed.segments.length > 0) {
      renderSegments(parsed.segments, card);
    }

    // Fields
    const grid = document.createElement("div");
    grid.className = "info-grid";
    parsed.fields.forEach(field => {
      const row = document.createElement("div");
      row.className = "info-row";
      const labelSpan = document.createElement("span");
      labelSpan.className = "info-label";
      labelSpan.textContent = field.label;
      row.appendChild(labelSpan);
      const valueWrap = document.createElement("div");
      valueWrap.className = "info-value-wrap";
      const valueSpan = document.createElement("code");
      valueSpan.className = "info-value";
      valueSpan.textContent = field.value;
      valueWrap.appendChild(valueSpan);
      valueWrap.appendChild(createCopyButton(field.value, field.label));
      row.appendChild(valueWrap);
      grid.appendChild(row);
    });
    card.appendChild(grid);

    // Format diagram (#9)
    renderFormatDiagram(parsed, card);

    // Browser compat (#7)
    renderBrowserCompat(parsed.browser, card);

    // HDR badge
    if (parsed.isHDR) {
      const hdrBadge = document.createElement("div");
      hdrBadge.className = "hdr-badge";
      hdrBadge.textContent = "HDR";
      card.appendChild(hdrBadge);
    }

    container.appendChild(card);
  });

  // Comparison table (#3)
  renderComparisonTable(lastParsedResults, codecs);

  // Show export area
  const exportArea = document.getElementById("exportArea");
  if (exportArea) exportArea.style.display = lastParsedResults.length > 0 ? "" : "none";
}

// ============================
// EXPORT JSON (#4)
// ============================

function exportJSON() {
  if (lastParsedResults.length === 0) return null;
  const data = lastParsedResults.map((p, i) => ({
    codec: lastCodecList[i],
    type: p.type, family: p.family, familyShort: p.familyShort,
    profile: p.profile, level: p.level, bitDepth: p.bitDepth,
    isHDR: p.isHDR || false, browser: p.browser, fields: p.fields,
  }));
  return JSON.stringify(data, null, 2);
}

function copyJSON() {
  const json = exportJSON();
  if (!json) return;
  navigator.clipboard.writeText(json).then(() => showToast("JSON copied to clipboard!"));
}

function downloadJSON() {
  const json = exportJSON();
  if (!json) return;
  const blob = new Blob([json], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = "codec_analysis.json"; a.click();
  URL.revokeObjectURL(url);
}

// ============================
// SHAREABLE URL (#6)
// ============================

function updateURL(input) {
  try {
    const url = new URL(window.location);
    if (input) url.searchParams.set("codec", input);
    else url.searchParams.delete("codec");
    window.history.replaceState({}, "", url);
  } catch {}
}

// ============================
// REVERSE CODEC BUILDER (#8)
// ============================

const BUILDER_CONFIGS = {
  "H.264 / AVC": {
    profiles: [
      { label: "Baseline (0x42)", value: "42" }, { label: "Main (0x4d)", value: "4d" },
      { label: "Extended (0x58)", value: "58" }, { label: "High (0x64)", value: "64" },
      { label: "High 10 (0x6e)", value: "6e" }, { label: "High 4:2:2 (0x7a)", value: "7a" },
      { label: "High 4:4:4 (0xf4)", value: "f4" },
    ],
    levels: [
      { label: "1.0", value: "0a" }, { label: "1.1", value: "0b" },
      { label: "2.0", value: "14" }, { label: "2.1", value: "15" }, { label: "2.2", value: "16" },
      { label: "3.0", value: "1e" }, { label: "3.1", value: "1f" }, { label: "3.2", value: "20" },
      { label: "4.0", value: "28" }, { label: "4.1", value: "29" }, { label: "4.2", value: "2a" },
      { label: "5.0", value: "32" }, { label: "5.1", value: "33" }, { label: "5.2", value: "34" },
    ],
    build: (p, l) => "avc1." + p + "00" + l
  },
  "H.265 / HEVC": {
    profiles: [
      { label: "Main (1)", value: "1" }, { label: "Main 10 (2)", value: "2" },
      { label: "Main Still (3)", value: "3" }, { label: "Range Ext (4)", value: "4" },
    ],
    tiers: [{ label: "Main", value: "L" }, { label: "High", value: "H" }],
    levels: [
      { label: "3.0", value: "90" }, { label: "3.1", value: "93" },
      { label: "4.0", value: "120" }, { label: "4.1", value: "123" },
      { label: "5.0", value: "150" }, { label: "5.1", value: "153" },
      { label: "6.0", value: "180" }, { label: "6.1", value: "183" },
    ],
    build: (p, l, t) => "hev1." + p + ".4." + (t || "L") + l
  },
  "VP9": {
    profiles: [
      { label: "Profile 0 (8-bit 4:2:0)", value: "00" }, { label: "Profile 1 (8-bit 4:2:2/4:4:4)", value: "01" },
      { label: "Profile 2 (10/12-bit 4:2:0)", value: "02" }, { label: "Profile 3 (10/12-bit 4:2:2/4:4:4)", value: "03" },
    ],
    levels: [
      { label: "3.0", value: "30" }, { label: "3.1", value: "31" },
      { label: "4.0", value: "40" }, { label: "4.1", value: "41" },
      { label: "5.0", value: "50" }, { label: "5.1", value: "51" },
      { label: "6.0", value: "60" }, { label: "6.1", value: "61" },
    ],
    bitDepths: [{ label: "8-bit", value: "08" }, { label: "10-bit", value: "10" }, { label: "12-bit", value: "12" }],
    build: (p, l, _, bd) => "vp09." + p + "." + l + "." + (bd || "08")
  },
  "AV1": {
    profiles: [
      { label: "Main (0)", value: "0" }, { label: "High (1)", value: "1" }, { label: "Professional (2)", value: "2" },
    ],
    tiers: [{ label: "Main (M)", value: "M" }, { label: "High (H)", value: "H" }],
    levels: [
      { label: "2.0", value: "00" }, { label: "3.0", value: "04" }, { label: "3.1", value: "05" },
      { label: "4.0", value: "08" }, { label: "4.1", value: "09" },
      { label: "5.0", value: "12" }, { label: "5.1", value: "13" },
      { label: "6.0", value: "16" }, { label: "6.1", value: "17" },
    ],
    bitDepths: [{ label: "8-bit", value: "08" }, { label: "10-bit", value: "10" }, { label: "12-bit", value: "12" }],
    build: (p, l, t, bd) => "av01." + p + "." + l + (t || "M") + "." + (bd || "08")
  },
  "AAC": {
    audioObjectTypes: [
      { label: "AAC-LC (2)", value: "2" }, { label: "HE-AAC (5)", value: "5" },
      { label: "HE-AAC v2 (29)", value: "29" }, { label: "xHE-AAC (42)", value: "42" },
      { label: "AAC-LD (23)", value: "23" }, { label: "AAC-ELD (39)", value: "39" },
    ],
    build: (_, __, ___, ____, aot) => "mp4a.40." + (aot || "2")
  },
};

function initBuilder() {
  const familySelect = document.getElementById("builderFamily");
  if (!familySelect) return;
  familySelect.addEventListener("change", () => { renderBuilderOptions(); buildCodecString(); });
  renderBuilderOptions();
}

function renderBuilderOptions() {
  const familySelect = document.getElementById("builderFamily");
  const optionsDiv = document.getElementById("builderOptions");
  optionsDiv.innerHTML = "";
  const family = familySelect.value;
  const config = BUILDER_CONFIGS[family];
  if (!config) return;

  if (config.profiles) optionsDiv.appendChild(makeSelect("builderProfile", "Profile", config.profiles));
  if (config.levels) optionsDiv.appendChild(makeSelect("builderLevel", "Level", config.levels));
  if (config.tiers) optionsDiv.appendChild(makeSelect("builderTier", "Tier", config.tiers));
  if (config.bitDepths) optionsDiv.appendChild(makeSelect("builderBitDepth", "Bit Depth", config.bitDepths));
  if (config.audioObjectTypes) optionsDiv.appendChild(makeSelect("builderAOT", "Audio Object Type", config.audioObjectTypes));

  optionsDiv.querySelectorAll("select").forEach(sel => sel.addEventListener("change", buildCodecString));
  buildCodecString();
}

function makeSelect(id, label, options) {
  const wrap = document.createElement("div");
  wrap.className = "builder-field";
  const lbl = document.createElement("label");
  lbl.className = "input-label";
  lbl.textContent = label;
  lbl.setAttribute("for", id);
  wrap.appendChild(lbl);
  const sel = document.createElement("select");
  sel.id = id;
  sel.className = "builder-select";
  options.forEach(opt => {
    const o = document.createElement("option");
    o.value = opt.value; o.textContent = opt.label; sel.appendChild(o);
  });
  wrap.appendChild(sel);
  return wrap;
}

function buildCodecString() {
  const family = document.getElementById("builderFamily").value;
  const config = BUILDER_CONFIGS[family];
  if (!config) return;
  const p = gv("builderProfile"), l = gv("builderLevel"), t = gv("builderTier"), bd = gv("builderBitDepth"), aot = gv("builderAOT");
  document.getElementById("builderOutput").textContent = config.build(p, l, t, bd, aot);
}

function gv(id) { const el = document.getElementById(id); return el ? el.value : ""; }

function useBuiltCodec() {
  const output = document.getElementById("builderOutput");
  if (!output) return;
  document.getElementById("codecInput").value = output.textContent;
  parseInput();
}

function copyBuiltCodec() {
  const output = document.getElementById("builderOutput");
  if (!output) return;
  navigator.clipboard.writeText(output.textContent).then(() => showToast("Codec string copied!"));
}

// ============================
// SAMPLES
// ============================

function renderSamples() {
  const list = document.getElementById("samplesList");
  if (!list) return;
  list.innerHTML = "";
  SAMPLES.forEach(sample => {
    const btn = document.createElement("button");
    btn.className = "sample-btn";
    btn.textContent = sample.label;
    btn.title = sample.codec;
    btn.addEventListener("click", () => {
      document.getElementById("codecInput").value = sample.codec;
      parseInput();
    });
    list.appendChild(btn);
  });
}

// ============================
// THEME
// ============================

function initTheme() {
  try {
    const saved = localStorage.getItem("codec_theme") || "dark";
    document.documentElement.setAttribute("data-theme", saved === "light" ? "light" : "");
    updateThemeIcon(saved);
  } catch { updateThemeIcon("dark"); }
}

function toggleTheme() {
  const current = document.documentElement.getAttribute("data-theme");
  const next = current === "light" ? "" : "light";
  document.documentElement.setAttribute("data-theme", next);
  const theme = next === "light" ? "light" : "dark";
  try { localStorage.setItem("codec_theme", theme); } catch {}
  updateThemeIcon(theme);
}

function updateThemeIcon(theme) {
  document.getElementById("themeToggle").textContent = theme === "light" ? "\uD83C\uDF19" : "\u2600\uFE0F";
}

// ============================
// PARSE INPUT
// ============================

function parseInput() {
  clearError();
  document.getElementById("results").innerHTML = "";
  const raw = document.getElementById("codecInput").value.trim();

  if (!raw) { showError("Please enter a codec string."); return; }

  // MIME type extraction (#1)
  const extracted = extractFromMIME(raw);

  // Split by comma or newline
  const codecs = extracted.split(/[,\n]+/).map(s => s.trim()).filter(s => s.length > 0);

  if (codecs.length === 0) { showError("No valid codec strings found."); return; }

  renderResults(codecs);
  addToHistory(raw);   // #5
  updateURL(raw);      // #6
}

// ============================
// INIT
// ============================

document.addEventListener("DOMContentLoaded", () => {
  document.getElementById("parseBtn").addEventListener("click", parseInput);
  document.getElementById("clearBtn").addEventListener("click", () => {
    document.getElementById("codecInput").value = "";
    document.getElementById("results").innerHTML = "";
    const ct = document.getElementById("comparisonTable"); if (ct) ct.innerHTML = "";
    const ea = document.getElementById("exportArea"); if (ea) ea.style.display = "none";
    clearError();
    updateURL("");
  });

  document.getElementById("themeToggle").addEventListener("click", toggleTheme);
  document.getElementById("codecInput").addEventListener("keydown", (e) => {
    if (e.key === "Enter" && e.ctrlKey) { e.preventDefault(); parseInput(); }
  });

  // Export JSON (#4)
  const copyJsonBtn = document.getElementById("copyJsonBtn");
  if (copyJsonBtn) copyJsonBtn.addEventListener("click", copyJSON);
  const dlJsonBtn = document.getElementById("downloadJsonBtn");
  if (dlJsonBtn) dlJsonBtn.addEventListener("click", downloadJSON);

  // Builder (#8)
  initBuilder();
  const useBtn = document.getElementById("useBuilderBtn");
  if (useBtn) useBtn.addEventListener("click", useBuiltCodec);
  const cpBtn = document.getElementById("copyBuilderBtn");
  if (cpBtn) cpBtn.addEventListener("click", copyBuiltCodec);

  // History (#5)
  const clrHistBtn = document.getElementById("clearHistoryBtn");
  if (clrHistBtn) clrHistBtn.addEventListener("click", clearHistory);

  initTheme();
  renderSamples();
  renderHistory();

  // URL parameter support
  const params = new URLSearchParams(window.location.search);
  const codecParam = params.get("codec") || params.get("codecs");
  if (codecParam) {
    document.getElementById("codecInput").value = codecParam;
    parseInput();
  }
});
