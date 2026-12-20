import React from "react";
import type { CSSProperties } from "react";
import type { PieceType } from "../../domain/chess/types";
import type { PieceSet } from "../../domain/persistence/schema";
import {
  PIECE_SET_SVG_MAP,
  STANDARD_PIECE_SVG_MAP,
} from "../board/assets/pieceSvgMap";
import { sortCapturedPieces } from "./moveHistoryUtils";
import "./CapturedPiecesView.css";

export interface CapturedPiecesViewProps {
  readonly capturedPieces: readonly PieceType[];
  readonly capturingColor: "w" | "b";
  readonly pieceSet?: PieceSet | undefined;
  readonly materialAdvantage?: number | undefined;
  readonly className?: string | undefined;
  readonly testId?: string | undefined;
}

export const CapturedPiecesView: React.FC<CapturedPiecesViewProps> = ({
  capturedPieces,
  capturingColor,
  pieceSet = "standard",
  materialAdvantage,
  className = "",
  testId,
}) => {
  if (capturedPieces.length === 0 && !materialAdvantage) {
    return null;
  }

  const sortedPieces = sortCapturedPieces(capturedPieces);
  // The captured pieces belong to the opponent's color
  const pieceColor = capturingColor === "w" ? "b" : "w";
  const defaultTestId = testId ?? `captured-tray-${capturingColor}`;

  return (
    <div
      className={`captured-pieces-tray ${className}`}
      data-testid={defaultTestId}
      aria-label={`${
        capturingColor === "w" ? "White" : "Black"
      } captured pieces`}
    >
      <div
        className="captured-pieces-tray__list"
        // Half the pieces, rounded up: a player panel wraps them onto at
        // most two rows (PlayerPanel.css).
        style={
          {
            "--captured-columns": Math.ceil(sortedPieces.length / 2),
          } as CSSProperties
        }
      >
        {sortedPieces.map((piece, idx) => {
          const SvgPiece =
            PIECE_SET_SVG_MAP[pieceSet]?.[pieceColor]?.[piece] ??
            STANDARD_PIECE_SVG_MAP[pieceColor]?.[piece];

          return (
            <span
              key={`${piece}-${idx}`}
              className={`captured-pieces-tray__glyph captured-pieces-tray__glyph--${pieceColor}`}
              data-testid={`captured-piece-${piece}`}
              data-piece-set={pieceSet}
              title={`Captured ${piece.toUpperCase()}`}
            >
              <SvgPiece className="captured-pieces-tray__svg" />
            </span>
          );
        })}
      </div>

      {materialAdvantage !== undefined && materialAdvantage > 0 && (
        <span
          className="captured-pieces-tray__advantage"
          data-testid={
            testId
              ? `${testId}-advantage`
              : `material-advantage-${capturingColor}`
          }
          title={`${
            capturingColor === "w" ? "White" : "Black"
          } has +${materialAdvantage} material advantage`}
        >
          +{materialAdvantage}
        </span>
      )}
    </div>
  );
};
