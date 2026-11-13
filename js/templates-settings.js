import { LANGUAGES, getLanguage, locale, t } from './i18n.js';
import { esc } from './utils.js';
import { icon } from './icons.js';
import { statCard } from './templates.js';

/* ---------- Profile page ---------- */

export const profileHeroCard = (data) => `
<section class="card profile-hero" aria-labelledby="profile-hero-name">
  <span class="avatar avatar--xl" aria-hidden="true">${esc(data.user.initials)}</span>
  <div class="profile-hero__text">
    <h2 class="text-h2" id="profile-hero-name">${esc(data.user.name)}</h2>
    <p class="text-body text-secondary">${esc(data.user.account)}</p>
  </div>
</section>`;

export const profileStats = (data) => {
  const pct = Math.round((data.unlocked / data.totalAchievements) * 100);
  return `
<section class="stat-grid" aria-label="${esc(t('nav.profile'))}">
  ${statCard({ label: t('profile.level'), icon: 'star', value: String(data.xp.level), unit: '', note: `${data.xp.totalXp.toLocaleString(locale())} ${t('ach.xpTotal')} · ${t('profile.xpNote', { n: data.xp.remaining.toLocaleString(locale()) })}` })}
  ${statCard(data.stats[2])}
  ${statCard({ label: t('profile.unlocked'), icon: 'trophy', value: String(data.unlocked), unit: `/ ${data.totalAchievements}`, note: `${pct}% ${t('ach.complete')}` })}
</section>`;
};

export const profileCard = (data) => `
<section class="card settings-card" aria-labelledby="profile-title">
  <h2 class="text-h3" id="profile-title">${t('profile.title')}</h2>
  <form class="stack" id="profile-form" novalidate>
    <div class="field">
      <label class="field__label" for="profile-name">${t('profile.name')}</label>
      <input class="input" id="profile-name" name="name" type="text" maxlength="60" autocomplete="name" value="${esc(data.user.name)}" aria-describedby="profile-name-msg">
      <p class="field__help" id="profile-name-msg" data-help="${esc(t('profile.nameHelp'))}">${t('profile.nameHelp')}</p>
    </div>
    <div class="field">
      <label class="field__label" for="profile-account">${t('profile.account')}</label>
      <input class="input" id="profile-account" name="account" type="text" maxlength="40" value="${esc(data.user.accountRaw)}" placeholder="${esc(t('profile.personal'))}" aria-describedby="profile-account-msg">
      <p class="field__help" id="profile-account-msg" data-help="${esc(t('common.optional'))}">${t('common.optional')}</p>
    </div>
    <div class="cluster"><button class="btn btn--primary" type="submit">${t('habit.saveChanges')}</button></div>
    <p class="field__help settings-message" id="profile-saved" role="status" hidden>${t('profile.saved')}</p>
  </form>
</section>`;

export const accountCard = (auth) => auth.signedIn ? `
<section class="card settings-card account-card" aria-labelledby="account-title">
  <div class="account-card__heading"><div><h2 class="text-h3" id="account-title">${t('auth.account')}</h2><p class="text-body text-secondary">${esc(auth.email)}</p></div><span class="badge badge--positive">${t('auth.signedIn')}</span></div>
  <div class="account-card__actions"><button class="btn btn--secondary" type="button" data-logout>${t('auth.logout')}</button><button class="btn btn--danger-outline" type="button" data-delete-account>${t('auth.delete')}</button></div>
</section>` : `
<section class="card settings-card account-card" aria-labelledby="account-title">
  <div><h2 class="text-h3" id="account-title">${t('auth.account')}</h2><p class="text-body text-secondary">${t('auth.signedOutText')}</p></div>
  <div class="account-card__actions"><button class="btn btn--primary" type="button" data-open-auth="login">${t('auth.login')}</button><button class="btn btn--secondary" type="button" data-open-auth="register">${t('auth.register')}</button></div>
</section>`;

export const authDialog = () => `
<dialog class="dialog dialog--auth" id="auth-dialog" aria-labelledby="auth-title">
  <form class="dialog__form" id="auth-form" novalidate>
    <header class="dialog__header"><h2 class="text-h3" id="auth-title"></h2><button class="icon-btn icon-btn--ghost" type="button" data-close-dialog aria-label="${t('common.close')}">${icon('x')}</button></header>
    <div class="field" data-auth-name>
      <label class="field__label" for="auth-name">${t('auth.name')}</label>
      <input class="input" id="auth-name" name="name" type="text" maxlength="60" autocomplete="name">
    </div>
    <div class="field">
      <label class="field__label" for="auth-email">${t('auth.email')}</label>
      <input class="input" id="auth-email" name="email" type="email" autocomplete="email" required>
    </div>
    <div class="field">
      <label class="field__label" for="auth-password">${t('auth.password')}</label>
      <input class="input" id="auth-password" name="password" type="password" minlength="8" autocomplete="current-password" required>
      <p class="field__help" id="auth-password-help">${t('auth.passwordHelp')}</p>
    </div>
    <p class="field__error" id="auth-error" role="alert" hidden></p>
    <footer class="dialog__footer"><button class="btn btn--ghost" type="button" data-close-dialog>${t('common.cancel')}</button><button class="btn btn--primary" type="submit" data-auth-submit></button></footer>
  </form>
</dialog>`;

/** The first screen: deliberately quiet, focused, and separate from the app shell. */
export const authGate = (mode = 'login') => {
  const register = mode === 'register';
  return `
<main class="auth-gate" id="main">
  <section class="auth-gate__panel" aria-labelledby="auth-gate-title">
    <div class="brand auth-gate__brand" aria-label="Steadily"><span class="brand__mark">${icon('sprout')}</span><span class="wordmark">Steadily</span></div>
    <div class="auth-gate__intro"><h1 class="text-h2" id="auth-gate-title">${t(register ? 'auth.registerTitle' : 'auth.loginTitle')}</h1><p class="text-body text-secondary">${t(register ? 'auth.registerText' : 'auth.loginText')}</p></div>
    <form class="stack auth-gate__form" id="auth-form" data-mode="${mode}" novalidate>
      ${register ? `<div class="field"><label class="field__label" for="auth-name">${t('auth.name')}</label><input class="input" id="auth-name" name="name" type="text" maxlength="60" autocomplete="name" required></div>` : ''}
      <div class="field"><label class="field__label" for="auth-email">${t('auth.email')}</label><input class="input" id="auth-email" name="email" type="email" autocomplete="email" required></div>
      <div class="field"><label class="field__label" for="auth-password">${t('auth.password')}</label><input class="input" id="auth-password" name="password" type="password" minlength="8" autocomplete="${register ? 'new-password' : 'current-password'}" required>${register ? `<p class="field__help">${t('auth.passwordHelp')}</p>` : ''}</div>
      <p class="field__error" id="auth-error" role="alert" hidden></p>
      <button class="btn btn--primary auth-gate__submit" type="submit">${t(register ? 'auth.register' : 'auth.login')}</button>
    </form>
    <p class="text-caption text-secondary auth-gate__switch">${t(register ? 'auth.haveAccount' : 'auth.noAccount')} <button class="link-action" type="button" data-auth-switch="${register ? 'login' : 'register'}">${t(register ? 'auth.login' : 'auth.register')}</button></p>
  </section>
</main>`;
};

export const settingsLinkCard = (base) => `
<a class="card settings-link" href="${base}pages/settings.html">
  <span class="settings-link__icon" aria-hidden="true">${icon('settings')}</span>
  <span class="settings-link__text"><span class="text-label">${t('profile.openSettings')}</span><span class="text-caption text-secondary">${t('profile.openSettingsText')}</span></span>
  ${icon('chevron-right', 'settings-link__chevron')}
</a>`;

/* ---------- Settings page ---------- */

const choice = (attr, value, label, selected, iconName = '') =>
  `<button class="chip chip--choice" type="button" ${attr}="${value}" aria-pressed="${selected}">${iconName ? icon(iconName) : ''}${esc(label)}</button>`;

export const appearanceCard = (prefs) => `
<section class="card settings-card" aria-labelledby="appearance-title">
  <h2 class="text-h3" id="appearance-title">${t('settings.appearance')}</h2>

  <div class="field" role="group" aria-labelledby="theme-label">
    <p class="field__label" id="theme-label">${t('settings.theme')}</p>
    <div class="chips">
      ${choice('data-theme-choice', 'light', t('settings.light'), prefs.theme === 'light', 'sun')}
      ${choice('data-theme-choice', 'dark', t('settings.dark'), prefs.theme === 'dark', 'moon')}
      ${choice('data-theme-choice', 'system', t('settings.system'), prefs.theme === 'system', 'monitor')}
    </div>
    <p class="field__help">${t('settings.themeHelp')}</p>
  </div>

  <div class="field" role="group" aria-labelledby="lang-label">
    <p class="field__label" id="lang-label">${t('settings.language')}</p>
    <div class="chips">
      ${Object.entries(LANGUAGES).map(([code, name]) => choice('data-lang-choice', code, name, getLanguage() === code, 'languages')).join('')}
    </div>
    <p class="field__help">${t('settings.languageHelp')}</p>
  </div>
</section>`;

export const dataCard = (data) => `
<section class="card settings-card" aria-labelledby="data-title">
  <h2 class="text-h3" id="data-title">${t('settings.dataTitle')}</h2>
  <p class="text-body text-secondary">${t('settings.dataText')}</p>
  <p class="text-label" data-data-summary>${t('settings.summary', { h: data.summary.habits, c: data.summary.checkins, a: data.summary.unlocked })}</p>
  <div class="cluster">
    <button class="btn btn--secondary" type="button" data-export>${icon('download')}${t('settings.export')}</button>
    <input class="sr-only" type="file" id="import-file" accept="application/json,.json">
    <label class="btn btn--secondary" for="import-file">${icon('upload')}${t('settings.import')}</label>
  </div>
  <div class="cluster">
    <button class="btn btn--secondary" type="button" data-reset="demo">${icon('rotate-ccw')}${t('settings.demo')}</button>
    <button class="btn btn--danger-outline" type="button" data-reset="empty">${icon('trash-2')}${t('settings.clear')}</button>
  </div>
  <p class="field__help settings-message" id="data-message" role="status" hidden></p>
</section>`;
