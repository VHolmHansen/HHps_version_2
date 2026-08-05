import { invoke } from '@tauri-apps/api/core'
import { addRuleRow , collectRules} from "./rule_making.ts"
import { setColumns, clearColumns, hasFile } from "./state.ts"

const fileInput = document.getElementById('file_input') as HTMLInputElement
const fileName = document.getElementById('file_name') as HTMLSpanElement
const remove_button = document.getElementById('remove_file_btn') as HTMLButtonElement
const columnList = document.getElementById('column_list') as HTMLDivElement
const addRuleBtn = document.getElementById('add_rule_btn') as HTMLButtonElement
const runRulesBtn = document.getElementById('run_rules_btn') as HTMLButtonElement
const rulesList = document.getElementById('rules_list') as HTMLDivElement

addRuleBtn.disabled = true // no file loaded yet

fileInput.addEventListener('change', (e) => {
    const file = (e.target as HTMLInputElement).files?.[0]
    if (file) {
        fileName.textContent = file.name
        remove_button.style.display = "inline"
        const reader = new FileReader()
        reader.onload = async () => {
            const bytes = Array.from(new Uint8Array(reader.result as ArrayBuffer))
            const column_names: [string, string][] = (await invoke('load_excel', {
                fileName: file.name,
                fileBytes: bytes
            })) as [string, string][]

            columnList.innerHTML = ''
            column_names.forEach(([colName, colType]: [string, string]) => {
                const tag = document.createElement('div') as HTMLDivElement
                tag.className = 'column_tag'
                tag.innerHTML = `
                    <span class="col_name">${colName}</span>
                    <span class="col_type">${colType}</span>`
                columnList.appendChild(tag)
            })

            setColumns(column_names)
            addRuleBtn.disabled = !hasFile()
        }
        reader.readAsArrayBuffer(file)
    }
})

remove_button.addEventListener('click', async () => {
    await invoke('clear_file');
    fileName.textContent = 'No file chosen'
    fileInput.value = ''
    remove_button.style.display = 'none'
    while (columnList.firstChild) {
        columnList.removeChild(columnList.firstChild);
    }
    rulesList.innerHTML = ''
    clearColumns()
    addRuleBtn.disabled = true
})

addRuleBtn.addEventListener('click', () => {
    addRuleRow()
})

runRulesBtn.addEventListener('click', async () => {
    const rules = collectRules()
    try {
        await invoke('run_rules', { rules })
    } catch (err) {
        console.error('run_rules failed:', err)
    }
})