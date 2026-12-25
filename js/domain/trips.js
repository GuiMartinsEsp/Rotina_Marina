// Viagens ficam cinza: título que começa com "viagem"/"viajar" ou que é só o nome de uma cidade.
import { CITIES } from './cities.js';
import { DEFAULT_COLOR } from './day-plan.js';
import { fold } from './text.js';

export const TRIP_COLOR = '#6f756e';

// cidades cujo nome sozinho costuma ser outra coisa; "Viagem para Natal" continua valendo
const AMBIGUOUS = new Set(['natal', 'saude', 'descanso', 'sossego', 'feijo', 'passagem', 'registro', 'reserva', 'jardim', 'modelo', 'peixe',
  'pimenta', 'placas', 'quadra', 'recreio', 'posse', 'escada', 'chale', 'salto', 'luz', 'independencia', 'liberdade', 'missal', 'corrente', 'armazem',
  'angelica', 'carolina', 'claudia', 'claudio', 'cristina', 'denise', 'lorena', 'rosana', 'rosario', 'teixeira', 'fatima', 'wagner', 'damiao', 'eusebio']);
const STATE = / (?:ac|al|ap|am|ba|ce|df|es|go|ma|mt|ms|mg|pa|pb|pr|pe|pi|rj|rn|rs|ro|rr|sc|sp|se|to)$/;
const GOING = /^(?:ir|ida|indo|voo|volta) (?:para|pra|pro|a|ao|de|do|da|em) (?:o |a )?/;

export const isTrip = title => {
  const text = fold(title).replace(/[^a-z0-9]+/g, ' ').trim();
  if (/^(?:viagem|viajar)\b/.test(text)) return true;
  const place = text.replace(GOING, '');
  const isCity = name => CITIES.has(name) && (place !== text || !AMBIGUOUS.has(name));
  return isCity(place) || isCity(place.replace(STATE, ''));
};

/** Só troca a cor padrão: uma cor escolhida à mão fica como está. */
export const withTripColor = task => (task.color === DEFAULT_COLOR && isTrip(task.title) ? { ...task, color: TRIP_COLOR } : task);
