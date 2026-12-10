import { describe, expect, it } from "vite-plus/test";
import { stackOffsets } from "./stack-notes";

describe("stackOffsets", () => {
  it("leaves notes that already clear each other in place", () => {
    expect(
      stackOffsets(
        [
          { top: 0, height: 50 },
          { top: 100, height: 50 },
        ],
        8,
      ),
    ).toEqual([0, 0]);
  });

  it("pushes an overlapping note below its predecessor plus the gap", () => {
    expect(
      stackOffsets(
        [
          { top: 0, height: 50 },
          { top: 20, height: 50 },
        ],
        8,
      ),
    ).toEqual([0, 38]);
  });

  it("cascades shifts through a run of notes on neighbouring lines", () => {
    // Third note would clear the *unshifted* second one (ends at 70), but
    // not the shifted one (ends at 108).
    expect(
      stackOffsets(
        [
          { top: 0, height: 50 },
          { top: 20, height: 50 },
          { top: 80, height: 10 },
        ],
        8,
      ),
    ).toEqual([0, 38, 36]);
  });

  it("enforces the gap for notes that merely touch", () => {
    expect(
      stackOffsets(
        [
          { top: 0, height: 50 },
          { top: 50, height: 10 },
        ],
        8,
      ),
    ).toEqual([0, 8]);
  });
});
