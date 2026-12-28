(function () {
  'use strict';

  const CONSENT_VERSION = 2;
  const GTM_ID = window.FG_GTM_ID || 'GTM-5DVGRHB2';
  let gtmLoaded = false;

  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  window.gtag = window.gtag || gtag;

  // Google Consent Mode defaults: no analytics/advertising before a choice.
  window.gtag('consent', 'default', {
    analytics_storage: 'denied',
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
    functionality_storage: 'granted',
    security_storage: 'granted',
    wait_for_update: 500
  });

  function loadGtm() {
    if (gtmLoaded || !GTM_ID) return;
    gtmLoaded = true;
    window.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtm.js?id=' + encodeURIComponent(GTM_ID);
    document.head.appendChild(script);
  }

  // Update 48 §10.4 (08.11.2026): Der Lader für Google Maps/Places ist entfernt. Die Datenschutzerklärung (Abschnitt 14) sagt,
  // dass Google Maps nicht eingebunden ist; das bleibt so, auch wenn jemand einen Schlüssel einträgt.

  function accepted(category) {
    return Boolean(window.CookieConsent && window.CookieConsent.acceptedCategory(category));
  }

  function decorateConsent() {
    const title = document.querySelector('.cm__title');
    if (!title || title.querySelector('.fg-consent-logo')) return;
    const img = document.createElement('img');
    // gleiches Logo, 160 px statt 1024 px (5 KB statt 235 KB, angezeigt werden höchstens 72 px)
    img.src = '/images/logo/fg-logo-gold-160.webp';
    img.width = 160;
    img.height = 160;
    img.alt = 'Fischer & Geserich Real Estate';
    img.className = 'fg-consent-logo';
    title.prepend(img);
  }

  function applyConsent() {
    const analytics = accepted('analytics');
    const marketing = accepted('marketing');
    const external = accepted('external');

    window.gtag('consent', 'update', {
      analytics_storage: analytics ? 'granted' : 'denied',
      ad_storage: marketing ? 'granted' : 'denied',
      ad_user_data: marketing ? 'granted' : 'denied',
      ad_personalization: marketing ? 'granted' : 'denied'
    });

    // GTM itself is not requested before statistics/marketing consent.
    if (analytics || marketing) loadGtm();

    document.dispatchEvent(new CustomEvent('fg:consentchange', {
      detail: { analytics, marketing, external }
    }));
  }

  function start() {
    if (!window.CookieConsent) {
      window.setTimeout(start, 50);
      return;
    }

    window.CookieConsent.run({
      revision: CONSENT_VERSION,
      autoShow: true,
      disablePageInteraction: false,
      cookie: {
        name: 'fg_consent',
        expiresAfterDays: 182,
        sameSite: 'Lax',
        secure: location.protocol === 'https:'
      },
      categories: {
        necessary: { enabled: true, readOnly: true },
        analytics: { autoClear: { cookies: [{ name: /^_ga/ }] } },
        marketing: { autoClear: { cookies: [{ name: /^_fbp$/ }, { name: /^_gcl/ }] } },
        external: {}
      },
      onModalReady: decorateConsent,
      onModalShow: decorateConsent,
      onFirstConsent: applyConsent,
      onConsent: applyConsent,
      onChange: applyConsent,
      language: {
        default: document.documentElement.lang === 'en' ? 'en' : 'de', // Update 136: Hinweis in der Sprache der Seite
        translations: {
          de: {
            consentModal: {
              title: 'Ihre Privatsphäre bei F&G',
              description: 'Diese Website ist sofort nutzbar. Notwendige Funktionen sind immer aktiv. Statistik, Marketing und externe Medien laden wir nur nach Ihrer freiwilligen Einwilligung.',
              acceptAllBtn: 'Alle akzeptieren',
              acceptNecessaryBtn: 'Nur notwendige',
              showPreferencesBtn: 'Einstellungen'
            },
            preferencesModal: {
              title: 'Datenschutz-Einstellungen',
              acceptAllBtn: 'Alle akzeptieren',
              acceptNecessaryBtn: 'Nur notwendige',
              savePreferencesBtn: 'Auswahl speichern',
              closeIconLabel: 'Schließen',
              sections: [
                { title: 'Einwilligung verwalten', description: 'Ihre Auswahl können Sie jederzeit über „Cookie-Einstellungen“ im Seitenfuß ändern oder widerrufen.' },
                { title: 'Notwendig', description: 'Erforderlich für Darstellung, Navigation, Formulare und Rechner. Diese Kategorie kann nicht deaktiviert werden.', linkedCategory: 'necessary' },
                { title: 'Statistik', description: 'Google Tag Manager und darüber eingebundene Statistikdienste wie Google Analytics werden erst nach Ihrer Einwilligung geladen.', linkedCategory: 'analytics' },
                { title: 'Marketing', description: 'Dienste zur Messung und Optimierung von Werbekampagnen werden erst nach Ihrer Einwilligung geladen.', linkedCategory: 'marketing' },
                { title: 'Externe Medien', description: 'Der Finanzierungsrechner des Baufi-Partnerportals (Vorgangshub GmbH) auf unserer Seite zur Finanzierungsberatung wird erst nach Ihrer Einwilligung geladen. Dabei gehen Ihre IP-Adresse und Ihre Eingaben im Rechner an baufi-partnerportal.de.', linkedCategory: 'external' },
                { title: 'Weitere Informationen', description: 'Details finden Sie in unserer <a href="/datenschutz">Datenschutzerklärung</a>.' }
              ]
            }
          },
          en: {
            consentModal: {
              title: 'Your privacy at F&G',
              description: 'You can use this website right away. Necessary functions are always active. We load statistics, marketing and external media only if you agree.',
              acceptAllBtn: 'Accept all',
              acceptNecessaryBtn: 'Only necessary',
              showPreferencesBtn: 'Settings'
            },
            preferencesModal: {
              title: 'Privacy settings',
              acceptAllBtn: 'Accept all',
              acceptNecessaryBtn: 'Only necessary',
              savePreferencesBtn: 'Save selection',
              closeIconLabel: 'Close',
              sections: [
                { title: 'Manage your consent', description: 'You can change or withdraw your choice at any time under “Cookie settings” at the bottom of the page.' },
                { title: 'Necessary', description: 'Needed for the display, menu, forms and calculators. You cannot switch this category off.', linkedCategory: 'necessary' },
                { title: 'Statistics', description: 'Google Tag Manager and statistics services such as Google Analytics load only after you agree.', linkedCategory: 'analytics' },
                { title: 'Marketing', description: 'Services that measure and improve our ads load only after you agree.', linkedCategory: 'marketing' },
                { title: 'External media', description: 'The mortgage calculator of the Baufi partner portal (Vorgangshub GmbH) on our German mortgage page loads only after you agree. Your IP address and your entries in that calculator then go to baufi-partnerportal.de.', linkedCategory: 'external' },
                { title: 'More information', description: 'You can read the details in our <a href="/datenschutz" hreflang="de">privacy policy (in German)</a>.' }
              ]
            }
          }
        }
      },
      guiOptions: {
        // Update 64 A3: ab 1024 px eine kompakte Karte unten links (Knöpfe untereinander, Breite und Abstand in consent-manager.css);
        // darunter bleibt alles wie bisher (Handy: schmaler Balken, Update 57 §5).
        consentModal: window.matchMedia && window.matchMedia('(min-width: 1024px)').matches
          ? { layout: 'box', position: 'bottom left', equalWeightButtons: true, flipButtons: false }
          : { layout: 'box wide', position: 'bottom center', equalWeightButtons: true, flipButtons: false },
        preferencesModal: { layout: 'box', position: 'right', equalWeightButtons: true, flipButtons: false }
      }
    });
  }

  document.addEventListener('click', function (event) {
    const button = event.target.closest('[data-open-consent]');
    if (!button) return;
    event.preventDefault();
    window.CookieConsent && window.CookieConsent.showPreferences();
  });

  // Update 33 §2.2: Klicks auf Telefon, E-Mail und Terminbuchung als GA4-Ereignis, nur mit Statistik-Einwilligung.
  // send_to ist nötig: ohne send_to verwirft der Google-Tag im GTM-Container gtag-Ereignisse (live geprüft 04.11.2026).
  const GA4_ID = 'G-7GNF8PH36F';
  document.addEventListener('click', function (event) {
    const link = event.target.closest && event.target.closest('a[href]');
    if (!link || !accepted('analytics')) return;
    const href = link.getAttribute('href') || '';
    // Keine vollständigen Nummern oder Adressen an GA4: nur ein kurzes Kennzeichen des Ziels.
    let name = '';
    let target = '';
    if (/^tel:/i.test(href)) {
      name = 'phone_click';
      target = 'nr_' + href.replace(/\D/g, '').slice(-4);
    } else if (/^mailto:/i.test(href)) {
      name = 'email_click';
      target = href.replace(/^mailto:/i, '').split('@')[0].slice(0, 40);
    } else if (/bookwithme/i.test(href)) {
      name = 'booking_click';
      target = /CHqdXdox7UqN08gNHOu7dw2/.test(href) ? 'erstgespraech'
        : /E3HmmWlWKECvphgdD7qQqg2/.test(href) ? 'finanzierungsberatung' : 'andere';
    }
    // Update 117 A2: WhatsApp (sobald es den Link gibt) und die Seite, auf der geklickt wurde
    if (/^https?:\/\/(wa\.me|api\.whatsapp\.com)\//i.test(href)) { name = 'whatsapp_click'; target = 'whatsapp'; }
    if (!name) return;
    window.gtag('event', name, { send_to: GA4_ID, link_target: target, seite: location.pathname.slice(0, 80) });
  }, true);

  start();
})();
