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

// function for inputting file
fileInput.addEventListener('change', (e) => {
    // we take an HTML input element, where target is the element the event triggered with
    // files is because multiple can be selected, in this case only one should be selected
    const file = (e.target as HTMLInputElement).files?.[0]
    // a conditional to check if an actual file was selected
    if (file) {
        // changing the textcontent of to the name of the file
        fileName.textContent = file.name
        // adding a remove button
        remove_button.style.display = "inline"
        // making a reader Web Workers element for reading files on the computer
        const reader = new FileReader()
        // the async make it an arraybuffer
        reader.onload = async () => {
            // the file is read as bytes
            const bytes = Array.from(new Uint8Array(reader.result as ArrayBuffer))
            // the invoke is the call to tauri, where some information is given, mainly the file name and file content
            const column_names: [string, string][] = (await invoke('load_excel', {
                fileName: file.name,
                fileBytes: bytes
            })) as [string, string][]
            // set the content of the columnlist to be nothing
            columnList.innerHTML = ''
            // create all the column name and type objects, and also add them to the HTML
            column_names.forEach(([colName, colType]: [string, string]) => {
                const tag = document.createElement('div') as HTMLDivElement
                tag.className = 'column_tag'
                tag.innerHTML = `
                    <span class="col_name">${colName}</span>
                    <span class="col_type">${colType}</span>`
                columnList.appendChild(tag)
            })
            // a function that stores the column data, such that it can be used later
            setColumns(column_names)
            // this disables the add rule button as long as there is a file, i.e. you can only make rules as long as there is a file
            addRuleBtn.disabled = !hasFile()
        }
        // everything was made async, so this actually starts the process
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