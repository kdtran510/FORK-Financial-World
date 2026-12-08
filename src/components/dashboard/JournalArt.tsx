import cashSprite from '../../../assets/textures/journal-cash.png'
import carSprite from '../../../assets/textures/journal-car.png'
import homeSprite from '../../../assets/textures/journal-home.png'
import investmentsSprite from '../../../assets/textures/journal-investments.png'

export type JournalAssetId = 'cash' | 'car' | 'home' | 'investments'

const art: Record<JournalAssetId, { source: string; label: string }> = {
  cash: { source: cashSprite, label: 'Rotating pixel art bank representing cash' },
  car: { source: carSprite, label: 'Rotating pink pixel art car' },
  home: { source: homeSprite, label: 'Rotating pixel art cottage' },
  investments: { source: investmentsSprite, label: 'Rotating pixel art oak representing investments' },
}

export function JournalArt({ asset }: { asset: JournalAssetId }) {
  const { source, label } = art[asset]
  return (
    <div className="journal-art" role="img" aria-label={label}>
      <div className="journal-sprite" style={{ backgroundImage: `url(${source})` }} />
    </div>
  )
}
