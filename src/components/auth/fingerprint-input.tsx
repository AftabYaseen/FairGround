"use client";

import { useEffect, useState } from "react";

const START_EVENTS = ["focusin", "pointerdown", "keydown", "touchstart"] as const;

/**
 * Hidden form field filled with the open-source FingerprintJS visitor id.
 *
 * Collecting the fingerprint is CPU heavy (canvas, audio, fonts), so it starts on the visitor's
 * first interaction instead of during page load. Anyone filling in the form interacts long
 * before they can submit it. If the library fails to load (blockers, old browsers) the field
 * stays empty and the form still works: the server treats it as optional.
 */
export function FingerprintInput({ name = "device_fingerprint" }: { name?: string }) {
  const [value, setValue] = useState("");

  useEffect(() => {
    let cancelled = false;
    let started = false;

    const collect = async () => {
      if (started) return;
      started = true;
      removeListeners();
      try {
        const FingerprintJS = (await import("@fingerprintjs/fingerprintjs")).default;
        // monitoring: false stops the library's install-statistics request to a third party.
        const agent = await FingerprintJS.load({ monitoring: false });
        const result = await agent.get();
        if (!cancelled) setValue(result.visitorId);
      } catch (err) {
        console.warn("[fingerprint] unavailable:", err);
      }
    };
    const onInteract = () => void collect();
    function removeListeners() {
      for (const e of START_EVENTS) document.removeEventListener(e, onInteract, true);
    }

    for (const e of START_EVENTS) document.addEventListener(e, onInteract, { capture: true, passive: true });
    return () => {
      cancelled = true;
      removeListeners();
    };
  }, []);

  return <input type="hidden" name={name} value={value} readOnly />;
}
