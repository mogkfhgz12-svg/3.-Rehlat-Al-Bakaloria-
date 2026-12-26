@import url('https://fonts.googleapis.com/css2?family=Cairo:wght@400;500;600;700;800;900&display=swap');

:root {
  --bg: #080d1b;
  --panel: #111a2e;
  --panel2: #17243b;
  --panel3: #1c2d47;
  --green: #16e6b0;
  --green2: #00a987;
  --gold: #e7c77b;
  --text: #f4f7ff;
  --muted: #a5b2c9;
  --border: rgba(22,230,176,.18);
  --danger: #ff657a;
  --shadow: 0 15px 40px rgba(0,0,0,.25);
}

* {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

html {
  scroll-behavior: smooth;
}

body {
  background:
    radial-gradient(ellipse at 10% 0%, rgba(0,169,135,.14), transparent 35%),
    radial-gradient(ellipse at 90% 30%, rgba(231,199,123,.07), transparent 35%),
    var(--bg);
  color: var(--text);
  font-family: 'Cairo', sans-serif;
  min-height: 100vh;
  line-height: 1.7;
}

button, input, select, textarea {
  font: inherit;
}

button {
  cursor: pointer;
  transition: .25s ease;
}

button:active {
  transform: scale(.97);
}

button:disabled {
  opacity: .6;
  cursor: not-allowed;
}

a {
  color: var(--green);
  text-decoration: none;
}

a:hover {
  color: var(--gold);
}

.hidden {
  display: none !important;
}

/* TOP BAR */

.topbar {
  min-height: 82px;
  padding: 12px 5%;
  background: rgba(8,13,27,.91);
  border-bottom: 1px solid var(--border);
  display: flex;
  align-items: center;
  justify-content: space-between;
  position: sticky;
  top: 0;
  z-index: 100;
  backdrop-filter: blur(18px);
  box-shadow: 0 8px 30px rgba(0,0,0,.18);
}

.brand {
  display: flex;
  align-items: center;
  gap: 13px;
}

.brand-icon {
  width: 52px;
  height: 52px;
  background: linear-gradient(145deg,var(--green),#007c69);
  border-radius: 17px;
  display: grid;
  place-items: center;
  font-size: 27px;
  box-shadow: 0 0 25px rgba(22,230,176,.22);
}

.brand h1 {
  font-size: 20px;
  color: var(--gold);
  font-weight: 900;
}

.brand span {
  font-size: 11px;
  color: var(--muted);
}

.top-actions {
  display: flex;
  gap: 10px;
}

.icon-btn, .logout-btn {
  border: 1px solid var(--border);
  background: var(--panel2);
  color: var(--text);
  padding: 10px 16px;
  border-radius: 13px;
  box-shadow: 0 5px 15px rgba(0,0,0,.15);
}

.icon-btn:hover, .logout-btn:hover {
  background: var(--green2);
  color: white;
  border-color: var(--green);
  transform: translateY(-3px);
}

/* MAIN */

main {
  width: min(1180px,92%);
  margin: 35px auto;
}

/* LOGIN */

.auth-section {
  min-height: 76vh;
  display: grid;
  place-items: center;
}

.auth-card {
  width: min(460px,100%);
  padding: 34px;
  background: linear-gradient(145deg,var(--panel),#0d1628);
  border: 1px solid var(--border);
  border-radius: 28px;
  box-shadow: 0 25px 70px rgba(0,0,0,.4);
  position: relative;
  overflow: hidden;
}

.auth-card::before {
  content: "";
  position: absolute;
  top: 0;
  right: 0;
  width: 100%;
  height: 4px;
  background: linear-gradient(90deg,var(--green),var(--gold));
}

.auth-logo {
  width: 82px;
  height: 82px;
  margin: 0 auto 18px;
  border-radius: 25px;
  display: grid;
  place-items: center;
  font-size: 42px;
  background: linear-gradient(145deg,rgba(22,230,176,.2),rgba(231,199,123,.1));
  border: 1px solid var(--border);
  box-shadow: 0 0 30px rgba(22,230,176,.12);
}

.auth-card h2 {
  text-align: center;
  color: var(--gold);
  font-size: 22px;
  font-weight: 900;
}

.auth-card > p {
  text-align: center;
  color: var(--muted);
  font-size: 13px;
  margin: 8px 0 24px;
}

.auth-tabs {
  display: flex;
  background: #080e1c;
  padding: 5px;
  border: 1px solid var(--border);
  border-radius: 15px;
  margin-bottom: 22px;
}

.auth-tabs button {
  flex: 1;
  border: 0;
  padding: 11px;
  border-radius: 11px;
  background: transparent;
  color: var(--muted);
}

.auth-tabs button.active {
  background: linear-gradient(135deg,var(--green),var(--green2));
  color: #061a19;
  font-weight: 900;
  box-shadow: 0 5px 18px rgba(22,230,176,.18);
}

/* FORMS */

form label {
  display: block;
  color: var(--muted);
  font-size: 13px;
  margin: 13px 0 6px;
}

input, select, textarea {
  width: 100%;
  padding: 13px 15px;
  border: 1px solid rgba(165,178,201,.18);
  border-radius: 13px;
  background: #0a1223;
  color: white;
  outline: none;
  transition: .25s;
}

textarea {
  min-height: 100px;
  resize: vertical;
}

input:focus, select:focus, textarea:focus {
  border-color: var(--green);
  box-shadow: 0 0 0 4px rgba(22,230,176,.09);
}

input::placeholder, textarea::placeholder {
  color: #74839c;
}

.primary-btn {
  width: 100%;
  padding: 14px;
  border: 0;
  border-radius: 14px;
  background: linear-gradient(135deg,var(--green),var(--green2));
  color: #041b17;
  font-weight: 900;
  margin-top: 22px;
  box-shadow: 0 9px 24px rgba(0,169,135,.2);
}

.primary-btn:hover {
  transform: translateY(-3px);
  box-shadow: 0 13px 30px rgba(0,169,135,.3);
}

/* WELCOME */

.welcome-card {
  padding: 32px;
  border: 1px solid rgba(22,230,176,.25);
  border-radius: 25px;
  background:
    radial-gradient(circle at 85% 30%,rgba(22,230,176,.18),transparent 35%),
    linear-gradient(120deg,#142d3c,#111a2e 65%,#202b3d);
  display: flex;
  justify-content: space-between;
  align-items: center;
  box-shadow: var(--shadow);
  position: relative;
  overflow: hidden;
}

.welcome-card span {
  color: var(--green);
  font-weight: 700;
}

.welcome-card h2 {
  color: var(--gold);
  font-size: 29px;
  margin: 5px 0;
  font-weight: 900;
}

.welcome-card p {
  color: var(--muted);
  font-size: 14px;
}

.welcome-icon {
  font-size: 65px;
  filter: drop-shadow(0 5px 15px rgba(231,199,123,.2));
}

/* STATS */

.stats-grid {
  display: grid;
  grid-template-columns: repeat(3,1fr);
  gap: 17px;
  margin: 24px 0 38px;
}

.stat-card {
  padding: 22px 12px;
  text-align: center;
  background: linear-gradient(145deg,var(--panel2),var(--panel));
  border: 1px solid var(--border);
  border-radius: 20px;
  display: flex;
  flex-direction: column;
  gap: 5px;
  box-shadow: var(--shadow);
  transition: .3s;
}

.stat-card:hover {
  transform: translateY(-5px);
  border-color: var(--gold);
}

.stat-card span {
  font-size: 29px;
}

.stat-card strong {
  font-size: 27px;
  color: var(--green);
  font-weight: 900;
}

.stat-card small {
  color: var(--muted);
}

/* SERVICES */

.section-title {
  color: var(--gold);
  font-size: 23px;
  margin-bottom: 20px;
  font-weight: 900;
  display: flex;
  align-items: center;
  gap: 10px;
}

.section-title::before {
  content: "";
  width: 5px;
  height: 27px;
  border-radius: 5px;
  background: var(--green);
}

.services-grid {
  display: grid;
  grid-template-columns: repeat(3,1fr);
  gap: 18px;
}

.service-card {
  min-height: 165px;
  padding: 22px;
  text-align: right;
  border: 1px solid var(--border);
  border-radius: 21px;
  background: linear-gradient(145deg,var(--panel2),var(--panel));
  color: var(--text);
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  justify-content: center;
  gap: 6px;
  position: relative;
  overflow: hidden;
  box-shadow: 0 9px 25px rgba(0,0,0,.17);
}

.service-card::after {
  content: "←";
  position: absolute;
  left: 18px;
  bottom: 18px;
  color: var(--green);
  font-size: 19px;
  opacity: .5;
  transition: .25s;
}

.service-card::before {
  content: "";
  position: absolute;
  width: 100px;
  height: 100px;
  border-radius: 50%;
  background: rgba(22,230,176,.05);
  left: -35px;
  top: -35px;
  transition: .3s;
}

.service-card:hover {
  border-color: var(--green);
  background: linear-gradient(145deg,#1a3446,#12283a);
  transform: translateY(-6px);
  box-shadow: 0 15px 35px rgba(0,0,0,.3);
}

.service-card:hover::before {
  transform: scale(1.7);
  background: rgba(22,230,176,.1);
}

.service-card:hover::after {
  opacity: 1;
  left: 12px;
}

.service-card span {
  font-size: 34px;
  margin-bottom: 5px;
  position: relative;
  z-index: 1;
}

.service-card strong {
  font-size: 16px;
  color: var(--gold);
  font-weight: 900;
  position: relative;
  z-index: 1;
}

.service-card small {
  color: var(--muted);
  font-size: 12px;
  position: relative;
  z-index: 1;
}

/* INTERNAL PAGES */

.page-content, .admin-panel {
  margin-top: 28px;
  padding: 26px;
  background: linear-gradient(145deg,var(--panel),#0e1729);
  border: 1px solid var(--border);
  border-radius: 23px;
  box-shadow: var(--shadow);
  animation: appear .35s ease;
}

@keyframes appear {
  from {
    opacity: 0;
    transform: translateY(12px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.back-btn {
  padding: 11px 18px;
  background: var(--panel2);
  border: 1px solid var(--border);
  color: var(--green);
  border-radius: 12px;
  margin-bottom: 20px;
  font-weight: 800;
}

.back-btn:hover {
  background: var(--green2);
  color: white;
}

.page-content h2, .admin-panel h2 {
  color: var(--gold);
  margin-bottom: 18px;
  font-size: 23px;
  font-weight: 900;
}

/* CONTENT CARDS */

.content-box {
  padding: 20px;
  background: linear-gradient(145deg,var(--panel2),#111c30);
  border: 1px solid var(--border);
  border-radius: 17px;
  margin-top: 14px;
  transition: .25s;
  box-shadow: 0 7px 20px rgba(0,0,0,.13);
}

.content-box:hover {
  border-color: rgba(22,230,176,.4);
}

.content-box h3 {
  color: var(--gold);
  margin-bottom: 9px;
  font-size: 17px;
}

.content-box p {
  color: var(--muted);
  line-height: 1.9;
  overflow-wrap: anywhere;
}

.content-box button,
.page-content button,
.admin-panel button {
  padding: 11px 18px;
  margin-top: 12px;
  background: linear-gradient(135deg,var(--green),var(--green2));
  border: 0;
  border-radius: 12px;
  color: #061a17;
  font-weight: 900;
  box-shadow: 0 5px 15px rgba(0,169,135,.15);
}

.content-box button:hover,
.page-content button:hover,
.admin-panel button:hover {
  transform: translateY(-3px);
  box-shadow: 0 9px 22px rgba(0,169,135,.25);
}

.content-box a {
  display: inline-block;
  margin-top: 10px;
  padding: 8px 13px;
  border-radius: 9px;
  background: rgba(22,230,176,.1);
}

/* MESSAGES */

.message {
  text-align: center;
  margin-top: 15px;
  font-size: 13px;
  overflow-wrap: anywhere;
}

/* FOOTER */

footer {
  text-align: center;
  padding: 30px 15px;
  color: var(--muted);
  border-top: 1px solid var(--border);
  font-size: 12px;
  margin-top: 50px;
  background: rgba(8,13,27,.5);
}

footer span {
  display: block;
  color: var(--gold);
  margin-top: 5px;
}

/* SCROLLBAR */

::-webkit-scrollbar {
  width: 8px;
}

::-webkit-scrollbar-track {
  background: var(--bg);
}

::-webkit-scrollbar-thumb {
  background: #245347;
  border-radius: 10px;
}

::-webkit-scrollbar-thumb:hover {
  background: var(--green2);
}

/* MOBILE */

@media(max-width:750px) {
  main {
    width: 94%;
    margin: 20px auto;
  }

  .topbar {
    padding: 11px 4%;
    min-height: 70px;
  }

  .brand-icon {
    width: 44px;
    height: 44px;
    font-size: 23px;
  }

  .brand h1 {
    font-size: 17px;
  }

  .services-grid {
    grid-template-columns: repeat(2,minmax(0,1fr));
    gap: 11px;
  }

  .service-card {
    padding: 15px;
    min-height: 150px;
  }

  .service-card span {
    font-size: 29px;
  }

  .service-card strong {
    font-size: 14px;
  }

  .service-card small {
    font-size: 10px;
  }

  .welcome-card {
    padding: 21px;
  }

  .welcome-card h2 {
    font-size: 22px;
  }

  .welcome-icon {
    font-size: 46px;
  }

  .stats-grid {
    gap: 9px;
  }

  .stat-card {
    padding: 15px 5px;
  }

  .stat-card strong {
    font-size: 22px;
  }

  .page-content, .admin-panel {
    padding: 16px;
  }
}

@media(max-width:380px) {
  .services-grid {
    grid-template-columns: 1fr;
  }

  .auth-card {
    padding: 21px;
  }

  .welcome-icon {
    font-size: 37px;
  }

  .brand h1 {
    font-size: 15px;
  }
}

/* ACCESSIBILITY */

button:focus-visible,
a:focus-visible,
input:focus-visible,
select:focus-visible,
textarea:focus-visible {
  outline: 2px solid var(--gold);
  outline-offset: 3px;
}

@media(prefers-reduced-motion:reduce) {
  *, *::before, *::after {
    animation-duration: .01ms !important;
    transition-duration: .01ms !important;
    scroll-behavior: auto !important;
  }
}
