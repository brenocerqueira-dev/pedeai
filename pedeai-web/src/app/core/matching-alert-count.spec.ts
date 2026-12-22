import { matchingAlertMessage } from './matching-alert-count';

describe('matchingAlertMessage', () => {
  it('reads and formats API matching counts with correct singular and plural', () => {
    expect(matchingAlertMessage(0, 'compradores')).toBe('0 possíveis compradores compatíveis foram alertados.');
    expect(matchingAlertMessage(1, 'compradores')).toBe('1 possível comprador compatível foi alertado.');
    expect(matchingAlertMessage(3, 'vendedores')).toBe('3 possíveis vendedores compatíveis foram alertados.');
  });
});
