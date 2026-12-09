import { getCircuitTrack } from '@/lib/circuits';

describe('getCircuitTrack', () => {
  it('retrouve un circuit par son nom court OpenF1', () => {
    expect(getCircuitTrack({ circuit_short_name: 'Monza' })?.id).toBe('it-1922');
  });

  it('accepte les accents, espaces et tirets dans le nom', () => {
    expect(getCircuitTrack({ circuit_short_name: 'Spa-Francorchamps' })?.id).toBe('be-1925');
    expect(getCircuitTrack({ location: 'São Paulo' })?.id).toBe('br-1940');
  });

  it('se rabat sur la ville si le nom court est inconnu', () => {
    expect(getCircuitTrack({ circuit_short_name: 'inconnu', location: 'Melbourne' })?.id).toBe('au-1953');
  });

  it('renvoie null pour un circuit inconnu ou sans nom', () => {
    expect(getCircuitTrack({ circuit_short_name: 'Circuit imaginaire' })).toBeNull();
    expect(getCircuitTrack({})).toBeNull();
  });

  it('renvoie un tracé dessinable', () => {
    const track = getCircuitTrack({ circuit_short_name: 'Silverstone' });
    expect(track?.name).toBeTruthy();
    expect(track?.points.length).toBeGreaterThan(10);
    expect(track?.points.every((p) => Number.isFinite(p.x) && Number.isFinite(p.y))).toBe(true);
  });

  it('a un tracé pour chaque circuit du calendrier actuel', () => {
    const calendar = [
      'Sakhir', 'Jeddah', 'Melbourne', 'Suzuka', 'Shanghai', 'Miami', 'Imola', 'Monaco',
      'Catalunya', 'Montreal', 'Spielberg', 'Silverstone', 'Hungaroring', 'Spa-Francorchamps',
      'Zandvoort', 'Monza', 'Baku', 'Singapore', 'Austin', 'Mexico City', 'Interlagos',
      'Las Vegas', 'Lusail', 'Yas Marina',
    ];
    const missing = calendar.filter((name) => getCircuitTrack({ circuit_short_name: name }) === null);
    expect(missing).toEqual([]);
  });
});
