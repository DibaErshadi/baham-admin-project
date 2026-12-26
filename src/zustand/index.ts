// The factory and its types only — deliberately NOT a re-export of the store scopes.
//
// `export * from './universal'` (and friends) made every consumer of any single store pull all of
// them, and `universal/account/actions.ts` imports `@/services`, so reading one modal flag dragged the
// whole services graph into that module. Import the store you need directly instead:
//
//   import * as page_example from '@/zustand/page/example';
//
// The scope barrels (`zustand/<scope>/index.ts`) stay as the registration inventory.
export * from './create-store';
