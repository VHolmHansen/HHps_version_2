/*
fixes such that we dont need circular imports, specifically, since one_file_page, imports from rule_making
and rule_making need column values that comes from one_file_page.ts, it would need to import from there, i.e.
circular import, which is not allowed
 */
export type ColumnType = 'number' | 'text' | 'date'

let currentColumns: Record<string, ColumnType> = {}

// a simple function for adding the columns
export function setColumns(columns: [string, string][]) {
    currentColumns = Object.fromEntries(columns) as Record<string, ColumnType>
}

export function clearColumns() {
    currentColumns = {}
}

export function getColumns(): Record<string, ColumnType> {
    return currentColumns
}
// a function for checking if there is a file
export function hasFile(): boolean {
    return Object.keys(currentColumns).length > 0
}