import type { ComponentType } from "react";
import type { V3 } from "../../shared/mapping";

export type Level = "beginner" | "intermediate" | "advanced";
export type Perspective = "device" | "circuit" | "human" | "network" | "system";
export type ScenarioId =
  "making" | "voice" | "receiving" | "dtmf" | "exchange" | "failure";
export type Category =
  | "Enclosure"
  | "Mechanics"
  | "Transducers"
  | "Electronics"
  | "Connections"
  | "Controls"
  | "Functional blocks";
export type Shape =
  | "shell"
  | "deck"
  | "handset"
  | "key"
  | "button"
  | "board"
  | "matrix"
  | "ic"
  | "resistor"
  | "capacitor"
  | "diode"
  | "transistor"
  | "disc"
  | "capsule"
  | "coil"
  | "cable"
  | "connector"
  | "screw"
  | "mount"
  | "grille"
  | "traces"
  | "block";
export interface Reference {
  id: string;
  title: string;
  url: string;
  scope: string;
}
export interface ComponentLesson {
  definition: string;
  construction: string;
  materials: string;
  structure: string;
  principle: string;
  electrical: string;
  io: string;
  role: string;
  equation: string;
  failures: string;
  removed: string;
  applications: string;
  levels: Record<Level, string>;
  references: string[];
}
export interface DeviceComponent {
  id: string;
  name: string;
  designator: string;
  category: Category;
  shape: Shape;
  parent?: string;
  physical: boolean;
  host?: string;
  position: V3;
  size: V3;
  explode: V3;
  color: string;
  location: string;
  lesson: ComponentLesson;
  symbol: string;
  digit?: string;
  function?: "redial" | "flash" | "mute";
}
export type ConnectionKind =
  "speech" | "power" | "control" | "ring" | "mechanical";
export interface Connection {
  id: string;
  from: string;
  to: string;
  kind: ConnectionKind;
  explanation: string;
}
export interface SignalPath {
  id: string;
  name: string;
  components: string[];
  kind: ConnectionKind;
}
export interface NetworkNode {
  id: string;
  name: string;
  detail: string;
  componentId?: string;
}
export interface Scenario {
  id: ScenarioId;
  title: string;
  summary: string;
  duration: number;
  timeline: { at: number; action: CallEvent }[];
  steps: { title: string; body: string; components: string[] }[];
}
export type FailureId =
  | "none"
  | "microphone"
  | "receiver"
  | "cable"
  | "hook"
  | "keypad"
  | "ringer"
  | "open";
export interface Failure {
  id: FailureId;
  title: string;
  component: string;
  explanation: string;
}
export interface DeviceDefinition {
  id: string;
  name: string;
  subtitle: string;
  description: string;
  components: DeviceComponent[];
  connections: Connection[];
  paths: SignalPath[];
  network: NetworkNode[];
  scenarios: Scenario[];
  failures: Failure[];
  references: Reference[];
  limitations: string[];
  modelLicense: string;
}
export interface DeviceBundle {
  definition: DeviceDefinition;
  Explorer: ComponentType<{ definition: DeviceDefinition; onExit(): void }>;
}
export interface DeviceRegistration {
  id: string;
  title: string;
  era: string;
  description: string;
  status: "available" | "planned";
  roadmap: string[];
  load?: () => Promise<DeviceBundle>;
}
export type CallPhase =
  | "on-hook"
  | "dial-tone"
  | "dialling"
  | "routing"
  | "ringing"
  | "connected"
  | "incoming";
export interface CallState {
  phase: CallPhase;
  digits: string;
  key: string;
  offHook: boolean;
  notice: string;
  muted: boolean;
}
export type CallEvent =
  | {
      type:
        | "lift"
        | "hangup"
        | "route"
        | "ring"
        | "answer"
        | "incoming"
        | "clear"
        | "mute";
    }
  | { type: "digit"; digit: string };
