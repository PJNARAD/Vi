import { bool, defineParams, enumOf, num, str } from "../../store/params";

// Small URL schema only. No device meshes/content are loaded by the app registry.
export const telecomParams = defineParams({
  device: enumOf(["catalog", "landline"] as const, "catalog"),
  part: str("", 60),
  separation: num(0, 0, 1, 0.01),
  transparent: bool(false),
  xray: bool(false),
  labels: bool(false),
  perspective: enumOf(
    ["device", "circuit", "human", "network", "system"] as const,
    "device",
  ),
  scenario: enumOf(
    ["making", "voice", "receiving", "dtmf", "exchange", "failure"] as const,
    "making",
  ),
  failure: enumOf(
    [
      "none",
      "microphone",
      "receiver",
      "cable",
      "hook",
      "keypad",
      "ringer",
      "open",
    ] as const,
    "none",
  ),
});
