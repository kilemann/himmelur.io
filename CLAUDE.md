# Himmelur
Sol- og månekalender for valgt sted og dato. Én HTML-fil (`index.html`), ingen avhengigheter.
Nettside: https://kilemann.github.io/himmelur.io/

## Regler for alt arbeid i dette repoet
- Svar brukeren på norsk. Commit-meldinger på norsk, med versjon først (f.eks. «Appnavn 1.4.0: kort beskrivelse»).
- Hver endring får nytt versjonsnummer (MAJOR.MINOR.PATCH) og en linje i endringsloggen. Versjonen skal være lik på alle stedene under.
- Lever rett på `main` når resultatet er godt nok og testene er grønne. Kjør `git fetch origin main` og rebase før push.
- Testdrevet utvikling (TDD) bare når brukeren ber om det. Eksisterende tester kjøres alltid før push.
- Tekniske påstander skal sjekkes mot dokumentasjon eller kilde, ikke gjettes.
- Appen står på samlesida (kilemann.github.io). Den skal vise navn, versjon og en (i)-knapp øverst til venstre. (i) åpner info-vinduet med bruksanvisning og versjonsliste. Oppdater versjonslista der ved hver ny versjon.
- Publiseres med GitHub Pages fra `main` (rot). Det tar noen minutter før endringen er ute.

## Versjon står her
- `package.json` (`version`, f.eks. 1.8.0)
- `index.html`: overskriften `<span class="ver">v1.8</span>` og versjonslista i info-vinduet (`<b>v1.8</b>`). I appen vises versjonen kort (v1.8 = 1.8.0)
- `README.md`: tittel og lista under «Versjoner»

## Tester
`npm test` (Node 22, ingen avhengigheter). Testene kjører appens eget skript i en simulert nettleser (`test/harness.js`, `test/load.js`).
`test/release.test.js` sjekker at versjonen er lik overalt. Astronomien er sjekket mot Meeus, *Astronomical Algorithms*.

## Viktig
- Info-knappen (i) og navn/versjon øverst til venstre er mønsteret de andre appene følger.
