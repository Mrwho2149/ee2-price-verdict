# ee2-price-verdict

Exiled Exchange 2 με χρωματιστές γραμμές ΚΡΑΤΑ / ΔΕΝ ΑΞΙΖΕΙ ανά νόμισμα και αυτόματη αναζήτηση και για τα rares.

## Πώς δουλεύει
- Κάθε 3 ώρες το GitHub ελέγχει αν βγήκε νέα έκδοση του [Exiled Exchange 2](https://github.com/Kvan7/Exiled-Exchange-2/releases).
- Αν βγήκε, το `apply-custom.mjs` βάζει τις αλλαγές στον κώδικα και χτίζεται νέο `app.asar` για Windows.
  Ανεβαίνει ως release με το ίδιο όνομα, π.χ. `v1.0.104` → `ee2-custom.zip`.
- Το `PoE2 Price Check.ahk`, όταν πατάς Play, βλέπει ποια έκδοση EE2 έχεις.
  Αν δεν έχει ήδη μαρκάρισμα, κατεβάζει το σωστό zip και το βάζει πριν ανοίξει το EE2.

## Αν αποτύχει
Το GitHub στέλνει email «Run failed». Το EE2 συνεχίζει να δουλεύει κανονικά, απλώς χωρίς τα χρώματα.
Συνήθως φταίει ότι το EE2 άλλαξε το σημείο του κώδικα όπου μπαίνουν οι αλλαγές
(το μήνυμα λέει `anchor not found: ...`). Τότε διορθώνεται το `apply-custom.mjs`.

Χειροκίνητο χτίσιμο: **Actions → Build EE2 with price verdict → Run workflow**
(με κενό tag για την τελευταία έκδοση· με «force» ξαναχτίζεται και αυτή που ήδη υπάρχει).

## Αρχεία
- `custom/`: τα νέα αρχεία (υπολογισμός διάμεσου, χρωματιστές γραμμές, ρυθμίσεις «Price colors»)
- `apply-custom.mjs`: βάζει τα αρχεία και τις 3 μικρές αλλαγές στον κώδικα του EE2
- `.github/workflows/build.yml`: ο αυτόματος έλεγχος και το χτίσιμο
- `PoE2 Price Check.ahk`: το script του AutoHotkey (Launch Options του Steam)
