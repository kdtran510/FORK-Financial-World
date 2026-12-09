import { DEFAULT_CAR_VISUAL, shiftHex } from '../../types/vehicle.ts'
import type { CarVisualSpec } from '../../types/vehicle.ts'
import { Box } from './blocks'

export { shiftHex }

export function VoxelCar({ visual = DEFAULT_CAR_VISUAL }: { visual?: CarVisualSpec }) {
  const body = visual.bodyStyle ?? 'sports'
  const paint = visual.paint || DEFAULT_CAR_VISUAL.paint
  const roofColor = shiftHex(paint, 12)
  const hoodColor = shiftHex(paint, 18)
  const trimShade = shiftHex(paint, -26)
  const skirtColor = body === 'suv' || body === 'truck' ? '#2c313b' : shiftHex(paint, -48)
  const accent = visual.accent ?? '#f5e9dc'
  const activeTrim = visual.trim ?? 'standard'

  const isTall = body === 'suv' || body === 'truck' || body === 'van'
  const isTruck = body === 'truck'
  const isSuv = body === 'suv'
  const isVan = body === 'van'
  const isHatch = body === 'hatchback'
  const isSedan = body === 'sedan'
  const isEv = body === 'ev'
  const isSports = body === 'sports' || body === 'coupe'

  const wheelRadiusY = isTall ? 0.48 : 0.43
  const wheelY = isTall ? 0.25 : 0.22
  const chassisY = isTall ? 0.34 : 0.26
  const deckY = isTall ? 0.56 : 0.46
  const deckHeight = isTall ? 0.24 : 0.21

  return (
    <group rotation={[0, -Math.PI / 2, 0]}>
      {/* Lower chassis & wheel arches */}
      <Box at={[0, chassisY, 0]} size={[1.16, 0.27, 2.44]} color={skirtColor} roughness={0.55} />

      {/* Main body shells shaped per bodyStyle */}
      {isTruck ? (
        <>
          {/* Front hood & fenders */}
          <Box at={[0, deckY - 0.02, 0.72]} size={[1.26, deckHeight, 0.98]} color={hoodColor} roughness={0.38} />
          {/* Mid cab floor / doors */}
          <Box at={[0, deckY - 0.02, 0.02]} size={[1.26, deckHeight, 0.52]} color={paint} roughness={0.38} />
          {/* Raised cab cabin + roof */}
          <Box at={[0, 0.80, 0.02]} size={[1.06, 0.32, 0.74]} color="#3a4c6e" roughness={0.26} />
          <Box at={[0, 1.00, 0.02]} size={[1.08, 0.12, 0.78]} color={roofColor} roughness={0.38} />
          <Box at={[0, 0.78, 0.40]} size={[0.98, 0.14, 0.12]} color="#94c4e4" roughness={0.22} />
          {/* Open pickup bed sides + tailgate */}
          <Box at={[0, deckY - 0.09, -0.78]} size={[1.22, 0.10, 0.92]} color="#262a33" roughness={0.8} />
          <Box at={[-0.56, deckY + 0.05, -0.78]} size={[0.12, 0.24, 0.92]} color={paint} roughness={0.38} />
          <Box at={[0.56, deckY + 0.05, -0.78]} size={[0.12, 0.24, 0.92]} color={paint} roughness={0.38} />
          <Box at={[0, deckY + 0.05, -1.20]} size={[1.22, 0.24, 0.12]} color={trimShade} roughness={0.38} />
        </>
      ) : isVan ? (
        <>
          {/* Short aerodynamic van nose + full-length passenger body */}
          <Box at={[0, deckY - 0.03, 0.88]} size={[1.24, deckHeight, 0.62]} color={hoodColor} roughness={0.38} />
          <Box at={[0, deckY - 0.01, -0.26]} size={[1.26, deckHeight + 0.04, 1.82]} color={paint} roughness={0.38} />
          {/* Panoramic long cabin + tall van roof */}
          <Box at={[0, 0.83, -0.18]} size={[1.08, 0.35, 1.66]} color="#3a4c6e" roughness={0.25} />
          <Box at={[0, 1.04, -0.20]} size={[1.10, 0.11, 1.72]} color={roofColor} roughness={0.38} />
          <Box at={[0, 0.80, 0.68]} size={[1.00, 0.16, 0.14]} color="#94c4e4" roughness={0.22} />
        </>
      ) : isSuv ? (
        <>
          {/* Elevated SUV fenders & tailgate */}
          <Box at={[0, deckY - 0.02, 0.30]} size={[1.26, deckHeight, 1.66]} color={paint} roughness={0.38} />
          <Box at={[0, deckY - 0.04, -0.84]} size={[1.24, deckHeight, 0.78]} color={hoodColor} roughness={0.38} />
          {/* Full boxy SUV cabin + long roof */}
          <Box at={[0, 0.80, -0.24]} size={[1.04, 0.33, 1.46]} color="#3a4c6e" roughness={0.26} />
          <Box at={[0, 1.00, -0.26]} size={[1.06, 0.12, 1.50]} color={roofColor} roughness={0.38} />
          <Box at={[0, 0.78, 0.51]} size={[0.96, 0.14, 0.18]} color="#8ab8d6" roughness={0.22} />
        </>
      ) : isHatch ? (
        <>
          {/* Compact hatchback body */}
          <Box at={[0, deckY, 0.34]} size={[1.24, deckHeight, 1.58]} color={paint} roughness={0.38} />
          <Box at={[0, deckY - 0.01, -0.78]} size={[1.22, deckHeight, 0.76]} color={hoodColor} roughness={0.38} />
          {/* Steep rear hatch cabin */}
          <Box at={[0, 0.67, -0.24]} size={[0.96, 0.29, 1.24]} color="#3a4c6e" roughness={0.26} />
          <Box at={[0, 0.85, -0.26]} size={[0.98, 0.12, 1.28]} color={roofColor} roughness={0.38} />
          <Box at={[0, 0.66, 0.42]} size={[0.88, 0.12, 0.18]} color="#8ab8d6" roughness={0.22} />
        </>
      ) : isSedan ? (
        <>
          {/* Balanced 3-box sedan hood + decklid */}
          <Box at={[0, deckY, 0.34]} size={[1.24, deckHeight, 1.62]} color={paint} roughness={0.38} />
          <Box at={[0, deckY - 0.01, -0.84]} size={[1.22, deckHeight - 0.01, 0.80]} color={hoodColor} roughness={0.38} />
          <Box at={[0, 0.65, -0.02]} size={[0.95, 0.27, 1.08]} color="#3a4c6e" roughness={0.26} />
          <Box at={[0, 0.83, -0.04]} size={[0.97, 0.12, 0.86]} color={roofColor} roughness={0.38} />
          <Box at={[0, 0.64, 0.54]} size={[0.89, 0.11, 0.18]} color="#8ab8d6" roughness={0.22} />
        </>
      ) : isEv ? (
        <>
          {/* Sleek flush aerodynamic EV fastback */}
          <Box at={[0, deckY, 0.30]} size={[1.26, deckHeight, 1.66]} color={paint} roughness={0.32} />
          <Box at={[0, deckY - 0.02, -0.85]} size={[1.24, deckHeight - 0.02, 0.78]} color={hoodColor} roughness={0.32} />
          {/* All-glass panoramic fastback canopy */}
          <Box at={[0, 0.65, -0.06]} size={[0.96, 0.27, 1.16]} color="#2a3c58" roughness={0.18} />
          <Box at={[0, 0.82, -0.10]} size={[0.98, 0.10, 0.92]} color="#425d82" roughness={0.20} />
          <Box at={[0, 0.64, 0.54]} size={[0.90, 0.11, 0.20]} color="#9cd0eb" roughness={0.18} />
        </>
      ) : (
        <>
          {/* Sports / Coupe sculpted hood & low deck */}
          <Box at={[0, deckY, 0.33]} size={[1.24, deckHeight, 1.62]} color={paint} roughness={0.36} />
          <Box at={[0, deckY - 0.02, -0.85]} size={[1.20, 0.19, 0.78]} color={hoodColor} roughness={0.36} />
          <Box at={[0, 0.64, -0.04]} size={[0.93, 0.27, 0.96]} color="#3a4c6e" roughness={0.24} />
          <Box at={[0, 0.82, -0.09]} size={[0.95, 0.13, 0.63]} color={roofColor} roughness={0.36} />
          <Box at={[0, 0.63, 0.49]} size={[0.87, 0.11, 0.20]} color="#8ab8d6" roughness={0.22} />
        </>
      )}

      {/* Side accent / silver trim stripe */}
      {[-1, 1].map(side => (
        <Box
          key={`trim-${side}`}
          at={[side * 0.635, deckY - 0.03, 0.02]}
          size={[0.025, 0.045, 1.85]}
          color={accent}
          roughness={0.35}
        />
      ))}

      {/* Optional Trim Overlays */}
      {(isSports || activeTrim === 'spoiler') && (
        <Box at={[0, deckY + 0.15, -1.16]} size={[1.14, 0.06, 0.16]} color={trimShade} roughness={0.38} />
      )}
      {(activeTrim === 'roofrack' || (isSuv && activeTrim !== 'offroad')) && (
        <>
          <Box at={[-0.38, 1.09, -0.26]} size={[0.06, 0.06, 1.24]} color="#2b2f38" roughness={0.6} />
          <Box at={[0.38, 1.09, -0.26]} size={[0.06, 0.06, 1.24]} color="#2b2f38" roughness={0.6} />
        </>
      )}
      {activeTrim === 'offroad' && isSuv && (
        <>
          <Box at={[0, 0.66, -1.28]} size={[0.42, 0.42, 0.18]} color="#2b2f38" roughness={0.85} />
          <Box at={[0, 0.66, -1.38]} size={[0.22, 0.22, 0.04]} color="#b2bac9" roughness={0.4} />
        </>
      )}

      {/* Front bumper/grille OR sleek EV LED lightbar */}
      {isEv ? (
        <Box
          at={[0, deckY - 0.04, 1.23]}
          size={[1.08, 0.075, 0.08]}
          color="#d9f4ff"
          emissive="#8ee5ff"
          emissiveIntensity={0.85}
          roughness={0.2}
        />
      ) : (
        <Box at={[0, deckY - 0.07, 1.21]} size={[0.58, 0.15, 0.08]} color="#343743" roughness={0.5} />
      )}

      {/* Headlights, taillights & 4 chunky voxel wheels */}
      {[-1, 1].map(side => (
        <group key={side}>
          <Box
            at={[side * 0.46, deckY + 0.04, 1.19]}
            size={[0.24, 0.105, 0.12]}
            color="#fff4cc"
            emissive="#ffdd85"
            emissiveIntensity={0.82}
            roughness={0.24}
          />
          <Box
            at={[side * 0.47, deckY - 0.01, -1.24]}
            size={[0.23, 0.10, 0.06]}
            color="#ff6b57"
            emissive="#ff3b28"
            emissiveIntensity={0.52}
            roughness={0.30}
          />
          {[0.76, -0.78].map(z => (
            <group key={z}>
              <Box
                at={[side * 0.61, wheelY, z]}
                size={[0.25, wheelRadiusY, 0.46]}
                color="#2c303c"
                roughness={0.85}
              />
              <Box
                at={[side * 0.745, wheelY, z]}
                size={[0.05, wheelRadiusY * 0.52, 0.24]}
                color="#bcc4d4"
                roughness={0.36}
              />
            </group>
          ))}
        </group>
      ))}
    </group>
  )
}
