import React, { useState } from "react";

interface LicenceTextProps {
  readonly id: string;
  readonly summary: string;
  readonly label: string;
  /** A file of the app, so it opens without a network. */
  readonly file: string;
}

const LicenceText: React.FC<LicenceTextProps> = ({
  id,
  summary,
  label,
  file,
}) => {
  const [text, setText] = useState<string | null>(null);
  const [hasFailed, setHasFailed] = useState(false);

  const load = async () => {
    if (text !== null) return;
    setHasFailed(false);
    try {
      const response = await fetch(file);
      if (!response.ok) throw new Error(String(response.status));
      setText(await response.text());
    } catch {
      setHasFailed(true);
    }
  };

  return (
    <details
      onToggle={(e) => {
        if (e.currentTarget.open) void load();
      }}
    >
      <summary data-testid={`btn-${id}`}>{summary}</summary>
      {hasFailed && <p role="alert">The text could not be opened.</p>}
      {text !== null && (
        <pre
          className="licences__text"
          data-testid={`${id}-text`}
          tabIndex={0}
          aria-label={label}
        >
          {text}
        </pre>
      )}
    </details>
  );
};

/**
 * What the licences ask of an app that is given to people (P14-S06): ChessForge
 * and Stockfish are both under the GPL, so their licence in full, where to get
 * the source and that there is no warranty; and the notices of everything else.
 */
export const Licences: React.FC = () => (
  <section className="licences" data-testid="licences">
    <p className="about-modal__credit">
      Copyright © 2026 ChessForge Team. ChessForge is free software under the
      GNU General Public License version 3. You may share and change it under
      that licence. It comes with no warranty. Its source is at{" "}
      <span className="licences__address">github.com/munna7862/ChessGame</span>.
    </p>
    <p className="about-modal__credit">
      The engine is Stockfish 19 Lite, by the Stockfish developers, in Nathan
      Rugg&apos;s stockfish.js 19.0.2, under the same licence. Its source is at{" "}
      <span className="licences__address">github.com/nmrugg/stockfish.js</span>.
    </p>
    <LicenceText
      id="gpl"
      summary="Read the licence"
      label="GNU General Public License, version 3"
      file="/vendor/stockfish/Copying.txt"
    />
    <LicenceText
      id="third-party"
      summary="Other software in ChessForge"
      label="Notices of other software in ChessForge"
      file="/licences/third-party.txt"
    />
  </section>
);
