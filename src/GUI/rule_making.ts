import { getColumns } from './state.ts'

const rulesList = document.getElementById('rules_list') as HTMLDivElement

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

    opSelect.addEventListener('change', () => {
        // populate `fields` based on opSelect.value
    })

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
    addConditionBtn.textContent = '+ Add condition'
    addConditionBtn.className = 'add-condition-button'
    addConditionBtn.addEventListener('click', () => addConditionRow(conditionsList))

    conditionSection.appendChild(conditionLabel)
    conditionSection.appendChild(conditionsList)
    conditionSection.appendChild(addConditionBtn)

    row.appendChild(topLine)
    row.appendChild(conditionSection)
    rulesList.appendChild(row)
}

function addConditionRow(conditionsList: HTMLDivElement) {
    if (conditionsList.children.length > 0) {
        const toggle = document.createElement('button')
        toggle.className = 'and_or_toggle'
        toggle.textContent = 'AND'
        toggle.dataset.value = 'AND'
        toggle.addEventListener('click', () => {
            const next = toggle.dataset.value === 'AND' ? 'OR' : 'AND'
            toggle.dataset.value = next
            toggle.textContent = next
        })
        conditionsList.appendChild(toggle)
    }

    const condRow = document.createElement('div')
    condRow.className = 'condition_row'

    const colSelect = document.createElement('select') as HTMLSelectElement
    colSelect.innerHTML =
        `<option value="">- select column -</option>` +
        Object.keys(getColumns()).map(c => `<option value="${c}">${c}</option>`).join('')

    const removeBtn = document.createElement('button')
    removeBtn.textContent = '✕'
    removeBtn.className = 'condition_delete_btn'
    removeBtn.addEventListener('click', () => {
        const prev = condRow.previousElementSibling
        if (prev?.classList.contains('and_or_toggle')) prev.remove()
        condRow.remove()
    })

    condRow.appendChild(colSelect)
    condRow.appendChild(removeBtn)
    conditionsList.appendChild(condRow)

    colSelect.addEventListener('change', () => {
        condRow.querySelectorAll('.op_select, .value_input').forEach(el => el.remove())

        if (!colSelect.value) return

        const type = getColumns()[colSelect.value]
        const operators = OPERATORS_BY_TYPE[type] ?? OPERATORS_BY_TYPE['text']

        const opSelect = document.createElement('select') as HTMLSelectElement
        opSelect.className = 'op_select'
        opSelect.innerHTML = operators.map(o => `<option value="${o}">${o}</option>`).join('')

        const valueInput = document.createElement('input') as HTMLInputElement
        valueInput.className = 'value_input'
        valueInput.type = type === 'number' ? 'number' : 'text'
        valueInput.placeholder = 'value'

        colSelect.after(opSelect)
        opSelect.after(valueInput)
    })
}

export interface Condition {
    column: string
    operator: string
    value: string
}

export interface ConditionGroup {
    conditions: Condition[]
    joins: ('AND' | 'OR')[] // joins[i] connects conditions[i] and conditions[i+1]
}

export interface Rule {
    operation: string // 'filter-rows' | 'remove-column' | ''
    conditions: ConditionGroup
}

export function collectRules(): Rule[] {
    const rules: Rule[] = []

    rulesList.querySelectorAll(':scope > .rule_row').forEach(row => {
        const opSelect = row.querySelector('.rule_top_line > select') as HTMLSelectElement
        const operation = opSelect.value

        const conditions: Condition[] = []
        const joins: ('AND' | 'OR')[] = []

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
            }
        })

        rules.push({
            operation,
            conditions: { conditions, joins },
        })
    })

    return rules
}