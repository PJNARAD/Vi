import { useStore } from "zustand";
import { Pause, Play } from "lucide-react";
import type { Clock } from "../../store/clock";

/** Essential transport; the full scrubber and advanced transport live in a panel. */
export function ExplorerPlayback({
  clock,
  label = "simulation",
}: {
  clock: Clock;
  label?: string;
}) {
  const playing = useStore(clock, (s) => s.playing);
  return (
    <button
      type="button"
      className="explorer-tool"
      aria-label={`${playing ? "Pause" : "Play"} ${label}`}
      title={`${playing ? "Pause" : "Play"} ${label}`}
      onClick={() => clock.getState().toggle()}
    >
      {playing ? (
        <Pause size={17} aria-hidden />
      ) : (
        <Play size={17} aria-hidden />
      )}
    </button>
  );
}
