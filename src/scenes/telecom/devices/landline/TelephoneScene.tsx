import { useEffect, useMemo, useRef, type ReactNode } from "react";
import { useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import { CatmullRomCurve3, Plane, Vector3, type Group } from "three";
import { useCameraStore } from "../../../../store/useCameraStore";
import type { Clock } from "../../../../store/clock";
import { prefersReducedMotion } from "../../../../store/useSettingsStore";
import { TextSprite } from "../../../shared/TextSprite";
import type { DeviceComponent, DeviceDefinition } from "../../engine/types";
import { telecomParams } from "../../params";

export interface SceneProps {
  definition: DeviceDefinition;
  /** Local inspection overrides do not change the main telephone view settings. */
  inspection?: {
    separation: number;
    labels: boolean;
    transparent: boolean;
    xray: boolean;
  };
  selected: string;
  hidden: string[];
  isolated: string | null;
  offHook: boolean;
  active: string[];
  clock: Clock;
  clip: "none" | "x" | "y" | "z";
  clipPosition: number;
  select(id: string): void;
}
const Y = [0, 1, 0] as const;
function Wire({
  points,
  radius = 0.045,
  material,
}: {
  points: Vector3[];
  radius?: number;
  material: ReactNode;
}) {
  const curve = useMemo(() => new CatmullRomCurve3(points), [points]);
  return (
    <mesh>
      <tubeGeometry
        args={[curve, Math.min(240, points.length * 5), radius, 7, false]}
      />
      {material}
    </mesh>
  );
}
function PartGeometry({
  c,
  material,
  plane,
}: {
  c: DeviceComponent;
  material: ReactNode;
  plane: Plane[];
}) {
  const [w, h, d] = c.size;
  const box = (
    size: [number, number, number],
    pos: [number, number, number] = [0, 0, 0],
    radius = 0.06,
  ) => (
    <RoundedBox
      args={size}
      position={pos}
      radius={Math.min(radius, ...size.map((n) => n / 3))}
      smoothness={2}
    >
      {material}
    </RoundedBox>
  );
  const metal = (
    <meshStandardMaterial
      clippingPlanes={plane}
      color="#b1b8b4"
      metalness={0.7}
      roughness={0.35}
    />
  );
  switch (c.shape) {
    case "deck":
      return (
        <>
          {box([w, 0.38, 0.85], [0, 0, -d / 2 + 0.43], 0.18)}
          {box([w, 0.38, 0.45], [0, 0, d / 2 - 0.23], 0.15)}
          {box([1.1, 0.38, d - 1.2], [-w / 2 + 0.55, 0, 0.15], 0.12)}
          {box([1.1, 0.38, d - 1.2], [w / 2 - 0.55, 0, 0.15], 0.12)}
          {box([3.3, 0.22, 1.8], [0, 0.08, -1.55], 0.1)}
          {[-1.55, -0.47, 0.47, 1.55].map((x) => (
            <group key={`rail${x}`}>
              {box(
                [Math.abs(x) > 1 ? 0.15 : 0.17, 0.08, 3.6],
                [x, 0.18, 1.14],
                0.02,
              )}
            </group>
          ))}
          {[-0.57, 0.28, 1.14, 2, 2.85].map((z) => (
            <group key={`cross${z}`}>
              {box([3.2, 0.08, 0.16], [0, 0.18, z], 0.02)}
            </group>
          ))}
          {[-1.7, 1.7].map((x) => (
            <group key={x}>
              {box([0.5, 0.28, 1.15], [x, 0.23, -2.0], 0.1)}
            </group>
          ))}
        </>
      );
    case "shell":
      return (
        <>
          {box([w, h, d], [0, 0, 0], 0.2)}
          {box([w - 0.25, 0.12, d - 0.3], [0, h / 2, 0], 0.1)}
        </>
      );
    case "handset":
      return (
        <>
          {box([w * 0.7, h * 0.6, d * 0.64], [0, 0.03, 0], 0.14)}
          {[-1, 1].map((s) => (
            <group key={s}>
              {box([1.35, h, d], [s * (w / 2 - 0.68), 0, 0], 0.25)}
            </group>
          ))}
        </>
      );
    case "key":
    case "button":
      return (
        <>
          {box([w, h, d], [0, 0, 0], 0.1)}
          {c.digit && (
            <TextSprite
              text={c.digit}
              position={[0, h / 2 + 0.035, 0.08]}
              color="#182225"
              size={0.27}
              minPx={9}
              maxPx={22}
            />
          )}{" "}
          {c.function && (
            <TextSprite
              text={
                c.function === "redial"
                  ? "R"
                  : c.function === "flash"
                    ? "F"
                    : "M"
              }
              position={[0, h / 2 + 0.025, 0.06]}
              color="#182225"
              size={0.16}
            />
          )}
        </>
      );
    case "ic":
      return (
        <>
          {box([w, h, d])}
          {Array.from({ length: 6 }, (_, i) =>
            [-1, 1].map((s) => (
              <group key={`${i}${s}`}>
                {box(
                  [0.19, 0.06, 0.075],
                  [s * (w / 2 + 0.07), -0.035, -d * 0.37 + i * d * 0.15],
                  0.01,
                )}
              </group>
            )),
          )}
          <TextSprite
            depthTest
            text={c.designator}
            position={[0, h / 2 + 0.04, 0.08]}
            size={0.19}
            color="#f1efde"
            minPx={8}
            maxPx={17}
          />
        </>
      );
    case "board":
      return (
        <>
          {box([w, h, d], [0, 0, 0], 0.08)}
          {[-1, 1].flatMap((s) =>
            [-1, 1].map((t) => (
              <mesh
                key={`${s}${t}`}
                position={[
                  s * (w / 2 - 0.22),
                  h / 2 + 0.012,
                  t * (d / 2 - 0.22),
                ]}
              >
                <torusGeometry args={[0.095, 0.027, 6, 12]} />
                {metal}
              </mesh>
            )),
          )}
        </>
      );
    case "matrix":
      return (
        <>
          {box([w, h, d])}
          {Array.from({ length: 12 }, (_, i) => (
            <mesh
              key={i}
              position={[
                ((i % 3) - 1) * 0.94,
                h / 2 + 0.018,
                -d / 2 + 0.45 + Math.floor(i / 3) * 0.86,
              ]}
            >
              <cylinderGeometry args={[0.17, 0.17, 0.025, 12]} />
              {
                <meshStandardMaterial
                  clippingPlanes={plane}
                  color="#c9ba78"
                  roughness={0.5}
                />
              }
            </mesh>
          ))}
        </>
      );
    case "resistor":
    case "diode":
      return (
        <>
          <mesh rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[h / 2, h / 2, w, 10]} />
            {material}
          </mesh>
          {[-1, 1].map((s) => (
            <mesh
              key={s}
              position={[s * w * 0.72, -0.03, 0]}
              rotation={[0, 0, Math.PI / 2]}
            >
              <cylinderGeometry args={[0.015, 0.015, w * 0.5, 5]} />
              {metal}
            </mesh>
          ))}
          {[0.12, -0.12].map((x, i) => (
            <mesh key={i} position={[x, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
              <torusGeometry args={[h * 0.52, 0.018, 5, 10]} />
              <meshStandardMaterial
                clippingPlanes={plane}
                color={
                  c.shape === "diode" ? "#d2d0bc" : i ? "#b53b29" : "#422a22"
                }
              />
            </mesh>
          ))}
        </>
      );
    case "capacitor":
      return (
        <>
          <mesh>
            <cylinderGeometry args={[w / 2, w / 2, h, 16]} />
            {material}
          </mesh>
          <mesh position={[0, h / 2 + 0.005, 0]}>
            <cylinderGeometry args={[w * 0.45, w * 0.45, 0.012, 14]} />
            {metal}
          </mesh>
          {[-1, 1].map((s) => (
            <mesh key={s} position={[s * w * 0.23, -h * 0.65, 0]}>
              <cylinderGeometry args={[0.018, 0.018, h * 0.4, 5]} />
              {metal}
            </mesh>
          ))}
        </>
      );
    case "capsule":
    case "disc":
      return (
        <>
          <mesh>
            <cylinderGeometry args={[w / 2, w / 2, h, 28]} />
            {material}
          </mesh>
          <mesh position={[0, h / 2 + 0.01, 0]}>
            <cylinderGeometry args={[w * 0.36, w * 0.36, 0.025, 24]} />
            <meshStandardMaterial
              clippingPlanes={plane}
              color={
                c.id === "mic"
                  ? "#292f2e"
                  : c.id === "ringer"
                    ? "#d3b678"
                    : "#3f4f52"
              }
              roughness={0.6}
            />
          </mesh>
        </>
      );
    case "transistor":
      return (
        <>
          {box([w, h, d])}
          {[-1, 0, 1].map((i) => (
            <mesh key={i} position={[i * w * 0.35, -h * 0.75, 0]}>
              <cylinderGeometry args={[0.018, 0.018, h * 0.8, 5]} />
              {metal}
            </mesh>
          ))}
        </>
      );
    case "connector":
      return (
        <>
          {box([w, h, d])}
          {box([w * 0.7, h * 0.65, 0.04], [0, 0, d / 2 + 0.01], 0.01)}
          {Array.from({ length: c.id === "rj11" ? 6 : 4 }, (_, i) => (
            <group key={i}>
              {box(
                [0.025, 0.04, d * 0.6],
                [
                  ((i - (c.id === "rj11" ? 2.5 : 1.5)) * w) /
                    (c.id === "rj11" ? 7 : 5),
                  h / 2 + 0.01,
                  0,
                ],
                0.005,
              )}
            </group>
          ))}
        </>
      );
    case "screw":
    case "mount":
      return (
        <>
          <mesh>
            <cylinderGeometry args={[w / 2, w * 0.4, h, 12]} />
            {material}
          </mesh>
          {c.shape === "screw" && (
            <>
              <mesh position={[0, h / 2, 0]}>
                <cylinderGeometry args={[w * 0.8, w * 0.8, 0.07, 12]} />
                {material}
              </mesh>
              {box([w * 0.9, 0.012, 0.025], [0, h / 2 + 0.04, 0], 0.003)}
            </>
          )}
        </>
      );
    case "grille":
      return (
        <>
          {Array.from({ length: 6 }, (_, i) => (
            <group key={i}>
              {box(
                [w, 0.025, 0.038],
                [0, 0.01, -d * 0.4 + i * d * 0.16],
                0.012,
              )}
            </group>
          ))}
        </>
      );
    case "coil": {
      const points = Array.from({ length: 220 }, (_, i) => {
        const t = i / 219;
        return new Vector3(
          Math.cos(t * Math.PI * 48) * 0.16,
          Math.sin(t * Math.PI * 48) * 0.16,
          -d / 2 + t * d,
        );
      });
      return (
        <>
          <Wire points={points} radius={0.038} material={material} />
          <Wire
            points={[
              new Vector3(0, 0, -d / 2),
              new Vector3(0.25, 0.1, -d / 2 - 0.45),
              new Vector3(0.6, 0.8, -d / 2 - 0.5),
            ]}
            material={material}
          />
        </>
      );
    }
    case "cable":
      return (
        <Wire
          points={[
            new Vector3(0, 0, d / 2),
            new Vector3(0.35, -0.05, d * 0.15),
            new Vector3(-0.3, 0, -d * 0.2),
            new Vector3(0, 0, -d / 2),
          ]}
          material={material}
        />
      );
    case "traces":
      return (
        <>
          {[0, 1, 2].map((i) => (
            <group key={i}>
              <Wire
                radius={0.014}
                points={[
                  new Vector3(-w / 2 + i * 0.08, 0, -d / 2),
                  new Vector3(-w / 2 + i * 0.08, 0, d * 0.15),
                  new Vector3(w / 2, 0, d * 0.15),
                  new Vector3(w / 2, 0, d / 2 - i * 0.12),
                ]}
                material={material}
              />
            </group>
          ))}
        </>
      );
    case "block":
      return (
        <>
          {box([w, h, d], [0, 0, 0], 0.02)}
          <TextSprite
            text={c.id === "interface" ? "LINE" : c.id.toUpperCase()}
            position={[0, 0.07, 0]}
            size={0.12}
            color="#112226"
            minPx={7}
            maxPx={12}
          />
        </>
      );
  }
}
export function componentPosition(
  c: DeviceComponent,
  separation: number,
  offHook = false,
): [number, number, number] {
  const handset =
    c.id === "handset" ||
    c.parent === "handset" ||
    c.id === "handset-cover" ||
    c.parent === "handset-cover";
  return c.position.map(
    (v, i) =>
      v +
      c.explode[i] * separation +
      (handset && offHook ? (i === 1 ? 0.7 : i === 2 ? -0.35 : 0) : 0),
  ) as [number, number, number];
}
function Part({
  c,
  props,
  plane,
}: {
  c: DeviceComponent;
  props: SceneProps;
  plane: Plane[];
}) {
  const group = useRef<Group>(null);
  const sharedParams = telecomParams.use((v) => v);
  const params = { ...sharedParams, ...props.inspection };
  const selected = props.selected === c.id;
  const related = props.definition.connections.some(
    (e) =>
      (e.from === props.selected && e.to === c.id) ||
      (e.to === props.selected && e.from === c.id),
  );
  const active = props.active.includes(c.id);
  const casing = c.category === "Enclosure";
  const opacity = selected
    ? 1
    : params.xray
      ? casing
        ? 0.08
        : 0.5
      : casing && params.transparent
        ? 0.1
        : props.selected && !related && !props.inspection
          ? 0.22
          : 1;
  const material = (
    <meshStandardMaterial
      clippingPlanes={plane}
      color={selected ? "#f2c67a" : params.xray ? "#78b8c2" : c.color}
      transparent={opacity < 1}
      opacity={opacity}
      depthWrite={opacity > 0.8}
      metalness={
        ["screw", "disc", "capsule", "traces"].includes(c.shape) ? 0.45 : 0.12
      }
      roughness={casing ? 0.32 : 0.58}
      emissive={selected ? "#b07326" : active ? "#2b8a74" : "#000000"}
      emissiveIntensity={selected ? 0.3 : active ? 0.3 : 0}
      clipShadows
      wireframe={params.xray && !casing && c.shape === "board"}
    />
  );
  const target = componentPosition(c, params.separation, props.offHook);
  useFrame((_, dt) => {
    if (!group.current) return;
    group.current.position.lerp(
      new Vector3(...target),
      prefersReducedMotion() ? 1 : 1 - Math.exp(-dt * 7),
    );
  });
  const visible =
    !props.hidden.includes(c.id) &&
    (!props.isolated || props.isolated === c.id) &&
    (c.physical ||
      params.separation > 0.15 ||
      params.transparent ||
      params.xray ||
      selected ||
      props.isolated === c.id);
  const select = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    props.select(c.id);
  };
  return (
    <group
      ref={group}
      name={`telecom:${c.id}`}
      position={c.position}
      visible={visible}
      userData={{ componentId: c.id, physical: c.physical }}
      onClick={visible ? select : undefined}
    >
      <PartGeometry c={c} material={material} plane={plane} />
      {(selected ||
        (params.labels && c.category !== "Mechanics" && !c.digit)) && (
        <TextSprite
          text={`${c.designator} · ${c.name}`}
          position={[0, c.size[1] / 2 + 0.25, 0]}
          color={selected ? "#ffd68b" : "#c5dfde"}
          size={0.17}
          minPx={9}
          maxPx={15}
          background="rgba(7,17,22,.9)"
        />
      )}
    </group>
  );
}
function SignalLinks({ props }: { props: SceneProps }) {
  const dots = useRef<Group>(null);
  const sharedParams = telecomParams.use((v) => v);
  const params = { ...sharedParams, ...props.inspection };
  const pairs = useMemo(
    () =>
      props.active
        .slice(0, -1)
        .map((id, i) => [
          props.definition.components.find((c) => c.id === id)!,
          props.definition.components.find(
            (c) => c.id === props.active[i + 1],
          )!,
        ])
        .filter((pair) => pair.every(Boolean)),
    [props.active, props.definition],
  );
  const paths = useMemo(
    () =>
      pairs.map(([a, b]) => [
        componentPosition(a, params.separation, props.offHook),
        componentPosition(b, params.separation, props.offHook),
      ]),
    [pairs, params.separation, props.offHook],
  );
  useFrame(() => {
    dots.current?.children.forEach((child, i) => {
      const p = paths[i];
      if (!p) return;
      const t = (props.clock.getState().time * 0.6 + i * 0.17) % 1;
      child.position.lerpVectors(new Vector3(...p[0]), new Vector3(...p[1]), t);
    });
  });
  return (
    <group>
      <group ref={dots}>
        {paths.map((_, i) => (
          <mesh key={i}>
            <sphereGeometry args={[0.055, 8, 8]} />
            <meshBasicMaterial color="#f6ca7c" depthTest={false} />
          </mesh>
        ))}
      </group>
      {paths.map((p, i) => (
        <Wire
          key={i}
          radius={0.014}
          points={p.map((v) => new Vector3(...v))}
          material={
            <meshBasicMaterial
              color="#71c9b3"
              transparent
              opacity={0.48}
              depthWrite={false}
            />
          }
        />
      ))}
    </group>
  );
}
export function TelephoneScene(props: SceneProps) {
  const gl = useThree((s) => s.gl);
  const size = useThree((s) => s.size);
  const sharedSeparation = telecomParams.use((s) => s.separation);
  const separation = props.inspection?.separation ?? sharedSeparation;
  useEffect(() => {
    const timer = setTimeout(() => useCameraStore.getState().requestFit(), 120);
    return () => clearTimeout(timer);
  }, [size.width, size.height, separation]);
  const plane = useMemo(
    () =>
      props.clip === "none"
        ? []
        : [
            new Plane(
              new Vector3(
                ...((props.clip === "x"
                  ? [1, 0, 0]
                  : props.clip === "y"
                    ? Y
                    : [0, 0, 1]) as [number, number, number]),
              ),
              -props.clipPosition,
            ),
          ],
    [props.clip, props.clipPosition],
  );
  useEffect(() => {
    gl.localClippingEnabled = true;
    return () => {
      gl.localClippingEnabled = false;
    };
  }, [gl]);
  return (
    <group name="landline-device">
      <ambientLight intensity={0.55} />
      <directionalLight position={[-4, 8, 2]} intensity={1.3} />
      {props.definition.components.map((c) => (
        <Part key={c.id} c={c} props={props} plane={plane} />
      ))}
      {!props.isolated && <SignalLinks props={props} />}
      <mesh position={[0, -0.18, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[4.45, 4.47, 90]} />
        <meshBasicMaterial
          color="#44615d"
          transparent
          opacity={0.18}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}
