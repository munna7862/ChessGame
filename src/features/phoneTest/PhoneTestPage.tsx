import React, { useRef, useState } from "react";
import packageInfo from "../../../package.json";
import { useFocusTrap } from "../../hooks/useFocusTrap";
import {
  createDefaultStockfishWorker,
  type IWorkerLike,
} from "../engine/StockfishWorkerBridge";
import { formatBenchmark, runEngineBenchmark } from "./engineBenchmark";
import "./PhoneTestPage.css";

export interface PhoneTestPageProps {
  readonly onClose: () => void;
  readonly createWorker?: () => IWorkerLike;
}

type Status = "idle" | "running" | "done" | "failed";

/** The test app's measuring page, opened by five taps on the version. */
export const PhoneTestPage: React.FC<PhoneTestPageProps> = ({
  onClose,
  createWorker = createDefaultStockfishWorker,
}) => {
  const [status, setStatus] = useState<Status>("idle");
  const [report, setReport] = useState("");
  const [copied, setCopied] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const runRef = useRef<HTMLButtonElement>(null);
  useFocusTrap({
    isOpen: true,
    containerRef,
    initialFocusRef: runRef,
    onEscape: onClose,
  });

  const run = async () => {
    setStatus("running");
    setCopied(false);
    try {
      const results = await runEngineBenchmark(createWorker);
      setReport(
        formatBenchmark(results, navigator.userAgent, packageInfo.version)
      );
      setStatus("done");
    } catch (error) {
      setReport(
        `The engine did not run: ${error instanceof Error ? error.message : String(error)}`
      );
      setStatus("failed");
    }
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(report);
      setCopied(true);
    } catch {
      // The report stays on the page, where a long press can copy it.
      setCopied(false);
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
          disabled={status === "running"}
        >
          {status === "running" ? "Measuring…" : "Run the measurement"}
        </button>
        {report !== "" && (
          <pre
            className="phone-test__report"
            data-testid="benchmark-report"
            role="status"
          >
            {report}
          </pre>
        )}
        <div className="phone-test__actions">
          <button
            type="button"
            className="btn-control"
            data-testid="btn-copy-benchmark"
            onClick={() => void copy()}
            disabled={status !== "done"}
          >
            {copied ? "Copied" : "Copy"}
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
