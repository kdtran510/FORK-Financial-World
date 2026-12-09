import { SEASONS } from '../seasons'
import type { SeasonId } from '../seasons'
import { Box } from './blocks'

export function Cottage({ season = 'summer' }: { season?: SeasonId }) {
  const snowCaps = SEASONS[season].terrain.snowCaps
  const cozyWindow = season === 'winter' || season === 'autumn'
  const paneColor = cozyWindow ? '#ffe394' : '#f7d889'
  const windowGlow = cozyWindow ? 0.72 : 0.50

  return (
    <group>
      {/* Cool stone foundation plinth */}
      <Box at={[0, 0.09, 0]} size={[3.08, 0.18, 2.58]} color="#6d7480" texture="stoneBrick" season={season} />

      {/* Warm brown cedar log cabin walls */}
      <Box at={[0, 0.91, 0]} size={[2.74, 1.48, 2.28]} color="#94613b" texture="wood" season={season} />
      {/* Horizontal log cabin chinking & protruding log rows */}
      {[0.34, 0.62, 0.90, 1.18, 1.46].map(y => (
        <Box key={y} at={[0, y, 0]} size={[2.80, 0.06, 2.34]} color="#7d4f2e" texture="bark" season={season} />
      ))}
      {/* Sturdy notched timber corner posts */}
      {[-1.36, 1.36].flatMap(x =>
        [-1.14, 1.14].map(z => (
          <Box key={`${x}-${z}`} at={[x, 0.92, z]} size={[0.20, 1.52, 0.20]} color="#6b4225" texture="bark" season={season} />
        )),
      )}

      {/* Dark brown stepped shingle gable roof */}
      {['#633c23', '#6d4429', '#774c2f', '#7d5033', '#6d4429', '#774c2f'].map((color, row) => (
        <Box
          key={row}
          at={[0, 1.71 + row * 0.18, 0]}
          size={[3.22 - row * 0.48, 0.22, 2.68]}
          color={color}
          texture="roof"
          season={season}
        />
      ))}
      {/* Dark cedar ridge beam */}
      <Box at={[0, 2.71, 0]} size={[0.42, 0.10, 2.74]} color="#59351e" texture="wood" season={season} />

      {/* Generous crisp white snow blanket on roof & chimney in winter */}
      {snowCaps && (
        <>
          <Box at={[0, 2.79, 0]} size={[0.92, 0.12, 2.76]} color="#f5faff" texture="snow" season={season} />
          <Box at={[-0.48, 2.50, 0.04]} size={[0.56, 0.10, 2.70]} color="#eff7ff" texture="snow" season={season} />
          <Box at={[0.48, 2.50, -0.04]} size={[0.56, 0.10, 2.70]} color="#eff7ff" texture="snow" season={season} />
          <Box at={[-0.86, 2.22, 0]} size={[0.64, 0.10, 2.72]} color="#eaf4fc" texture="snow" season={season} />
          <Box at={[0.86, 2.22, 0]} size={[0.64, 0.10, 2.72]} color="#eaf4fc" texture="snow" season={season} />
          <Box at={[-1.28, 1.86, 0]} size={[0.68, 0.11, 2.72]} color="#f2f8ff" texture="snow" season={season} />
          <Box at={[1.28, 1.86, 0]} size={[0.68, 0.11, 2.72]} color="#f2f8ff" texture="snow" season={season} />
          <Box at={[-0.77, 2.95, -0.53]} size={[0.52, 0.10, 0.52]} color="#ffffff" texture="snow" season={season} />
          <Box at={[0, 0.28, 1.53]} size={[0.92, 0.05, 0.56]} color="#eef6ff" texture="snow" season={season} />
        </>
      )}

      {/* Cool stone chimney with hearth cap */}
      <Box at={[-0.77, 2.38, -0.53]} size={[0.39, 0.82, 0.40]} color="#6a727f" texture="stoneBrick" season={season} />
      <Box at={[-0.77, 2.83, -0.53]} size={[0.52, 0.14, 0.52]} color="#828b99" texture="stoneBrick" season={season} />
      <Box at={[-0.77, 2.91, -0.53]} size={[0.24, 0.04, 0.24]} color="#353942" />

      {/* Warm cedar plank door */}
      <Box at={[0, 0.68, 1.19]} size={[0.65, 1.01, 0.14]} color="#5e3a21" texture="wood" season={season} />
      <Box at={[0, 0.65, 1.27]} size={[0.45, 0.83, 0.10]} color="#855635" texture="plank" season={season} />
      <Box at={[0.13, 0.62, 1.34]} size={[0.06, 0.06, 0.06]} color="#f0cb72" roughness={0.35} />
      {/* Tiny warm porch lantern sconce */}
      <Box
        at={[0.42, 1.02, 1.22]}
        size={[0.11, 0.14, 0.11]}
        color="#ffe296"
        emissive="#ffbe4f"
        emissiveIntensity={0.75}
        roughness={0.32}
      />

      {/* Warm golden glowing paned front windows */}
      {[-0.89, 0.89].map(x => (
        <group key={x} position={[x, 1.00, 1.17]}>
          <Box at={[0, 0, 0]} size={[0.63, 0.60, 0.13]} color="#5c3820" texture="wood" season={season} />
          <Box
            at={[0, 0, 0.07]}
            size={[0.46, 0.42, 0.04]}
            color={paneColor}
            emissive="#ffbe4f"
            emissiveIntensity={windowGlow}
            roughness={0.30}
          />
          <Box at={[0, 0, 0.095]} size={[0.048, 0.43, 0.04]} color="#6b4225" texture="wood" season={season} />
          <Box at={[0, 0, 0.095]} size={[0.47, 0.044, 0.04]} color="#6b4225" texture="wood" season={season} />
          <Box at={[0, -0.25, 0.11]} size={[0.66, 0.09, 0.22]} color="#6f4629" texture="plank" season={season} />
          {snowCaps && (
            <Box at={[0, -0.19, 0.14]} size={[0.60, 0.04, 0.14]} color="#f2f8ff" texture="snow" season={season} />
          )}
        </group>
      ))}

      {/* Warm golden glowing paned side window */}
      <Box at={[1.38, 1.00, 0.12]} size={[0.09, 0.58, 0.74]} color="#5c3820" texture="wood" season={season} />
      <Box
        at={[1.44, 1.00, 0.12]}
        size={[0.05, 0.40, 0.56]}
        color={paneColor}
        emissive="#ffbe4f"
        emissiveIntensity={windowGlow}
        roughness={0.30}
      />
      <Box at={[1.47, 1.00, 0.12]} size={[0.03, 0.41, 0.048]} color="#6b4225" />
      <Box at={[1.47, 1.00, 0.12]} size={[0.03, 0.044, 0.57]} color="#6b4225" />

      {/* Timber porch steps */}
      <Box at={[0, 0.13, 1.53]} size={[0.96, 0.26, 0.58]} color="#7d5233" texture="plank" season={season} />
      <Box at={[0, 0.07, 1.85]} size={[1.02, 0.14, 0.20]} color="#6b4428" texture="plank" season={season} />
    </group>
  )
}

export function Bank({ season = 'summer' }: { season?: SeasonId }) {
  const snowCaps = SEASONS[season].terrain.snowCaps
  const cozyWindow = season === 'winter' || season === 'autumn'
  const windowGlow = cozyWindow ? 0.68 : 0.48

  return (
    <group>
      {/* Crisp pale marble/limestone stepped foundation & grand front stairs */}
      <Box at={[0, 0.11, 0.14]} size={[3.44, 0.21, 2.52]} color="#b9c6d6" texture="stoneBrick" season={season} />
      <Box at={[0, 0.27, 0.05]} size={[3.24, 0.20, 2.40]} color="#cdd7e3" texture="stoneBrick" season={season} />
      <Box at={[0, 0.10, 1.51]} size={[1.64, 0.20, 0.46]} color="#d5dfe9" texture="stoneBrick" season={season} />
      <Box at={[0, 0.05, 1.78]} size={[1.76, 0.10, 0.24]} color="#c4d0de" texture="stoneBrick" season={season} />

      {/* Main pale marble hall */}
      <Box at={[0, 1.02, -0.30]} size={[2.86, 1.47, 1.60]} color="#dfe6ee" texture="stoneBrick" season={season} />
      {/* Subtle marble cornice band */}
      <Box at={[0, 1.68, -0.30]} size={[2.94, 0.10, 1.68]} color="#edf2f7" texture="stoneBrick" season={season} />

      {/* Grand entrance portal with warm dark wood double doors */}
      <Box at={[0, 1.02, 0.53]} size={[0.86, 1.36, 0.14]} color="#b4c1d1" texture="stoneBrick" season={season} />
      <Box at={[0, 0.94, 0.62]} size={[0.58, 1.08, 0.10]} color="#6b4a31" texture="plank" season={season} />
      <Box at={[0, 0.94, 0.68]} size={[0.04, 1.04, 0.03]} color="#4d331f" />
      <Box at={[-0.08, 0.92, 0.69]} size={[0.05, 0.09, 0.04]} color="#f2c961" roughness={0.35} />
      <Box at={[0.08, 0.92, 0.69]} size={[0.05, 0.09, 0.04]} color="#f2c961" roughness={0.35} />
      <Box
        at={[0, 1.56, 0.62]}
        size={[0.56, 0.16, 0.06]}
        color="#ffe396"
        emissive="#ffbe4f"
        emissiveIntensity={windowGlow}
        roughness={0.30}
      />

      {/* Four crisp pale marble fluted columns */}
      {[-1.24, -0.70, 0.70, 1.24].map(x => (
        <group key={x} position={[x, 0, 1.02]}>
          <Box at={[0, 0.41, 0]} size={[0.32, 0.14, 0.32]} color="#c9d4e0" texture="stoneBrick" season={season} />
          <Box at={[0, 1.02, 0]} size={[0.23, 1.13, 0.23]} color="#e8eef5" texture="stoneBrick" season={season} />
          <Box at={[0, 1.02, 0.115]} size={[0.05, 1.04, 0.03]} color="#cfd9e6" />
          <Box at={[0, 1.62, 0]} size={[0.32, 0.14, 0.33]} color="#dce4ee" texture="stoneBrick" season={season} />
          {snowCaps && (
            <Box at={[0, 1.70, 0.11]} size={[0.30, 0.04, 0.10]} color="#f6fbff" texture="snow" season={season} />
          )}
        </group>
      ))}

      {/* Stepped classical marble entablature & triangular pediment */}
      <Box at={[0, 1.79, 0]} size={[3.48, 0.27, 2.56]} color="#cdd7e3" texture="stoneBrick" season={season} />
      <Box at={[0, 1.98, 0.06]} size={[3.26, 0.15, 2.38]} color="#dfe6ee" texture="stoneBrick" season={season} />
      <Box at={[0, 2.13, 0.12]} size={[2.68, 0.18, 2.08]} color="#cdd7e3" texture="stoneBrick" season={season} />
      <Box at={[0, 2.30, 0.16]} size={[1.88, 0.17, 1.76]} color="#dfe6ee" texture="stoneBrick" season={season} />
      <Box at={[0, 2.45, 0.18]} size={[1.12, 0.14, 1.56]} color="#e8eef5" texture="stoneBrick" season={season} />

      {/* Crisp winter snow caps on classical pediment & eaves */}
      {snowCaps && (
        <>
          <Box at={[0, 2.56, 0.18]} size={[1.18, 0.09, 1.60]} color="#f6fbff" texture="snow" season={season} />
          <Box at={[-0.78, 2.40, 0.16]} size={[0.56, 0.08, 1.76]} color="#eef6ff" texture="snow" season={season} />
          <Box at={[0.78, 2.40, 0.16]} size={[0.56, 0.08, 1.76]} color="#eef6ff" texture="snow" season={season} />
          <Box at={[0, 1.95, -1.04]} size={[3.44, 0.08, 0.46]} color="#eef6ff" texture="snow" season={season} />
          <Box at={[0, 0.22, 1.51]} size={[1.56, 0.04, 0.42]} color="#f2f8ff" texture="snow" season={season} />
        </>
      )}

      {/* Gold bank crest emblem on the marble pediment */}
      <Box at={[0, 2.26, 1.06]} size={[0.46, 0.42, 0.14]} color="#b4c1d1" texture="stoneBrick" season={season} />
      <Box
        at={[0, 2.26, 1.15]}
        size={[0.28, 0.26, 0.08]}
        color="#f2c24f"
        emissive="#e6a825"
        emissiveIntensity={0.35}
        roughness={0.35}
      />

      {/* Twin warm golden glowing paned side windows */}
      {[-0.04, -0.74].map(z => (
        <group key={z} position={[1.45, 1.04, z]}>
          <Box at={[0, 0, 0]} size={[0.12, 0.68, 0.50]} color="#b4c1d1" texture="stoneBrick" season={season} />
          <Box
            at={[0.05, 0, 0]}
            size={[0.05, 0.50, 0.34]}
            color="#ffe394"
            emissive="#ffbe4f"
            emissiveIntensity={windowGlow}
            roughness={0.30}
          />
          <Box at={[0.08, 0, 0]} size={[0.03, 0.50, 0.04]} color="#9aa8ba" />
          <Box at={[0.08, 0, 0]} size={[0.03, 0.04, 0.35]} color="#9aa8ba" />
        </group>
      ))}
    </group>
  )
}
