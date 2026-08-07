/*
fixes such that we dont need circular imports, specifically, since one_file_page, imports from rule_making
and rule_making need column values that comes from one_file_page.ts, it would need to import from there, i.e.
circular import, which is not allowed
This is mainly needed for keeping track of the columns, without the other files needing to interact with eachother in a circular way
 */
// what kind of types there can be in the different columns
export type ColumnType = 'number' | 'text' | 'date'

// a record type (i.e. Object) for storing the different columns
let currentColumns: Record<string, ColumnType> = {}

// a simple function for adding the columns
export function setColumns(columns: [string, string][]) {
    currentColumns = Object.fromEntries(columns) as Record<string, ColumnType>
}
// removing the current data stored on the columns
export function clearColumns() {
    currentColumns = {}
}
// a function for getting information on the columns
export function getColumns(): Record<string, ColumnType> {
    return currentColumns
}
// a function for checking if there is a file, by simply checing if there is any column values
export function hasFile(): boolean {
    return Object.keys(currentColumns).length > 0
}