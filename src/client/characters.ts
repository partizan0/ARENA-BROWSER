export const roster = {
  anarcogato:{
    name:'Anarcogato',role:'Asalto vertical',powers:true,doubleJump:true,
    moves:[
      ['Espacio','Doble salto','Pulsa de nuevo en el aire. Con C tienes triple salto.'],
      ['Shift','Dash','Recorre 7 m. Recarga en 5 s.'],
      ['C','Trepa','Escala paredes durante 5 s. Recarga en 30 s.'],
      ['Q','Doble zarpazo','Aturde y lanza al rival. Recarga en 35 s.']
    ]
  },
  tocon:{
    name:'Tocón',role:'Control a corta distancia',powers:false,doubleJump:true,
    moves:[
      ['Izq.','Trabuco triple','Tres disparos de perdigones. R para recargar.'],
      ['Espacio','Doble salto','Pulsa de nuevo en el aire para saltar otra vez.'],
      ['Shift','Cerdito alado','Vuela hacia la mira 4 s. Embiste y aturde. Recarga en 14 s.'],
      ['Q','Brazo elástico','Atrapa al rival y tráelo hasta ti. Alcance 22 m. Recarga en 8 s.'],
      ['Der.','Paso de pólvora','Avanza 3 m y recarga los tres cañones. Recarga en 3 s.']
    ]
  },
  mauri:{
    name:'Mauri',role:'Mago de la baraja',powers:false,doubleJump:true,
    moves:[
      ['Espacio','Doble salto','Vuelve a pulsar en el aire.'],
      ['Izq.','As de filo','14 cartas. 3 al cuerpo, 5 a la cabeza. R para barajar.'],
      ['Shift','Deslizamiento','Recorre 8 m por el suelo. Recarga en 10 s.'],
      ['Der.','Lazo arcano','Marca el suelo y atrapa al rival allí durante 2 s. Recarga en 10 s.'],
      ['Q','Siete de fuego','7 cartas explotan 0,5 s tras impactar. +5 de daño a 1,5 m. Recarga en 30 s.']
    ]
  },
  javi:{
    name:'Javi',role:'La hipopótama',powers:false,doubleJump:true,
    moves:[
      ['Espacio','Doble salto','Pulsa otra vez en el aire.'],
      ['Izq.','Banana automática','15 balas. 3 al cuerpo y 5 a la cabeza.'],
      ['Der.','Cáscara explosiva','7 de daño al pisarla. Dura 2 min. Recarga en 20 s.'],
      ['Shift','Balón tropical','5 rebotes de 7 m con WASD. 5 de daño a 3 m. Recarga en 20 s.'],
      ['Q','Hidrorayo','7 de daño y 5 m de empuje mutuo. Apunta al suelo para volar. 3 rayos. Recarga completa en 30 s.']
    ]
  },
  cadete:{
    name:'Cadete',role:'Autómata de asedio',powers:false,doubleJump:true,
    moves:[
      ['Espacio','Doble salto','Vuelve a pulsar en el aire.'],
      ['Izq.','Ballesta','3 al cuerpo, 5 a la cabeza. 10 virotes. Recarga con R.'],
      ['Shift','Estela iónica','Acelera 4 s. Estela de 6 m, 3 de daño y 3 s de aturdimiento. Recarga en 12 s.'],
      ['Q','Gata bomba','Dispara bombas durante 8 s. Explotan al contacto y causan 6 de daño. Recarga en 20 s.'],
      ['Der.','Escudo','Mantén pulsado hasta 4 s. Reduce el daño frontal un 50 %. Recarga en 15 s.']
    ]
  }
};
export type Character=keyof typeof roster;
export const switchMs=7000;
export const claw={range:5,first:.103,interval:.24,launch:.64,damage:10,cooldown:35,speed:16,lift:12};
export const mount={duration:4,cooldown:14,damage:5,stun:1.5,speed:16};
export const reach={range:22,cooldown:8,speed:60,pull:24};
export const dodge={length:3,cooldown:3,ticks:12};
