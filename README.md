# Himmelur v1.16

Sol og måne for valgt sted og dato: opp- og nedgang, høyde og retning nå, daglengde gjennom året, månefase, solverv og jevndøgn.

Appen er én fil, `index.html`, uten byggesteg. Åpne den direkte, eller bruk GitHub Pages.

## Tester
Appen er utviklet med test først (TDD) fra og med v1.7. Testene kjører appens eget skript i en simulert nettleser, så de prøver nøyaktig den koden som ligger i `index.html`.

```
npm test
```

Krever Node 22 eller nyere. Ingen avhengigheter.

| Fil | Hva den tester |
|---|---|
| `test/astronomy.test.js` | Sol, måne, faser, solverv og jevndøgn mot Meeus' eksempler og kjente tider, opp- og nedgang, midnattssol og mørketid |
| `test/helpers.test.js` | Tidssoner og sommertid, ukenummer, formatering, byliste, koordinater, avstand, lagret sted |
| `test/app.test.js` | Klokke, datovalg, kalender, årsslider, stedsvalg, GPS og at ingen tall blir NaN |
| `test/robusthet.test.js` | Ugyldig lagret sted, tastatur, «over horisont» ved oppgang og nedgang, to solnedganger samme døgn, tallrad under diagrammet, kalenderrader, sidens `<head>` |
| `test/solbane.test.js` | Solbane-seksjonen: Baltimore-tallene fra referansebildet, solvervdatoer, sørlig halvkule, polare steder, diagram og kort |
| `test/skins.test.js` | Skins: valg, lagring, følger systemet, meny og tastatur, alle tokens definert, kontrast (WCAG) for hvert skin |
| `test/lys.test.js` | Gyllen time og tussmørke mot egen NOAA-utregning, polare steder, tekst og fargebånd, og skalaen i døgndiagrammet |
| `test/faner.test.js` | Faner: innhold, bytte, lagring, tastatur og at diagrammene tegnes når fanen vises |
| `test/kart.test.js` | Kartet: projeksjon, solhøyde per piksel, klokkeslett, sommertid og steder utenfor kartet |
| `test/release.test.js` | Versjonsnummer og endringslogg er like overalt |
| `test/harness.js` | Den simulerte nettleseren |

Ved ny versjon: skriv testen først, endre så appen, og oppdater versjon i `package.json`, overskriften i `index.html`, endringsloggen i info-vinduet og lista under.

## Versjoner
- **v1.16** – Ny fane «Kart»: dagslys, tussmørke og natt over Europa for valgt dag, med egen slider fra midnatt til midnatt. Kartdata: Natural Earth (public domain), bygget med `tools/kart.mjs`.
- **v1.15** – Klokkeboksen har nå samme størrelse for alle datoer på alle skjermbredder.
- **v1.14** – Fanen Året heter nå Solbanen.
- **v1.13** – Årsslideren er nå synlig i alle tre fanene, rett under datoen. «Tilbake til i dag» ligger i slideren.
- **v1.12** – Appen er delt i tre faner: I dag, Lys og Året. Fanene ligger under datoen på PC og nederst på mobil, og sist brukte fane huskes. «Tilbake til i dag» står nå under datoen og er synlig i alle faner. Datoboksen har samme høyde for alle datoer på mobil, så siden ikke hopper når du blar.
- **v1.11** – Ny seksjon «Når blir det mørkt?» med gyllen time og borgerlig, nautisk og astronomisk tussmørke, morgen og kveld. Rettet: solkurven i døgndiagrammet flater ikke lenger ut om natten, og enhjørningen i Rainbow dekker ikke lenger månekurven.
- **v1.10** – Fem skins: Mørk, Himmel, Lys, Solnedgang og Rainbow (som i PLC SignalScope), valgt med paletten ved siden av (i). Valget huskes; uten valg følger appen systemet. Lys har fått litt mørkere sol- og vinterfarge for bedre lesbarhet.
- **v1.9** – Ny seksjon «Solbanen»: sommer- og vintersolverv i samme diagram med middagshøyde, oppgang, nedgang og daglengde, og tidspunktene da sommersola står like høyt som vintersola ved middag. Rettet: døgndiagrammet klippes ikke lenger på smale telefoner (320–360 px).
- **v1.8** – Rettelser: tåler ugyldig lagret sted, tastatur ignoreres i info-vinduet og med Alt/Ctrl/Cmd, «over horisont» skifter ved riktig tidspunkt, begge solnedgangene vises når midnattssolen tar slutt, maks høyde og daglengde under diagrammet med lesbar tekst på mobil, kalenderen viser bare nødvendige uker, ryddig `<head>`.
- **v1.7** – Ingen endringer i hvordan appen virker. Automatiske tester lagt til.
- **v1.6** – Kristiansand er standardby ved første besøk.
- **v1.5** – Døgnkurven står over årsslideren, og viser maks høyde for sol og måne og daglengde.
- **v1.4** – GPS-knapp for egen posisjon, med automatisk oppdatering når tilgang er gitt.
- **v1.3** – Nytt navn: Himmelur (tidligere Sol & Måne).
- **v1.2** – Årsslider med daglengdekurve, større kalender, døgnskive, neste solverv og jevndøgn, info-vindu.
- **v1.1** – Pilknapper for forrige og neste dag.
- **v1.0** – Første versjon.
