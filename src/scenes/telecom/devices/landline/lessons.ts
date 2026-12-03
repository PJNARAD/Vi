import type {
  ComponentLesson,
  DeviceComponent,
  Reference,
} from "../../engine/types";

export const references: Reference[] = [
  {
    id: "q23",
    title: "ITU-T Q.23 — Technical features of push-button telephone sets",
    url: "https://www.itu.int/rec/T-REC-Q.23/en",
    scope:
      "Nominal DTMF frequency groups and push-button signalling. The lab does not implement all transmitter tolerances.",
  },
  {
    id: "q24",
    title: "ITU-T Q.24 — Multifrequency push-button signal reception",
    url: "https://www.itu.int/rec/T-REC-Q.24/en",
    scope:
      "Receiver requirements; our correlation detector is an explanation, not a standards-certified decoder.",
  },
  {
    id: "speech",
    title:
      "Philips TEA1062 / TEA1062A — manufacturer data sheet, 3 Sep 1997 (archive)",
    url: "https://www.rcscomponents.kiev.ua/datasheets/datasheet_tea1062.pdf",
    scope:
      "Speech amplifiers, line-derived power, DTMF injection, sidetone balance and polarity guard. Functional inspiration, not a reproduced circuit.",
  },
  {
    id: "ringer",
    title:
      "STMicroelectronics LS1240 — Electronic two-tone ringer (manufacturer PDF via DigiKey)",
    url: "https://media.digikey.com/pdf/Data%20Sheets/ST%20Microelectronics%20PDFS/ls1240.pdf",
    scope:
      "AC-ring-powered electronic ringer, rectification, piezo or dynamic transducer; no mechanical bell transformer is required.",
  },
  {
    id: "decoder",
    title: "Microsemi MT8870D — Integrated DTMF receiver",
    url: "https://www.microsemi.com/product-directory/dtmf-dual-tone-multiple-frequency-receivers/4317-mt8870d",
    scope:
      "Band splitting, tone-pair recognition and digital output. A decoder belongs at the receiving system, not necessarily inside this telephone.",
  },
  {
    id: "dc",
    title: "All About Circuits — Lessons in Electric Circuits, DC",
    url: "https://www.allaboutcircuits.com/textbook/direct-current/",
    scope:
      "Ohm’s law, Kirchhoff’s laws, semiconductor devices and elementary component models.",
  },
  {
    id: "ac",
    title: "All About Circuits — Lessons in Electric Circuits, AC",
    url: "https://www.allaboutcircuits.com/textbook/alternating-current/",
    scope:
      "Reactance, impedance, filters, superposition, transformers and AC signals.",
  },
];
interface Profile {
  definition: string;
  construction: string;
  materials: string;
  structure: string;
  principle: string;
  electrical: string;
  io: string;
  equation: string;
  failures: string;
  removed: string;
  applications: string;
  references: string[];
}
const P: Record<string, Profile> = {
  shell: {
    definition:
      "A structural cover that protects the instrument and establishes its acoustic and mechanical geometry.",
    construction:
      "Moulded halves with mating lips, mounting bosses and apertures. This procedural shell is a representative shape, not a manufacturing drawing.",
    materials:
      "Commonly ABS or a comparable mouldable insulating polymer; the selected model uses an ivory polymer finish.",
    structure:
      "Ribs and bosses support the board and contact mechanism. Upper and lower shells separate along a service seam.",
    principle:
      "Mechanical loads are distributed into the casing rather than into solder joints. Openings admit sound without exposing electrical conductors.",
    electrical:
      "Not an electrical circuit node. Insulation, creepage, fire and impact requirements are not evaluated here.",
    io: "Mechanical force and acoustic pressure; no intended conductive signal path.",
    equation: String.raw`F=kx\quad\text{(small elastic displacement model only)}`,
    failures:
      "Cracked bosses, damaged cable strain relief, blocked acoustic holes and contamination.",
    removed:
      "The simulated circuit can still function, but the assembly loses protection and acoustic/mechanical support. Real equipment must not be operated exposed.",
    applications:
      "Appliance enclosures and acoustically controlled sensor packaging.",
    references: ["dc"],
  },
  key: {
    definition:
      "A user-operated key that closes a particular row–column contact combination.",
    construction:
      "A moulded cap presses a compliant silicone dome with a conductive contact beneath.",
    materials:
      "Polymer cap, silicone elastomer and carbon-filled contact; PCB contacts may be carbon or plated copper.",
    structure:
      "The key stem aligns over two separated contact pads; the conductive pill bridges them when pressed.",
    principle:
      "The dialler scans the matrix, debounces a closure and selects two oscillators. The key itself does not generate audio.",
    electrical:
      "A passive contact with finite contact resistance; there is no universal key voltage or resistance specified for this representative set.",
    io: "Finger force in; an electrical contact closure out.",
    equation: String.raw`s(t)=A_L\sin(2\pi f_Lt)+A_H\sin(2\pi f_Ht)`,
    failures:
      "Worn carbon pill, stuck dome, contaminated contacts or a cracked matrix trace.",
    removed:
      "This particular digit or function can no longer be entered; unrelated keys can remain usable.",
    applications:
      "Matrix keyboards, remote controls and low-current human interfaces.",
    references: ["q23", "dc"],
  },
  matrix: {
    definition:
      "The contact sheet and PCB row–column network that encodes key presses.",
    construction:
      "Interleaved PCB pads lie under a silicone dome sheet. Conductive pills bridge selected row and column pads.",
    materials: "Silicone rubber, carbon contacts and copper/finished PCB pads.",
    structure:
      "Four rows and three columns provide the twelve standard subscriber keys. A fourth DTMF frequency column exists in the standard but is not fitted here.",
    principle:
      "Scanning logic drives one row at a time and samples columns; a debounce interval suppresses mechanical chatter.",
    electrical:
      "Logic levels and scan timing depend on the dialler IC. Ghosting and multiple-key rules are design-specific.",
    io: "Individual closures in; row/column states out to U2.",
    equation: String.raw`N_{keys}=N_{rows}N_{columns}=4\times3=12`,
    failures:
      "Open row disables several keys; contamination can cause leakage or false closures.",
    removed:
      "The dialler has no user digit input even if its oscillators remain powered.",
    applications: "Compact keypads and multiplexed switch arrays.",
    references: ["q23", "dc"],
  },
  microphone: {
    definition:
      "An electret microphone capsule that converts pressure variations into an electrical signal.",
    construction:
      "A thin charged diaphragm and backplate form a variable capacitor. A tiny field-effect transistor buffers its high-impedance output.",
    materials:
      "Metallised polymer diaphragm, electret dielectric, metal can and semiconductor buffer.",
    structure:
      "The acoustic port exposes the diaphragm; a two-terminal bias/output connection carries DC bias and small AC speech variations.",
    principle:
      "Sound moves the diaphragm and changes capacitance. With stored electret charge, this produces a voltage variation, buffered into the speech input.",
    electrical:
      "Needs appropriate bias and coupling; sensitivity, noise and bias requirements are capsule-specific. The lab uses normalised speech amplitude, not a measured capsule calibration.",
    io: "Acoustic pressure in; small analog electrical variations out.",
    equation: String.raw`C=\epsilon A/d,\qquad v_{mic}(t)\approx S\,p(t)`,
    failures: "Broken lead, blocked port, moisture damage or lost bias.",
    removed:
      "The far party cannot hear this user. The local earpiece and call signalling can still work.",
    applications: "Telephones, headsets, intercoms and acoustic sensing.",
    references: ["speech", "ac"],
  },
  receiver: {
    definition:
      "An electromagnetic earpiece that converts received electrical variations into pressure waves near the ear.",
    construction:
      "A coil, permanent magnet and diaphragm form an electro-acoustic motor in a compact capsule.",
    materials:
      "Copper coil, magnetic steel, permanent magnet and polymer or metal diaphragm.",
    structure:
      "The coil moves in a magnetic gap and drives the diaphragm; the handset cavity shapes its acoustic loading.",
    principle:
      "Alternating current creates a varying force. Diaphragm motion compresses and rarefies air.",
    electrical:
      "Impedance is frequency dependent, not simply DC coil resistance. No exact impedance or sensitivity is assigned to the representative capsule.",
    io: "Received electrical speech in; sound pressure out.",
    equation: String.raw`F=B\ell i,\qquad v=L\,di/dt+Ri+e_{back}`,
    failures:
      "Open coil, loose connection, damaged diaphragm or blocked acoustic openings.",
    removed:
      "This user cannot hear the far party, although outgoing speech and loop current may remain.",
    applications: "Earpieces, headphones and miniature loudspeakers.",
    references: ["speech", "ac"],
  },
  ringer: {
    definition:
      "The sound-producing transducer used to alert the user to an incoming call.",
    construction:
      "A piezoceramic disc bonded to a metal diaphragm is driven by an electronic two-tone ringer.",
    materials:
      "Piezoceramic layer, brass or steel diaphragm, electrodes and a mounting cavity.",
    structure:
      "Alternating drive bends the composite disc. Its mechanical resonance reinforces the audible alert.",
    principle:
      "The ringer IC derives energy from the incoming ringing waveform and creates an audible-frequency excitation. The low-frequency line ring is not itself the audible ringtone pitch.",
    electrical:
      "This is a piezo ringer, not a carbon-era bell. Drive voltage and resonance vary by part; no actual transducer ratings are claimed.",
    io: "Electrical ringer drive in; audible vibration out.",
    equation: String.raw`x\approx d_{piezo}V\quad\text{(small-signal approximation)}`,
    failures: "Cracked disc, detached wire or blocked sound opening.",
    removed:
      "Incoming signalling can reach the set without an audible alert. Lifting the handset can still answer.",
    applications: "Electronic ringers, buzzers and acoustic alerts.",
    references: ["ringer", "ac"],
  },
  hook: {
    definition:
      "The mechanism that reports whether the handset is resting on the cradle.",
    construction:
      "A plunger and return spring operate insulated switch contacts.",
    materials:
      "Moulded plastic plunger, spring steel and plated copper-alloy contacts.",
    structure:
      "The handset depresses the cradle actuator on-hook. Lifting it releases the mechanism and closes the speech-loop branch.",
    principle:
      "Off-hook closes a DC path across the subscriber pair. The exchange senses loop current; on-hook leaves the speech branch open while the AC-coupled ringer remains available.",
    electrical:
      "The on-hook ringer branch and off-hook speech path are different branches. Contact ratings and supervision thresholds are not inferred from the geometry.",
    io: "Handset position in; open/closed loop supervision state out.",
    equation: String.raw`I_{loop}=\begin{cases}0&\text{on-hook (ideal DC)}\\(V_s-2V_D)/R_{total}&\text{off-hook}\end{cases}`,
    failures:
      "Stuck plunger, broken spring, oxidised contacts or a solder-joint fracture.",
    removed:
      "An open hook branch prevents dial tone and outgoing speech; a stuck-closed switch would appear permanently off-hook. The failure lab models the open fault.",
    applications: "Telephone supervision and mechanically actuated interlocks.",
    references: ["speech", "dc"],
  },
  board: {
    definition:
      "The insulating substrate and patterned conductors that support and interconnect the electronic parts.",
    construction:
      "Copper foil is patterned on a laminate, drilled and finished; leads or packages are soldered to pads.",
    materials:
      "Representative FR-4 glass/epoxy laminate, copper, solder mask and solder. Older phones may use phenolic boards.",
    structure:
      "Tracks, pads and vias connect circuitry while preserving separations between nets. Our visible routing is explanatory, not fabrication-ready.",
    principle:
      "The board provides mechanical support and low-resistance interconnects. Trace geometry also introduces parasitic resistance, inductance and capacitance.",
    electrical:
      "Board dimensions and trace widths are illustrative. Safety isolation and surge withstand are not certified.",
    io: "Multiple analog, logic and supply nets; the board is not a single electrical node.",
    equation: String.raw`R_{trace}=\rho\ell/A`,
    failures:
      "Cracked track, lifted pad, corrosion, conductive contamination or cold solder joint.",
    removed:
      "Parts lose their common interconnection and mounting. The complete telephone no longer forms a connected circuit.",
    applications: "Nearly all electronic equipment.",
    references: ["dc", "speech"],
  },
  speech: {
    definition:
      "The physical speech/line IC that amplifies transmit and receive audio and helps operate the line-powered set.",
    construction:
      "A representative DIP package contains a silicon die, bond wires and lead frame.",
    materials:
      "Silicon, encapsulating epoxy, copper-alloy lead frame and plated leads.",
    structure:
      "Transmit and receive amplifiers, regulation, DTMF injection and gain-control functions share a die. The model does not expose individual transistors.",
    principle:
      "Small microphone variations modulate the line signal; received line audio is amplified for the earpiece. External networks set gains and sidetone balance.",
    electrical:
      "Inspired by the TEA1062 family, not a pin-for-pin implementation. Its datasheet shows why DC line behaviour and audio impedance must not be conflated.",
    io: "Microphone, receive and dial-tone inputs; line modulation, earpiece drive and a local supply output.",
    equation: String.raw`G_v=20\log_{10}|V_{out}/V_{in}|`,
    failures:
      "Loss of line-derived supply, IC damage, failed coupling network or incorrect external bias.",
    removed:
      "Speech transmission and reception are lost; independent incoming ring detection may remain.",
    applications: "Line-powered electronic analog telephones.",
    references: ["speech", "ac"],
  },
  dialler: {
    definition:
      "The physical dialler IC responsible for keypad scanning, digit storage/control and tone generation.",
    construction:
      "A representative CMOS IC package with input/output pins and a shared internal timing source.",
    materials: "Silicon die, insulating encapsulant and plated metal leads.",
    structure:
      "Key scanning logic, digit state, dividers and tone-summing output are functional regions of the same illustrated U2 package.",
    principle:
      "A valid key closure selects one low-group and one high-group tone. Their sum is injected into the speech/line interface during dialling.",
    electrical:
      "No exact dialler part number or supply rating is asserted. The nominal tone frequencies follow Q.23; hardware timing/twist tolerances are outside this model.",
    io: "Matrix states and local power in; DTMF audio, mute/control state out.",
    equation: String.raw`v(t)=A_L\sin(2\pi f_Lt)+A_H\sin(2\pi f_Ht)`,
    failures:
      "No scan, a stuck input, timing-source failure or loss of local supply.",
    removed:
      "Touch-tone number entry is unavailable. A previously connected speech path need not depend on this block.",
    applications: "Telephones, autodiallers and tone-controlled systems.",
    references: ["q23", "speech"],
  },
  hybrid: {
    definition:
      "A logical two-wire/four-wire separation and sidetone-balancing function, not an additional transformer fitted in this model.",
    construction:
      "An electronic transmit/receive network in U1 operates with external balancing impedances.",
    materials:
      "Semiconductor amplifier structures plus the external resistor/capacitor network.",
    structure:
      "Transmit and receive paths are separate inside the instrument but share the two-wire line. A balancing path subtracts some local transmit signal from receive.",
    principle:
      "A scaled local transmit estimate is subtracted from the received mixture. Imperfect balance leaves controlled sidetone and echo.",
    electrical:
      "A simple subtraction illustrates direction separation; actual balance depends on complex line impedance across frequency.",
    io: "Transmit and mixed two-wire signals in; line drive and separated receive signal out.",
    equation: String.raw`v_{rx}=v_{line}-k\,v_{tx}`,
    failures:
      "An open balance part can increase sidetone, reduce receive level or cause instability.",
    removed:
      "Direction separation and sidetone control deteriorate. Real implementations may integrate this with the speech network.",
    applications: "Full-duplex telephony, echo control and audio interfaces.",
    references: ["speech", "ac"],
  },
  interface: {
    definition:
      "The line termination, supervision and local-supply functions between the copper pair and the speech electronics.",
    construction:
      "A functional region of U1 and its surrounding hook, bridge, protection and passive networks.",
    materials:
      "Semiconductor circuitry with copper interconnects and discrete passives.",
    structure:
      "The DC operating path and AC speech impedance are related but distinct networks. The supply return is floating with respect to earth.",
    principle:
      "The interface draws off-hook current and couples small audio variations onto the loop without treating the battery feed as audio.",
    electrical:
      "The laboratory uses a 48 V magnitude source, 400 Ω feed and adjustable loop/set resistances as a resistive surrogate, not a verified nonlinear telephone interface.",
    io: "Two-wire DC plus AC in; local regulated supply and audio in/out.",
    equation: String.raw`I\approx\frac{V_s-2V_D}{R_{feed}+R_{loop}+R_{set}}`,
    failures:
      "Open line path, shorted clamp, failed regulation or loss of continuity.",
    removed:
      "No usable loop supervision or line-powered speech supply remains.",
    applications:
      "Analog subscriber equipment; modern exchange SLICs provide the complementary network-side functions.",
    references: ["speech", "dc"],
  },
  ringeric: {
    definition:
      "The electronic circuit that turns incoming low-frequency ringing energy into an audible alert drive.",
    construction:
      "A small IC with rectification/threshold/oscillator functions and external timing and coupling parts.",
    materials:
      "Silicon and encapsulant, with external film/ceramic capacitors and resistors.",
    structure:
      "A DC-blocking input branch stays connected on-hook. The ringer activates when sufficient ring energy is present.",
    principle:
      "An electronic ringer such as the LS1240 can generate alternating audible tones and drive a piezo element without a bell transformer.",
    electrical:
      "The demonstration shows a representative 20 Hz, 75 V RMS line ring only as a virtual waveform; frequency, voltage and cadence vary by network and country.",
    io: "AC ringing energy in; audible-frequency transducer drive out.",
    equation: String.raw`v_{ring}(t)=\sqrt2 V_{rms}\sin(2\pi f_rt)`,
    failures: "Failed input capacitor, IC damage or disconnected transducer.",
    removed:
      "The phone becomes silent on incoming calls; the speech branch can still answer.",
    applications: "Electronic telephone ringers and line-powered alerts.",
    references: ["ringer", "ac"],
  },
  resistor: {
    definition:
      "A passive element that dissipates energy and establishes current, gain or bias.",
    construction:
      "A resistive film or composition is connected between metal end caps and axial leads.",
    materials:
      "Metal or carbon film on ceramic, protective coating and tinned copper leads.",
    structure:
      "The serpentine film path establishes resistance; colour bands identify a real component’s value/tolerance, but our bands are decorative.",
    principle:
      "Voltage drives current through a resistive material; collisions convert electrical energy into heat.",
    electrical:
      "Ohm’s law is an approximation over an operating range. The displayed lab resistance is an adjustable teaching value, not this part’s measured rating.",
    io: "Voltage across the terminals; current through and heat out.",
    equation: String.raw`V=IR,\qquad P=I^2R`,
    failures: "Open film, resistance drift, overheating or fractured lead.",
    removed:
      "Its branch opens: a bias, balance or gain-setting function changes depending on its placement.",
    applications: "Biasing, current limiting, gain setting and line balance.",
    references: ["dc", "speech"],
  },
  capacitor: {
    definition:
      "A two-terminal element that stores electric-field energy and responds differently to DC and AC.",
    construction:
      "Two conductors are separated by a dielectric. The illustrated radial cans represent electrolytics; small coupling parts can be film or ceramic.",
    materials:
      "Aluminium electrodes and electrolyte or other dielectric systems, encapsulant and metal leads.",
    structure:
      "A rolled foil structure increases area in a compact body. Electrolytic parts have polarity that real circuits must respect.",
    principle:
      "Current flows while stored charge changes. A series capacitor blocks steady DC after charging but passes changing speech/ringing signals according to frequency.",
    electrical:
      "Capacitance, leakage, ESR, voltage rating and polarity all matter. No safe real ringing-voltage rating is claimed by this visual model.",
    io: "Changing terminal voltage in; charge/discharge current out.",
    equation: String.raw`i=C\,dv/dt,\quad Z_C=\frac{1}{j2\pi fC}`,
    failures:
      "Dry electrolyte, excess ESR, leakage, short circuit or open lead.",
    removed:
      "A coupling branch becomes open, or a supply loses decoupling; the symptom depends on which capacitor is removed.",
    applications: "Coupling, filtering, timing and supply decoupling.",
    references: ["ac", "speech", "ringer"],
  },
  diode: {
    definition:
      "A semiconductor junction with strongly asymmetric current–voltage behaviour.",
    construction:
      "A PN junction is sealed in a small axial glass or moulded body; a band marks the cathode.",
    materials: "Doped silicon, metal contacts, encapsulant and leads.",
    structure:
      "The depletion region acts as a potential barrier. Forward bias reduces the barrier; reverse bias normally blocks current until breakdown.",
    principle:
      "Four junctions in a bridge steer either line polarity into a consistent local supply orientation. Two junctions conduct in each direction.",
    electrical:
      "The loop lab assumes 0.7 V per conducting diode only as a teaching approximation. Actual voltage depends on current, temperature and device.",
    io: "Terminal voltage determines conduction direction and current.",
    equation: String.raw`I=I_S(e^{V_D/(nV_T)}-1)`,
    failures: "Shorted junction, open lead, excess leakage or surge damage.",
    removed:
      "One bridge conduction path is lost; behaviour may become line-polarity-dependent or completely open.",
    applications: "Rectification, polarity steering and signal limiting.",
    references: ["dc", "speech"],
  },
  transistor: {
    definition:
      "An active semiconductor device used to control a larger current with a smaller input.",
    construction:
      "A representative discrete bipolar junction transistor has emitter, base and collector regions in a three-lead package.",
    materials:
      "Doped silicon, bond wires, metal leads and polymer encapsulant.",
    structure:
      "Two junctions share a thin base; collector current depends on bias and available load voltage.",
    principle:
      "A suitable bias lets an input variation control current; in switching service it moves between cut-off and saturation.",
    electrical:
      "The lab does not solve transistor-level bias or assert β, breakdown or power ratings for this unbranded part.",
    io: "Base drive in; controlled collector current out.",
    equation: String.raw`I_C\approx\beta I_B\quad\text{(forward-active approximation)}`,
    failures: "Junction short/open, excessive leakage or thermal damage.",
    removed:
      "The illustrated control/muting branch is interrupted; its specific symptom is explained by the connected blocks.",
    applications: "Amplifiers, muting and electronic switches.",
    references: ["dc", "speech"],
  },
  protection: {
    definition:
      "A surge-limiting element intended to divert excessive transient energy away from sensitive circuitry.",
    construction:
      "The disc is a representative nonlinear protection element, used with a series protective impedance.",
    materials:
      "A metal-oxide varistor can use sintered zinc-oxide ceramic and metal electrodes; other telephones use different protectors.",
    structure:
      "Its nonlinear conduction is across the line, not in series with the audio path. Upstream surge protection may also exist in the network installation.",
    principle:
      "At normal voltage it has high impedance. During a sufficiently large transient it conducts and limits the voltage, within its energy capability.",
    electrical:
      "No trigger voltage, energy rating or safety compliance is assigned. Ringing tolerance and surge protection require validated parts and a tested design.",
    io: "Transient voltage in; shunt current and dissipated energy out.",
    equation: String.raw`E=\int v(t)i(t)\,dt`,
    failures:
      "Short after severe stress, increased leakage or loss of protection.",
    removed:
      "Normal virtual calls can work, but transient protection is absent. This is not permission to connect unprotected hardware.",
    applications:
      "Telecommunication line and power-input transient protection.",
    references: ["dc", "ringer"],
  },
  connector: {
    definition:
      "A detachable electrical interface that locates and maintains contact between conductors.",
    construction:
      "Spring contacts in an insulating housing mate with a latched modular plug or board header.",
    materials: "Insulating polymer, copper-alloy contacts and contact plating.",
    structure:
      "The line connector uses the centre pair of a representative 6-position modular interface commonly called RJ11. The handset cord uses a smaller 4-position connector.",
    principle:
      "Mechanical retention preserves low-resistance contact under normal movement. The connector name is not a guarantee of a particular installation’s wiring.",
    electrical:
      "Tip and ring are a floating line pair; the handset has separate microphone and receiver conductors. Neither is a USB or mains interface.",
    io: "Electrical continuity in/out with mechanical retention.",
    equation: String.raw`V_{contact}=I\,R_{contact}`,
    failures: "Broken latch, corrosion, bent contact or damaged solder joint.",
    removed: "The associated cable or circuit branch loses continuity.",
    applications: "Serviceable cables and modular electronic assemblies.",
    references: ["speech", "dc"],
  },
  cable: {
    definition:
      "An insulated multi-conductor link carrying electrical energy and information between assemblies.",
    construction:
      "Flexible copper strands are separated by insulation and enclosed in an outer jacket; the handset lead is coiled for extension.",
    materials:
      "Stranded copper, polymer dielectric and a flexible protective jacket.",
    structure:
      "The local loop uses two conductors. The handset cord carries separate transmitter and receiver circuits; coils in the cord are mechanical, not intentional inductors.",
    principle:
      "Small audio variations ride on circuit conductors. Resistance causes DC voltage drop; distributed capacitance and other effects shape AC attenuation.",
    electrical:
      "The physics lab represents cable loss by an adjustable dB factor and loop resistance, not a frequency-accurate distributed cable model.",
    io: "Voltage/current variations at one end; attenuated and delayed variations at the other.",
    equation: String.raw`V_{out}=V_{in}10^{-L_{dB}/20}`,
    failures:
      "Broken conductor, intermittent strain-relief fault, insulation failure or bad plug.",
    removed:
      "A broken line pair interrupts supervision, incoming ringing and conversation. A damaged handset lead can interrupt only microphone or receiver conductors.",
    applications: "Subscriber loops, handset cords and interconnect wiring.",
    references: ["ac", "speech"],
  },
  traces: {
    definition:
      "The copper track group that carries a named signal or supply return on the board.",
    construction:
      "Etched copper strips connect component pads; the model highlights representative routes rather than a verified PCB layout.",
    materials: "Copper foil and solder/finish over an insulating laminate.",
    structure:
      "A net can branch across several pads. The return labelled VEE is the floating local circuit reference, not protective earth.",
    principle:
      "Current requires a closed path, including the return conductor. Animated pulses indicate signal direction, not electron speed or literal particles.",
    electrical:
      "Trace resistance and parasitics are omitted from the simplified net graph; an open trace can be injected as a virtual fault.",
    io: "A specific net’s electrical state at connected pads.",
    equation: String.raw`\sum I_{node}=0`,
    failures:
      "Corrosion, crack, lifted pad, short to an adjacent trace or failed solder joint.",
    removed:
      "Only the affected net opens. The failure lab’s open-circuit fault is placed in the main DC loop.",
    applications:
      "Signal routing, power distribution and reference connections.",
    references: ["dc", "speech"],
  },
  mount: {
    definition:
      "A mechanical fastener or support locating the electrical assemblies without being a signal-processing block.",
    construction:
      "A screw clamps mating structures; a moulded boss or standoff establishes clearance.",
    materials: "Representative plated steel screw or moulded polymer boss.",
    structure:
      "Threads engage a boss or insert, while the head distributes the clamping load.",
    principle:
      "Mechanical preload constrains movement and protects contacts from strain. Assembly order is visualised by the exploded view.",
    electrical:
      "Not an electrical ground unless deliberately bonded in a real design. These fasteners are mechanical only in this model.",
    io: "Clamping force and structural load; no intentional electrical signal.",
    equation: String.raw`\sigma=F/A\quad\text{(average mechanical stress)}`,
    failures:
      "Stripped threads, loose fastener, cracked boss or missing support.",
    removed:
      "The virtual electronics may still function, but mechanical stability, clearance and durability are compromised.",
    applications: "Serviceable electronic assemblies.",
    references: ["dc"],
  },
};
P.control = {
  ...P.dialler,
  definition:
    "The keypad scanning, debounce, digit sequencing and function-control region inside U2; this marker is not a second physical IC.",
  construction:
    "A logical region of U2 shown as a labelled overlay for learning.",
  structure:
    "Input scan logic, a small digit register and control state machine share the dialler die.",
  principle:
    "Stable key closures advance the digit state; flash briefly interrupts the hook state in a real set, while redial replays stored digits.",
  equation: String.raw`q_{n+1}=F(q_n,\mathrm{key}_n)`,
  removed:
    "If this functional region fails, the dialler cannot sequence valid digit entry even if oscillator circuitry is intact.",
};
P.tone = {
  ...P.dialler,
  definition:
    "The dual-tone generation function inside U2, represented by a logical overlay rather than another physical chip.",
  construction:
    "Clock division or digital waveform generation plus an analog summing output inside the dialler.",
  structure:
    "One oscillator selection from each frequency group is summed into a single analog output.",
  principle:
    "Two simultaneous frequencies identify a keypad row and column. A receiver can discriminate them without needing a separate wire for each key.",
  equation: String.raw`v_5(t)=A\sin(2\pi770t)+A\sin(2\pi1336t)`,
  removed:
    "Key presses may still be scanned but no valid touch-tone pair reaches the exchange.",
};

export function lesson(profile: string, role: string): ComponentLesson {
  const p = P[profile];
  if (!p) throw new Error(`Unknown lesson profile ${profile}`);
  return {
    ...p,
    role,
    levels: {
      beginner: `${p.definition} In this telephone: ${role}`,
      intermediate: `${p.principle} ${p.io}`,
      advanced: `${p.electrical} ${p.structure} The component equation is a model with the stated assumptions, not a complete device simulation.`,
    },
  };
}
export function buildPart(
  id: string,
  name: string,
  shape: DeviceComponent["shape"],
  position: DeviceComponent["position"],
  size: DeviceComponent["size"],
  explode: DeviceComponent["explode"],
  color: string,
  profile: string,
  role: string,
  category: DeviceComponent["category"],
  extra: Partial<DeviceComponent> = {},
): DeviceComponent {
  return {
    id,
    name,
    designator: id.toUpperCase(),
    shape,
    position,
    size,
    explode,
    color,
    category,
    physical: true,
    location: `Representative assembly coordinates (${position.join(", ")}) in model units; dimensions are not fabrication measurements.`,
    lesson: lesson(profile, role),
    symbol: profile,
    ...extra,
  };
}
P.ptc = {
  ...P.resistor,
  definition:
    "A resettable positive-temperature-coefficient protective element in the line path.",
  construction: "A representative polymer PTC body with two leads.",
  materials:
    "Conductive particles in a polymer matrix, electrodes and insulation.",
  structure: "Self-heating changes conduction through the material.",
  principle:
    "Excess current heats the device and raises its resistance, limiting sustained fault current. It complements rather than replaces surge protection.",
  electrical:
    "No hold current, trip curve, ring withstand or safety rating is assigned in this model.",
  equation: String.raw`P=I^2R(T)`,
  removed:
    "An open series protector breaks the subscriber loop; bypassing one in real hardware removes intended protection.",
  references: ["dc", "ringer"],
};
