import type { DeviceRegistration } from "./types";

export const DEVICES: DeviceRegistration[] = [
  {
    id: "landline",
    title: "Landline Telephone",
    era: "01 / ANALOG",
    status: "available",
    description:
      "From a carbon-era idea to an electronic push-button instrument. Follow copper, current and conversation.",
    roadmap: [],
    load: async () => {
      const [{ landline }, { LandlineExplorer }] = await Promise.all([
        import("../devices/landline/definition"),
        import("../devices/landline/LandlineExplorer"),
      ]);
      return { definition: landline, Explorer: LandlineExplorer };
    },
  },
  {
    id: "3g",
    title: "3G Mobile Phone",
    era: "02 / UMTS",
    status: "planned",
    description: "The leap from a copper pair to a radio access network.",
    roadmap: [
      "SIM & battery",
      "RF transceiver & baseband",
      "UMTS / WCDMA",
      "Node B → RNC → core",
    ],
  },
  {
    id: "4g",
    title: "4G Smartphone",
    era: "03 / LTE",
    status: "planned",
    description: "An all-IP network meets a computer in your pocket.",
    roadmap: [
      "SoC, GPU & LTE modem",
      "RF front end & antennas",
      "Cameras, sensors & PMIC",
      "EPC & VoLTE",
    ],
  },
  {
    id: "5g",
    title: "5G Smartphone",
    era: "04 / NR",
    status: "planned",
    description: "Antenna arrays, beamforming and a new network core.",
    roadmap: [
      "MIMO & beamforming",
      "Sub-6 GHz / optional mmWave",
      "Thermal management",
      "gNodeB, 5G Core, SA / NSA",
    ],
  },
];
