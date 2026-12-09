import type { CarBodyStyle, CarTrimOption } from '../types/vehicle.ts'

export type PaintSwatch = {
  id: string
  name: string
  hex: string
  keywords: readonly string[]
}

export const CAR_PAINT_SWATCHES: readonly PaintSwatch[] = [
  { id: 'red', name: 'Cherry Red', hex: '#d92f2f', keywords: ['red', 'cherry', 'crimson', 'scarlet'] },
  { id: 'blue', name: 'Ocean Blue', hex: '#2e74c7', keywords: ['blue', 'ocean', 'navy', 'cobalt'] },
  { id: 'green', name: 'Forest Green', hex: '#3c8c5c', keywords: ['green', 'forest', 'emerald', 'sage'] },
  { id: 'yellow', name: 'Sunburst Yellow', hex: '#e5b32e', keywords: ['yellow', 'gold', 'sunburst'] },
  { id: 'white', name: 'Pearl White', hex: '#eef3f8', keywords: ['white', 'pearl', 'ivory', 'snow'] },
  { id: 'silver', name: 'Slate Silver', hex: '#8d99a8', keywords: ['silver', 'gray', 'grey', 'slate'] },
  { id: 'black', name: 'Midnight Black', hex: '#2d323e', keywords: ['black', 'midnight', 'charcoal', 'dark'] },
  { id: 'orange', name: 'Burnt Orange', hex: '#de6d2c', keywords: ['orange', 'copper', 'sunset'] },
  { id: 'lavender', name: 'Lavender Mist', hex: '#8d74c7', keywords: ['purple', 'lavender', 'violet'] },
  { id: 'sand', name: 'Sandstone', hex: '#c4a478', keywords: ['tan', 'beige', 'sand', 'sandstone', 'brown'] },
]

export type CarCatalogSeed = {
  id: string
  make: string
  model: string
  refYear: number
  refPrice: number
  bodyStyle: CarBodyStyle
  mpg: number
  fuelType: 'gas' | 'hybrid' | 'ev'
  insuranceTier: 1 | 2 | 3 | 4
  maintenanceTier: 1 | 2 | 3 | 4
  depreciationRate: number
  defaultPaint: string
  trim?: CarTrimOption
  aliases?: readonly string[]
}

const seed = (
  id: string,
  make: string,
  model: string,
  refYear: number,
  refPrice: number,
  bodyStyle: CarBodyStyle,
  mpg: number,
  fuelType: 'gas' | 'hybrid' | 'ev',
  insuranceTier: 1 | 2 | 3 | 4,
  maintenanceTier: 1 | 2 | 3 | 4,
  depreciationRate: number,
  defaultPaint: string,
  trim?: CarTrimOption,
  aliases?: readonly string[],
): CarCatalogSeed => ({
  id,
  make,
  model,
  refYear,
  refPrice,
  bodyStyle,
  mpg,
  fuelType,
  insuranceTier,
  maintenanceTier,
  depreciationRate,
  defaultPaint,
  trim,
  aliases,
})

export const CAR_CATALOG: readonly CarCatalogSeed[] = [
  // FORK Signature Benchmark
  seed('trail-gt', 'Fernwood', 'Trail GT', 2020, 8500, 'sports', 26, 'gas', 1, 2, 0.09, '#d92f2f', 'spoiler', ['starter', 'fork']),

  // Economy & Student Compact Cars
  seed('honda-civic', 'Honda', 'Civic', 2020, 18900, 'sedan', 34, 'gas', 1, 1, 0.08, '#2e74c7', 'standard', ['ex', 'lx', 'touring']),
  seed('toyota-corolla', 'Toyota', 'Corolla', 2020, 17800, 'sedan', 35, 'gas', 1, 1, 0.075, '#8d99a8', 'standard', ['le', 'se']),
  seed('mazda-3', 'Mazda', 'Mazda3', 2020, 18400, 'hatchback', 31, 'gas', 1, 1, 0.09, '#d92f2f', 'standard', ['mazda 3']),
  seed('honda-fit', 'Honda', 'Fit', 2018, 13400, 'hatchback', 36, 'gas', 1, 1, 0.07, '#e5b32e'),
  seed('subaru-impreza', 'Subaru', 'Impreza', 2019, 15900, 'hatchback', 31, 'gas', 1, 2, 0.085, '#2e74c7', 'roofrack'),
  seed('vw-golf', 'Volkswagen', 'Golf', 2019, 16500, 'hatchback', 32, 'gas', 2, 2, 0.095, '#eef3f8'),
  seed('hyundai-elantra', 'Hyundai', 'Elantra', 2020, 15600, 'sedan', 35, 'gas', 1, 1, 0.10, '#8d99a8'),
  seed('kia-forte', 'Kia', 'Forte', 2020, 14900, 'sedan', 35, 'gas', 1, 1, 0.10, '#2e74c7'),
  seed('nissan-sentra', 'Nissan', 'Sentra', 2020, 14600, 'sedan', 33, 'gas', 1, 1, 0.105, '#2d323e'),
  seed('toyota-prius', 'Toyota', 'Prius', 2020, 21200, 'hatchback', 52, 'hybrid', 1, 1, 0.075, '#3c8c5c'),
  seed('honda-accord', 'Honda', 'Accord', 2020, 22400, 'sedan', 33, 'gas', 2, 1, 0.085, '#2d323e'),
  seed('toyota-camry', 'Toyota', 'Camry', 2020, 22800, 'sedan', 34, 'gas', 2, 1, 0.08, '#eef3f8'),
  seed('nissan-altima', 'Nissan', 'Altima', 2020, 17400, 'sedan', 32, 'gas', 2, 2, 0.11, '#8d99a8'),
  seed('subaru-legacy', 'Subaru', 'Legacy', 2020, 19800, 'sedan', 30, 'gas', 2, 2, 0.09, '#3c8c5c'),
  seed('hyundai-sonata', 'Hyundai', 'Sonata', 2020, 18900, 'sedan', 32, 'gas', 2, 2, 0.10, '#2e74c7'),
  seed('kia-k5', 'Kia', 'K5', 2021, 21500, 'sedan', 31, 'gas', 2, 2, 0.10, '#8d99a8', 'standard', ['optima']),
  seed('ford-focus', 'Ford', 'Focus', 2017, 10200, 'hatchback', 32, 'gas', 1, 2, 0.10, '#2e74c7'),
  seed('ford-fusion', 'Ford', 'Fusion', 2018, 13800, 'sedan', 28, 'gas', 1, 2, 0.10, '#8d99a8'),
  seed('chevy-malibu', 'Chevrolet', 'Malibu', 2019, 14500, 'sedan', 31, 'gas', 1, 2, 0.105, '#2d323e'),
  seed('chevy-cruze', 'Chevrolet', 'Cruze', 2018, 11400, 'sedan', 33, 'gas', 1, 2, 0.10, '#d92f2f'),
  seed('mitsubishi-mirage', 'Mitsubishi', 'Mirage', 2020, 10800, 'hatchback', 39, 'gas', 1, 1, 0.11, '#8d74c7'),
  seed('toyota-yaris', 'Toyota', 'Yaris', 2018, 12900, 'hatchback', 35, 'gas', 1, 1, 0.08, '#d92f2f'),
  seed('scion-tc', 'Scion', 'tC', 2015, 9800, 'coupe', 26, 'gas', 2, 1, 0.085, '#de6d2c'),
  seed('mini-cooper', 'MINI', 'Cooper', 2019, 17900, 'hatchback', 31, 'gas', 2, 3, 0.10, '#d92f2f'),
  seed('vw-jetta', 'Volkswagen', 'Jetta', 2020, 16800, 'sedan', 34, 'gas', 2, 2, 0.095, '#eef3f8'),
  seed('mazda-6', 'Mazda', 'Mazda6', 2019, 18200, 'sedan', 29, 'gas', 2, 1, 0.09, '#d92f2f', 'standard', ['mazda 6']),
  seed('toyota-corolla-hybrid', 'Toyota', 'Corolla Hybrid', 2021, 20600, 'sedan', 52, 'hybrid', 1, 1, 0.07, '#eef3f8'),
  seed('honda-insight', 'Honda', 'Insight', 2020, 19800, 'sedan', 52, 'hybrid', 1, 1, 0.08, '#8d99a8'),
  seed('kia-soul', 'Kia', 'Soul', 2020, 14800, 'hatchback', 30, 'gas', 1, 1, 0.095, '#de6d2c'),
  seed('hyundai-veloster', 'Hyundai', 'Veloster', 2019, 15200, 'hatchback', 30, 'gas', 2, 2, 0.095, '#e5b32e'),

  // Compact & Midsize SUVs / Crossovers
  seed('toyota-rav4', 'Toyota', 'RAV4', 2021, 26800, 'suv', 30, 'gas', 2, 1, 0.075, '#eef3f8', 'roofrack', ['rav 4']),
  seed('honda-crv', 'Honda', 'CR-V', 2021, 26200, 'suv', 30, 'gas', 2, 1, 0.08, '#2e74c7', 'standard', ['crv']),
  seed('subaru-crosstrek', 'Subaru', 'Crosstrek', 2021, 23900, 'suv', 30, 'gas', 2, 2, 0.075, '#de6d2c', 'roofrack'),
  seed('subaru-outback', 'Subaru', 'Outback', 2021, 25400, 'suv', 29, 'gas', 2, 2, 0.08, '#3c8c5c', 'roofrack'),
  seed('subaru-forester', 'Subaru', 'Forester', 2021, 24800, 'suv', 29, 'gas', 2, 2, 0.08, '#c4a478', 'roofrack'),
  seed('mazda-cx5', 'Mazda', 'CX-5', 2021, 23600, 'suv', 28, 'gas', 2, 1, 0.09, '#d92f2f', 'standard', ['cx5']),
  seed('mazda-cx30', 'Mazda', 'CX-30', 2021, 21400, 'suv', 28, 'gas', 2, 1, 0.09, '#2e74c7', 'standard', ['cx30']),
  seed('hyundai-tucson', 'Hyundai', 'Tucson', 2021, 21900, 'suv', 28, 'gas', 2, 2, 0.10, '#8d99a8'),
  seed('kia-sportage', 'Kia', 'Sportage', 2021, 21400, 'suv', 26, 'gas', 2, 2, 0.10, '#2d323e'),
  seed('ford-escape', 'Ford', 'Escape', 2020, 18900, 'suv', 30, 'gas', 2, 2, 0.105, '#2e74c7'),
  seed('ford-bronco-sport', 'Ford', 'Bronco Sport', 2022, 26400, 'suv', 26, 'gas', 2, 2, 0.09, '#c4a478', 'roofrack'),
  seed('ford-bronco', 'Ford', 'Bronco', 2022, 39800, 'suv', 20, 'gas', 3, 2, 0.07, '#3c8c5c', 'offroad'),
  seed('chevy-equinox', 'Chevrolet', 'Equinox', 2020, 18400, 'suv', 28, 'gas', 2, 2, 0.11, '#8d99a8'),
  seed('jeep-wrangler', 'Jeep', 'Wrangler', 2020, 31500, 'suv', 21, 'gas', 3, 3, 0.065, '#3c8c5c', 'offroad'),
  seed('jeep-cherokee', 'Jeep', 'Grand Cherokee', 2020, 27400, 'suv', 21, 'gas', 3, 3, 0.10, '#2d323e'),
  seed('toyota-4runner', 'Toyota', '4Runner', 2020, 36900, 'suv', 18, 'gas', 3, 1, 0.055, '#c4a478', 'offroad'),
  seed('toyota-highlander', 'Toyota', 'Highlander', 2021, 33800, 'suv', 24, 'gas', 2, 1, 0.08, '#eef3f8'),
  seed('honda-pilot', 'Honda', 'Pilot', 2021, 31900, 'suv', 22, 'gas', 2, 1, 0.085, '#8d99a8'),
  seed('kia-telluride', 'Kia', 'Telluride', 2022, 36500, 'suv', 22, 'gas', 2, 2, 0.075, '#3c8c5c', 'roofrack'),
  seed('hyundai-palisade', 'Hyundai', 'Palisade', 2022, 35800, 'suv', 22, 'gas', 2, 2, 0.08, '#eef3f8'),
  seed('ford-explorer', 'Ford', 'Explorer', 2021, 29400, 'suv', 23, 'gas', 2, 2, 0.10, '#2d323e'),
  seed('chevy-tahoe', 'Chevrolet', 'Tahoe', 2021, 46900, 'suv', 17, 'gas', 3, 3, 0.09, '#2d323e'),
  seed('lexus-rx350', 'Lexus', 'RX 350', 2020, 36200, 'suv', 23, 'gas', 3, 2, 0.085, '#eef3f8', 'standard', ['rx350']),
  seed('bmw-x3', 'BMW', 'X3', 2020, 30800, 'suv', 26, 'gas', 3, 3, 0.115, '#2e74c7', 'standard', ['x3']),
  seed('bmw-x5', 'BMW', 'X5', 2020, 41500, 'suv', 23, 'gas', 4, 4, 0.12, '#2d323e', 'standard', ['x5']),
  seed('audi-q5', 'Audi', 'Q5', 2020, 29600, 'suv', 25, 'gas', 3, 3, 0.115, '#8d99a8', 'standard', ['q5']),
  seed('mercedes-glc300', 'Mercedes-Benz', 'GLC 300', 2020, 31200, 'suv', 25, 'gas', 3, 4, 0.12, '#eef3f8', 'standard', ['glc']),
  seed('porsche-macan', 'Porsche', 'Macan', 2020, 44900, 'suv', 21, 'gas', 4, 4, 0.10, '#2e74c7'),
  seed('porsche-cayenne', 'Porsche', 'Cayenne', 2020, 52800, 'suv', 20, 'gas', 4, 4, 0.11, '#2d323e'),
  seed('land-rover-defender', 'Land Rover', 'Defender', 2022, 57400, 'suv', 19, 'gas', 4, 4, 0.09, '#3c8c5c', 'offroad'),
  seed('volvo-xc60', 'Volvo', 'XC60', 2021, 32900, 'suv', 25, 'gas', 3, 3, 0.11, '#eef3f8'),
  seed('honda-hrv', 'Honda', 'HR-V', 2021, 20900, 'suv', 30, 'gas', 1, 1, 0.08, '#8d74c7', 'standard', ['hrv']),
  seed('toyota-corolla-cross', 'Toyota', 'Corolla Cross', 2022, 23800, 'suv', 32, 'gas', 1, 1, 0.075, '#3c8c5c'),

  // Pickup Trucks
  seed('ford-maverick', 'Ford', 'Maverick', 2022, 25400, 'truck', 37, 'hybrid', 2, 1, 0.07, '#2e74c7', 'bedliner'),
  seed('ford-ranger', 'Ford', 'Ranger', 2020, 27200, 'truck', 23, 'gas', 2, 2, 0.08, '#de6d2c', 'bedliner'),
  seed('ford-f150', 'Ford', 'F-150', 2020, 33900, 'truck', 21, 'gas', 2, 2, 0.08, '#2e74c7', 'bedliner', ['f150']),
  seed('toyota-tacoma', 'Toyota', 'Tacoma', 2020, 32400, 'truck', 20, 'gas', 2, 1, 0.055, '#c4a478', 'bedliner', ['taco']),
  seed('toyota-tundra', 'Toyota', 'Tundra', 2020, 36800, 'truck', 16, 'gas', 3, 1, 0.065, '#eef3f8', 'bedliner'),
  seed('chevy-colorado', 'Chevrolet', 'Colorado', 2020, 26800, 'truck', 22, 'gas', 2, 2, 0.085, '#d92f2f', 'bedliner'),
  seed('chevy-silverado', 'Chevrolet', 'Silverado 1500', 2020, 33200, 'truck', 19, 'gas', 2, 2, 0.085, '#2d323e', 'bedliner', ['silverado']),
  seed('gmc-sierra', 'GMC', 'Sierra 1500', 2020, 36500, 'truck', 19, 'gas', 3, 2, 0.085, '#8d99a8', 'bedliner', ['sierra']),
  seed('ram-1500', 'Ram', '1500', 2020, 31900, 'truck', 20, 'gas', 2, 2, 0.09, '#d92f2f', 'bedliner', ['dodge ram']),
  seed('honda-ridgeline', 'Honda', 'Ridgeline', 2021, 31800, 'truck', 21, 'gas', 2, 1, 0.08, '#8d99a8', 'bedliner'),
  seed('nissan-frontier', 'Nissan', 'Frontier', 2022, 28900, 'truck', 20, 'gas', 2, 2, 0.085, '#3c8c5c', 'bedliner'),
  seed('jeep-gladiator', 'Jeep', 'Gladiator', 2021, 35400, 'truck', 19, 'gas', 3, 3, 0.08, '#de6d2c', 'offroad'),
  seed('rivian-r1t', 'Rivian', 'R1T', 2023, 61900, 'truck', 70, 'ev', 4, 3, 0.11, '#3c8c5c', 'bedliner', ['r1t']),
  seed('ford-f150-lightning', 'Ford', 'F-150 Lightning', 2023, 52400, 'truck', 70, 'ev', 3, 2, 0.12, '#2e74c7', 'bedliner', ['lightning']),
  seed('tesla-cybertruck', 'Tesla', 'Cybertruck', 2024, 78500, 'truck', 82, 'ev', 4, 3, 0.11, '#8d99a8', 'bedliner'),

  // Electric Vehicles (EVs)
  seed('tesla-model-3', 'Tesla', 'Model 3', 2021, 27400, 'ev', 132, 'ev', 3, 2, 0.115, '#eef3f8', 'standard', ['model3', 'm3']),
  seed('tesla-model-y', 'Tesla', 'Model Y', 2022, 33800, 'ev', 122, 'ev', 3, 2, 0.11, '#2d323e', 'standard', ['modely']),
  seed('tesla-model-s', 'Tesla', 'Model S', 2021, 51900, 'ev', 120, 'ev', 4, 3, 0.125, '#d92f2f', 'standard', ['models']),
  seed('tesla-model-x', 'Tesla', 'Model X', 2021, 56400, 'ev', 102, 'ev', 4, 3, 0.125, '#eef3f8', 'standard', ['modelx']),
  seed('chevy-bolt-ev', 'Chevrolet', 'Bolt EV', 2020, 15900, 'hatchback', 118, 'ev', 1, 1, 0.10, '#2e74c7', 'standard', ['bolt']),
  seed('hyundai-ioniq-5', 'Hyundai', 'Ioniq 5', 2022, 31400, 'ev', 114, 'ev', 3, 2, 0.115, '#8d99a8', 'standard', ['ioniq5']),
  seed('hyundai-ioniq-6', 'Hyundai', 'Ioniq 6', 2023, 33900, 'ev', 140, 'ev', 3, 2, 0.12, '#2d323e', 'standard', ['ioniq6']),
  seed('kia-ev6', 'Kia', 'EV6', 2022, 32200, 'ev', 117, 'ev', 3, 2, 0.115, '#d92f2f', 'standard', ['ev 6']),
  seed('ford-mach-e', 'Ford', 'Mustang Mach-E', 2022, 32900, 'ev', 103, 'ev', 3, 2, 0.12, '#2e74c7', 'standard', ['mach e', 'mache']),
  seed('vw-id4', 'Volkswagen', 'ID.4', 2022, 26800, 'ev', 107, 'ev', 2, 2, 0.12, '#eef3f8', 'standard', ['id4']),
  seed('polestar-2', 'Polestar', '2', 2022, 29400, 'ev', 107, 'ev', 3, 2, 0.13, '#8d99a8', 'standard', ['polestar']),
  seed('bmw-i4', 'BMW', 'i4', 2023, 44900, 'ev', 109, 'ev', 4, 3, 0.12, '#2e74c7', 'standard', ['i4']),
  seed('porsche-taycan', 'Porsche', 'Taycan', 2021, 69500, 'ev', 80, 'ev', 4, 4, 0.125, '#eef3f8'),
  seed('rivian-r1s', 'Rivian', 'R1S', 2023, 66900, 'suv', 73, 'ev', 4, 3, 0.105, '#e5b32e', 'roofrack', ['r1s']),
  seed('nissan-leaf', 'Nissan', 'Leaf', 2019, 12900, 'hatchback', 112, 'ev', 1, 1, 0.125, '#eef3f8'),
  seed('lucid-air', 'Lucid', 'Air', 2023, 56900, 'ev', 131, 'ev', 4, 3, 0.13, '#c4a478'),

  // Minivans & Utility Vans
  seed('honda-odyssey', 'Honda', 'Odyssey', 2020, 27900, 'van', 22, 'gas', 2, 2, 0.085, '#8d99a8'),
  seed('toyota-sienna', 'Toyota', 'Sienna', 2021, 35900, 'van', 36, 'hybrid', 2, 1, 0.07, '#eef3f8'),
  seed('chrysler-pacifica', 'Chrysler', 'Pacifica', 2020, 22400, 'van', 22, 'gas', 2, 2, 0.11, '#2e74c7'),
  seed('kia-carnival', 'Kia', 'Carnival', 2022, 31900, 'van', 22, 'gas', 2, 2, 0.09, '#2d323e'),
  seed('ford-transit-connect', 'Ford', 'Transit Connect', 2020, 21200, 'van', 26, 'gas', 2, 2, 0.10, '#eef3f8'),
  seed('mercedes-sprinter', 'Mercedes-Benz', 'Sprinter', 2021, 44900, 'van', 20, 'gas', 3, 3, 0.09, '#c4a478', 'roofrack'),

  // Coupes, Sport Compacts, Muscle & Luxury
  seed('mazda-miata', 'Mazda', 'MX-5 Miata', 2020, 24400, 'coupe', 30, 'gas', 3, 1, 0.065, '#d92f2f', 'spoiler', ['miata', 'mx5']),
  seed('subaru-brz', 'Subaru', 'BRZ', 2022, 27800, 'coupe', 24, 'gas', 3, 2, 0.075, '#2e74c7', 'spoiler', ['brz']),
  seed('toyota-gr86', 'Toyota', 'GR86', 2022, 28400, 'coupe', 24, 'gas', 3, 1, 0.07, '#d92f2f', 'spoiler', ['gt86', '86']),
  seed('subaru-wrx', 'Subaru', 'WRX', 2020, 25900, 'sedan', 23, 'gas', 3, 3, 0.08, '#2e74c7', 'spoiler', ['sti']),
  seed('honda-civic-si', 'Honda', 'Civic Si', 2020, 24200, 'sedan', 31, 'gas', 3, 2, 0.07, '#de6d2c', 'spoiler'),
  seed('honda-civic-type-r', 'Honda', 'Civic Type R', 2021, 39800, 'hatchback', 25, 'gas', 4, 2, 0.05, '#eef3f8', 'spoiler', ['ctr', 'type r']),
  seed('vw-gti', 'Volkswagen', 'Golf GTI', 2020, 24600, 'hatchback', 28, 'gas', 3, 2, 0.09, '#d92f2f', 'spoiler', ['gti']),
  seed('ford-mustang', 'Ford', 'Mustang', 2020, 26900, 'coupe', 24, 'gas', 3, 2, 0.085, '#e5b32e', 'spoiler', ['gt']),
  seed('chevy-camaro', 'Chevrolet', 'Camaro', 2020, 27400, 'coupe', 23, 'gas', 3, 2, 0.09, '#2e74c7', 'spoiler'),
  seed('dodge-challenger', 'Dodge', 'Challenger', 2020, 26800, 'coupe', 21, 'gas', 4, 3, 0.09, '#de6d2c', 'spoiler'),
  seed('dodge-charger', 'Dodge', 'Charger', 2020, 25900, 'sedan', 21, 'gas', 4, 3, 0.095, '#2d323e', 'spoiler'),
  seed('nissan-z', 'Nissan', 'Z', 2023, 41200, 'sports', 22, 'gas', 4, 2, 0.08, '#e5b32e', 'spoiler', ['370z', '400z']),
  seed('toyota-supra', 'Toyota', 'GR Supra', 2021, 47900, 'sports', 25, 'gas', 4, 3, 0.075, '#d92f2f', 'spoiler', ['supra']),
  seed('chevy-corvette', 'Chevrolet', 'Corvette', 2021, 68900, 'sports', 19, 'gas', 4, 3, 0.075, '#de6d2c', 'spoiler', ['c8']),
  seed('bmw-330i', 'BMW', '330i', 2020, 27400, 'sedan', 30, 'gas', 3, 3, 0.115, '#eef3f8', 'standard', ['3 series', '330']),
  seed('bmw-m3', 'BMW', 'M3', 2021, 66500, 'sports', 19, 'gas', 4, 4, 0.085, '#3c8c5c', 'spoiler', ['m3']),
  seed('audi-a4', 'Audi', 'A4', 2020, 25800, 'sedan', 28, 'gas', 3, 3, 0.115, '#8d99a8', 'standard', ['a4']),
  seed('mercedes-c300', 'Mercedes-Benz', 'C 300', 2020, 26900, 'sedan', 28, 'gas', 3, 4, 0.12, '#2d323e', 'standard', ['c300']),
  seed('lexus-is350', 'Lexus', 'IS 350', 2021, 35400, 'sedan', 23, 'gas', 3, 2, 0.08, '#2e74c7', 'standard', ['is350']),
  seed('acura-integra', 'Acura', 'Integra', 2023, 28900, 'hatchback', 32, 'gas', 2, 2, 0.085, '#eef3f8'),
  seed('infiniti-q50', 'Infiniti', 'Q50', 2020, 24200, 'sedan', 23, 'gas', 3, 3, 0.12, '#2d323e', 'standard', ['q50']),
  seed('genesis-g70', 'Genesis', 'G70', 2021, 29800, 'sedan', 24, 'gas', 3, 2, 0.105, '#d92f2f', 'standard', ['g70']),
  seed('porsche-cayman', 'Porsche', '718 Cayman', 2020, 59400, 'sports', 24, 'gas', 4, 4, 0.06, '#e5b32e', 'spoiler', ['cayman']),
  seed('porsche-911', 'Porsche', '911', 2020, 108500, 'sports', 20, 'gas', 4, 4, 0.045, '#8d99a8', 'spoiler', ['carrera']),
  seed('nissan-gtr', 'Nissan', 'GT-R', 2019, 98500, 'sports', 18, 'gas', 4, 4, 0.05, '#eef3f8', 'spoiler', ['gtr']),
  seed('audi-r8', 'Audi', 'R8', 2020, 148000, 'sports', 16, 'gas', 4, 4, 0.055, '#d92f2f', 'spoiler', ['r8']),
  seed('lamborghini-huracan', 'Lamborghini', 'Huracan', 2020, 235000, 'sports', 15, 'gas', 4, 4, 0.05, '#e5b32e', 'spoiler', ['lambo']),
]
