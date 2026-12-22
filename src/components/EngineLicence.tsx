import React, { useState } from "react";

const LICENCE_FILE = "/vendor/stockfish/Copying.txt";

/**
 * What the GPL asks of an app that ships Stockfish (P14-S06): its licence, in
 * full, and where to get its source. The text is a file of the app, so it
 * opens without a network.
 */
export const EngineLicence: React.FC = () => {
  const [text, setText] = useState<string | null>(null);
  const [hasFailed, setHasFailed] = useState(false);

  const load = async () => {
    if (text !== null) return;
    setHasFailed(false);
    try {
      const response = await fetch(LICENCE_FILE);
      if (!response.ok) throw new Error(String(response.status));
      setText(await response.text());
    } catch {
      setHasFailed(true);
    }
  };

  return (
    <section className="engine-licence" data-testid="engine-licence">
      <p className="about-modal__credit">
        The engine is Stockfish 19 Lite, by the Stockfish developers, in Nathan
        Rugg&apos;s stockfish.js 19.0.2, under the GNU General Public License
        version 3. Its source is at{" "}
        <span className="engine-licence__address">
          github.com/nmrugg/stockfish.js
        </span>
        . It comes with no warranty.
      </p>
      <details
        onToggle={(e) => {
          if (e.currentTarget.open) void load();
        }}
      >
        <summary data-testid="btn-engine-licence">Read the licence</summary>
        {hasFailed && <p role="alert">The licence could not be opened.</p>}
        {text !== null && (
          <pre
            className="engine-licence__text"
            data-testid="engine-licence-text"
            tabIndex={0}
            aria-label="GNU General Public License, version 3"
          >
            {text}
          </pre>
        )}
      </details>
    </section>
  );
};
