import { useLayoutEffect, useRef } from 'react'
import { outfits } from '../../game/player'
import './LocationScene.css'

type LocationArt = {
  place: 'bank' | 'housing' | 'car' | 'investments' | 'journal' | 'setup' | 'studio'
  outfit?: string
  savings?: number
  earned?: boolean
  investments?: number
  paint?: string
  housing?: string
  owned?: boolean
}

type LocationSceneProps = LocationArt & {
  actions: readonly { label: string; onClick: () => void }[]
  collapsed?: boolean
}

export function LocationScene({
  place, outfit, savings, earned, investments, paint, housing, owned, actions, collapsed,
}: LocationSceneProps) {
  const canvas = useRef<HTMLCanvasElement>(null)
  useLayoutEffect(() => {
    const context = canvas.current?.getContext('2d')
    if (context) draw(context, { place, outfit, savings, earned, investments, paint, housing, owned })
  }, [place, outfit, savings, earned, investments, paint, housing, owned])

  return (
    <div className="location-scene" data-compact={collapsed} data-place={place}>
      <canvas ref={canvas} width={176} height={68} aria-hidden="true" />
      {actions.map(({ label, onClick }) => (
        <button key={label} type="button" onClick={onClick}>
          <span>{label}</span>
        </button>
      ))}
    </div>
  )
}

// Draw in the original 176 × 68 pixel grid. Only the display size changes.
function draw(ctx: CanvasRenderingContext2D, { place, outfit = '#00acb3', earned, investments = 0, savings = 0, paint = '#c63242', owned, housing }: LocationArt) {
  function r(x: number, y: number, w: number, h: number, color: string) {
    ctx.fillStyle = color
    ctx.fillRect(x, y, w, h)
  }
  const dark = '#442a26', wood = '#9e5031', amber = '#e4994a', light = '#ffd786', gold = '#ffbd22', cream = '#ffedb3', sea = '#1d5863', navy = '#20374a'
  function panel(x: number, y: number, w: number, h: number, color: string) {
    r(x, y, w, h, dark)
    r(x + 1, y + 1, w - 2, h - 2, color)
    r(x + 1, y + 1, w - 2, 1, light)
  }
  function disc(x: number, y: number, z: number, color: string) {
    for (let j = -z; j <= z; j++) {
      const a = Math.round(Math.sqrt(z * z - j * j))
      r(x - a, y + j, 2 * a + 1, 1, color)
    }
  }
  function coins(x: number, y: number, count: number) {
    for (let j = 0; j < count; j++) {
      const t = y - j * 3
      r(x, t, 9, 3, '#aa5320')
      r(x, t, 9, 2, gold)
      r(x + 1, t, 6, 1, cream)
      r(x + 2, t + 1, 2, 1, '#ffe35c')
    }
  }
  function plant(x: number, y: number) {
    panel(x - 5, y - 7, 11, 8, '#ca5733')
    r(x - 6, y - 7, 13, 2, amber)
    r(x, y - 19, 1, 12, '#28432c')
    for (const [dx, dy] of [[-5, -14], [3, -12], [1, -20], [-3, -18], [6, -17]]) {
      disc(x + dx, y + dy, 4, '#196450')
      r(x + dx - 2, y + dy - 3, 5, 4, '#459844')
      r(x + dx - 1, y + dy - 3, 3, 2, '#98cf48')
    }
  }
  function windowAt(x: number) {
    panel(x, 6, 36, 32, '#64bdef')
    r(x + 2, 17, 32, 19, '#a8ebff')
    r(x + 6, 13, 10, 2, '#fffbed')
    r(x + 9, 11, 4, 3, '#fffbed')
    disc(x + 26, 12, 4, '#ffe27a')
    for (let i = 0; i < 8; i++) {
      const h = (i * 7) % 11 + 4
      r(x + 2 + 4 * i, 36 - h, 4, h, i % 2 ? '#5794ad' : '#397689')
      r(x + 3 + 4 * i, 37 - h, 2, 2, cream)
    }
    r(x + 17, 7, 2, 30, wood)
    r(x, 21, 36, 2, wood)
    panel(x - 2, 36, 40, 4, wood)
  }
  function person(x: number, y: number) {
    r(x - 8, y, 17, 13, navy)
    r(x - 5, y, 11, 11, sea)
    r(x - 2, y, 5, 6, cream)
    r(x, y + 2, 2, 6, '#e15236')
    r(x - 7, y - 13, 15, 14, dark)
    r(x - 5, y - 10, 11, 10, '#f0ae6c')
    r(x - 7, y - 14, 12, 5, '#663929')
    r(x - 3, y - 15, 9, 4, dark)
    r(x - 6, y - 10, 4, 3, dark)
    for (const i of [-2, 4])
      r(x + i, y - 6, 1, 2, navy)
    r(x, y - 2, 3, 1, '#a14a31')
  }
  r(0, 0, 176, 68, { bank: '#39787a', housing: '#e5b473', car: '#41617a', investments: '#6f995e', journal: '#c5925e', setup: '#578e92', studio: '#a67c72' }[place])
  for (let x = 0; x < 176; x += 8)
    r(x, 0, 1, 44, '#00000013')
  for (let y = 42; y < 68; y += 5)
    for (let x = 0; x < 176; x += 10)
      r(x, y, 10, 5, (x / 10 + y) % 2 ? '#ba7248' : '#d99153')
  panel(-2, 39, 180, 6, wood)
  panel(-2, -3, 180, 7, wood)
  for (const x of [2, 165]) {
    panel(x, 3, 9, 49, wood)
    r(x + 2, 5, 2, 43, amber)
    panel(x - 1, 4, 11, 5, amber)
    panel(x - 1, 45, 11, 7, amber)
  }
  windowAt(70)
  for (const x of [60, 116]) {
    r(x, 0, 1, 10, dark)
    disc(x, 12, 6, '#ffbd5540')
    disc(x, 12, 4, cream)
    r(x - 5, 9, 11, 2, amber)
    r(x - 3, 7, 7, 2, wood)
  }
  if (place === 'bank') {
    panel(15, 7, 38, 40, '#243541')
    panel(17, 9, 34, 36, '#754533')
    for (let j = 0; j < 3; j++) {
      r(19, 12 + j * 11, 30, 8, dark)
      r(18, 20 + j * 11, 32, 2, amber)
      for (let i = 0; i < 3; i++)
        coins(20 + i * 10, 17 + j * 11, Math.min(3, Math.max(0, Math.ceil(savings / 150) - (6 - j * 3 + i) * 3)))
    }
    person(88, 29)
    panel(60, 37, 56, 17, wood)
    for (const x of [63, 81, 99])
      panel(x, 40, 14, 11, '#b96937')
    panel(57, 35, 62, 5, amber)
    coins(63, 32, 2)
    panel(102, 29, 9, 6, sea)
    panel(121, 8, 40, 41, '#54647a')
    panel(123, 10, 36, 37, '#7d9ca4')
    for (const [z, col] of [[16, navy], [14, '#bed7d3'], [12, '#62828e'], [8, navy], [6, amber], [4, gold]] as const)
      disc(141, 28, z, col)
    for (let i = 0; i < 8; i++)
      disc(141 + Math.round(10 * Math.cos(i * Math.PI / 4)), 28 + Math.round(10 * Math.sin(i * Math.PI / 4)), 1, cream)
    r(140, 23, 2, 10, cream)
    r(136, 27, 10, 2, cream)
    panel(152, 23, 8, 10, navy)
    r(154, 26, 4, 2, '#8acf5b')
    plant(13, 57)
    plant(162, 57)
    if (earned) {
      r(45, 6, 6, 13, '#bf3228')
      disc(48, 14, 5, '#d1851d')
      disc(48, 14, 4, gold)
      r(47, 11, 2, 6, cream)
      r(45, 13, 6, 2, cream)
    }
  }
  else if (place === 'studio') {
    // Dressing mirror, brass clothes rail and folded knits.
    panel(60, 5, 56, 51, amber)
    panel(63, 8, 50, 45, '#9ac3c4')
    r(65, 10, 4, 40, '#c5e1d8')
    r(71, 10, 2, 40, '#c5e1d8')
    person(88, 29)
    r(81, 29, 15, 12, outfit)
    r(82, 31, 2, 9, '#ffffff30')
    r(92, 31, 3, 10, '#00000022')
    r(78, 30, 4, 9, outfit)
    r(96, 30, 4, 9, outfit)
    r(85, 29, 7, 2, cream)
    r(82, 41, 13, 4, navy)
    for (const x of [82, 90]) {
      r(x, 44, 5, 6, navy)
      r(x - 1, 49, 7, 3, cream)
    }
    panel(15, 12, 41, 3, amber)
    for (const [i, { color }] of outfits.entries()) {
      const x = 17 + i * 9
      r(x + 3, 15, 2, 4, gold)
      panel(x, 18, 10, 18, color)
      r(x + 2, 20, 2, 13, '#ffffff44')
      panel(126 + i % 2 * 15, 34 - Math.floor(i / 2) * 5, 16, 6, color)
    }
    panel(121, 39, 39, 15, wood)
    panel(125, 42, 31, 8, amber)
    r(138, 44, 5, 2, gold)
    plant(36, 53)
  }
  else if (place === 'housing') {
    panel(15, 21, 11, 32, wood)
    panel(22, 32, 64, 18, housing === 'commuter' ? sea : housing === 'shared_apt' ? '#788349' : '#d05148')
    panel(23, 29, 22, 8, cream)
    r(46, 32, 38, 4, '#fff4ce69')
    panel(21, 46, 67, 6, amber)
    panel(106, 34, 46, 5, wood)
    r(109, 39, 4, 15, dark)
    r(145, 39, 4, 15, dark)
    panel(115, 21, 20, 13, navy)
    r(118, 24, 14, 7, '#80bfcd')
    plant(157, 53)
  }
  else if (place === 'car') {
    for (const x of [19, 127]) {
      panel(x, 8, 30, 32, navy)
      for (let i = 0; i < 3; i++) {
        panel(x + 2, 10 + i * 9, 26, 8, '#5d7481')
        r(x + 5, 13 + i * 9, 16, 1, cream)
      }
    }
    panel(29, 33, 118, 16, paint)
    panel(54, 19, 63, 23, paint)
    panel(59, 21, 53, 15, '#327791')
    r(63, 24, 45, 3, '#8cd3eb')
    r(86, 21, 4, 15, dark)
    r(30, 36, 114, 6, '#ffffff35')
    if (owned) {
      disc(136, 16, 4, gold)
      disc(136, 16, 2, navy)
      r(139, 15, 10, 3, gold)
      r(146, 18, 3, 2, gold)
    }
    r(135, 36, 10, 5, cream)
    for (const x of [54, 121]) {
      disc(x, 47, 10, navy)
      disc(x, 47, 6, '#a8c2c6')
      disc(x, 47, 3, sea)
    }
  }
  else if (place === 'investments') {
    windowAt(20)
    windowAt(120)
    panel(67, 41, 43, 15, wood)
    r(84, 18, 9, 24, wood)
    for (const [x, y] of [[72, 25], [102, 23], [85, 15], [90, 24]]) {
      disc(x, y, 12, '#216743')
      disc(x - 2, y - 3, 10, '#69aa37')
      disc(x - 4, y - 6, 6, '#a3d946')
      if (investments > 0)
        disc(x + 1, y, 3, gold)
    }
    coins(53, 48, Math.min(7, Math.ceil(investments / 250)))
    plant(39, 53)
    plant(134, 53)
  }
  else {
    plant(22, 54)
    plant(151, 54)
    panel(36, 13, 103, 42, wood)
    for (const x of [40, 90]) {
      panel(x, 15, 46, 37, cream)
      for (let j = 0; j < 4; j++)
        r(x + 5, 32 + 4 * j, 31 - j * 3, 1, '#bf8d54')
    }
    if (place === 'setup')
      person(63, 28)
    else {
      disc(63, 24, 6, gold)
      disc(63, 24, 4, amber)
    }
    panel(103, 19, 20, 12, sea)
    r(109, 15, 7, 12, '#bf4138')
    if (earned && place === 'journal') {
      disc(112, 26, 5, gold)
      disc(112, 26, 2, cream)
    }
  }
}
