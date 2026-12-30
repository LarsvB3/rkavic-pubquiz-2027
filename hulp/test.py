"""Tests met Playwright. Start eerst hulp/testserver.py.

Gebruik: python hulp/test.py telefoons|categorie|voetbal|muziek|team|finale|dertig|opslag [map voor schermafbeeldingen]
"""
import io
import json
import math
import pathlib
import re
import struct
import sys
import time
import wave

from playwright.sync_api import sync_playwright

BASIS = "http://localhost:8123/"
Q = "?peerhost=localhost&peerport=8123&peersecure=0"
UIT = pathlib.Path(sys.argv[2] if len(sys.argv) > 2 else "schermen")
UIT.mkdir(parents=True, exist_ok=True)
fouten = []


def ok(naam, x, extra=""):
    print(("ok    " if x else "FOUT  ") + naam, extra if not x else "")
    if not x:
        fouten.append(naam)


def luister(page, wie):
    page.on("pageerror", lambda e: (fouten.append(f"{wie}: {e}"), print("FOUT  pagina", wie, e)))
    page.on("console", lambda m: m.type == "error" and "favicon.ico" not in str(m.location) and (fouten.append(f"{wie}: {m.text}"), print("FOUT  console", wie, m.text, m.location)))


def host(b, w=1920, h=1080):
    c = b.new_context(viewport={"width": w, "height": h}, accept_downloads=True)
    c.set_default_timeout(12000)
    p = c.new_page()
    luister(p, "host")
    p.goto(BASIS + "index.html" + Q)
    p.wait_for_function("SPEL.net.status==='open'")
    return p


def foto(b, naam, p):
    p.screenshot(path=str(UIT / f"{naam}.png"))


def past(p, naam):
    r = p.evaluate("""()=>{const s=document.querySelector('#rk-scherm').getBoundingClientRect();
      return {b:document.documentElement.scrollWidth-innerWidth, h:document.documentElement.scrollHeight-innerHeight}}""")
    ok(f"past op het scherm: {naam}", r["b"] <= 1 and r["h"] <= 1, r)


def png(p, kleur):
    return bytes(p.evaluate("""async k=>{const c=document.createElement('canvas');c.width=500;c.height=700;const x=c.getContext('2d');
      x.fillStyle=k;x.beginPath();x.arc(250,180,150,0,7);x.fill();x.fillRect(120,320,260,380);
      return [...new Uint8Array(await (await new Promise(r=>c.toBlob(r))).arrayBuffer())]}""", kleur))


def wav(sec, f=440):
    b = io.BytesIO()
    w = wave.open(b, "wb")
    w.setnchannels(1), w.setsampwidth(2), w.setframerate(8000)
    w.writeframes(b"".join(struct.pack("<h", int(6000 * math.sin(i * f * 6.283 / 8000))) for i in range(int(8000 * sec))))
    w.close()
    return b.getvalue()


def telefoons(pw, b):
    h = host(b)
    h.keyboard.press("v")
    h.fill("#rk-namen", "\n".join(f"Speler {i}" for i in range(1, 16)))
    h.click("text=Namen opslaan")
    for i in range(3):
        h.locator(".rk-spelerlijst input[type=file]").nth(i).set_input_files({"name": "a.png", "mimeType": "image/png", "buffer": png(h, ["#e33", "#3c3", "#36f"][i])})
        h.wait_for_function(f"document.querySelectorAll('.rk-spelerlijst img').length==={i + 1}")
    foto(b, "voorbereiden-spelers", h)
    pin = h.evaluate("SPEL.inhoud.instellingen.pin")
    url = h.evaluate("SPEL.net.adres()")
    h.keyboard.press("Escape")
    ip = {k: v for k, v in pw.devices["iPhone 13"].items() if k != "default_browser_type"}
    tel = []
    for i in range(16):
        c = b.new_context(**ip)
        c.set_default_timeout(12000)
        p = c.new_page()
        luister(p, f"tel{i + 1}")
        p.on("dialog", lambda d: d.accept())
        p.goto(url, wait_until="commit")
        tel.append(p)
    for i, p in enumerate(tel[:15]):
        p.click(f"[data-act=kies]:has(span:text-is('Speler {i + 1}'))")
        if i == 0:
            p.wait_for_selector("text=Drink je vanavond mee?")
            foto(b, "tel-drinkvraag", p)
        p.click("text=Ja, ik drink mee" if i % 2 == 0 else "text=Nee, ik drink niet")
    lp = tel[15]
    lp.wait_for_function("document.querySelectorAll('.rk-t-bezet').length===15")
    lp.wait_for_function("document.querySelectorAll('.rk-t-namen img').length===3")
    foto(b, "tel-namen", lp)
    ok("bezette namen staan uit", lp.locator(".rk-t-bezet:disabled").count() == 15)
    lp.click("text=Ik ben de spelleider")
    lp.fill("input", "0")
    lp.click("text=Inloggen")
    lp.wait_for_selector("text=Die pincode klopt niet")
    lp.fill("input", pin)
    lp.click("text=Inloggen")
    lp.wait_for_selector("header:has-text('Spelleider')")
    ok("16 telefoons verbonden", h.evaluate("SPEL.net.verbonden()") == 16)
    ok("8 drinkers", h.evaluate("SPEL.inhoud.spelers.filter(s=>SPEL.drinkt(s.id)).length") == 8)

    # loten met de spatiebalk en de telefoon van de spelleider
    h.keyboard.press("l")
    past(h, "loten met 15, volle bank")
    h.keyboard.press(" ")
    h.wait_for_timeout(700)
    foto(b, "loten-bezig", h)
    h.wait_for_function("SPEL.bank().length===14")
    lp.click("text=Verder")
    h.wait_for_function("SPEL.bank().length===13")
    h.wait_for_timeout(1000)
    h.keyboard.press("a")
    v = h.evaluate("SPEL.inhoud.teams.map(t=>[SPEL.leden(t.id).length,SPEL.drinkers(t.id).length])")
    ok("teams van 5, drinkers eerlijk", sorted(v) == [[5, 2], [5, 3], [5, 3]], v)
    h.wait_for_timeout(200)
    past(h, "loten met 15, klaar")
    foto(b, "loten-klaar", h)
    tel[0].wait_for_selector(".rk-t-mensen")
    h.keyboard.press(" ")

    # ronde met punten met de hand: hier gaat het om de telefoons, niet om het spel
    h.route("**/js/spel-*.js*", lambda x: x.fulfill(body="", content_type="text/javascript"))
    h.evaluate("()=>{SPEL.spelen={}}")
    h.keyboard.press("3")
    h.wait_for_selector(".rk-intro")
    foto(b, "intro", h)
    h.keyboard.press(" ")
    drie = h.evaluate("SPEL.inhoud.teams.filter(t=>SPEL.drinkers(t.id).length===3).map(t=>t.id)")
    twee = h.evaluate("SPEL.inhoud.teams.find(t=>SPEL.drinkers(t.id).length===2).id")
    w, ander = drie
    for t, n in ((w, 5), (w, 5), (ander, 5), (ander, 1), (twee, 1)):
        h.click(f"[data-act=hp][data-w='{t}|{n}']")
    h.reload()
    h.wait_for_selector(".rk-hand")
    ok("stand blijft na vernieuwen", h.evaluate(f"SPEL.totaal('{w}')") == 10)
    h.wait_for_function("SPEL.net.verbonden()===16", timeout=40000)
    ok("alle telefoons terug na vernieuwen", True)
    h.keyboard.press(" ")
    h.wait_for_selector("#rk-moment.rk-aan")
    h.wait_for_timeout(500)
    foto(b, "moment", h)
    h.keyboard.press(" ")
    h.wait_for_timeout(200)
    foto(b, "uitslag", h)
    h.keyboard.press(" ")
    h.wait_for_timeout(700)
    h.wait_for_function(f"SPEL.stand.veld['{w}']===10", timeout=30000)
    h.keyboard.press(" ")
    h.wait_for_selector("#rk-moment.rk-pech.rk-aan")
    h.keyboard.press(" ")
    bed = int(h.evaluate(f"SPEL.bediener('{w}').naam").split()[1]) - 1
    B = tel[bed]
    B.wait_for_selector(".rk-t-teller")
    plus = B.locator(f".rk-t-teller button[data-w='{twee}|1']")
    plus.click()
    h.wait_for_function(f"SPEL.adtOntvangt(SPEL.stand.ronde.adt,'{twee}')===2")
    B.wait_for_function(f"document.querySelector(\"button[data-w='{twee}|1']\").disabled")
    ok("team met 2 drinkers krijgt er maximaal 2", True)
    foto(b, "tel-adtjes", B)
    for n in (1, 2):
        B.click(f".rk-t-teller button[data-w='{ander}|1']")
        h.wait_for_function(f"SPEL.adtOntvangt(SPEL.stand.ronde.adt,'{ander}')==={n}")
    B.wait_for_selector("text=Nog 0 over")
    foto(b, "adtjes", h)
    # loskoppelen midden in de ronde
    h.keyboard.press("t")
    h.wait_for_timeout(200)
    foto(b, "telefoonvenster", h)
    h.click(".rk-telrij:has(b:text-is('Speler 2')) [data-act=los]")
    tel[1].wait_for_selector("text=Wie ben jij?")
    ok("loskoppelen laat de ronde staan", h.evaluate("SPEL.stand.ronde.fase") == "adt")
    tel[1].click("[data-act=kies]:has(span:text-is('Speler 2'))")
    tel[1].wait_for_selector(".rk-t-kop:has-text('Speler 2')")
    ok("drinkkeuze blijft bewaard", h.evaluate("SPEL.stand.drinkers[SPEL.inhoud.spelers[1].id]") is False)
    h.keyboard.press("Escape")
    h.keyboard.press(" ")
    tel[0].wait_for_function("/nemen|goed weg/.test(document.querySelector('h1').textContent)")
    h.keyboard.press(" ")
    h.wait_for_selector(".rk-start")
    ok("ronde is klaar", h.evaluate("SPEL.stand.klaar.join()") == "muziek")

    # buzzers
    h.keyboard.press("b")
    for p in tel[:3]:
        p.wait_for_selector(".rk-t-buzzer")
    foto(b, "tel-buzzer", tel[0])
    # speler 2 drukte eerder, maar het bericht van speler 1 komt eerst aan
    h.evaluate("""()=>{const n=SPEL.nu(),s=SPEL.inhoud.spelers;SPEL.buzz.sinds=n-500;SPEL.buzz.druk(s[0],n-20);SPEL.buzz.druk(s[1],n-60)}""")
    h.wait_for_selector("text=Speler 2 was het snelst!")
    h.keyboard.press(" ")
    tel[2].wait_for_selector(".rk-t-buzzer:enabled")
    tel[2].locator(".rk-t-buzzer").dispatch_event("pointerdown")
    h.wait_for_selector("text=Speler 3 was het snelst!")
    ok("buzzers werken en de vroegste druk wint", True)
    # telefoon vernieuwen
    tel[2].reload()
    tel[2].wait_for_selector(".rk-t-kop:has-text('Speler 3')")
    ok("telefoon blijft gekoppeld na vernieuwen", True)


def categorie(pw, b):
    # oude data van versie 1 met een eigen categorie
    c = b.new_context(viewport={"width": 1920, "height": 1080})
    c.set_default_timeout(12000)
    h = c.new_page()
    h.goto(BASIS + "css/host.css")
    h.evaluate("""()=>{localStorage["rkpq27.varianten"]=JSON.stringify([{id:"v",naam:"Oud"}]);localStorage["rkpq27.actief"]="\\"v\\"";
      localStorage["rkpq27.inhoud.v"]=JSON.stringify({versie:1,titel:"T",spelers:Array.from({length:15},(_,i)=>({id:"s"+i,naam:"Speler "+(i+1),foto:null})),lijsten:{categorie:"Eigen | a; b; c; d; e; f"}});
      localStorage["rkpq27.stand.v"]=JSON.stringify({verdeling:{ibra:["s0","s1","s2","s3","s4"],stam:["s5","s6","s7","s8","s9"],mate:["s10","s11","s12","s13","s14"]},drinkers:Object.fromEntries(Array.from({length:15},(_,i)=>["s"+i,i%2===0]))})}""")
    luister(h, "host")
    h.goto(BASIS + "index.html" + Q)
    h.wait_for_function("SPEL.net.status==='open'")
    r = h.evaluate("SPEL.regels('categorie')")
    ok("migratie: eigen categorie eerst, voorbeelden erachter", r[0].startswith("Eigen |") and len(r) == 19 and h.evaluate("!!localStorage['rkpq27.oud.v.v1']"), len(r))
    ok("alle categorieen kloppen van vorm", all(h.evaluate("r=>r.map(x=>SPEL.goedeRegel('categorie',x)&&x.split('|').length===2&&new Set(x.split('|')[1].split(';').map(y=>y.trim())).size===x.split(';').length)", r)))
    url, pin = h.evaluate("[SPEL.net.adres(),SPEL.inhoud.instellingen.pin]")
    ip = {k: v for k, v in pw.devices["iPhone 13"].items() if k != "default_browser_type"}
    tel = []
    for i in (None, 0, 1, 5, 10):
        x = b.new_context(**ip)
        x.set_default_timeout(12000)
        p = x.new_page()
        luister(p, f"tel{i}")
        p.goto(url)
        if i is None:
            p.click("text=Ik ben de spelleider")
            p.fill("input", pin)
            p.click("text=Inloggen")
            p.wait_for_selector("header:has-text('Spelleider')")
        else:
            p.click(f"[data-act=kies]:has(span:text-is('Speler {i + 1}'))")
            p.wait_for_selector(".rk-t-kop")
        tel.append(p)
    L, A, A2, B, C = tel
    h.keyboard.press("1")
    h.keyboard.press(" ")
    h.wait_for_selector("h1:text-is('Eigen')")

    def bod(p, n):
        p.fill("input", str(n))
        p.click("button:has-text('Bod')")
        p.wait_for_selector(f"text=Jullie bod: {n}.")

    bod(B, 3)
    bod(A, 3)
    foto(b, "tel-bod", A)
    ok("teamgenoot biedt niet zelf", A2.locator("input").count() == 0)
    ok("tv verklapt geen bod", h.locator("text=Bod is binnen").count() == 2 and not any(c.isdigit() for c in "".join(h.locator(".rk-bodstatus").all_inner_texts())))
    L.wait_for_selector("text=Jaap Stam: 3")
    past(h, "bieden")
    foto(b, "cat-bieden", h)
    C.fill("input", "99")
    C.click("button:has-text('Bod')")
    C.wait_for_selector("text=Jullie bod: 6.")
    bod(C, 2)
    L.click("text=Bieden sluiten")
    h.wait_for_selector(".rk-winnaar h2:text-is('Team Jaap Stam')")
    ok("gelijk bod: de eerste wint", True)
    foto(b, "cat-bod", h)
    L.click("text=Start de klok")
    h.wait_for_function("SPEL.timer.loopt")
    B.wait_for_selector("text=Noem er 3!")
    for n, a in enumerate("abc", 1):
        L.click(f".rk-t-raster button:text-is('{a}')")
        h.wait_for_function(f"SPEL.stand.ronde.data.goed.length==={n}")
    h.wait_for_selector("#rk-moment.rk-goed.rk-aan")
    ok("gehaald: +8 en de klok stopt", h.evaluate("SPEL.totaal('stam')===8&&!SPEL.timer.loopt"))
    h.keyboard.press(" ")
    # herstellen: toch fout, en weer goed
    L.wait_for_selector("text=Volgende categorie")
    L.click(".rk-t-raster button:text-is('c')")
    h.wait_for_function("SPEL.totaal('stam')===0&&SPEL.stand.slokken.stam===1")
    L.click(".rk-t-raster button:text-is('c')")
    h.wait_for_function("SPEL.totaal('stam')===8&&SPEL.stand.slokken.stam===0")
    ok("verkeerd getikt is te herstellen", h.evaluate("SPEL.stand.boek.length") == 1)

    # beurt 2: 24 antwoorden, pauze, vernieuwen, tijd om
    L.click("text=Volgende categorie")
    A.wait_for_selector("text=Er zijn 24 goede antwoorden")
    bod(A, 20)
    h.keyboard.press(" ")
    h.keyboard.press(" ")
    h.wait_for_function("SPEL.timer.loopt&&SPEL.stand.ronde.data.rest<100")
    for i in range(12):
        L.locator(".rk-t-raster button").nth(i).click()
        h.wait_for_function(f"SPEL.stand.ronde.data.goed.length==={i + 1}")
    h.keyboard.press("+")
    past(h, "spelen met bod 20")
    foto(b, "cat-spelen", h)
    foto(b, "tel-leider", L)
    h.keyboard.press(" ")
    r1 = h.evaluate("SPEL.stand.ronde.data.rest")
    h.wait_for_timeout(1300)
    ok("pauze houdt de klok stil", h.evaluate("SPEL.stand.ronde.data.rest") == r1)
    h.keyboard.press(" ")
    h.wait_for_timeout(300)
    h.reload()
    h.wait_for_function("window.SPEL&&SPEL.timer.loopt")
    ok("na vernieuwen loopt de klok door met dezelfde stand", h.evaluate("SPEL.stand.ronde.data.goed.length+SPEL.stand.ronde.data.extra") == 13 and r1 - 3 <= h.evaluate("SPEL.stand.ronde.data.rest") <= r1)
    h.evaluate("SPEL.timer.eind=SPEL.nu()+600")
    h.wait_for_selector("text=De tijd is om")
    h.keyboard.press(" ")
    h.wait_for_selector("#rk-moment.rk-pech.rk-aan")
    h.keyboard.press(" ")
    past(h, "uitkomst met 24 antwoorden")
    foto(b, "cat-uitkomst", h)
    ok("niet gehaald: min 4, niet onder nul, een slok", h.evaluate("SPEL.stand.boek[1].punten===-4&&SPEL.totaal('ibra')===0&&SPEL.stand.slokken.ibra===1"))
    # de rest zonder telefoons: bod en antwoorden op de laptop
    for nr in range(2, 6):
        h.keyboard.press(" ")
        h.wait_for_function(f"SPEL.stand.ronde.data.nr==={nr}")
        past(h, f"categorie {nr + 1}")
        h.keyboard.press(" ")
        h.click("[data-act=cBod][data-w='mate|1']")
        h.keyboard.press(" ")
        h.keyboard.press("+")
        h.wait_for_selector("#rk-moment.rk-goed.rk-aan")
        h.keyboard.press(" ")
    ok("volgende keer andere categorieen", h.evaluate("SPEL.inhoud.gespeeld.categorie") == 6)
    h.keyboard.press(" ")
    h.wait_for_function("SPEL.stand.ronde.fase==='uitslag'")
    ok("na zes beurten volgt de uitslag", h.evaluate("SPEL.totaal('mate')") == 32)


def voetbal(pw, b):
    # oude data van versie 3: eigen vraag blijft vooraan, de nieuwe komen erachter
    c = b.new_context(viewport={"width": 1920, "height": 1080})
    c.set_default_timeout(12000)
    h = c.new_page()
    h.goto(BASIS + "css/host.css")
    h.evaluate("""()=>{localStorage["rkpq27.varianten"]=JSON.stringify([{id:"v",naam:"Oud"}]);localStorage["rkpq27.actief"]="\\"v\\"";
      localStorage["rkpq27.inhoud.v"]=JSON.stringify({versie:3,titel:"T",spelers:Array.from({length:15},(_,i)=>({id:"s"+i,naam:"Speler "+(i+1),foto:null})),lijsten:{categorie:"Eigen cat | a; b",voetbal:"Eigen <b>vraag</b> | Goed zo | Mis 1 | Mis 2 | Mis 3\\nOpen vraag | Müller; Thomas Müller"}});
      localStorage["rkpq27.stand.v"]=JSON.stringify({verdeling:{ibra:["s0","s1","s2","s3","s4"],stam:["s5","s6","s7","s8","s9"],mate:["s10","s11","s12","s13","s14"]},drinkers:Object.fromEntries(Array.from({length:15},(_,i)=>["s"+i,i%2===0]))})}""")
    luister(h, "host")
    h.goto(BASIS + "index.html" + Q)
    h.wait_for_function("SPEL.net.status==='open'")
    r = h.evaluate("SPEL.regels('voetbal')")
    ok("migratie: eigen vragen eerst, 60 erachter, categorie blijft", r[0].startswith("Eigen <b>") and len(r) == 62 and h.evaluate("!!localStorage['rkpq27.oud.v.v3']&&SPEL.regels('categorie').length===1"), len(r))
    v = h.evaluate("SPEL.VOORBEELD.voetbal.map(SPEL.leesVraag)")
    ok("alle vragen kloppen van vorm, geen dubbele", all(x and len(x["fout"]) in (0, 3) for x in v) and len({x["vraag"] for x in v}) == 60)
    ok("foute regels worden herkend", h.evaluate("['x','x |','x | a | a','x | a | | b','x|a|b|c|d|e|f|g|h|i','x|a = b|gelijk 0','x|a;a|b'].every(z=>!SPEL.goedeRegel('voetbal',z))"))
    url, pin = h.evaluate("[SPEL.net.adres(),SPEL.inhoud.instellingen.pin]")
    ip = {k: v for k, v in pw.devices["iPhone 13"].items() if k != "default_browser_type"}
    tel = []
    for i in (None, 0, 1, 5):
        x = b.new_context(**ip)
        x.set_default_timeout(12000)
        p = x.new_page()
        luister(p, f"tel{i}")
        p.goto(url)
        if i is None:
            p.click("text=Ik ben de spelleider")
            p.fill("input", pin)
            p.click("text=Inloggen")
            p.wait_for_selector("header:has-text('Spelleider')")
        else:
            p.click(f"[data-act=kies]:has(span:text-is('Speler {i + 1}'))")
            p.wait_for_selector(".rk-t-kop")
        tel.append(p)
    L, A, A2, B = tel
    h.keyboard.press("2")
    past(h, "intro")
    h.keyboard.press(" ")
    h.wait_for_selector(".rk-v-lees")
    ok("voorlezen: nog geen antwoorden op tv, tekst veilig", h.locator(".rk-vopties").count() == 0 and h.locator(".rk-vvraag b").count() == 0)
    A.wait_for_selector("text=Jij geeft zo het antwoord")
    past(h, "voorlezen")
    foto(b, "voet-lees", h)
    L.wait_for_selector("text=Goed: Goed zo")
    L.click("text=Start de klok")
    h.wait_for_function("SPEL.timer.loopt")
    A.click(".rk-t-knop:has-text('Mis 1')")
    A.wait_for_selector("text=Jullie antwoord: Mis 1.")
    A.click(".rk-t-knop:has-text('Goed zo')")
    A.wait_for_selector("text=Jullie antwoord: Goed zo.")
    foto(b, "tel-voet", A)
    ok("teamgenoot kan niet antwoorden", A2.locator(".rk-t-knoppen").count() == 0)
    B.click(".rk-t-knop:has-text('Mis 2')")
    h.wait_for_function("Object.keys(SPEL.stand.ronde.data.antw).length===2")
    i = h.evaluate("SPEL.stand.ronde.data.opties.indexOf('Mis 3')")
    ok("tv verklapt niets", h.locator(".rk-raak").count() == 0 and h.locator("text=Antwoord is binnen").count() == 2)
    past(h, "antwoorden")
    foto(b, "voet-open", h)
    h.click(f"[data-act=vKies][data-w='mate|{i}']")
    # pauze en vernieuwen
    h.keyboard.press("Enter")
    r1 = h.evaluate("SPEL.stand.ronde.data.rest")
    h.wait_for_timeout(1200)
    ok("pauze houdt de klok stil", h.evaluate("SPEL.stand.ronde.data.rest") == r1)
    h.keyboard.press(" ")
    h.reload()
    h.wait_for_function("window.SPEL&&SPEL.timer.loopt")
    ok("na vernieuwen loopt de klok door, antwoorden blijven", h.evaluate("Object.keys(SPEL.stand.ronde.data.antw).length") == 3 and h.evaluate("SPEL.stand.ronde.data.rest") <= r1)
    h.evaluate("SPEL.timer.eind=SPEL.nu()+500")
    h.wait_for_selector(".rk-v-dicht")
    ok("tijd om: nog geen punten", h.evaluate("SPEL.stand.boek.length") == 0)
    h.wait_for_function("SPEL.net.verbonden()===4", timeout=40000)
    L.click("text=Toon het antwoord")
    h.wait_for_selector(".rk-v-antwoord")
    ok("goed +3, fout een slok", h.evaluate("SPEL.totaal('ibra')===3&&SPEL.totaal('stam')===0&&!SPEL.stand.slokken.ibra&&SPEL.stand.slokken.stam===1&&SPEL.stand.slokken.mate===1"))
    A.wait_for_selector("h1:text-is('Goed!')")
    B.wait_for_selector("text=Het goede antwoord was: Goed zo.")
    h.wait_for_timeout(500)
    past(h, "antwoord")
    foto(b, "voet-antwoord", h)
    foto(b, "tel-voet-leider", L)
    L.click("text=Jaap Stam: fout. Toch goed?")
    h.wait_for_function("SPEL.totaal('stam')===3&&SPEL.stand.slokken.stam===0")
    L.click("text=Jaap Stam: goed. Toch fout?")
    h.wait_for_function("SPEL.totaal('stam')===0&&SPEL.stand.slokken.stam===1&&SPEL.stand.boek.length===1")
    ok("oordeel is te herstellen", True)

    # vraag 2: open vraag, andere aanvoerder
    h.keyboard.press(" ")
    h.wait_for_function("SPEL.stand.ronde.data.nr===1")
    A2.wait_for_selector("text=Jij geeft zo het antwoord")
    h.keyboard.press(" ")
    A2.fill("input", "thomas muller")
    A2.click("text=Antwoord versturen")
    A2.wait_for_selector("text=Jullie antwoord: thomas muller.")
    foto(b, "tel-voet-open", A2)
    ok("aanvoerder wisselt", A.locator("input").count() == 0)
    B.fill("input", "<i>Kahn</i>")
    B.click("text=Antwoord versturen")
    B.wait_for_selector("text=Jullie antwoord: <i>Kahn</i>.")
    past(h, "open vraag")
    h.keyboard.press(" ")
    h.keyboard.press(" ")
    ok("getypt antwoord: accenten en hoofdletters maken niet uit", h.evaluate("SPEL.totaal('ibra')===6&&SPEL.totaal('stam')===0") and h.locator(".rk-vteams i").count() == 0)
    h.wait_for_timeout(500)
    past(h, "antwoord op een open vraag")
    foto(b, "voet-open-antwoord", h)
    # de rest: elke vraag moet passen, ook de langste
    for nr in range(2, 12):
        h.keyboard.press(" ")
        h.wait_for_function(f"SPEL.stand.ronde.data.nr==={nr}")
        h.keyboard.press(" ")
        past(h, f"vraag {nr + 1}")
        h.keyboard.press(" ")
        h.keyboard.press(" ")
    ok("volgende keer andere vragen", h.evaluate("SPEL.inhoud.gespeeld.voetbal") == 12)
    h.set_viewport_size({"width": 1366, "height": 768})
    zonder = h.evaluate("""()=>{const d=SPEL.stand.ronde.data,uit=[];for(const stap of ['dicht','antwoord'])for(const x of SPEL.VOORBEELD.voetbal.map(SPEL.leesVraag)){Object.assign(d,{vraag:x.vraag,goed:x.goed,opties:x.fout.length?[x.goed].concat(x.fout):null,stap});SPEL.teken();
      if(document.documentElement.scrollHeight>innerHeight+1)uit.push(stap+': '+x.vraag)}return uit}""")
    ok("alle vragen passen op een kleine laptop", not zonder, zonder)
    foto(b, "voet-klein", h)
    h.set_viewport_size({"width": 1920, "height": 1080})
    h.keyboard.press(" ")
    h.wait_for_function("SPEL.stand.ronde.fase==='uitslag'")
    ok("na twaalf vragen volgt de uitslag", True)
    h.keyboard.press(" ")
    h.evaluate("SPEL.ga('start')")
    h.keyboard.press("v")
    h.click("[data-act=tab][data-w=voetbal]")
    h.click("[data-act=lijstOpen]")
    foto(b, "voet-voorbereiden", h)
    ok("voorbereiden: lijst telt en klopt", h.locator("#rk-controle .rk-let").count() == 0)


def oud(b, inhoud, versie, spelers=15):
    """Een laptop met een bestaande variant, drie teams en alle spelers verdeeld."""
    c = b.new_context(viewport={"width": 1920, "height": 1080})
    c.set_default_timeout(12000)
    h = c.new_page()
    h.goto(BASIS + "css/host.css")
    h.evaluate("""([inh,versie,n])=>{localStorage["rkpq27.varianten"]=JSON.stringify([{id:"v",naam:"Oud"}]);localStorage["rkpq27.actief"]="\\"v\\"";
      localStorage["rkpq27.inhoud.v"]=JSON.stringify(Object.assign({versie,titel:"T",spelers:Array.from({length:n},(_,i)=>({id:"s"+i,naam:"Speler "+(i+1),foto:null}))},inh));
      const v={ibra:[],stam:[],mate:[]};for(let i=0;i<n;i++)v[['ibra','stam','mate'][Math.floor(i*3/n)]].push("s"+i);
      localStorage["rkpq27.stand.v"]=JSON.stringify({verdeling:v,drinkers:Object.fromEntries(Array.from({length:n},(_,i)=>["s"+i,i%2===0]))})}""", [inhoud, versie, spelers])
    luister(h, "host")
    h.goto(BASIS + "index.html" + Q)
    h.wait_for_function("SPEL.net.status==='open'")
    return h


def telefoon(pw, b, h, i=None):
    url, pin = h.evaluate("[SPEL.net.adres(),SPEL.inhoud.instellingen.pin]")
    x = b.new_context(**{k: v for k, v in pw.devices["iPhone 13"].items() if k != "default_browser_type"})
    x.set_default_timeout(12000)
    p = x.new_page()
    luister(p, f"tel{i}")
    p.goto(url)
    if i is None:
        p.click("text=Ik ben de spelleider")
        p.fill("input", pin)
        p.click("text=Inloggen")
        p.wait_for_selector("header:has-text('Spelleider')")
    else:
        p.click(f"[data-act=kies]:has(span:text-is('Speler {i + 1}'))")
        p.wait_for_selector(".rk-t-kop")
    return p


def muziek(pw, b):
    ok("muziekvragen klaargezet, niets kwijt", (h0 := host(b)).evaluate("""()=>{const a={id:'x1',naam:'Lied'},m=l=>SPEL.normaalInhoud(SPEL.migreer({versie:7,muziekvragen:l})).muziekvragen;
      const leeg=m([]),los=m([{id:'a',vraag:'',goed:'',fout:['','',''],audio:a}]),eigen=m([{id:'b',vraag:'Eigen',goed:'x',fout:[],audio:a}]);
      SPEL.inhoud.muziekvragen=leeg;const klaar=SPEL.muziekKlaar().length;
      const dubbel=leeg.some(q=>new Set([q.goed,...q.fout]).size<4&&!q.open);
      return leeg.length===10&&klaar===9&&!dubbel&&leeg.filter(q=>q.open).length===5&&los.length===11&&los[10].audio.id==='x1'&&eigen.length===1&&eigen[0].audio.id==='x1'}"""))
    h0.evaluate("SPEL.ga('voorbereiden')")
    h0.click("[data-act=tab][data-w=muziek]")
    h0.click("[data-act=lijstOpen]")
    foto(b, "muz-klaargezet", h0)
    h0.evaluate("SPEL.ga('start');SPEL.startTest(0);SPEL.ga('start')")
    ok("onaffe vraag doet mee in de test", h0.evaluate("SPEL.muziekKlaar().length") == 10)
    h0.keyboard.press("l")
    h0.keyboard.press("a")
    h0.wait_for_timeout(200)
    h0.evaluate("SPEL.ga('start')")
    h0.keyboard.press("3")
    h0.keyboard.press(" ")
    for n in range(10):
        h0.wait_for_function(f"SPEL.stand.ronde.data.nr==={n}&&SPEL.stand.ronde.data.stap==='lees'")
        for stap in ("lees", "open", "dicht", "antwoord"):
            past(h0, f"muziekvraag {n + 1} {stap}")
            if n in (0, 5) and stap in ("open", "antwoord"):
                h0.wait_for_timeout(250)
                foto(b, f"mz{n + 1}-{stap}", h0)
            h0.keyboard.press(" ")
    h0.context.close()
    h = oud(b, {"lijsten": {"muziek": "Oude vraag | Oud antwoord\nHalve vraag", "team": "Wie is het langst? | Speler 3\nWelk nummer? | 7 | 8 | 9 | 10\nWie is te laat?"}}, 4)
    ok("migratie: oude regels worden vragen, niets kwijt", h.evaluate("SPEL.inhoud.muziekvragen.length===2&&SPEL.muziekKlaar().length===1&&SPEL.inhoud.lijsten.muziek.includes('Halve vraag')&&!!localStorage['rkpq27.oud.v.v4']&&SPEL.regels('finale').length>=300"))
    h.keyboard.press("v")
    h.click("[data-act=tab][data-w=muziek]")
    h.click("[data-act=lijstOpen]")
    h.locator("input[data-change=mqBij]").set_input_files([{"name": f"Lied {n} <b>.wav", "mimeType": "audio/wav", "buffer": wav(20, 300 + 40 * n)} for n in range(1, 11)])
    h.wait_for_function("SPEL.inhoud.muziekvragen.length===12")
    h.wait_for_function("document.querySelectorAll('.rk-mq').length===12")
    for n in range(10):
        k = h.locator(".rk-mq").nth(n + 2)
        k.locator("input[data-w$='|vraag']").fill(f"Van welk toernooi is nummer {n + 1}?")
        k.locator("input[data-w$='|goed']").fill(f"Goed {n + 1}")
        if n != 1:
            for x in range(3):
                k.locator(f"input[data-w$='|fout{x}']").fill(f"Fout {x + 1}")
    k = h.locator(".rk-mq").nth(3)
    k.locator("button:has-text('Open vraag')").click()
    k.locator(".rk-mqopen").wait_for()
    ok("open vraag: geen velden voor foute antwoorden", k.locator("input[data-w*='|fout']").count() == 0 and k.locator("[aria-pressed=true]").inner_text().startswith("Open"))
    h.evaluate("scrollTo(0,document.querySelectorAll('.rk-mq')[2].offsetTop)")
    foto(b, "muz-soort", h)
    k = h.locator(".rk-mq").nth(2)
    k.locator("input[data-w$='|begin']").fill("0:05")
    k.locator("input[data-w$='|begin']").press("Tab")
    h.wait_for_function("SPEL.inhoud.muziekvragen[2].audio.begin===5")
    h.locator(".rk-mq").nth(0).locator("[data-act=mqWeg]").click()
    h.locator("dialog button:has-text('Weghalen'), .rk-vraag button:has-text('Weghalen'), button.rk-knop:has-text('Weghalen')").last.click()
    h.wait_for_function("SPEL.inhoud.muziekvragen.length===11")
    ok("tien vragen klaar", "10" in h.inner_text("#rk-mqstand") and h.locator(".rk-mq header b").count() == 11, h.inner_text("#rk-mqstand"))
    h.evaluate("scrollTo(0,0)")
    foto(b, "muz-voorbereiden", h)
    h.reload()
    h.wait_for_function("window.SPEL&&SPEL.net.status==='open'&&SPEL.muziekKlaar().length===10")
    # een back-up neemt de muziek mee
    ok("back-up kent alle nummers", h.evaluate("SPEL.muziekSleutels(SPEL.inhoud).length") == 10)
    L, A, A2 = (telefoon(pw, b, h, i) for i in (None, 0, 1))
    h.keyboard.press("Escape")
    h.keyboard.press("3")
    past(h, "intro muziek")
    h.evaluate("()=>{const a=Audio.prototype,p=HTMLMediaElement.prototype.play;window.gespeeld=[];HTMLMediaElement.prototype.play=function(){gespeeld.push(this);return p.call(this)}}")
    h.keyboard.press(" ")
    h.wait_for_function("SPEL.muziek.bezig==='vraag'")
    h.wait_for_timeout(600)
    t = h.evaluate("gespeeld.at(-1).currentTime")
    ok("muziek start vanzelf op het beginpunt", 5 <= t < 8 and h.locator(".rk-vmuziek.rk-speelt").count() == 1, t)
    past(h, "muziekvraag")
    foto(b, "muz-lees", h)
    h.keyboard.press(" ")
    h.wait_for_function("SPEL.timer.loopt")
    h.wait_for_timeout(500)
    ok("muziek speelt door terwijl de klok loopt", h.evaluate("SPEL.muziek.bezig==='vraag'&&!gespeeld.at(-1).paused"))
    foto(b, "muz-open", h)
    h.keyboard.press("s")
    h.wait_for_function("!SPEL.muziek.bezig&&!document.querySelector('.rk-speelt')")
    h.wait_for_timeout(600)
    ok("muziek stopt", h.evaluate("gespeeld.every(a=>a.paused)"))
    h.click("text=Opnieuw afspelen")
    h.wait_for_function("SPEL.muziek.bezig==='vraag'")
    h.wait_for_timeout(300)
    ok("opnieuw begint weer bij het beginpunt", 5 <= h.evaluate("gespeeld.at(-1).currentTime") < 7 and h.evaluate("SPEL.timer.loopt"))
    foto(b, "tel-muz-leider", L)
    L.click("text=Muziek stoppen")
    h.wait_for_function("!SPEL.muziek.bezig")
    L.click("text=Opnieuw afspelen")
    h.wait_for_function("SPEL.muziek.bezig==='vraag'")
    ok("spelleider bedient de muziek op de telefoon", True)
    A.click(".rk-t-knop:has-text('Goed 1')")
    A.wait_for_selector("text=Jullie antwoord: Goed 1.")
    ok("één telefoon per team", A2.locator(".rk-t-knoppen").count() == 0)
    h.keyboard.press(" ")
    h.keyboard.press(" ")
    ok("goed is 3 meter", h.evaluate("SPEL.totaal('ibra')") == 3)
    h.keyboard.press("r")
    h.wait_for_function("SPEL.muziek.bezig==='vraag'")
    ok("ook na het antwoord nog af te spelen", True)
    foto(b, "muz-antwoord", h)
    h.keyboard.press(" ")
    h.wait_for_function("SPEL.stand.ronde.data.nr===1")
    A.wait_for_selector("text=Jij geeft zo het antwoord")
    h.keyboard.press(" ")
    A.wait_for_selector("input")
    ok("dezelfde telefoon, nu een open vraag", A2.locator("input").count() == 0)
    # vernieuwen: klok gaat door, muziek start met de knop
    h.reload()
    h.wait_for_function("window.SPEL&&SPEL.stand.ronde.data.nr===1")
    h.keyboard.press("r")
    h.wait_for_function("SPEL.muziek.bezig==='vraag'")
    ok("na vernieuwen is de muziek terug te starten", True)
    h.wait_for_function("SPEL.net.verbonden()===3", timeout=40000)
    A.fill("input", "bijna goed")
    A.click("text=Antwoord versturen")
    h.wait_for_function("SPEL.stand.ronde.data.antw.ibra==='bijna goed'")
    h.keyboard.press(" ")
    h.keyboard.press(" ")
    voor = h.evaluate("SPEL.totaal('ibra')")
    h.wait_for_timeout(400)
    foto(b, "muz-goedkeuren", h)
    h.click("[data-act=vWissel][data-w=ibra]:has-text('Goedkeuren')")
    ok("getypt antwoord goedkeuren op de laptop", h.evaluate("SPEL.totaal('ibra')") == voor + 3)
    L.click("text=Ibrahimovic: goed. Afkeuren")
    h.wait_for_function(f"SPEL.totaal('ibra')==={voor}")
    ok("afkeuren op de telefoon", True)
    for nr in range(2, 10):
        h.keyboard.press(" ")
        h.wait_for_function(f"SPEL.stand.ronde.data.nr==={nr}")
        for _ in range(3):
            h.keyboard.press(" ")
    h.wait_for_function("SPEL.stand.ronde.data.stap==='antwoord'")
    h.keyboard.press(" ")
    h.wait_for_function("SPEL.stand.ronde.fase==='uitslag'")
    h.wait_for_timeout(600)
    ok("na tien vragen de uitslag, zonder vraagmuziek", h.evaluate("SPEL.muziek.bezig!=='vraag'"))
    # ronde 4: spelersnamen als antwoord
    h.wait_for_function("SPEL.moment.bezig()")
    h.keyboard.press(" ")
    h.wait_for_function("!SPEL.moment.bezig()")
    h.evaluate("()=>{SPEL.ga('start');SPEL.stand.ronde=null;SPEL.teken()}")
    h.keyboard.press("4")
    past(h, "intro ken je team")
    foto(b, "team-intro", h)
    h.keyboard.press(" ")
    d = h.evaluate("SPEL.stand.ronde.data")
    ok("ken je team: vier namen, regel zonder antwoord telt niet mee", d["max"] == 2 and len(set(d["opties"])) == 4 and "Speler 3" in d["opties"] and all(o.startswith("Speler") for o in d["opties"]), d)
    h.keyboard.press(" ")
    A.click(".rk-t-knop:has-text('Speler 3')")
    A.wait_for_selector("text=Jullie antwoord: Speler 3.")
    past(h, "ken je team")
    foto(b, "team-open", h)
    # testmodus: met eigen spelers, poppetjes, teams, vragen en muziek, en er blijft niets van over
    h.evaluate("""async()=>{const c=document.createElement('canvas');c.width=c.height=50;await SPEL.media.zet('kop',c.toDataURL());SPEL.inhoud.spelers[0].foto='kop';SPEL.inhoud.teams[0].naam='Team Eigen';SPEL.inhoud.muziekvragen[2].vraag='';SPEL.inhoud.muziekvragen[2].goed='';
      SPEL.stand.drinkers.s1=true;SPEL.bewaarInhoud();SPEL.bewaar();SPEL.ga('start')}""")
    alles = "JSON.stringify([localStorage['rkpq27.inhoud.v'],localStorage['rkpq27.stand.v']])"
    voor = h.evaluate(alles)
    h.click("[data-act=testAan][data-w='0']")
    h.wait_for_selector(".rk-merk i")
    r = h.evaluate("""()=>{const i=SPEL.inhoud,s=SPEL.stand;return [i.spelers.length===15&&i.spelers[0].naam==='Speler 1'&&SPEL.avatar(i.spelers[0]).includes('<img'),i.teams[0].naam==='Team Eigen',SPEL.regels('team')[0].startsWith('Wie is het langst?'),i.muziekvragen.filter(m=>m.audio).length===10,!!i.muziekvragen[2].vraag&&!!i.muziekvragen[2].goed,s.boek.length===0&&s.drinkers.s1===true]}""")
    ok("testmodus gebruikt alles wat is ingevuld", all(r), r)
    h.keyboard.press("l")
    h.keyboard.press("a")
    h.wait_for_timeout(300)
    foto(b, "test-eigen", h)
    h.evaluate("()=>{const p=HTMLMediaElement.prototype.play;window.gespeeld=[];HTMLMediaElement.prototype.play=function(){gespeeld.push(this);return p.call(this)}}")
    h.evaluate("SPEL.ga('start')")
    h.keyboard.press("3")
    h.keyboard.press(" ")
    h.wait_for_function("SPEL.muziek.bezig==='vraag'&&gespeeld.length&&!gespeeld.at(-1).paused")
    ok("eigen muziek klinkt in de testmodus", True)
    h.evaluate("()=>{SPEL.boek({team:SPEL.inhoud.teams[0].id,punten:5});SPEL.inhoud.spelers[1].naam='Weg';SPEL.bewaarInhoud();SPEL.ga('voorbereiden')}")
    ok("voorbereiden waarschuwt in de testmodus", "niet bewaard" in h.inner_text(".rk-tabinhoud"))
    h.evaluate("SPEL.ga('start')")
    h.click("text=Testmodus stoppen")
    ok("na de test is alles precies zoals ervoor", h.evaluate("!SPEL.test&&SPEL.inhoud.spelers[1].naam==='Speler 2'") and h.evaluate("JSON.parse(localStorage['rkpq27.inhoud.v'])") == json.loads(json.loads(voor)[0]) and h.evaluate("JSON.parse(localStorage['rkpq27.stand.v']).boek.length") == len(json.loads(json.loads(voor)[1])["boek"]))
    h.evaluate("SPEL.ga('start')")
    ok("geen dubbele bestanden zoek", h.evaluate("async()=>{for(const m of SPEL.inhoud.muziekvragen)if(m.audio&&!await SPEL.media.pak(m.audio.id))return false;return true}"))


def team(pw, b):
    """Ronde 4: meer antwoorden kiezen, veel opties en een gelijkspel."""
    lijst = ["Wie is de snelste? | Speler 1 | Speler 2 | Speler 3 | Speler 4 | Speler 5",
             "Welke 3 spelers lopen na negentig minuten nog alsof de wedstrijd net begint? | Speler 6; Speler 7; Speler 8 | Speler 9 | Speler 10 | Speler 11",
             "Welke 2 spelers geven aanwijzingen aan iedereen, behalve misschien aan zichzelf? | Speler 1; Speler 2 | Speler 3 | Speler 4 | Speler 5 | Speler 6 | Speler 7 | Speler 8",
             "Welke bijnaam verdient Speler 1? | De Machine = De Koning van het Feest | gelijk 8 | Adtje voor Speler 1!"]
    h = oud(b, {"lijsten": {"team": "\n".join(lijst)}}, 6)
    L, A, B = (telefoon(pw, b, h, i) for i in (None, 0, 5))
    # Speler 1 t/m 8 krijgen een poppetje
    h.evaluate("""async()=>{for(let i=0;i<8;i++){const c=document.createElement('canvas');c.width=c.height=200;const x=c.getContext('2d');x.fillStyle=`hsl(${i*45} 70% 50%)`;x.beginPath();x.arc(100,100,90,0,7);x.fill();
      const id='pop'+i;await SPEL.media.zet(id,c.toDataURL());SPEL.inhoud.spelers[i].foto=id}SPEL.bewaarInhoud();SPEL.teken()}""")
    ok("spelers herkennen: naam, voornaam en bezits-s", h.evaluate("""()=>{const oud=SPEL.inhoud.spelers;SPEL.inhoud.spelers=['Jan Jansen','Tim de Boer','Tim Smit','Piet'].map((naam,i)=>({id:'q'+i,naam}));
      const n=l=>l.map(s=>s.naam).join('+'),r=[SPEL.spelerUit('jan jansen')?.naam,SPEL.spelerUit('Tim'),SPEL.spelerUit('Piet Paulusma')?.naam,SPEL.spelerUit('De Motor'),n(SPEL.spelersIn('Wat is Jans zwakke plek?')),n(SPEL.spelersIn('Wat kiest Tim Smit?')),n(SPEL.spelersIn('Wat kiest Tim?')),n(SPEL.spelersIn('Adtje voor Piet!'))];
      SPEL.inhoud.spelers=oud;return JSON.stringify(r)}""") == '["Jan Jansen",null,"Piet",null,"Jan Jansen","Tim Smit","","Piet"]')
    h.keyboard.press("4")
    past(h, "intro")
    h.keyboard.press(" ")
    h.wait_for_selector(".rk-v-lees")
    ok("elke vraag vraagt naar het antwoord van het team", "heeft het team gegeven" in h.inner_text(".rk-vonder"))
    h.keyboard.press(" ")
    A.click(".rk-t-knop:has-text('Speler 1')")
    A.wait_for_selector("text=Jullie antwoord: Speler 1.")
    ok("vijf antwoorden op tv en telefoon", h.locator(".rk-vopties li").count() == 5 and A.locator(".rk-t-knoppen button").count() == 5)
    A.wait_for_function("document.querySelectorAll('.rk-t-metgezicht img').length===5")
    ok("gezichten bij de antwoorden, op tv en telefoon", h.locator(".rk-vopties img").count() == 5 and h.locator(".rk-vteams .rk-gezicht").count() == 2)
    foto(b, "tel-team-gezicht", A)
    past(h, "vijf antwoorden")
    foto(b, "team-vijf", h)
    for _ in range(3):
        h.keyboard.press(" ")
    h.wait_for_function("SPEL.stand.ronde.data.nr===1")
    ok("goed is 3 meter", h.evaluate("SPEL.totaal('ibra')===3&&SPEL.totaal('stam')===0"))
    # drie kiezen
    h.keyboard.press(" ")
    for n in (6, 7):
        A.locator(".rk-t-knop").filter(has_text=re.compile(rf"Speler {n}$")).click()
    A.wait_for_selector("text=Nog 1 kiezen.")
    h.wait_for_selector("text=2 van 3 gekozen")
    A.click(".rk-t-knop:has-text('Speler 9')")
    A.wait_for_selector("text=Jullie antwoord: Speler 6, Speler 7, Speler 9.")
    ok("vol: de andere knoppen gaan uit", A.locator(".rk-t-knoppen button:disabled").count() == 3)
    A.click(".rk-t-knop:has-text('Speler 9')")
    A.wait_for_selector("text=Nog 1 kiezen.")
    A.click(".rk-t-knop:has-text('Speler 8')")
    A.wait_for_selector("text=Jullie antwoord: Speler 6, Speler 7, Speler 8.")
    foto(b, "tel-team-drie", A)
    for n in (6, 7):
        B.locator(".rk-t-knop").filter(has_text=re.compile(rf"Speler {n}$")).click()
    B.wait_for_selector("text=Nog 1 kiezen.")
    past(h, "drie kiezen")
    foto(b, "team-drie", h)
    h.keyboard.press(" ")
    B.wait_for_selector("text=Dat zijn er te weinig.")
    h.keyboard.press(" ")
    h.wait_for_selector(".rk-v-antwoord")
    ok("alleen goed als alle drie kloppen", h.evaluate("SPEL.totaal('ibra')===6&&SPEL.totaal('stam')===0&&SPEL.stand.slokken.stam===2") and h.locator(".rk-vopties .rk-raak").count() == 3)
    h.wait_for_timeout(500)
    past(h, "antwoord met drie namen")
    foto(b, "team-drie-antwoord", h)
    # acht opties, op de laptop gekozen voor een team zonder telefoon
    h.keyboard.press(" ")
    h.keyboard.press(" ")
    for naam in ("Speler 2", "Speler 1"):
        i = h.evaluate(f"SPEL.stand.ronde.data.opties.indexOf('{naam}')")
        h.click(f"[data-act=vKies][data-w='mate|{i}']")
    past(h, "acht antwoorden")
    foto(b, "team-acht", h)
    h.keyboard.press(" ")
    h.keyboard.press(" ")
    ok("volgorde maakt niet uit, ook op de laptop", h.evaluate("SPEL.totaal('mate')") == 3)
    # gelijkspel
    h.keyboard.press(" ")
    h.wait_for_function("SPEL.stand.ronde.data.nr===3")
    L.wait_for_selector("text=Gelijkspel: De Machine en De Koning van het Feest")
    stand = "JSON.stringify([SPEL.stand.boek.length,SPEL.stand.slokken])"
    voor = h.evaluate(stand)
    h.keyboard.press(" ")
    A.click(".rk-t-knop:has-text('De Machine')")
    A.wait_for_selector("text=Jullie antwoord: De Machine.")
    ok("gezicht bij een vraag over een speler", h.locator(".rk-vtitel img").count() == 1)
    foto(b, "team-gezicht", h)
    past(h, "twee antwoorden")
    h.keyboard.press(" ")
    L.click("text=Tel de stemmen")
    h.wait_for_function("SPEL.stand.ronde.data.tel>=5")
    A.wait_for_selector("text=Kijk naar de tv!")
    past(h, "stemmen tellen")
    foto(b, "team-telling", h)
    h.reload()
    h.wait_for_function("window.SPEL&&SPEL.moment.bezig()", timeout=20000)
    ok("telling gaat na vernieuwen door tot 8-8", h.locator(".rk-vtelling output").all_inner_texts() == ["8", "8"])
    h.wait_for_function("SPEL.muziek.bezig==='gelijk'")
    ok("groot scherm met de juiste speler", "Adtje voor Speler 1!" in h.inner_text("#rk-moment") and h.locator(".rk-moment-namen > *").count() == 1 and h.locator(".rk-bierglas").count() == 1)
    h.wait_for_timeout(1500)
    past(h, "gelijkspel")
    foto(b, "team-gelijk", h)
    h.keyboard.press(" ")
    h.wait_for_function("!SPEL.moment.bezig()")
    ok("gelijkspel: geen meters en geen slokken", h.evaluate(stand) == voor)
    past(h, "na het gelijkspel")
    foto(b, "team-na-gelijk", h)
    A.wait_for_selector("text=Niemand krijgt meters", timeout=40000)
    h.set_viewport_size({"width": 1366, "height": 768})
    past(h, "gelijkspel op een kleine laptop")
    h.keyboard.press(" ")
    h.wait_for_function("SPEL.stand.ronde.fase==='uitslag'")
    ok("daarna de uitslag", True)
    # eigen muziek
    h.wait_for_function("SPEL.moment.bezig()")
    h.keyboard.press(" ")
    h.wait_for_function("!SPEL.moment.bezig()")
    h.evaluate("SPEL.ga('start')")
    h.keyboard.press("v")
    h.click("[data-act=tab][data-w=geluid]")
    h.locator("input[data-change=mOp][data-w=gelijk]").set_input_files({"name": "adt.wav", "mimeType": "audio/wav", "buffer": wav(3)})
    h.wait_for_function("SPEL.inhoud.muziek.gelijk.length===1")
    ok("eigen muziek bij gelijkspel, ook in de back-up", h.evaluate("SPEL.muziekSleutels(SPEL.inhoud).length") == 1)


def finale(pw, b):
    h = oud(b, {"lijsten": {"finale": "Eigen vraag | Ja | 3\nWelke kleur kaart betekent van het veld af? | Rood | 1\nIn welke stad speelt NEC? | Nijmegen | 1"}}, 5)
    ok("migratie: makkelijke vragen weg, eigen vraag blijft, nieuwe erbij", h.evaluate("(r=>r[0].startsWith('Eigen')&&!r.some(x=>x.includes('kleur kaart'))&&r.length===SPEL.VOORBEELD.finale.length+1&&!!localStorage['rkpq27.oud.v.v5'])(SPEL.regels('finale'))"))
    ok("migratie 6 naar 7: bekende vragen weg, eigen en aangepaste regels blijven", h.evaluate("""()=>{const B=SPEL.VOORBEELD_WEG.finaleBekend,F=SPEL.VOORBEELD.finale,mijn=B[0].replace('?','??'),oud=['Eigen vraag | x | 2',mijn].concat(B,F.slice(0,300));
      const r=SPEL.migreer({versie:6,lijsten:{finale:oud.join('\\n')}}).lijsten.finale.split('\\n');
      return r[0]==='Eigen vraag | x | 2'&&r[1]===mijn&&r.length===F.length+2&&!B.some(x=>r.includes(x))&&new Set(F.map(x=>x.split('|')[0])).size===F.length&&F.every(x=>SPEL.leesFinale(x))}"""))
    r = h.evaluate("SPEL.VOORBEELD.finale.map(SPEL.leesFinale)")
    ok("finalevragen: vorm klopt, geen dubbele, alle niveaus", all(r) and len(r) >= 300 and len({x["vraag"].lower() for x in r}) == len(r) and all(sum(x["niveau"] == n for x in r) >= m for n, m in ((1, 10), (2, 150), (3, 150))), len(r))
    L, A, B, C = (telefoon(pw, b, h, i) for i in (None, 0, 5, 10))
    h.keyboard.press("5")
    past(h, "intro finale")
    foto(b, "fin-intro", h)
    h.keyboard.press(" ")
    h.wait_for_selector(".rk-f-kies")
    h.keyboard.press(" ")
    ok("zonder keuze begint de finale niet", h.evaluate("SPEL.stand.ronde.data.stap") == "kies")
    A.click(".rk-t-knop:has-text('Speler 1')")
    A.click(".rk-t-knop:has-text('Speler 2')")
    foto(b, "tel-fin-kies", A)
    for t, s in (("stam", "s5"), ("stam", "s6"), ("stam", "s7"), ("mate", "s10"), ("mate", "s11")):
        h.click(f"[data-act=fKies][data-w='{t}|{s}']")
    h.wait_for_function("Object.values(SPEL.stand.ronde.data.keus).flat().length===6")
    ok("derde keuze vervangt de eerste", h.evaluate("SPEL.stand.ronde.data.keus.stam.join()") == "s6,s7")
    h.click("[data-act=fKies][data-w='stam|s6']")
    h.click("[data-act=fKies][data-w='stam|s5']")
    past(h, "finalisten kiezen")
    foto(b, "fin-kies", h)
    h.keyboard.press(" ")
    past(h, "klaar voor ronde 1")
    foto(b, "fin-klaar", h)
    h.keyboard.press(" ")
    h.wait_for_function("SPEL.timer.loopt")
    ok("klok staat op 100 en is groot", h.evaluate("SPEL.stand.ronde.data.rest>=99&&parseFloat(getComputedStyle(document.getElementById('rk-fklok')).fontSize)>=150"))
    for p in (A, B, C):
        p.wait_for_selector(".rk-t-buzzer:enabled")
    foto(b, "tel-fin-buzzer", A)
    A.locator(".rk-t-buzzer").dispatch_event("pointerdown")
    h.wait_for_selector(".rk-fbeurt:has-text('Speler 1 mag antwoorden')")
    ok("klok loopt door tijdens het antwoord", h.evaluate("SPEL.timer.loopt"))
    past(h, "iemand drukt")
    foto(b, "fin-druk", h)
    foto(b, "tel-fin-leider", L)
    L.click("text=GOED")
    h.wait_for_function("SPEL.stand.ronde.data.score.s0===1&&SPEL.stand.ronde.data.nr===2")
    B.wait_for_selector("text=Vraag 2.")
    B.wait_for_selector(".rk-t-buzzer:enabled")
    B.locator(".rk-t-buzzer").dispatch_event("pointerdown")
    h.wait_for_function("SPEL.stand.ronde.data.drukker==='s5'")
    h.keyboard.press("f")
    ok("fout is een punt eraf en een slok", h.evaluate("SPEL.stand.ronde.data.score.s5===-1&&SPEL.stand.slokken.stam===1"))
    h.keyboard.press("h")
    ok("oordeel is om te draaien", h.evaluate("SPEL.stand.ronde.data.score.s5===1&&SPEL.stand.slokken.stam===0"))
    h.keyboard.press(" ")
    ok("spatie slaat een vraag over", h.evaluate("SPEL.stand.ronde.data.nr") == 4)
    # vernieuwen
    h.keyboard.press("Enter")
    r1 = h.evaluate("SPEL.stand.ronde.data.rest")
    h.wait_for_timeout(1200)
    ok("pauze houdt de klok stil", h.evaluate("SPEL.stand.ronde.data.rest") == r1 and h.locator("h1:has-text('Pauze')").count() == 1)
    h.keyboard.press("Enter")
    h.reload()
    h.wait_for_function("window.SPEL&&SPEL.timer.loopt&&SPEL.buzz.open")
    ok("na vernieuwen gaan klok en score door", h.evaluate("SPEL.stand.ronde.data.score.s0===1&&SPEL.stand.ronde.data.rest") <= r1)
    # s0 1, s5 1, s1 1, s7 1; s10 en s11 blijven op 0: precies twee afvallers
    for n in ("2", "3"):
        h.keyboard.press(n)
        h.keyboard.press("g")
    ok("sneltoetsen voor spelers", h.evaluate("SPEL.stand.ronde.data.score.s1===1&&SPEL.stand.ronde.data.score.s7===1"), h.evaluate("SPEL.stand.ronde.data.score"))
    h.evaluate("SPEL.timer.eind=SPEL.nu()+400")
    h.wait_for_selector(".rk-f-tijd")
    past(h, "tijd is om")
    h.keyboard.press(" ")
    h.wait_for_selector(".rk-f-uit")
    ok("na ronde 1 vallen er twee af", h.evaluate("SPEL.stand.ronde.data.spelers.join()") == "s0,s1,s7,s5")
    h.wait_for_timeout(500)
    past(h, "afvallers")
    foto(b, "fin-uit", h)
    h.wait_for_function("SPEL.net.verbonden()===4", timeout=40000)
    C.wait_for_selector("text=Jij ligt eruit")
    # ronde 2: alles gelijk, dus een beslissing
    h.keyboard.press(" ")
    h.keyboard.press(" ")
    h.wait_for_function("SPEL.stand.ronde.data.ronde===2&&SPEL.timer.loopt")
    ok("iedereen begint weer op nul", h.evaluate("Object.values(SPEL.stand.ronde.data.score).every(x=>x===0)"))
    h.evaluate("SPEL.timer.eind=SPEL.nu()+300")
    h.wait_for_selector(".rk-f-tijd")
    h.keyboard.press(" ")
    h.wait_for_selector(".rk-f-beslis")
    past(h, "beslissing")
    foto(b, "fin-beslis", h)
    h.keyboard.press("1")
    h.keyboard.press("g")
    h.keyboard.press("2")
    h.keyboard.press("f")
    h.wait_for_selector(".rk-f-uit")
    ok("goed is veilig, fout is eruit", h.evaluate("SPEL.stand.ronde.data.spelers.join()") == "s0,s7,s5")
    # door tot de winnaar: speler 1 wint
    for over in (2, 1):
        h.keyboard.press(" ")
        h.keyboard.press(" ")
        h.wait_for_function("SPEL.timer.loopt")
        for i in range(over):
            h.keyboard.press(str(i + 1))
            h.keyboard.press("g")
        if over == 1:
            h.wait_for_timeout(300)
            past(h, "laatste twee")
            foto(b, "fin-twee", h)
        h.evaluate("SPEL.timer.eind=SPEL.nu()+300")
        h.wait_for_selector(".rk-f-tijd")
        h.keyboard.press(" ")
        h.wait_for_selector(".rk-f-uit")
        ok(f"nog {over} over", h.evaluate("SPEL.stand.ronde.data.spelers.length") == over)
    voor = h.evaluate("SPEL.totaal('ibra')")
    h.keyboard.press(" ")
    h.wait_for_selector(".rk-f-winnaar")
    ok("winnaar pakt alle 25 meter", h.evaluate("SPEL.totaal('ibra')") - voor == 25 and h.evaluate("SPEL.totaal('stam')+SPEL.totaal('mate')") == 0)
    A.wait_for_selector("text=Jij wint de finale!")
    h.wait_for_timeout(600)
    past(h, "winnaar")
    foto(b, "fin-winnaar", h)
    h.keyboard.press(" ")
    h.wait_for_function("SPEL.stand.ronde.fase==='uitslag'")
    # elke vraag past, ook op een kleine laptop
    h.wait_for_function("SPEL.moment.bezig()")
    h.keyboard.press(" ")
    h.wait_for_function("!SPEL.moment.bezig()")
    h.evaluate("()=>{SPEL.ga('start');SPEL.stand.ronde=null;SPEL.stand.klaar=[];SPEL.stand.boek=[];SPEL.teken()}")
    h.keyboard.press("5")
    h.keyboard.press(" ")
    h.evaluate("()=>{const d=SPEL.stand.ronde.data;d.keus={ibra:['s0','s1'],stam:['s5','s6'],mate:['s10','s11']};SPEL.teken()}")
    h.keyboard.press(" ")
    h.keyboard.press(" ")
    h.keyboard.press("1")
    h.set_viewport_size({"width": 1366, "height": 768})
    te = h.evaluate("""()=>{const d=SPEL.stand.ronde.data,uit=[];for(const x of SPEL.VOORBEELD.finale.map(SPEL.leesFinale)){d.vraag=x;SPEL.teken();if(document.documentElement.scrollHeight>innerHeight+1)uit.push(x.vraag)}return uit}""")
    ok("alle finalevragen passen op een kleine laptop", not te, te)
    foto(b, "fin-klein", h)
    h.set_viewport_size({"width": 1920, "height": 1080})
    h.evaluate("SPEL.ga('start')")
    h.keyboard.press("v")
    h.click("[data-act=tab][data-w=finale]")
    h.click("[data-act=lijstOpen]")
    ok("voorbereiden: finalelijst klopt", h.locator("#rk-controle .rk-let").count() == 0)


def dertig(pw, b):
    h = host(b)
    h.evaluate("()=>{SPEL.spelen={}}")   # hier gaat het om de avond, niet om de spellen
    h.click("text=Test met 30")
    h.wait_for_selector(".rk-merk i")
    past(h, "start")
    h.keyboard.press("u")
    for i in range(7):
        h.wait_for_timeout(2600 if i == 1 else 250)
        foto(b, f"uitleg-{i + 1}", h)
        past(h, f"uitleg {i + 1}")
        if h.locator(".rk-loten").count():
            h.keyboard.press("a")
            h.wait_for_timeout(200)
            foto(b, "uitleg-loten-30", h)
            past(h, "loten met 30")
        h.keyboard.press("ArrowRight")
    h.wait_for_selector(".rk-start")
    ids = h.evaluate("SPEL.inhoud.teams.map(t=>t.id)")
    rondes = [((0, 20), (1, 12), (2, 16)), ((0, 10), (1, 25), (2, 16)), ((0, 20), (1, 5), (2, 12)), ((0, 60), (1, 30), (2, 20)), ((0, 5), (1, 25), (2, -8))]
    for nr, r in enumerate(rondes):
        h.keyboard.press(str(nr + 1))
        h.keyboard.press(" ")
        for t, n in r:
            h.evaluate(f"SPEL.boek({{team:'{ids[t]}',punten:{n},spel:SPEL.stand.ronde.id,reden:'test'}})")
        if nr == 3:
            ok("grens voor de finale", h.evaluate(f"SPEL.totaal('{ids[0]}')") == 83)
        h.keyboard.press(" ")
        h.wait_for_timeout(250)
        if nr == 0:
            foto(b, "moment-30", h)
        h.keyboard.press(" ")
        past(h, f"uitslag {nr + 1}")
        h.keyboard.press(" ")
        if nr == 1:
            for k in range(40):
                h.wait_for_timeout(120)
                if h.locator(".rk-knal path").count():
                    foto(b, "inhalen", h)
                    break
            ok("inhaalactie op het veld", k < 39)
        else:
            h.wait_for_timeout(650)
            h.keyboard.press(" ")   # versnellen
        doel = json.dumps(h.evaluate("Object.fromEntries(SPEL.inhoud.teams.map(t=>[t.id,SPEL.totaal(t.id)]))"))
        h.wait_for_function(f"(d=>Object.keys(d).every(k=>SPEL.stand.veld[k]===d[k]))({doel})", timeout=30000)
        h.wait_for_timeout(150)
        if nr == 2:
            foto(b, "veld", h)
        h.keyboard.press(" ")
        h.wait_for_timeout(150)
        h.keyboard.press(" ")
        past(h, f"adtjes {nr + 1}")
        if nr == 0:
            foto(b, "adtjes-30", h)
        h.keyboard.press(" ")
        h.keyboard.press(" ")
    h.wait_for_selector(".rk-eind")
    past(h, "eindstand")
    h.wait_for_selector("#rk-moment.rk-aan", timeout=20000)
    h.keyboard.press(" ")
    h.wait_for_timeout(300)
    foto(b, "eindstand", h)
    h.keyboard.press(" ")
    foto(b, "start-30", h)
    ok("test bewaart niets", h.evaluate("JSON.parse(localStorage['rkpq27.stand.'+SPEL.variant]).boek.length") == 0)
    h.click("text=Testmodus stoppen")
    ok("echte spel terug", h.evaluate("!SPEL.test && SPEL.inhoud.spelers.length===0"))
    h.set_viewport_size({"width": 1366, "height": 768})
    h.click("text=Test met 30")
    h.keyboard.press("l")
    h.keyboard.press("a")
    h.wait_for_timeout(200)
    past(h, "loten met 30 op een kleine laptop")
    foto(b, "loten-klein", h)


def opslag(pw, b):
    h = host(b)
    r = h.evaluate("""()=>{const S=SPEL,o={};
      S.inhoud.spelers=Array.from({length:9},(_,i)=>({id:'s'+i,naam:'N'+i,foto:null}));
      S.bewaarInhoud(); const [a,c,d]=S.inhoud.teams.map(t=>t.id);
      S.stand.verdeling={[a]:['s0','s1','s2'],[c]:['s3','s4','s5'],[d]:['s6','s7','s8']};
      for(const i of [0,1,2,3,4,6]) S.stand.drinkers['s'+i]=true;   // 3, 2 en 1 drinkers
      const P=(x,y,z)=>[{t:S.team(a),p:x},{t:S.team(c),p:y},{t:S.team(d),p:z}].sort((q,w)=>w.p-q.p);
      let A=S.adtStart(P(9,5,1)); o.uit=A.uit[a]; o.moet=A.moet[d];
      o.vol=S.adtGeef(A,a,d,1); o.g=[1,1,1].map(()=>S.adtGeef(A,a,c,1)); o.zelf=S.adtGeef(A,a,a,1); o.min=S.adtGeef(A,a,c,-1);
      A=S.adtStart(P(5,5,5)); o.gelijk=Object.keys(A.uit).length+Object.keys(A.moet).length;
      S.boek({team:a,punten:-4}); o.nul=S.totaal(a);
      // migratie
      const V=S.VERSIE; S.VERSIE=V+1; S.MIGRATIES[V]=i=>{i.lijsten.voetbal=S.vervangVoorbeeld(i.lijsten.voetbal,['Oud A | x','Oud B | y'],['Nieuw A | x']);return i;};
      const id=S.maakVariant('Oud',Object.assign(S.nieuweInhoud(),{versie:V})); const k='rkpq27.inhoud.'+id, oud=JSON.parse(localStorage[k]);
      oud.lijsten.voetbal='Oud A | x\\nEigen vraag | z\\nOud B | y aangepast'; oud.spelers=[{id:'p',naam:'Piet'}]; delete oud.gespeeld; localStorage[k]=JSON.stringify(oud);
      localStorage['rkpq27.stand.'+id]=JSON.stringify({boek:[{id:'q',team:a,punten:7}],ronde:{id:'voetbal',fase:'spel',data:{x:1}}});
      const hier=S.variant; S.laadVariant(id);
      o.lijst=S.inhoud.lijsten.voetbal; o.versie=S.inhoud.versie-V; o.kopie=!!localStorage['rkpq27.oud.'+id+'.v'+V]; o.punten=S.totaal(a); o.ronde=S.stand.ronde.data.x; o.speler=S.inhoud.spelers[0].naam;
      S.laadVariant(hier); return o;}""")
    ok("adtjes: winnaar met 3 drinkers deelt 3 uit", r["uit"] == 3, r)
    ok("adtjes: vol team kan niets meer krijgen", r["vol"] is False and r["moet"] == 1, r)
    ok("adtjes: maximaal 2 naar team met 2 drinkers", r["g"] == [True, True, False], r)
    ok("adtjes: niet aan jezelf, wel terugnemen, gelijk is niets", r["zelf"] is False and r["min"] and r["gelijk"] == 0, r)
    ok("nooit onder nul", r["nul"] == 0, r)
    ok("migratie houdt eigen regels en stand", r["lijst"] == "Eigen vraag | z\nOud B | y aangepast\nNieuw A | x" and r["versie"] == 1 and r["kopie"] and r["punten"] == 7 and r["ronde"] == 1 and r["speler"] == "Piet", r)

    h.reload()
    h.wait_for_function("SPEL.net.status==='open'")
    h.evaluate("SPEL.stand.boek=[];SPEL.inhoud.versie=SPEL.VERSIE;SPEL.bewaarInhoud();SPEL.bewaar()")  # de proefmigratie zette een hogere versie
    h.keyboard.press("v")
    h.locator(".rk-spelerlijst input[type=file]").first.set_input_files({"name": "a.png", "mimeType": "image/png", "buffer": png(h, "#e33")})
    h.wait_for_selector(".rk-spelerlijst img")
    h.click("[data-act=tab][data-w=geluid]")
    inp = h.locator("input[type=file][data-w=goed]")
    inp.set_input_files([{"name": f"lied{i}.wav", "mimeType": "audio/wav", "buffer": wav(6, 300 + 100 * i)} for i in (1, 2)])
    h.wait_for_function("document.querySelectorAll('.rk-nummer').length===2")
    v = h.locator("[data-change=mVeld]").first
    v.fill("0:02"), v.blur()
    foto(b, "geluid", h)
    r = h.evaluate("""async()=>{const S=SPEL,o={},A=[];const O=window.Audio;window.Audio=function(u){const a=new O(u);A.push(a);return a};
      o.duur=await S.muziek.speel('goed'); await S.wacht(400); o.t=A[0].currentTime; o.speelt=!A[0].paused;
      await S.muziek.speel('goed'); o.eersteStil=A[0].paused; o.beurt=S.stand.muziekBeurt.goed;
      S.muziek.stop(300); await S.wacht(600); o.stil=A[1].paused;
      const p=S.moment({soort:'goed',titel:'x',tekst:'y'}); S.moment({soort:'pech',titel:'tweede',tekst:'y'}); await S.wacht(300); S.moment.sluit(); await p;
      o.rij=document.querySelector('#rk-moment h1').textContent; S.timer.start({duur:1}); o.dicht=!S.moment.bezig(); await S.wacht(1300); o.timer=S.timer.loopt;
      await S.muziek.speel('goed'); S.geluid.zet(false); o.uit=A.every(a=>a.paused); S.geluid.zet(true); return o}""")
    ok("muziek speelt vanaf het beginpunt", r["speelt"] and r["t"] > 2.1 and abs(r["duur"] - 4) < .1, r)
    ok("om de beurt, en stopt echt", r["eersteStil"] and r["beurt"] == 2 and r["stil"] and r["uit"], r)
    ok("momenten in de rij, timer sluit ze", r["rij"] == "tweede" and r["dicht"] and not r["timer"], r)

    h.evaluate("SPEL.inhoud.lijsten.team='Wie is <b>x</b>?';SPEL.bewaarInhoud();SPEL.boek({team:SPEL.inhoud.teams[0].id,punten:5})")
    h.click("[data-act=tab][data-w=backup]")
    with h.expect_download() as d:
        h.click("text=Back-up downloaden")
    pad = UIT / "backup.json"
    d.value.save_as(str(pad))
    bk = json.loads(pad.read_text(encoding="utf-8"))
    ok("back-up heeft foto en muziek, geen punten", len(bk["media"]) == 3 and "boek" not in bk["inhoud"], list(bk))
    n = h.evaluate("SPEL.varianten().length")
    h.locator("input[type=file]").set_input_files(str(pad))
    h.wait_for_function(f"SPEL.varianten().length==={n + 1}")
    h.wait_for_function("SPEL.view&&SPEL.view.naam==='start'")
    ok("terugzetten overschrijft niets", h.evaluate("SPEL.inhoud.muziek.goed[0].begin===2&&SPEL.inhoud.lijsten.team.includes('<b>')&&SPEL.stand.boek.length===0"))
    # muziek die een andere variant nog gebruikt, blijft
    h.keyboard.press("v")
    h.click("[data-act=tab][data-w=backup]")
    h.click("[data-act=nieuweGroep]")
    h.click("[data-act=ja]")
    h.wait_for_selector("text=Klaar voor een nieuwe groep")
    ok("gedeelde muziek blijft bewaard", h.evaluate("async i=>!!(await SPEL.media.pak(i))", bk["inhoud"]["muziek"]["goed"][0]["id"]))
    h.click("[data-act=tab][data-w=teams]")
    h.wait_for_timeout(100)
    foto(b, "teams", h)
    # een back-up op een schone computer
    s = host(b)
    s.keyboard.press("v")
    s.click("[data-act=tab][data-w=backup]")
    s.locator("input[type=file]").set_input_files(str(pad))
    s.wait_for_function("SPEL.inhoud.muziek.goed.length===2")
    s.wait_for_function("Object.keys(SPEL.fotos).length===1")
    ok("muziek werkt op een schone computer", abs(s.evaluate("SPEL.muziek.speel('goed')") - 4) < .1)
    s.keyboard.press("v")
    s.click("[data-act=tab][data-w=spel]")
    s.check("[data-change=familie]")
    ok("family friendly telt iedereen mee", s.evaluate("SPEL.familie()&&SPEL.drinkt('niemand')&&SPEL.woord().adt==='opdracht'"))
    foto(b, "instellingen", s)


if __name__ == "__main__":
    t0 = time.time()
    with sync_playwright() as pw:
        br = pw.chromium.launch(channel="chrome", args=["--autoplay-policy=no-user-gesture-required"])
        try:
            globals()[sys.argv[1]](pw, br)
        except Exception as e:  # noqa: BLE001
            fouten.append(str(e))
            print("FOUT  afgebroken:", str(e)[:1500])
            for i, c in enumerate(br.contexts[:3]):
                c.pages[0].screenshot(path=str(UIT / f"fout-{sys.argv[1]}-{i}.png"))
        br.close()
    print(f"{sys.argv[1]}: {len(fouten)} fouten in {time.time() - t0:.0f} s")
    sys.exit(bool(fouten))
