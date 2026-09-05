import { getColumns } from './state.ts'

const rulesList = document.getElementById('rules_list') as HTMLDivElement
// different operators based on type
const OPERATORS_BY_TYPE: Record<string, string[]> = {
    number: ['=', '!=', '>', '<'],
    text: ['=', '!=', 'contains'],
    date: ['=', '!=', 'before', 'after'],
}

export function addRuleRow() {
    if (Object.keys(getColumns()).length === 0) return

    const row = document.createElement('div') as HTMLDivElement
    row.className = 'rule_row'

    const topLine = document.createElement('div')
    topLine.className = 'rule_top_line'
    const opSelect = document.createElement('select') as HTMLSelectElement
    opSelect.innerHTML = `
        <option value="">- select operation -</option>
        <option value="filter-rows">filter rows</option>
        <option value="remove-column">Remove column</option>
    `
    const fields = document.createElement('div') as HTMLDivElement
    fields.className = 'rule_fields'

    const deleteBtn = document.createElement('button') as HTMLButtonElement
    deleteBtn.textContent = '✕'
    deleteBtn.className = 'rule_delete_btn'
    deleteBtn.addEventListener('click', () => row.remove())

    topLine.appendChild(opSelect)
    topLine.appendChild(fields)
    topLine.appendChild(deleteBtn)

    const conditionSection = document.createElement('div')
    conditionSection.className = 'condition_section'
    const conditionLabel = document.createElement('div')
    conditionLabel.className = 'condition_label'
    const conditionsList = document.createElement('div')
    conditionsList.className = 'conditions_list'
    const addConditionBtn = document.createElement('button')
    addConditionBtn.className = 'add-condition-button'

    // operation now decides what "+" builds, and what's shown
    opSelect.addEventListener('change', () => {
        conditionsList.innerHTML = ''
        if (opSelect.value === 'filter-rows') {
            conditionLabel.textContent = 'Conditions'
            addConditionBtn.textContent = '+ Add condition'
            addConditionBtn.onclick = () => addConditionRow(conditionsList)
        } else if (opSelect.value === 'remove-column') {
            conditionLabel.textContent = 'Columns to remove'
            addConditionBtn.style.display = 'none'
            addConditionBtn.onclick = null
            addColumnRow(conditionsList)
        } else {
            conditionLabel.textContent = ''
            addConditionBtn.onclick = null
        }
    })

    conditionSection.appendChild(conditionLabel)
    conditionSection.appendChild(conditionsList)
    conditionSection.appendChild(addConditionBtn)
    row.appendChild(topLine)
    row.appendChild(conditionSection)
    rulesList.appendChild(row)
}

function addConditionRow(conditionsList: HTMLDivElement) {
    // There already is more than one codntion, need to know and/or
    if (conditionsList.children.length > 0) {
        // a toggle button, for the and/or
        const toggle = document.createElement('button')
        toggle.className = 'and_or_toggle'
        toggle.textContent = 'AND'
        toggle.dataset.value = 'AND'
        // an event listener for the and/or
        toggle.addEventListener('click', () => {
            const next = toggle.dataset.value === 'AND' ? 'OR' : 'AND'
            toggle.dataset.value = next
            toggle.textContent = next
        })
        // adding the toggle button to the list of conditions
        conditionsList.appendChild(toggle)
    }
    // creating a new element for creating the conditions
    const condRow = document.createElement('div')
    condRow.className = 'condition_row'
    // first a functionality for selecting the column
    const colSelect = document.createElement('select') as HTMLSelectElement
    colSelect.innerHTML =
        `<option value="">- select column -</option>` +
        Object.keys(getColumns()).map(c => `<option value="${c}">${c}</option>`).join('')
    // a remove button for the condition
    const removeBtn = document.createElement('button')
    removeBtn.textContent = '✕'
    removeBtn.className = 'condition_delete_btn'
    removeBtn.addEventListener('click', () => {
        const prev = condRow.previousElementSibling
        if (prev?.classList.contains('and_or_toggle')) prev.remove()
        condRow.remove()
    })
    // adding the column selection and the remove button to this condition, and then to the conditonlist
    condRow.appendChild(colSelect)
    condRow.appendChild(removeBtn)
    conditionsList.appendChild(condRow)
    // functionality for when a column have been selected
    colSelect.addEventListener('change', () => {
        // first remove all the conditon information if a different one was chosen priveously
        condRow.querySelectorAll('.op_select, .value_input').forEach(el => el.remove())
        // if no value is selected then do nothing
        if (!colSelect.value) return
        // We want to get the type of the chosen column i.e. number, text ...
        const type = getColumns()[colSelect.value]
        // then the different options of operators based on the type of the column
        const operators = OPERATORS_BY_TYPE[type] ?? OPERATORS_BY_TYPE['text']
        // then functionality for selecting operatoer
        const opSelect = document.createElement('select') as HTMLSelectElement
        opSelect.className = 'op_select'
        opSelect.innerHTML = operators.map(o => `<option value="${o}">${o}</option>`).join('')
        // then a value to be used with the operator
        const valueInput = document.createElement('input') as HTMLInputElement
        valueInput.className = 'value_input'
        valueInput.type = type === 'number' ? 'number' : 'text'
        valueInput.placeholder = 'value'
        // appending that to html
        colSelect.after(opSelect)
        opSelect.after(valueInput)
    })
}
/*
Type construction for the rules
 */
// first for conditions:
export interface Condition {
    column: string
    operator: string
    value: string
}
// multiple conditions based on and/or
export interface ConditionGroup {
    conditions: Condition[]
    joins: ('AND' | 'OR')[] // joins[i] connects conditions[i] and conditions[i+1]
}
// A rule, based on an operation and a group of conditions
export interface Rule {
    operation: string // 'filter-rows' | 'remove-column' | ''
    conditions: ConditionGroup
}
// this function uses the above construction, to collect the rule information
export function collectRules(): Rule[] {
    // a list for contain the rules
    const rules: Rule[] = []
    // going over the rules list
    rulesList.querySelectorAll(':scope > .rule_row').forEach(row => {
        // getting the operaiton selected
        const opSelect = row.querySelector('.rule_top_line > select') as HTMLSelectElement
        const operation = opSelect.value
        // making the condition
        const conditions: Condition[] = []
        // making the condition group
        const joins: ('AND' | 'OR')[] = []
        // running over each condition in the condition list:
        const conditionsList = row.querySelector('.conditions_list') as HTMLDivElement
        conditionsList.querySelectorAll(':scope > *').forEach(el => {
            if (el.classList.contains('and_or_toggle')) {
                joins.push((el as HTMLElement).dataset.value as 'AND' | 'OR')
            } else if (el.classList.contains('condition_row')) {
                const colSelect = el.querySelector('select') as HTMLSelectElement
                const condOpSelect = el.querySelector('.op_select') as HTMLSelectElement | null
                const valueInput = el.querySelector('.value_input') as HTMLInputElement | null
                conditions.push({
                    column: colSelect?.value ?? '',
                    operator: condOpSelect?.value ?? '',
                    value: valueInput?.value ?? '',
                })
            } else if (el.classList.contains('column_select_row')) {
                const colSelect = el.querySelector('select') as HTMLSelectElement
                conditions.push({
                    column: colSelect?.value ?? '',
                    operator: '',
                    value: '',
                })
            }
        })
        // push that rule
        rules.push({
            operation,
            conditions: { conditions, joins },
        })
    })
    // return list of rules
    return rules
}

function addColumnRow(conditionsList: HTMLDivElement) {
    const colRow = document.createElement('div')
    colRow.className = 'column_select_row'

    const colSelect = document.createElement('select') as HTMLSelectElement
    colSelect.innerHTML =
        `<option value="">- select column -</option>` +
        Object.keys(getColumns()).map(c => `<option value="${c}">${c}</option>`).join('')

    const removeBtn = document.createElement('button')
    removeBtn.textContent = '✕'
    removeBtn.className = 'condition_delete_btn'
    removeBtn.addEventListener('click', () => colRow.remove())

    colRow.appendChild(colSelect)
    colRow.appendChild(removeBtn)
    conditionsList.appendChild(colRow)
}