# Nzega Kachoma Group — Starter System

Mfumo huu ni mwanzo wa website inayojibadilisha kwa simu na kompyuta, na inaweza kusakinishwa kwenye Android kama PWA (Add to Home Screen). Huu si APK ya Play Store bado.

## Mahitaji
- Node.js 20 au mpya
- Kompyuta kwa hatua ya kwanza ya kuendesha server

## Kuendesha
1. Fungua folder hili kwenye terminal.
2. Endesha `npm install`
3. Weka session secret ndefu:
   - Linux/macOS: `SESSION_SECRET="weka-secret-nasibu-hapa" npm start`
   - Windows PowerShell: `$env:SESSION_SECRET="weka-secret-nasibu-hapa"; npm start`
4. Fungua `http://localhost:3000`

## Akaunti ya mwanzo ya majaribio
- Username ya Admin: `admin` (kwa login sehemu ya namba ya simu unaweza kuandika admin)
- Password: `BadiliMe123!`

**Muhimu:** Badili password hii mara moja kabla ya kutumia mfumo. Mwanachama hujisajili kwa namba ya simu na password, kisha husubiri idhini ya Admin. Akaunti hii ya mwanzo ni ya setup/demo tu. Usiiweke kwenye hosting ya umma bila kubadilisha password, session secret, HTTPS, na kuweka utaratibu wa kuunda akaunti za watumiaji kwa usalama.

## Kilichopo
- Login na logout zenye session
- Majukumu ya Admin na Member
- Dashboard ya muhtasari
- Usajili, orodha na kufuta wanachama (Admin)
- Kurekodi na kuona michango iliyothibitishwa\n- Mwanachama kuwasilisha taarifa za malipo ya kiasi chochote kupitia M-Pesa, Tigo Pesa au Airtel Money\n- Admin kuona maombi ya malipo na kuyathibitisha au kuyakataa\n- Malipo yanayoidhinishwa huongezwa moja kwa moja kwenye historia ya michango na jumla ya kikundi
- SQLite database inayotengenezwa moja kwa moja
- Responsive UI na PWA manifest/service worker

## Utaratibu wa michango kwa simu
1. Mwanachama aingie kwenye akaunti yake na afungue **Michango**.
2. Achague M-Pesa, Tigo Pesa au Airtel Money, aweke kiasi, namba ya simu aliyotumia na transaction ID.
3. Ombi litaonekana kwa Admin likiwa linasubiri uthibitisho.
4. Admin akague taarifa dhidi ya akaunti/taarifa za kupokea fedha za kikundi, kisha abonyeze **Thibitisha** au **Kataa**.
5. Akithibitisha, mchango unaongezwa kwenye jumla na historia. Akikataa, hauhesabiwi.

**Muhimu:** Toleo hili halitumi wala halipokei pesa moja kwa moja kupitia mitandao ya simu. Ni mfumo wa kuwasilisha taarifa na uthibitisho wa mikono. Usithibitishe malipo kwa kutegemea screenshot au transaction ID pekee; hakiki fedha zimeingia kweli. Muunganisho wa Selcom/ClickPesa au API ya mtoa huduma utahitaji akaunti ya biashara na credentials halali.

## Kabla ya uzinduzi halisi
- Ongeza ukurasa salama wa kubadilisha password na kusimamia akaunti.
- Weka rate limiting, CSRF protection, backup/restore, audit log na sera ya faragha.
- Tumia HTTPS na session store ya kudumu kwa hosting; session ya default ya Express haifai production.
- Weka sheria za kikundi kuhusu nani anayeona taarifa za michango.
- APK ya Android inaweza kufanywa baadaye kwa kuifunga PWA/Web app kwa TWA au Capacitor.

Takwimu zinazoonekana kwenye dashboard ni sifuri hadi Admin aingize taarifa halisi.
