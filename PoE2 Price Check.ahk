#Requires AutoHotkey v2.0
#SingleInstance Force
Persistent

; Μπαίνει στις Launch Options του Path of Exile 2 στο Steam:
;   "C:\Program Files\AutoHotkey\v2\AutoHotkey64.exe" "<διαδρομή>\PoE2 Price Check.ahk" %command%
; Τότε ξεκινάει το παιχνίδι, το Exiled Exchange 2 και το πλαϊνό κουμπί όλα μαζί,
; και κλείνουν όλα μαζί όταν κλείσει το παιχνίδι.
;
; Αν το Exiled Exchange 2 έχει ενημερωθεί, το script κατεβάζει πρώτα την
; έκδοση με τις χρωματιστές γραμμές από το GitHub (ee2-price-verdict) και τη βάζει.

GameExe := "PathOfExileSteam.exe"
EE2Exe := "Exiled Exchange 2.exe"
EE2Dir := EnvGet("LOCALAPPDATA") "\Programs\Exiled Exchange 2"
EE2Path := EE2Dir "\" EE2Exe
Repo := "Mrwho2149/ee2-price-verdict"
StartedEE2 := false

; 0. Μαρκάρισμα για την έκδοση του EE2 που είναι εγκατεστημένη
try UpdateCustomEE2()

; 1. Exiled Exchange 2
if !ProcessExist(EE2Exe) {
    Run EE2Path
    StartedEE2 := true
}

; 2. Το παιχνίδι (το Steam δίνει την εντολή του μέσω %command%)
if A_Args.Length {
    cmd := ""
    for arg in A_Args
        cmd .= (InStr(arg, " ") ? '"' arg '"' : arg) " "
    ; Το παιχνίδι πρέπει να ξεκινάει από τον δικό του φάκελο
    SplitPath A_Args[1], , &GameDir
    if (GameDir = "")
        GameDir := "E:\SteamLibrary\steamapps\common\Path of Exile 2"
    Run Trim(cmd), GameDir
}

; 3. Περιμένει να ανοίξει το παιχνίδι και κλείνει τα πάντα όταν κλείσει
if ProcessWait(GameExe, 120)
    SetTimer CheckGame, 3000
else if A_Args.Length
    ExitApp

CheckGame() {
    global StartedEE2
    if !ProcessExist(GameExe) {
        if StartedEE2
            ProcessClose EE2Exe
        ExitApp
    }
}

; Βάζει το app.asar με τις χρωματιστές γραμμές, αν λείπει για αυτή την έκδοση.
UpdateCustomEE2() {
    global EE2Dir, EE2Path, EE2Exe, Repo
    if !FileExist(EE2Path)
        return
    ver := FileGetVersion(EE2Path)              ; π.χ. 1.0.103.0
    parts := StrSplit(ver, ".")
    if parts.Length < 3
        return
    ver := parts[1] "." parts[2] "." parts[3]   ; 1.0.103
    res := EE2Dir "\resources"
    marker := res "\ee2-custom-version.txt"
    installed := FileExist(marker) ? Trim(FileRead(marker)) : ""
    base := "https://github.com/" Repo "/releases/download/v" ver

    ; build.txt λέει ποιο χτίσιμο είναι το τελευταίο για αυτή την έκδοση (π.χ. 1.0.104-7)
    wanted := ""
    bfile := A_Temp "\ee2-custom-build.txt"
    try {
        Download base "/build.txt", bfile
        wanted := Trim(FileRead(bfile))
        FileDelete bfile
    }
    if !RegExMatch(wanted, "^\Q" ver "\E(-\d+)?$")
        wanted := ""
    if (wanted != "" && installed = wanted)
        return                                  ; ήδη το τελευταίο
    if (wanted = "" && installed != "" && (installed = ver || InStr(installed, ver "-") = 1))
        return                                  ; χωρίς internet: κρατάμε ό,τι υπάρχει

    tmp := A_Temp "\ee2-custom-" ver
    zip := tmp ".zip"
    try FileDelete zip
    try {
        Download base "/ee2-custom.zip", zip
    } catch {
        TrayTip "Δεν υπάρχει ακόμα μαρκάρισμα για το EE2 " ver ".`nΘα μπει αυτόματα σε επόμενο Play.", "PoE2 Price Check"
        return
    }
    if !FileExist(zip) || FileGetSize(zip) < 1000000 {
        try FileDelete zip
        TrayTip "Δεν υπάρχει ακόμα μαρκάρισμα για το EE2 " ver ".`nΘα μπει αυτόματα σε επόμενο Play.", "PoE2 Price Check"
        return
    }

    try DirDelete tmp, true
    psCmd := "Expand-Archive -LiteralPath '" zip "' -DestinationPath '" tmp "' -Force"
    RunWait 'powershell -NoProfile -ExecutionPolicy Bypass -Command "' psCmd '"', , "Hide"
    if !FileExist(tmp "\app.asar")
        return

    ; Το EE2 πρέπει να είναι κλειστό για να αλλάξει το app.asar
    if ProcessExist(EE2Exe) {
        ProcessClose EE2Exe
        ProcessWaitClose EE2Exe, 10
        Sleep 1000
    }
    FileCopy tmp "\app.asar", res "\app.asar", true
    if DirExist(tmp "\app.asar.unpacked")
        DirCopy tmp "\app.asar.unpacked", res "\app.asar.unpacked", true
    try FileDelete marker
    FileAppend (wanted != "" ? wanted : ver), marker, "UTF-8-RAW"
    try DirDelete tmp, true
    try FileDelete zip
    TrayTip "Μπήκε το μαρκάρισμα για το EE2 " ver ".", "PoE2 Price Check"
}

; Το πίσω πλαϊνό κουμπί κάνει price check (Ctrl + Alt + D) μόνο μέσα στο παιχνίδι
#HotIf WinActive("ahk_exe " GameExe) || WinActive("ahk_exe " EE2Exe)
XButton1:: {
    Send "{Ctrl down}{Alt down}{sc020 down}"
    Sleep 150
    Send "{sc020 up}{Alt up}{Ctrl up}"
}
#HotIf
