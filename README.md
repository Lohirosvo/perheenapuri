# Perheenapuri

Kodin arjen apuri ja Hoitajanapurin sisarsovellus. Tehty Tanelinrannan päiväkodin (Seinäjoki) perheille.
Verkko-osoite: https://lohirosvo.github.io/perheenapuri/

- Yksi itsenäinen `index.html` (vanilla JS, inline CSS ja SVG, ei ulkoisia resursseja).
- Ei lasten tietoja, ei evästeitä. Tallennus vain, jos käyttäjä itse kytkee ”Muista valintani” päälle.
  Silloin `localStorage`-avaimeen `perheenapuri.v1.asetukset` tallentuvat vain ikäryhmä, rutiinien vaiheet ja järjestys sekä merkkiäänen valinta.
- Ei verkkoyhteyksiä oletuksena. OpenStreetMap ladataan vasta napautuksesta.
- Etusivun haku (versio 1.1): hakee vain sovelluksen omasta sisällöstä tällä laitteella, hakusanoja ei tallenneta eikä lähetetä. Sama hakukone kuin Hoitajanapurissa.

## Tiedostot (GitHub Pages)

| Tiedosto | Tarkoitus |
|---|---|
| `index.html` | Sovellus. Toimii myös yksinään (file://). |
| `manifest.webmanifest` | Kotivalikkoon lisääminen. |
| `sw.js` | Offline-välimuisti. Poistaa vain omat `perheenapuri-`-alkuiset vanhat välimuistit. |
| `apple-touch-icon.png`, `icon-192.png`, `icon-512.png`, `icon-maskable-512.png` | Kuvakkeet. |

Kun muutat mitä tahansa tiedostoa, nosta `sw.js`:n `CACHE`-versiota (esim. `perheenapuri-v1.0.1`).

**Sama alkuperä:** kaikki `lohirosvo.github.io/…`-sovellukset jakavat saman `localStorage`n ja `CacheStorage`n.
Siksi avaimet ja välimuistit on nimetty etuliitteellä. Tarkista, että Hoitajanapurin `sw.js` poistaa vain
`hoitajanapuri-`-alkuiset välimuistit – muuten se voi tyhjentää Perheenapurin offline-välimuistin.

---

## Kotiin-koodi, versio 1

Hoitajanapuri tuottaa ryhmätason koodin (tai QR-koodin), jonka Perheenapuri lukee ja näyttää ”Jatka kotona” -ideoina.
Koodissa on **vain** viikon teema ja leikkien tunnisteet. Ei vapaata tekstiä, ei nimiä, ei päivämääriä.

### Muoto

```
K1-Tnn-Annn[-Annn …]-C
```

| Osa | Merkitys |
|---|---|
| `K1` | Muodon versio. `K` = Kotiin, `1` = versio. |
| `Tnn` | Teematunniste `T01`–`T99` yhteisestä listasta. `T00` = ei teemaa. |
| `Annn` | 1–6 leikin tunnistetta `A001`–`A999`, ei toistoja. |
| `C` | Tarkistusmerkki `0–9A–Z`, ISO 7064 MOD 37,36 laskettuna ilman väliviivoja. |

Esimerkki: `K1-T01-A033-A051-A043-T` (Talvi luonnossa: Lumilinnan arkkitehdit, Lumienkelit ja lumiukot, Pilvimatka-rentoutus).
Enimmäispituus 39 merkkiä.

QR-koodiin laitetaan osoite, jolloin puhelimen kamera avaa Perheenapurin suoraan:

```
https://lohirosvo.github.io/perheenapuri/#kotiin=K1-T01-A033-A051-A043-T
```

Osoitteen `#`-osa ei lähde palvelimelle selaimen pyynnössä. Perheenapuri poistaa koodin osoiteriviltä heti luettuaan sen.

### Lukijan säännöt (Perheenapuri)

1. Yli 300 merkin syöte hylätään ennen jäsentämistä.
2. `kotiin=`-osan jälkeinen teksti otetaan, isot kirjaimet, välilyönnit pois.
3. Versio luetaan ensin: muu kuin `K1` → ”päivitä sovellus”.
4. Koko koodin on täsmättävä: `^K1-T\d{2}(?:-A\d{3}){1,6}-[0-9A-Z]$`. Muuten hylätään.
5. Tarkistusmerkin on täsmättävä. Toistuva tunniste → hylätään.
6. Tuntemattomat leikki-ID:t ohitetaan ja niiden määrä kerrotaan. Jos yhtään tuttua ei ole, hylätään.
7. Näytetään vain sovelluksen omaa sisältöä tunnisteiden perusteella. Koodista ei koskaan näytetä tekstiä.

### Viitetoteutus (sama koodi Hoitajanapuriin)

```js
const ALNUM = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';
function checkChar(payload){            // ISO 7064 MOD 37,36
  let p = 36;
  for(const ch of payload.replace(/-/g, '')){
    const v = ALNUM.indexOf(ch); if(v < 0) return '?';
    let s = (p + v) % 36; if(s === 0) s = 36;
    p = (s * 2) % 37;
  }
  return ALNUM[(37 - p) % 36];
}
function makeKoodi(theme, ids){          // esim. makeKoodi('T01', ['A033','A051'])
  const p = ['K1', theme].concat(ids).join('-');
  return p + '-' + checkChar(p);
}
```

Simuloitu testi (3000 satunnaista koodia): yksittäisen numeron kirjoitusvirhe havaittiin 364 500 / 364 500 tapauksessa,
vierekkäisten numeroiden vaihto 21 461 / 21 565 tapauksessa (noin 0,5 % jää huomaamatta).

### Yhteiset teemat (ei koskaan uudelleenkäyttöä)

| ID | Teema | ID | Teema |
|---|---|---|---|
| T01 | Talvi luonnossa | T09 | Sää ja vuodenajat |
| T02 | Kevät herää | T10 | Sadut ja tarinat |
| T03 | Kesä ja vesi | T11 | Musiikki ja rytmi |
| T04 | Syksyn aarteet | T12 | Ruoka ja aistit |
| T05 | Tunteet | T13 | Lähiympäristö ja liikenne |
| T06 | Kaveritaidot | T14 | Rakentelu ja tutkiminen |
| T07 | Liikkuva keho | T15 | Tanelinlampi |
| T08 | Eläimet | T16 | Juhlat ja perinteet |

### Leikkien tunnisteet

- `A001`–`A060`: Hoitajanapuri 1.2:n leikkipankki **nykyisessä järjestyksessä** (lista: `docs/aktiviteetit.json`).
- `A061`–`A499`: Hoitajanapuriin myöhemmin lisättävät leikit.
- `A501`–`A999`: Perheenapurin kotileikit (nyt `A501`–`A513`).
- Tunnistetta ei koskaan vaihdeta eikä käytetä uudelleen. Leikin nimen ja kuvauksen saa muuttaa. Poistetun leikin ID jää varatuksi.

---

## Mitä Hoitajanapuriin pitää myöhemmin lisätä

1. **Pysyvä `id`-kenttä** jokaiseen leikkipankin riviin (`{id:'A001', n:'Sadutushetki', …}`), arvot `docs/aktiviteetit.json`:sta.
   Nyt leikit tunnistetaan vain taulukon paikasta, joka muuttuu, jos rivejä lisätään väliin.
2. **Teemavalikko** (T01–T16) vapaan teemakentän rinnalle. Vapaa teemateksti ei saa koskaan mennä koodiin.
3. **Kotiin-vinkki-näkymä:** valitse teema ja 1–6 leikkiä (esim. päiväsuunnitelmasta) → näytä koodi ja QR-koodi
   tulostettavaksi ilmoitustaululle. Käytä yllä olevaa `makeKoodi`-funktiota.
4. **QR-kooderi ilman ulkoisia resursseja:** offline-vaatimuksen vuoksi QR-koodin piirto pitää tehdä sovelluksen omalla
   koodilla (vanilla JS, noin 300–500 riviä). CDN-kirjastoa ei voi käyttää.
5. **Yhteinen rauhoittumiskeino:** Perheenapurin `A510` Puhallusleikki kannattaa lisätä Hoitajanapurin leikkipankkiin samalla ID:llä,
   jotta rauhoittumiskeinot ovat täsmälleen samat molemmissa.
6. **Siirtymät:** Perheenapurissa on Hoitajanapurin 8 siirtymää muuttumattomina sekä 3 kotisiirtymää (`hampaat`, `satu`, `matkaan`).
   Jos ne otetaan päiväkotiin, käytetään samoja tunnisteita ja loruja.
7. **`sw.js`:n välimuistin siivous** vain omalla etuliitteellä (ks. yllä).

## Kehitys

`lahde/`-kansiossa ovat koontiskriptit: `extract.js` poimii Hoitajanapurin leikkipankin ja antaa ID:t,
`compose.js` kokoaa `index.html`:n pohjasta (`template.html`), kotidatasta (`koti_data.js`) ja kuvakkeesta (`icon.svg`).

```
node extract.js hoitajanapuri/index.html hn_A.json
node compose.js
```

Kun Hoitajanapuriin lisätään pysyvät ID:t, `extract.js` kannattaa muuttaa lukemaan `id`-kentät suoraan.
