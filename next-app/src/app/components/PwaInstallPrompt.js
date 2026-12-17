"use client";

import { useEffect, useState } from "react";

const DISMISS_KEY = "avasia-pwa-install-dismissed";

export default function PwaInstallPrompt() {
  const [installEvent, setInstallEvent] = useState(null);
  const [show, setShow] = useState(false);

  useEffect(() => {
    const isStandalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      window.navigator.standalone === true;
    const isAndroid = /Android/i.test(window.navigator.userAgent);

    if (!isAndroid || isStandalone || sessionStorage.getItem(DISMISS_KEY)) return;

    function handleBeforeInstall(event) {
      event.preventDefault();
      setInstallEvent(event);
      setShow(true);
    }

    function handleInstalled() {
      setShow(false);
      setInstallEvent(null);
    }

    window.addEventListener("beforeinstallprompt", handleBeforeInstall);
    window.addEventListener("appinstalled", handleInstalled);

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
      window.removeEventListener("appinstalled", handleInstalled);
    };
  }, []);

  function dismiss() {
    sessionStorage.setItem(DISMISS_KEY, "1");
    setShow(false);
  }

  async function install() {
    if (!installEvent) return;
    await installEvent.prompt();
    await installEvent.userChoice;
    setInstallEvent(null);
    setShow(false);
  }

  if (!show) return null;

  return (
    <div className="pwa-dialog-backdrop" role="presentation">
      <section
        aria-labelledby="pwa-dialog-title"
        aria-modal="true"
        className="pwa-dialog"
        role="dialog"
      >
        <button
          aria-label="Close install prompt"
          className="pwa-dialog-close"
          onClick={dismiss}
          type="button"
        >
          ×
        </button>
        <span aria-hidden="true" className="pwa-dialog-icon">A</span>
        <p className="eyebrow">AVASIA ON YOUR PHONE</p>
        <h2 id="pwa-dialog-title">Install Avasia?</h2>
        <p className="pwa-dialog-copy">
          Add Avasia to your home screen for quick, app-like access.
        </p>
        <div className="pwa-dialog-actions">
          <button className="button button-primary" onClick={install} type="button">
            Install
          </button>
          <button className="button button-outline" onClick={dismiss} type="button">
            Not now
          </button>
        </div>
      </section>
    </div>
  );
}
