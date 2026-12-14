import type { DispatchHourResult, FuelType } from '../types/grid';

export const plants = {
  solar: { id: 'solar_pv_inverter', name: 'Solar PV', role: 'Daylight only',
    text: 'Cells turn light directly into DC power. Inverters feed AC to the grid. Clouds and sunset reduce availability. At noon a crowded line or minimum thermal output can leave usable sunlight untapped.' },
  wind: { id: 'offshore_wind', name: 'Wind', role: 'Weather driven',
    text: 'Wind spins the rotor. A converter decouples its speed from grid frequency. Wind can supply power overnight, but a full northern corridor can restrict delivery to Tokyo.' },
  nuclear: { id: 'nuclear_pwr_bwr', name: 'Nuclear', role: 'Steady baseload',
    text: 'Fission heats water to make steam for a turbine. Its rotating generator contributes inertia. This model holds available reactors at full output with constraints on. Real reactors can have more flexibility.' },
  coal: { id: 'coal_supercritical', name: 'Coal', role: 'Slow steam cycle',
    text: 'A boiler burns coal to raise steam. Heating and cooling large metal parts takes time. The constrained model keeps the boilers at or above 40% of available power even when solar is abundant.' },
  lng_ccgt: { id: 'lng_ccgt', name: 'Gas · combined cycle', role: 'Follows demand',
    text: 'A gas turbine produces electricity first. Its hot exhaust then makes steam for a second turbine. The model keeps 25% online with constraints enabled so these plants can pick up the evening load.' },
  ocgt_peaker: { id: 'ocgt_peaker', name: 'Gas · peaker', role: 'Fast reserve',
    text: 'This turbine skips the steam cycle. It can start quickly but uses more fuel per unit of electricity. Its high offer price puts it last in line. Try a winter evening.' },
  pumped_hydro: { id: 'pumped_hydro', name: 'Pumped hydro', role: 'Stored water',
    text: 'Electric pumps lift water uphill. Releasing it through a turbine returns some of that energy. The model makes more power available at peak times. It does not track reservoir levels.' },
  bess: { id: 'grid_lfp_bess', name: 'Battery', role: 'Rapid response',
    text: 'Battery cells store energy chemically. Inverters can change output in milliseconds. This hourly model shows discharge capability without tracking charge history or energy duration.' },
} satisfies Record<FuelType, { id: string; name: string; role: string; text: string }>;
export const fuels = Object.keys(plants) as FuelType[];
export const fuelFor = (id?: string) => fuels.find(f => plants[f].id === id);
export function fleet(hour: DispatchHourResult, fuel: FuelType) {
  const units = hour.units.filter(u => u.fuel === fuel);
  const sum = (key: 'capacityMw' | 'dispatchedMw' | 'availableMw' | 'minFloorMw' | 'curtailedMw' | 'inertiaContributionGws') =>
    units.reduce((total,u) => total + u[key],0);
  return {units, output: sum('dispatchedMw'), capacity: sum('capacityMw'), available: sum('availableMw'),
    floor: sum('minFloorMw'), curtailed: sum('curtailedMw'), inertia: sum('inertiaContributionGws')};
}
export const gw = (mw: number) => (mw / 1000).toFixed(2);
