import { useEffect, useRef, useState, type CSSProperties } from "react";
import { ArcRotateCamera } from "@babylonjs/core/Cameras/arcRotateCamera";
import { Engine } from "@babylonjs/core/Engines/engine";
import { PointerEventTypes } from "@babylonjs/core/Events/pointerEvents";
import { DirectionalLight } from "@babylonjs/core/Lights/directionalLight";
import { HemisphericLight } from "@babylonjs/core/Lights/hemisphericLight";
import { Color3, Color4 } from "@babylonjs/core/Maths/math.color";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import { DynamicTexture } from "@babylonjs/core/Materials/Textures/dynamicTexture";
import { Mesh } from "@babylonjs/core/Meshes/mesh";
import { MeshBuilder } from "@babylonjs/core/Meshes/meshBuilder";
import { TransformNode } from "@babylonjs/core/Meshes/transformNode";
import { Scene } from "@babylonjs/core/scene";
import type { CardDefinition, MapDefinition, MatchState, Point2D } from "./types";
import { calculateSwipePower, MIN_SWIPE_DISTANCE } from "./gesture";

interface GameCanvasProps {
  map: MapDefinition;
  state: MatchState;
  cards: Record<string, CardDefinition>;
  aim: Point2D;
  onAimChange: (point: Point2D) => void;
  canAttack: boolean;
  onSwipeAttack: (target: Point2D, power: number) => void;
}

interface GestureVisual {
  pointerId: number;
  startX: number;
  startY: number;
  currentX: number;
  currentY: number;
  power: number;
}

function createCardMesh(
  scene: Scene,
  card: CardDefinition,
  instanceId: string,
  x: number,
  z: number,
  rotation: number,
) {
  const root = new TransformNode(`card-root-${instanceId}`, scene);
  root.position.set(x, 0.12, z);
  root.rotation.y = rotation;

  const body = MeshBuilder.CreateCylinder(
    `card-body-${instanceId}`,
    { diameter: 0.92, height: 0.065, tessellation: 48 },
    scene,
  );
  body.parent = root;
  const bodyMaterial = new StandardMaterial(`card-body-mat-${instanceId}`, scene);
  bodyMaterial.diffuseColor = Color3.FromHexString(card.color);
  bodyMaterial.roughness = 0.78;
  body.material = bodyMaterial;
  body.isPickable = false;

  const face = MeshBuilder.CreateDisc(
    `card-face-${instanceId}`,
    { radius: 0.42, tessellation: 48 },
    scene,
  );
  face.parent = root;
  face.position.y = 0.036;
  face.rotation.x = Math.PI / 2;
  face.isPickable = false;

  const texture = new DynamicTexture(
    `card-label-${instanceId}`,
    { width: 512, height: 512 },
    scene,
    true,
  );
  const context = texture.getContext();
  context.fillStyle = card.color;
  context.fillRect(0, 0, 512, 512);
  context.strokeStyle = card.accent;
  context.lineWidth = 22;
  context.beginPath();
  context.arc(256, 256, 214, 0, Math.PI * 2);
  context.stroke();
  texture.drawText(
    card.name,
    null,
    286,
    "bold 68px Microsoft YaHei, sans-serif",
    card.accent,
    "transparent",
    true,
  );

  const faceMaterial = new StandardMaterial(`card-face-mat-${instanceId}`, scene);
  faceMaterial.diffuseTexture = texture;
  faceMaterial.emissiveColor = Color3.FromHexString(card.color).scale(0.12);
  face.material = faceMaterial;

  root.scaling.setAll(0.01);
  const start = performance.now();
  scene.onBeforeRenderObservable.add(function grow() {
    const progress = Math.min((performance.now() - start) / 240, 1);
    root.scaling.setAll(1 - Math.pow(1 - progress, 3));
    if (progress >= 1) scene.onBeforeRenderObservable.removeCallback(grow);
  });

  return root;
}

export function GameCanvas({
  map,
  state,
  cards,
  aim,
  onAimChange,
  canAttack,
  onSwipeAttack,
}: GameCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<Scene | null>(null);
  const meshesRef = useRef(new Map<string, TransformNode>());
  const markerRef = useRef<Mesh | null>(null);
  const aimCallbackRef = useRef(onAimChange);
  const swipeCallbackRef = useRef(onSwipeAttack);
  const canAttackRef = useRef(canAttack);
  const currentAimRef = useRef(aim);
  const activeGestureRef = useRef<GestureVisual | null>(null);
  const [gesture, setGesture] = useState<GestureVisual | null>(null);

  aimCallbackRef.current = onAimChange;
  swipeCallbackRef.current = onSwipeAttack;
  canAttackRef.current = canAttack;
  currentAimRef.current = aim;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const engine = new Engine(canvas, true, {
      preserveDrawingBuffer: false,
      stencil: true,
      adaptToDeviceRatio: true,
    });
    engine.setHardwareScalingLevel(Math.max(1, window.devicePixelRatio / 1.5));

    const scene = new Scene(engine);
    scene.clearColor = Color4.FromHexString(`${map.skyColor}ff`);
    scene.ambientColor = new Color3(0.22, 0.2, 0.18);
    sceneRef.current = scene;

    const camera = new ArcRotateCamera(
      "player-camera",
      -Math.PI / 2,
      1.08,
      6.4,
      new Vector3(0, 0.15, 0),
      scene,
    );
    camera.lowerBetaLimit = 0.88;
    camera.upperBetaLimit = 1.22;
    camera.lowerRadiusLimit = 5.1;
    camera.upperRadiusLimit = 7.2;
    camera.panningSensibility = 0;
    camera.wheelPrecision = 45;
    camera.pinchPrecision = 120;

    new HemisphericLight("soft-light", new Vector3(0, 1, 0), scene).intensity = 0.78;
    const sunlight = new DirectionalLight(
      "sunlight",
      new Vector3(-0.55, -1, 0.35),
      scene,
    );
    sunlight.intensity = 0.72;

    const seamMaterial = new StandardMaterial("seam-material", scene);
    seamMaterial.diffuseColor = Color3.FromHexString(map.seamColor);
    const underlay = MeshBuilder.CreateGround(
      "seam-underlay",
      { width: map.size + 0.5, height: map.size + 0.5 },
      scene,
    );
    underlay.position.y = -0.04;
    underlay.material = seamMaterial;
    underlay.isPickable = false;

    const tileMaterial = new StandardMaterial("tile-material", scene);
    tileMaterial.diffuseColor = Color3.FromHexString(map.floorColor);
    tileMaterial.roughness = 0.92;
    const tileCount = Math.ceil(map.size / map.tileSize);
    const tileWidth = map.tileSize - map.seamWidth;

    for (let row = 0; row < tileCount; row += 1) {
      for (let column = 0; column < tileCount; column += 1) {
        const tile = MeshBuilder.CreateBox(
          `tile-${row}-${column}`,
          { width: tileWidth, depth: tileWidth, height: 0.12 },
          scene,
        );
        tile.position.set(
          -map.size / 2 + map.tileSize / 2 + column * map.tileSize,
          0,
          -map.size / 2 + map.tileSize / 2 + row * map.tileSize,
        );
        tile.material = tileMaterial;
        tile.isPickable = false;
      }
    }

    const pickingGround = MeshBuilder.CreateGround(
      "aim-surface",
      { width: map.size, height: map.size },
      scene,
    );
    pickingGround.position.y = 0.08;
    pickingGround.visibility = 0.001;
    pickingGround.metadata = { aimSurface: true };

    const marker = MeshBuilder.CreateTorus(
      "aim-marker",
      { diameter: 0.42, thickness: 0.045, tessellation: 32 },
      scene,
    );
    marker.position.set(aim.x, 0.16, aim.z);
    markerRef.current = marker;
    const markerMaterial = new StandardMaterial("aim-marker-material", scene);
    markerMaterial.emissiveColor = new Color3(1, 0.74, 0.25);
    markerMaterial.diffuseColor = new Color3(0.95, 0.55, 0.12);
    marker.material = markerMaterial;
    marker.isPickable = false;

    const updateAimFromPointer = () => {
      const pick = scene.pick(scene.pointerX, scene.pointerY, (mesh) =>
        Boolean(mesh.metadata?.aimSurface),
      );
      if (!pick?.hit || !pick.pickedPoint) return null;
      const point = {
        x: Math.max(-map.size / 2, Math.min(map.size / 2, pick.pickedPoint.x)),
        z: Math.max(-map.size / 2, Math.min(map.size / 2, pick.pickedPoint.z)),
      };
      marker.position.set(point.x, 0.16, point.z);
      currentAimRef.current = point;
      aimCallbackRef.current(point);
      return point;
    };

    scene.onPointerObservable.add((pointerInfo) => {
      const event = pointerInfo.event as PointerEvent;
      const rect = canvas.getBoundingClientRect();
      const localX = event.clientX - rect.left;
      const localY = event.clientY - rect.top;

      if (pointerInfo.type === PointerEventTypes.POINTERDOWN) {
        updateAimFromPointer();
        if (!canAttackRef.current) return;
        canvas.setPointerCapture?.(event.pointerId);
        const nextGesture: GestureVisual = {
          pointerId: event.pointerId,
          startX: localX,
          startY: localY,
          currentX: localX,
          currentY: localY,
          power: 0.35,
        };
        activeGestureRef.current = nextGesture;
        setGesture(nextGesture);
        return;
      }

      if (pointerInfo.type === PointerEventTypes.POINTERMOVE) {
        updateAimFromPointer();
        const active = activeGestureRef.current;
        if (!active || active.pointerId !== event.pointerId) return;
        const swipeDistance = Math.hypot(
          localX - active.startX,
          localY - active.startY,
        );
        const nextGesture = {
          ...active,
          currentX: localX,
          currentY: localY,
          power: calculateSwipePower(
            swipeDistance,
            Math.min(rect.width, rect.height),
          ),
        };
        activeGestureRef.current = nextGesture;
        setGesture(nextGesture);
        marker.scaling.setAll(0.9 + nextGesture.power * 0.35);
        return;
      }

      if (
        pointerInfo.type === PointerEventTypes.POINTERUP ||
        pointerInfo.type === PointerEventTypes.POINTERDOUBLETAP
      ) {
        const active = activeGestureRef.current;
        if (!active || active.pointerId !== event.pointerId) return;
        const swipeDistance = Math.hypot(
          localX - active.startX,
          localY - active.startY,
        );
        const power = calculateSwipePower(
          swipeDistance,
          Math.min(rect.width, rect.height),
        );
        updateAimFromPointer();
        activeGestureRef.current = null;
        setGesture(null);
        marker.scaling.setAll(1);
        if (swipeDistance >= MIN_SWIPE_DISTANCE && canAttackRef.current) {
          swipeCallbackRef.current(currentAimRef.current, power);
        }
      }
    });

    engine.runRenderLoop(() => scene.render());
    const resize = () => engine.resize();
    window.addEventListener("resize", resize);

    return () => {
      window.removeEventListener("resize", resize);
      meshesRef.current.clear();
      activeGestureRef.current = null;
      setGesture(null);
      markerRef.current = null;
      sceneRef.current = null;
      scene.dispose();
      engine.dispose();
    };
  }, [map]);

  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;

    const activeIds = new Set(state.pot.map((card) => card.instanceId));
    for (const [instanceId, mesh] of meshesRef.current) {
      if (activeIds.has(instanceId)) continue;
      const startRotation = mesh.rotation.z;
      const startY = mesh.position.y;
      const startedAt = performance.now();
      scene.onBeforeRenderObservable.add(function flipAway() {
        const progress = Math.min((performance.now() - startedAt) / 520, 1);
        mesh.rotation.z = startRotation + progress * Math.PI;
        mesh.position.y = startY + Math.sin(progress * Math.PI) * 1.05;
        mesh.scaling.setAll(1 - progress * 0.65);
        if (progress >= 1) {
          scene.onBeforeRenderObservable.removeCallback(flipAway);
          mesh.dispose(false, true);
        }
      });
      meshesRef.current.delete(instanceId);
    }

    for (const potCard of state.pot) {
      const existing = meshesRef.current.get(potCard.instanceId);
      if (existing) {
        existing.position.x = potCard.position.x;
        existing.position.z = potCard.position.z;
        continue;
      }
      const definition = cards[potCard.cardId];
      if (!definition) continue;
      const mesh = createCardMesh(
        scene,
        definition,
        potCard.instanceId,
        potCard.position.x,
        potCard.position.z,
        potCard.rotation,
      );
      meshesRef.current.set(potCard.instanceId, mesh);
    }
  }, [cards, state.pot]);

  useEffect(() => {
    markerRef.current?.position.set(aim.x, 0.16, aim.z);
  }, [aim]);

  const trailStyle = gesture
    ? ({
        "--trail-x": `${gesture.startX}px`,
        "--trail-y": `${gesture.startY}px`,
        "--trail-length": `${Math.hypot(
          gesture.currentX - gesture.startX,
          gesture.currentY - gesture.startY,
        )}px`,
        "--trail-angle": `${Math.atan2(
          gesture.currentY - gesture.startY,
          gesture.currentX - gesture.startX,
        )}rad`,
      } as CSSProperties)
    : undefined;

  return (
    <div className={`canvas-interaction ${canAttack ? "can-swipe" : ""}`}>
      <canvas
        className="game-canvas"
        ref={canvasRef}
        aria-label="在场地上按住并滑动，松开后打出圆卡"
      />
      {gesture && (
        <>
          <div className="gesture-trail" style={trailStyle} />
          <div
            className="gesture-power"
            style={{
              left: gesture.currentX,
              top: gesture.currentY,
            }}
          >
            {Math.round(gesture.power * 100)}%
          </div>
        </>
      )}
    </div>
  );
}
