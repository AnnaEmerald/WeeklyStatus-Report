// Automatisches Datum beim Laden
window.onload = () => {
    let heute = new Date()
    let jahr = heute.getFullYear()
    let monat = String(heute.getMonth() + 1).padStart(2,'0')
    let tag = String(heute.getDate()).padStart(2,'0')
    document.getElementById("datum").value = `${jahr}-${monat}-${tag}`

    // Bereits gespeicherte Einträge laden
    let daten = JSON.parse(localStorage.getItem("zeiten")) || []
    
    daten.sort((a,b)=> new Date(a.start) - new Date(b.start))
    let ersterTag = new Date(daten[0].start)
    let letzterTag = new Date(daten[daten.length-1].start)
    let liste = document.getElementById("liste")
    daten.forEach(e => {
        let text = formatEintrag(e)
        let eintrag = document.createElement("li")
        eintrag.textContent = text
        liste.appendChild(eintrag)
    })
}

// Formatierung eines Eintrags
function formatEintrag(e){
    let start = new Date(e.start)
    let ende = new Date(e.ende)
    let arbeitszeit = Math.round(e.arbeitszeit)
    let stunden = Math.floor(arbeitszeit/60)
    let minuten = arbeitszeit % 60
    let unterbrechung = Math.round(e.unterbrechung)
    let pause = e.pause
    let ueberstunden = Math.round(e.ueberstunden)
    let ueberstundenStunden = Math.floor(ueberstunden/60)
    let ueberstundenMinuten = ueberstunden % 60
    let tagName = start.toLocaleDateString("de-DE",{weekday:"long"})

    let text = `${tagName} ${start.toLocaleDateString()} | ${start.toLocaleTimeString()} - ${ende.toLocaleTimeString()} | Unterbrechung: ${unterbrechung} min | Pause: ${pause} min | Arbeit: ${stunden}h ${minuten}m`
    if(ueberstunden>0) text += ` | Überstunden: ${ueberstundenStunden}h ${ueberstundenMinuten}m`
    return text
}
function getKalenderWoche(datum){

    let d = new Date(Date.UTC(datum.getFullYear(), datum.getMonth(), datum.getDate()))
    let tag = d.getUTCDay() || 7

    d.setUTCDate(d.getUTCDate() + 4 - tag)

    let jahrStart = new Date(Date.UTC(d.getUTCFullYear(),0,1))

    let kw = Math.ceil((((d - jahrStart) / 86400000) + 1)/7)

    return kw
}

// Unterbrechungen hinzufügen
document.getElementById("addPause").onclick = () => {
    let container = document.getElementById("unterbrechungenContainer")
    let div = document.createElement("div")
    div.classList.add("unterbrechungRow")
    div.innerHTML = `
        <input type="time" class="pauseStart" placeholder="Start">
        <input type="time" class="pauseEnde" placeholder="Ende">
        <button class="removePause">x</button>
    `
    container.appendChild(div)
    div.querySelector(".removePause").onclick = () => div.remove()
}

// Berechnen und speichern
document.getElementById("berechnen").onclick = () => {

    let datum = document.getElementById("datum").value
    let start = document.getElementById("start").value
    let ende = document.getElementById("ende").value

    if(!datum || !start || !ende){
        alert("Datum, Arbeitsbeginn und Feierabend müssen ausgefüllt sein")
        return
    }

    let startZeit = new Date(datum + "T" + start)
    let endZeit = new Date(datum + "T" + ende)
    if(endZeit <= startZeit){
    endZeit.setDate(endZeit.getDate() + 1)
}

    // Unterbrechungen berechnen
let unterbrechungen = []

document.querySelectorAll("#unterbrechungenContainer .unterbrechungRow").forEach(row => {

    let s = row.querySelector(".pauseStart").value
    let e = row.querySelector(".pauseEnde").value

    if(s && e){

        let startP = new Date(datum + "T" + s)
        let endeP = new Date(datum + "T" + e)

        // Unterbrechung über Mitternacht
        if(endeP <= startP){
            endeP.setDate(endeP.getDate() + 1)
        }

        let minuten = Math.round((endeP - startP) / 1000 / 60)

        unterbrechungen.push(minuten)
    }

})

let totalUnterbrechung = unterbrechungen.length > 0 
    ? unterbrechungen.reduce((a,b)=>a+b,0)
    : 0
    // Arbeitszeit in Minuten
    let arbeitsMinuten = Math.round((endZeit - startZeit)/1000/60 - totalUnterbrechung)

    // Gesetzliche Pause ab 6h
    let gesetzPause = 0
    if(arbeitsMinuten >= 360){
        gesetzPause = 60
        arbeitsMinuten -= gesetzPause
    }

    // Stunden & Minuten
    let stunden = Math.floor(arbeitsMinuten/60)
    let minuten = arbeitsMinuten % 60

    // Überstunden
    let ueberstunden = 0
    if(arbeitsMinuten > 480) ueberstunden = Math.round(arbeitsMinuten - 480)
    let ueberstundenStunden = Math.floor(ueberstunden/60)
    let ueberstundenMinuten = ueberstunden % 60

    let totalUnterbrechungR = totalUnterbrechung

    // Eintrag in Liste
    let eintragText = `${startZeit.toLocaleDateString("de-DE",{weekday:"long"})} ${startZeit.toLocaleDateString()} | ${start} - ${ende} | Unterbrechung: ${totalUnterbrechungR} min | Pause: ${gesetzPause} min | Arbeit: ${stunden}h ${minuten}m`
    if(ueberstunden>0) eintragText += ` | Überstunden: ${ueberstundenStunden}h ${ueberstundenMinuten}m`
    let eintrag = document.createElement("li")
    eintrag.textContent = eintragText
    document.getElementById("liste").appendChild(eintrag)

    // Speicherung
    let daten = JSON.parse(localStorage.getItem("zeiten")) || []
    daten.push({
        start:startZeit.toISOString(),
        ende:endZeit.toISOString(),
        unterbrechung:totalUnterbrechungR,
        pause:gesetzPause,
        arbeitszeit:arbeitsMinuten,
        ueberstunden: ueberstunden
    })
    localStorage.setItem("zeiten",JSON.stringify(daten))

    document.getElementById("status").textContent = `Arbeitszeit: ${stunden}h ${minuten}m`
    if(ueberstunden>0) document.getElementById("status").textContent += ` | Überstunden: ${ueberstundenStunden}h ${ueberstundenMinuten}m`

    // Unterbrechungen zurücksetzen
    document.getElementById("unterbrechungenContainer").innerHTML = ""
}

// Clear-Knopf
document.getElementById("clearDaten").onclick = () => {
    if(confirm("Alle gespeicherten Arbeitszeiten wirklich löschen?")){
        localStorage.removeItem("zeiten")
        document.getElementById("liste").innerHTML = ""
        document.getElementById("status").textContent = "Daten gelöscht."
    }
}

// PDF Export pro Woche
document.getElementById("exportPdf").onclick = () => {

const { jsPDF } = window.jspdf
const doc = new jsPDF({ orientation: "landscape" })

let daten = JSON.parse(localStorage.getItem("zeiten")) || []

if(daten.length === 0){
    alert("Keine Daten vorhanden")
    return
}

daten.sort((a,b)=> new Date(a.start) - new Date(b.start))

let ersterTag = new Date(daten[0].start)
let letzterTag = new Date(daten[daten.length-1].start)

let kalenderwoche = getKalenderWoche(ersterTag)
let jahr = ersterTag.getFullYear()
    doc.setFontSize(20);
    doc.text("Wochenbericht Arbeitszeitnachweis", 105, 25, { align: "center" });

    doc.setFontSize(12);
    doc.text("Taxe Borkus, Robert-Bosch-Straße 2, 27777 Ganderkesee und Taxe Borkus, Im Gewerbepark 14, 27798 Hude", 10, 32 );

    
    doc.setFontSize(14); 
    doc.text(`Kalenderwoche: ${kalenderwoche} Jahr: ${jahr}`, 25, 42)

    doc.text(`Zeitraum: ${ersterTag.toLocaleDateString()} - ${letzterTag.toLocaleDateString()}`, 25, 48)
    doc.text("Name: Michael Schneider", 200, 48);

    doc.setFontSize(12);
    doc.text("Tag", 10, 60);
    doc.text("Datum", 35, 60);
    doc.text("Beginn", 65, 60);
    doc.text("Ende", 95, 60);
    doc.text("Pause", 125, 60);
    doc.text("Arbeitszeit", 155, 60);
    doc.text("Überstunden", 195, 60);

    doc.line(10, 65, 270, 65);

    let y = 70;
    let gesamtArbeitsMinuten = 0;
    let gesamtUeberstunden = 0;

    daten.forEach(e => {
        let start = new Date(e.start);
        let ende = new Date(e.ende);

        // Eintrag nur, wenn er in der gleichen Kalenderwoche ist
        if (getWeekNumber(start) === kalenderwoche && start.getFullYear() === jahr) {
            let tagName = start.toLocaleDateString("de-DE", { weekday: "long" });

            let arbeitsStunden = Math.floor(e.arbeitszeit / 60);
            let arbeitsMinuten = e.arbeitszeit % 60;

            let ueberstundenStunden = Math.floor(e.ueberstunden / 60);
            let ueberstundenMinuten = e.ueberstunden % 60;

            let pause = e.pause;

            doc.text(tagName, 10, y);
            doc.text(start.toLocaleDateString("de-DE"), 35, y);
            doc.text(
                start.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" }),
                65,
                y
            );
            doc.text(
                ende.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" }),
                95,
                y
            );
            doc.text(pause + " min", 125, y);
            doc.text(arbeitsStunden + "h " + arbeitsMinuten + "m", 155, y);
            doc.text(ueberstundenStunden + "h " + ueberstundenMinuten + "m", 195, y);

            y += 8;

            gesamtArbeitsMinuten += e.arbeitszeit;
            gesamtUeberstunden += e.ueberstunden;
        }
    });

    doc.line(10, y, 270, y);
    y += 10;

    let gesamtArbeitsStunden = Math.floor(gesamtArbeitsMinuten / 60);
    let gesamtArbeitsMinRest = gesamtArbeitsMinuten % 60;

    let gesamtUeberstundenStunden = Math.floor(gesamtUeberstunden / 60);
    let gesamtUeberstundenRest = gesamtUeberstunden % 60;

    doc.text("Wochenarbeitszeit:", 25, y);
    doc.text(gesamtArbeitsStunden + "h " + gesamtArbeitsMinRest + "m", 170, y);
    y += 10;
    doc.text("Überstunden:", 25, y);
    doc.text(gesamtUeberstundenStunden + "h " + gesamtUeberstundenRest + "m", 170, y);

    // Unterschrift
    doc.line(180, 180, 260, 180);
    doc.text("Datum / Unterschrift Mitarbeiter", 180, 190);

    doc.save("Arbeitszeiten_Wochenbericht.pdf");
};

// Hilfsfunktion Wochennummer
function getWeekNumber(d) {
    let date = new Date(d.getTime());
    date.setHours(0, 0, 0, 0);
    date.setDate(date.getDate() + 4 - (date.getDay() || 7));
    let yearStart = new Date(date.getFullYear(), 0, 1);
    return Math.ceil((((date - yearStart) / 86400000) + 1) / 7);
}