/*
 * TODO EL CONTENIDO DEL JUEGO ESTÁ AQUÍ. Edítalo sin miedo.
 *
 * En las preguntas, la PRIMERA opción es siempre la correcta:
 * el juego las desordena al mostrarlas.
 */

export interface Pregunta {
  texto: string;
  opciones: string[];
}

const p = (texto: string, ...opciones: [correcta: string, ...incorrectas: string[]]): Pregunta => ({ texto, opciones });

/*
 * LAS SUYAS: agreguen aquí anécdotas y chistes del grupo. La categoría
 * «Nosotros» aparece sola en el juego en cuanto haya al menos una pregunta.
 * Ojo: la página es pública, así que nada delicado ni apellidos.
 *
 * Ejemplo:
 *   p('¿Quién se quedó dormido en el Año Nuevo pasado?', 'Ana', 'Luis', 'Marta', 'Todos'),
 */
const NOSOTROS: Pregunta[] = [];

export type CategoriaId = 'nosotros' | 'navidad' | 'cine' | 'musica' | 'bar' | 'mundo';

export const CATEGORIAS: Record<CategoriaId, { nombre: string; preguntas: Pregunta[] }> = {
  nosotros: { nombre: 'Nosotros', preguntas: NOSOTROS },
  navidad: {
    nombre: 'Navidad',
    preguntas: [
      p('¿Qué reno tiene la nariz roja?', 'Rodolfo', 'Relámpago', 'Cometa', 'Bromista'),
      p('¿En qué país nació la tradición moderna del árbol de Navidad?', 'Alemania', 'Noruega', 'Inglaterra', 'Estados Unidos'),
      p('Según la tradición, ¿quién organizó el primer pesebre viviente?', 'San Francisco de Asís', 'San Nicolás', 'San Agustín', 'San Benito'),
      p('¿En qué país se cantó por primera vez «Noche de paz»?', 'Austria', 'Alemania', 'Suiza', 'Francia'),
      p('Si sumas todos los regalos de la canción «Los doce días de Navidad», ¿cuántos son?', '364', '78', '144', '365'),
      p('Los Reyes Magos llevaron oro, incienso y…', 'Mirra', 'Plata', 'Seda', 'Miel'),
      p('¿De dónde es originaria la flor de Nochebuena o pascua?', 'México', 'Brasil', 'España', 'India'),
      p('¿Qué fruto seco lleva el turrón de Jijona?', 'Almendra', 'Nuez', 'Avellana', 'Pistacho'),
      p('¿Qué santo inspiró a Santa Claus?', 'San Nicolás', 'San Valentín', 'San Patricio', 'San Martín'),
      p('¿Qué día se celebra la llegada de los Reyes Magos?', '6 de enero', '1 de enero', '28 de diciembre', '12 de enero'),
      p('¿Qué país le regala cada año a Londres el árbol de Trafalgar Square?', 'Noruega', 'Suecia', 'Canadá', 'Finlandia'),
      p('¿Qué manda la tradición si dos personas quedan bajo el muérdago?', 'Besarse', 'Brindar', 'Pedir un deseo', 'Cambiar regalos'),
      p('¿De qué ciudad italiana viene el panettone?', 'Milán', 'Roma', 'Nápoles', 'Venecia'),
      p('¿Qué se volvió tradición cenar en Navidad en Japón?', 'Pollo frito de KFC', 'Sushi', 'Ramen', 'Pizza'),
      p('En España, ¿cuántas uvas se comen para recibir el año?', '12', '10', '7', '24'),
      p('¿Quién compuso y canta «Feliz Navidad»?', 'José Feliciano', 'Luis Miguel', 'Juan Gabriel', 'Julio Iglesias'),
    ],
  },
  cine: {
    nombre: 'Cine y series',
    preguntas: [
      p('En «Mi pobre angelito», ¿a qué ciudad viaja la familia sin Kevin?', 'París', 'Londres', 'Roma', 'Miami'),
      p('¿Cómo se llaman los ladrones de «Mi pobre angelito»?', 'Harry y Marv', 'Tom y Jerry', 'Buzz y Frank', 'Hans y Karl'),
      p('¿Cómo se llama el perro del Grinch?', 'Max', 'Toby', 'Rex', 'Bruno'),
      p('¿En qué edificio ocurre «Duro de matar»?', 'Nakatomi Plaza', 'Torre Stark', 'Empire State', 'Torre Wayne'),
      p('¿De qué pueblo es rey Jack Skellington?', 'Halloween', 'Navidad', 'Villa Quién', 'Sleepy Hollow'),
      p('¿Qué actor hace varios personajes en «El expreso polar»?', 'Tom Hanks', 'Tom Cruise', 'Jim Carrey', 'Robin Williams'),
      p('¿Quién protagoniza «Elf», el duende de Navidad?', 'Will Ferrell', 'Adam Sandler', 'Ben Stiller', 'Jack Black'),
      p('¿Cómo se llama el café de «Friends»?', 'Central Perk', 'MacLaren’s', 'Monk’s Café', 'Luke’s'),
      p('¿Qué materia enseñaba Walter White en «Breaking Bad»?', 'Química', 'Física', 'Biología', 'Matemáticas'),
      p('¿Quién dirigió «Titanic»?', 'James Cameron', 'Steven Spielberg', 'Ridley Scott', 'Martin Scorsese'),
      p('¿En qué año se estrenó la primera «Toy Story»?', '1995', '1991', '1998', '2001'),
      p('¿Qué película ganó 11 premios Óscar en 2004?', 'El retorno del rey', 'Gladiador', 'Río místico', 'Avatar'),
      p('En «La casa de papel», ¿dónde es el primer atraco?', 'Fábrica de Moneda y Timbre', 'Banco de España', 'Museo del Prado', 'Casino de Madrid'),
      p('¿De qué andén sale el tren a Hogwarts?', '9¾', '7½', '10¼', '13'),
      p('¿De qué país es la película «Parásitos»?', 'Corea del Sur', 'Japón', 'China', 'Tailandia'),
      p('¿Quién es el dueño de la planta nuclear en «Los Simpson»?', 'El señor Burns', 'Smithers', 'Ned Flanders', 'Moe'),
    ],
  },
  musica: {
    nombre: 'Música',
    preguntas: [
      p('¿Quién canta «All I Want for Christmas Is You»?', 'Mariah Carey', 'Whitney Houston', 'Celine Dion', 'Ariana Grande'),
      p('¿Qué dúo grabó «Last Christmas»?', 'Wham!', 'Pet Shop Boys', 'Roxette', 'Eurythmics'),
      p('¿En qué ciudad nació Shakira?', 'Barranquilla', 'Bogotá', 'Medellín', 'Cali'),
      p('¿Cuál es el nombre real de Bad Bunny?', 'Benito', 'Raúl', 'José', 'Mauricio'),
      p('¿Qué banda grabó «Bohemian Rhapsody»?', 'Queen', 'The Beatles', 'Led Zeppelin', 'Pink Floyd'),
      p('¿Con quién canta Luis Fonsi «Despacito»?', 'Daddy Yankee', 'Wisin', 'Nicky Jam', 'Ozuna'),
      p('¿Cuántas cuerdas tiene un violín?', '4', '5', '6', '3'),
      p('¿Cuál es el disco más vendido de Michael Jackson?', 'Thriller', 'Bad', 'Dangerous', 'Off the Wall'),
      p('¿A quién le dicen «El Divo de Juárez»?', 'Juan Gabriel', 'José José', 'Vicente Fernández', 'Marco Antonio Solís'),
      p('¿A quién le dicen «La Reina de la Salsa»?', 'Celia Cruz', 'Gloria Estefan', 'La India', 'Olga Tañón'),
      p('¿De qué país es ABBA?', 'Suecia', 'Noruega', 'Dinamarca', 'Países Bajos'),
      p('¿De qué país es Soda Stereo?', 'Argentina', 'Chile', 'México', 'Uruguay'),
      p('¿Quién hizo famosa «White Christmas»?', 'Bing Crosby', 'Elvis Presley', 'Louis Armstrong', 'Ray Charles'),
      p('¿Qué banda canta «Labios compartidos»?', 'Maná', 'Reik', 'Camila', 'Jarabe de Palo'),
      p('¿Quién canta «La camisa negra»?', 'Juanes', 'Carlos Vives', 'Fonseca', 'Ricky Martin'),
      p('¿Qué disco de Taylor Swift lleva el año en que nació?', '1989', '1990', '1987', '1991'),
    ],
  },
  bar: {
    nombre: 'Comida y tragos',
    preguntas: [
      p('¿Qué licor lleva el mojito?', 'Ron', 'Vodka', 'Ginebra', 'Tequila'),
      p('¿Qué licor lleva la margarita?', 'Tequila', 'Ron', 'Pisco', 'Vodka'),
      p('¿Dónde nació la piña colada?', 'Puerto Rico', 'Cuba', 'Jamaica', 'Brasil'),
      p('¿Qué países se disputan el pisco?', 'Perú y Chile', 'Argentina y Uruguay', 'México y Cuba', 'Bolivia y Ecuador'),
      p('Vodka, cerveza de jengibre y limón. ¿Qué es?', 'Moscow Mule', 'Cosmopolitan', 'Tom Collins', 'Mai Tai'),
      p('El negroni lleva ginebra, Campari y…', 'Vermut rojo', 'Prosecco', 'Jugo de naranja', 'Triple sec'),
      p('¿De qué planta se hace el tequila?', 'Agave azul', 'Nopal', 'Caña de azúcar', 'Maíz'),
      p('¿Cuál es la especia más cara del mundo por peso?', 'Azafrán', 'Vainilla', 'Cardamomo', 'Canela'),
      p('¿De qué se hace el sake?', 'Arroz', 'Trigo', 'Cebada', 'Papa'),
      p('¿Qué ingrediente lleva sí o sí el rompope?', 'Yema de huevo', 'Coco', 'Maracuyá', 'Jengibre'),
      p('La cuba libre lleva ron, limón y…', 'Cola', 'Agua tónica', 'Soda', 'Jugo de piña'),
      p('¿Qué licor lleva la caipiriña?', 'Cachaza', 'Ron blanco', 'Pisco', 'Aguardiente'),
      p('¿Cuál es la base del hummus?', 'Garbanzo', 'Lenteja', 'Frijol blanco', 'Berenjena'),
      p('¿Cómo se llama el alga que envuelve el sushi?', 'Nori', 'Wakame', 'Kombu', 'Tofu'),
      p('¿De qué país es la cerveza Guinness?', 'Irlanda', 'Escocia', 'Alemania', 'Bélgica'),
      p('El Aperol spritz lleva Aperol, soda y…', 'Prosecco', 'Ginebra', 'Vodka', 'Vino tinto'),
    ],
  },
  mundo: {
    nombre: 'Cultura general',
    preguntas: [
      p('¿Cuál es la capital de Australia?', 'Canberra', 'Sídney', 'Melbourne', 'Perth'),
      p('¿Cuál es el país con más habitantes?', 'India', 'China', 'Estados Unidos', 'Indonesia'),
      p('¿Cuál es el planeta más grande del sistema solar?', 'Júpiter', 'Saturno', 'Neptuno', 'Urano'),
      p('¿Cuántos huesos tiene un adulto?', '206', '186', '226', '306'),
      p('¿Cuál es el océano más grande?', 'Pacífico', 'Atlántico', 'Índico', 'Ártico'),
      p('¿En qué año cayó el muro de Berlín?', '1989', '1991', '1985', '1979'),
      p('¿En qué año llegó el ser humano a la Luna?', '1969', '1965', '1972', '1959'),
      p('¿Cuál es el país más pequeño del mundo?', 'Ciudad del Vaticano', 'Mónaco', 'San Marino', 'Malta'),
      p('¿Quién escribió «Cien años de soledad»?', 'Gabriel García Márquez', 'Mario Vargas Llosa', 'Julio Cortázar', 'Isabel Allende'),
      p('¿Cuántos corazones tiene un pulpo?', '3', '1', '2', '8'),
      p('¿Qué elemento tiene el símbolo Au?', 'Oro', 'Plata', 'Aluminio', 'Cobre'),
      p('¿Qué idioma tiene más hablantes nativos?', 'Chino mandarín', 'Inglés', 'Español', 'Hindi'),
      p('¿Quién ganó el Mundial de Catar 2022?', 'Argentina', 'Francia', 'Croacia', 'Marruecos'),
      p('¿Cuál es la cordillera más larga en tierra firme?', 'Los Andes', 'El Himalaya', 'Las Rocosas', 'Los Alpes'),
      p('¿Qué civilización construyó Machu Picchu?', 'Inca', 'Maya', 'Azteca', 'Olmeca'),
      p('¿Cuántos lados tiene un dodecágono?', '12', '10', '20', '8'),
    ],
  },
};

export interface Dinamica {
  tipo: 'nunca' | 'probable' | 'reto';
  texto: string;
  /** Sorbos para cada persona que pierda. */
  sorbos: number;
}

export const TIPOS_DINAMICA: Record<Dinamica['tipo'], { titulo: string; quien: string }> = {
  nunca: { titulo: 'Yo nunca', quien: 'Toma quien sí lo haya hecho.' },
  probable: { titulo: '¿Quién es más probable que…?', quien: 'A la cuenta de tres, todos señalan. Toma la persona más señalada.' },
  reto: { titulo: 'Reto rápido', quien: 'Toma quien pierda.' },
};

const nunca = (texto: string): Dinamica => ({ tipo: 'nunca', texto: `Yo nunca ${texto}`, sorbos: 1 });
const probable = (texto: string): Dinamica => ({ tipo: 'probable', texto: `¿Quién es más probable que ${texto}?`, sorbos: 2 });
const reto = (texto: string): Dinamica => ({ tipo: 'reto', texto, sorbos: 2 });

export const DINAMICAS: Dinamica[] = [
  nunca('regalé algo que a mí me habían regalado.'),
  nunca('fingí que me encantó un regalo horrible.'),
  nunca('le escribí a mi ex en diciembre.'),
  nunca('dije «ya voy llegando» sin haber salido de la casa.'),
  nunca('me quedé dormido en una fiesta.'),
  nunca('compré un regalo el mismo 24.'),
  nunca('mandé un audio del que me arrepentí al día siguiente.'),
  nunca('revisé el celular de alguien más.'),
  nunca('me comí algo de la refri que no era mío.'),
  nunca('stalkeé a alguien y le di «me gusta» sin querer.'),
  nunca('besé a alguien de este grupo.'),
  nunca('inventé una excusa para no venir a una reunión de estas.'),
  nunca('lloré en un baño durante una fiesta.'),
  nunca('mandé una captura de pantalla a la persona de la captura.'),
  probable('termine cantando karaoke sin que nadie se lo pida'),
  probable('se case primero'),
  probable('le escriba a su ex esta noche'),
  probable('se gaste el aguinaldo en una semana'),
  probable('llegue tarde a su propia boda'),
  probable('se quede dormido antes de las doce'),
  probable('queme la cena de Navidad'),
  probable('se haga viral por algo vergonzoso'),
  probable('olvide comprar el regalo del amigo secreto'),
  probable('sobreviva a un apocalipsis zombi'),
  probable('termine viviendo en otro país'),
  probable('diga «el último y nos vamos» cinco veces'),
  probable('adopte un perro sin avisarle a nadie'),
  probable('se ría en el momento menos apropiado'),
  reto('El último en tocar algo rojo, pierde.'),
  reto('Digan villancicos por turnos, sin repetir. Pierde quien se quede en blanco.'),
  reto('Todos en un solo pie. Pierde quien baje el otro primero.'),
  reto('Concurso de miradas entre quien tiró el dado y quien elija. Pierde quien se ría.'),
  reto('Cuenten del 1 al 20 entre todos, sin orden acordado. Si dos hablan a la vez, pierden esos dos.'),
  reto('Digan nombres de renos por turnos. Pierde quien repita o se quede en blanco.'),
  reto('Piedra, papel o tijera en parejas. Pierden los que pierdan.'),
  reto('Quien tiró el dado imita a alguien del grupo. Si nadie adivina en 30 segundos, pierde.'),
  reto('El último en poner el dedo en la nariz, pierde.'),
  reto('Digan cosas que hay en una cena de Navidad, por turnos. Pierde quien repita.'),
  reto('Nadie puede reírse durante 30 segundos. Pierden los que se rían.'),
  reto('Todos muestran la última foto de su galería. Pierde la más aburrida, por votación.'),
];

/** Reemplazan los sorbos de quien juega sin alcohol. */
export const RETOS_SIN_ALCOHOL: string[] = [
  'Canta el coro de un villancico',
  'Haz 10 sentadillas',
  'Cuenta un chiste malo',
  'Habla como Santa Claus hasta tu próximo turno',
  'Baila 15 segundos sin música',
  'Dile algo bonito a la persona de tu derecha',
  'Imita a un reno',
  'Sirve agua para todos',
  'Cuenta tu peor regalo de Navidad',
  'Di un trabalenguas sin equivocarte',
];

/** Temas de la bomba: cada quien dice algo que entre en el tema, así que conviene que den para muchas respuestas. */
export const TEMAS_BOMBA: string[] = [
  'Marcas de cerveza',
  'Cocteles',
  'Cosas que hay en un bar',
  'Excusas para no ir a una fiesta',
  'Excusas para llegar tarde',
  'Comidas de Navidad',
  'Cosas que cuelgan de un árbol de Navidad',
  'Canciones navideñas',
  'Películas de Navidad',
  'Regalos horribles',
  'Personajes de cuentos infantiles',
  'Superhéroes y villanos',
  'Películas de Disney o Pixar',
  'Series que todos han visto',
  'Cantantes que hacen llorar',
  'Canciones para cantar borracho',
  'Palabras que riman con «ratón»',
  'Animales con cuernos o colmillos',
  'Países que empiezan con «a» o con «e»',
  'Capitales del mundo',
  'Marcas de carros',
  'Cosas que se pierden en una mudanza',
  'Cosas que hay en una cartera o mochila',
  'Ingredientes de una pizza',
  'Frutas',
  'Cosas que se dicen en una primera cita',
  'Razones para terminar con alguien',
  'Frases típicas de las mamás',
  'Aplicaciones del celular',
  'Deportes con pelota',
];

export const IDEAS_REGLA: string[] = [
  'Nadie puede decir nombres',
  'Nadie puede decir «no»',
  'Se toma con la mano izquierda',
  'Prohibido tocar el celular',
  'Hay que hablar de usted',
  'Prohibido cruzar los brazos',
  'Cada frase termina en «jo, jo, jo»',
  'Nadie puede decir «tomar» ni «trago»',
  'Prohibido señalar con el dedo',
  'Hay que brindar antes de cada sorbo',
  'Nadie puede decir «sí»',
  'Prohibido decir groserías',
  'Hay que decir «con permiso» antes de tomar',
  'Se habla de uno mismo en tercera persona',
  'Prohibido enseñar los dientes al reír',
  'Todos hablan en susurros',
  'Hay que levantar la mano para hablar',
  'Nadie puede decir números',
  'Prohibido apoyar los codos en la mesa',
  'Quien se levante debe pedir permiso al Grinch',
  'Hay que llamar «jefe» o «jefa» al Grinch',
  'Prohibido hacer preguntas',
  'Se toma con el meñique levantado',
  'Nadie puede decir «Navidad»',
  'Cuando el Grinch se toque la nariz, todos lo imitan; el último la rompe',
  'Prohibido tocarse la cara o el pelo',
  'Hay que aplaudir cada vez que alguien tire el dado',
  'El vaso no puede tocar la mesa hasta que termine el turno',
  'Nadie puede mirar al Grinch a los ojos',
  'Hay que hablar con acento de otro país',
];
