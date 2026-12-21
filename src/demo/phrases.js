// What owners, dealers and garages write. Invented for the demo.
// component -> language -> phrasings
export const PHRASES = {
  brake_booster: {
    en: ['brake pedal goes soft after rain, had to press twice at the junction', 'pedal sinks almost to the floor when slowing down, then comes back', 'needs much more force to stop than last month, feels like no assistance'],
    de: ['Bremspedal wird bei Nässe weich, musste zweimal treten', 'Pedal sackt beim Bremsen durch, danach wieder normal', 'Bremskraftverstärker wirkt nicht mehr richtig, sehr hoher Pedaldruck'],
    es: ['el pedal de freno se pone blando cuando llueve', 'al frenar el pedal se hunde y luego vuelve', 'hay que pisar muchísimo para que frene, antes no era así'],
    pt: ['o pedal do travão fica mole depois da chuva', 'o pedal desce quase até ao fundo ao travar', 'preciso de muito mais força para travar do que antes'],
  },
  charging: {
    en: ['charging stops by itself around 60 percent, have to unplug and start again', 'home charger drops out every night since the last update', 'car refuses to charge on the second try, says charging interrupted'],
    de: ['Ladevorgang bricht bei etwa 60 Prozent ab', 'Seit dem Update lädt das Auto nachts nicht mehr durch', 'Laden unterbrochen, erst nach Neustart geht es weiter'],
    es: ['la carga se corta sola al 60 por ciento', 'desde la actualización no termina de cargar por la noche', 'dice carga interrumpida y hay que desenchufar'],
    pt: ['o carregamento para sozinho aos 60 por cento', 'desde a atualização não carrega durante a noite toda', 'aparece carregamento interrompido e tenho de desligar o cabo'],
  },
  exhaust: {
    en: ['exhaust smell inside the cabin with the air on recirculate', 'fumes in the back seats on the motorway, kids complained of headache', 'smells of exhaust when accelerating uphill'],
    de: ['Abgasgeruch im Innenraum bei Umluft', 'Auf der Autobahn riecht es hinten nach Abgas, Kopfschmerzen', 'Beim Beschleunigen am Berg Abgasgeruch im Auto'],
    es: ['huele a gases de escape dentro del coche', 'olor a escape en los asientos traseros en autopista, dolor de cabeza', 'al acelerar en subida entra olor a escape'],
    pt: ['cheiro a escape dentro do carro', 'cheiro a gases nos bancos de trás na autoestrada, dor de cabeça', 'ao acelerar a subir entra cheiro a escape'],
  },
  door_seal: {
    en: ['water on the floor behind the driver after rain', 'rear door lets water in at the car wash'],
    de: ['Wasser im Fußraum hinten nach Regen', 'Hintere Tür undicht in der Waschanlage'],
    es: ['entra agua por la puerta trasera cuando llueve', 'alfombra mojada detrás del conductor'],
    pt: ['entra água pela porta de trás quando chove', 'tapete molhado atrás do condutor'],
  },
  infotainment: {
    en: ['screen goes black and reboots while driving', 'bluetooth drops the phone every few minutes'],
    de: ['Bildschirm wird schwarz und startet neu', 'Bluetooth verliert ständig das Handy'],
    es: ['la pantalla se queda negra y se reinicia', 'el bluetooth se desconecta cada poco'],
    pt: ['o ecrã fica preto e reinicia', 'o bluetooth desliga-se a toda a hora'],
  },
  suspension: {
    en: ['knocking from front left over speed bumps', 'rattle from the rear on bad roads'],
    de: ['Klopfen vorne links bei Bodenwellen', 'Klappern hinten auf schlechter Straße'],
    es: ['golpeteo delantero al pasar badenes', 'ruido atrás en calles en mal estado'],
    pt: ['batida à frente nas lombas', 'barulho atrás em estrada má'],
  },
  climate: {
    en: ['air conditioning blows warm after ten minutes', 'heater only works on one side'],
    de: ['Klimaanlage bläst nach zehn Minuten warm', 'Heizung geht nur auf einer Seite'],
    es: ['el aire acondicionado sale caliente a los diez minutos', 'la calefacción solo funciona en un lado'],
    pt: ['o ar condicionado sopra quente ao fim de dez minutos', 'o aquecimento só funciona de um lado'],
  },
  battery_12v: {
    en: ['car dead in the morning, needed a jump start', 'battery warning light comes on now and then'],
    de: ['Auto morgens tot, Starthilfe nötig', 'Batterieleuchte geht ab und zu an'],
    es: ['por la mañana no arranca, tuvieron que darle pinzas', 'se enciende a veces el testigo de batería'],
    pt: ['de manhã não pega, precisei de cabos', 'a luz da bateria acende de vez em quando'],
  },
  steering: {
    en: ['steering pulls to the right on a straight road', 'steering wheel vibrates at 110'],
    de: ['Lenkung zieht nach rechts', 'Lenkrad vibriert bei 110'],
    es: ['la dirección se va a la derecha', 'el volante vibra a 110'],
    pt: ['a direção puxa para a direita', 'o volante vibra a 110'],
  },
  paint_trim: {
    en: ['paint chips on the bonnet after three months', 'plastic trim on the door came loose'],
    de: ['Lackabplatzer auf der Haube nach drei Monaten', 'Türverkleidung hat sich gelöst'],
    es: ['la pintura del capó salta a los tres meses', 'se ha soltado el embellecedor de la puerta'],
    pt: ['a tinta do capô está a saltar', 'o friso da porta soltou-se'],
  },
};

export const REPAIR = {
  en: ['Bumper was replaced after a rear shunt earlier this year.', 'Had the tailgate area repaired after an accident.'],
  de: ['Heck wurde nach einem Auffahrunfall instand gesetzt.', 'Stoßfänger hinten nach Unfall ersetzt.'],
  es: ['Le repararon la parte trasera tras un golpe.', 'Cambiaron el paragolpes trasero después de un accidente.'],
  pt: ['A traseira foi reparada depois de um acidente.', 'Trocaram o para-choques traseiro após uma batida.'],
};

export const OPENERS = {
  en: ['', 'Hi, ', 'Customer states: ', 'Third visit. ', 'URGENT ', 'pls help, '],
  de: ['', 'Guten Tag, ', 'Kunde beanstandet: ', 'Schon wieder: '],
  es: ['', 'Hola, ', 'El cliente indica: ', 'Otra vez: '],
  pt: ['', 'Bom dia, ', 'Cliente refere: ', 'Outra vez: '],
};
export const CLOSERS = {
  en: ['', ' Not happy.', ' Could not reproduce in workshop.', ' Please call back.', ' no fault codes'],
  de: ['', ' Bitte um Rückruf.', ' In der Werkstatt nicht nachstellbar.', ' Kein Fehlerspeicher.'],
  es: ['', ' Espero respuesta.', ' No se reproduce en taller.', ' Sin códigos de avería.'],
  pt: ['', ' Aguardo contacto.', ' Não reproduzido na oficina.', ' Sem códigos de erro.'],
};
