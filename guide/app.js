import {hostWhatsApp} from '../guest-messages.js?v=20261218';
import {tourCard, tourIntro} from './tours.js?v=guest-message-format';
import {reviewLink} from './review.js';
import * as roomGuide from './room.js?v=arrival-easy-v3';
import {languages,copy,sections,restaurants,places,tours,stay,checkout,arrival,locations,healthServices,nearbyShops} from './content.js?v=laundry-layout-v4';
import {renderTransport} from './transport.js?v=guest-message-format';

const atmTitle = ['Cajeros automáticos (ATM)','Cash machines (ATM)','Distributeurs automatiques (ATM)','Geldautomaten (ATM)'];
const atmIntro = ['Descubre los cajeros automáticos (ATMs) ubicados en diferentes puntos de Jarabacoa y conoce su ubicación a través de Google Maps.','Discover ATMs around Jarabacoa and find their locations on Google Maps.','Découvrez les distributeurs automatiques de Jarabacoa et retrouvez leur emplacement sur Google Maps.','Entdecke Geldautomaten in Jarabacoa und finde ihre Standorte auf Google Maps.'];
sections.splice(sections.findIndex(([id]) => id === 'health') + 1, 0, ['atm', atmTitle, atmIntro]);

const placePhotos = {
  "Salto de Jimenoa I": [
    "place-photos/jimenoa-1.webp",
    "https://visitdominicanrepublic.com/things-to-do/hike-salto-de-jimenoa-uno-waterfall/"
  ],
  "Salto de Jimenoa II": [
    "place-photos/jimenoa-2.webp",
    "https://traphil.com/2020/07/03/salto-jimenoa-dos-en-jarabacoa/"
  ],
  "La Confluencia": [
    "place-photos/confluencia.webp",
    "https://www.tripadvisor.nl/Attraction_Review-g675009-d4978569-Reviews-La_Confluencia-Jarabacoa_La_Vega_Province_Dominican_Republic.html"
  ],
  "Balneario La Cortina": [
    "place-photos/cortina-cascada.webp?v=2"
  ],
  "Calle de las Sombrillas": [
    "place-photos/sombrillas.webp",
    "https://x.com/TurismoRD/status/1667912044174098433"
  ],
  "Parque Duarte": [
    "place-photos/duarte.webp",
    "https://www.conectate.com.do/articulo/la-vega/"
  ],
  "Letrero Municipal de Jarabacoa": [
    "place-photos/letrero.webp",
    "https://travelsbymike.com/travel-blog/f/jarabacoa-dominican-republic"
  ],
  "Salto de Aguas Blancas · Constanza": [
    "place-photos/aguas-blancas.webp",
    "https://www.explore-share.com/trip/salto-de-aguas-blancas-half-day-hike-in-the-valle-nuevo-national-park-near-constanza/"
  ],
  "Salto de Baiguate": [
    "salto-baiguate.webp"
  ]
};

const promoPage = ['promo',
  ['Volver tiene premio', 'A little thank-you for coming back', 'Votre fidélité récompensée', 'Wiederkommen lohnt sich'],
  ['En tu tercera visita, disfruta de una noche gratis para dos personas en el dormitorio que elijas.',
   'On your third visit, enjoy a free night for two in the room of your choice.',
   'Lors de votre troisième visite, profitez d’une nuit offerte pour deux dans la chambre de votre choix.',
   'Bei deinem dritten Besuch schenken wir dir eine Nacht für zwei Personen im Zimmer deiner Wahl.']
];
const params = new URLSearchParams(location.search);
const promo = params.get('section') === 'promo';
const rooms = params.get('section') === 'stay' && location.hash === '#habitaciones';
const arrivalAnchors = ['#check-in','#ubicacion','#parqueo','#como-llegar-a-mi-dormitorio','#check-out'];
const arrivalGuide = params.get('section') === 'stay' && arrivalAnchors.includes(location.hash);
const qrSection = params.get('section');
const qrAliases = new Map([['private-rooms','stay'], ['rafting','tours'], ['pico-duarte','tours'], ['renta','transport'], ['servicio-de-lavanderia','stay']]);
const qrDestination = qrAliases.get(qrSection) || (['tours', 'transport'].includes(qrSection) ? qrSection : '');
const qrAnchors = {tours: ['#rafting', '#pico-duarte'], transport: ['#renta']};
const qrAnchor = qrAliases.has(qrSection) ? '#' + qrSection :
  (qrAnchors[qrDestination]?.includes(location.hash) ? location.hash : '');
const qrLinkSection = qrAnchor ? qrAnchor.slice(1) : qrDestination;
const language = params.get('lang');
const index = languages.indexOf(language);
if (index >= 0) showGuide();
else if (promo) {
  document.querySelector('.entry-name').textContent = '★ Nature Paradise';
  for (const a of document.querySelectorAll('.languages a')) a.href += '&section=promo';
} else if (rooms) {
  for (const a of document.querySelectorAll('.languages a')) a.href += '&section=private-rooms';
} else if (arrivalGuide) {
  for (const a of document.querySelectorAll('.languages a')) a.href += '&section=stay'+location.hash;
} else if (qrDestination) {
  for (const a of document.querySelectorAll('.languages a')) a.href += '&section=' + qrLinkSection;
}

function showGuide() {
  const get = id => document.getElementById(id);
  const t = values => values[index];
  const section = promo ? promoPage : sections.find(([id]) => id === (qrDestination || params.get('section')) && id !== 'market');
  const route = id => id === 'market'
    ? './mini-market/?lang=' + language
    : './guia.html?lang=' + language + (id ? '&section=' + id : '');

  function node(tag, text, className) {
    const result = document.createElement(tag);
    if (text) result.textContent = text;
    if (className) result.className = className;
    return result;
  }

  function link(text, href, className) {
    const result = node('a', text, className);
    result.href = href;
    return result;
  }

  function row(title, paragraphs, minutes, action) {
    const article = node('article', '', 'item');
    article.append(node('h3', title));
    for (const paragraph of paragraphs) article.append(node('p', paragraph));
    if (minutes) article.append(node('p', minutes + ' ' + t(copy.drive), 'time'));
    if (action) article.append(action);
    return article;
  }

  function placeCard([name,minutes,...description]) {
    const locationUrl = locations[name];
    const searchOnly = ['Balneario La Cortina', 'El Jacuzzi Natural', 'Letrero Municipal de Jarabacoa'].includes(name);
    const mapLabel = searchOnly
      ? t(['Buscar en Google Maps', 'Search Google Maps', 'Rechercher sur Google Maps', 'Auf Google Maps suchen'])
      : t(copy.map);
    const card = row(name, [t(description)], minutes,
      locationUrl ? link(mapLabel, locationUrl, 'button') : null);
    const photo = placePhotos[name];
    if (photo) {
      const [file, source] = photo;
      const figure = node('figure', '', 'place-photo');
      const image = node('img');
      image.src = './guide/' + file;
      image.alt = name;
      image.loading = 'lazy';
      if (name === 'Balneario La Cortina') image.style.aspectRatio = 'auto';
      figure.append(image);
      if (source) {
        const caption = node('figcaption');
        caption.append(link(t(['Fuente de la foto', 'Photo source', 'Source de la photo', 'Bildquelle']), source));
        figure.append(caption);
      }
      card.classList.add('place-with-photo');
      card.firstElementChild.after(figure);
    }
    return card;
  }

  const content = get('content');
  document.documentElement.lang = language;
  document.title = (section ? t(section[1]) + ' | ' : '') + t(copy.title) + ' | Jarabacoa';
  get('home-link').href = route();
  if (promo) get('language-link').href = './guia.html?section=promo';
  else if (rooms) get('language-link').href = './guia.html?section=stay#habitaciones';
  else if (arrivalGuide) get('language-link').href = './guia.html?section=stay'+location.hash;
  else if (qrDestination) get('language-link').href = './guia.html?section=' + qrLinkSection;
  get('language-link').textContent = t(copy.language);
  get('section-label').textContent = t(copy.sections);
  for (const [id,title] of [[null,copy.home],...sections]) {
    const item = link(t(title), route(id));
    if ((section?.[0] ?? null) === id) item.setAttribute('aria-current','page');
    get('section-links').append(item);
  }
  document.addEventListener('click', event => {
    const navigation = get('navigation');
    if (!navigation.contains(event.target)) navigation.open = false;
  });
  if (!section) {
    const hero = node('div', '', 'hero');
    const heading = node('div', '', 'frame');
    heading.append(node('h1', t(copy.welcome)),node('p', t(copy.intro)));
    hero.append(heading);
    const list = node('section', '', 'frame list');
    list.id = 'sections';
    list.append(node('h2', t(copy.title)));
    const cards = node('div', '', 'cards');
    for (const [id,title,description,photo,coverDescription = description] of sections) {
      const card = link('', route(id), 'card');
      if (photo || id === 'atm') {
        const image = node('img');
        image.src = id === 'atm' ? 'https://grupopopular.com/Noticias/Documents/2021/agosto/np-cajero/3-GP.jpg' : './guide/' + photo + '.webp';
        image.alt = '';
        image.loading = 'lazy';
        if (id === 'atm') {
          image.alt = 'ATM';
          image.addEventListener('error', () => {
            image.src = 'https://eldinero.com.do/wp-content/uploads/cajeros-automaticos.jpg';
          }, {once:true});
        }
        if (id === 'places') image.alt = 'Salto de Baiguate, Jarabacoa';
        if (id === 'restaurants') image.style.objectPosition = 'center 28%';
        if (id === 'transport') image.className = 'transport-cover';
        if (id === 'market') image.className = 'market-display';
        card.append(image);
      }
      const body = node('div', '', 'card-body');
      const descriptionText = id === 'tours'
        ? new Intl.ListFormat(language).format(tours.map(([titles]) => t(titles))) + '. ' + t(coverDescription)
        : t(coverDescription);
      body.append(node('h3', t(title)),node('p', descriptionText),
        node('span', t(id === 'market' ? copy.open : copy.details) + ' →', 'more'));
      card.append(body);
      cards.append(card);
    }
    list.append(cards);
    const comfort = node('details', '', 'frame guest-comfort');
    const comfortSummary = node('summary', '', 'guest-comfort-summary');
    const comfortIcon = node('span', '♡', 'guest-comfort-icon');
    comfortIcon.setAttribute('aria-hidden', 'true');
    const comfortHeading = node('span', '', 'guest-comfort-heading');
    comfortHeading.append(
      node('strong', t(['Queremos que te sientas como en casa','We want you to feel at home','Nous voulons que vous vous sentiez comme chez vous','Wir möchten, dass du dich wie zu Hause fühlst'])),
      node('span', t(['Conoce cómo podemos ayudarte','Find out how we can help','Découvrez comment nous pouvons vous aider','Erfahre, wie wir dir helfen können'])));
    comfortSummary.append(comfortIcon, comfortHeading);
    const comfortBody = node('div', '', 'guest-comfort-body');
    comfortBody.append(node('p', t([
      'Tu comodidad es importante para nosotros. Sabemos que cada huésped tiene necesidades y preferencias diferentes.',
      'Your comfort matters to us. We know every guest has different needs and preferences.',
      'Votre confort est important pour nous. Nous savons que chaque hôte a des besoins et des préférences différents.',
      'Dein Wohlbefinden ist uns wichtig. Wir wissen, dass jeder Gast unterschiedliche Bedürfnisse und Vorlieben hat.'
    ])), node('p', t([
      'Ten plena confianza en comunicarte con nosotros si necesitas:',
      'Please feel free to get in touch if you need:',
      'N’hésitez pas à nous contacter si vous avez besoin :',
      'Wende dich gerne vertrauensvoll an uns, wenn du Folgendes brauchst:'
    ])));
    const comfortNeeds = node('ul');
    for (const labels of [
      ['Algún ajuste para descansar mejor.','An adjustment to help you rest better.','Un aménagement pour mieux vous reposer.','Eine Anpassung, damit du besser schlafen kannst.'],
      ['Toallas u otros artículos adicionales.','Extra towels or other items.','Des serviettes ou d’autres articles supplémentaires.','Zusätzliche Handtücher oder andere Dinge.'],
      ['Consultar un posible cambio de habitación.','To ask about a possible room change.','Vous renseigner sur un éventuel changement de chambre.','Informationen zu einem möglichen Zimmerwechsel.'],
      ['Cualquier otra ayuda durante tu estancia.','Any other help during your stay.','Toute autre aide pendant votre séjour.','Sonstige Unterstützung während deines Aufenthalts.']
    ]) comfortNeeds.append(node('li', t(labels)));
    comfortBody.append(comfortNeeds, node('p', t([
      'No pienses que nos molestas. Estamos encantados de buscar alternativas según nuestras posibilidades y disponibilidad.',
      'Please don’t worry about bothering us. We’re happy to explore alternatives whenever possible and subject to availability.',
      'Ne craignez pas de nous déranger. Nous serons ravis de chercher des solutions selon nos possibilités et les disponibilités.',
      'Mach dir keine Sorgen, dass du uns störst. Wir suchen gerne nach Alternativen, je nach unseren Möglichkeiten und der Verfügbarkeit.'
    ])), node('p', t([
      'Permítenos ayudarte desde el primer día. Queremos que disfrutes cada momento de tu estancia.',
      'Let us help you from day one. We want you to enjoy every moment of your stay.',
      'Permettez-nous de vous aider dès le premier jour. Nous voulons que vous profitiez de chaque moment de votre séjour.',
      'Lass uns dir vom ersten Tag an helfen. Wir möchten, dass du jeden Moment deines Aufenthalts genießt.'
    ]), 'guest-comfort-emphasis'));
    const comfortContact = link(t(['Habla con nosotros por WhatsApp','Chat with us on WhatsApp','Contactez-nous sur WhatsApp','Schreib uns auf WhatsApp']), hostWhatsApp({
      language, paragraphs: ['Estoy hospedado en Nature Paradise Jarabacoa y me gustaría consultar algo relacionado con mi estancia.']
    }), 'button guest-comfort-contact');
    const comfortWaIcon = node('img');
    comfortWaIcon.src = './guide/whatsapp.svg';
    comfortWaIcon.alt = '';
    comfortContact.prepend(comfortWaIcon);
    comfortContact.target = '_blank';
    comfortContact.rel = 'noopener noreferrer';
    comfortBody.append(comfortContact);
    comfort.append(comfortSummary, comfortBody);
    content.append(hero,comfort,list);
  } else {
    const [id,title,description] = section;
    const heading = node('div', '', 'frame subhead');
    heading.append(link('← ' + t(copy.home), route()),node('h1', t(title)));
    if (id !== 'atm' && id !== 'stay' && id !== 'shops' && id !== 'restaurants' && id !== 'places' && id !== 'tours' && id !== 'transport') heading.append(node('p', t(description)));
    const list = node('div', '', 'frame item-list');
    switch (id) {
      case 'promo': {
        heading.className = 'frame reward-top';
        list.className = 'frame reward-body';
        const cover = node('div', '', 'reward-cover');
        const badge = node('span', '★  Nature Paradise  ★', 'reward-label');
        cover.append(badge, heading.querySelector('h1'), heading.querySelector('p'));
        const copyBlock=node('div');
        copyBlock.append(...cover.children);
        const preview=node('button','','passport-preview');
        preview.type='button';
        const back=node('img');
        back.src='./guide/passport-reverso.svg';
        back.alt=t(['Reverso de la tarjeta Nature Paradise','Back of the Nature Paradise card','Verso de la carte Nature Paradise','Rückseite der Nature Paradise Karte']);
        const zoom=t(['Ampliar tarjeta','Enlarge card','Agrandir la carte','Karte vergrößern']);
        preview.append(back,node('span',zoom+' ↗'));
        const dialog=node('dialog','','passport-large');
        dialog.setAttribute('aria-label',back.alt);
        const close=node('button',t(['Cerrar','Close','Fermer','Schließen'])+' ×');
        dialog.append(back.cloneNode(),close);
        close.onclick=()=>dialog.close();
        dialog.onclick=e=>{if(e.target===dialog)dialog.close()};
        preview.onclick=()=>dialog.showModal();
        cover.append(copyBlock,preview,dialog);
        heading.append(cover);
        const intro = node('div', '', 'reward-intro');
        intro.append(node('h2',t(['Cómo ganar tu noche gratis','How to earn your free night','Comment obtenir votre nuit offerte','So bekommst du deine Gratisnacht'])),
          node('p',t(['Completa estos cinco pasos. Necesitas dos estancias de al menos dos noches pagadas cada una.',
          'Follow these five steps. You’ll need two stays of at least two paid nights each.',
          'Suivez ces cinq étapes. Il vous faut deux séjours d’au moins deux nuits payantes chacun.',
          'Folge diesen fünf Schritten. Du brauchst zwei Aufenthalte mit jeweils mindestens zwei bezahlten Nächten.'])));
        const steps = node('ol','','reward-steps');
        list.append(intro, steps);
        const twice = ['Cada visita','Each stay','À chaque séjour','Bei jedem Aufenthalt'];
        function step(title, detail, when) {
          const card = node('li');
          const num = node('span', String(steps.children.length+1),'reward-num');
          num.setAttribute('aria-hidden','true');
          card.append(num,node('span',t(when),'reward-when'),node('h3',t(title)),node('p',t(detail)));
          steps.append(card);
          return card;
        }
        step(['Guarda la tarjeta con tu nombre','Keep your personalized welcome card','Gardez la carte à votre nom','Bewahre die Karte mit deinem Namen auf'],[
          'En cada estancia recibirás una tarjeta de bienvenida de Nature Paradise Jarabacoa con tu nombre, la fecha y la firma del anfitrión. Conserva ambas tarjetas originales.',
          'You’ll receive one Nature Paradise Jarabacoa welcome card per stay. Keep both originals with your name, the date and your host’s signature.',
          'À chaque séjour, vous recevrez une carte de bienvenue Nature Paradise Jarabacoa. Gardez les deux originaux portant votre nom, la date et la signature de votre hôte.',
          'Pro Aufenthalt erhältst du eine Willkommenskarte von Nature Paradise Jarabacoa. Bewahre beide Originale mit deinem Namen, dem Datum und der Unterschrift deines Gastgebers auf.'],twice);
        const once = ['Una sola vez','Just once','Une seule fois','Nur einmal'];
        step(['Déjanos una reseña en Airbnb','Review your stay on Airbnb','Laissez un avis sur Airbnb','Bewerte uns auf Airbnb'],[
          'Después de la salida, abre tu reserva en Airbnb y publica una reseña. Guarda una captura de pantalla con la fecha visible.',
          'After checkout, open your Airbnb booking and post one review. Save a screenshot showing the date.',
          'Après votre départ, ouvrez votre réservation Airbnb et publiez un avis. Gardez une capture d’écran avec la date visible.',
          'Öffne nach der Abreise deine Airbnb-Buchung und schreibe eine Bewertung. Speichere einen Screenshot mit sichtbarem Datum.'],once);
        const maps = reviewLink(language);
        maps.textContent = 'Nature Paradise Jarabacoa';
        maps.className = 'reward-social';
        step(['Déjanos una reseña en Google','Leave a Google review','Laissez un avis sur Google','Bewerte uns auf Google'],[
          'Solo necesitas hacerlo una vez. Guarda una captura de pantalla de la reseña con la fecha visible.',
          'You only need to do this once. Save a screenshot of your review with the date visible.',
          'Un seul avis suffit. Gardez une capture d’écran de votre avis avec la date visible.',
          'Eine Bewertung genügt. Speichere einen Screenshot deiner Bewertung mit sichtbarem Datum.'],once).append(maps);
        const insta = link('@natureparadisejarabacoa','https://www.instagram.com/natureparadisejarabacoa/','reward-social');
        insta.target='_blank';
        insta.rel='noopener';
        step(['Síguenos y etiquétanos en Instagram','Follow and tag us on Instagram','Suivez-nous et identifiez-nous sur Instagram','Folge uns und markiere uns auf Instagram'],[
          'Síguenos y publica una historia nueva en cada estancia. Etiquétanos y guarda una captura de cada historia con la fecha y la etiqueta visibles. Guarda también una captura que muestre que nos sigues.',
          'Follow us and post a new Story each time you stay. Tag us and save a screenshot of each Story showing the tag and date. Also save a screenshot showing you follow us.',
          'Suivez-nous et publiez une nouvelle story à chaque séjour. Identifiez-nous et gardez une capture de chaque story avec la mention et la date visibles. Gardez aussi une capture montrant que vous nous suivez.',
          'Folge uns und poste bei jedem Aufenthalt eine neue Story. Markiere uns und speichere von jeder Story einen Screenshot mit Datum und Markierung. Halte auch per Screenshot fest, dass du uns folgst.'],twice).append(insta);
        const claim = step(['Prepara tu próxima visita','Plan your next visit','Préparez votre prochaine visite','Plane deinen nächsten Besuch'],[
          'Tómate tu tiempo para elegir cuándo volver. Cuando tengas tus fechas, reúne las fotos y capturas de la lista, elige tu dormitorio y selecciona la llegada y la salida. Pulsa «Solicitar por WhatsApp» y adjunta las imágenes en el chat. Te confirmaremos la disponibilidad por ese medio.',
          'Take your time choosing when to return. When you’re ready, gather the photos and screenshots below, choose your room and select your arrival and departure dates. Tap “Request via WhatsApp” and attach the images in the chat. We’ll confirm availability there.',
          'Prenez le temps de choisir quand revenir. Rassemblez les photos et captures ci-dessous, puis choisissez votre chambre et vos dates d’arrivée et de départ. Appuyez sur « Demander sur WhatsApp » et joignez les images à votre message. Nous vous confirmerons la disponibilité dans la conversation.',
          'Wähle in Ruhe, wann du wiederkommen möchtest. Stelle die unten aufgeführten Fotos und Screenshots zusammen und wähle dein Zimmer sowie An- und Abreisedatum. Tippe auf „Per WhatsApp anfragen“ und füge die Bilder im Chat hinzu. Dort bestätigen wir dir die Verfügbarkeit.'],
          ['Después de la segunda estancia','After your second stay','Après votre deuxième séjour','Nach dem zweiten Aufenthalt']);
        const originals=node('p','','reward-originals');
        originals.append(node('strong',t(['Para el check-in','At check-in','À votre arrivée','Beim Check-in'])),node('br'),t([
          'Trae las dos tarjetas de bienvenida originales, ambas con fecha y firma. Entrégalas al hacer el check-in de tu noche gratis.',
          'Bring both original welcome cards, each dated and signed. Hand them in when you check in for your free night.',
          'Apportez les deux cartes de bienvenue originales, datées et signées. Remettez-les lors de votre enregistrement pour la nuit offerte.',
          'Bring beide Willkommenskarten im Original mit Datum und Unterschrift mit. Gib sie beim Check-in für deine Gratisnacht ab.']));
        const proofTitle=node('h4',t(['Envía por WhatsApp','Send via WhatsApp','À envoyer par WhatsApp','Per WhatsApp senden']));
        const proofs=node('ul','','reward-proofs');
        for (const line of [
          ['2 fotos de las tarjetas de bienvenida (una de cada tarjeta, con fecha y firma visibles)','2 photos of your welcome cards (one per card, showing the date and signature)','2 photos des cartes de bienvenue (une par carte, avec la date et la signature visibles)','2 Fotos der Willkommenskarten (eines pro Karte mit sichtbarem Datum und sichtbarer Unterschrift)'],
          ['1 reseña de Airbnb (captura de pantalla)','1 Airbnb review (screenshot)','1 avis Airbnb (capture d’écran)','1 Airbnb-Bewertung (Screenshot)'],
          ['1 reseña de Google (captura de pantalla)','1 Google review (screenshot)','1 avis Google (capture d’écran)','1 Google-Bewertung (Screenshot)'],
          ['2 historias de Instagram con fecha y nuestra etiqueta (captura de pantalla de cada una)','2 Instagram Stories showing the date and our tag (one screenshot each)','2 stories Instagram avec la date et notre mention (une capture d’écran par story)','2 Instagram-Storys mit Datum und unserer Markierung (je ein Screenshot)'],
          ['1 captura de pantalla que muestre que nos sigues en Instagram','1 screenshot showing you follow us on Instagram','1 capture d’écran montrant que vous nous suivez sur Instagram','1 Screenshot, der zeigt, dass du uns auf Instagram folgst']
        ]) proofs.append(node('li',t(line)));
        const form=node('form','','reward-choose');
        const select=node('select');
        select.required=true;
        select.id='reward-room';
        const label=node('label',t(['Dormitorio de tu elección','Your room of choice','Votre chambre préférée','Dein Wunschzimmer']));
        label.htmlFor=select.id;
        for (const name of ['', 'Sunset','Breeze','Fresca','Japonesa','Twins']) {
          const option=node('option',name||t(['Elige un dormitorio','Choose a room','Choisir une chambre','Zimmer auswählen']));
          option.value=name;
          select.append(option);
        }
        const gallery = link(t(['Ver fotografías de los dormitorios disponibles','View photos of available rooms','Voir les photos des chambres disponibles','Fotos der verfügbaren Zimmer ansehen'])+' →',route('stay')+'&from=promo#habitaciones','reward-rooms');
        form.id='canje';
        const dateField=(id,labels)=>{
          const field=node('label',t(labels),'reward-date');
          const input=node('input');
          input.id=id;
          input.type='date';
          input.required=true;
          field.append(input);
          return {field,input};
        };
        const arrival=dateField('reward-in',['Llegada · noche gratis','Arrival · free night','Arrivée · nuit offerte','Anreise · Gratisnacht']);
        const departure=dateField('reward-out',['Salida','Departure','Départ','Abreise']);
        const start=arrival.input, end=departure.input;
        const today=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Santo_Domingo',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
        const hint=node('small',t(['Llegada de domingo a viernes, excepto julio, agosto y diciembre. Sujeto a confirmación.','Arrive Sunday to Friday, excluding July, August and December. Subject to confirmation.','Arrivée du dimanche au vendredi, sauf en juillet, août et décembre. Sous réserve de confirmation.','Anreise Sonntag bis Freitag, außer im Juli, August und Dezember. Vorbehaltlich Bestätigung.']));
        const error=node('div','','reward-error');
        error.setAttribute('role','alert');
        const wa=node('button',t(['Solicitar por WhatsApp','Request via WhatsApp','Demander sur WhatsApp','Per WhatsApp anfragen']),'reward-wa');
        wa.type='submit';
        const icon=node('img');
        icon.alt='';icon.src='./guide/whatsapp.svg';wa.prepend(icon);
        const day=86400000;
        start.min=today();
        let autoEnd='';
        function checkDates(){
          start.min=today();
          const d=start.valueAsDate;
          let message='';
          if(d){
            end.min=new Date(+d+day).toISOString().slice(0,10);
            if((!end.value && document.activeElement!==end)||end.value===autoEnd && autoEnd){end.value=end.min;autoEnd=end.min;}
            if(start.value<start.min||d.getUTCDay()===6||[6,7,11].includes(d.getUTCMonth())){
              message=t(['Elige una llegada de domingo a viernes, desde hoy, fuera de julio, agosto y diciembre.','Choose an arrival from today onward, Sunday to Friday, outside July, August and December.','Choisissez une arrivée à partir d’aujourd’hui, du dimanche au vendredi, hors juillet, août et décembre.','Wähle einen Anreisetag ab heute von Sonntag bis Freitag, außer im Juli, August und Dezember.']);
            }else if(end.value && end.value<=start.value){
              message=t(['La salida debe ser posterior a la llegada.','Departure must be after arrival.','Le départ doit être après l’arrivée.','Die Abreise muss nach der Anreise liegen.']);
            }
          }else end.removeAttribute('min');
          error.textContent=message;
          start.setCustomValidity(message && (!end.value || end.value>start.value) ? message : '');
        }
        start.addEventListener('change',checkDates);
        end.addEventListener('change',()=>{autoEnd='';checkDates()});
        form.onsubmit=e=>{
          e.preventDefault();
          checkDates();
          if(!form.reportValidity())return;
          const fmt=new Intl.DateTimeFormat('es-DO',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'});
          window.open(hostWhatsApp({
            language,
            paragraphs: [
              'Me gustaría solicitar mi noche gratis para dos personas del programa de fidelidad.',
              '*Dormitorio solicitado:* '+select.value,
              '*Fechas de la estancia:*\nLlegada: '+fmt.format(start.valueAsDate)+'\nSalida: '+fmt.format(end.valueAsDate)
            ],
            question:'¿Podrían confirmarme la disponibilidad?'
          }),'_blank','noopener,noreferrer');
        };
        form.append(gallery,label,select,arrival.field,departure.field,hint,error,wa);
        claim.append(proofTitle,proofs,form,originals);
        const extra=node('aside','','reward-extra');
        extra.append(node('h2',t(['¿Te quedas un poco más?','Want to stay a little longer?','Envie de prolonger votre séjour ?','Noch etwas länger bleiben?'])),node('p',t([
          'Añade una o dos noches seguidas a tu noche gratis. Cada descuento se aplica a la tarifa de esa noche. Solicítalo al confirmar tu reserva.',
          'Add one or two consecutive nights after your free night. Each discount applies to that night’s rate. Ask when confirming your booking.',
          'Ajoutez une ou deux nuits consécutives après votre nuit offerte. Chaque remise s’applique au tarif de la nuit correspondante. Demandez-la à la confirmation.',
          'Verlängere deinen Aufenthalt direkt nach der Gratisnacht um eine oder zwei Nächte. Jeder Rabatt gilt für den jeweiligen Übernachtungspreis. Frag bei der Buchungsbestätigung danach.'])));
        const rates=node('div','','night-rates');
        for (const [title,rate] of [
          [['Noche de canje','Reward night','Nuit de récompense','Prämiennacht'],t(['Gratis','Free','Offerte','Gratis'])],
          [['1.ª noche adicional','1st extra night','1re nuit en plus','1. Zusatznacht'],'−15 %'],
          [['2.ª noche adicional','2nd extra night','2e nuit en plus','2. Zusatznacht'],'−10 %']
        ]) {
          const tile=node('div');
          tile.append(node('span',t(title)),node('strong',rate));
          rates.append(tile);
        }
        extra.append(rates,node('p',t([
          'Por ejemplo, si canjeas el jueves, ahorras un 15 % el viernes y un 10 % el sábado.',
          'For example, redeem on Thursday and save 15% on Friday and 10% on Saturday.',
          'Par exemple, si le jeudi est offert, économisez 15 % le vendredi et 10 % le samedi.',
          'Beispiel: Ist Donnerstag deine Gratisnacht, sparst du am Freitag 15 % und am Samstag 10 %.'])));
        const terms=node('section','','reward-terms');
        const bullets=node('ul');
        for(const line of [
          ['El premio incluye una noche de alojamiento para dos personas en un mismo dormitorio.','The reward includes one night for two guests sharing one room.','Le séjour offert comprend une nuit pour deux personnes dans une même chambre.','Die Prämie umfasst eine Übernachtung für zwei Personen in einem gemeinsamen Zimmer.'],
          ['Las tarjetas son personales e intransferibles.','Cards are personal and non-transferable.','Les cartes sont personnelles et non transférables.','Die Karten sind persönlich und nicht übertragbar.'],
          ['Cada tarjeta tiene una vigencia de 12 meses desde su emisión. Ambas deben estar vigentes al canjearlas.','Each card is valid for 12 months from issue. Both must be valid at redemption.','Chaque carte est valable 12 mois à compter de sa date d’émission. Les deux doivent être valides lors de l’échange.','Jede Karte gilt ab Ausstellung 12 Monate. Beide müssen bei der Einlösung gültig sein.'],
          ['La noche gratis se disfruta de domingo a viernes, según disponibilidad.','Free nights are available Sunday through Friday, subject to availability.','La nuit offerte est valable du dimanche au vendredi, selon les disponibilités.','Die Gratisnacht gilt von Sonntag bis Freitag, je nach Verfügbarkeit.'],
          ['No se puede canjear en temporada alta (julio, agosto y diciembre).','Redemption excludes peak season (July, August and December).','La haute saison est exclue (juillet, août et décembre).','Die Hochsaison ist ausgeschlossen (Juli, August und Dezember).'],
          ['Confirma la fecha y el dormitorio con nosotros antes de viajar.','Confirm your date and room with us before travelling.','Confirmez la date et la chambre avec nous avant de voyager.','Lass dir vor der Anreise Termin und Zimmer von uns bestätigen.']
        ])bullets.append(node('li',t(line)));
        terms.append(node('h2',t(['Requisitos y condiciones','Terms and conditions','Conditions de participation','Teilnahmebedingungen'])),bullets);
        list.append(extra,terms);
        break;
      }
      case 'stay': {
        const shortcuts = node('nav', '', 'stay-shortcuts');
        shortcuts.setAttribute('aria-label', t(title));
        const sectionIndex = node('details','','stay-section-index');
        sectionIndex.append(node('summary',t(['Más secciones de la guía','More guide sections','Autres sections du guide','Weitere Reiseführer-Abschnitte'])),shortcuts);
        heading.append(sectionIndex);
        function addStop(card, anchor, label) {
          card.id = anchor;
          card.classList.add('stay-stop');
          list.append(card);
          shortcuts.append(link(label || card.firstElementChild.textContent, '#' + anchor));
        }
        const orderedSteps = (steps, photos = []) => {
          const ol = node('ol','','arrival-steps');
          for (const [i,step] of steps.entries()) {
            const li = node('li',t(step));
            for (const photoInfo of photos.filter(p=>p.step===i+1)) {
              const image = node('img','','arrival-gate route-step-photo');
              image.src='./guide/'+photoInfo.file;
              image.alt=t(photoInfo.alt);
              image.loading='lazy';
              if(photoInfo.width) image.width=photoInfo.width;
              if(photoInfo.height) image.height=photoInfo.height;
              li.append(image);
            }
            ol.append(li);
          }
          return ol;
        };
        const quick = node('nav','','arrival-quick');
        quick.setAttribute('aria-label',t(['Accesos de llegada','Arrival shortcuts','Accès rapides à l’arrivée','Schnellzugriff zur Anreise']));
        for(const [symbol,label,anchor] of [
          ['📍',['Cómo llegar a Nature Paradise','How to get to Nature Paradise','Comment venir à Nature Paradise','Anfahrt zu Nature Paradise'],'#ubicacion'],
          ['🚗',['Dónde estacionarme','Where to park','Où stationner','Wo kann ich parken?'],'#parqueo'],
          ['🛏️',['Cómo llegar a mi dormitorio','How to get to my room','Comment rejoindre ma chambre','Wie komme ich zu meinem Zimmer?'],'#como-llegar-a-mi-dormitorio']
        ]) {
          const action=link('',anchor);
          const marker=node('span',symbol,'arrival-icon');
          marker.setAttribute('aria-hidden','true');
          const arrow=node('span','›','arrival-chevron');
          arrow.setAttribute('aria-hidden','true');
          action.append(marker,node('span',t(label)),arrow);
          quick.append(action);
        }
        function arrivalHelp() {
          const help=node('aside','','arrival-help');
          help.append(node('strong',t(['¿Necesitas ayuda?','Need help?','Besoin d’aide ?','Brauchst du Hilfe?'])),
            node('p',t(['Si no puedes abrir el portón o encontrar tu dormitorio, escríbenos por el chat de tu reserva en Airbnb o llámanos.','If you can’t open the gate or find your room, message us in your Airbnb reservation chat or call us.','Si tu ne parviens pas à ouvrir le portail ou à trouver ta chambre, écris-nous dans le chat de ta réservation Airbnb ou appelle-nous.','Wenn du das Tor nicht öffnen kannst oder dein Zimmer nicht findest, schreib uns im Chat deiner Airbnb-Buchung oder ruf uns an.'])),
            link('☎ '+t(['Llámanos','Call us','Appelle-nous','Ruf uns an'])+' · +1 849 750 3039','tel:+18497503039','arrival-call'));
          return help;
        }
        const checkIn = row(t(arrival.title), [], null,
          link(t(arrival.mapLabel), arrival.location, 'button'));
        const gate = node('img', '', 'arrival-gate');
        gate.src = './guide/nature-paradise-gate.webp';
        gate.alt = t(arrival.photoAlt);
        gate.width = 1050;
        gate.height = 654;
        const gateFigure = node('figure','','arrival-photo');
        gateFigure.append(gate,node('figcaption',t(arrival.photoCaption)));
        checkIn.firstElementChild.id='ubicacion';
        checkIn.firstElementChild.classList.add('stay-stop');
        checkIn.prepend(quick);
        checkIn.append(gateFigure,orderedSteps(arrival.steps),arrivalHelp());
        addStop(checkIn, 'check-in', 'Check-in');
        const parking = row(t(arrival.parkingTitle), []);
        const photo = node('img', '', 'arrival-gate');
        photo.src = './guide/parqueos.webp';
        photo.alt = t(arrival.parkingAlt);
        photo.width = 1100;
        photo.height = 825;
        parking.append(photo,orderedSteps([
          ['Estaciona en el espacio 1 si está libre. Si está ocupado, elige cualquier otro espacio libre.','Use space 1 if free. If taken, choose any other free space.','Utilise la place 1 si elle est libre. Sinon, choisis une autre place libre.','Parke auf Platz 1, wenn er frei ist. Sonst wähle einen anderen freien Platz.'],
          ['Deja siempre el centro despejado para la circulación de vehículos.','Always keep the center clear for vehicles.','Laisse toujours le passage central dégagé pour les véhicules.','Halte die Mitte immer für Fahrzeuge frei.'],
          ['Si llegas en motocicleta, estaciónala en la marquesina techada.','If arriving by motorcycle, park in the covered carport.','Si tu arrives à moto, gare-la sous l’abri couvert.','Parke dein Motorrad im überdachten Carport.']
        ]),link('🛏️ '+t(roomGuide.directions.title),'#como-llegar-a-mi-dormitorio','arrival-next'));
        addStop(parking, 'parqueo');

        const directions = roomGuide.directions;
        const directionsCard = row(t(directions.title), [t(directions.intro)]);
        directionsCard.classList.add('room-directions');
        function routeGroup(label, entries, sharedSteps = [], sign = null) {
          const group = node('section','','direction-group');
          group.append(node('h4', t(label)));
          for (const entry of entries) {
            const details = node('details','','direction-detail');
            const summary = node('summary');
            const icon = node('span','🛏️','arrival-icon');
            icon.setAttribute('aria-hidden','true');
            const [name,letter] = entry.name.split(' · ');
            const nameLabel=node('span',name,'direction-name');
            const floor = name==='Breeze'
              ? t(['Primer piso','Ground floor','Rez-de-chaussée','Erdgeschoss'])
              : t(['Segundo piso','Upper floor','Étage supérieur','Obergeschoss']);
            summary.append(icon,nameLabel,node('span',letter?t(['Letra ','Letter ','Lettre ','Buchstabe '])+letter:floor,'direction-badge'));
            const body = node('div','','direction-body');
            body.append(orderedSteps([...sharedSteps,...entry.steps],entry.photos || []));
            body.append(link(t(directions.more),'#cocina-y-comedor','direction-more'));
            details.append(summary,body);
            group.append(details);
          }
          if (sign) {
            const signDetails=node('details','','direction-sign');
            const summary=node('summary');
            const image=node('img');
            image.src='./guide/'+sign.file;
            image.alt='';
            image.width=sign.width;
            image.height=sign.height;
            image.loading='lazy';
            const thumb=node('span','','sign-thumbnail'+(sign===directions.privateSign?' sign-private':''));
            thumb.append(image);
            summary.append(thumb,node('span',t(['Busca este letrero · Toca para ampliar','Look for this sign · Tap to enlarge','Repère ce panneau · Appuie pour agrandir','Achte auf dieses Schild · Zum Vergrößern antippen'])));
            const figure=node('figure','','arrival-photo');
            const full=image.cloneNode();
            full.alt=t(sign.alt);
            const crop=node('div','','sign-full'+(sign===directions.privateSign?' sign-private':''));
            crop.append(full);
            figure.append(crop,node('figcaption',t(sign.caption)));
            signDetails.append(summary,figure);
            group.append(signDetails);
          }
          return group;
        }
        directionsCard.append(routeGroup(directions.sharedTitle,directions.shared,directions.sharedSteps,directions.sharedSign));
        const privateDirections = routeGroup(directions.privateTitle,directions.private,[],directions.privateSign);
        privateDirections.append(node('p',t(directions.pending),'direction-pending'));
        directionsCard.append(privateDirections);
        directionsCard.append(arrivalHelp());
        addStop(directionsCard,'como-llegar-a-mi-dormitorio',t(directions.title));

        const stayNote = node('aside',t(arrival.during),'arrival-stay-note');
        directionsCard.append(stayNote);
        const departure = row(t(checkout.title), []);
        departure.append(orderedSteps(checkout.steps));
        addStop(departure, 'check-out', 'Check-out');
        const room = row(t(roomGuide.title), []);
        for (const group of roomGuide.groups) {
          const section = node('section');
          section.append(node('h4', t(group.heading)));
          for (const [icon, label, detail] of group.items) {
            const marker = node('span', icon + ' ');
            marker.setAttribute('aria-hidden', 'true');
            const paragraph = node('p');
            paragraph.append(marker, node('strong', t(label)), node('br'), t(detail));
            section.append(paragraph);
          }
          room.append(section);
        }
        const options = node('aside', '', 'room-options');
        options.append(node('h4', t(roomGuide.privateBath.title)));
        for (const paragraph of roomGuide.privateBath.paragraphs) options.append(node('p', t(paragraph)));
        const bookingNote = node('p');
        bookingNote.append(node('strong', t(roomGuide.privateBath.note)));
        options.append(bookingNote);
        const galleryTitle = node('h4', t(['Nuestros dormitorios','Our rooms','Nos chambres','Unsere Zimmer']), 'room-gallery-title');
        galleryTitle.id = 'habitaciones';
        options.append(galleryTitle);
        const fromReward = params.get('from') === 'promo';
        const backToClaim = () => link('← '+t(['Volver y elegir dormitorio','Back to room selection','Retour au choix de la chambre','Zurück zur Zimmerwahl']),route('promo')+'#canje','room-return');
        if (fromReward) options.append(backToClaim());

        const sharedTitle = t(['Dormitorios con baño compartido','Rooms with a shared bathroom','Chambres avec salle de bain partagée','Zimmer mit Gemeinschaftsbad']);
        const privateTitle = t(['Dormitorios con más privacidad','Rooms with more privacy','Chambres avec plus d’intimité','Zimmer mit mehr Privatsphäre']);
        const sharedGroup = node('section','','room-gallery-group');
        const privateGroup = node('section','','room-gallery-group room-gallery-premium');
        sharedGroup.append(node('h5',sharedTitle));
        privateGroup.id = 'private-rooms';
        privateGroup.classList.add('stay-stop');
        privateGroup.append(node('h5',privateTitle));
        const amenities = node('ul','','room-amenities');
        for (const [symbol, label] of [
          ['🚪',['Entrada privada','Private entrance','Entrée privée','Privater Eingang']],
          ['🚿',['Baño privado','Private bathroom','Salle de bain privée','Privates Bad']],
          ['❄️',['Aire acondicionado','Air conditioning','Climatisation','Klimaanlage']],
          ['📺',['Televisión inteligente','Smart TV','Smart TV','Smart-TV']]
        ]) {
          const li = node('li');
          const marker = node('span',symbol);
          marker.setAttribute('aria-hidden','true');
          li.append(marker,node('span',t(label)));
          amenities.append(li);
        }
        privateGroup.append(amenities);
        const zoom = node('dialog','','room-photo-dialog');
        zoom.setAttribute('aria-label',t(['Fotografía ampliada','Enlarged photo','Photo agrandie','Vergrößertes Foto']));
        const zoomClose = node('button','×','room-photo-close');
        zoomClose.type='button';
        zoomClose.setAttribute('aria-label',t(['Cerrar fotografía','Close photo','Fermer la photo','Foto schließen']));
        const zoomImage = node('img');
        const zoomCaption = node('p');
        zoom.append(zoomClose,zoomImage,zoomCaption);
        zoomClose.addEventListener('click',()=>zoom.close());
        zoom.addEventListener('click',event=>{if(event.target===zoom) zoom.close();});
        zoom.addEventListener('close',()=>{zoomImage.removeAttribute('src');});
        for (const [file, name, sizes] of [
          ['shared','A · Twins / B · Japonesa / C · Fresca',[[1024,1536]]],
          ['sunset','Sunset',[[1448,1086],[1086,1448],[1448,1086]]],
          ['breeze','Breeze',[[1078,823],[1099,1638]]]
        ]) {
          const figure = node('figure','','room-photo');
          const caption = node('figcaption');
          caption.append(node('strong',name));
          if (file==='shared') caption.append(node('br'),t(roomGuide.sharedCaption));
          figure.append(caption);
          const photos = node('div','',file==='shared'?'room-shared-photo':'private-photos');
          sizes.forEach(([w,h],i)=>{
            const suffix = file==='shared'?'':[file==='sunset'?'-room-ac':'-room','-bath','-balcony-blue'][i];
            const label = file==='shared'?sharedTitle:i===2?t(['Vista desde el balcón','View from the balcony','Vue depuis le balcon','Blick vom Balkon']):i?t(['Baño privado','Private bathroom','Salle de bain privée','Privates Bad']):t(['Dormitorio','Bedroom','Chambre','Zimmer']);
            const image = node('img');
            image.src='./guide/'+file+suffix+'.webp';
            image.alt=name+' · '+label;
            image.width=w;
            image.height=h;
            image.loading='lazy';
            const full=link('',image.src,suffix==='-balcony-blue'?'balcony-preview':'');
            full.setAttribute('aria-label',t(['Ampliar foto','Enlarge photo','Agrandir la photo','Foto vergrößern'])+' · '+image.alt);
            full.append(image);
            if(suffix==='-balcony-blue') full.append(node('span',label));
            full.addEventListener('click',event=>{
              if(typeof zoom.showModal!=='function'||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
              event.preventDefault();
              zoomImage.src=image.src;
              zoomImage.alt=image.alt;
              zoomCaption.textContent=image.alt;
              zoom.showModal();
            });
            photos.append(full);
          });
          figure.append(photos);
          (file==='shared'?sharedGroup:privateGroup).append(figure);
        }
        const future = node('figure','','room-photo room-future');
        const futureCaption = node('figcaption');
        futureCaption.append(node('strong','Señorita'),node('span',t(['Próximamente','Coming soon','Bientôt disponible','Demnächst verfügbar']),'room-future-badge'));
        const futureArt = node('div','','room-future-art');
        const futureIcon = node('span','🛏️','room-future-icon');
        futureIcon.setAttribute('aria-hidden','true');
        futureArt.append(futureIcon,node('strong',t(['Dormitorio en preparación','Room in preparation','Chambre en préparation','Zimmer in Vorbereitung'])),node('span',t(['Fotografías reales próximamente','Actual photos coming soon','Photos réelles à venir','Echte Fotos folgen'])));
        future.append(futureCaption,futureArt);
        privateGroup.append(future);
        if (qrSection === 'private-rooms') options.append(privateGroup,sharedGroup,zoom);
        else options.append(sharedGroup,privateGroup,zoom);
        if (fromReward) options.append(backToClaim());
        else {
          const request = node('section','','room-change');
          request.id='cambio-dormitorio';
          request.append(node('h5',t(['¿Te gustaría cambiar de dormitorio?','Would you like to change rooms?','Vous souhaitez changer de chambre ?','Möchtest du das Zimmer wechseln?'])));
          const steps=node('ol','','room-change-steps');
          for(const step of [
            ['Selecciona tu dormitorio actual.','Select your current room.','Sélectionnez votre chambre actuelle.','Wähle dein aktuelles Zimmer.'],
            ['Selecciona el dormitorio que prefieres.','Select your preferred room.','Sélectionnez la chambre souhaitée.','Wähle dein Wunschzimmer.'],
            ['Selecciona las fechas.','Select your dates.','Sélectionnez les dates.','Wähle die gewünschten Daten.'],
            ['Consulta la disponibilidad y el costo del cambio por WhatsApp.','Ask about availability and the cost of changing rooms via WhatsApp.','Demandez la disponibilité et le coût du changement sur WhatsApp.','Frage per WhatsApp nach Verfügbarkeit und den Kosten des Zimmerwechsels.']
          ]) steps.append(node('li',t(step)));
          request.append(steps,node('p',t(['Te confirmaremos por WhatsApp la disponibilidad y cualquier diferencia de precio.','We’ll confirm availability and any price difference via WhatsApp.','Nous vous confirmerons la disponibilité et toute différence de prix sur WhatsApp.','Wir bestätigen die Verfügbarkeit und einen möglichen Preisunterschied per WhatsApp.'])));

          const form=node('form','','room-change-form');
          const roomGroups=[
            [t(['Piso y baño compartidos','Shared floor and bathroom','Étage et salle de bain partagés','Gemeinschaftsetage und -bad']),[
              ['Twins','Twins '+t(['(dos camas)','(two beds)','(deux lits)','(zwei Betten)'])],
              ['Japonesa','Japonesa'],['Fresca','Fresca '+t(['(aire acondicionado)','(air conditioning)','(climatisation)','(Klimaanlage)'])]]],
            [t(['Entrada y baño privados','Private entrance and bathroom','Entrée et salle de bain privées','Privater Eingang und privates Bad']),[
              ['Sunset','Sunset'],['Breeze','Breeze']]]
          ];
          function roomSelect(id,label) {
            const field=node('label',t(label),'room-change-field');
            const select=node('select');
            select.id=id; select.name=id; select.required=true;
            const empty=node('option',t(['Selecciona un dormitorio','Choose a room','Choisissez une chambre','Zimmer auswählen']));
            empty.value='';empty.disabled=true;empty.selected=true;
            select.append(empty);
            for(const [groupName,entries] of roomGroups){
              const group=node('optgroup');group.label=groupName;
              for(const [value,display] of entries){const opt=node('option',display);opt.value=value;group.append(opt);}
              select.append(group);
            }
            field.htmlFor=id;field.append(select);
            return {field,select};
          }
          function dateSelect(id,label){
            const field=node('label',t(label),'room-change-field room-change-date');
            const shell=node('span','','room-date-shell is-empty');
            const prompt=node('span',t(['Seleccionar fecha','Select date','Sélectionner une date','Datum auswählen']),'room-date-prompt');
            prompt.setAttribute('aria-hidden','true');
            const input=node('input');input.type='date';input.id=id;input.name=id;input.required=true;
            field.htmlFor=id;
            const sync=()=>shell.classList.toggle('is-empty',!input.value);
            input.addEventListener('input',sync);
            input.addEventListener('change',sync);
            input.addEventListener('click',()=>{if(typeof input.showPicker==='function'){try{input.showPicker();}catch{ /* native picker remains available */ }}});
            window.addEventListener('pageshow',sync);
            shell.append(input,prompt);field.append(shell);
            sync();
            return {field,input};
          }
          const current=roomSelect('change-current',['¿En qué dormitorio te alojas?','Which room are you staying in?','Dans quelle chambre séjournez-vous ?','In welchem Zimmer wohnst du?']);
          const desired=roomSelect('change-desired',['¿A cuál te gustaría cambiar?','Which room would you like to move to?','Dans quelle chambre souhaitez-vous séjourner ?','In welches Zimmer möchtest du wechseln?']);
          const arrival=dateSelect('change-arrival',['Fecha de entrada al nuevo dormitorio','Arrival in the new room','Arrivée dans la nouvelle chambre','Einzug ins neue Zimmer']);
          const departure=dateSelect('change-departure',['Fecha de salida','Departure date','Date de départ','Abreisedatum']);
          const today=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Santo_Domingo',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
          const nextDay=value=>new Date(Date.parse(value+'T00:00:00Z')+86400000).toISOString().slice(0,10);
          arrival.input.min=today();
          const error=node('p','','room-change-error');error.setAttribute('role','alert');
          const notice=node('small',t(['La solicitud no confirma una reserva ni un cambio de dormitorio.','This request does not confirm a booking or room change.','Cette demande ne confirme ni une réservation ni un changement de chambre.','Diese Anfrage bestätigt weder eine Buchung noch einen Zimmerwechsel.']));
          const submit=node('button',t(['Consultar disponibilidad y costo del cambio','Check availability & room change cost','Consulter la disponibilité et le coût du changement','Verfügbarkeit und Wechselkosten anfragen']),'room-change-submit');
          submit.type='submit';
          const waIcon=node('img');waIcon.src='./guide/whatsapp.svg';waIcon.alt='';submit.prepend(waIcon);
          function check(){
            const c=current.select.value,d=desired.select.value,a=arrival.input.value,b=departure.input.value;
            arrival.input.min=today();
            departure.input.min=a?nextDay(a):today();
            for(const opt of desired.select.options){if(opt.value) opt.disabled=opt.value===c;}
            let roomError=c&&d&&c===d?t(['Selecciona un dormitorio diferente.','Choose a different room.','Choisissez une autre chambre.','Wähle ein anderes Zimmer.']):'';
            let dateError=a&&b&&b<=a?t(['La salida debe ser posterior a la entrada.','Departure must be after arrival.','Le départ doit être après l’arrivée.','Die Abreise muss nach der Anreise liegen.']):'';
            desired.select.setCustomValidity(roomError);
            departure.input.setCustomValidity(dateError);
            error.textContent=roomError||dateError;
          }
          form.addEventListener('change',check);
          form.addEventListener('submit',event=>{
            event.preventDefault();check();
            if(!form.reportValidity())return;
            const fmt=new Intl.DateTimeFormat('es-DO',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'});
            window.open(hostWhatsApp({
              paragraphs:[
                'Me gustaría solicitar un cambio de dormitorio.',
                '*Dormitorio actual:* '+current.select.value,
                '*Dormitorio solicitado:* '+desired.select.value,
                '*Fechas del cambio:*\nEntrada al nuevo dormitorio: '+fmt.format(arrival.input.valueAsDate)+'\nSalida: '+fmt.format(departure.input.valueAsDate)
              ],
              question:'¿Podrían confirmarme si está disponible y cuál sería la diferencia de precio por el cambio?'
            }),'_blank','noopener,noreferrer');
          });
          form.append(current.field,desired.field,arrival.field,departure.field,error,submit,notice);
          request.append(form);
          options.append(request);
        }
        room.append(options);
        addStop(room, 'dormitorio-y-bano');
        shortcuts.append(link(t(['Nuestros dormitorios','Our rooms','Nos chambres','Unsere Zimmer']), '#habitaciones'));
        for (const [name, paragraphs, imageFile, shop, activities = []] of stay) {
          const card = row(t(name), paragraphs.map(t));
          const cardId = name[0].normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replaceAll(' ', '-');
          const isLaundry = cardId === 'servicio-de-lavanderia';
          let photo = null;
          if (imageFile) {
            photo = node('img', '', 'arrival-gate');
            photo.src = './guide/' + imageFile;
            photo.alt = t(name);
            photo.loading = 'lazy';
            photo.width = 1200;
            photo.height = 900;
            if (!isLaundry) card.firstElementChild.after(photo);
          }
          if (shop) {
            card.append(node('p', t(shop.text)), link(t(shop.label), route('market'), 'button'));
          }
          if (!isLaundry) {
            for (const [heading, detail] of activities) {
              card.append(node('h4', t(heading)), node('p', t(detail)));
            }
          }
          if (isLaundry) {
            card.classList.add('laundry-section');
            const warning = node('div', '', 'laundry-warning');
            warning.append(node('h4', t(activities[0][0])), node('p', t(activities[0][1])));
            card.append(warning);
            const actions = node('div', '', 'laundry-actions');
            const freeOption = node('section', '', 'laundry-option laundry-option-free');
            freeOption.append(
              node('h4', t(['¿Te hospedas 3 noches o más?', 'Staying 3 nights or more?', 'Vous séjournez 3 nuits ou plus ?', 'Bleibst du 3 Nächte oder länger?'])),
              node('p', t([
                'Incluye un lavado y secado gratuito de una carga estándar de ropa por estancia.',
                'One free standard load of washing and drying is included per stay.',
                'Un lavage et séchage gratuits d’une charge standard sont inclus par séjour.',
                'Eine Standardladung Waschen und Trocknen ist pro Aufenthalt kostenlos enthalten.'
              ]))
            );
            const paidOption = node('section', '', 'laundry-option laundry-option-paid');
            paidOption.append(
              node('h4', t(['¿Necesitas lavar tu ropa?', 'Need to wash your clothes?', 'Besoin de laver votre linge ?', 'Möchtest du deine Wäsche waschen lassen?'])),
              node('p', t([
                'Para una o dos noches y para cargas adicionales, solicita una cotización según la cantidad de ropa y el servicio requerido.',
                'For one- or two-night stays and additional loads, request a quote based on the amount of laundry and service needed.',
                'Pour un séjour d’une ou deux nuits et les charges supplémentaires, demandez un devis selon la quantité de linge et le service souhaité.',
                'Bei ein oder zwei Nächten sowie weiteren Ladungen frage nach einem Angebot, abhängig von der Wäschemenge und der benötigten Leistung.'
              ]))
            );
            const withWhatsAppIcon = control => {
              const icon = node('img');
              icon.src = './guide/whatsapp.svg';
              icon.alt = '';
              icon.width = icon.height = 24;
              control.prepend(icon);
              return control;
            };
            const claim = withWhatsAppIcon(node('button', t([
              'Reclamar mi servicio gratuito',
              'Claim my free laundry service',
              'Demander mon service de blanchisserie gratuit',
              'Meinen kostenlosen Wäscheservice anfordern'
            ]), 'laundry-action laundry-claim'));
            claim.type = 'button';
            claim.setAttribute('aria-expanded', 'false');
            claim.setAttribute('aria-controls', 'laundry-claim-form');

            const form = node('form', '', 'laundry-form');
            form.id = 'laundry-claim-form';
            form.hidden = true;

            const guestLabel = node('label', t(['Nombre en la reserva', 'Name on the reservation', 'Nom de la réservation', 'Name auf der Buchung']));
            const guest = node('input');
            guest.id = 'laundry-guest-name';
            guest.name = 'guest-name';
            guest.type = 'text';
            guest.autocomplete = 'name';
            guest.required = true;
            guest.maxLength = 100;
            guestLabel.htmlFor = guest.id;
            guestLabel.append(guest);

            const roomLabel = node('label', t(['Dormitorio actual', 'Current room', 'Chambre actuelle', 'Aktuelles Zimmer']));
            const bedroom = node('select');
            bedroom.id = 'laundry-room';
            bedroom.name = 'room';
            bedroom.required = true;
            const emptyOption = node('option', t(['Selecciona tu dormitorio', 'Select your room', 'Choisissez votre chambre', 'Zimmer auswählen']));
            emptyOption.value = '';
            emptyOption.disabled = true;
            emptyOption.selected = true;
            bedroom.append(emptyOption);
            for (const name of ['Twins','Japonesa','Fresca','Sunset','Breeze','Señorita']) {
              const option = node('option', name);
              option.value = name;
              bedroom.append(option);
            }
            roomLabel.htmlFor = bedroom.id;
            roomLabel.append(bedroom);

            const submit = withWhatsAppIcon(node('button', t([
              'Enviar solicitud por WhatsApp', 'Send request on WhatsApp',
              'Envoyer la demande sur WhatsApp', 'Anfrage per WhatsApp senden'
            ]), 'laundry-action laundry-send'));
            submit.type = 'submit';
            claim.addEventListener('click', () => {
              form.hidden = !form.hidden;
              claim.setAttribute('aria-expanded', String(!form.hidden));
              if (!form.hidden) guest.focus();
            });
            guest.addEventListener('input', () => guest.setCustomValidity(''));
            form.addEventListener('submit', event => {
              event.preventDefault();
              const name = guest.value.trim().replace(/\s+/g, ' ');
              guest.setCustomValidity(name ? '' : t(['Escribe tu nombre.', 'Enter your name.', 'Saisissez votre nom.', 'Gib deinen Namen ein.']));
              if (!form.reportValidity()) return;
              window.open(hostWhatsApp({
                language,
                paragraphs: [
                  'Me gustaría reclamar mi servicio de lavandería gratuito (lavado y secado).',
                  '*Nombre en la reserva:* ' + name,
                  '*Dormitorio actual:* ' + bedroom.value
                ],
                question: '¿Podrían confirmar mi beneficio y coordinar el servicio?'
              }), '_blank', 'noopener,noreferrer');
            });
            form.append(guestLabel, roomLabel, submit);

            const request = withWhatsAppIcon(link(t([
              'Consultar precio por WhatsApp',
              'Ask for a quote on WhatsApp',
              'Demander un devis sur WhatsApp',
              'Preis per WhatsApp erfragen'
            ]), hostWhatsApp({
              language,
              paragraphs: ['Me gustaría solicitar el servicio de lavandería (lavado y secado).'],
              question: '¿Podrían indicarme la disponibilidad y el costo del servicio?'
            }), 'laundry-action laundry-paid'));
            request.target = '_blank';
            request.rel = 'noopener noreferrer';
            freeOption.append(claim, form);
            paidOption.append(request);
            actions.append(freeOption, paidOption);
            card.append(actions);
            const care = node('aside', '', 'laundry-care');
            care.append(node('h4', t(activities[1][0])), node('p', t(activities[1][1])));
            card.append(care);
            if (photo) {
              photo.classList.add('laundry-photo');
              photo.alt = t(['Lavadora de Nature Paradise', 'Nature Paradise washing machine', 'Lave-linge de Nature Paradise', 'Waschmaschine von Nature Paradise']);
              card.append(photo);
            }
          }
          addStop(card, cardId);
        }
        const [, marketTitle, marketDescription] = sections.find(([id]) => id === 'market');
        addStop(row(t(marketTitle), [t(marketDescription)], null,
          link(t(copy.open), route('market'), 'button')), 'mini-market');
        break;
      }
      case 'restaurants':
        for (const [tier,items] of Object.entries(restaurants)) {
          list.append(node('h2', t(copy[tier])),...items.map(placeCard));
        }
        break;
      case 'places':
        list.append(...places.map(placeCard));
        list.append(node('p', t(['Antes de visitar ríos y cascadas, consulta el clima y confirma que el acceso esté abierto, especialmente en Jimenoa II.', 'Before visiting rivers and waterfalls, check the weather and confirm that access is open, especially at Jimenoa II.', 'Avant de visiter les rivières et les cascades, vérifiez la météo et l’ouverture des accès, surtout à Jimenoa II.', 'Prüfe vor dem Besuch von Flüssen und Wasserfällen das Wetter und ob der Zugang geöffnet ist, besonders bei Jimenoa II.']), 'host-note'));
        break;
      case 'tours': {
        const tourAnchors = {'tour-photos/rafting':'rafting', 'tour-photos/duarte':'pico-duarte'};
        list.append(node('p', t(tourIntro), 'host-note'), ...tours.map(tour => {
          const card = tourCard(tour, {node, t, language});
          if (tourAnchors[tour[2]]) {
            card.id = tourAnchors[tour[2]];
            card.classList.add('stay-stop');
          }
          return card;
        }));
        break;
      }
      case 'transport':
        renderTransport(list, {node, link, row, t, language});
        break;
      case 'atm': {
        const groups = [["Banco Popular",[[["Hipermercados Olé · El más cercano a Nature Paradise","Hipermercados Olé · Closest to Nature Paradise","Hipermercados Olé · Le plus proche de Nature Paradise","Hipermercados Olé · Am nächsten zu Nature Paradise"],"Hipermercados Olé Jarabacoa"],[["Supermercados Nacional","Supermercados Nacional","Supermercados Nacional","Supermercados Nacional"],"Supermercados Nacional Jarabacoa"],[["La Confluencia · Local del banco","La Confluencia · Bank branch","La Confluencia · Agence bancaire","La Confluencia · Bankfiliale"],"Banco Popular Avenida La Confluencia","ChIJI7nMUgAxsI4Rb-PaXrJ1MLY"],[["Junto al Supermercado Jarabacoa y La Tinaja","Next to Supermercado Jarabacoa and La Tinaja","À côté du Supermercado Jarabacoa et de La Tinaja","Neben Supermercado Jarabacoa und La Tinaja"],"Cajero Banco Popular Independencia 39","ChIJB0ooATcwsI4RVq3A4rsMuDM"]]],["Banreservas",[[["Supermercados Nacional · El Banreservas más cercano a Nature Paradise","Supermercados Nacional · Closest Banreservas to Nature Paradise","Supermercados Nacional · Banreservas le plus proche de Nature Paradise","Supermercados Nacional · Nächster Banreservas zu Nature Paradise"],"Supermercados Nacional Jarabacoa"],[["La Confluencia · Sucursal principal","La Confluencia · Main branch","La Confluencia · Agence principale","La Confluencia · Hauptfiliale"],"Banreservas La Confluencia","ChIJaXFjIqwxsI4Ry2kA-2r6Ty0"],[["Calle Mario Nelson Galán","Mario Nelson Galán Street","Rue Mario Nelson Galán","Calle Mario Nelson Galán"],"Banreservas Mario Nelson Galan","ChIJhQkoDTcwsI4RqT52ipv7a4k"]]],["Banco BHD",[[["Sucursal · Mario Nelson Galán, esquina El Carmen","Branch · Mario Nelson Galán at El Carmen","Agence · Mario Nelson Galán, angle El Carmen","Filiale · Mario Nelson Galán, Ecke El Carmen"],"Banco BHD Jarabacoa","ChIJU6UneTcwsI4R7jF8ebmdWIQ"],[["Supermercado El Cofre","Supermercado El Cofre","Supermercado El Cofre","Supermercado El Cofre"],"Supermercado El Cofre","ChIJs_-D_TYwsI4RShtJcw_z4cA"]]]];
        for (const [bank, stops] of groups) {
          const heading = node('h2', bank);
          const logo = node('img');
          const domains = {'Banco Popular':'popularenlinea.com','Banreservas':'banreservas.com','Banco BHD':'bhd.com.do'};
          logo.src = 'https://www.google.com/s2/favicons?sz=128&domain=' + domains[bank];
          logo.alt = ''; logo.width = 48; logo.height = 48;
          logo.style.cssText = 'object-fit:contain;vertical-align:middle;margin-inline-end:12px;border-radius:6px';
          heading.prepend(logo);
          list.append(heading);
          for (const [label, destination, placeId] of stops) {
            const query = new URLSearchParams({api:'1', destination:destination + ', Jarabacoa, República Dominicana'});
            if (placeId) query.set('destination_place_id', placeId);
            const action = link(t(['Cómo llegar','Get directions','Itinéraire','Route anzeigen']), 'https://www.google.com/maps/dir/?' + query, 'button');
            action.target = '_blank'; action.rel = 'noopener noreferrer';
            list.append(row(t(label), [], null, action));
          }
        }
        const note = row(t(['Información importante','Important information','Informations importantes','Wichtige Informationen']), [t(['Consulta con tu propio banco para confirmar en cuáles de estos cajeros puedes retirar dinero con tu tarjeta Visa, Mastercard u otra tarjeta internacional, y qué comisiones podrían aplicarse. Recomendamos retirar en pesos dominicanos (DOP).','Check with your own bank to confirm which of these ATMs support withdrawals with your Visa, Mastercard or other international card, and what fees may apply. We recommend withdrawing Dominican pesos (DOP).','Consultez votre banque pour savoir à quels distributeurs vous pouvez retirer de l’argent avec votre carte Visa, Mastercard ou autre carte internationale, et quels frais peuvent s’appliquer. Nous recommandons les retraits en pesos dominicains (DOP).','Erkundige dich bei deiner Bank, an welchen dieser Geldautomaten du mit deiner Visa-, Mastercard- oder anderen internationalen Karte Geld abheben kannst und welche Gebühren anfallen können. Wir empfehlen Abhebungen in dominikanischen Pesos (DOP).'])]);
        note.classList.add('room-options');
        list.append(note);
        break;
      }
      case 'health': {
        const call = t(['Llamar al 911', 'Call 911', 'Appeler le 911', '911 anrufen']);
        list.append(row(t(['Emergencias', 'Emergency services', 'Urgences', 'Notruf']), [], null, link(call, 'tel:911', 'button')));
        for (const [name, details, minutes, placeId, mapUrl] of healthServices) {
          const address = details[0].split(' · ')[1] || '';
          const query = new URLSearchParams({api: '1', query: [name, address, 'Jarabacoa, República Dominicana'].filter(Boolean).join(', ')});
          if (placeId) query.set('query_place_id', placeId);
          list.append(row(name, [t(details)], minutes, link(t(copy.map), mapUrl || 'https://www.google.com/maps/search/?' + query, 'button')));
        }
        for (const [name, service, phone] of [
          ['Edison Cruz', ['Mecánico automotriz', 'Automotive mechanic', 'Mécanicien automobile', 'Kfz-Mechaniker'], '809-849-8185'],
          ['Grúa Elciades', ['Servicio de grúas', 'Towing service', 'Service de remorquage', 'Abschleppdienst'], '829-573-3832']
        ]) {
          const digits = '1' + phone.replaceAll('-', '');
          const actions = node('div', '', 'contact-actions');
          const chat = link('', 'https://wa.me/' + digits, 'whatsapp-link');
          const label = 'WhatsApp · ' + name;
          chat.setAttribute('aria-label', label);
          chat.title = label;
          const icon = node('img');
          icon.src = './guide/whatsapp.svg';
          icon.alt = '';
          icon.width = icon.height = 26;
          chat.append(icon);
          actions.append(link(phone, 'tel:+' + digits, 'button'), chat);
          list.append(row(name, [t(service)], null, actions));
        }
        break;
      }
      case 'shops': {
        const logos = {'Hipermercados Olé': 'ole', 'Supermercados Nacional': 'nacional', 'La Sirena': 'sirena'};
        const icons = {
          'Plaza MEI · Tienda y ferretería': '👕🔧',
          'Gimnasio Élite': '🏋️', 'Gimnasio Rústico': '🏋️',
          'Salón de belleza': '💇🏽‍♀️', 'Barbería': '💈',
          'Colmados locales': '🛒', 'Pica pollo local': '🍗',
          'Colmado con entrega a domicilio': '🛵🥡'
        };
        for (const [name, minutes, query, walk] of nearbyShops) {
          const card = row(typeof name === 'string' ? name : t(name), []);
          const key = typeof name === 'string' ? name : name[0];
          const logo = logos[key];
          if (logo || icons[key]) {
            const badge = node('span', icons[key], 'shop-badge');
            badge.setAttribute('aria-hidden', 'true');
            if (logo) {
              const img = node('img');
              img.src = './guide/shop-logos/' + logo + '.webp';
              img.alt = '';
              badge.append(img);
            }
            card.classList.add('shop-item');
            card.prepend(badge);
          }
          const unit = walk ? t(['min aprox. a pie', 'min approx. on foot', 'min env. à pied', 'Min. ca. zu Fuß']) : t(copy.drive);
          card.append(node('p', minutes + ' ' + unit, 'time'));
          if (query) {
            const params = new URLSearchParams({api: '1', query: query + ', Jarabacoa, República Dominicana'});
            card.append(link(t(copy.map), 'https://www.google.com/maps/search/?' + params, 'button'));
          }
          list.append(card);
        }
        const note = row('Nature Paradise Mini Market', [t([
          'En la cocina de nuestra casa de huéspedes encontrarás el Mini Market. Puedes comprar bebidas, snacks y otros productos esenciales durante tu estadía.',
          'Our Mini Market is in the guesthouse kitchen. Stop by for drinks, snacks and other essentials during your stay.',
          'Notre Mini Market se trouve dans la cuisine de la maison d’hôtes. Vous y trouverez des boissons, des en-cas et des produits de première nécessité.',
          'Unser Mini Market befindet sich in der Küche des Gästehauses. Hier bekommst du Getränke, Snacks und Dinge des täglichen Bedarfs.'
        ])], null, link(t(['Pulsa aquí para ver nuestros productos', 'View our products', 'Voir nos produits', 'Unsere Produkte ansehen']), route('market'), 'button'));
        note.classList.add('room-options');
        list.append(note);
        break;
      }
    }
    content.append(heading,list);
  }
  if (!promo) {
    const offer = link('', route('promo'), 'return-pass');
    const seal = node('span', '★', 'pass-star');
    seal.setAttribute('aria-hidden', 'true');
    const message = node('span', '', 'pass-message');
    message.append(
      node('span', t(['Programa de fidelidad','Guest rewards','Programme de fidélité','Treueprogramm']), 'pass-label'),
      node('strong', t(promoPage[1]), 'pass-title'),
      node('span', t([
        'Tras dos estancias de al menos dos noches cada una, disfruta de una noche gratis para dos en tu tercera visita.',
        'Stay at least two nights on each of two visits and enjoy a free night for two on your third.',
        'Après deux séjours d’au moins deux nuits chacun, profitez d’une nuit offerte pour deux à votre troisième visite.',
        'Bleib zweimal für jeweils mindestens zwei Nächte. Beim dritten Besuch schenken wir dir eine Nacht für zwei.'
      ]), 'pass-detail')
    );
    const action = node('span', t(['Cómo participar','How to join','Comment participer','So geht’s']), 'pass-action');
    action.append(node('span','→'));
    offer.append(seal, message, action);
    const foot = document.querySelector('#guide footer');
    if (!section) {
      const panel = node('div','','home-rewards');
      const help = node('div','','card-help');
      const prompt = node('p',t([
        '¿Reservaste por dos noches o más y no has recibido tu tarjeta de fidelidad?',
        'Have you booked a stay of two nights or more and haven’t received your loyalty card yet?',
        'Vous avez réservé au moins deux nuits et vous n’avez pas encore reçu votre carte de fidélité ?',
        'Du hast mindestens zwei Nächte gebucht und deine Treuekarte noch nicht erhalten?'
      ]));
      const request = link(t(['Solicítala aquí','Request it here','Demandez-la ici','Hier anfordern']),
        hostWhatsApp({language,paragraphs:['Mi estancia es de dos noches o más y aún no he recibido mi tarjeta del programa de fidelidad.'],question:'¿Podrían entregármela, por favor?'}),'card-request');
      request.target='_blank';
      request.rel='noopener';
      const icon=node('img');
      icon.src='./guide/whatsapp.svg';
      icon.alt='WhatsApp';
      request.prepend(icon);
      help.append(prompt,request);
      panel.append(offer,help);
      foot.prepend(panel);
    } else foot.prepend(offer);
  }
  const footer=document.querySelector('#guide footer');
  const bottom=node('div','','guide-bottom');
  const social=link('@natureparadisejarabacoa','https://www.instagram.com/natureparadisejarabacoa/','guide-social');
  social.target='_blank';
  social.rel='noopener';
  bottom.append(footer.querySelector(':scope > span'),social);
  if (!section) {
    bottom.classList.add('reward-footer');
    const review = reviewLink(language);
    review.className = 'button home-review';
    bottom.insertBefore(review, social);
  } else if (promo) {
    bottom.classList.add('reward-footer');
    const place=reviewLink(language);
    place.textContent=t(['Nature Paradise Jarabacoa en Google Maps','Nature Paradise Jarabacoa on Google Maps','Nature Paradise Jarabacoa sur Google Maps','Nature Paradise Jarabacoa auf Google Maps']);
    place.className='reward-location';
    bottom.insertBefore(place,social);
  }
  footer.append(bottom);
  for(const el of document.querySelectorAll('#guide a[href]')){
    const host=el.hostname;
    if(host==='www.instagram.com') el.classList.add('brand-ig');
    if(host==='maps.app.goo.gl'||host==='maps.google.com'||(host==='www.google.com'&&el.pathname.startsWith('/maps'))) el.classList.add('brand-map');
  }
  get('entry').hidden = true;
  get('guide').hidden = false;
  if (arrivalGuide || ['#habitaciones','#canje'].includes(location.hash)) requestAnimationFrame(()=>get(location.hash.slice(1))?.scrollIntoView());
  if (location.hash === '#traslados-aeropuerto') requestAnimationFrame(() => get('traslados-aeropuerto')?.scrollIntoView());
  if (qrAnchor) {
    const target = get(qrAnchor.slice(1));
    if (target) {
      let interacted = false;
      const stop = () => { interacted = true; };
      const events = ['wheel', 'touchstart', 'pointerdown', 'keydown'];
      for (const event of events) window.addEventListener(event, stop, {once:true, passive:true});
      const scroll = () => { if (!interacted) target.scrollIntoView({block:'start'}); };
      requestAnimationFrame(scroll);
      // Stabilize the destination when earlier lazy photos finish loading.
      const previousPhotos = [...content.querySelectorAll('img')].filter(img =>
        img.compareDocumentPosition(target) & Node.DOCUMENT_POSITION_FOLLOWING);
      Promise.allSettled(previousPhotos.map(img => {
        img.loading = 'eager';
        return img.decode();
      })).then(() => {
        requestAnimationFrame(() => {
          scroll();
          for (const event of events) window.removeEventListener(event, stop);
        });
      });
    }
  }
}
