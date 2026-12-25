import test from 'node:test';
import assert from 'node:assert/strict';
import { createTask } from '../js/domain/day-plan.js';
import { isTrip, TRIP_COLOR, withTripColor } from '../js/domain/trips.js';

for (const title of ['Goiania', 'Goiânia', 'Ouro Branco', 'ouro branco - MG', 'São Paulo/SP', 'Viagem pra Goiania', 'Viagem para Paris', 'Ida para Ouro Branco', 'Ir para Natal'])
  test(`viagem: ${title}`, () => assert.equal(isTrip(title), true));
for (const title of ['Dentista', 'Natal', 'Descanso', 'Comprar mala', 'Reunião', 'Ir para academia', 'Ligar para Claudia', ''])
  test(`não é viagem: ${title}`, () => assert.equal(isTrip(title), false));
test('cinza só no lugar da cor padrão', () => {
  assert.equal(withTripColor(createTask({ title: 'Goiania' })).color, TRIP_COLOR);
  assert.equal(withTripColor(createTask({ title: 'Goiania', color: '#d64545' })).color, '#d64545');
  assert.equal(withTripColor(createTask({ title: 'Dentista' })).color, '#557234');
});
