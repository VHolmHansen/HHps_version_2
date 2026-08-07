import { getColumns } from './state.ts'

const rulesList = document.getElementById('rules_list') as HTMLDivElement
// different operators based on type
const OPERATORS_BY_TYPE: Record<string, string[]> = {
    number: ['=', '!=', '>', '<'],
    text: ['=', '!=', 'contains'],
    date: ['=', '!=', 'before', 'after'],
}

export function addRuleRow() {
    // this checks if the columnobject, the one based around the files is current empty
    // if it is empty it shouldn't be able to add a rule
    if (Object.keys(getColumns()).length === 0) return

    // creatingt the rule row, and giving it a class for the CSS
    const row = document.createElement('div') as HTMLDivElement
    row.className = 'rule_row'

    // creating a top line of the rule
    const topLine = document.createElement('div')
    topLine.className = 'rule_top_line'
    // creating the button for selecting which operations is to be made, filter-rows, remove columns ...
    const opSelect = document.createElement('select') as HTMLSelectElement
    opSelect.innerHTML = `
        <option value="">- select operation -</option>
        <option value="filter-rows">filter rows</option>
        <option value="remove-column">Remove column</option>
    `
    // a div created for containg the different rule fields
    const fields = document.createElement('div') as HTMLDivElement
    fields.className = 'rule_fields'

    // In future there might be a need for doing something specific based on with operation is chosen
    opSelect.addEventListener('change', () => {
        // populate `fields` based on opSelect.value
    })
    // a delete button, for when wanting to remove a rule
    const deleteBtn = document.createElement('button') as HTMLButtonElement
    deleteBtn.textContent = '✕'
    deleteBtn.className = 'rule_delete_btn'
    deleteBtn.addEventListener('click', () => row.remove())
    // adding the different elements to the topline, i.e. selectin operation
    topLine.appendChild(opSelect)
    topLine.appendChild(fields)
    topLine.appendChild(deleteBtn)
    // adding a div, that defines the condition section
    const conditionSection = document.createElement('div')
    conditionSection.className = 'condition_section'
    // a simple label for the condtions
    const conditionLabel = document.createElement('div')
    conditionLabel.className = 'condition_label'
    // a list of the conditions
    const conditionsList = document.createElement('div')
    conditionsList.className = 'conditions_list'
    // a button for adding new conditions
    const addConditionBtn = document.createElement('button')
    addConditionBtn.textContent = '+ Add condition'
    addConditionBtn.className = 'add-condition-button'
    // using a function when wanting to add conditions
    addConditionBtn.addEventListener('click', () => addConditionRow(conditionsList))
    // adding the different elements to the conditon section
    conditionSection.appendChild(conditionLabel)
    conditionSection.appendChild(conditionsList)
    conditionSection.appendChild(addConditionBtn)
    // adding the operation selection, and condition selecting menus to the row
    row.appendChild(topLine)
    row.appendChild(conditionSection)
    // adding that row to list of rules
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
            // if being in a group, push the and/or to the group
            if (el.classList.contains('and_or_toggle')) {
                joins.push((el as HTMLElement).dataset.value as 'AND' | 'OR')
            } else if (el.classList.contains('condition_row')) {
                const colSelect = el.querySelector('select') as HTMLSelectElement
                const condOpSelect = el.querySelector('.op_select') as HTMLSelectElement | null
                const valueInput = el.querySelector('.value_input') as HTMLInputElement | null
                // push the values to the conditions
                conditions.push({
                    column: colSelect?.value ?? '',
                    operator: condOpSelect?.value ?? '',
                    value: valueInput?.value ?? '',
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