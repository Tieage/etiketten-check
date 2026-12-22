// Mögliche Gesundheitswirkungen mit Belegstufe und Quellen.
// Schlüssel = Name des Lexikon-Eintrags (Feld n). Format: {p:[[stufe,text],…], q:[quelle,…]}
// Stufen: b = belegt (Behörden haben gehandelt oder warnen, Wirkung beim Menschen gesichert)
//         d = wird diskutiert (Hinweise aus Studien, kein klares Urteil der Behörden)
// Einträge ohne Angabe gelten als „kein Risiko bekannt“ (in der EU zugelassen, bei üblichen Mengen unbedenklich).
// m:1 = Risiko hängt vor allem von der Menge ab (Zucker, Salz …) → Hinweis „Auf Menge achten“.
// Quelle: [Bezeichnung, URL] oder [Bezeichnung] ohne Link.

export const STUFE={
 b:['Belegt','Regulatorisch umgesetzt (Verbot, Höchstmenge, Warnhinweis) oder durch EFSA/IARC/WHO bewertet; Wirkung beim Menschen gesichert.'],
 d:['Wird diskutiert','Hinweise aus Tier-, In-vitro- oder Beobachtungsstudien; Kausalität beim Menschen nicht gesichert, keine abschließende Bewertung.'],
 u:['Kein Risiko bekannt','EU-zugelassen; nach aktueller EFSA-Bewertung bei Einhaltung des ADI bzw. üblicher Aufnahme keine Bedenken.'],
};

const EU=(y,n,t)=>[`EU-Verordnung ${y}/${n}${t?' – '+t:''}`,`https://eur-lex.europa.eu/eli/reg/${y}/${n}/oj`];
const EF=(t,q)=>[`EFSA: ${t}`,'https://efsa.onlinelibrary.wiley.com/action/doSearch?AllField='+encodeURIComponent(q)];
const DOI=(t,d)=>[t,'https://doi.org/'+d];
const WHO=(t,id)=>[`WHO: ${t}`,'https://www.who.int/publications/i/item/'+id];

const Q={
 zv:EU(2008,1333,'Zusatzstoffe'),
 lmiv:EU(2011,1169,'Lebensmittelinformation'),
 mccann:DOI('McCann u. a., The Lancet 2007 (Southampton-Studie)','10.1016/S0140-6736(07)61306-3'),
 chassaing:DOI('Chassaing u. a., Nature 2015 (Emulgatoren, Mäuse)','10.1038/nature14232'),
 nutrinet:DOI('Sellem u. a., BMJ 2023 (NutriNet-Santé, Emulgatoren)','10.1136/bmj-2023-076058'),
 iarcMeat:['IARC/WHO: verarbeitetes Fleisch, 2015','https://www.iarc.who.int/wp-content/uploads/2018/07/pr240_E.pdf'],
 nitrosamine:EF('Nitrosamine in Lebensmitteln, 2023','nitrosamines in food 2023'),
 nitrit:EF('Neubewertung Nitrit, 2017','re-evaluation of potassium nitrite and sodium nitrite'),
 nitrat:EF('Neubewertung Nitrat, 2017','re-evaluation of sodium nitrate and potassium nitrate'),
 sweet:WHO('Leitlinie Süßstoffe, 2023','9789240073616'),
 sugar:WHO('Leitlinie Zucker, 2015','9789241549028'),
 salt:WHO('Leitlinie Natrium, 2012','9789241504836'),
 polyol:EU(2011,1169,'Anhang III: Hinweis „abführend“'),
 phos:EF('Neubewertung Phosphate, 2019','re-evaluation of phosphoric acid phosphates'),
 alu:EF('Aluminium in Lebensmitteln, 2008','safety of aluminium from dietary intake'),
};
const AZO=[
 ['b','Eine Studie aus Southampton (2007) fand bei Kindern nach Getränken mit Farbstoff-Mischungen mehr Unruhe und Unaufmerksamkeit. Seit 2010 schreibt die EU deshalb den Warnhinweis vor.'],
 ['b','Bei wenigen empfindlichen Menschen kann der Stoff Unverträglichkeiten wie Nesselsucht auslösen, häufiger bei Aspirin-Unverträglichkeit.'],
];
const AZOQ=[Q.mccann,EU(2008,1333,'Anhang V: Warnhinweis')];
const SENK=['b','Die EFSA hat 2009 die zulässige Tagesmenge gesenkt; die EU hat danach die erlaubten Höchstmengen in Lebensmitteln verringert.'];
const SWEET=['d','Die WHO rät seit 2023 davon ab, Süßstoffe zum Abnehmen zu nutzen: Langfristig zeigte sich kein Nutzen, und Beobachtungsstudien fanden Zusammenhänge mit Typ-2-Diabetes und Herz-Kreislauf-Erkrankungen. Ob der Süßstoff die Ursache ist, ist nicht geklärt.'];
const NITRIT=[
 ['b','Aus Nitrit können im Körper und beim starken Erhitzen (Grillen, scharfes Braten) Nitrosamine entstehen. Viele davon sind krebserregend. Die EFSA sah 2023 ein Gesundheitsrisiko durch die Nitrosamine in unserer Ernährung.'],
 ['b','Die WHO-Krebsforschungsagentur stuft verarbeitetes Fleisch wie Wurst und Schinken als krebserregend für den Menschen ein (Darmkrebs). Pökelstoffe gelten als ein Grund dafür.'],
 ['b','Kinder, die viel Wurst essen, können die zulässige Tagesmenge überschreiten. Die EU hat 2023 die erlaubten Höchstmengen gesenkt.'],
];
const SUGAR=['b','Zu viel Zucker fördert Karies und Übergewicht und damit Typ-2-Diabetes. Die WHO empfiehlt, höchstens 10 % der täglichen Energie aus freiem Zucker zu essen, besser unter 5 % – das sind etwa 25 g oder 6 Teelöffel am Tag.'];
const EMUL=['d','Eine große Beobachtungsstudie aus Frankreich (NutriNet-Santé, rund 95 000 Erwachsene) fand: Wer mehr dieser Emulgatoren aß, hatte häufiger Herz-Kreislauf-Erkrankungen. Ob die Emulgatoren die Ursache sind, ist nicht bewiesen.'];
const DARM=['d','In Versuchen mit Mäusen veränderten diese Emulgatoren die Darmflora und förderten Entzündungen im Darm. Ob das beim Menschen in üblichen Mengen passiert, wird erforscht.'];

export const W={
 'Tartrazin':{p:AZO,q:AZOQ},
 'Azorubin':{p:AZO,q:AZOQ},
 'Allurarot AC':{p:AZO,q:AZOQ},
 'Gelborange S':{p:[...AZO,SENK],q:AZOQ},
 'Cochenillerot A':{p:[...AZO,SENK],q:AZOQ},
 'Chinolingelb':{p:[AZO[0],SENK],q:AZOQ},
 'Echtes Karmin':{p:[['b','Kann selten Allergien auslösen, in Einzelfällen bis zum allergischen Schock.']],q:[EF('Neubewertung Cochenille/Karmin, 2015','re-evaluation of cochineal carminic acid carmines')]},
 'Erythrosin':{p:[['b','Enthält viel Jod und kann in größeren Mengen die Schilddrüse beeinflussen. In der EU deshalb nur für Cocktail- und kandierte Kirschen erlaubt.'],['b','Die USA haben den Stoff 2025 in Lebensmitteln verboten, weil er in sehr hohen Dosen bei Ratten Tumoren auslöste. Laut FDA lässt sich die Wirkung nicht auf Menschen übertragen; das US-Recht verlangt aber ein Verbot.']],q:[EF('Neubewertung Erythrosin, 2011','re-evaluation of erythrosine'),['US-Lebensmittelbehörde FDA, Januar 2025']]},
 'Zuckerkulör':{p:[['d','Bei den Sorten E150c und E150d entsteht der Stoff 4-MEI. Die WHO-Krebsforschungsagentur stuft ihn als möglicherweise krebserregend ein (Tierversuche). Die EFSA hält die Mengen in Lebensmitteln für unbedenklich, die EU begrenzt den Gehalt.']],q:[EF('Neubewertung Zuckerkulör, 2011','re-evaluation of caramel colours'),EF('4-MEI in Zuckerkulör, 2011','4-methylimidazole caramel colours')]},
 'Canthaxanthin':{p:[['b','Kann sich in größeren Mengen als glitzernde Kristalle in der Netzhaut des Auges ablagern. Deshalb in Lebensmitteln nur für eine Wurstsorte (Saucisses de Strasbourg) erlaubt; auch über Tierfutter in Lachs und Eigelb.']],q:[EF('Neubewertung Canthaxanthin, 2010','re-evaluation of canthaxanthin')]},
 'Titandioxid':{p:[['b','Seit 2022 in der EU verboten. Die EFSA konnte nicht ausschließen, dass die winzigen Teilchen das Erbgut schädigen. Sie können sich zudem im Körper anreichern.']],q:[DOI('EFSA: Sicherheitsbewertung Titandioxid, 2021','10.2903/j.efsa.2021.6585'),EU(2022,63,'Verbot von E171')]},
 'Aluminium':{p:[['b','Viele Menschen nehmen über Lebensmittel, Verpackungen und Kosmetik mehr Aluminium auf als die EFSA für unbedenklich hält. Hohe Mengen können Nervensystem, Knochen und Nieren schädigen. Als Farbstoff (E173) nur für Überzüge von Zuckerwaren erlaubt.']],q:[Q.alu]},
 'Natriumaluminiumsilikat':{p:[['b','Enthält Aluminium. Viele Menschen nehmen insgesamt mehr Aluminium auf als die EFSA für unbedenklich hält; hohe Mengen können Nervensystem, Knochen und Nieren schädigen.']],q:[Q.alu]},
 'Kaliumaluminiumsilikat':{p:[['b','Enthält Aluminium. Viele Menschen nehmen insgesamt mehr Aluminium auf als die EFSA für unbedenklich hält; hohe Mengen können Nervensystem, Knochen und Nieren schädigen.']],q:[Q.alu]},
 'Benzoesäure / Benzoate':{p:[['b','Kann bei empfindlichen Menschen, vor allem mit Asthma oder Nesselsucht, Unverträglichkeiten auslösen (Pseudoallergie).'],['d','Zusammen mit Vitamin C (Ascorbinsäure) kann in Getränken in kleinen Mengen Benzol entstehen, ein krebserregender Stoff. Die gemessenen Mengen sind meist sehr gering.']],q:[EF('Neubewertung Benzoesäure, 2016','re-evaluation of benzoic acid benzoates')]},
 'PHB-Ester (Parabene)':{p:[['b','Parabene können im Körper ähnlich wie Hormone wirken. Die EU hat deshalb 2006 die Propyl-Parabene (E216, E217) verboten. Die übrigen sind nur noch für wenige Lebensmittel erlaubt.'],['d','Ob die erlaubten Methyl- und Ethyl-Parabene in üblichen Mengen das Hormonsystem beeinflussen, wird weiter untersucht.']],q:[EF('Parabene als Zusatzstoffe, 2004','parabens food additives')]},
 'Schwefeldioxid / Sulfite':{p:[['b','Eines der 14 Hauptallergene. Kann bei Menschen mit Asthma Atemnot und Anfälle auslösen.'],['d','Die EFSA sah 2022 bei Menschen, die sehr viel davon aufnehmen (z. B. viel Wein und Trockenobst), ein mögliches Risiko für das Nervensystem – abgeleitet aus Tierversuchen – und forderte bessere Daten.'],['b','Zerstört Vitamin B1 im Lebensmittel.']],q:[Q.lmiv,EF('Neubewertung Sulfite, 2022','re-evaluation of sulfur dioxide sulfites 2022')]},
 'Nitrit':{p:NITRIT,q:[Q.nitrit,Q.nitrosamine,Q.iarcMeat]},
 'Nitrat':{p:NITRIT,q:[Q.nitrat,Q.nitrosamine,Q.iarcMeat]},
 'Nitritpökelsalz':{p:NITRIT,q:[Q.nitrit,Q.nitrosamine,Q.iarcMeat]},
 'Natamycin':{p:[['d','Wird auch als Arzneimittel gegen Pilzinfektionen genutzt. Verbraucherzentralen raten, behandelte Käserinde nicht mitzuessen. Die EFSA hält eine Resistenzbildung für unwahrscheinlich.']],q:[EF('Natamycin als Zusatzstoff, 2009','natamycin food additive')]},
 'Hexamethylentetramin':{p:[['d','Gibt im Käse nach und nach Formaldehyd ab. Formaldehyd ist beim Einatmen krebserregend; über die Nahrung gelten die kleinen Mengen als unbedenklich. Nur für Provolone-Käse erlaubt.']],q:[EF('Hexamethylentetramin, 2014','hexamethylene tetramine food additive')]},
 'BHA / BHT':{p:[['d','BHA löste in Tierversuchen in hohen Dosen Tumoren aus und wird von der WHO-Krebsforschungsagentur als möglicherweise krebserregend eingestuft. Die EFSA hält die erlaubten Mengen für sicher.']],q:[EF('Neubewertung BHA, 2011','re-evaluation of butylated hydroxyanisole'),EF('Neubewertung BHT, 2012','re-evaluation of butylated hydroxytoluene')]},
 'Phosphorsäure':{p:[['b','Wichtig bei Nierenerkrankungen: Phosphat aus Zusatzstoffen wird fast vollständig aufgenommen und belastet kranke Nieren.'],['d','Beobachtungsstudien verbinden sehr viel Phosphat mit Herz-Kreislauf-Problemen und schwächeren Knochen. Cola enthält viel Phosphorsäure.']],q:[Q.phos]},
 'Phosphate':{p:[['b','Wichtig bei Nierenerkrankungen: Phosphat aus Zusatzstoffen wird fast vollständig aufgenommen und belastet kranke Nieren.'],['b','Die EFSA hat 2019 eine Höchstmenge pro Tag festgelegt; Kinder, die viel Wurst, Schmelzkäse und Fertiggerichte essen, können sie überschreiten.'],['d','Beobachtungsstudien verbinden sehr viel Phosphat mit Herz-Kreislauf-Problemen.']],q:[Q.phos]},
 'Carrageen':{p:[['d','In Tierversuchen wurde der Darm gereizt und entzündet. Die EFSA hat den Stoff 2018 nur vorläufig als sicher bewertet und neue Studien gefordert.']],q:[EF('Neubewertung Carrageen, 2018','re-evaluation of carrageenan')]},
 'Carboxymethylcellulose':{p:[DARM,['d','In einer kleinen Studie mit Menschen (2022) veränderte der Stoff die Darmflora und die Nährstoffe im Darm.'],EMUL],q:[Q.chassaing,Q.nutrinet]},
 'Polysorbate':{p:[DARM,EMUL],q:[Q.chassaing,Q.nutrinet]},
 'Mono- und Diglyceride':{p:[EMUL],q:[Q.nutrinet]},
 'Ester von Mono- und Diglyceriden':{p:[EMUL],q:[Q.nutrinet]},
 'Cellulose':{p:[['d','In der französischen NutriNet-Santé-Studie ging ein höherer Verzehr von Cellulose-Zusätzen mit mehr Herz-Kreislauf-Erkrankungen einher. Ob es einen ursächlichen Zusammenhang gibt, ist offen.']],q:[Q.nutrinet]},
 'Zuckeralkohole':{m:1,p:[['b','Größere Mengen wirken abführend und blähen. Ab 10 % Zuckeralkohol muss auf der Packung stehen: „Kann bei übermäßigem Verzehr abführend wirken.“'],['d','Zu Erythrit (E968): Eine Studie (2023) fand, dass Menschen mit hohem Erythrit-Spiegel im Blut häufiger Herzinfarkte und Schlaganfälle hatten; im Versuch verklumpten Blutplättchen leichter. Weitere Forschung läuft.']],q:[Q.polyol,DOI('Witkowski u. a., Nature Medicine 2023 (Erythrit)','10.1038/s41591-023-02223-9')]},
 'Polyglycitolsirup':{m:1,p:[['b','Größere Mengen wirken abführend und blähen. Ab 10 % muss der Hinweis „Kann bei übermäßigem Verzehr abführend wirken“ auf der Packung stehen.']],q:[Q.polyol]},
 'Polydextrose':{m:1,p:[['b','Ein Ballaststoff: Größere Mengen können blähen und abführend wirken.']],q:[EF('Polydextrose, Ballaststoff-Bewertung','polydextrose')]},
 'Kaliumchlorid':{p:[['b','Wichtig bei Nierenerkrankungen und bei manchen Blutdruckmitteln: Zu viel Kalium kann dann Herzrhythmusstörungen auslösen. Steckt oft in Salzersatz.']],q:[EF('Kalium-Referenzwerte, 2016','dietary reference values for potassium')]},
 'Glutamat':{p:[['d','Die EFSA hat 2017 eine Höchstmenge pro Tag festgelegt. Wer sehr viel aufnimmt, kann darüber liegen; bei sehr hohen Mengen wurden Kopfschmerzen und Blutdruckanstieg beobachtet.'],['d','Das sogenannte „China-Restaurant-Syndrom“ ließ sich in kontrollierten Studien nicht sicher nachweisen.']],q:[EF('Neubewertung Glutamat, 2017','re-evaluation of glutamic acid glutamates')]},
 'Guanylat / Inosinat':{p:[['d','Enthalten Purine, aus denen Harnsäure entsteht. Menschen mit Gicht wird geraten, purinreiche Lebensmittel zu begrenzen; die Mengen aus Zusatzstoffen sind aber klein.']],q:[EF('Neubewertung Guanylate und Inosinate, 2024','re-evaluation of guanylic acid inosinic acid')]},
 'Aspartam':{p:[['b','Pflicht-Hinweis „enthält eine Phenylalaninquelle“: Für Menschen mit der Stoffwechselkrankheit Phenylketonurie (PKU) ist es gefährlich.'],['d','Die WHO-Krebsforschungsagentur hat Aspartam 2023 als „möglicherweise krebserregend“ eingestuft (schwache Belege). Die Experten von WHO und FAO sowie die EFSA halten es bis zur erlaubten Tagesmenge für sicher – das wären über 9 Dosen Diät-Limo am Tag für einen 70-kg-Menschen.'],SWEET],q:[DOI('EFSA: Bewertung Aspartam, 2013','10.2903/j.efsa.2013.3496'),['IARC/WHO: Aspartam, 2023','https://www.iarc.who.int/news-events/aspartame-hazard-and-risk-assessment-results-released/'],Q.sweet]},
 'Aspartam-Acesulfamsalz':{p:[['b','Pflicht-Hinweis „enthält eine Phenylalaninquelle“: Für Menschen mit Phenylketonurie (PKU) ist es gefährlich.'],['d','Die WHO-Krebsforschungsagentur hat Aspartam 2023 als „möglicherweise krebserregend“ eingestuft (schwache Belege); WHO-Experten und EFSA halten es bis zur erlaubten Tagesmenge für sicher.'],SWEET],q:[['IARC/WHO: Aspartam, 2023','https://www.iarc.who.int/news-events/aspartame-hazard-and-risk-assessment-results-released/'],Q.sweet]},
 'Cyclamat':{p:[['d','In den USA seit 1970 verboten, nachdem Tierversuche auf Blasenkrebs hindeuteten; das ließ sich später nicht bestätigen. Die EU hat die erlaubte Tagesmenge 2000 gesenkt – Kinder mit viel Süßstoff-Limo können sie überschreiten.'],SWEET],q:[['Wissenschaftlicher Lebensmittelausschuss der EU, 2000'],Q.sweet]},
 'Sucralose':{p:[['d','Das BfR rät, mit Sucralose nicht zu backen oder zu braten: Ab etwa 120 °C können gesundheitsschädliche chlorhaltige Verbindungen entstehen.'],SWEET],q:[['BfR-Stellungnahme 012/2019'],Q.sweet]},
 'Acesulfam-K':{p:[SWEET],q:[Q.sweet]},
 'Saccharin':{p:[SWEET],q:[Q.sweet]},
 'Steviolglycoside':{p:[SWEET],q:[Q.sweet]},
 'Neotam':{p:[SWEET],q:[Q.sweet]},
 'Advantam':{p:[SWEET],q:[Q.sweet]},
 'Konjak':{p:[['b','Quillt stark auf. Nach Erstickungsunfällen, auch bei Kindern, hat die EU 2004 Konjak in Mini-Gelee-Bechern verboten. Konjak-Produkte immer mit viel Wasser essen.']],q:[EF('Konjak in Gelee-Süßwaren, 2004','konjac jelly confectionery')]},
 'Lysozym':{p:[['b','Wird aus Hühnereiweiß gewonnen und kann bei Ei-Allergie Reaktionen auslösen; muss als Ei gekennzeichnet werden.']],q:[Q.lmiv]},
 // Zutaten
 'Gehärtete Fette':{p:[['b','Teilweise gehärtete Fette enthalten Transfette. Sie erhöhen das „schlechte“ LDL-Cholesterin und das Risiko für Herzinfarkt. Die EU begrenzt Transfette seit 2021 auf 2 g pro 100 g Fett. Vollständig gehärtete Fette enthalten kaum Transfette.']],q:[EU(2019,649,'Grenzwert Transfette')]},
 'Palmfett':{p:[['b','Beim Raffinieren entstehen Glycidyl-Fettsäureester und 3-MCPD-Ester – in Palmöl besonders viel. Glycidol gilt als krebserregend, 3-MCPD kann die Nieren schädigen. Die EU hat dafür Höchstgehalte festgelegt.'],['b','Enthält viele gesättigte Fettsäuren, die das LDL-Cholesterin erhöhen.']],q:[EF('Prozesskontaminanten in Pflanzenölen, 2016','process contaminants in vegetable oils glycidyl esters 3-MCPD'),EU(2023,915,'Höchstgehalte für Kontaminanten')]},
 'Raucharoma':{p:[['b','Die EFSA konnte 2023 für die meisten Raucharomen nicht ausschließen, dass sie das Erbgut schädigen. Die EU hat 2024 beschlossen, sie auslaufen zu lassen: in den meisten Lebensmitteln voraussichtlich ab 2026, in Fleisch, Fisch und Käse ab 2029.']],q:[EF('Raucharomen, 2023','smoke flavouring primary products genotoxicity 2023')]},
 'Zucker':{m:1,p:[SUGAR],q:[Q.sugar]},
 'Glukose-Fruktose-Sirup':{m:1,p:[SUGAR,['d','Sehr viel Fruktose (Fruchtzucker) in Getränken und Süßigkeiten wird mit Fettleber und erhöhten Blutfetten in Verbindung gebracht.']],q:[Q.sugar,EF('Zucker in der Ernährung, 2022','tolerable upper intake level dietary sugars')]},
 'Glukosesirup':{m:1,p:[SUGAR],q:[Q.sugar]},
 'Dextrose':{m:1,p:[SUGAR],q:[Q.sugar]},
 'Invertzucker':{m:1,p:[SUGAR],q:[Q.sugar]},
 'Fruktose':{m:1,p:[SUGAR,['d','Sehr viel Fruktose aus Zusätzen wird mit Fettleber und erhöhten Blutfetten in Verbindung gebracht. Fruktose in ganzem Obst gilt nicht als Problem.']],q:[Q.sugar,EF('Zucker in der Ernährung, 2022','tolerable upper intake level dietary sugars')]},
 'Fruchtsaftkonzentrat':{m:1,p:[['b','Zählt laut WHO als freier Zucker, auch wenn es „aus Früchten“ ist. '+SUGAR[1]]],q:[Q.sugar]},
 'Salz':{m:1,p:[['b','Zu viel Salz erhöht den Blutdruck und damit das Risiko für Schlaganfall und Herzinfarkt. Die WHO empfiehlt höchstens 5 g Salz am Tag (etwa ein Teelöffel); die meisten Erwachsenen essen fast doppelt so viel – vor allem über Brot, Wurst, Käse und Fertiggerichte.']],q:[Q.salt]},
 'Koffein':{m:1,p:[['b','Die EFSA hält für Erwachsene bis 400 mg am Tag für unbedenklich (etwa 4 Tassen Kaffee), für Schwangere und Stillende bis 200 mg. Mehr kann zu Schlafstörungen, Nervosität und Herzrasen führen.'],['b','Für Kinder gelten etwa 3 mg pro kg Körpergewicht am Tag als Obergrenze. Getränke mit mehr als 150 mg pro Liter müssen den Hinweis „Erhöhter Koffeingehalt“ tragen.']],q:[EF('Sicherheit von Koffein, 2015','scientific opinion on the safety of caffeine'),Q.lmiv]},
};

// Gesamtstufe: die stärkste Aussage zählt
export const stufe=e=>{const w=W[e.n];if(!w)return e.t==='e'||e.t==='z'?'u':'';return w.p.some(p=>p[0]==='b')?'b':'d'};
