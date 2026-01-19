/**
 * Core measurement units for calibration uncertainty
 * Add more units as needed based on instrument types
 */
export const CORE_UNITS = [
    '%',
    'ppm',
    '°C',
    '%RH',
    'm/s',
    'Pa',
    'mbar',
    'V',
    'mV',
    'A',
    'mA',
    'Ω',
    'Hz',
    'mg/L',
    'g/L',
    'pH',
    'NTU',
    'CFU/mL',
] as const;

export type CoreUnit = typeof CORE_UNITS[number];

/**
 * Allow custom unit input if user needs a unit not in the list
 */
export const ALLOW_CUSTOM_UNIT = true;

/**
 * Default values for uncertainty measurement
 */
export const UNCERTAINTY_DEFAULTS = {
    K_FACTOR: 2,
    CONFIDENCE: 95,
} as const;
