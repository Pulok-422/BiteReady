import { useEffect, useRef, useState } from 'react';
import facilities from './domain/facilities.json';
import { VoiceNavigation } from './VoiceNavigation';
import { useOnlineStatus } from './hooks/useOnlineStatus';

export type Language = 'bn' | 'en';
export type Screen = 'action' | 'care' | 'prevention';

const copy = {
  en: {
    nav: {action: 'What to do', care: 'Find care', prevention: 'Prevention'},
    heading: 'Dog bite or scratch?',
    emergency: 'For a life-threatening emergency, call 999.',
    wash: 'Wash the wound immediately with soap and running water for at least 15 minutes.',
    care: 'Seek medical assessment as soon as possible after a bite or scratch, or if saliva gets into the eyes, mouth or broken skin. If you are unsure what happened, seek medical advice promptly. Do not wait for symptoms.',
    ask: 'A clinician can assess whether you need rabies vaccine and other treatment.',
    prevention: 'Avoid approaching unfamiliar dogs. Teach children to give dogs space, especially when dogs are eating, sleeping or caring for puppies. Keep pet dogs vaccinated against rabies.',
    print: 'Print or save this guidance',
    coverage: 'This directory has partial coverage of Dhaka and Chattogram. For options closer to you, call Health Batayan on 16263 or seek prompt assessment at a nearby health facility.',
    area: 'District', all: 'All listed districts', dhaka: 'Dhaka', chattogram: 'Chattogram',
    quiz: 'What should you do after a dog scratch?',
    wait: 'Wait for symptoms', seek: 'Wash it and seek medical assessment promptly',
    correct: 'Correct. Wash the wound promptly and seek assessment.',
    retry: 'Wash the wound and seek assessment promptly. Do not wait for symptoms.',
    locate: 'Use my location',
    locating: 'Finding your location…',
    locationError: 'Location is unavailable. You can still see the address and call for help.',
    distance: 'straight-line distance',
    availability: 'Opening hours, vaccine stock and rabies immunoglobulin availability are unconfirmed. Call ahead if possible and seek care promptly.',
    call: 'Call registry contact',
    directions: 'Open map',
    sources: 'Sources',
    checked: 'Sources checked',
    registry: 'DGHS facility registry',
    service: 'Rabies service evidence',
    offline: 'Offline. Saved guidance and facility details are available. Map links and voice require internet.',
    local: 'Your location is used on this device to measure distance. The map opens an external service.',
    guidance: 'WHO rabies guidance',
    hotline: 'Health Batayan',
  },
  bn: {
    nav: {action: 'করণীয়', care: 'চিকিৎসাকেন্দ্র', prevention: 'প্রতিরোধ'},
    heading: 'কুকুর কামড়েছে বা আঁচড় দিয়েছে?',
    emergency: 'জীবনঝুঁকি থাকলে ৯৯৯ নম্বরে কল করুন।',
    wash: 'ক্ষতটি অবিলম্বে সাবান ও প্রবাহমান পানি দিয়ে অন্তত ১৫ মিনিট ধুয়ে ফেলুন।',
    care: 'কামড় বা আঁচড় লাগলে, অথবা চোখ, মুখ বা কাটা ত্বকে কুকুরের লালা লাগলে যত দ্রুত সম্ভব চিকিৎসকের কাছে যান। কী ঘটেছে বুঝতে না পারলেও দ্রুত চিকিৎসকের পরামর্শ নিন। লক্ষণের জন্য অপেক্ষা করবেন না।',
    ask: 'জলাতঙ্কের টিকা এবং অন্য কোনো চিকিৎসা প্রয়োজন কি না, তা চিকিৎসক নির্ধারণ করবেন।',
    prevention: 'অপরিচিত কুকুরের কাছে যাবেন না। কুকুর খাওয়ার সময়, ঘুমানোর সময় বা বাচ্চার কাছে থাকলে দূরে থাকতে শিশুদের শেখান। পোষা কুকুরকে নিয়মিত জলাতঙ্কের টিকা দিন।',
    print: 'নির্দেশনা প্রিন্ট বা সেভ করুন',
    coverage: 'এই তালিকায় ঢাকা ও চট্টগ্রামের কয়েকটি কেন্দ্র আছে। কাছাকাছি বিকল্প জানতে স্বাস্থ্য বাতায়ন ১৬২৬৩ নম্বরে কল করুন, অথবা দ্রুত নিকটস্থ স্বাস্থ্যকেন্দ্রে চিকিৎসকের পরামর্শ নিন।',
    area: 'জেলা', all: 'তালিকার সব জেলা', dhaka: 'ঢাকা', chattogram: 'চট্টগ্রাম',
    quiz: 'কুকুর আঁচড় দিলে কী করবেন?',
    wait: 'লক্ষণ দেখা দেওয়ার জন্য অপেক্ষা করব', seek: 'ক্ষত ধুয়ে দ্রুত চিকিৎসকের কাছে যাব',
    correct: 'ঠিক। ক্ষত ধুয়ে দ্রুত চিকিৎসকের কাছে যান।',
    retry: 'ক্ষত ধুয়ে দ্রুত চিকিৎসকের কাছে যান। লক্ষণের জন্য অপেক্ষা করবেন না।',
    locate: 'আমার অবস্থান ব্যবহার করুন',
    locating: 'আপনার অবস্থান খোঁজা হচ্ছে…',
    locationError: 'অবস্থান জানা যায়নি। ঠিকানা দেখতে ও সহায়তার জন্য কল করতে পারবেন।',
    distance: 'সরলরেখায় দূরত্ব',
    availability: 'সেবার সময়, টিকার মজুত ও র‍্যাবিস ইমিউনোগ্লোবুলিনের (RIG) প্রাপ্যতা নিশ্চিত করা হয়নি। সম্ভব হলে আগে ফোন করুন এবং দ্রুত চিকিৎসা নিন।',
    call: 'রেজিস্ট্রির নম্বরে কল করুন',
    directions: 'মানচিত্র খুলুন',
    sources: 'তথ্যসূত্র',
    checked: 'তথ্যসূত্র দেখার তারিখ',
    registry: 'স্বাস্থ্য অধিদপ্তরের প্রতিষ্ঠান রেজিস্ট্রি',
    service: 'জলাতঙ্ক সেবার তথ্যসূত্র',
    offline: 'ইন্টারনেট সংযোগ নেই। সংরক্ষিত নির্দেশনা ও কেন্দ্রের তথ্য দেখা যাবে। মানচিত্র ও ভয়েসের জন্য ইন্টারনেট প্রয়োজন।',
    local: 'দূরত্ব হিসাব করতে আপনার অবস্থান এই ডিভাইসেই ব্যবহৃত হয়। মানচিত্র বাইরের একটি সেবায় খুলবে।',
    guidance: 'বিশ্ব স্বাস্থ্য সংস্থার জলাতঙ্ক নির্দেশনা',
    hotline: 'স্বাস্থ্য বাতায়ন',
  },
};

function kmBetween(a: {lat: number; lng: number}, b: {lat: number; lng: number}) {
  const rad = Math.PI / 180;
  const h = Math.sin((b.lat - a.lat) * rad / 2) ** 2 +
    Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin((b.lng - a.lng) * rad / 2) ** 2;
  return 12742 * Math.asin(Math.min(1, Math.sqrt(h)));
}

const button = 'inline-flex min-h-11 items-center rounded-lg border border-teal-800 px-4 py-2 font-semibold text-teal-900 hover:bg-teal-50';
const primary = 'inline-flex min-h-11 items-center rounded-lg bg-teal-800 px-4 py-2 font-semibold text-white hover:bg-teal-900';

export default function App() {
  const [language, setLanguage] = useState<Language>(() => {
    try { return localStorage.getItem('biteready-language') === 'en' ? 'en' : 'bn'; }
    catch { return 'bn'; }
  });
  const [screen, setScreen] = useState<Screen>('action');
  const [position, setPosition] = useState<{lat: number; lng: number}>();
  const [district, setDistrict] = useState('all');
  const [quizAnswer, setQuizAnswer] = useState<'correct' | 'retry'>();
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const online = useOnlineStatus();
  const t = copy[language];
  useEffect(() => {
    document.documentElement.lang = language;
    document.title = `BiteReady — ${copy[language].heading}`;
    try { localStorage.setItem('biteready-language', language); } catch { /* optional preference */ }
  }, [language]);

  function openScreen(next: Screen) {
    setScreen(next);
    heading.current?.focus();
  }

  function locate() {
    setLocationError(false);
    if (!navigator.geolocation) { setLocationError(true); return; }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(({coords}) => {
      setPosition({lat: coords.latitude, lng: coords.longitude});
      setLocating(false);
    }, () => {
      setLocationError(true);
      setLocating(false);
    }, {timeout: 8000, maximumAge: 60000});
  }

  const results = facilities.filter(facility => district === 'all' || facility.district === district).map(facility => ({
    facility,
    distance: position ? kmBetween(position, facility) : undefined,
  })).sort((a, b) => (a.distance ?? Infinity) - (b.distance ?? Infinity));

  return (
    <>
      <header className="no-print border-b bg-white">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-3 px-5 py-3">
          <button className="min-h-11 text-xl font-bold text-teal-900" onClick={() => openScreen('action')}>BiteReady</button>
          <nav aria-label={language === 'en' ? 'Main navigation' : 'প্রধান নেভিগেশন'} className="order-3 flex w-full flex-wrap gap-2 sm:order-none sm:w-auto">
            {(Object.keys(t.nav) as Screen[]).map(next => (
              <button key={next} className={next === screen ? primary : button} aria-current={next === screen ? 'page' : undefined} onClick={() => openScreen(next)}>{t.nav[next]}</button>
            ))}
          </nav>
          <div className="flex gap-2">
            <button className={button + ' aria-pressed:bg-teal-100'} lang="bn" aria-pressed={language === 'bn'} onClick={() => setLanguage('bn')}>বাংলা</button>
            <button className={button + ' aria-pressed:bg-teal-100'} lang="en" aria-pressed={language === 'en'} onClick={() => setLanguage('en')}>English</button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-4xl space-y-5 px-5 py-8">
        {!online && <p role="status" className="rounded-lg bg-amber-100 p-3">{t.offline}</p>}
        <a className="block rounded-lg bg-red-50 p-3 font-semibold text-red-900" href="tel:999">{t.emergency}</a>
        <h1 ref={heading} tabIndex={-1} className="text-3xl font-bold">{screen === 'action' ? t.heading : t.nav[screen]}</h1>
        {screen === 'action' && (
          <section className="space-y-4 rounded-xl border bg-white p-5">
            <p className="text-xl font-bold text-teal-900">{t.wash}</p>
            <p>{t.care}</p>
            <p>{t.ask}</p>
            <div className="no-print flex flex-wrap gap-3">
              <button className={primary} onClick={() => openScreen('care')}>{t.nav.care}</button>
              <button className={button} onClick={() => window.print()}>{t.print}</button>
            </div>
          </section>
        )}
        {screen === 'care' && (
          <>
            <p>{t.coverage}</p>
            <label className="mr-3 inline-flex items-center gap-2 font-semibold">
              {t.area}
              <select className="min-h-11 rounded-lg border bg-white px-2" value={district} onChange={event => setDistrict(event.target.value)}>
                <option value="all">{t.all}</option>
                <option value="dhaka">{t.dhaka}</option>
                <option value="chattogram">{t.chattogram}</option>
              </select>
            </label>
            <button className={button} onClick={locate} disabled={locating}>{locating ? t.locating : t.locate}</button>
            <p className="text-sm text-slate-700">{t.local}</p>
            {locationError && <p role="status">{t.locationError}</p>}
            {results.map(({facility, distance}) => (
              <article key={facility.identitySource} className="space-y-3 rounded-xl border bg-white p-5">
                <h2 className="text-xl font-bold">{facility.name[language]}</h2>
                <p>{facility.address[language]}</p>
                <p>{facility.service[language]}</p>
                {distance !== undefined && <p>{new Intl.NumberFormat(language, {style: 'unit', unit: 'kilometer', maximumFractionDigits: 1}).format(distance)} · {t.distance}</p>}
                <p className="rounded-lg bg-amber-50 p-3">{t.availability}</p>
                <div className="flex flex-wrap gap-3">
                  <a className={primary} href={`tel:${facility.phone}`}>{t.call}</a>
                  {online && <a className={button} href={`https://www.google.com/maps/search/?api=1&query=${facility.lat}%2C${facility.lng}`} target="_blank" rel="noreferrer">{t.directions}</a>}
                </div>
                <details>
                  <summary className="cursor-pointer font-semibold">{t.sources}</summary>
                  <ul className="mt-2 space-y-1">
                    <li><a className="underline" href={facility.identitySource}>{t.registry}</a></li>
                    <li><a className="underline" href={facility.serviceSource}>{t.service}</a></li>
                  </ul>
                  <p>{t.checked} · <time dateTime={facility.sourcesCheckedOn}>{new Date(facility.sourcesCheckedOn).toLocaleDateString(language, {timeZone: 'UTC'})}</time></p>
                </details>
              </article>
            ))}
          </>
        )}
        {screen === 'prevention' && (
          <section className="space-y-4 rounded-xl border bg-white p-5">
            <p>{t.prevention}</p>
            <fieldset className="space-y-2">
              <legend className="font-bold">{t.quiz}</legend>
              <div className="flex flex-wrap gap-2">
                <button className={button} aria-pressed={quizAnswer === 'retry'} onClick={() => setQuizAnswer('retry')}>{t.wait}</button>
                <button className={button} aria-pressed={quizAnswer === 'correct'} onClick={() => setQuizAnswer('correct')}>{t.seek}</button>
              </div>
              {quizAnswer && <p role="status">{t[quizAnswer]}</p>}
            </fieldset>
          </section>
        )}
        <div className="no-print"><VoiceNavigation language={language} online={online} onOpen={openScreen} /></div>
        <footer className="flex flex-wrap gap-4 border-t pt-4 text-sm">
          <a className="underline" href="tel:16263">{t.hotline} · 16263</a>
          <a className="underline" href="https://www.who.int/news-room/fact-sheets/detail/rabies/">{t.guidance}</a>
        </footer>
      </main>
    </>
  );
}
