import { LabelType, SensorQuality } from "./enums";

// Labels
export interface ILabelData {
  equipment: string[];
  location: string[];
  position: string[];
}

// How many saved sensors and alarms point at a label slot.
export interface ISlotUsage {
  sensors: number;
  alarms: number;
}

export interface ILabel {
  index: number;
  name: string;
  type: LabelType;
}

// Sensors
export interface ISensorConfig {
  location: number;
  position: number;
  equipment: number;
}

export interface ISensor {
  id: string;
  EPC: string;
  config: ISensorConfig;
  // Modbus slot assigned by the device. Optional: a sensor discovered over SSE only
  // lives in the browser and has no slot until it is registered.
  slot?: number;
  data?: ISensorData;
  alarmed?: boolean
}

export interface ISensorData {
  id: string;
  EPC: string;
  avg_temp: number;
  temp: number;
  std_dev: number;
  n_readings: number;
  quality: SensorQuality;
  rssi: number;
  elapsed_time: number; // seconds since last reading
  timestamp: number; // client epoch (s) when this reading was received; anchored locally to survive device clock skew
  config: ISensorConfig;
}

// Alarms
export interface IAlarm {
  id: number;
  name: string;
  set_point: number;
  reset_point: number;
  alarm_type: number;
  relay_flag: number;
  fields: IAlarmField[];
  status?: IAlarmData;
  sensors: string[]; // sensors ids
  _sensors: ISensor[]; // sensors
}

export interface IAlarmField {
  location: number | undefined;
  equipment: number | undefined;
}

export interface ISensorState {
  id: string; // long int
  EPC: string;
  state: boolean;
}

export interface IAlarmData {
  id: number; //int
  state: boolean;
  sensors: ISensorState[];
}

// System
export interface ISystem {
  serial_num: number;
  password?: string;
  modbus_address: number;
  baud_rate: number;
  bit_parity: number;
}

// Inventory orchestration timers (admin-gated, own endpoint /api/config/timers).
// The measure period is in seconds; the reader times stay in ms. Cross-constraint
// enforced by the backend: measure_period_s * 1000 >= t_reader_on + t_reader_off
// and, in OOS timeout mode, measure_period_s <= oos_hold_s.
export interface ITimers {
  t_reader_on: number;      // ms, 0 – 10_000
  t_reader_off: number;     // ms, 0 – 300_000
  measure_period_s: number; // s, 1 – 3_600
  password?: string;
}

// Out-of-service alarm hold (not admin-gated, own endpoint /api/config/oos_hold).
export interface IOosHold {
  oos_hold_latched: boolean; // true: an alarmed sensor that stops reporting holds its alarm until it is back
  oos_hold_s: number;        // s, measure_period_s – 65_535, used only when not latched
}

// Menu & Sidebars
export interface IMenuItem {
  label: string;
  route?: string;
}

// Switchgear (Auto): active EPC group per antenna + live vote tally of the
// voting window in progress (sorted by count desc, from the backend).
export interface IAntennaGroup {
  antenna: number;
  group: string;
  votes: Array<{ group: string; count: number }>;
}

// Output relay state; `since` is a client epoch (s), 0 while the state is unknown.
export type RelayKey = 'relay_1' | 'relay_2' | 'system'
export interface IRelayStatus {
  state: 'on' | 'off' | 'unknown';
  since: number;
}

// Installation mode: per-tag read stats since the last start or reset.
export interface IInstallTag {
  epc_id: string;
  name?: string;     // absent on older firmware
  reads: number;
  invalid_temp: number;
  rssi: number;      // dBm, last read
  rssi_min: number;
  rssi_max: number;
  tag_rssi: number;  // Magnus on-chip RSSI code 0..31, 0 when never reported
  antenna: number;
  last_seen_s: number;
}

export interface IInstallStatus {
  active: boolean;
  remaining_s: number;
  rounds: number;
  tags: IInstallTag[];
}

// Modbus table
export interface IModbusTableEntry {
  name: string;
  columns: Array<string>;
  values: Array<Array<string | number>>;
  autoincrementColumn?: number;
  commonRows?: Array<string | number>;
}

// RFID Config
export interface IReaderConfig {
  region: string;
  read_pwr: number;  // cdBm 100 to 3000 (1.0 to 30.0 dBm)
  write_pwr: number; // cdBm 100 to 3000 (1.0 to 30.0 dBm)
  ants: string;      // active antennas, comma-separated e.g. "0,1,2,3"
  q: string;         // Q-value algorithm: "AUTO", "Q0"–"Q15"
  session: string;   // inventory session: "S0"–"S3"
  tag_encoding: string;  // "FM0", "M2", "M4", "M8"
  target: string;    // session target: "A" or "B"
  password?: string;
}
