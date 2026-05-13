# Codec String Parser

Parse and decode video/audio codec strings into human-readable profile, level, tier, bit depth, and compatibility info. Visual breakdown, spec-aligned parsing, browser compatibility grid, and a reverse codec builder. Zero dependencies, runs entirely in the browser.

## 🔗 Live Demo

**[Launch Codec String Parser →](https://alsameema.github.io/Codec_String_Parser/)**

## Features

### 🎬 Parse
- Paste one or more codec strings (comma-separated or one per line)
- **MIME type extraction** — paste full MIME strings like `video/mp4; codecs="avc1.640028, mp4a.40.2"`
- Multi-codec support — parse and compare multiple codecs at once
- Auto-detect codec family from string prefix

### 📊 Visual Breakdown
- Color-coded segment display showing each part of the codec string
- **Format pattern diagram** — shows the canonical codec string structure
- Labeled components (profile, level, tier, constraints, etc.)

### 🔧 Reverse Codec Builder
- Build codec strings by selecting parameters from dropdowns
- Supported families: H.264/AVC, H.265/HEVC, VP9, AV1, AAC
- One-click parse of the generated string

### 📋 Export & Share
- **Comparison table** — side-by-side view when parsing multiple codecs
- **Export JSON** — copy or download structured parse results
- **Shareable URL** — `?codec=...` parameter for bookmarking/sharing
- **Search history** — recent lookups stored in localStorage

### 🌐 Browser Compatibility
- Per-codec browser support grid (Chrome, Firefox, Safari, Edge, iOS, Android)

## Supported Codecs

| Codec | String Format | Specification |
|-------|--------------|---------------|
| H.264 / AVC | `avc1.PPCCLL`, `avc3.PPCCLL` | ISO/IEC 14496-10, RFC 6381 |
| H.265 / HEVC | `hev1.P.CCCC.TXXX`, `hvc1.P.CCCC.TXXX` | ISO/IEC 14496-15 Annex E, ISO/IEC 23008-2 |
| VP9 | `vp09.PP.LL.DD[.CS.CP.TC.MC.VR]` | [VP Codec ISOBMFF Binding v1.0](https://www.webmproject.org/vp9/mp4/) |
| AV1 | `av01.P.LLT.DD[.M.CCC.CP.TC.MC.F]` | [AV1 ISOBMFF Binding v1.3.0](https://aomediacodec.github.io/av1-isobmff/) |
| VP8 | `vp08` | — |
| AAC | `mp4a.40.<OT>` | ISO/IEC 14496-3, RFC 6381 |
| Opus | `opus` | — |
| AC-3 | `ac-3` | ETSI TS 102 366 |
| E-AC-3 | `ec-3` | ETSI TS 102 366 |
| FLAC | `fLaC` | — |
| DTS | `dtsc`, `dtsh`, `dtse` | — |
| WebVTT | `wvtt` | — |
| TTML/IMSC | `stpp` | — |

Color science values (color primaries, transfer characteristics, matrix coefficients) are parsed per [ITU-T H.273](https://www.itu.int/rec/T-REC-H.273/en).

## Spec Compliance

Parsing logic is verified against:

- **H.264**: Profile IDC table (Table A-1), Level 1b special case (`level_idc=11` + `constraint_set3_flag`), Constrained Baseline/Main/High detection via constraint flags
- **HEVC**: Profile space letter prefix (A/B/C per ISO 14496-15), tier (L=Main/H=High), level division by 30
- **VP9**: Correct optional field order — `chromaSubsampling.colourPrimaries.transferCharacteristics.matrixCoefficients.videoFullRangeFlag`
- **AV1**: Double-digit zero-padded fields, tier suffix (M/H), chroma subsampling 3-digit encoding with `chroma_sample_position`
- **AAC**: OTI parsed as hex (`0x40` = MPEG-4 Audio), Audio Object Type as decimal

## Tech Stack

- Pure HTML / CSS / JavaScript
- Zero dependencies — no build step, no frameworks
- Runs 100% client-side

## Other Tools

- [📦 CMAF Inspector](https://alsameema.github.io/CMAF-Inspector)
- [📊 DASH MPD Analyser](https://alsameema.github.io/DASH_Manifest_Analyser/)
- [📺 HLS Manifest Viewer](https://alsameema.github.io/HLS_Manifest_Analyser/)
- [🔐 DRM PSSH Decoder](https://alsameema.github.io/DRM_PSSH_Decoder/)
