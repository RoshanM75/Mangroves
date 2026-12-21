import gauges from '../data/gauges.csv?raw'
import weather from '../data/weather.csv?raw'
import airport from '../data/subang.csv?raw'
import { readRecords } from './scenarios.js'
export const records = readRecords(gauges, weather, airport)
