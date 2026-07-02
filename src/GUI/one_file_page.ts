import { invoke } from '@tauri-apps/api/core'

const fileInput = document.getElementById('file_input') as HTMLInputElement
const fileName = document.getElementById('file_name') as HTMLSpanElement

fileInput.addEventListener('change', (e) => {
    const file = (e.target as HTMLInputElement).files?.[0]
    if (file) {
        fileName.textContent = file.name

        const reader = new FileReader()
        reader.onload = async () => {
            const bytes = Array.from(new Uint8Array(reader.result as ArrayBuffer))
            const result = (await invoke('load_excel', {
                fileName: file.name,
                fileBytes: bytes
            })) as string
            console.log(result)
        }
        reader.readAsArrayBuffer(file)  // binary, not text
    }
})