// Tempo em segundos. Posições de recorte seguem as dimensões das artes originais.
export const settings = {
  rain: { drops: 1350, slope: -.21, speed: 1 },
  wind: { base: .42, gust: 1.05, coat: 1, interval: [5,12] },
  fog: { density: .86, speed: 1 },
  bats: { count: 7, interval: [13,26] },
  lightning: { interval: [42,78], reflection: .82 },
  judgment: { gem: 1, aura: .86, pulse: [3,5], echo: .35 },
  time: { passage: 6, mistStart: 2.2, swap: 4.2, reveal: 4.8, judgment: 5, internal: .78, shake: 3 },
  mix: { garoa: .61, vento: .24, trovao: .18, pulso: .38, revoada: .43,
    'pact-accept': .68, 'pact-confirm': .76, clique: .82, airy: .49, bruma: .93, impacto: .85, sino: .61, eco: .48 }
}
