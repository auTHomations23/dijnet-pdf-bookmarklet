# Díjnet PDF számlamentő – bookmarklet

Egy független, ingyenes böngészős segédeszköz a **saját** Díjnet-fiókodban elérhető számlák PDF-formátumú, ZIP-be rendezett mentéséhez. Nincs szükség böngészőbővítményre, külön programra vagy újabb bejelentkezésre. A mentés a böngésződben történik, manuális indítással.

## Telepítés

1. A GitHubon nyisd meg a `Dijnet-PDF.html` fájlt, és a *Download raw file* gombbal mentsd le a gépedre (vagy töltsd le a repository ZIP-jét, és csomagold ki).
2. Nyisd meg a letöltött HTML-fájlt a saját böngésződben. Megjelenik a zöld **Díjnet v2 – új számlák** gomb.
3. Kapcsold be a könyvjelzősávot:
   - **Windows, Chrome vagy Edge:** `Ctrl+Shift+B`.
   - **macOS, Chrome vagy Edge:** `Cmd+Shift+B`.
   - **macOS, Safari:** Nézet → Kedvencek sáv megjelenítése.
4. Húzd a zöld gombot a könyvjelzősávba. **Ne kattints rá a telepítőoldalon.** Ha a húzás nem működik, hozz létre egy normál könyvjelzőt, majd a szerkesztőjében az URL mezőbe másold a telepítőlap „Ha a húzás nem működik” részében lévő teljes `javascript:` címet.

## Használat

1. Jelentkezz be a [Díjnet](https://www.dijnet.hu/) weboldalán a saját fiókodba.
2. Válaszd a **Számlák keresése** menüt; állítsd be a megfelelő időszakot és futtasd le a keresést.
3. A találati listán kattints az előzőleg mentett bookmarkletre. A felugró panel megmutatja a már megjegyzett és az új számlák számát.
4. Első alkalommal használd az **Első új számla** gombot. Ellenőrizd a letöltött PDF-et; ezután a teljes látható listát az **Új számlák** gombbal mentheted.
5. A futás végén kattints a **ZIP mentése** gombra. Nyisd meg a letöltött ZIP-et, és ellenőrizd a fájlokat.
6. Csak sikeres letöltés és ellenőrzés után kattints a **ZIP megérkezett – megjegyzés** gombra, majd erősítsd meg. Így a sikeresen feldolgozott számlák nem szerepelnek újra a következő futásban.

A ZIP a szolgáltatók szerint mappázott PDF-eket tartalmaz. Ha a találatok több oldalon jelennek meg, ismételd meg a mentést minden oldalon. Egy futás alatt ne nyiss másik Díjnet-fület, és ne frissítsd az oldalt. A program sorban, kb. három másodpercenként küld kérést; nagyobb lista esetén a letöltés több percig tarthat. A futást a **Leállítás** gombbal megszakíthatod, a kész részt elmentheted. Ne indíts párhuzamos futásokat.

## Adatvédelem és korlátok

- A nyilvános kiadás nem tartalmaz előre betöltött számlaazonosítókat, jelszót, fiókadatot vagy személyes PDF-et. Első indításkor az előzménylista üres.
- A program a saját, bejelentkezett Díjnet-füleden működik. Kizárólag ugyanarra a Díjnet-domainre küld lekéréseket, nem olvassa ki a jelszó vagy a sütik értékét, nincs külső szerver, telemetria vagy adatfeltöltés.
- A megjegyzett számlákhoz a szolgáltató, dátum és számlaszám alapján képzett helyi lenyomatot tárol. A böngésző nem ellenőrzi a merevlemezen lévő ZIP tényleges megérkezését, ezért kell külön megerősítés. Ellenőrizd, hogy minden szükséges csatolmány megvan.
- Az előzmények a használt böngészőprofil webhelyadataiban vannak. Másik böngésző, gép vagy privát mód külön előzményeket jelenthet. Közösen használt gépen használj külön profilt. A webhelyadatok törlése elveszítheti a korábbi bejegyzéseket. A **Mind újra** gombbal a látható listát újból letöltheted.
- A ZIP nincs titkosítva: a számlákat biztonságos helyen tárold. A kód nem fizet, nem töröl és nem módosít számlaadatot, de a számlák megnyitása megtekintésnek számíthat a Díjneten.
- Ez nem hivatalos Díjnet-termék. A weboldal változásával a bookmarklet működése megszakadhat. Ne kapcsold ki a böngésződ biztonsági beállításait. Csak a saját, jogszerűen hozzáférhető számláidhoz használd, a [Díjnet ÁSZF](https://www.dijnet.hu/hu/beagyazott/aszf.html) betartásával. Ha a szolgáltatás korlátozza a kéréseket, állítsd le a futást.
- A futás legfeljebb 150 MB PDF-adatot és 1000 fájlt gyűjt össze. Ha eléri a határt, mentsd a részeredményt, majd szűkítsd a keresést.

## Kompatibilitás és tesztelés

A megoldás modern böngésző-API-kat használ, ezért nem macOS-specifikus. A személyes előzményverziót Safari alatt ténylegesen kipróbálták; ez a nyilvános kiadás automatizált, mesterséges számlákkal végzett teszten ment át. A Windows/Chrome/Edge és Firefox működését valódi Díjnet-fiókkal még nem ellenőriztük, így ezek várhatóan támogatottak, de nem garantáltak. Első alkalommal mindig egy számlával próbáld ki.

## Fejlesztőknek

- `bookmarklet.js`: olvasható JavaScript-forrás.
- `Dijnet-PDF.html`: önálló, telepíthető HTML-fájl, amelybe a forrást beágyaztuk.
- `test.cjs`: szimulált böngészőkörnyezettel végzett Node.js-teszt. Futtatás: `node test.cjs` (Node.js 20+).

A szimuláció a mentés, a ZIP-megerősítés, a független számlaazonosító, az újrafuttatáskor való kihagyás és a hibás letöltés kezelését ellenőrzi. Nem küld hálózati kérést a Díjnetre. A teszt ideiglenes ZIP-et készít (`test-download.zip`), amely kizárólag szintetikus tesztadatot tartalmaz.

Hibajelentésnél ne tölts fel valódi számlát, azonosítót, képernyőképen látható személyes adatot vagy bejelentkezési információt.
