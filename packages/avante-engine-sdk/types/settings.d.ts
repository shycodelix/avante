export type SettingKind = "enum" | "int" | "bool";

export interface SettingField {
  key: string;
  label: string;
  kind: SettingKind;
  values?: readonly string[];
  min?: number;
  max?: number;
  default: string | number | boolean;
}

export interface AppSettings {
  theme: "light" | "dark" | "system";
  colorway: string;
  sounds: boolean;
  soundVolume: number;
  textSize: number;
  iconSize: number;
  notifications: boolean;
  autoSave: boolean;
  [key: string]: string | number | boolean;
}

export interface SettingsView {
  applied: true;
  theme: string;
  colorway: string;
  sounds: boolean;
  soundVolume: number;
  textSize: number;
  iconSize: number;
  notifications: boolean;
  autoSave: boolean;
  classes: string[];
  cssVars: Record<string, string>;
}

export declare const SETTING_FIELDS: readonly SettingField[];
export declare const DEFAULT_SETTINGS: Readonly<AppSettings>;

export declare function settingField(name: string): SettingField | null;
export declare function parseSettingValue(field: SettingField, raw: unknown): { ok: true; value: string | number | boolean } | { ok: false; error: string };
export declare function validateSettings(input: unknown): { ok: boolean; errors: string[]; settings: AppSettings };
export declare function displaySetting(field: SettingField, value: unknown): string;
export declare function settingsLine(settings?: AppSettings): string;
export declare function applySettingsPatch(current: AppSettings, patch: Record<string, unknown>): { ok: boolean; errors: string[]; settings: AppSettings; changed: string[] };
export declare function parseSettingsRequest(input: string, current?: AppSettings): { action: "show" | "reset" | "set"; patch: Record<string, unknown>; errors: string[] };
export declare function settingsView(settings?: AppSettings): SettingsView;
export declare function settingsCommand(input: string, options?: { store?: { get(): AppSettings; set(patch: Partial<AppSettings>): unknown }; defaults?: AppSettings }): {
  reply: string;
  changed: string[];
  settings: AppSettings;
  view: SettingsView | null;
  action?: string;
};
