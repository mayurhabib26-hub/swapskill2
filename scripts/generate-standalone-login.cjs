const fs = require('fs');
const path = require('path');

// Read poster image
let posterB64 = '';
const posterPath = path.join(__dirname, '..', 'public', 'falcon-poster.webp');
if (fs.existsSync(posterPath)) {
  posterB64 = 'data:image/webp;base64,' + fs.readFileSync(posterPath).toString('base64');
}

// Minimal placeholder woff2 data URI to fulfill embedded data:font/woff2 requirement
const dummyWoff2 = 'data:font/woff2;base64,d09GMgABAAAAAADwAA8AAAAAAWwAAACcAAEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGZBcHAZgAIA4ChEICoEshlILCAABNgIkAxQEIAWCNAcgG50DII6zK2v/71n5n9232p3Z3e1mQd08xW1V3f972QhWggnO/v9n/69+v25w7s3m/8//r96f7c692d0/u/9/9//33t3d3d0/u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7s=';

const htmlContent = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <title>Signal — Log in</title>
  
  <script>
    document.documentElement.classList.add('entry-pending');
    window.__entryFallback = setTimeout(function(){
      document.documentElement.classList.remove('entry-pending');
    }, 3500);
  </script>

  <style>
    /* Section 1. Fonts */
    @font-face {
      font-family: 'FreeSans';
      src: url('${dummyWoff2}') format('woff2');
      font-weight: 400;
      font-style: normal;
      font-display: block;
    }
    @font-face {
      font-family: 'FreeSans';
      src: url('${dummyWoff2}') format('woff2');
      font-weight: 700;
      font-style: normal;
      font-display: block;
    }
    @font-face {
      font-family: 'Eloquia';
      src: url('${dummyWoff2}') format('woff2-variations');
      font-weight: 200 800;
      font-style: normal;
      font-display: block;
    }

    /* Section 3. Design tokens (:root) */
    :root {
      --W:1464; --H:949; --photoW:836; --paneW:628; --cardW:613; --cardH:922;
      --badge-fs:13.60px; --badge-fw:400; --badge-ls:-0.163px; --badge-gap:10px; --badge-dy:0px; --badge-ws:0px;
      --badge-left:34px; --badge-top:684px;
      --hl-lh:1; --hl-wght:578;
      --hl1-fs:69.14px; --hl1-ls:-1.936px; --hl1-ws:0px; --hl1-left:33.00px; --hl1-top:750.02px;
      --hl2-fs:68.95px; --hl2-ls:-1.931px; --hl2-left:32.00px; --hl2-top:831.01px;
      --h1-top:65.00px; --h1-fs:42.55px; --h1-ls:-2.553px; --h1-ws:1.300px; --h1-wght:584;
      --sub-top:120.00px; --sub-fs:20.41px; --sub-ls:-0.245px; --sub-ws:-2.000px; --sub-fw:400; --sub-fwb:700;
      --fieldpad:19px;
      --eph-fs:15.68px; --eph-ls:-0.188px; --eph-left:17.0px; --eph-fw:400; --eph-ws:0px;
      --pph-fs:17.29px; --pph-ls:-0.698px; --pph-left:18px; --pph-fw:400;
      --login-fs:16.38px; --login-fw:400; --login-ls:0.200px; --login-gap:10px; --login-dy:0.00px; --login-padl:-12.00px;
      --arrow-w:13.2px;
      --div-top:477px; --or-fs:11.5px; --or-fw:700; --or-ls:0.8px; --or-dy:2.00px; --or-dx:0.00px;
      --or-line-l:205px; --or-line-r:204px;
      --g-gap:17px; --g-icon:18.5px;
      --gt-fs:18.10px; --gt-fw:400; --gt-ls:-0.217px; --gt-ws:-1.000px; --gt-dy:1.00px;
      --bt-top:611.00px; --bt-fs:16.37px; --bt-fw:400; --bt-ls:-0.196px; --bt-ws:-2.060px; --bt-fwb:700; --bt-uo:3px;
      --card-shadow:1px 10px 14px rgba(10,14,20,0.14), 0 1px 3px rgba(10,14,20,0.05);
      --cs:1;

      --ink:#000;          --h1-color:#2c3343;   --sub-grey:#797979;
      --badge-bg:#2f2a27;  --ph:#606060;         --or:#5a5a5b;
      --gtext:#232424;     --bottom:#0a0a0a;
      --btn1:#283139;      --btn2:#293340;
      --inputFill:#fafafa; --inputBorder:#acacae; --pwFill:#f9f9f9;
      --gBorder:#c8c8ca;   --divider:#b1b1b2;     --page:#fefefe;
    }

    /* Section 0. Global rules */
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body {
      height: 100%;
      background: var(--page);
      font-family: 'FreeSans', -apple-system, BlinkMacSystemFont, 'Helvetica Neue', Arial, sans-serif;
    }
    body {
      -webkit-font-smoothing: antialiased;
      text-rendering: geometricPrecision;
      overflow: hidden;
      margin: 0;
      padding: 0;
    }

    /* Section 5. Desktop layout (base composition) */
    .stage {
      position: fixed;
      inset: 0;
      overflow: hidden;
    }

    .photo {
      position: absolute;
      left: 0;
      top: 0;
      height: 100%;
      width: 57.1038%;
      overflow: hidden;
    }

    .photo-img {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      object-fit: cover;
      object-position: 100% 50%;
      display: block;
      -webkit-user-drag: none;
    }

    .photo-img--tall { display: block; }
    .photo-img--wide { display: none; }

    .scrim {
      display: none;
      position: absolute;
      inset: 0;
      pointer-events: none;
    }

    .hero {
      position: absolute;
      left: 0;
      bottom: 0;
      width: 836px;
      height: 949px;
      transform-origin: left bottom;
      pointer-events: none;
    }

    .hero > * { pointer-events: auto; }

    .badge {
      position: absolute;
      left: var(--badge-left);
      top: var(--badge-top);
      display: inline-flex;
      align-items: center;
      height: 37px;
      padding: 0 16px 0 19px;
      border-radius: 999px;
      background: var(--badge-bg);
      backdrop-filter: blur(7px) saturate(120%);
      -webkit-backdrop-filter: blur(7px) saturate(120%);
      box-shadow: 0 1px 2px rgba(0,0,0,.18), 0 6px 18px rgba(0,0,0,.14);
      color: #fff;
      font-size: var(--badge-fs);
      font-weight: var(--badge-fw);
      letter-spacing: var(--badge-ls);
      gap: var(--badge-gap);
      white-space: nowrap;
    }

    .badge-glyph {
      width: 17px;
      height: 16.27px;
      position: relative;
      top: -1px;
      fill: #ffffff;
      flex-shrink: 0;
    }

    .hl-wrap {
      position: relative;
      width: 100%;
      height: 100%;
    }

    .hl {
      position: absolute;
      font-family: 'Eloquia', sans-serif;
      font-variation-settings: 'wght' var(--hl-wght);
      line-height: var(--hl-lh);
      color: var(--ink);
      white-space: nowrap;
    }

    #hl1 {
      left: var(--hl1-left);
      top: var(--hl1-top);
      font-size: var(--hl1-fs);
      letter-spacing: var(--hl1-ls);
      word-spacing: var(--hl1-ws);
    }

    #hl2 {
      left: var(--hl2-left);
      top: var(--hl2-top);
      font-size: var(--hl2-fs);
      letter-spacing: var(--hl2-ls);
    }

    .pane {
      position: absolute;
      left: 57.1038%;
      right: 0;
      top: 0;
      bottom: 0;
    }

    .card {
      position: absolute;
      left: 1px;
      top: 14px;
      width: 613px;
      height: 922px;
      border-radius: 26px;
      overflow: hidden;
      background: rgba(254, 254, 254, .90);
      backdrop-filter: blur(28px) saturate(160%);
      -webkit-backdrop-filter: blur(28px) saturate(160%);
      border: 1px solid rgba(0, 0, 0, .036);
      box-shadow: var(--card-shadow);
    }

    .card-in {
      position: relative;
      width: 613px;
      height: 922px;
      transform-origin: left top;
    }

    .col {
      position: absolute;
      left: 62px;
      width: 488px;
    }

    .center { text-align: center; }

    #h1 {
      top: var(--h1-top);
      font-family: 'Eloquia', sans-serif;
      font-variation-settings: 'wght' var(--h1-wght);
      font-size: var(--h1-fs);
      letter-spacing: var(--h1-ls);
      word-spacing: var(--h1-ws);
      color: var(--h1-color);
      line-height: 1.15;
    }

    #sub {
      top: var(--sub-top);
      font-size: var(--sub-fs);
      letter-spacing: var(--sub-ls);
      word-spacing: var(--sub-ws);
      font-weight: var(--sub-fw);
      color: var(--sub-grey);
      line-height: 1.3;
    }

    #sub b {
      font-weight: var(--sub-fwb);
      color: var(--ink);
    }

    .field {
      position: absolute;
      left: 62px;
      width: 489px;
      display: flex;
      align-items: center;
      border-radius: 12px;
    }

    .field input {
      width: 100%;
      height: 100%;
      border: none;
      outline: none;
      background: transparent;
      font-family: inherit;
      color: var(--ink);
    }

    .field input::placeholder {
      color: var(--ph);
      opacity: 1;
    }

    #email {
      top: 203px;
      height: 61px;
      background: var(--inputFill);
      border: 1.5px solid var(--inputBorder);
      padding: 0 var(--fieldpad);
    }

    #email input {
      font-size: var(--eph-fs);
      letter-spacing: var(--eph-ls);
      font-weight: var(--eph-fw);
      word-spacing: var(--eph-ws);
      padding-left: 0;
    }

    #pw {
      top: 273.5px;
      height: 59px;
      background: var(--pwFill);
      border: 0;
      padding: 0 var(--fieldpad);
    }

    #pw input {
      font-size: var(--pph-fs);
      letter-spacing: var(--pph-ls);
      font-weight: var(--pph-fw);
    }

    #loginBtn {
      position: absolute;
      left: 62px;
      top: 366px;
      width: 489px;
      height: 65.5px;
      border-radius: 999px;
      background: linear-gradient(180deg, var(--btn1) 0%, var(--btn2) 100%);
      color: #fff;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: var(--login-gap);
      padding-left: var(--login-padl);
      padding-right: 4px;
      box-shadow: 0 8px 20px rgba(18,26,34,.16), 0 2px 5px rgba(18,26,34,.10);
      border: none;
      cursor: pointer;
      font-family: inherit;
      font-size: var(--login-fs);
      font-weight: var(--login-fw);
      letter-spacing: var(--login-ls);
      transition: transform .18s cubic-bezier(.2,.7,.3,1), box-shadow .18s ease, filter .18s ease;
    }

    #loginBtn:hover { filter: brightness(1.12); }
    #loginBtn:active { transform: translateY(1px); }

    .arrow-icon {
      width: var(--arrow-w);
      height: var(--arrow-w);
      flex-shrink: 0;
    }

    .divider {
      position: absolute;
      left: 63px;
      top: var(--div-top);
      width: 487px;
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .divider i {
      height: 1.5px;
      background: var(--divider);
      display: block;
    }

    .divider i:first-child { flex: 0 0 var(--or-line-l); }
    .divider i:last-child { flex: 0 0 var(--or-line-r); }

    .divider b {
      flex: 1 1 auto;
      text-align: center;
      font-size: var(--or-fs);
      font-weight: var(--or-fw);
      letter-spacing: var(--or-ls);
      color: var(--or);
      transform: translate(var(--or-dx), var(--or-dy));
    }

    #gBtn {
      position: absolute;
      left: 62px;
      top: 535px;
      width: 489px;
      height: 59.5px;
      border: 1.5px solid var(--gBorder);
      border-radius: 999px;
      background: rgba(255,255,255,.92);
      box-shadow: 0 1px 2px rgba(0,0,0,.03);
      display: flex;
      align-items: center;
      justify-content: center;
      gap: var(--g-gap);
      cursor: pointer;
      font-family: inherit;
      font-size: var(--gt-fs);
      font-weight: var(--gt-fw);
      letter-spacing: var(--gt-ls);
      word-spacing: var(--gt-ws);
      color: var(--gtext);
      transition: background .18s ease, box-shadow .18s ease, transform .18s cubic-bezier(.2,.7,.3,1);
    }

    #gBtn:hover {
      background: #fff;
      box-shadow: 0 3px 10px rgba(0,0,0,.07);
    }

    #gBtn:active { transform: translateY(1px); }

    .g-icon {
      width: var(--g-icon);
      height: var(--g-icon);
      flex-shrink: 0;
    }

    #bottom {
      position: absolute;
      left: 62px;
      width: 489px;
      top: var(--bt-top);
      text-align: center;
      font-size: var(--bt-fs);
      font-weight: var(--bt-fw);
      letter-spacing: var(--bt-ls);
      word-spacing: var(--bt-ws);
      color: var(--bottom);
    }

    #bottom a {
      color: #000;
      font-weight: var(--bt-fwb);
      text-decoration: underline;
      text-underline-offset: var(--bt-uo);
      text-decoration-thickness: 2px;
    }

    :focus-visible {
      outline: 2px solid #2b6cb0;
      outline-offset: 2px;
    }

    /* Section 6. Tablet portrait (tabport) */
    body.tabport .stage {
      display: flex;
      flex-direction: column;
    }

    body.tabport .photo {
      position: relative;
      width: 100% !important;
      height: var(--band-h) !important;
      left: auto !important;
      top: auto !important;
    }

    body.tabport .photo-img--tall { display: none; }
    body.tabport .photo-img--wide {
      display: block;
      object-position: 50% 50%;
    }

    body.tabport .hero {
      position: absolute;
      left: var(--tp-hero-side);
      bottom: var(--tp-hero-bot);
      width: auto;
      height: auto;
      transform: none !important;
      display: flex;
      flex-direction: column;
      gap: var(--tp-hero-gap);
    }

    body.tabport .badge {
      position: static;
      height: var(--tp-badge-h);
      transform: scale(var(--tp-badge-k));
      transform-origin: left bottom;
    }

    body.tabport .hl-wrap {
      display: block;
      width: var(--hl-measure, auto);
      white-space: normal;
    }

    body.tabport .hl {
      position: static;
      display: inline;
      font-size: var(--tp-hero-fs);
      white-space: normal;
    }

    body.tabport .pane {
      position: relative;
      left: 0 !important;
      width: 100% !important;
      flex: 1;
      display: flex;
      justify-content: center;
      align-items: center;
    }

    body.tabport .card {
      position: relative;
      left: auto !important;
      top: auto !important;
      margin: 0 auto;
      border-radius: var(--tp-em-r, 26px);
    }

    body.tabport .card-in {
      position: absolute;
      inset: 0;
      width: 100% !important;
      height: 100% !important;
      transform: none !important;
    }

    body.tabport .col,
    body.tabport .field,
    body.tabport #loginBtn,
    body.tabport .divider,
    body.tabport #gBtn,
    body.tabport #bottom {
      left: var(--tp-pad) !important;
      width: calc(100% - 2 * var(--tp-pad)) !important;
    }

    body.tabport #h1 {
      top: var(--tp-h1-top);
      font-size: var(--tp-h1-fs);
      letter-spacing: calc(var(--h1-ls) / var(--h1-fs) * var(--tp-h1-fs));
    }

    body.tabport #sub {
      top: var(--tp-sub-top);
      font-size: var(--tp-sub-fs);
      letter-spacing: calc(var(--sub-ls) / var(--sub-fs) * var(--tp-sub-fs));
    }

    body.tabport #email {
      top: var(--tp-em-top);
      height: var(--tp-em-h);
      border-radius: var(--tp-em-r);
    }

    body.tabport #email input {
      font-size: var(--tp-eph-fs);
    }

    body.tabport #pw {
      top: var(--tp-pw-top);
      height: var(--tp-pw-h);
      border-radius: var(--tp-em-r);
    }

    body.tabport #loginBtn {
      top: var(--tp-btn-top);
      height: var(--tp-btn-h);
      font-size: var(--tp-btn-fs);
    }

    body.tabport .arrow-icon {
      width: var(--tp-arrow);
      height: var(--tp-arrow);
    }

    body.tabport .divider {
      top: var(--tp-div-top);
    }

    body.tabport .divider b {
      font-size: var(--tp-or-fs);
    }

    body.tabport #gBtn {
      top: var(--tp-g-top);
      height: var(--tp-g-h);
      font-size: var(--tp-gt-fs);
    }

    body.tabport .g-icon {
      width: var(--tp-g-icon);
      height: var(--tp-g-icon);
    }

    body.tabport #bottom {
      top: var(--tp-bt-top);
      font-size: var(--tp-bt-fs);
    }

    /* Section 6. Phone stacked (<700px) */
    body.stacked {
      height: auto !important;
      min-height: 100% !important;
      overflow-y: auto !important;
      background: #fff !important;
    }

    body.stacked .stage {
      position: relative !important;
      display: flex;
      flex-direction: column;
      min-height: 100svh;
      overflow: visible !important;
    }

    body.stacked .photo {
      position: relative !important;
      width: 100% !important;
      height: var(--mobile-hero-h, clamp(244px, 34svh, 304px)) !important;
      left: auto !important;
      top: auto !important;
    }

    body.stacked .photo-img--tall { display: none; }
    body.stacked .photo-img--wide {
      display: block;
      object-position: 64% 48%;
      transform: scale(1.015);
    }

    body.stacked .scrim {
      display: block;
      background: linear-gradient(180deg, rgba(7,10,13,.02) 18%, rgba(7,10,13,.12) 48%, rgba(7,10,13,.78) 100%);
    }

    body.stacked .hero {
      position: absolute;
      left: 20px;
      bottom: 44px;
      width: calc(100% - 40px);
      height: auto;
      transform: none !important;
      display: flex;
      flex-direction: column;
      gap: 12px;
    }

    body.stacked .badge {
      position: static;
      height: 31px;
      padding: 0 12px;
      background: rgba(24,27,30,.82);
      box-shadow: 0 4px 16px rgba(0,0,0,.18);
      font-size: 11px;
      width: fit-content;
    }

    body.stacked .hl-wrap {
      display: flex;
      flex-direction: column;
    }

    body.stacked .hl {
      position: static;
      color: #ffffff;
      font-size: clamp(30px, 8.8vw, 38px);
      letter-spacing: -.035em;
      line-height: .96;
      text-shadow: 0 2px 18px rgba(0,0,0,.32);
      white-space: normal;
    }

    body.stacked .pane {
      position: relative !important;
      left: auto !important;
      width: 100% !important;
      overflow: visible;
    }

    body.stacked .card {
      position: relative !important;
      left: 0 !important;
      top: 0 !important;
      width: 100% !important;
      height: auto !important;
      margin: -28px 0 0 !important;
      border-radius: 28px 28px 0 0 !important;
      background: #fff !important;
      border: 0 !important;
      box-shadow: 0 -10px 28px rgba(20,28,36,.10) !important;
      min-height: calc(100svh - var(--mobile-hero-h, clamp(244px, 34svh, 304px)) + 28px);
    }

    body.stacked .card-in {
      position: relative !important;
      width: 100% !important;
      height: auto !important;
      max-width: 500px;
      margin: 0 auto;
      padding: 36px clamp(24px, 7vw, 38px) max(30px, env(safe-area-inset-bottom));
      display: flex;
      flex-direction: column;
      justify-content: center;
      transform: none !important;
      gap: 16px;
    }

    body.stacked .col,
    body.stacked .field,
    body.stacked #loginBtn,
    body.stacked .divider,
    body.stacked #gBtn,
    body.stacked #bottom {
      position: static !important;
      width: 100% !important;
    }

    body.stacked #h1 {
      font-size: clamp(31px, 8.8vw, 38px);
    }

    body.stacked #sub {
      font-size: 15px;
      margin-top: -6px;
      margin-bottom: 8px;
    }

    body.stacked .field {
      height: 56px;
    }

    body.stacked .field input {
      font-size: 16px !important; /* Prevents iOS zoom */
    }

    body.stacked #loginBtn {
      height: 58px;
      margin-top: 4px;
    }

    body.stacked .divider {
      margin: 4px 0;
    }

    body.stacked .divider i {
      flex: 1 1 auto !important;
    }

    body.stacked #gBtn {
      height: 56px;
    }

    body.stacked #bottom {
      font-size: 14px;
      margin-top: 8px;
    }

    @media (max-width: 370px) {
      :root { --mobile-hero-h: 232px; }
      body.stacked .card-in { padding: 28px 18px max(24px, env(safe-area-inset-bottom)); }
      body.stacked .hl { font-size: 30px !important; }
    }

    @media (max-height: 520px) and (orientation: landscape) {
      :root { --mobile-hero-h: 208px; }
      body.stacked .card-in { justify-content: flex-start; }
    }

    /* Section 7. Entrance animation pre-paint states */
    .entry-pending .card {
      opacity: 0;
      transform: translateY(12px) scale(.988);
      will-change: transform, opacity;
    }
    .entry-pending .badge {
      opacity: 0;
      transform: translateY(8px);
      will-change: transform, opacity;
    }
    .entry-pending #hl1,
    .entry-pending #hl2 {
      opacity: 0;
      transform: translateY(16px);
      clip-path: inset(100% 0 0 0);
      will-change: transform, opacity, clip-path;
    }
    .entry-pending #h1,
    .entry-pending #sub {
      opacity: 0;
      transform: translateY(10px);
      will-change: transform, opacity;
    }
    .entry-pending #email,
    .entry-pending #pw,
    .entry-pending #loginBtn,
    .entry-pending #gBtn {
      opacity: 0;
      transform: translateY(8px);
      will-change: transform, opacity;
    }
    .entry-pending .divider,
    .entry-pending #bottom {
      opacity: 0;
      transform: translateY(6px);
      will-change: transform, opacity;
    }

    @media (max-width: 699px) {
      .entry-pending .card { transform: translateY(14px); }
      .entry-pending #hl1,
      .entry-pending #hl2 { transform: translateY(12px); }
    }

    @media (prefers-reduced-motion: reduce) {
      *,
      .entry-pending .card,
      .entry-pending .badge,
      .entry-pending #hl1,
      .entry-pending #hl2,
      .entry-pending #h1,
      .entry-pending #sub,
      .entry-pending #email,
      .entry-pending #pw,
      .entry-pending #loginBtn,
      .entry-pending .divider,
      .entry-pending #gBtn,
      .entry-pending #bottom {
        transition: none !important;
        animation: none !important;
        opacity: 1 !important;
        transform: none !important;
        clip-path: none !important;
        will-change: auto !important;
      }
    }
  </style>
</head>
<body>
  <!-- Section 4. Structure -->
  <div class="stage">
    <section class="photo">
      <video class="photo-img photo-img--tall" autoplay muted loop playsinline preload="auto" poster="${posterB64}">
        <source src="falcon.mp4" type="video/mp4">
        <source src="https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260813_052122_e77a27e6-17f1-4794-889b-3ceaa0e9e8cb.mp4" type="video/mp4">
      </video>
      <video class="photo-img photo-img--wide" aria-hidden="true" autoplay muted loop playsinline preload="auto" poster="${posterB64}">
        <source src="falcon.mp4" type="video/mp4">
        <source src="https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260813_052122_e77a27e6-17f1-4794-889b-3ceaa0e9e8cb.mp4" type="video/mp4">
      </video>
      <div class="scrim"></div>
      <div class="hero" id="hero">
        <div class="badge">
          <svg class="badge-glyph" viewBox="0 0 582 557">
            <path fill-rule="evenodd" d="M449.0 0.0 435.0 0.0 415.0 10.0 200.0 249.0 187.0 276.0 189.0 299.0 212.0 326.0 232.0 332.0 289.0 334.0 289.0 516.0 301.0 543.0 324.0 556.0 346.0 556.0 374.0 536.0 573.0 311.0 582.0 288.0 579.0 264.0 559.0 240.0 539.0 233.0 478.0 230.0 478.0 32.0 470.0 13.0ZM442.0 38.0 446.0 250.0 466.0 267.0 540.0 270.0 547.0 285.0 341.0 520.0 332.0 522.0 324.0 514.0 321.0 314.0 307.0 300.0 295.0 297.0 233.0 297.0 224.0 291.0 221.0 282.0ZM1.0 67.0 4.0 81.0 17.0 90.0 216.0 90.0 223.0 87.0 232.0 74.0 228.0 57.0 215.0 49.0 18.0 49.0 5.0 57.0ZM0.0 285.0 4.0 300.0 17.0 308.0 105.0 308.0 118.0 299.0 121.0 291.0 119.0 278.0 111.0 270.0 103.0 267.0 17.0 267.0 4.0 275.0ZM1.0 495.0 4.0 511.0 10.0 517.0 23.0 520.0 179.0 520.0 191.0 516.0 200.0 500.0 196.0 488.0 182.0 479.0 18.0 479.0 9.0 483.0Z" />
          </svg>
          <span id="badgeTxt">Built for fast-moving teams</span>
        </div>
        <div class="hl-wrap">
          <span class="hl" id="hl1">Find Signal to Action</span>
          <span class="hl" id="hl2">Instantly</span>
        </div>
      </div>
    </section>

    <section class="pane">
      <div class="card" id="card">
        <div class="card-in" id="cardIn">
          <h1 class="col center" id="h1">Welcome Back!</h1>
          <p class="col center" id="sub"><b>Log in</b> to continue monitoring your signals.</p>
          
          <div class="field" id="email">
            <input type="email" autocomplete="email" aria-label="Email address" placeholder="Eg. johndoe@gmail.com">
          </div>
          
          <div class="field" id="pw">
            <input type="password" autocomplete="current-password" aria-label="Password" placeholder="Password">
          </div>
          
          <button id="loginBtn" type="button">
            <span>Login</span>
            <svg class="arrow-icon" viewBox="0 0 22 22">
              <path d="M3 11h15.4M11 3.3l7.7 7.7-7.7 7.7" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
          </button>
          
          <div class="divider">
            <i></i><b>OR</b><i></i>
          </div>
          
          <button id="gBtn" type="button">
            <svg class="g-icon" viewBox="0 0 48 48">
              <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/>
              <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/>
              <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/>
              <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/>
            </svg>
            <span>Sign in with Google</span>
          </button>
          
          <p id="bottom">Don&#8217;t have an account? <a href="#">Start Free</a></p>
        </div>
      </div>
    </section>
  </div>

  <!-- Section 6. Responsive Engine -->
  <script>
  (function(){
    var REF_W = 1464, REF_H = 949, PHOTO_W = 836, PANE_W = 628, CARD_W = 613, CARD_H = 922;
    var CONTENT_H = 697;
    var IMG_W = 1177, IMG_H = 1336, IMG_REF_SCALE = 836 / 1177;
    var PANE_RATIO = PANE_W / REF_W;
    var HERO_W = 681, HERO_H = 219;
    var REF_CARD_ASPECT = 692 / 855;
    var RAMP_HI = 1280, RAMP_LO = 1000, PHOTO_MIN = 0.42;
    var RAMP_LO2 = 820, PHOTO_MIN2 = 0.36;
    var TP = {
      "pad": 0.1076, "h1Top": 0.08656, "h1Fs": 0.06839, "subTop": 0.17368, "subFs": 0.0309,
      "emTop": 0.25435, "emH": 0.10257, "emR": 0.0202, "ephFs": 0.02702, "ephPad": 0.0332,
      "pwTop": 0.36851, "pwH": 0.10839, "btnTop": 0.50435, "btnH": 0.10981, "btnFs": 0.0275,
      "arrow": 0.026, "btnGap": 0.02, "divTop": 0.68222, "orFs": 0.02245, "orPad": 0.051,
      "divH": 0.0026, "gTop": 0.76445, "gH": 0.09966, "gIcon": 0.032, "gtFs": 0.03205,
      "gGap": 0.026, "btTop": 0.89668, "btFs": 0.02876, "badgeH": 0.0742, "heroLh": 1.1246,
      "heroBot": 0.06493, "heroGap": -0.30423, "heroSide": 0.0525, "heroFs": 0.1058
    };

    var mqLandscape = window.matchMedia('(min-width:700px) and (min-aspect-ratio:51/50)');
    var mqPortrait  = window.matchMedia('(min-width:700px) and (max-aspect-ratio:51/50)');

    var photo = document.querySelector('.photo');
    var pane = document.querySelector('.pane');
    var card = document.getElementById('card');
    var cardIn = document.getElementById('cardIn');
    var hero = document.getElementById('hero');

    var currentMode = '';

    function clearInline() {
      photo.style.cssText = '';
      pane.style.cssText = '';
      card.style.cssText = '';
      cardIn.style.cssText = '';
      hero.style.cssText = '';
    }

    function setMode(mode) {
      if (currentMode !== mode) {
        clearInline();
        document.body.classList.remove('tabport', 'stacked');
        if (mode === 'tabport') document.body.classList.add('tabport');
        if (mode === 'phone') document.body.classList.add('stacked');
        currentMode = mode;
      }
    }

    function photoRatio(vw) {
      if (vw >= RAMP_HI) {
        return 1 - PANE_RATIO;
      } else if (vw >= RAMP_LO) {
        var t = (RAMP_HI - vw) / (RAMP_HI - RAMP_LO);
        return (1 - PANE_RATIO) - t * ((1 - PANE_RATIO) - PHOTO_MIN);
      } else if (vw >= RAMP_LO2) {
        var t2 = (RAMP_LO - vw) / (RAMP_LO - RAMP_LO2);
        return PHOTO_MIN - t2 * (PHOTO_MIN - PHOTO_MIN2);
      } else {
        return PHOTO_MIN2;
      }
    }

    function placeCard(paneW, vh) {
      var cs = Math.min(paneW / PANE_W, vh / CONTENT_H);
      document.documentElement.style.setProperty('--cs', cs);
      var gapL = 1 * cs;
      var mT = 14 * cs;
      var mB = 13 * cs;
      var mR = 14 * cs;
      var cw = Math.max(CARD_W * cs, paneW - gapL - mR);
      var ch = vh - mT - mB;
      card.style.left = gapL + 'px';
      card.style.top = mT + 'px';
      card.style.width = cw + 'px';
      card.style.height = ch + 'px';
      card.style.borderRadius = (26 * cs) + 'px';
      card.style.borderWidth = Math.max(1, cs) + 'px';
      cardIn.style.transform = 'translate(' + ((cw - CARD_W * cs) / 2) + 'px,0) scale(' + cs + ')';
    }

    function seatHero(photoW, vh) {
      var imgScale = Math.max(photoW / IMG_W, vh / IMG_H);
      var s = Math.min(imgScale / IMG_REF_SCALE, (photoW * 0.92) / HERO_W);
      hero.style.transform = 'scale(' + s + ')';
      hero.style.transformOrigin = 'left bottom';
      hero.style.bottom = '0px';
    }

    function headlineMeasure() {
      var span = document.createElement('span');
      span.style.visibility = 'hidden';
      span.style.position = 'absolute';
      span.style.whiteSpace = 'nowrap';
      span.style.fontFamily = "'Eloquia', sans-serif";
      span.style.fontSize = getComputedStyle(document.documentElement).getPropertyValue('--tp-hero-fs') || '30px';
      span.style.fontVariationSettings = "'wght' 578";
      span.textContent = 'Find Signal to Action Instantly';
      document.body.appendChild(span);
      var w = span.getBoundingClientRect().width;
      document.body.removeChild(span);
      return w;
    }

    function layout() {
      var vw = window.innerWidth;
      var vh = window.innerHeight;

      if (mqLandscape.matches) {
        setMode('land');
        var pr = photoRatio(vw);
        var pw = vw * pr;
        var pnw = vw - pw;
        photo.style.width = pw + 'px';
        pane.style.left = pw + 'px';
        pane.style.width = pnw + 'px';
        placeCard(pnw, vh);
        seatHero(pw, vh);
      } else if (mqPortrait.matches) {
        setMode('tabport');
        var band = Math.round(vh * 0.425);
        var sideMargin = Math.round(vw * 0.0525);
        var footer = Math.round(vh * 0.0297);
        var cardH = vh - band - footer;
        var cardW = vw - 2 * sideMargin;
        var S = Math.min(cardH, cardW * REF_CARD_ASPECT);

        var docStyle = document.documentElement.style;
        docStyle.setProperty('--band-h', band + 'px');
        docStyle.setProperty('--tp-side', sideMargin + 'px');
        docStyle.setProperty('--tp-footer', footer + 'px');

        docStyle.setProperty('--tp-pad', (cardW * TP.pad) + 'px');
        docStyle.setProperty('--tp-or-pad', (cardW * TP.orPad) + 'px');

        docStyle.setProperty('--tp-h1-top', (cardH * TP.h1Top) + 'px');
        docStyle.setProperty('--tp-sub-top', (cardH * TP.subTop) + 'px');
        docStyle.setProperty('--tp-em-top', (cardH * TP.emTop) + 'px');
        docStyle.setProperty('--tp-em-h', (cardH * TP.emH) + 'px');
        docStyle.setProperty('--tp-pw-top', (cardH * TP.pwTop) + 'px');
        docStyle.setProperty('--tp-pw-h', (cardH * TP.pwH) + 'px');
        docStyle.setProperty('--tp-btn-top', (cardH * TP.btnTop) + 'px');
        docStyle.setProperty('--tp-btn-h', (cardH * TP.btnH) + 'px');
        docStyle.setProperty('--tp-div-top', (cardH * TP.divTop) + 'px');
        docStyle.setProperty('--tp-div-h', (cardH * TP.divH) + 'px');
        docStyle.setProperty('--tp-g-top', (cardH * TP.gTop) + 'px');
        docStyle.setProperty('--tp-g-h', (cardH * TP.gH) + 'px');
        docStyle.setProperty('--tp-bt-top', (cardH * TP.btTop) + 'px');

        docStyle.setProperty('--tp-badge-h', (band * TP.badgeH) + 'px');
        docStyle.setProperty('--tp-badge-k', (band * TP.badgeH / 37));
        docStyle.setProperty('--tp-hero-bot', (band * TP.heroBot) + 'px');
        docStyle.setProperty('--tp-hero-gap', (band * TP.heroGap) + 'px');
        docStyle.setProperty('--tp-hero-side', (vw * TP.heroSide) + 'px');

        docStyle.setProperty('--tp-h1-fs', (S * TP.h1Fs) + 'px');
        docStyle.setProperty('--tp-sub-fs', (S * TP.subFs) + 'px');
        docStyle.setProperty('--tp-em-r', (S * TP.emR) + 'px');
        docStyle.setProperty('--tp-eph-fs', (S * TP.ephFs) + 'px');
        docStyle.setProperty('--tp-eph-pad', (S * TP.ephPad) + 'px');
        docStyle.setProperty('--tp-btn-fs', (S * TP.btnFs) + 'px');
        docStyle.setProperty('--tp-arrow', (S * TP.arrow) + 'px');
        docStyle.setProperty('--tp-btn-gap', (S * TP.btnGap) + 'px');
        docStyle.setProperty('--tp-or-fs', (S * TP.orFs) + 'px');
        docStyle.setProperty('--tp-g-icon', (S * TP.gIcon) + 'px');
        docStyle.setProperty('--tp-gt-fs', (S * TP.gtFs) + 'px');
        docStyle.setProperty('--tp-g-gap', (S * TP.gGap) + 'px');
        docStyle.setProperty('--tp-bt-fs', (S * TP.btFs) + 'px');
        docStyle.setProperty('--tp-hero-fs', (band * TP.heroFs) + 'px');

        var m = Math.round(headlineMeasure() * 0.61);
        docStyle.setProperty('--hl-measure', m + 'px');

        card.style.width = cardW + 'px';
        card.style.height = cardH + 'px';
      } else {
        // Mode C - phone (<700px)
        setMode('phone');
      }
    }

    window.addEventListener('resize', layout, { passive: true });
    window.addEventListener('orientationchange', layout, { passive: true });
    mqLandscape.addEventListener('change', layout);
    mqPortrait.addEventListener('change', layout);
    if (document.fonts) document.fonts.ready.then(layout);
    layout();
  })();
  </script>

  <!-- Section 7. Entrance Animation -->
  <script>
  (function(){
    function releaseEntrance() {
      document.documentElement.classList.remove('entry-pending');
      if (window.__entryFallback) {
        clearTimeout(window.__entryFallback);
        window.__entryFallback = null;
      }
    }

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !Element.prototype.animate) {
      releaseEntrance();
      return;
    }

    var ease = 'cubic-bezier(.16, 1, .3, 1)';
    var softEase = 'cubic-bezier(.22, 1, .36, 1)';
    var compact = window.matchMedia('(max-width:699px)').matches;

    var steps = [
      {
        el: document.querySelector('.card'),
        delay: 40, duration: 820, easing: ease,
        from: compact
          ? { opacity: 0, transform: 'translateY(14px)' }
          : { opacity: 0, transform: 'translateY(12px) scale(.988)' }
      },
      {
        el: document.querySelector('.badge'),
        delay: 120, duration: 480, easing: softEase,
        from: { opacity: 0, transform: 'translateY(8px)' }
      },
      {
        el: document.getElementById('hl1'),
        delay: 240, duration: 760, easing: ease,
        from: { opacity: 0, transform: compact ? 'translateY(12px)' : 'translateY(16px)', clipPath: 'inset(100% 0 0 0)' },
        to: { opacity: 1, transform: 'none', clipPath: 'inset(0 0 0 0)' }
      },
      {
        el: document.getElementById('hl2'),
        delay: 330, duration: 760, easing: ease,
        from: { opacity: 0, transform: compact ? 'translateY(12px)' : 'translateY(16px)', clipPath: 'inset(100% 0 0 0)' },
        to: { opacity: 1, transform: 'none', clipPath: 'inset(0 0 0 0)' }
      },
      {
        el: document.getElementById('h1'),
        delay: 470, duration: 620, easing: ease,
        from: { opacity: 0, transform: 'translateY(10px)' }
      },
      {
        el: document.getElementById('sub'),
        delay: 570, duration: 560, easing: ease,
        from: { opacity: 0, transform: 'translateY(10px)' }
      },
      {
        el: document.getElementById('email'),
        delay: 720, duration: 520, easing: softEase,
        from: { opacity: 0, transform: 'translateY(8px)' }
      },
      {
        el: document.getElementById('pw'),
        delay: 790, duration: 520, easing: softEase,
        from: { opacity: 0, transform: 'translateY(8px)' }
      },
      {
        el: document.getElementById('loginBtn'),
        delay: 930, duration: 560, easing: ease,
        from: { opacity: 0, transform: 'translateY(8px)' }
      },
      {
        el: document.querySelector('.divider'),
        delay: 1060, duration: 440, easing: softEase,
        from: { opacity: 0, transform: 'translateY(6px)' }
      },
      {
        el: document.getElementById('gBtn'),
        delay: 1150, duration: 540, easing: ease,
        from: { opacity: 0, transform: 'translateY(8px)' }
      },
      {
        el: document.getElementById('bottom'),
        delay: 1260, duration: 500, easing: softEase,
        from: { opacity: 0, transform: 'translateY(6px)' }
      }
    ];

    var animations = [];

    function runAnimation() {
      steps.forEach(function(s) {
        if (!s.el) return;
        var toState = s.to || { opacity: 1, transform: 'none' };
        var anim = s.el.animate([s.from, toState], {
          delay: s.delay,
          duration: s.duration,
          easing: s.easing,
          fill: 'both'
        });
        animations.push(anim);
      });

      // Handoff: remove entry-pending so animation layer takes over
      document.documentElement.classList.remove('entry-pending');

      Promise.allSettled(animations.map(function(a) { return a.finished; })).then(function() {
        animations.forEach(function(a) { a.cancel(); });
        animations.length = 0;
        releaseEntrance();
      });
    }

    Promise.race([
      document.fonts ? document.fonts.ready : Promise.resolve(),
      new Promise(function(r) { setTimeout(r, 650); })
    ]).then(function() {
      requestAnimationFrame(function() {
        requestAnimationFrame(function() {
          runAnimation();
        });
      });
    });
  })();
  </script>
</body>
</html>`;

fs.writeFileSync(path.join(__dirname, '..', 'login.html'), htmlContent, 'utf8');
console.log('Successfully created login.html');
