declare module 'virtual:fixture-data' {
  export const record: Record<string, unknown> & { id: string }
  export const user: { full_name: string; school_name: string }
}

declare module 'virtual:source-css'
