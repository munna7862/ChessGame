import React, { useEffect, useRef, useState } from "react";
import { version as appVersion } from "../../../package.json";
import { useFocusTrap } from "../../hooks/useFocusTrap";
import { readPhoneCondition } from "../../platform/phoneCondition";
import { useScreenOn } from "../phone/usePhoneEvents";
import {
  createDefaultStockfishWorker,
  type IWorkerLike,
} from "../engine/StockfishWorkerBridge";
import {
  describePhone,
  formatBenchmark,
  runEngineBenchmark,
} from "./engineBenchmark";
import {
  formatLongTest,
  loadLongTest,
  LONG_TEST_MINUTES,
  runLongTest,
  type LongTest,
} from "./longTest";
import "./PhoneTestPage.css";

export interface PhoneTestPageProps {
  readonly onClose: () => void;
  readonly createWorker?: () => IWorkerLike;
}

type Status = "idle" | "running" | "long" | "done" | "failed";

/** The test app's measuring page, opened by five taps on the version. */
export const PhoneTestPage: React.FC<PhoneTestPageProps> = ({
  onClose,
  createWorker = createDefaultStockfishWorker,
}) => {
  const [status, setStatus] = useState<Status>("idle");
  const [report, setReport] = useState("");
  const [hasLastLongTest] = useState(() => loadLongTest() !== null);
  useScreenOn(status === "long");
  const [copyResult, setCopyResult] = useState<"" | "copied" | "failed">("");
  const measurementRef = useRef<AbortController | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const runRef = useRef<HTMLButtonElement>(null);
  useFocusTrap({
    isOpen: true,
    containerRef,
    initialFocusRef: runRef,
    onEscape: onClose,
  });

  // Closing ends the engine, so it cannot slow the game or a second run.
  useEffect(() => () => measurementRef.current?.abort(), []);

  const run = async () => {
    const measurement = new AbortController();
    measurementRef.current = measurement;
    setStatus("running");
    setCopyResult("");
    try {
      const results = await runEngineBenchmark(createWorker, {
        signal: measurement.signal,
      });
      const info = await describePhone();
      if (measurement.signal.aborted) return;
      setReport(formatBenchmark(results, info, appVersion));
      setStatus("done");
    } catch (error) {
      if (measurement.signal.aborted) return;
      setReport(
        `The engine did not run: ${error instanceof Error ? error.message : String(error)}`
      );
      setStatus("failed");
    }
  };

  const showLongTest = async (test: LongTest, isRunning = false) => {
    setReport(
      formatLongTest(test, await describePhone(), appVersion, isRunning)
    );
    setStatus(isRunning ? "long" : "done");
  };

  const runLong = async () => {
    const measurement = new AbortController();
    measurementRef.current = measurement;
    setStatus("long");
    setCopyResult("");
    setReport("");
    const test = await runLongTest(createWorker, {
      readCondition: readPhoneCondition,
      signal: measurement.signal,
      onMinute: (sofar) => {
        if (sofar.state === "running" && !measurement.signal.aborted) {
          void showLongTest(sofar, true);
        }
      },
    });
    if (!measurement.signal.aborted) await showLongTest(test);
  };

  const isBusy = status === "running" || status === "long";

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(report);
      setCopyResult("copied");
    } catch {
      setCopyResult("failed");
    }
  };

  return (
    <div className="phone-test-backdrop">
      <div
        ref={containerRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="phone-test-title"
        className="phone-test"
        data-testid="phone-test-page"
      >
        <h2 id="phone-test-title">Engine speed on this phone</h2>
        <p>
          Runs three positions to depth 14. It takes a few seconds, up to 30 on
          a slow phone.
        </p>
        <button
          ref={runRef}
          type="button"
          className="btn-control btn-control--accent"
          data-testid="btn-run-benchmark"
          onClick={() => void run()}
          disabled={isBusy}
        >
          {status === "running" ? "Measuring…" : "Run the measurement"}
        </button>
        <p>
          The long test analyses for {LONG_TEST_MINUTES} minutes and notes
          speed, battery, heat and memory. Leave the phone unplugged and this
          page open. Closing it stops the test.
        </p>
        <button
          type="button"
          className="btn-control"
          data-testid="btn-run-long-test"
          onClick={() => void runLong()}
          disabled={isBusy}
        >
          {status === "long" ? "Testing…" : "Run the long test"}
        </button>
        {hasLastLongTest && !isBusy && (
          <button
            type="button"
            className="btn-control"
            data-testid="btn-last-long-test"
            onClick={() => {
              const last = loadLongTest();
              if (last) void showLongTest(last);
            }}
          >
            Show the last long test
          </button>
        )}
        {report !== "" && (
          <pre
            className="phone-test__report"
            data-testid="benchmark-report"
            role="status"
          >
            {report}
          </pre>
        )}
        {copyResult === "failed" && (
          <p role="alert">
            Copying failed. Press and hold the text above to copy it.
          </p>
        )}
        <div className="phone-test__actions">
          <button
            type="button"
            className="btn-control"
            data-testid="btn-copy-benchmark"
            onClick={() => void copy()}
            disabled={status !== "done"}
          >
            {copyResult === "copied" ? "Copied" : "Copy"}
          </button>
          <button
            type="button"
            className="btn-control"
            data-testid="btn-close-phone-test"
            onClick={onClose}
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

export default PhoneTestPage;
