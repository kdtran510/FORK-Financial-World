// A fixed neutral rig keeps showroom colors comparable to thumbnails at any time of day.
export function PreviewLights({ shadows = false }: { shadows?: boolean }) {
  return (
    <>
      <hemisphereLight args={['#fffdf2', '#bdcce1', 1.8]} />
      <directionalLight
        color="#fff3da"
        intensity={2.55}
        position={[-5, 10, 8]}
        castShadow={shadows}
        shadow-mapSize={[256, 256]}
        shadow-camera-left={-2}
        shadow-camera-right={2}
        shadow-camera-top={2}
        shadow-camera-bottom={-2}
        shadow-camera-near={1}
        shadow-camera-far={25}
        shadow-normalBias={0.025}
      />
      <directionalLight color="#e6f3ff" intensity={1.05} position={[7, 5, -4]} />
    </>
  )
}
