export type Mode = 'off' | 'tap' | 'through';

export interface PointerState {
  type: 'pointer-state';
  mode: Mode;
}
