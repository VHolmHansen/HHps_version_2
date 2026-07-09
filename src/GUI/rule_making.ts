const rulesList = document.getElementById('rules_list') as HTMLDivElement

export function addRuleRow() {
    const row = document.createElement('div') as HTMLDivElement
    row.className = 'rule_row'

    // operation dropdown
    const opSelect = document.createElement('select') as HTMLSelectElement
    opSelect.innerHTML = `
        <option value="">Select operation</option>
        <option value="filter">Filter rows</option>
        <option value="delete_col">Delete column</option>
        <option value="rename">Rename column</option>
        <option value="add_col">Add column</option>
        <option value="change">Change value</option>
    `

    // dynamic fields container
    const fields = document.createElement('div') as HTMLDivElement
    fields.className = 'rule_fields'
    fields.style.display = 'flex'
    fields.style.gap = '8px'

    opSelect.addEventListener('change', () => {
        updateRuleFields(fields, opSelect.value)
    })

    // delete button
    const deleteBtn = document.createElement('button') as HTMLButtonElement
    deleteBtn.textContent = '✕'
    deleteBtn.className = 'rule_delete_btn'
    deleteBtn.addEventListener('click', () => row.remove())

    row.appendChild(opSelect)
    row.appendChild(fields)
    row.appendChild(deleteBtn)
    rulesList.appendChild(row)
}

export function getColumnOptions(): string {
    // get current columns from the tags that are displayed
    const tags = document.querySelectorAll('.column_tag')
    return Array.from(tags)
        .map(tag => {
            const name = tag.querySelector('.col_name')?.textContent || ''
            return `<option value="${name}">${name}</option>`
        })
        .join('')
}

export function updateRuleFields(fields: HTMLDivElement, operation: string) {
    fields.innerHTML = ''
    const colOptions = getColumnOptions()

    switch (operation) {
        case 'filter': {
            fields.innerHTML = `
                <select class="rule_input"><option value="">Column</option>${colOptions}</select>
                <select class="rule_input">
                    <option value="eq">equals</option>
                    <option value="neq">not equals</option>
                    <option value="gt">greater than</option>
                    <option value="lt">less than</option>
                    <option value="contains">contains</option>
                </select>
                <input type="text" class="rule_input" placeholder="value">
            `
            break
        }
        case 'delete_col': {
            fields.innerHTML = `
                <select class="rule_input"><option value="">Column</option>${colOptions}</select>
            `
            break
        }
        case 'rename': {
            fields.innerHTML = `
                <select class="rule_input"><option value="">Column</option>${colOptions}</select>
                <input type="text" class="rule_input" placeholder="New name">
            `
            break
        }
        case 'add_col': {
            fields.innerHTML = `
                <input type="text" class="rule_input" placeholder="New column name">
                <select class="rule_input"><option value="">If column</option>${colOptions}</select>
                <select class="rule_input">
                    <option value="eq">equals</option>
                    <option value="neq">not equals</option>
                    <option value="gt">greater than</option>
                    <option value="lt">less than</option>
                    <option value="contains">contains</option>
                </select>
                <input type="text" class="rule_input" placeholder="this value...">
                <span style="color: #FFF2F2; font-size: 13px;">→</span>
                <input type="text" class="rule_input" placeholder="set to...">
            `
            break
        }
        case 'change': {
            fields.innerHTML = `
                <select class="rule_input"><option value="">Column</option>${colOptions}</select>
                <input type="text" class="rule_input" placeholder="Find value">
                <input type="text" class="rule_input" placeholder="Replace with">
            `
            break
        }
    }
}